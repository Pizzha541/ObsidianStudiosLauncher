import { RESOURCES, SERVICE_VERSION, isBackendEnabled } from './config.js';
import { createServerClient, verifyAuthenticatedCaller } from './appwrite.js';
import { assertSafeRequest, getHeader, requirePlatformExecution } from './security.js';
import { matchSocialRoute, normalizeSocialPayload, requestBody } from './social.js';
import { createTableGateway } from './table-gateway.js';
import { createRepository } from './repository.js';
import { getSocialState, performSocialAction, searchSocialUsers } from './social-service.js';
import { validateProjectCode } from './access-service.js';
import { getAdminDashboard, listAdminResource, performAdminAction } from './admin-service.js';
import { exchangeMinecraftIdentity, linkDiscordIdentity } from './auth-service.js';
import { consumeRateLimit } from './rate-limit.js';
import { getPublicCatalog, getPublicNews } from './catalog-service.js';

const RESPONSE_HEADERS = Object.freeze({
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'"
});

function requestPath(req) {
  if (typeof req?.path === 'string') return req.path;
  try {
    return new URL(req?.url || '/', 'https://function.local').pathname;
  } catch {
    return '/';
  }
}

function json(res, body, status = 200) {
  return res.json(body, status, RESPONSE_HEADERS);
}

function routeAccess(path, method) {
  if (method === 'POST' && path === '/v1/auth/microsoft/exchange') return 'public';
  if (method === 'GET' && (path === '/v1/catalog' || path === '/v1/news')) return 'public';
  if (path === '/v1/admin' || path.startsWith('/v1/admin/')) return 'admin';
  if (path === '/v1' || path.startsWith('/v1/')) return 'authenticated';
  return 'unknown';
}

function clean(value, maxLength = 100) {
  return String(value || '').trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength);
}

function queryValue(req, key) {
  try { return new URL(req?.url || '/', 'https://function.local').searchParams.get(key) || ''; } catch { return ''; }
}

function normalizeAdminPayload(req) {
  const body = requestBody(req);
  const action = clean(body.action, 64);
  const allowed = new Set([
    'user.status', 'report.status',
    'project.create', 'project.update', 'project.visibility', 'project.status', 'project.archive',
    'project.delete.plan', 'project.delete.prepare', 'project.delete.commit', 'project.delete.abort',
    'version.create', 'version.update', 'version.publish', 'version.revoke',
    'file.create', 'file.update', 'file.delete',
    'news.create', 'news.update', 'news.publish', 'news.unpublish', 'news.delete',
    'access-code.create', 'access-code.revoke'
  ]);
  if (!allowed.has(action)) throw Object.assign(new Error('Acción administrativa no permitida.'), { status: 400 });
  const requestId = clean(body.requestId, 64);
  if (!requestId) throw Object.assign(new Error('Falta el identificador de auditoría.'), { status: 400 });
  return Object.freeze({ action, requestId, targetId: clean(body.targetId, 64), resource: clean(body.resource, 64), data: body.data && typeof body.data === 'object' ? body.data : {} });
}

export default async function main(context) {
  const method = String(context.req?.method || 'GET').toUpperCase();
  const path = requestPath(context.req).replace(/\/+$/, '') || '/';

  if (method === 'GET' && (path === '/' || path === '/health')) {
    return json(context.res, {
      service: 'obsidian-api',
      version: SERVICE_VERSION,
      state: isBackendEnabled() ? 'enabled' : 'prepared',
      remoteWrites: isBackendEnabled()
    });
  }

  if (!isBackendEnabled()) {
    return json(context.res, {
      error: 'backend_not_enabled',
      message: 'El backend está preparado localmente, pero todavía no está habilitado.'
    }, 503);
  }

  try {
    assertSafeRequest(context.req);
    requirePlatformExecution(context.req, ['http']);
    const access = routeAccess(path, method);
    if (access === 'unknown') {
      return json(context.res, { error: 'not_found' }, 404);
    }
    const server = createServerClient(context.req);
    const repo = createRepository(createTableGateway(server.tables, RESOURCES.databaseId));
    if (path === '/v1/catalog' && method === 'GET') return json(context.res, await getPublicCatalog(repo));
    if (path === '/v1/news' && method === 'GET') return json(context.res, await getPublicNews(repo));
    if (path === '/v1/auth/microsoft/exchange' && method === 'POST') {
      await consumeRateLimit(repo, getHeader(context.req?.headers, 'x-appwrite-client-ip'), 'minecraft_exchange', 8);
      const body = requestBody(context.req);
      return json(context.res, await exchangeMinecraftIdentity(repo, server.users, body.accessToken));
    }
    let caller = null;
    if (access === 'authenticated' || access === 'admin') {
      caller = await verifyAuthenticatedCaller(context.req);
    }
    const socialRoute = matchSocialRoute(path, method);
    if (socialRoute) {
      const payload = normalizeSocialPayload(socialRoute, context.req);
      if (socialRoute.action === 'state.read') return json(context.res, await getSocialState(repo, caller.userId));
      if (socialRoute.action === 'users.search') return json(context.res, { users: await searchSocialUsers(repo, caller.userId, payload.query) });
      return json(context.res, await performSocialAction(repo, caller.userId, payload));
    }
    if (path === '/v1/access/unlock' && method === 'POST') {
      const body = requestBody(context.req);
      return json(context.res, await validateProjectCode(repo, caller.userId, clean(body.projectId, 36), clean(body.code, 128)));
    }
    if (path === '/v1/auth/discord/link' && method === 'POST') {
      const body = requestBody(context.req);
      return json(context.res, await linkDiscordIdentity(repo, caller.userId, body.accessToken));
    }
    if (path === '/v1/admin' && method === 'GET') {
      return json(context.res, await getAdminDashboard(repo, caller.userId));
    }
    if (path.startsWith('/v1/admin/') && method === 'GET') {
      return json(context.res, { items: await listAdminResource(repo, caller.userId, clean(path.slice('/v1/admin/'.length), 32), clean(queryValue(context.req, 'q'), 64)) });
    }
    if (path === '/v1/admin/actions' && method === 'POST') {
      return json(context.res, await performAdminAction(repo, caller.userId, normalizeAdminPayload(context.req)));
    }
    return json(context.res, {
      error: 'route_not_implemented',
      message: access === 'admin'
        ? 'La ruta administrativa requiere además rol activo y verificación de Discord.'
        : 'La ruta todavía no está implementada.'
    }, 501);
  } catch (error) {
    return json(context.res, {
      error: error.status === 401 ? 'authentication_required' : 'request_rejected',
      message: error.message
    }, error.status || 403);
  }
}
