const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { buildCatalogMigrationPlan } = require('../src/main/modpack-admin')

const DATABASE_ID = '6b074352001f3578e103'
const root = path.join(__dirname, '..')
const apply = process.argv.includes('--apply')
const source = JSON.parse(fs.readFileSync(path.join(root, 'content', 'launcher-content.json'), 'utf8'))
const plan = buildCatalogMigrationPlan(source)
const tables = ['projects', 'project_versions', 'project_files', 'news']

function appwrite(args) {
    // Invoke the CLI entry point directly on Windows. The generated PowerShell
    // shim rewrites JSON arguments such as --data and strips their quotes.
    const executable = process.platform === 'win32' ? process.execPath : 'appwrite'
    const prefix = process.platform === 'win32'
        ? [path.join(process.env.APPDATA, 'npm', 'node_modules', 'appwrite-cli', 'run.js')]
        : []
    const output = execFileSync(executable, [...prefix, ...args, '--json'], { cwd: root, encoding: 'utf8', windowsHide: true })
    return JSON.parse(output)
}

function listRows(table) {
    return appwrite(['tablesdb', 'list-rows', '--database-id', DATABASE_ID, '--table-id', table, '--limit', '100'])
}

function assertRowsMatch(table, expected, actual) {
    if (actual.length !== expected.length) throw new Error(`Verificación remota fallida para ${table}: cantidad distinta.`)
    for (const row of expected) {
        const remote = actual.find((item) => item.$id === row.$id)
        if (!remote) throw new Error(`Verificación remota fallida para ${table}: falta ${row.$id}.`)
        for (const [key, value] of Object.entries(row)) {
            // Appwrite CLI omits empty optional values from filtered JSON.
            const equivalentEmpty = value === null && remote[key] === undefined
            const equivalentDate = key.endsWith('_at')
                && typeof value === 'string'
                && typeof remote[key] === 'string'
                && Date.parse(remote[key]) === Date.parse(value)
            if (!equivalentEmpty && !equivalentDate && JSON.stringify(remote[key]) !== JSON.stringify(value)) {
                throw new Error(`Verificación remota fallida para ${table}.${row.$id}.${key}.`)
            }
        }
    }
}

const before = Object.fromEntries(tables.map((table) => [table, listRows(table)]))
const backupDir = path.join(root, 'tmp', 'appwrite-migration-backups')
fs.mkdirSync(backupDir, { recursive: true })
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupPath = path.join(backupDir, `${stamp}.json`)
fs.writeFileSync(backupPath, `${JSON.stringify({ databaseId: DATABASE_ID, capturedAt: new Date().toISOString(), ...before }, null, 2)}\n`)

for (const table of tables) {
    const expected = plan[table] || []
    const existing = before[table]?.rows || []
    const unexpected = existing.filter((row) => !expected.some((item) => item.$id === row.$id))
    if (unexpected.length) throw new Error(`${table} contiene ${unexpected.length} filas no incluidas en la migración. Se detuvo sin escribir.`)
}

console.log(`Preflight: ${plan.projects.length} proyectos, ${plan.project_versions.length} versiones, ${plan.project_files.length} archivos y ${plan.news.length} noticias.`)
console.log(`Respaldo remoto previo: ${backupPath}`)
if (!apply) {
    const fullyMigrated = tables.every((table) => (before[table]?.rows || []).length === (plan[table] || []).length)
    if (fullyMigrated) {
        for (const table of tables) assertRowsMatch(table, plan[table] || [], before[table]?.rows || [])
        console.log('El estado remoto coincide campo por campo con el plan local; no hay filas por crear.')
    }
    console.log('Vista previa completada. Usa --apply únicamente tras revisar este resultado.')
    process.exit(0)
}

const transaction = appwrite(['tablesdb', 'create-transaction', '--ttl', '900', '--reason', 'Atomic catalog migration from verified legacy source'])
const transactionId = transaction.$id
if (!transactionId) throw new Error('Appwrite no devolvió un ID de transacción.')
let committed = false
try {
    for (const table of tables) {
        const existingIds = new Set((before[table]?.rows || []).map((row) => row.$id))
        for (const row of plan[table] || []) {
            if (existingIds.has(row.$id)) continue
            const { $id, ...data } = row
            appwrite(['tablesdb', 'create-row', '--database-id', DATABASE_ID, '--table-id', table, '--row-id', $id, '--data', JSON.stringify(data), '--transaction-id', transactionId, '--reason', `Catalog migration ${table}`])
        }
    }
    appwrite(['tablesdb', 'update-transaction', '--transaction-id', transactionId, '--commit', '--reason', 'Commit verified catalog migration'])
    committed = true
} finally {
    if (!committed) {
        try { appwrite(['tablesdb', 'update-transaction', '--transaction-id', transactionId, '--rollback', '--reason', 'Rollback incomplete catalog migration']) } catch {}
    }
}

const after = Object.fromEntries(tables.map((table) => [table, listRows(table)]))
for (const table of tables) {
    const expected = plan[table] || []
    const actual = after[table]?.rows || []
    assertRowsMatch(table, expected, actual)
}
console.log('Migración atómica confirmada y verificada campo por campo en Appwrite.')
