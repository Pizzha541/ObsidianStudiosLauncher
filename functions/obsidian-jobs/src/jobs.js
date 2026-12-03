import { assertTableOperation } from './policy.js';

export const JOB_DEFINITIONS = Object.freeze([
  Object.freeze({ name: 'publish_scheduled_news', operations: Object.freeze([['news', 'read'], ['news', 'update'], ['audit_events', 'create']]) }),
  Object.freeze({ name: 'expire_presence', operations: Object.freeze([['presence', 'read'], ['presence', 'update']]) }),
  Object.freeze({ name: 'expire_access', operations: Object.freeze([['access_codes', 'read'], ['access_codes', 'update'], ['entitlements', 'read'], ['entitlements', 'update']]) }),
  Object.freeze({ name: 'cleanup_rate_limits', operations: Object.freeze([['rate_limits', 'read'], ['rate_limits', 'delete']]) })
]);

export const JOB_NAMES = Object.freeze(JOB_DEFINITIONS.map((job) => job.name));

for (const job of JOB_DEFINITIONS) {
  for (const [tableId, operation] of job.operations) assertTableOperation(tableId, operation);
}

export async function runPreparedJobs() {
  return JOB_DEFINITIONS.map((job) => ({
    name: job.name,
    status: 'skipped',
    reason: 'implementation_not_enabled'
  }));
}
