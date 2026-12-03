import { createHash } from 'node:crypto';

function minuteWindow(now) {
  return new Date(Math.floor(now.getTime() / 60000) * 60000).toISOString();
}

function subjectHash(subject) {
  return createHash('sha256').update(`obsidian-rate:${String(subject || 'unknown')}`).digest('hex');
}

export async function consumeRateLimit(repo, subject, action, limit = 8, now = new Date()) {
  const windowStart = minuteWindow(now);
  const hash = subjectHash(subject);
  const filters = { equal: { subject_hash: hash, action, window_start: windowStart } };
  let row = await repo.findOne('rate_limits', filters);
  if (!row) {
    try {
      row = await repo.create('rate_limits', {
        subject_hash: hash,
        action,
        window_start: windowStart,
        count: 1,
        expires_at: new Date(now.getTime() + 3600000).toISOString()
      });
      return { remaining: Math.max(0, limit - 1), resetAt: new Date(new Date(windowStart).getTime() + 60000).toISOString() };
    } catch (error) {
      if (Number(error?.code) !== 409) throw error;
      row = await repo.findOne('rate_limits', filters);
    }
  }
  const count = Math.max(0, Number(row?.count) || 0);
  if (count >= limit) {
    throw Object.assign(new Error('Demasiados intentos. Espera un minuto antes de volver a intentarlo.'), { status: 429 });
  }
  await repo.update('rate_limits', row.$id, { count: count + 1 });
  return { remaining: Math.max(0, limit - count - 1), resetAt: new Date(new Date(windowStart).getTime() + 60000).toISOString() };
}

export { minuteWindow, subjectHash };
