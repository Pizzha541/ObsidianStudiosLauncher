import { ID } from 'node-appwrite';
import { ADMIN_DISCORD } from './config.js';

const MINECRAFT_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile';

function cleanToken(value) {
  const token = String(value || '').trim();
  if (!token || token.length > 4096 || !/^[A-Za-z0-9._~+\/-]+={0,2}$/.test(token)) {
    throw Object.assign(new Error('Token de Minecraft no válido.'), { status: 401 });
  }
  return token;
}

function stableUserId(uuid) {
  const normalized = String(uuid || '').replace(/[^a-f0-9]/gi, '').toLowerCase();
  if (normalized.length !== 32) throw Object.assign(new Error('Minecraft no devolvió un UUID válido.'), { status: 401 });
  return `mc_${normalized}`;
}

async function fetchMinecraftProfile(accessToken, fetchImpl = fetch) {
  const response = await fetchImpl(MINECRAFT_PROFILE_URL, {
    headers: { authorization: `Bearer ${cleanToken(accessToken)}`, accept: 'application/json' },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Object.assign(new Error('La sesión de Minecraft expiró o no es válida.'), { status: 401 });
  const profile = await response.json();
  if (!profile?.id || !profile?.name) throw Object.assign(new Error('Minecraft no devolvió un perfil verificable.'), { status: 401 });
  return profile;
}

export async function exchangeMinecraftIdentity(repo, users, accessToken, options = {}) {
  const minecraft = await fetchMinecraftProfile(accessToken, options.fetchImpl);
  const now = new Date().toISOString();
  const uuid = String(minecraft.id).replace(/-/g, '').toLowerCase();
  const existingLink = await repo.findOne('identity_links', { equal: { provider: 'microsoft', subject_id: uuid } });
  const userId = existingLink?.user_id || stableUserId(uuid);
  if (!existingLink) {
    try { await users.create({ userId, name: minecraft.name }); }
    catch (error) { if (Number(error?.code) !== 409) throw error; }
    await repo.create('identity_links', { user_id: userId, provider: 'microsoft', subject_id: uuid, display_name: minecraft.name, verified: true, linked_at: now });
  }
  const skinUrl = String(minecraft.skins?.find((skin) => skin.state === 'ACTIVE')?.url || minecraft.skins?.[0]?.url || '').replace(/^http:/i, 'https:') || null;
  const currentProfile = await repo.findOne('profiles', { equal: { user_id: userId } });
  const profileData = { user_id: userId, minecraft_uuid: uuid, minecraft_name: String(minecraft.name).slice(0, 32), skin_url: skinUrl, status: currentProfile?.status || 'active', updated_at: now };
  const profile = currentProfile
    ? await repo.update('profiles', currentProfile.$id, profileData)
    : await repo.create('profiles', { ...profileData, created_at: now }, ID.unique());
  if (profile.status !== 'active') throw Object.assign(new Error('Esta cuenta está suspendida en Obsidian Studios.'), { status: 403 });
  const sessions = await users.listSessions({ userId, total: false });
  if ((sessions?.sessions || []).length >= 9) {
    const oldest = [...sessions.sessions].sort((a, b) => String(a.$createdAt).localeCompare(String(b.$createdAt)))[0];
    if (oldest?.$id) await users.deleteSession({ userId, sessionId: oldest.$id });
  }
  const session = await users.createSession({ userId });
  const jwt = await users.createJWT({ userId, sessionId: session.$id, duration: 3600 });
  return {
    userId,
    jwt: jwt.jwt,
    expiresIn: 3600,
    profile: { id: userId, minecraftName: profile.minecraft_name, skinUrl: profile.skin_url || '', verified: true }
  };
}

export async function linkDiscordIdentity(repo, userId, accessToken, options = {}) {
  const token = cleanToken(accessToken);
  const fetchImpl = options.fetchImpl || fetch;
  const headers = { authorization: `Bearer ${token}`, accept: 'application/json' };
  const [userResponse, memberResponse] = await Promise.all([
    fetchImpl('https://discord.com/api/users/@me', { headers, signal: AbortSignal.timeout(10000) }),
    fetchImpl(`https://discord.com/api/users/@me/guilds/${ADMIN_DISCORD.guildId}/member`, { headers, signal: AbortSignal.timeout(10000) })
  ]);
  if (!userResponse.ok) throw Object.assign(new Error('Discord no pudo verificar tu identidad.'), { status: 401 });
  const discord = await userResponse.json();
  const now = new Date().toISOString();
  const displayName = String(discord.global_name || discord.username || '').slice(0, 128) || null;
  const link = await repo.findOne('identity_links', { equal: { user_id: userId, provider: 'discord' } });
  const linkData = { user_id: userId, provider: 'discord', subject_id: String(discord.id), display_name: displayName, verified: true, linked_at: now };
  if (link) await repo.update('identity_links', link.$id, linkData);
  else await repo.create('identity_links', linkData);
  let roles = [];
  if (memberResponse.ok) roles = (await memberResponse.json()).roles || [];
  const authorized = roles.map(String).includes(ADMIN_DISCORD.roleId);
  const currentRole = await repo.findOne('admin_roles', { equal: { user_id: userId } });
  const roleData = { user_id: userId, discord_user_id: String(discord.id), guild_id: ADMIN_DISCORD.guildId, role_id: ADMIN_DISCORD.roleId, status: authorized ? 'active' : 'pending', checked_at: now, granted_by: null };
  if (currentRole) await repo.update('admin_roles', currentRole.$id, roleData);
  else await repo.create('admin_roles', roleData);
  return { linked: true, authorized, discord: { id: String(discord.id), name: displayName || discord.username } };
}

export { fetchMinecraftProfile, stableUserId };
