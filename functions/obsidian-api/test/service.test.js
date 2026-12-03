import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccessCodeSecret, validateProjectCode } from '../src/access-service.js';
import { getAdminDashboard, performAdminAction } from '../src/admin-service.js';
import { getConversation, getSocialState, performSocialAction, searchSocialUsers } from '../src/social-service.js';
import { exchangeMinecraftIdentity, linkDiscordIdentity } from '../src/auth-service.js';
import { consumeRateLimit } from '../src/rate-limit.js';
import { getPublicCatalog, getPublicNews } from '../src/catalog-service.js';

class MemoryRepository {
  constructor(seed = {}) {
    this.tables = new Map(Object.entries(seed).map(([table, rows]) => [table, rows.map((row, index) => ({ $id: row.$id || `${table}-${index + 1}`, ...row }))]));
    this.sequence = 100;
  }
  rows(table) { if (!this.tables.has(table)) this.tables.set(table, []); return this.tables.get(table); }
  async list(table, filters = {}) {
    let rows = [...this.rows(table)];
    for (const [key, expected] of Object.entries(filters.equal || {})) {
      const values = Array.isArray(expected) ? expected.map(String) : [String(expected)];
      rows = rows.filter((row) => values.includes(String(row[key])));
    }
    for (const [key, query] of Object.entries(filters.search || {})) rows = rows.filter((row) => String(row[key] || '').toLowerCase().includes(String(query).toLowerCase()));
    if (filters.orderDesc) rows.sort((a, b) => String(b[filters.orderDesc] || '').localeCompare(String(a[filters.orderDesc] || '')));
    if (filters.orderAsc) rows.sort((a, b) => String(a[filters.orderAsc] || '').localeCompare(String(b[filters.orderAsc] || '')));
    const offset = Math.max(0, Number(filters.offset) || 0);
    return rows.slice(offset, offset + (filters.limit || 50));
  }
  async listAll(table, filters = {}) { return this.list(table, { ...filters, limit: 10000 }); }
  async findOne(table, filters) { return (await this.list(table, { ...filters, limit: 1 }))[0] || null; }
  async get(table, rowId) { return this.rows(table).find((row) => row.$id === rowId) || null; }
  async create(table, data, rowId = `row-${++this.sequence}`) { const row = { $id: rowId, ...data }; this.rows(table).push(row); return row; }
  async update(table, rowId, data) { const row = await this.get(table, rowId); if (!row) throw Object.assign(new Error('Fila no encontrada.'), { status: 404 }); Object.assign(row, data); return row; }
  async delete(table, rowId) { const rows = this.rows(table); const index = rows.findIndex((row) => row.$id === rowId); if (index >= 0) rows.splice(index, 1); }
}

function seed() {
  return new MemoryRepository({
    profiles: [
      { $id: 'profile-1', user_id: 'user-1', minecraft_uuid: 'a'.repeat(32), minecraft_name: 'Martin', status: 'active' },
      { $id: 'profile-2', user_id: 'user-2', minecraft_uuid: 'b'.repeat(32), minecraft_name: 'AlexTest', status: 'active' }
    ],
    admin_roles: [{ user_id: 'admin-1', discord_user_id: '1', guild_id: '1308300647497601104', role_id: '1408681068248174622', status: 'active' }]
  });
}

