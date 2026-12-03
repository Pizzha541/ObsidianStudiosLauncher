export const SERVICE_VERSION = '0.1.0';

export const RESOURCES = Object.freeze({
  databaseId: process.env.OBSIDIAN_DATABASE_ID || '6b074352001f3578e103',
  tables: Object.freeze({
    news: 'news',
    presence: 'presence',
    accessCodes: 'access_codes',
    entitlements: 'entitlements',
    rateLimits: 'rate_limits',
    auditEvents: 'audit_events'
  })
});

export function areJobsEnabled() {
  return process.env.OBSIDIAN_JOBS_ENABLED === 'true';
}

export function getJobLimits() {
  const batchSize = Number.parseInt(process.env.OBSIDIAN_JOBS_BATCH_SIZE || '100', 10);
  const presenceTtlSeconds = Number.parseInt(process.env.OBSIDIAN_PRESENCE_TTL_SECONDS || '120', 10);
  const rateLimitRetentionHours = Number.parseInt(process.env.OBSIDIAN_RATE_LIMIT_RETENTION_HOURS || '24', 10);
  return Object.freeze({
    batchSize: Number.isInteger(batchSize) && batchSize > 0 && batchSize <= 500 ? batchSize : 100,
    presenceTtlSeconds: Number.isInteger(presenceTtlSeconds) && presenceTtlSeconds >= 60 ? presenceTtlSeconds : 120,
    rateLimitRetentionHours: Number.isInteger(rateLimitRetentionHours) && rateLimitRetentionHours >= 1
      ? rateLimitRetentionHours
      : 24
  });
}
