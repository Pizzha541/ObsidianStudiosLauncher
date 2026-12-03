import { ADMIN_DISCORD } from './config.js';
import { createAccessCodeSecret } from './access-service.js';
import { createHash } from 'node:crypto';

const isoNow = () => new Date().toISOString();
const PROJECT_VISIBILITIES = new Set(['public', 'private', 'unlisted', 'draft']);
const PROJECT_STATUSES = new Set(['active', 'blocked', 'archived']);
const LOADERS = new Set(['vanilla', 'forge', 'neoforge', 'fabric', 'quilt']);
const FILE_KINDS = new Set(['mod', 'config', 'shader', 'resourcepack', 'datapack', 'script', 'library', 'other']);
const FILE_POLICIES = new Set(['replace', 'preserve', 'delete']);
const NEWS_STATUSES = new Set(['draft', 'scheduled', 'published', 'archived']);

function requiredText(value, label, max = 200) {
  const normalized = String(value || '').trim().slice(0, max);
  if (!normalized) throw Object.assign(new Error(`${label} es obligatorio.`), { status: 400 });
  return normalized;
}
function optionalText(value, max = 12000) {
  const normalized = String(value || '').trim().slice(0, max);
  return normalized || null;
}

function enumValue(value, allowed, label) {
  const normalized = String(value || '');
  if (!allowed.has(normalized)) throw Object.assign(new Error(`${label} no válido.`), { status: 400 });
  return normalized;
}

function conflict(message) {
  return Object.assign(new Error(message), { status: 409 });
}

function safeHttpsUrl(value, label = 'La URL') {
  const text = optionalText(value, 2048);
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:') throw new Error();
    return url.toString();
  } catch {
    throw Object.assign(new Error(`${label} debe usar HTTPS.`), { status: 400 });
  }
}

function jsonField(value, label, maximum = 4000) {
  if (value == null || value === '') return null;
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  if (serialized.length > maximum) throw Object.assign(new Error(`${label} supera el límite permitido.`), { status: 400 });
  try { JSON.parse(serialized); } catch { throw Object.assign(new Error(`${label} no contiene JSON válido.`), { status: 400 }); }
  return serialized;
}

function newsAction(value, currentValue) {
  if (value === undefined) return currentValue || null;
  if (!value) return null;
  const action = typeof value === 'string' ? JSON.parse(value) : value;
  if (action.type !== 'external') throw Object.assign(new Error('La acción de Noticias no es compatible.'), { status: 400 });
  return JSON.stringify({ type: 'external', label: requiredText(action.label || 'Abrir enlace', 'El texto del enlace', 80), value: safeHttpsUrl(action.value, 'El enlace de la noticia') });
}

function normalizedNewsData(data = {}, current = {}, userId, now) {
  const status = enumValue(data.status ?? current.status ?? 'draft', NEWS_STATUSES, 'Estado de la noticia');
  let publishAt = data.publishAt === undefined ? current.publish_at : optionalText(data.publishAt, 40);
  if (publishAt && !Number.isFinite(Date.parse(publishAt))) throw Object.assign(new Error('La fecha de publicación no es válida.'), { status: 400 });
  if (status === 'published' && !publishAt) publishAt = now;
  return {
    slug: requiredText(data.slug ?? current.slug, 'El slug', 120).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, ''),
    title: requiredText(data.title ?? current.title, 'El título', 200),
    excerpt: data.excerpt === undefined ? current.excerpt : optionalText(data.excerpt, 1000),
    body: requiredText(data.body ?? current.body, 'El contenido', 12000),
    category: data.category === undefined ? current.category : optionalText(data.category, 80),
    image_file_id: current.image_file_id || null,
    image_url: data.imageUrl === undefined ? current.image_url : safeHttpsUrl(data.imageUrl, 'La imagen'),
    project_slug: data.projectSlug === undefined ? current.project_slug : optionalText(data.projectSlug, 100),
    version: data.version === undefined ? current.version : optionalText(data.version, 64),
    featured: data.featured === undefined ? Boolean(current.featured) : Boolean(data.featured),
    priority: Math.max(-1000, Math.min(1000, Number(data.priority === undefined ? current.priority : data.priority) || 0)),
    action_json: newsAction(data.action, current.action_json),
    tags_json: data.tags === undefined ? current.tags_json : jsonField(Array.isArray(data.tags) ? [...new Set(data.tags.map((item) => String(item).trim()).filter(Boolean))].slice(0, 20) : data.tags, 'Las etiquetas'),
    status,
    publish_at: publishAt || null,
    author_id: current.author_id || userId,
    created_at: current.created_at || now,
    updated_at: now
  };
}

