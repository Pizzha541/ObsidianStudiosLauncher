'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), 'utf8'));
}

function readEnvExample(relativePath) {
  return Object.fromEntries(fs.readFileSync(path.join(ROOT, relativePath), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const separator = line.indexOf('=');
      return [line.slice(0, separator), line.slice(separator + 1)];
    }));
}

function assertNoEmbeddedSecrets(value, location = 'root') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoEmbeddedSecrets(item, `${location}[${index}]`));
    return;
  }

  if (!value || typeof value !== 'object') return;

  for (const [key, child] of Object.entries(value)) {
    assert(!/(api[_-]?key|client[_-]?secret|bot[_-]?token|private[_-]?key|password)/i.test(key),
      `Campo sensible no permitido en ${location}.${key}`);
    assertNoEmbeddedSecrets(child, `${location}.${key}`);
  }
}

function validateTables(tables, databaseId) {
  assert.equal(tables.length, 20, 'El contrato debe contener las 20 tablas planeadas');
  assert.equal(new Set(tables.map((table) => table.$id)).size, tables.length, 'IDs de tabla duplicados');

  for (const table of tables) {
    assert.equal(table.databaseId, databaseId, `${table.$id}: databaseId incorrecto`);
    assert.equal(table.enabled, true, `${table.$id}: la tabla debe quedar declarada`);
    assert.equal(table.rowSecurity, true, `${table.$id}: rowSecurity debe estar activo`);
    assert.deepEqual(table.$permissions, [], `${table.$id}: no debe tener permisos públicos`);

    const columnNames = new Set();
    for (const column of table.columns) {
      assert(!columnNames.has(column.key), `${table.$id}: columna duplicada ${column.key}`);
      columnNames.add(column.key);
      assert.equal(typeof column.required, 'boolean', `${table.$id}.${column.key}: falta required`);
      assert.equal(typeof column.array, 'boolean', `${table.$id}.${column.key}: falta array`);
      if (column.required || column.array) {
        assert(!Object.hasOwn(column, 'default'), `${table.$id}.${column.key}: no debe tener default`);
      }
      if (column.type === 'varchar') {
        assert(Number.isInteger(column.size) && column.size > 0, `${table.$id}.${column.key}: size inválido`);
      }
      if (column.format === 'enum') {
        assert(column.type === 'string' && column.elements?.length > 0,
          `${table.$id}.${column.key}: enum inválido`);
      }
    }

    const indexNames = new Set();
    for (const index of table.indexes) {
      assert(!indexNames.has(index.key), `${table.$id}: índice duplicado ${index.key}`);
      indexNames.add(index.key);
      assert(['key', 'unique', 'fulltext'].includes(index.type), `${table.$id}.${index.key}: tipo inválido`);
      assert(index.columns.length > 0, `${table.$id}.${index.key}: índice vacío`);
      index.columns.forEach((column) => assert(columnNames.has(column),
        `${table.$id}.${index.key}: columna inexistente ${column}`));
      if (index.orders) {
        assert.equal(index.orders.length, index.columns.length, `${table.$id}.${index.key}: orders incompleto`);
      }
    }
  }

  const accessCodes = tables.find((table) => table.$id === 'access_codes');
  const accessColumns = new Set(accessCodes.columns.map((column) => column.key));
  assert(accessColumns.has('code_hash') && accessColumns.has('code_salt'), 'Faltan hash y salt de códigos');
  assert(!accessColumns.has('code') && !accessColumns.has('plain_code'), 'Nunca se guarda el código en claro');
}

async function invokeHealth(relativeModulePath, expectedService) {
  const moduleUrl = pathToFileURL(path.join(ROOT, relativeModulePath)).href;
  const { default: handler } = await import(moduleUrl);
  let response;
  const context = {
    req: { method: 'GET', path: '/health', headers: {} },
    res: {
      json(body, status, headers) {
        response = { body, status, headers };
        return response;
      }
    },
    log() {},
    error() {}
  };

  await handler(context);
  assert.equal(response.status, 200);
  assert.equal(response.body.service, expectedService);
  assert.equal(response.body.state, 'prepared');
}

async function importServerClient(relativeModulePath) {
  const moduleUrl = pathToFileURL(path.join(ROOT, relativeModulePath)).href;
  const module = await import(moduleUrl);
  assert.equal(typeof module.createServerClient, 'function', `${relativeModulePath}: cliente inválido`);
}

