const isoNow = () => new Date().toISOString();

function pair(a, b) {
  return [String(a), String(b)].sort();
}
function publicProfile(row = {}, presence = {}) {
  return {
    id: row.user_id || row.$id || '',
    minecraftName: row.minecraft_name || 'Jugador',
    skinUrl: row.skin_url || '',
    presence: presence.invisible ? 'offline' : (presence.state || 'offline'),
    activity: presence.invisible ? '' : (presence.activity || ''),
    status: row.status || 'active'
  };
}

async function profilesByIds(repo, ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const [profiles, presence] = await Promise.all([
    repo.list('profiles', { equal: { user_id: unique }, limit: unique.length }),
    repo.list('presence', { equal: { user_id: unique }, limit: unique.length })
  ]);
  const presenceMap = new Map(presence.map((row) => [row.user_id, row]));
  return new Map(profiles.map((row) => [row.user_id, publicProfile(row, presenceMap.get(row.user_id))]));
}

async function friendship(repo, userId, targetId) {
  const [low, high] = pair(userId, targetId);
  return repo.findOne('friendships', { equal: { user_low_id: low, user_high_id: high } });
}

async function blockedEitherWay(repo, userId, targetId) {
  const [outgoing, incoming] = await Promise.all([
    repo.findOne('blocks', { equal: { blocker_id: userId, blocked_id: targetId } }),
    repo.findOne('blocks', { equal: { blocker_id: targetId, blocked_id: userId } })
  ]);
  return Boolean(outgoing || incoming);
}

async function requireFriend(repo, userId, targetId) {
  if (!await friendship(repo, userId, targetId) || await blockedEitherWay(repo, userId, targetId)) {
    const error = new Error('La operación solo está disponible entre amigos no bloqueados.');
    error.status = 403;
    throw error;
  }
}

async function directConversation(repo, userId, targetId) {
  const mine = await repo.list('conversation_members', { equal: { user_id: userId }, limit: 100 });
  if (!mine.length) return null;
  const theirs = await repo.list('conversation_members', { equal: { user_id: targetId, conversation_id: mine.map((row) => row.conversation_id) }, limit: 100 });
  for (const member of theirs) {
    const conversation = await repo.get('conversations', member.conversation_id);
    if (conversation?.kind === 'direct') return conversation;
  }
  return null;
}

async function conversationForMember(repo, userId, conversationId) {
  const member = await repo.findOne('conversation_members', { equal: { conversation_id: conversationId, user_id: userId } });
  if (!member) {
    const error = new Error('No perteneces a esta conversación.');
    error.status = 403;
    throw error;
  }
  return member;
}

