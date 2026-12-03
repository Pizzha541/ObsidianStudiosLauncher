import test from 'node:test';
import assert from 'node:assert/strict';
import main from '../src/main.js';
import { assertSafeRequest, redactHeaders, requireAuthenticatedHeaders, requirePlatformExecution } from '../src/security.js';
import { assertTableOperation, assertUserOperation } from '../src/policy.js';
import { matchSocialRoute, normalizeSocialPayload, prepareSocialResponse, SOCIAL_API_ACTIONS } from '../src/social.js';

function context({ method = 'GET', path = '/', headers = {}, bodyText = '' } = {}) {
  const response = {};
  return {
    req: { method, path, headers, bodyText },
    res: {
      json(body, status = 200, responseHeaders = {}) {
        Object.assign(response, { body, status, headers: responseHeaders });
        return response;
      }
    },
    response
  };
}

test.afterEach(() => {
  delete process.env.OBSIDIAN_BACKEND_ENABLED;
  delete process.env.OBSIDIAN_ALLOWED_ORIGINS;
  delete process.env.OBSIDIAN_MAX_BODY_BYTES;
});

test('expone únicamente salud preparada mientras el backend está desactivado', async () => {
  const health = context({ path: '/health' });
  await main(health);
  assert.equal(health.response.status, 200);
  assert.equal(health.response.body.state, 'prepared');
  assert.equal(health.response.body.remoteWrites, false);
  assert.equal(health.response.headers['cache-control'], 'no-store');

  const catalog = context({ path: '/v1/catalog' });
  await main(catalog);
  assert.equal(catalog.response.status, 503);
  assert.equal(catalog.response.body.error, 'backend_not_enabled');
});

test('rechaza ejecución que no provenga de Appwrite', async () => {
  process.env.OBSIDIAN_BACKEND_ENABLED = 'true';
  const request = context({ path: '/v1/catalog' });
  await main(request);
  assert.equal(request.response.status, 403);
  assert.equal(request.response.body.error, 'request_rejected');
});

test('valida origen, tamaño, contexto y sesión sin revelar credenciales', () => {
  process.env.OBSIDIAN_ALLOWED_ORIGINS = 'https://launcher.obsidian.example';
  process.env.OBSIDIAN_MAX_BODY_BYTES = '4';
  assert.throws(() => assertSafeRequest({ headers: { origin: 'https://evil.example' } }), /Origen no autorizado/);
  assert.throws(() => assertSafeRequest({ headers: {}, bodyText: '12345' }), /tamaño permitido/);
  assert.throws(() => requirePlatformExecution({ headers: {} }), /Contexto de ejecución/);
  assert.throws(() => requireAuthenticatedHeaders({ headers: { 'x-appwrite-user-id': 'user' } }), /sesión autenticada/);
  assert.deepEqual(redactHeaders({ authorization: 'Bearer value', Cookie: 'session', Accept: 'json' }), {
    authorization: '[redacted]', Cookie: '[redacted]', Accept: 'json'
  });
});

test('la política permite solo operaciones declaradas', () => {
  assert.doesNotThrow(() => assertTableOperation('projects', 'read'));
  assert.doesNotThrow(() => assertTableOperation('projects', 'delete'));
  assert.throws(() => assertTableOperation('profiles', 'delete'), /no autorizada/);
  assert.doesNotThrow(() => assertUserOperation('create_session'));
  assert.doesNotThrow(() => assertUserOperation('create_jwt'));
  assert.throws(() => assertUserOperation('create_custom_token'), /no autorizada/);
  assert.throws(() => assertUserOperation('delete'), /no autorizada/);
});

test('las rutas sociales validan búsquedas y escrituras sin ejecutarlas', () => {
  const searchRoute = matchSocialRoute('/v1/social/users', 'GET');
  assert.equal(searchRoute.action, 'users.search');
  assert.deepEqual(normalizeSocialPayload(searchRoute, { url: 'https://function.local/v1/social/users?q=Martin' }), { query: 'Martin' });
  assert.throws(() => normalizeSocialPayload(searchRoute, { url: 'https://function.local/v1/social/users?q=ab' }), /3 caracteres/);

  const actionRoute = matchSocialRoute('/v1/social/actions', 'POST');
  const response = prepareSocialResponse(actionRoute, { bodyJson: { action: 'request.send', targetId: 'user-2' } }, 'user-1');
  assert.equal(response.authenticated, true);
  assert.equal(response.remoteWrites, false);
  assert.equal(response.error, 'social_backend_not_activated');
  assert(SOCIAL_API_ACTIONS.includes('message.send'));
  assert.throws(() => normalizeSocialPayload(actionRoute, { bodyJson: { action: 'message.send', targetId: 'chat-1' } }), /vacío/);
});
