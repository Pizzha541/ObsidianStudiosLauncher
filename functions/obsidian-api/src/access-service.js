import crypto from 'node:crypto';

const isoNow = () => new Date().toISOString();

export function hashAccessCode(code, salt) {
  return crypto.scryptSync(String(code), String(salt), 32).toString('hex');
}
export function createAccessCodeSecret(code) {
  const normalized = String(code || '').trim();
  if (normalized.length < 8 || normalized.length > 128) throw Object.assign(new Error('El código debe tener entre 8 y 128 caracteres.'), { status: 400 });
  const salt = crypto.randomBytes(24).toString('hex');
  return Object.freeze({ code_salt: salt, code_hash: hashAccessCode(normalized, salt) });
}

function validHash(expected, actual) {
  const a = Buffer.from(String(expected || ''), 'hex');
  const b = Buffer.from(String(actual || ''), 'hex');
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export async function validateProjectCode(repo, userId, projectId, code) {
  const normalized = String(code || '').trim();
  if (!normalized || normalized.length > 128) throw Object.assign(new Error('Código de acceso no válido.'), { status: 400 });
  const rows = await repo.list('access_codes', { equal: { project_id: projectId, status: 'active' }, limit: 100 });
  const now = Date.now();
  let match = null;
  for (const row of rows) {
    const candidate = hashAccessCode(normalized, row.code_salt);
    const active = (!row.expires_at || Date.parse(row.expires_at) > now) && (row.max_uses == null || row.use_count < row.max_uses);
    if (active && validHash(row.code_hash, candidate)) match = row;
  }
  if (!match) throw Object.assign(new Error('El código es incorrecto, expiró o alcanzó su límite de usos.'), { status: 403 });
  const existing = await repo.findOne('entitlements', { equal: { user_id: userId, project_id: projectId } });
  const entitlementData = { user_id: userId, project_id: projectId, source: 'code', source_id: match.$id, status: 'active', expires_at: match.expires_at || null, granted_by: null, created_at: existing?.created_at || isoNow(), revoked_at: null };
  const entitlement = existing
    ? await repo.update('entitlements', existing.$id, entitlementData)
    : await repo.create('entitlements', entitlementData);
  await repo.update('access_codes', match.$id, { use_count: Number(match.use_count || 0) + 1 });
  return { granted: true, projectId, entitlementId: entitlement.$id, expiresAt: entitlement.expires_at || null };
}