test('amistades, búsqueda, presencia, chat e historial realizan operaciones reales', async () => {
  const repo = seed();
  assert.equal((await searchSocialUsers(repo, 'user-1', 'Alex'))[0].minecraftName, 'AlexTest');
  const sent = await performSocialAction(repo, 'user-1', { action: 'request.send', targetId: 'user-2' });
  let receiver = await getSocialState(repo, 'user-2');
  assert.equal(receiver.incomingRequests.length, 1);
  await performSocialAction(repo, 'user-2', { action: 'request.accept', targetId: sent.request.$id });
  let sender = await getSocialState(repo, 'user-1');
  assert.equal(sender.friends[0].minecraftName, 'AlexTest');
  await performSocialAction(repo, 'user-1', { action: 'presence.update', presence: 'online', activity: 'En el Launcher' });
  const opened = await performSocialAction(repo, 'user-1', { action: 'conversation.open', targetId: 'user-2' });
  await performSocialAction(repo, 'user-1', { action: 'message.send', targetId: opened.conversationId, message: 'Hola desde Obsidian' });
  const history = await getConversation(repo, 'user-2', opened.conversationId);
  assert.equal(history.messages[0].content, 'Hola desde Obsidian');
  await performSocialAction(repo, 'user-1', { action: 'conversation.read', targetId: opened.conversationId });
  await performSocialAction(repo, 'user-1', { action: 'user.block', targetId: 'user-2' });
  sender = await getSocialState(repo, 'user-1');
  assert.equal(sender.friends.length, 0);
  assert.equal(sender.blockedUsers.length, 1);
});
test('los códigos se almacenan con scrypt y conceden acceso sin exponer el valor', async () => {
  const repo = seed();
  const secret = createAccessCodeSecret('Obsidian-Privado-2026');
  assert(!JSON.stringify(secret).includes('Obsidian-Privado-2026'));
  await repo.create('access_codes', { project_id: 'project-1', ...secret, label: 'Prueba', status: 'active', max_uses: 2, use_count: 0, expires_at: null, created_by: 'admin-1', created_at: new Date().toISOString() }, 'code-1');
  const result = await validateProjectCode(repo, 'user-1', 'project-1', 'Obsidian-Privado-2026');
  assert.equal(result.granted, true);
  assert.equal(repo.rows('entitlements')[0].source, 'code');
  assert.equal(repo.rows('access_codes')[0].use_count, 1);
  await assert.rejects(validateProjectCode(repo, 'user-2', 'project-1', 'incorrecta'), /incorrecto/);
});

test('Microsoft/Minecraft crea una identidad verificada y un JWT corto', async () => {
  const repo = seed();
  const createdUsers = [];
  const users = {
    async create(data) { createdUsers.push(data); return data; },
    async listSessions() { return { sessions: [] }; },
    async deleteSession() {},
    async createSession({ userId }) { return { $id: 'session-1', userId }; },
    async createJWT() { return { jwt: 'signed-user-jwt' }; }
  };
  const fetchImpl = async () => ({ ok: true, async json() { return { id: 'c'.repeat(32), name: 'PizzhaMC', skins: [{ state: 'ACTIVE', url: 'http://textures.minecraft.net/texture/demo' }] }; } });
  const result = await exchangeMinecraftIdentity(repo, users, 'valid.minecraft.token', { fetchImpl });
  assert.equal(result.userId, `mc_${'c'.repeat(32)}`);
  assert.equal(result.jwt, 'signed-user-jwt');
  assert.equal(createdUsers.length, 1);
  assert.equal(repo.rows('profiles')[2].minecraft_name, 'PizzhaMC');
  assert.equal(repo.rows('identity_links')[0].verified, true);
  assert(!JSON.stringify(result).includes('valid.minecraft.token'));
});

test('Discord enlaza la identidad y activa administración solo con el rol configurado', async () => {
  const repo = seed();
  const replies = [
    { ok: true, async json() { return { id: 'discord-1', username: 'Pizzha', global_name: 'PizzhaMC' }; } },
    { ok: true, async json() { return { roles: ['1408681068248174622'] }; } }
  ];
  const result = await linkDiscordIdentity(repo, 'admin-1', 'valid.discord.token', { fetchImpl: async () => replies.shift() });
  assert.equal(result.authorized, true);
  assert.equal(repo.rows('identity_links')[0].provider, 'discord');
  assert.equal(repo.rows('admin_roles')[0].status, 'active');
});

test('el intercambio público limita intentos por IP sin guardar la dirección', async () => {
  const repo = seed();
  const now = new Date('2026-11-27T20:30:20.000Z');
  await consumeRateLimit(repo, '203.0.113.20', 'minecraft_exchange', 2, now);
  await consumeRateLimit(repo, '203.0.113.20', 'minecraft_exchange', 2, now);
  await assert.rejects(consumeRateLimit(repo, '203.0.113.20', 'minecraft_exchange', 2, now), /Demasiados intentos/);
  const stored = repo.rows('rate_limits')[0];
  assert.equal(stored.count, 2);
  assert.equal(stored.subject_hash.length, 64);
  assert(!JSON.stringify(stored).includes('203.0.113.20'));
});