export async function getSocialState(repo, userId) {
  const [profile, low, high, incoming, outgoing, blocks, membership, ownPresence] = await Promise.all([
    repo.findOne('profiles', { equal: { user_id: userId } }),
    repo.list('friendships', { equal: { user_low_id: userId }, limit: 100 }),
    repo.list('friendships', { equal: { user_high_id: userId }, limit: 100 }),
    repo.list('friend_requests', { equal: { receiver_id: userId, status: 'pending' }, orderDesc: 'created_at', limit: 100 }),
    repo.list('friend_requests', { equal: { sender_id: userId, status: 'pending' }, orderDesc: 'created_at', limit: 100 }),
    repo.list('blocks', { equal: { blocker_id: userId }, limit: 100 }),
    repo.list('conversation_members', { equal: { user_id: userId }, limit: 100 }),
    repo.findOne('presence', { equal: { user_id: userId } })
  ]);
  const friendIds = [...low.map((row) => row.user_high_id), ...high.map((row) => row.user_low_id)];
  const relatedIds = [...friendIds, ...incoming.map((row) => row.sender_id), ...outgoing.map((row) => row.receiver_id), ...blocks.map((row) => row.blocked_id)];
  const profiles = await profilesByIds(repo, relatedIds);
  const conversations = [];
  for (const member of membership.slice(0, 50)) {
    const conversation = await repo.get('conversations', member.conversation_id);
    if (!conversation) continue;
    const members = await repo.list('conversation_members', { equal: { conversation_id: conversation.$id }, limit: 20 });
    const peerId = members.find((item) => item.user_id !== userId)?.user_id || '';
    const last = await repo.list('messages', { equal: { conversation_id: conversation.$id }, orderDesc: 'created_at', limit: 1 });
    conversations.push({ id: conversation.$id, kind: conversation.kind, title: conversation.title || '', peer: profiles.get(peerId) || { id: peerId }, lastMessage: last[0] || null, updatedAt: conversation.updated_at });
  }
  return {
    available: true,
    reason: '',
    profile: publicProfile(profile || { user_id: userId }, ownPresence || {}),
    presence: ownPresence?.state || 'offline',
    friends: friendIds.map((id) => profiles.get(id)).filter(Boolean),
    incomingRequests: incoming.map((row) => ({ id: row.$id, ...row, user: profiles.get(row.sender_id) || { id: row.sender_id } })),
    outgoingRequests: outgoing.map((row) => ({ id: row.$id, ...row, user: profiles.get(row.receiver_id) || { id: row.receiver_id } })),
    blockedUsers: blocks.map((row) => profiles.get(row.blocked_id) || { id: row.blocked_id }),
    notifications: incoming.map((row) => ({ id: row.$id, type: 'friend_request', createdAt: row.created_at })),
    conversations,
    capabilities: { search: true, requests: true, presence: true, blocks: true, chat: true }
  };
}

export async function searchSocialUsers(repo, userId, query) {
  const rows = await repo.list('profiles', { search: { minecraft_name: query }, equal: { status: 'active' }, limit: 20 });
  const blocked = await repo.list('blocks', { equal: { blocker_id: userId }, limit: 100 });
  const blockedIds = new Set(blocked.map((row) => row.blocked_id));
  const ids = rows.map((row) => row.user_id).filter((id) => id !== userId && !blockedIds.has(id));
  const profiles = await profilesByIds(repo, ids);
  return ids.map((id) => profiles.get(id)).filter(Boolean);
}

export async function getConversation(repo, userId, conversationId) {
  const member = await conversationForMember(repo, userId, conversationId);
  const messages = await repo.list('messages', { equal: { conversation_id: conversationId }, orderAsc: 'created_at', limit: 100 });
  return { conversationId, messages, lastReadAt: member.last_read_at || null };
}

