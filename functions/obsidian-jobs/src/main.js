import { SERVICE_VERSION, areJobsEnabled } from './config.js';
import { JOB_NAMES, runPreparedJobs } from './jobs.js';
import { requireScheduledExecution } from './security.js';

const RESPONSE_HEADERS = Object.freeze({
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff'
});

function json(res, body, status = 200) {
  return res.json(body, status, RESPONSE_HEADERS);
}

export default async function main(context) {
  const method = String(context.req?.method || 'GET').toUpperCase();
  const path = String(context.req?.path || '/').replace(/\/+$/, '') || '/';

  if (method === 'GET' && (path === '/' || path === '/health')) {
    return json(context.res, {
      service: 'obsidian-jobs',
      version: SERVICE_VERSION,
      state: areJobsEnabled() ? 'enabled' : 'prepared',
      scheduled: false,
      jobs: JOB_NAMES
    });
  }

  if (!areJobsEnabled()) {
    return json(context.res, {
      error: 'jobs_not_enabled',
      message: 'Las tareas están preparadas, pero todavía no pueden ejecutarse.'
    }, 503);
  }

  try {
    requireScheduledExecution(context.req);
    const results = await runPreparedJobs();
    context.log?.(`Tareas evaluadas: ${results.length}`);
    return json(context.res, { results });
  } catch (error) {
    return json(context.res, {
      error: 'execution_rejected',
      message: error.message
    }, error.status || 403);
  }
}