test('el administrador exige rol backend, crea recursos y registra auditoría', async () => {
  const repo = seed();
  await assert.rejects(getAdminDashboard(repo, 'user-1'), /rol administrativo/);
  const created = await performAdminAction(repo, 'admin-1', {
    action: 'project.create', requestId: 'request-1', resource: 'project', targetId: '',
    data: { slug: 'nuevo-pack', name: 'Nuevo Pack', summary: 'Prueba', visibility: 'draft', requiresCode: true }
  });
  assert.equal(created.resource.name, 'Nuevo Pack');
  const version = await performAdminAction(repo, 'admin-1', {
    action: 'version.create', requestId: 'request-version', resource: 'version', targetId: '',
    data: { projectId: created.resource.$id, version: '1.0.0', minecraftVersion: '1.21.8', loader: 'neoforge', loaderVersion: '21.8.53', manifestFileId: 'manifest-1', changelog: 'Versión inicial' }
  });
  assert.equal(version.resource.status, 'draft');
  assert.equal(version.resource.archive_format, 'manifest');
  const revoked = await performAdminAction(repo, 'admin-1', {
    action: 'version.revoke', requestId: 'request-revoke', resource: 'version', targetId: version.resource.$id, data: {}
  });
  assert.equal(revoked.resource.status, 'revoked');
  const code = await performAdminAction(repo, 'admin-1', {
    action: 'access-code.create', requestId: 'request-2', resource: 'access_code', targetId: '',
    data: { projectId: created.resource.$id, code: 'Codigo-Seguro-2026', label: 'Equipo' }
  });
  assert.equal(code.resource.label, 'Equipo');
  assert.equal('code_hash' in code.resource, false);
  assert.equal(repo.rows('audit_events').length, 4);
});

test('ocultar, mostrar, desactivar y reactivar persisten sin archivar ni eliminar', async () => {
  const repo = seed();
  const created = await performAdminAction(repo, 'admin-1', {
    action: 'project.create', requestId: 'state-create', resource: 'project', targetId: '',
    data: { slug: 'estado-pack', name: 'Estado Pack', visibility: 'private', status: 'active' }
  });
  const id = created.resource.$id;
  await performAdminAction(repo, 'admin-1', { action: 'project.visibility', requestId: 'state-hide', resource: 'project', targetId: id, data: { visibility: 'unlisted' } });
  assert.equal((await repo.get('projects', id)).visibility, 'unlisted');
  assert.equal((await repo.get('projects', id)).status, 'active');
  await performAdminAction(repo, 'admin-1', { action: 'project.visibility', requestId: 'state-show', resource: 'project', targetId: id, data: { visibility: 'private' } });
  await performAdminAction(repo, 'admin-1', { action: 'project.status', requestId: 'state-disable', resource: 'project', targetId: id, data: { status: 'blocked' } });
  assert.equal((await repo.get('projects', id)).visibility, 'private');
  assert.equal((await repo.get('projects', id)).status, 'blocked');
  await performAdminAction(repo, 'admin-1', { action: 'project.status', requestId: 'state-enable', resource: 'project', targetId: id, data: { status: 'active' } });
  assert.equal((await repo.get('projects', id)).status, 'active');
  assert.equal(repo.rows('projects').length, 1);
});

test('creación y publicación son idempotentes ante reintentos y explican colisiones únicas', async () => {
  const repo = seed();
  const project = await performAdminAction(repo, 'admin-1', {
    action: 'project.create', requestId: 'idem-project-1', resource: 'project', targetId: '',
    data: { slug: 'pack-idempotente', name: 'Pack Idempotente', visibility: 'private', status: 'active' }
  });
  await assert.rejects(performAdminAction(repo, 'admin-1', {
    action: 'project.create', requestId: 'idem-project-2', resource: 'project', targetId: '',
    data: { slug: 'pack-idempotente', name: 'Otro nombre', visibility: 'draft', status: 'active' }
  }), /Ya existe una instancia con el slug/);

  const versionPayload = { action: 'version.create', resource: 'version', targetId: '', data: { projectId: project.resource.$id, version: '1.0.0', minecraftVersion: '1.21.1', loader: 'neoforge', loaderVersion: '21.1.1', manifestFileId: 'manifest-idempotente' } };
  const firstVersion = await performAdminAction(repo, 'admin-1', { ...versionPayload, requestId: 'idem-version-1' });
  const retriedVersion = await performAdminAction(repo, 'admin-1', { ...versionPayload, requestId: 'idem-version-2' });
  assert.equal(retriedVersion.resource.$id, firstVersion.resource.$id);

  const filePayload = { action: 'file.create', resource: 'file', targetId: '', data: { versionId: firstVersion.resource.$id, path: 'archives/pack.zip', kind: 'other', sha256: 'a'.repeat(64), size: 100, storageFileId: 'release-idempotente', downloadUrl: 'https://github.com/Pizzha541/testmodpack/releases/download/demo/pack.zip', clientPolicy: 'replace' } };
  const firstFile = await performAdminAction(repo, 'admin-1', { ...filePayload, requestId: 'idem-file-1' });
  const retriedFile = await performAdminAction(repo, 'admin-1', { ...filePayload, requestId: 'idem-file-2' });
  assert.equal(retriedFile.resource.$id, firstFile.resource.$id);
  await assert.rejects(performAdminAction(repo, 'admin-1', { ...filePayload, requestId: 'idem-file-3', data: { ...filePayload.data, sha256: 'b'.repeat(64) } }), /otro SHA-256/);
});