async function validateSecurityPolicy(policy, functions, tables) {
  assert.equal(policy.principle, 'deny-by-default');
  const tableIds = new Set(tables.map((table) => table.$id));
  const allowedOperations = new Set(['read', 'create', 'update', 'delete', 'delete_draft_only']);

  for (const fn of functions) {
    const fnPolicy = policy.functions[fn.$id];
    assert(fnPolicy, `${fn.$id}: falta política de seguridad`);
    assert.deepEqual(fn.scopes, fnPolicy.creation_scopes, `${fn.$id}: scopes iniciales no mínimos`);
    assert.deepEqual(fn.execute, fnPolicy.execute_on_create, `${fn.$id}: execute inicial incorrecto`);
    const grantedLater = new Set([...fnPolicy.activation_scopes, ...fnPolicy.deferred_scopes]);
    fnPolicy.forbidden_scopes.forEach((scope) =>
      assert(!grantedLater.has(scope), `${fn.$id}: scope prohibido ${scope}`));

    for (const [tableId, operations] of Object.entries(fnPolicy.table_access)) {
      assert(tableIds.has(tableId), `${fn.$id}: tabla desconocida ${tableId}`);
      assert(operations.length > 0, `${fn.$id}.${tableId}: allowlist vacía`);
      operations.forEach((operation) =>
        assert(allowedOperations.has(operation), `${fn.$id}.${tableId}: operación desconocida ${operation}`));
    }

    const variableNames = fnPolicy.variables.map((variable) => variable.name);
    assert.equal(new Set(variableNames).size, variableNames.length, `${fn.$id}: variables duplicadas`);
    fnPolicy.variables.forEach((variable) =>
      assert(['public', 'secret'].includes(variable.classification), `${fn.$id}: clasificación inválida`));
  }

  assert.deepEqual(policy.functions['obsidian-api'].activation_scopes,
    ['users.read', 'users.write', 'sessions.write', 'rows.read', 'rows.write']);
  assert.deepEqual(policy.functions['obsidian-jobs'].activation_scopes, ['rows.read', 'rows.write']);
  assert.deepEqual(Object.keys(policy.functions['obsidian-jobs'].table_access).sort(),
    ['access_codes', 'audit_events', 'entitlements', 'news', 'presence', 'rate_limits'].sort());

  const apiPolicyModule = await import(pathToFileURL(path.join(ROOT, 'functions/obsidian-api/src/policy.js')).href);
  const jobsPolicyModule = await import(pathToFileURL(path.join(ROOT, 'functions/obsidian-jobs/src/policy.js')).href);
  assert.deepEqual(apiPolicyModule.TABLE_OPERATIONS, policy.functions['obsidian-api'].table_access);
  assert.deepEqual(apiPolicyModule.USER_OPERATIONS, policy.functions['obsidian-api'].user_operations);
  assert.deepEqual(jobsPolicyModule.TABLE_OPERATIONS, policy.functions['obsidian-jobs'].table_access);
  assert.throws(() => apiPolicyModule.assertUserOperation('delete'), /no autorizada/);
  assert.throws(() => jobsPolicyModule.assertTableOperation('projects', 'read'), /no autorizada/);

  const envFiles = {
    'obsidian-api': readEnvExample('functions/obsidian-api/.env.example'),
    'obsidian-jobs': readEnvExample('functions/obsidian-jobs/.env.example')
  };
  for (const [functionId, fnPolicy] of Object.entries(policy.functions)) {
    for (const variable of fnPolicy.variables) {
      assert(Object.hasOwn(envFiles[functionId], variable.name), `${functionId}: falta ${variable.name} en .env.example`);
      if (variable.classification === 'secret') {
        assert.equal(envFiles[functionId][variable.name], '', `${functionId}: secreto no debe tener valor`);
      } else {
        assert.equal(envFiles[functionId][variable.name], variable.default, `${functionId}: default distinto para ${variable.name}`);
      }
    }
  }
}

async function invokeRejected(relativeModulePath, envKey, request, expectedStatus) {
  const previous = process.env[envKey];
  const previousEndpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT;
  const previousProject = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  process.env[envKey] = 'true';
  process.env.APPWRITE_FUNCTION_API_ENDPOINT = 'https://appwrite.test/v1';
  process.env.APPWRITE_FUNCTION_PROJECT_ID = 'contract-test-project';
  try {
    const moduleUrl = pathToFileURL(path.join(ROOT, relativeModulePath)).href;
    const { default: handler } = await import(`${moduleUrl}?rejected=${Date.now()}-${envKey}`);
    let response;
    await handler({
      req: request,
      res: {
        json(body, status, headers) {
          response = { body, status, headers };
          return response;
        }
      },
      log() {},
      error() {}
    });
    assert.equal(response.status, expectedStatus, `${relativeModulePath}: solicitud no rechazada`);
  } finally {
    if (previous === undefined) delete process.env[envKey];
    else process.env[envKey] = previous;
    if (previousEndpoint === undefined) delete process.env.APPWRITE_FUNCTION_API_ENDPOINT;
    else process.env.APPWRITE_FUNCTION_API_ENDPOINT = previousEndpoint;
    if (previousProject === undefined) delete process.env.APPWRITE_FUNCTION_PROJECT_ID;
    else process.env.APPWRITE_FUNCTION_PROJECT_ID = previousProject;
  }
}

