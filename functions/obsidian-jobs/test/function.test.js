import test from 'node:test';
import assert from 'node:assert/strict';
import main from '../src/main.js';
import { getJobLimits } from '../src/config.js';
import { JOB_DEFINITIONS, JOB_NAMES } from '../src/jobs.js';
import { assertTableOperation } from '../src/policy.js';
import { requireScheduledExecution } from '../src/security.js';

function context({ method = 'POST', path = '/run', headers = {} } = {}) {
  const response = {};
  return {
    req: { method, path, headers },
    res: {
      json(body, status = 200, responseHeaders = {}) {
        Object.assign(response, { body, status, headers: responseHeaders });
        return response;
      }
    },
    response,
    logs: [],
    log(value) { this.logs.push(value); }
  };
}

test.afterEach(() => {
  delete process.env.OBSIDIAN_JOBS_ENABLED;
  delete process.env.OBSIDIAN_JOBS_BATCH_SIZE;
  delete process.env.OBSIDIAN_PRESENCE_TTL_SECONDS;
  delete process.env.OBSIDIAN_RATE_LIMIT_RETENTION_HOURS;
});

test('mantiene las tareas bloqueadas mientras no se habiliten', async () => {
  const health = context({ method: 'GET', path: '/health' });
  await main(health);
  assert.equal(health.response.status, 200);
  assert.equal(health.response.body.state, 'prepared');
  assert.equal(health.response.body.scheduled, false);
  assert.deepEqual(health.response.body.jobs, JOB_NAMES);

  const run = context();
  await main(run);
  assert.equal(run.response.status, 503);
  assert.equal(run.response.body.error, 'jobs_not_enabled');
});

test('solo acepta el trigger schedule con llave efímera de Appwrite', async () => {
  process.env.OBSIDIAN_JOBS_ENABLED = 'true';
  assert.throws(() => requireScheduledExecution({ headers: { 'x-appwrite-trigger': 'http' } }), /solo acepta/);
  assert.doesNotThrow(() => requireScheduledExecution({ headers: { 'x-appwrite-trigger': 'schedule', 'x-appwrite-key': 'ephemeral' } }));

  const request = context({ headers: { 'x-appwrite-trigger': 'schedule', 'x-appwrite-key': 'ephemeral' } });
  await main(request);
  assert.equal(request.response.status, 200);
  assert.equal(request.response.body.results.length, JOB_DEFINITIONS.length);
  assert(request.response.body.results.every((result) => result.status === 'skipped'));
});

test('limita lotes y conserva la lista mínima de operaciones', () => {
  process.env.OBSIDIAN_JOBS_BATCH_SIZE = '9999';
  process.env.OBSIDIAN_PRESENCE_TTL_SECONDS = '1';
  process.env.OBSIDIAN_RATE_LIMIT_RETENTION_HOURS = '0';
  assert.deepEqual(getJobLimits(), { batchSize: 100, presenceTtlSeconds: 120, rateLimitRetentionHours: 24 });
  assert.doesNotThrow(() => assertTableOperation('presence', 'update'));
  assert.throws(() => assertTableOperation('profiles', 'read'), /no autorizada/);
  assert.throws(() => assertTableOperation('news', 'delete'), /no autorizada/);
});