test('eliminación preparada borra solo el proyecto indicado y limpia relaciones sin huérfanos', async () => {
  const repo = seed();
  const project = await performAdminAction(repo, 'admin-1', { action: 'project.create', requestId: 'delete-create', resource: 'project', targetId: '', data: { slug: 'qa-delete-only', name: 'QA Delete Only', visibility: 'private', status: 'active' } });
  const projectId = project.resource.$id;
  const version = await performAdminAction(repo, 'admin-1', { action: 'version.create', requestId: 'delete-version', resource: 'version', targetId: '', data: { projectId, version: '1.0.0', minecraftVersion: '1.21.1', loader: 'neoforge', manifestFileId: 'manifest-delete' } });
  await performAdminAction(repo, 'admin-1', { action: 'file.create', requestId: 'delete-file', resource: 'file', targetId: '', data: { versionId: version.resource.$id, path: 'mods/test.jar', kind: 'mod', sha256: 'a'.repeat(64), size: 1, storageFileId: 'external-test', downloadUrl: 'https://cdn.modrinth.com/data/test.jar' } });
  await repo.create('access_codes', { project_id: projectId, code_hash: 'hash', code_salt: 'salt' }, 'delete-code');
  await repo.create('entitlements', { user_id: 'user-1', project_id: projectId }, 'delete-entitlement');
  await repo.create('news', { slug: 'delete-news', title: 'Noticia', body: 'Texto', project_slug: 'qa-delete-only', status: 'draft' }, 'delete-news');
  await repo.create('conversations', { kind: 'project', project_id: projectId }, 'delete-conversation');
  await repo.create('presence', { user_id: 'user-1', project_id: projectId }, 'delete-presence');

  const plan = await performAdminAction(repo, 'admin-1', { action: 'project.delete.plan', requestId: 'delete-plan', resource: 'project', targetId: projectId, data: {} });
  assert.deepEqual(plan.resource.counts, { versions: 1, files: 1, codes: 1, entitlements: 1, newsLinks: 1, conversations: 1, presence: 1, releases: 0 });
  const prepared = await performAdminAction(repo, 'admin-1', { action: 'project.delete.prepare', requestId: 'delete-prepare', resource: 'project', targetId: projectId, data: { confirmSlug: 'qa-delete-only', allowActive: true } });
  assert.equal((await repo.get('projects', projectId)).status, 'archived');
  const deleted = await performAdminAction(repo, 'admin-1', { action: 'project.delete.commit', requestId: 'delete-commit', resource: 'project', targetId: projectId, data: { jobId: prepared.resource.jobId } });
  assert.equal(deleted.resource.status, 'deleted');
  assert.equal(await repo.get('projects', projectId), null);
  assert.equal(repo.rows('project_versions').length, 0);
  assert.equal(repo.rows('project_files').length, 0);
  assert.equal(repo.rows('access_codes').length, 0);
  assert.equal(repo.rows('entitlements').length, 0);
  assert.equal((await repo.get('news', 'delete-news')).project_slug, null);
  assert.equal((await repo.get('conversations', 'delete-conversation')).project_id, null);
  assert.equal((await repo.get('presence', 'delete-presence')).project_id, null);
  assert.equal(repo.rows('publication_jobs')[0].status, 'completed');
});

