import { getAllowedOrigins, getMaxBodyBytes } from './config.js';

export function getHeader(headers, name) {
  const wanted = name.toLowerCase();
  const match = Object.entries(headers || {}).find(([key]) => key.toLowerCase() === wanted);
  return String(match?.[1] || '');
}

export function assertSafeRequest(req) {
  const origin = getHeader(req?.headers, 'origin');
  const allowedOrigins = getAllowedOrigins();
  if (origin && !allowedOrigins.has(origin)) {
    const error = new Error('Origen no autorizado.');
    error.status = 403;
    throw error;
  }

  const bodyBytes = Buffer.byteLength(String(req?.bodyText || ''), 'utf8');
  if (bodyBytes > getMaxBodyBytes()) {
    const error = new Error('La solicitud supera el tamaño permitido.');
    error.status = 413;
    throw error;
  }
}

export function requirePlatformExecution(req, allowedTriggers = ['http']) {
  const trigger = getHeader(req?.headers, 'x-appwrite-trigger');
  const ephemeralKey = getHeader(req?.headers, 'x-appwrite-key');
  if (!allowedTriggers.includes(trigger) || !ephemeralKey) {
    const error = new Error('Contexto de ejecución no autorizado.');
    error.status = 403;
    throw error;
  }
  return Object.freeze({ trigger });
}

export function requireAuthenticatedHeaders(req) {
  const userId = getHeader(req?.headers, 'x-appwrite-user-id');
  const userJwt = getHeader(req?.headers, 'x-appwrite-user-jwt');
  if (!userId || !userJwt) {
    const error = new Error('Se requiere una sesión autenticada.');
    error.status = 401;
    throw error;
  }
  return Object.freeze({ userId, userJwt });
}

export function redactHeaders(headers) {
  const blocked = new Set(['authorization', 'cookie', 'x-appwrite-key', 'x-appwrite-user-jwt']);
  return Object.fromEntries(Object.entries(headers || {}).map(([key, value]) => [
    key,
    blocked.has(key.toLowerCase()) ? '[redacted]' : value
  ]));
}
