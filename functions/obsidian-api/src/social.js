const ROUTES = Object.freeze([
  Object.freeze({ method: 'GET', path: '/v1/social/state', action: 'state.read' }),
  Object.freeze({ method: 'GET', path: '/v1/social/users', action: 'users.search' }),
  Object.freeze({ method: 'POST', path: '/v1/social/actions', action: 'actions.write' })
]);

const ACTIONS = new Set([
  'request.send', 'request.accept', 'request.reject', 'request.cancel', 'friend.remove',
  'user.block', 'user.unblock', 'presence.update', 'conversation.open', 'conversation.read', 'message.send'
]);

function clean(value, maxLength) {
  return String(value || '').trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength);
}

export function requestBody(req) {
  if (req?.bodyJson && typeof req.bodyJson === 'object') return req.bodyJson;
  try {
    return JSON.parse(String(req?.bodyText || '{}'));
  } catch {
    const error = new Error('El cuerpo JSON no es válido.');
    error.status = 400;
    throw error;
  }
}

export function matchSocialRoute(path, method) {
  return ROUTES.find((route) => route.path === path && route.method === method) || null;
}

export function normalizeSocialPayload(route, req) {
  if (route.action === 'state.read') return Object.freeze({});
  if (route.action === 'users.search') {
    let query = '';
    try { query = new URL(req?.url || '/', 'https://function.local').searchParams.get('q') || ''; } catch {}
    query = clean(query, 32);
    if (query.length < 3) {
      const error = new Error('La búsqueda necesita al menos 3 caracteres.');
      error.status = 400;
      throw error;
    }
    return Object.freeze({ query });
  }
  const body = requestBody(req);
  const action = clean(body.action, 48);
  if (!ACTIONS.has(action)) {
    const error = new Error('Acción social no permitida.');
    error.status = 400;
    throw error;
  }
  const targetId = clean(body.targetId, 64);
  const message = clean(body.message, 2000);
  const activity = clean(body.activity, 120);
  const projectId = clean(body.projectId, 36);
  if (action !== 'presence.update' && !targetId) {
    const error = new Error('Falta el recurso de destino.');
    error.status = 400;
    throw error;
  }
  if (action === 'message.send' && !message) {
    const error = new Error('El mensaje está vacío.');
    error.status = 400;
    throw error;
  }
  const presence = ['online', 'away', 'busy', 'offline'].includes(body.presence) ? body.presence : 'online';
  return Object.freeze({ action, targetId, message, presence, activity, projectId });
}

export function prepareSocialResponse(route, req, userId) {
  const payload = normalizeSocialPayload(route, req);
  return Object.freeze({
    error: 'social_backend_not_activated',
    message: 'La ruta social está validada y autenticada, pero sus operaciones de datos continúan desactivadas.',
    feature: route.action,
    authenticated: Boolean(userId),
    remoteWrites: false,
    payload
  });
}

export const SOCIAL_API_ACTIONS = Object.freeze([...ACTIONS]);
export const SOCIAL_API_ROUTES = ROUTES;
