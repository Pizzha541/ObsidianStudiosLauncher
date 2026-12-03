const path = require('path')
const { spawnSync } = require('child_process')

const root = path.join(__dirname, '..')
const ENDPOINT = 'https://nyc.cloud.appwrite.io/v1'
const PROJECT_ID = '6b074314002ecd2b64ea'
const DATABASE_ID = '6b074352001f3578e103'
const FUNCTION_ID = 'obsidian-api'
const ADMIN_USER_ID = 'mc_0a5771f2ca2946caaffdade25d89e9d1'
const TEST_PROJECT_ID = 'prj_b87a2690768a5ce37c29579'

function cli(args, { secrets = false } = {}) {
    const executable = process.platform === 'win32' ? process.execPath : 'appwrite'
    const prefix = process.platform === 'win32'
        ? [path.join(process.env.APPDATA, 'npm', 'node_modules', 'appwrite-cli', 'run.js')]
        : []
    const result = spawnSync(executable, [...prefix, ...args, ...(secrets ? ['--show-secrets'] : []), '--json'], {
        cwd: root,
        encoding: 'utf8',
        windowsHide: true
    })
    if (result.status !== 0) throw new Error('Appwrite CLI rechazó la operación de integración.')
    return JSON.parse(result.stdout)
}

function getProject() {
    return cli(['tablesdb', 'get-row', '--database-id', DATABASE_ID, '--table-id', 'projects', '--row-id', TEST_PROJECT_ID])
}

async function execute(jwt, pathname, method = 'GET', body = {}) {
    const response = await fetch(`${ENDPOINT}/functions/${FUNCTION_ID}/executions`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'x-appwrite-project': PROJECT_ID,
            'x-appwrite-jwt': jwt
        },
        body: JSON.stringify({
            body: method === 'GET' ? '' : JSON.stringify(body),
            async: false,
            path: pathname,
            method,
            headers: { 'content-type': 'application/json' }
        })
    })
    if (!response.ok) throw new Error(`Appwrite rechazó la ejecución (${response.status}).`)
    const execution = await response.json()
    let payload = {}
    try { payload = JSON.parse(execution.responseBody || '{}') } catch {}
    if (execution.status !== 'completed' || Number(execution.responseStatusCode) >= 400) {
        throw new Error(payload.message || `La Function respondió ${execution.responseStatusCode || execution.status}.`)
    }
    return payload
}

async function adminAction(jwt, action, data, targetId = TEST_PROJECT_ID, resource = 'project') {
    return execute(jwt, '/v1/admin/actions', 'POST', {
        action,
        requestId: `integration-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        targetId,
        resource,
        data
    })
}

async function catalogIds(jwt) {
    const catalog = await execute(jwt, '/v1/catalog')
    return (catalog.projects || []).map((project) => project.id).sort()
}

async function main() {
    const original = getProject()
    const jwtResult = cli(['users', 'create-jwt', '--user-id', ADMIN_USER_ID, '--duration', '300', '--reason', 'Controlled admin persistence integration test'], { secrets: true })
    const jwt = String(jwtResult.jwt || '')
    if (!jwt) throw new Error('Appwrite no generó la credencial temporal de integración.')

    try {
        const dashboard = await execute(jwt, '/v1/admin')
        if (!dashboard.authorized || Number(dashboard.counts?.projects) < 3) throw new Error('El panel administrativo no devolvió el catálogo migrado.')
        const adminProjects = await execute(jwt, '/v1/admin/projects')
        if (!(adminProjects.items || []).some((project) => project.$id === TEST_PROJECT_ID)) throw new Error('El listado administrativo no contiene el proyecto de prueba.')

        const editedSummary = `${original.summary || ''} [prueba temporal]`
        await adminAction(jwt, 'project.update', { name: original.name, summary: editedSummary, visibility: original.visibility, status: original.status })
        if (getProject().summary !== editedSummary) throw new Error('Editar la descripción no persistió en Appwrite.')
        await adminAction(jwt, 'project.update', { name: original.name, summary: original.summary, visibility: original.visibility, status: original.status })
        if (getProject().summary !== original.summary) throw new Error('La descripción original no se restauró.')

        await adminAction(jwt, 'project.visibility', { visibility: 'unlisted' })
        if (getProject().visibility !== 'unlisted') throw new Error('Ocultar no persistió en Appwrite.')
        if ((await catalogIds(jwt)).includes('ltdn')) throw new Error('El proyecto oculto continuó en el catálogo público.')

        await adminAction(jwt, 'project.visibility', { visibility: original.visibility })
        if (getProject().visibility !== original.visibility) throw new Error('Mostrar no restauró la visibilidad.')
        if (!(await catalogIds(jwt)).includes('ltdn')) throw new Error('El proyecto restaurado no regresó al catálogo.')

        await adminAction(jwt, 'project.status', { status: 'blocked' })
        if (getProject().status !== 'blocked') throw new Error('Desactivar no persistió en Appwrite.')
        if ((await catalogIds(jwt)).includes('ltdn')) throw new Error('El proyecto desactivado continuó en el catálogo.')

        await adminAction(jwt, 'project.status', { status: original.status })
        if (getProject().status !== original.status) throw new Error('Reactivar no restauró el estado.')
        const restoredCatalog = await catalogIds(jwt)
        if (!restoredCatalog.includes('ltdn') || restoredCatalog.length !== 3) throw new Error('El catálogo final no contiene los tres proyectos originales.')

        console.log('Integración administrativa OK: autorización, listado, edición, ocultar, mostrar, desactivar, reactivar y catálogo verificados; estado original restaurado.')
    } finally {
        const current = getProject()
        if (current.summary !== original.summary) await adminAction(jwt, 'project.update', { name: original.name, summary: original.summary, visibility: original.visibility, status: original.status })
        if (current.visibility !== original.visibility) await adminAction(jwt, 'project.visibility', { visibility: original.visibility })
        if (current.status !== original.status) await adminAction(jwt, 'project.status', { status: original.status })
    }
}

main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
})