async function main() {
  const rootConfig = readJson('appwrite.config.json');
  const tablesDB = readJson('appwrite/tables-db.json');
  const tables = readJson('appwrite/tables.json');
  const functions = readJson('appwrite/functions.json');
  const securityPolicy = readJson('appwrite/security-policy.json');
  const launcherBackend = readJson('data/backend.json');

  assert.equal(rootConfig.projectId, '6b074314002ecd2b64ea');
  assert.equal(rootConfig.endpoint, 'https://nyc.cloud.appwrite.io/v1');
  assert.deepEqual(rootConfig.includes, {
    tablesDB: './appwrite/tables-db.json',
    tables: './appwrite/tables.json',
    functions: './appwrite/functions.json'
  });

  assert.equal(tablesDB.length, 1);
  assert.equal(tablesDB[0].$id, '6b074352001f3578e103');
  assert.equal(tablesDB[0].name, 'obsidian-main');
  validateTables(tables, tablesDB[0].$id);

  assert.equal(functions.length, 2, 'El plan gratuito admite exactamente las dos Functions planeadas');
  assert.deepEqual(functions.map((fn) => fn.$id), ['obsidian-api', 'obsidian-jobs']);
  for (const fn of functions) {
    const isApi = fn.$id === 'obsidian-api';
    assert.equal(fn.enabled, isApi, `${fn.$id}: estado de activación inesperado`);
    assert.equal(fn.live, isApi, `${fn.$id}: deployment activo inesperado`);
    assert.equal(fn.runtime, 'node-22', `${fn.$id}: runtime inesperado`);
    assert.deepEqual(fn.events, [], `${fn.$id}: no debe tener eventos`);
    assert.equal(fn.schedule, '', `${fn.$id}: no debe tener horario`);
    assert.equal(fn.interval, 0, `${fn.$id}: no debe tener intervalo`);
    assert.deepEqual(fn.vars, [], `${fn.$id}: no se versionan variables`);

    const functionPath = path.resolve(ROOT, 'appwrite', fn.path);
    assert(fs.existsSync(path.join(functionPath, fn.entrypoint)), `${fn.$id}: falta entrypoint`);
    const packageJson = JSON.parse(fs.readFileSync(path.join(functionPath, 'package.json'), 'utf8'));
    assert.equal(packageJson.dependencies['node-appwrite'], '32.1.0', `${fn.$id}: SDK no fijado`);
    assert(fs.existsSync(path.join(functionPath, 'package-lock.json')), `${fn.$id}: falta package-lock.json`);
  }

  assert.equal(launcherBackend.enabled, true, 'El launcher debe conectar el backend habilitado');
  assert.equal(launcherBackend.database_id, tablesDB[0].$id);
  assert.equal(launcherBackend.asset_bucket_id, '6b07439400357fd50910');
  assert.equal(launcherBackend.functions.api, functions[0].$id);
  assert.equal(launcherBackend.functions.jobs, functions[1].$id);

  [rootConfig, tablesDB, tables, functions, launcherBackend, securityPolicy].forEach((value, index) =>
    assertNoEmbeddedSecrets(value, `config[${index}]`));

  await validateSecurityPolicy(securityPolicy, functions, tables);
  await invokeHealth('functions/obsidian-api/src/main.js', 'obsidian-api');
  await invokeHealth('functions/obsidian-jobs/src/main.js', 'obsidian-jobs');
  await invokeRejected('functions/obsidian-api/src/main.js', 'OBSIDIAN_BACKEND_ENABLED', {
    method: 'GET',
    path: '/v1/friends',
    headers: { 'x-appwrite-trigger': 'http', 'x-appwrite-key': 'ephemeral-test-key' },
    bodyText: ''
  }, 401);
  await invokeRejected('functions/obsidian-jobs/src/main.js', 'OBSIDIAN_JOBS_ENABLED', {
    method: 'POST',
    path: '/',
    headers: { 'x-appwrite-trigger': 'http', 'x-appwrite-key': 'ephemeral-test-key' }
  }, 403);
  await importServerClient('functions/obsidian-api/src/appwrite.js');
  await importServerClient('functions/obsidian-jobs/src/appwrite.js');

  console.log(`Appwrite contract OK: ${tables.length} tablas, API habilitable y Jobs bloqueada, sin secretos embebidos.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