test('Noticias guarda borradores, edita, programa, publica, despublica y elimina con confirmación', async () => {
  const repo = seed();
  const created = await performAdminAction(repo, 'admin-1', { action: 'news.create', requestId: 'news-create', resource: 'news', targetId: '', data: { slug: 'noticia-qa', title: 'Noticia QA', excerpt: 'Resumen', body: '# Contenido', category: 'launcher', imageUrl: 'https://example.com/banner.webp', tags: ['qa', 'launcher'], featured: true, priority: 10 } });
  const id = created.resource.$id;
  assert.equal(created.resource.status, 'draft');
  const edited = await performAdminAction(repo, 'admin-1', { action: 'news.update', requestId: 'news-update', resource: 'news', targetId: id, data: { ...created.resource, body: '# Contenido editado', status: 'scheduled', publishAt: '2030-01-01T00:00:00.000Z', tags: ['qa'] } });
  assert.equal(edited.resource.status, 'scheduled');
  await performAdminAction(repo, 'admin-1', { action: 'news.publish', requestId: 'news-publish', resource: 'news', targetId: id, data: {} });
  assert.equal((await repo.get('news', id)).status, 'published');
  await performAdminAction(repo, 'admin-1', { action: 'news.unpublish', requestId: 'news-unpublish', resource: 'news', targetId: id, data: {} });
  assert.equal((await repo.get('news', id)).status, 'draft');
  await assert.rejects(performAdminAction(repo, 'admin-1', { action: 'news.delete', requestId: 'news-delete-bad', resource: 'news', targetId: id, data: { confirmSlug: 'otro' } }), /Escribe exactamente/);
  await performAdminAction(repo, 'admin-1', { action: 'news.delete', requestId: 'news-delete', resource: 'news', targetId: id, data: { confirmSlug: 'noticia-qa' } });
  assert.equal(await repo.get('news', id), null);
});

test('el catálogo público solo entrega proyectos activos con versión publicada', async () => {
  const repo = new MemoryRepository({
    projects: [
      { $id: 'project-1', slug: 'pack-publico', name: 'Pack Público', summary: 'Listo', visibility: 'public', status: 'active', current_version_id: 'version-1', hero_file_id: null, requires_code: false },
      { $id: 'project-2', slug: 'borrador', name: 'Borrador', visibility: 'draft', status: 'active', current_version_id: 'version-2' },
      { $id: 'project-3', slug: 'pack-privado', name: 'Pack Privado', visibility: 'private', status: 'active', current_version_id: 'version-3', requires_code: true, access_type: 'code' }
    ],
    project_versions: [
      { $id: 'version-1', project_id: 'project-1', version: '1.2.0', minecraft_version: '1.21.1', loader: 'neoforge', loader_version: '21.1.1', changelog: 'Cambio seguro', archive_file_id: 'archive-1', archive_format: 'zip', manifest_url: 'https://github.com/Pizzha541/testmodpack/releases/download/pack-publico-v1.2.0/manifest.json', archive_url: 'https://github.com/Pizzha541/testmodpack/releases/download/pack-publico-v1.2.0/pack-publico.zip', status: 'published' },
      { $id: 'version-2', project_id: 'project-2', version: '0.1.0', minecraft_version: '1.21.1', loader: 'fabric', status: 'draft' },
      { $id: 'version-3', project_id: 'project-3', version: '1.0.0', minecraft_version: '1.21.1', loader: 'fabric', archive_file_id: 'archive-3', archive_format: 'zip', archive_url: 'https://github.com/Pizzha541/testmodpack/releases/download/private/pack.zip', status: 'published' }
    ],
    project_files: [{ $id: 'archive-1', version_id: 'version-1', path: 'archives/pack-publico.zip', kind: 'other', size: 25, sha256: 'a'.repeat(64) }, { $id: 'archive-3', version_id: 'version-3', path: 'archives/pack.zip', kind: 'other', size: 30, sha256: 'b'.repeat(64) }],
    news: [{ slug: 'hola', title: 'Hola', body: 'Contenido', status: 'published', publish_at: '2026-11-27T00:00:00.000Z' }]
  });
  const catalog = await getPublicCatalog(repo);
  assert.equal(catalog.projects.length, 2);
  assert.equal(catalog.projects[0].id, 'pack-publico');
  assert.match(catalog.projects[0].manifest_url, /manifest\.json$/);
  assert.match(catalog.projects[0].file.url, /pack-publico\.zip$/);
  assert.equal(catalog.projects[1].access.type, 'code');
  assert.equal((await getPublicNews(repo)).news.length, 1);
});