export async function performSocialAction(repo, userId, payload) {
  const now = isoNow();
  const targetId = payload.targetId;
  switch (payload.action) {
    case 'request.send': {
      if (targetId === userId) throw Object.assign(new Error('No puedes enviarte una solicitud.'), { status: 400 });
      if (await blockedEitherWay(repo, userId, targetId)) throw Object.assign(new Error('No se puede contactar con este usuario.'), { status: 403 });
      if (await friendship(repo, userId, targetId)) throw Object.assign(new Error('Ya son amigos.'), { status: 409 });
      const existing = await repo.findOne('friend_requests', { equal: { sender_id: userId, receiver_id: targetId } });
      if (existing?.status === 'pending') throw Object.assign(new Error('La solicitud ya está pendiente.'), { status: 409 });
      const row = existing
        ? await repo.update('friend_requests', existing.$id, { status: 'pending', created_at: now, resolved_at: null })
        : await repo.create('friend_requests', { sender_id: userId, receiver_id: targetId, status: 'pending', created_at: now, resolved_at: null });
      return { action: payload.action, request: row };
    }
    case 'request.accept': {
      const request = await repo.get('friend_requests', targetId);
      if (!request || request.receiver_id !== userId || request.status !== 'pending') throw Object.assign(new Error('Solicitud no válida.'), { status: 404 });
      if (await blockedEitherWay(repo, userId, request.sender_id)) throw Object.assign(new Error('No se puede aceptar esta solicitud.'), { status: 403 });
      await repo.update('friend_requests', request.$id, { status: 'accepted', resolved_at: now });
      const [low, high] = pair(userId, request.sender_id);
      const existing = await friendship(repo, userId, request.sender_id);
      const friend = existing || await repo.create('friendships', { user_low_id: low, user_high_id: high, created_at: now });
      return { action: payload.action, friendship: friend };
    }
    case 'request.reject':
    case 'request.cancel': {
      const request = await repo.get('friend_requests', targetId);
      const allowed = payload.action === 'request.reject' ? request?.receiver_id === userId : request?.sender_id === userId;
      if (!allowed || request.status !== 'pending') throw Object.assign(new Error('Solicitud no válida.'), { status: 404 });
      return { action: payload.action, request: await repo.update('friend_requests', request.$id, { status: payload.action === 'request.reject' ? 'declined' : 'cancelled', resolved_at: now }) };
    }
    case 'friend.remove': {
      const row = await friendship(repo, userId, targetId);
      if (!row) throw Object.assign(new Error('La amistad no existe.'), { status: 404 });
      await repo.delete('friendships', row.$id);
      return { action: payload.action, removed: true };
    }
    case 'user.block': {
      if (targetId === userId) throw Object.assign(new Error('No puedes bloquearte.'), { status: 400 });
      const existing = await repo.findOne('blocks', { equal: { blocker_id: userId, blocked_id: targetId } });
      const row = existing || await repo.create('blocks', { blocker_id: userId, blocked_id: targetId, created_at: now });
      const friendshipRow = await friendship(repo, userId, targetId);
      if (friendshipRow) await repo.delete('friendships', friendshipRow.$id);
      return { action: payload.action, block: row };
    }
    case 'user.unblock': {
      const row = await repo.findOne('blocks', { equal: { blocker_id: userId, blocked_id: targetId } });
      if (row) await repo.delete('blocks', row.$id);
      return { action: payload.action, removed: Boolean(row) };
    }
    case 'presence.update': {
      const current = await repo.findOne('presence', { equal: { user_id: userId } });
      const data = { user_id: userId, state: payload.presence, activity: payload.activity || null, project_id: payload.projectId || null, invisible: payload.presence === 'offline', heartbeat_at: now, expires_at: new Date(Date.now() + 120000).toISOString() };
      return { action: payload.action, presence: current ? await repo.update('presence', current.$id, data) : await repo.create('presence', data) };
    }
    case 'conversation.open': {
      await requireFriend(repo, userId, targetId);
      let conversation = await directConversation(repo, userId, targetId);
      if (!conversation) {
        conversation = await repo.create('conversations', { kind: 'direct', title: null, project_id: null, created_by: userId, created_at: now, updated_at: now });
        await repo.create('conversation_members', { conversation_id: conversation.$id, user_id: userId, role: 'owner', joined_at: now, last_read_at: now, muted: false });
        await repo.create('conversation_members', { conversation_id: conversation.$id, user_id: targetId, role: 'member', joined_at: now, last_read_at: null, muted: false });
      }
      return { action: payload.action, ...(await getConversation(repo, userId, conversation.$id)) };
    }
    case 'message.send': {
      await conversationForMember(repo, userId, targetId);
      const message = await repo.create('messages', { conversation_id: targetId, sender_id: userId, content: payload.message, attachment_ids: [], status: 'sent', created_at: now, edited_at: null });
      await repo.update('conversations', targetId, { updated_at: now });
      return { action: payload.action, message };
    }
    case 'conversation.read': {
      const member = await conversationForMember(repo, userId, targetId);
      await repo.update('conversation_members', member.$id, { last_read_at: now });
      return { action: payload.action, readAt: now };
    }
    default:
      throw Object.assign(new Error('Acción social no implementada.'), { status: 400 });
  }
}

