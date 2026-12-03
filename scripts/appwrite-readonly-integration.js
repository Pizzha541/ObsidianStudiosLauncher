const path = require('path')
const { spawnSync } = require('child_process')

const root = path.join(__dirname, '..')
const endpoint = 'https://nyc.cloud.appwrite.io/v1'
const projectId = '6b074314002ecd2b64ea'
const functionId = 'obsidian-api'
const adminUserId = 'mc_0a5771f2ca2946caaffdade25d89e9d1'

function cli(args, secrets = false) {
  const executable = process.platform === 'win32' ? process.execPath : 'appwrite'
  const prefix = process.platform === 'win32' ? [path.join(process.env.APPDATA, 'npm', 'node_modules', 'appwrite-cli', 'run.js')] : []
  const result = spawnSync(executable, [...prefix, ...args, ...(secrets ? ['--show-secrets'] : []), '--json'], { cwd: root, encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) throw new Error('Appwrite CLI rechazó la comprobación de lectura.')
  return JSON.parse(result.stdout)
}

async function execute(pathname, jwt = '') {
  const response = await fetch(`${endpoint}/functions/${functionId}/executions`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-appwrite-project': projectId, ...(jwt ? { 'x-appwrite-jwt': jwt } : {}) }, body: JSON.stringify({ body: '', async: false, path: pathname, method: 'GET', headers: { 'content-type': 'application/json' } }) })
  if (!response.ok) throw new Error(`Appwrite rechazó la ejecución (${response.status}).`)
  const execution = await response.json()
  let payload = {}
  try { payload = JSON.parse(execution.responseBody || '{}') } catch {}
  if (execution.status !== 'completed' || Number(execution.responseStatusCode) >= 400) throw new Error(payload.message || `La Function respondió ${execution.responseStatusCode || execution.status}.`)
  return payload
}

async function main() {
  const jwt = String(cli(['users', 'create-jwt', '--user-id', adminUserId, '--duration', '300', '--reason', 'Obsidian read-only backend verification'], true).jwt || '')
  const health = await execute('/health')
  const catalog = await execute('/v1/catalog')
  const news = await execute('/v1/news')
  const admin = await execute('/v1/admin', jwt)
  const projects = await execute('/v1/admin/projects', jwt)
  const audits = await execute('/v1/admin/audit', jwt)
  console.log(JSON.stringify({ health, catalogProjects: catalog.projects?.length || 0, publicNews: news.news?.length || 0, adminAuthorized: admin.authorized === true, adminCounts: admin.counts, projectRows: projects.items?.length || 0, auditRows: audits.items?.length || 0 }, null, 2))
}

main().catch((error) => { console.error(error.message); process.exitCode = 1 })