function rowData(row) {
  const copy = { ...row };
  for (const key of Object.keys(copy)) if (key.startsWith('$')) delete copy[key];
  delete copy.databaseId;
  delete copy.tableId;
  return copy;
}

async function allRows(repo, table, filters = {}) {
  return repo.listAll ? repo.listAll(table, filters) : repo.list(table, { ...filters, limit: 10000 });
}

async function projectDeletePlan(repo, projectId) {
  const project = await repo.get('projects', projectId);
  if (!project) throw Object.assign(new Error('Proyecto no encontrado.'), { status: 404 });
  const versions = await allRows(repo, 'project_versions', { equal: { project_id: projectId } });
  const versionIds = new Set(versions.map((item) => item.$id));
  const [allFiles, codes, entitlements, news, conversations, presence] = await Promise.all([
    allRows(repo, 'project_files'),
    allRows(repo, 'access_codes', { equal: { project_id: projectId } }),
    allRows(repo, 'entitlements', { equal: { project_id: projectId } }),
    allRows(repo, 'news', { equal: { project_slug: project.slug } }),
    allRows(repo, 'conversations', { equal: { project_id: projectId } }),
    allRows(repo, 'presence', { equal: { project_id: projectId } })
  ]);
  const files = allFiles.filter((item) => versionIds.has(item.version_id));
  const releaseTags = [...new Set(versions.filter((item) => /github\.com\/Pizzha541\/testmodpack\/releases\/download\//i.test(`${item.archive_url || ''} ${item.manifest_url || ''}`)).map((item) => `${project.slug}-v${item.version}`).filter(Boolean))];
  return { project, versions, files, codes, entitlements, news, conversations, presence, releaseTags, counts: { versions: versions.length, files: files.length, codes: codes.length, entitlements: entitlements.length, newsLinks: news.length, conversations: conversations.length, presence: presence.length, releases: releaseTags.length } };
}

async function restoreRows(repo, removed) {
  const failures = [];
  for (const entry of [...removed].reverse()) {
    try { await repo.create(entry.table, rowData(entry.row), entry.row.$id); } catch (error) { failures.push(`${entry.table}:${entry.row.$id}`); }
  }
  return failures;
}

async function requireDraftVersion(repo, versionId) {
  const version = await repo.get('project_versions', versionId);
  if (!version) throw Object.assign(new Error('Versión no encontrada.'), { status: 404 });
  if (version.status !== 'draft') throw Object.assign(new Error('Solo se puede modificar contenido de una versión en borrador.'), { status: 409 });
  return version;
}

export async function requireAdmin(repo, userId) {
  const role = await repo.findOne('admin_roles', { equal: { user_id: userId, status: 'active', guild_id: ADMIN_DISCORD.guildId, role_id: ADMIN_DISCORD.roleId } });
  if (!role) throw Object.assign(new Error('Se requiere un rol administrativo activo y verificado por el backend.'), { status: 403 });
  return role;
}

export async function getAdminDashboard(repo, userId) {
  await requireAdmin(repo, userId);
  const [users, projects, versions, reports, news, codes, audits] = await Promise.all([
    repo.list('profiles', { limit: 100 }), repo.list('projects', { limit: 100 }),
    repo.list('project_versions', { limit: 100 }),
    repo.list('reports', { equal: { status: ['open', 'reviewing'] }, limit: 100 }),
    repo.list('news', { limit: 100 }), repo.list('access_codes', { equal: { status: 'active' }, limit: 100 }),
    repo.list('audit_events', { orderDesc: 'created_at', limit: 20 })
  ]);
  return {
    authorized: true,
    counts: { users: users.length, projects: projects.length, versions: versions.length, privateProjects: projects.filter((project) => project.visibility === 'private').length, pendingReports: reports.length, news: news.length, activeCodes: codes.length },
    recentAudit: audits.map(({ metadata_json, ...row }) => ({ ...row, metadata: metadata_json ? JSON.parse(metadata_json) : null }))
  };
}

export async function listAdminResource(repo, userId, resource, query = '') {
  await requireAdmin(repo, userId);
  const map = { users: 'profiles', projects: 'projects', versions: 'project_versions', reports: 'reports', news: 'news', codes: 'access_codes', audit: 'audit_events' };
  const table = map[resource];
  if (!table) throw Object.assign(new Error('Recurso administrativo no permitido.'), { status: 404 });
  const filters = { orderDesc: ['reports', 'audit'].includes(resource) ? 'created_at' : '', limit: 100 };
  let rows = await allRows(repo, table, filters);
  if (query) {
    const field = resource === 'users' ? 'minecraft_name' : resource === 'projects' ? 'name' : resource === 'news' ? 'title' : '';
    if (field) rows = rows.filter((row) => String(row[field] || '').toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  }
  if (resource === 'projects') {
    const [versions, files, codes, audits] = await Promise.all([
      allRows(repo, 'project_versions'),
      allRows(repo, 'project_files'),
      allRows(repo, 'access_codes'),
      allRows(repo, 'audit_events', { orderDesc: 'created_at' })
    ]);
    return rows.map((project) => {
      const projectVersions = versions.filter((version) => version.project_id === project.$id);
      const currentVersion = projectVersions.find((version) => version.$id === project.current_version_id) || projectVersions[0] || null;
      const versionIds = new Set(projectVersions.map((version) => version.$id));
      const projectCodes = codes.filter((code) => code.project_id === project.$id).map(({ code_hash, code_salt, ...safe }) => safe);
      return { ...project, currentVersion, versions: projectVersions, files: files.filter((file) => versionIds.has(file.version_id)), codes: projectCodes, history: audits.filter((event) => event.resource_id === project.$id), version_count: projectVersions.length, file_count: files.filter((file) => versionIds.has(file.version_id)).length, active_code_count: projectCodes.filter((code) => code.status === 'active').length };
    });
  }
  if (resource === 'codes') return rows.map(({ code_hash, code_salt, ...safe }) => safe);
  return rows;
}

async function audit(repo, actorId, action, resourceType, resourceId, requestId, metadata = {}) {
  return repo.create('audit_events', { actor_id: actorId, action, resource_type: resourceType, resource_id: resourceId || null, request_id: requestId, metadata_json: JSON.stringify(metadata), created_at: isoNow() });
}

export async function performAdminAction(repo, userId, payload) {
  await requireAdmin(repo, userId);
  const now = isoNow();
  const requestId = payload.requestId;
  let result;
  switch (payload.action) {
    case 'user.status':
      if (!['active', 'suspended'].includes(payload.data.status)) throw Object.assign(new Error('Estado de usuario no válido.'), { status: 400 });
      result = await repo.update('profiles', payload.targetId, { status: payload.data.status, updated_at: now });
      break;
    case 'report.status':
      if (!['reviewing', 'resolved', 'dismissed'].includes(payload.data.status)) throw Object.assign(new Error('Estado de reporte no válido.'), { status: 400 });
      result = await repo.update('reports', payload.targetId, { status: payload.data.status, assigned_to: userId, resolved_at: ['resolved', 'dismissed'].includes(payload.data.status) ? now : null });
      break;
    case 'project.create': {
      const slug = requiredText(payload.data.slug, 'El slug', 100).toLowerCase();
      const existing = await repo.findOne('projects', { equal: { slug } });
      if (existing) throw conflict(`Ya existe una instancia con el slug "${slug}". Ábrela desde la lista o usa un slug diferente.`);
      try {
        result = await repo.create('projects', { slug, name: requiredText(payload.data.name, 'El nombre', 160), summary: optionalText(payload.data.summary, 1000), visibility: enumValue(payload.data.visibility || 'draft', PROJECT_VISIBILITIES, 'Visibilidad'), status: enumValue(payload.data.status || 'active', PROJECT_STATUSES, 'Estado'), current_version_id: null, hero_file_id: null, requires_code: Boolean(payload.data.requiresCode), image_url: optionalText(payload.data.imageUrl, 2048), trailer_url: optionalText(payload.data.trailerUrl, 2048), featured: Boolean(payload.data.featured), access_type: payload.data.accessType || (payload.data.requiresCode ? 'code' : 'public'), discord_guild_id: optionalText(payload.data.discordGuildId, 36), discord_role_id: optionalText(payload.data.discordRoleId, 36), created_by: userId, created_at: now, updated_at: now });
      } catch (error) {
        if (/unique column constraint/i.test(error.message || '')) throw conflict(`El slug "${slug}" fue registrado por otra operación. Actualiza la lista antes de reintentar.`);
        throw error;
      }
      break;
    }
    case 'project.update': {
      const current = await repo.get('projects', payload.targetId);
      if (!current) throw Object.assign(new Error('Proyecto no encontrado.'), { status: 404 });
      result = await repo.update('projects', payload.targetId, { name: requiredText(payload.data.name ?? current.name, 'El nombre', 160), summary: payload.data.summary === undefined ? current.summary : optionalText(payload.data.summary, 1000), visibility: enumValue(payload.data.visibility ?? current.visibility, PROJECT_VISIBILITIES, 'Visibilidad'), status: enumValue(payload.data.status ?? current.status, PROJECT_STATUSES, 'Estado'), requires_code: payload.data.requiresCode === undefined ? Boolean(current.requires_code) : Boolean(payload.data.requiresCode), image_url: payload.data.imageUrl === undefined ? current.image_url : optionalText(payload.data.imageUrl, 2048), trailer_url: payload.data.trailerUrl === undefined ? current.trailer_url : optionalText(payload.data.trailerUrl, 2048), featured: payload.data.featured === undefined ? Boolean(current.featured) : Boolean(payload.data.featured), access_type: payload.data.accessType || current.access_type || (payload.data.requiresCode ? 'code' : 'public'), discord_guild_id: payload.data.discordGuildId === undefined ? current.discord_guild_id : optionalText(payload.data.discordGuildId, 36), discord_role_id: payload.data.discordRoleId === undefined ? current.discord_role_id : optionalText(payload.data.discordRoleId, 36), updated_at: now });
      break;
    }
    case 'project.visibility':
      result = await repo.update('projects', payload.targetId, { visibility: enumValue(payload.data.visibility, PROJECT_VISIBILITIES, 'Visibilidad'), updated_at: now });
      break;
    case 'project.status':
      result = await repo.update('projects', payload.targetId, { status: enumValue(payload.data.status, PROJECT_STATUSES, 'Estado'), updated_at: now });
      break;
    case 'project.archive':
      result = await repo.update('projects', payload.targetId, { status: 'archived', visibility: 'unlisted', updated_at: now });
      break;
    case 'project.delete.plan': {
      const plan = await projectDeletePlan(repo, payload.targetId);
      result = { $id: plan.project.$id, name: plan.project.name, slug: plan.project.slug, status: plan.project.status, visibility: plan.project.visibility, counts: plan.counts, releaseTags: plan.releaseTags };
      break;
    }
    case 'project.delete.prepare': {
      const plan = await projectDeletePlan(repo, payload.targetId);
      if (requiredText(payload.data.confirmSlug, 'La confirmación', 100) !== plan.project.slug) throw Object.assign(new Error(`Escribe exactamente ${plan.project.slug} para confirmar la eliminación.`), { status: 400 });
      if (plan.project.status === 'active' && payload.data.allowActive !== true) throw conflict('El proyecto está activo. Debes confirmar expresamente la eliminación de un proyecto activo.');
      const marker = `prepared|${plan.project.visibility}|${plan.project.status}`.slice(0, 64);
      const job = await repo.create('publication_jobs', { kind: 'cleanup', resource_id: payload.targetId, status: 'running', attempts: 1, run_after: now, locked_until: null, error_code: marker, created_by: userId, created_at: now, updated_at: now });
      try {
        await repo.update('projects', payload.targetId, { status: 'archived', visibility: 'unlisted', updated_at: now });
      } catch (error) {
        try { await repo.update('publication_jobs', job.$id, { status: 'failed', error_code: 'prepare_failed', updated_at: now }); } catch {}
        throw error;
      }
      result = { $id: payload.targetId, status: 'prepared', jobId: job.$id, counts: plan.counts, releaseTags: plan.releaseTags, previous: { visibility: plan.project.visibility, status: plan.project.status } };
      break;
    }
    case 'project.delete.abort': {
      const job = await repo.get('publication_jobs', requiredText(payload.data.jobId, 'El trabajo', 64));
      if (!job || job.kind !== 'cleanup' || job.resource_id !== payload.targetId || job.status !== 'running') throw conflict('No existe una eliminación preparada que pueda cancelarse.');
      const [, visibility = 'unlisted', status = 'archived'] = String(job.error_code || '').split('|');
      const project = await repo.get('projects', payload.targetId);
      if (project) await repo.update('projects', payload.targetId, { visibility: PROJECT_VISIBILITIES.has(visibility) ? visibility : 'unlisted', status: PROJECT_STATUSES.has(status) ? status : 'archived', updated_at: now });
      await repo.update('publication_jobs', job.$id, { status: 'cancelled', locked_until: null, error_code: optionalText(payload.data.reason, 64) || 'cancelled', updated_at: now });
      result = { $id: payload.targetId, status: 'cancelled', jobId: job.$id };
      break;
    }
    case 'project.delete.commit': {
      const job = await repo.get('publication_jobs', requiredText(payload.data.jobId, 'El trabajo', 64));
      if (!job || job.kind !== 'cleanup' || job.resource_id !== payload.targetId || job.status !== 'running') throw conflict('La eliminación no está preparada o ya terminó.');
      const plan = await projectDeletePlan(repo, payload.targetId);
      if (plan.project.status !== 'archived' || plan.project.visibility !== 'unlisted') throw conflict('El proyecto debe permanecer archivado y oculto durante la eliminación.');
      const removed = [];
      const updated = [];
      try {
        for (const item of plan.news) { updated.push({ table: 'news', id: item.$id, data: { project_slug: item.project_slug } }); await repo.update('news', item.$id, { project_slug: null, updated_at: now }); }
        for (const item of plan.conversations) { updated.push({ table: 'conversations', id: item.$id, data: { project_id: item.project_id } }); await repo.update('conversations', item.$id, { project_id: null, updated_at: now }); }
        for (const item of plan.presence) { updated.push({ table: 'presence', id: item.$id, data: { project_id: item.project_id } }); await repo.update('presence', item.$id, { project_id: null }); }
        for (const [table, rows] of [['entitlements', plan.entitlements], ['access_codes', plan.codes], ['project_files', plan.files], ['project_versions', plan.versions], ['projects', [plan.project]]]) {
          for (const row of rows) { await repo.delete(table, row.$id); removed.push({ table, row }); }
        }
        await repo.update('publication_jobs', job.$id, { status: 'completed', locked_until: null, error_code: null, updated_at: now });
        result = { $id: payload.targetId, status: 'deleted', jobId: job.$id, counts: plan.counts, releaseTags: plan.releaseTags };
      } catch (error) {
        const restoreFailures = await restoreRows(repo, removed);
        for (const item of [...updated].reverse()) { try { await repo.update(item.table, item.id, item.data); } catch { restoreFailures.push(`${item.table}:${item.id}`); } }
        try { await repo.update('publication_jobs', job.$id, { status: 'failed', locked_until: null, error_code: restoreFailures.length ? 'rollback_incomplete' : 'delete_failed_rolled_back', updated_at: now }); } catch {}
        const detail = restoreFailures.length ? ` Rollback incompleto: ${restoreFailures.join(', ')}.` : ' Los cambios de Appwrite fueron revertidos.';
        throw Object.assign(new Error(`No se completó la eliminación.${detail}`), { status: 409, cause: error });
      }
      break;
    }
    case 'version.create': {
      if (!payload.data.projectId || !payload.data.version || !payload.data.minecraftVersion || !payload.data.loader || !payload.data.manifestFileId) throw Object.assign(new Error('La versión necesita instancia, versión, Minecraft, loader y manifiesto.'), { status: 400 });
      if (!LOADERS.has(payload.data.loader)) throw Object.assign(new Error('Loader no válido.'), { status: 400 });
      const versionName = requiredText(payload.data.version, 'La versión', 64);
      const existing = await repo.findOne('project_versions', { equal: { project_id: payload.data.projectId, version: versionName } });
      if (existing) {
        if (existing.status === 'draft') { result = existing; break; }
        throw conflict(`La versión ${versionName} ya existe con estado ${existing.status}. Usa una versión nueva.`);
      }
      try {
        result = await repo.create('project_versions', { project_id: payload.data.projectId, version: versionName, minecraft_version: requiredText(payload.data.minecraftVersion, 'La versión de Minecraft', 32), loader: payload.data.loader, loader_version: optionalText(payload.data.loaderVersion, 64), changelog: optionalText(payload.data.changelog, 12000), manifest_file_id: requiredText(payload.data.manifestFileId, 'El manifiesto', 36), archive_file_id: optionalText(payload.data.archiveFileId, 36), archive_format: ['zip', 'mrpack', 'manifest'].includes(payload.data.archiveFormat) ? payload.data.archiveFormat : 'manifest', manifest_url: optionalText(payload.data.manifestUrl, 2048), archive_url: optionalText(payload.data.archiveUrl, 2048), status: 'draft', published_at: null, created_by: userId, created_at: now });
      } catch (error) {
        if (/unique column constraint/i.test(error.message || '')) throw conflict(`La versión ${versionName} fue creada por otra operación. Actualiza y reanuda la publicación.`);
        throw error;
      }
      break;
    }
    case 'version.update': {
      const version = await requireDraftVersion(repo, payload.targetId);
      result = await repo.update('project_versions', payload.targetId, { version: requiredText(payload.data.version ?? version.version, 'La versión', 64), minecraft_version: requiredText(payload.data.minecraftVersion ?? version.minecraft_version, 'La versión de Minecraft', 32), loader: enumValue(payload.data.loader ?? version.loader, LOADERS, 'Loader'), loader_version: payload.data.loaderVersion === undefined ? version.loader_version : optionalText(payload.data.loaderVersion, 64), changelog: payload.data.changelog === undefined ? version.changelog : optionalText(payload.data.changelog, 12000), manifest_file_id: requiredText(payload.data.manifestFileId ?? version.manifest_file_id, 'El manifiesto', 36), archive_file_id: payload.data.archiveFileId === undefined ? version.archive_file_id : optionalText(payload.data.archiveFileId, 36), archive_format: ['zip', 'mrpack', 'manifest'].includes(payload.data.archiveFormat) ? payload.data.archiveFormat : version.archive_format, manifest_url: payload.data.manifestUrl === undefined ? version.manifest_url : optionalText(payload.data.manifestUrl, 2048), archive_url: payload.data.archiveUrl === undefined ? version.archive_url : optionalText(payload.data.archiveUrl, 2048) });
      break;
    }
    case 'version.publish': {
      const current = await repo.get('project_versions', payload.targetId);
      if (!current) throw Object.assign(new Error('Versión no encontrada.'), { status: 404 });
      if (current.status === 'published') { result = current; break; }
      const version = await requireDraftVersion(repo, payload.targetId);
      if (!version.manifest_url && !version.archive_url) throw Object.assign(new Error('La versión necesita una publicación verificable antes de activarse.'), { status: 409 });
      result = await repo.update('project_versions', payload.targetId, { status: 'published', published_at: now });
      await repo.update('projects', version.project_id, { current_version_id: version.$id, updated_at: now });
      break;
    }
    case 'version.revoke': {
      const version = await repo.get('project_versions', payload.targetId);
      if (!version) throw Object.assign(new Error('Versión no encontrada.'), { status: 404 });
      result = await repo.update('project_versions', payload.targetId, { status: 'revoked' });
      break;
    }
    case 'file.create': {
      await requireDraftVersion(repo, requiredText(payload.data.versionId, 'La versión', 36));
      const filePath = requiredText(payload.data.path, 'La ruta', 2048).replace(/\\/g, '/').replace(/^\/+/, '');
      if (filePath.split('/').includes('..')) throw Object.assign(new Error('La ruta del archivo no es segura.'), { status: 400 });
      const sha256 = requiredText(payload.data.sha256, 'SHA-256', 64).toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(sha256)) throw Object.assign(new Error('SHA-256 no válido.'), { status: 400 });
      const pathHash = createHash('sha256').update(filePath.normalize('NFC').toLowerCase()).digest('hex');
      const existing = await repo.findOne('project_files', { equal: { version_id: payload.data.versionId, path_hash: pathHash } });
      if (existing) {
        if (existing.sha256 === sha256) { result = existing; break; }
        throw conflict(`La ruta ${filePath} ya está registrada para esta versión con otro SHA-256. Usa una versión nueva o corrige el borrador.`);
      }
      try {
        result = await repo.create('project_files', { version_id: payload.data.versionId, path: filePath, path_hash: pathHash, kind: enumValue(payload.data.kind || 'other', FILE_KINDS, 'Tipo de archivo'), sha256, size: Math.max(0, Number(payload.data.size) || 0), storage_file_id: requiredText(payload.data.storageFileId, 'La referencia de almacenamiento', 36), download_url: optionalText(payload.data.downloadUrl, 2048), client_policy: enumValue(payload.data.clientPolicy || 'replace', FILE_POLICIES, 'Política del archivo'), created_at: now });
      } catch (error) {
        if (/unique column constraint/i.test(error.message || '')) throw conflict(`La ruta ${filePath} fue registrada por otra operación. Actualiza y reanuda la publicación.`);
        throw error;
      }
      break;
    }
    case 'file.update': {
      const file = await repo.get('project_files', payload.targetId);
      if (!file) throw Object.assign(new Error('Archivo no encontrado.'), { status: 404 });
      await requireDraftVersion(repo, file.version_id);
      result = await repo.update('project_files', payload.targetId, { kind: enumValue(payload.data.kind || file.kind, FILE_KINDS, 'Tipo de archivo'), client_policy: enumValue(payload.data.clientPolicy || file.client_policy, FILE_POLICIES, 'Política del archivo'), download_url: payload.data.downloadUrl === undefined ? file.download_url : optionalText(payload.data.downloadUrl, 2048) });
      break;
    }
    case 'file.delete': {
      const file = await repo.get('project_files', payload.targetId);
      if (!file) throw Object.assign(new Error('Archivo no encontrado.'), { status: 404 });
      await requireDraftVersion(repo, file.version_id);
      await repo.deleteDraftFile('project_files', payload.targetId, true);
      result = { $id: payload.targetId, status: 'deleted' };
      break;
    }
    case 'news.create': {
      const data = normalizedNewsData({ ...payload.data, status: payload.data.status === 'scheduled' ? 'scheduled' : 'draft' }, {}, userId, now);
      const existing = await repo.findOne('news', { equal: { slug: data.slug } });
      if (existing) throw conflict(`Ya existe una noticia con el slug "${data.slug}".`);
      result = await repo.create('news', data);
      break;
    }
    case 'news.update': {
      const current = await repo.get('news', payload.targetId);
      if (!current) throw Object.assign(new Error('Noticia no encontrada.'), { status: 404 });
      const data = normalizedNewsData({ ...payload.data, status: payload.data.status || (current.status === 'published' ? 'draft' : current.status) }, current, userId, now);
      const duplicate = await repo.findOne('news', { equal: { slug: data.slug } });
      if (duplicate && duplicate.$id !== current.$id) throw conflict(`Ya existe una noticia con el slug "${data.slug}".`);
      result = await repo.update('news', payload.targetId, data);
      break;
    }
    case 'news.publish': {
      const current = await repo.get('news', payload.targetId);
      if (!current) throw Object.assign(new Error('Noticia no encontrada.'), { status: 404 });
      if (!current.title || !current.body) throw conflict('Guarda título y contenido antes de publicar.');
      result = await repo.update('news', payload.targetId, { status: 'published', publish_at: payload.data.publishAt || current.publish_at || now, updated_at: now });
      break;
    }
    case 'news.unpublish': {
      const current = await repo.get('news', payload.targetId);
      if (!current) throw Object.assign(new Error('Noticia no encontrada.'), { status: 404 });
      result = await repo.update('news', payload.targetId, { status: 'draft', updated_at: now });
      break;
    }
    case 'news.delete': {
      const current = await repo.get('news', payload.targetId);
      if (!current) throw Object.assign(new Error('Noticia no encontrada.'), { status: 404 });
      if (requiredText(payload.data.confirmSlug, 'La confirmación', 120) !== current.slug) throw Object.assign(new Error(`Escribe exactamente ${current.slug} para confirmar.`), { status: 400 });
      await repo.delete('news', payload.targetId);
      result = { $id: payload.targetId, slug: current.slug, status: 'deleted' };
      break;
    }
    case 'access-code.create': {
      const secret = createAccessCodeSecret(payload.data.code);
      result = await repo.create('access_codes', { project_id: payload.data.projectId, ...secret, label: payload.data.label || null, status: 'active', max_uses: payload.data.maxUses ?? null, use_count: 0, expires_at: payload.data.expiresAt || null, created_by: userId, created_at: now });
      break;
    }
    case 'access-code.revoke':
      result = await repo.update('access_codes', payload.targetId, { status: 'revoked' });
      break;
    default:
      throw Object.assign(new Error('Acción administrativa no permitida.'), { status: 400 });
  }
  const auditResourceId = payload.action.startsWith('project.delete.') ? payload.targetId : (result?.$id || payload.targetId);
  await audit(repo, userId, payload.action, payload.resource || payload.action.split('.')[0], auditResourceId, requestId, { status: result?.status || null, counts: result?.counts || null, jobId: result?.jobId || null });
  if (payload.action === 'access-code.create') {
    const { code_hash, code_salt, ...safe } = result;
    return { action: payload.action, resource: safe };
  }
  return { action: payload.action, resource: result };
}

