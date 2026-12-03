export function getHeader(headers, name) {
  const wanted = name.toLowerCase();
  const match = Object.entries(headers || {}).find(([key]) => key.toLowerCase() === wanted);
  return String(match?.[1] || '');
}

export function requireScheduledExecution(req) {
  const trigger = getHeader(req?.headers, 'x-appwrite-trigger');
  const ephemeralKey = getHeader(req?.headers, 'x-appwrite-key');
  if (trigger !== 'schedule' || !ephemeralKey) {
    const error = new Error('Obsidian Jobs solo acepta ejecuciones programadas por Appwrite.');
    error.status = 403;
    throw error;
  }
  return Object.freeze({ trigger });
}
