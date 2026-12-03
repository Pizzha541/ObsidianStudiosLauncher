const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const MANIFEST_SCHEMA_VERSION = 2
const FILE_POLICIES = new Set(['managed', 'default_once', 'preserve'])
const DEFAULT_MANAGED_ROOTS = ['mods', 'config', 'resourcepacks', 'shaderpacks', 'defaultconfigs', 'kubejs']
const RESERVED_ROOTS = new Set([
    'saves',
    'screenshots',
    'logs',
    'crash-reports',
    'backups',
    'versions',
    'libraries',
    'assets',
    'runtime'
])

function normalizeRelativePath(value) {
    const source = String(value || '').trim().replace(/\\/g, '/')
    if (!source || source.includes('\0') || source.startsWith('/') || /^[a-zA-Z]:/.test(source)) {
        throw new Error('La ruta del manifiesto no es relativa y segura.')
    }

    const normalized = path.posix.normalize(source).replace(/^\.\//, '')
    const segments = normalized.split('/')
    if (
        normalized === '.' ||
        normalized.startsWith('../') ||
        segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.length > 255) ||
        normalized.length > 512
    ) {
        throw new Error(`Ruta no permitida en el manifiesto: ${source}`)
    }

    const root = segments[0].toLowerCase()
    const fileName = segments[segments.length - 1].toLowerCase()
    if (RESERVED_ROOTS.has(root) || fileName === 'obsidian-instance.json' || fileName.startsWith('.install-backup-')) {
        throw new Error(`La ruta esta reservada para datos personales o internos: ${source}`)
    }

    return normalized
}

function resolveInside(root, relativePath) {
    const normalized = normalizeRelativePath(relativePath)
    const absoluteRoot = path.resolve(root)
    const resolved = path.resolve(absoluteRoot, ...normalized.split('/'))
    const relative = path.relative(absoluteRoot, resolved)
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
        throw new Error(`La ruta sale de la instancia: ${relativePath}`)
    }
    return resolved
}

function normalizeDownloadUrls(file) {
    const candidates = Array.isArray(file.downloads)
        ? file.downloads
        : Array.isArray(file.urls)
            ? file.urls
            : [file.url]

    return candidates
        .map((value) => String(value || '').trim())
        .filter((value) => {
            try {
                return new URL(value).protocol === 'https:'
            } catch (error) {
                return false
            }
        })
        .filter((value, index, values) => values.indexOf(value) === index)
        .slice(0, 4)
}

function normalizeManifest(document, options = {}) {
    const errors = []
    if (!document || typeof document !== 'object' || Array.isArray(document)) {
        throw new Error('El manifiesto v2 debe ser un objeto JSON.')
    }
    if (document.schema_version !== MANIFEST_SCHEMA_VERSION) errors.push('schema_version debe ser 2.')

    const projectId = String(document.project_id || '').trim()
    const projectVersion = String(document.project_version || '').trim()
    if (!/^[a-zA-Z0-9._-]{1,80}$/.test(projectId)) errors.push('project_id no es valido.')
    if (!projectVersion || projectVersion.length > 64) errors.push('project_version no es valida.')
    if (!Array.isArray(document.files)) errors.push('files debe ser una lista.')
    if (Array.isArray(document.files) && document.files.length > 100000) errors.push('files supera el limite de 100000 entradas.')

    const seen = new Set()
    const files = []
    for (const [index, source] of (Array.isArray(document.files) ? document.files : []).entries()) {
        const label = `files[${index}]`
        if (!source || typeof source !== 'object' || Array.isArray(source)) {
            errors.push(`${label} debe ser un objeto.`)
            continue
        }

        let relativePath = ''
        try {
            relativePath = normalizeRelativePath(source.path)
        } catch (error) {
            errors.push(`${label}.path: ${error.message}`)
            continue
        }

        const pathKey = relativePath.toLowerCase()
        if (seen.has(pathKey)) errors.push(`${label}.path esta duplicada para Windows: ${relativePath}`)
        seen.add(pathKey)

        const size = Number(source.size)
        const sha256 = String(source.sha256 || '').trim().toLowerCase()
        const policy = String(source.policy || source.ownership || 'managed').trim().toLowerCase()
        const downloads = normalizeDownloadUrls(source)
        if (!Number.isSafeInteger(size) || size < 0) errors.push(`${label}.size debe ser un entero no negativo.`)
        if (!/^[a-f0-9]{64}$/.test(sha256)) errors.push(`${label}.sha256 no es valido.`)
        if (!FILE_POLICIES.has(policy)) errors.push(`${label}.policy no es valida.`)
        if (options.requireDownloads !== false && !downloads.length) errors.push(`${label} necesita al menos una URL HTTPS.`)

        files.push({ path: relativePath, size, sha256, policy, downloads })
    }

    if (errors.length) {
        const error = new Error(`Manifiesto v2 invalido:\n- ${errors.join('\n- ')}`)
        error.code = 'INVALID_MANIFEST_V2'
        error.errors = errors
        throw error
    }

    files.sort((left, right) => left.path.localeCompare(right.path, 'en', { sensitivity: 'base' }))
    return {
        schema_version: MANIFEST_SCHEMA_VERSION,
        project_id: projectId,
        project_version: projectVersion,
        generated_at: String(document.generated_at || ''),
        files
    }
}

async function hashFileSha256(filePath) {
    const hash = crypto.createHash('sha256')
    await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .on('data', (chunk) => hash.update(chunk))
            .on('end', resolve)
            .on('error', reject)
    })
    return hash.digest('hex')
}

async function walkFiles(root, relativeRoot, output) {
    const directory = resolveInside(root, relativeRoot)
    if (!fs.existsSync(directory)) return
    const entries = await fs.promises.readdir(directory, { withFileTypes: true })
    entries.sort((left, right) => left.name.localeCompare(right.name, 'en', { sensitivity: 'base' }))

    for (const entry of entries) {
        if (entry.isSymbolicLink()) continue
        const relativePath = normalizeRelativePath(path.posix.join(relativeRoot.replace(/\\/g, '/'), entry.name))
        if (entry.isDirectory()) {
            await walkFiles(root, relativePath, output)
            continue
        }
        if (!entry.isFile()) continue

        const absolutePath = resolveInside(root, relativePath)
        const stat = await fs.promises.stat(absolutePath)
        output.push({
            path: relativePath,
            size: stat.size,
            sha256: await hashFileSha256(absolutePath),
            policy: 'managed'
        })
    }
}

async function snapshotManagedFiles(gamePath, roots = DEFAULT_MANAGED_ROOTS) {
    const files = []
    for (const root of roots) {
        const normalizedRoot = normalizeRelativePath(root)
        await walkFiles(gamePath, normalizedRoot, files)
    }
    files.sort((left, right) => left.path.localeCompare(right.path, 'en', { sensitivity: 'base' }))
    return files
}

function normalizeInstalledFiles(installedManifest) {
    const installed = new Map()
    for (const source of (Array.isArray(installedManifest?.files) ? installedManifest.files : [])) {
        try {
            const relativePath = normalizeRelativePath(source.path)
            const sha256 = String(source.sha256 || '').trim().toLowerCase()
            if (!/^[a-f0-9]{64}$/.test(sha256)) continue
            installed.set(relativePath.toLowerCase(), {
                path: relativePath,
                size: Number.isSafeInteger(Number(source.size)) ? Number(source.size) : 0,
                sha256,
                policy: FILE_POLICIES.has(source.policy) ? source.policy : 'managed'
            })
        } catch (error) {}
    }
    return installed
}

async function inspectLocalFile(gamePath, relativePath) {
    const absolutePath = resolveInside(gamePath, relativePath)
    if (!fs.existsSync(absolutePath)) return { exists: false, absolutePath }
    const stat = await fs.promises.lstat(absolutePath)
    if (!stat.isFile() || stat.isSymbolicLink()) return { exists: true, compatible: false, absolutePath }
    return {
        exists: true,
        compatible: true,
        absolutePath,
        size: stat.size,
        sha256: await hashFileSha256(absolutePath)
    }
}

async function buildUpdatePlan({ gamePath, targetManifest, installedManifest = {} }) {
    const target = normalizeManifest(targetManifest)
    const installed = normalizeInstalledFiles(installedManifest)
    const targetByPath = new Map(target.files.map((file) => [file.path.toLowerCase(), file]))
    const plan = {
        project_id: target.project_id,
        project_version: target.project_version,
        downloads: [],
        deletions: [],
        unchanged: [],
        preserved: [],
        conflicts: []
    }

    for (const file of target.files) {
        const local = await inspectLocalFile(gamePath, file.path)
        const previous = installed.get(file.path.toLowerCase())
        if (!local.exists) {
            plan.downloads.push({ action: 'add', file })
            continue
        }
        if (!local.compatible) {
            plan.conflicts.push({ path: file.path, reason: 'La ruta local no es un archivo normal.' })
            continue
        }
        if (local.sha256 === file.sha256 && local.size === file.size) {
            plan.unchanged.push({ path: file.path, sha256: local.sha256 })
            continue
        }
        if (file.policy === 'preserve' || file.policy === 'default_once') {
            plan.preserved.push({ path: file.path, reason: file.policy === 'preserve' ? 'Contenido preservado.' : 'Valor inicial ya personalizado.' })
            continue
        }
        if (!previous) {
            plan.conflicts.push({ path: file.path, reason: 'Existe un archivo local que no pertenece al manifiesto instalado.' })
            continue
        }
        if (local.sha256 !== previous.sha256) {
            plan.conflicts.push({ path: file.path, reason: 'El usuario modifico el archivo desde la instalacion anterior.' })
            continue
        }
        plan.downloads.push({ action: 'replace', file, previous_sha256: previous.sha256 })
    }

    for (const previous of installed.values()) {
        if (targetByPath.has(previous.path.toLowerCase()) || previous.policy !== 'managed') continue
        const local = await inspectLocalFile(gamePath, previous.path)
        if (!local.exists) continue
        if (!local.compatible || local.sha256 !== previous.sha256) {
            plan.preserved.push({ path: previous.path, reason: 'Archivo obsoleto modificado por el usuario.' })
            continue
        }
        plan.deletions.push({ path: previous.path, previous_sha256: previous.sha256 })
    }

    return plan
}

async function stageUpdateDownloads({ plan, stagingRoot, downloadFile }) {
    if (typeof downloadFile !== 'function') throw new Error('Falta el descargador para preparar la actualizacion.')
    await fs.promises.mkdir(stagingRoot, { recursive: true })

    for (const operation of plan.downloads) {
        const target = resolveInside(stagingRoot, operation.file.path)
        await fs.promises.mkdir(path.dirname(target), { recursive: true })
        let lastError = null
        for (const url of operation.file.downloads) {
            try {
                await downloadFile(url, target, operation.file)
                const stat = await fs.promises.stat(target)
                if (stat.size !== operation.file.size) throw new Error('El tamano descargado no coincide con el manifiesto.')
                const sha256 = await hashFileSha256(target)
                if (sha256 !== operation.file.sha256) throw new Error('El SHA-256 descargado no coincide con el manifiesto.')
                lastError = null
                break
            } catch (error) {
                lastError = error
                try { await fs.promises.unlink(target) } catch (cleanupError) {}
            }
        }
        if (lastError) throw new Error(`No se pudo preparar ${operation.file.path}: ${lastError.message}`)
    }
}

async function applyStagedUpdate({ gamePath, plan, stagingRoot, backupRoot }) {
    const absoluteGamePath = path.resolve(gamePath)
    const absoluteStagingRoot = path.resolve(stagingRoot)
    const absoluteBackupRoot = path.resolve(backupRoot)
    if (absoluteGamePath === absoluteStagingRoot || absoluteGamePath === absoluteBackupRoot || absoluteStagingRoot === absoluteBackupRoot) {
        throw new Error('Las rutas de juego, staging y respaldo deben ser diferentes.')
    }

    const applied = []
    const backedUp = []
    await fs.promises.mkdir(absoluteBackupRoot, { recursive: true })

    async function backupIfPresent(relativePath) {
        const target = resolveInside(absoluteGamePath, relativePath)
        if (!fs.existsSync(target)) return false
        const backup = resolveInside(absoluteBackupRoot, relativePath)
        await fs.promises.mkdir(path.dirname(backup), { recursive: true })
        await fs.promises.rename(target, backup)
        backedUp.push({ target, backup })
        return true
    }

    try {
        for (const operation of plan.downloads) {
            const staged = resolveInside(absoluteStagingRoot, operation.file.path)
            const target = resolveInside(absoluteGamePath, operation.file.path)
            if (!fs.existsSync(staged)) throw new Error(`Falta el archivo preparado ${operation.file.path}.`)
            await backupIfPresent(operation.file.path)
            await fs.promises.mkdir(path.dirname(target), { recursive: true })
            await fs.promises.rename(staged, target)
            applied.push(target)
        }

        for (const operation of plan.deletions) await backupIfPresent(operation.path)
        await fs.promises.rm(absoluteBackupRoot, { recursive: true, force: true })
        await fs.promises.rm(absoluteStagingRoot, { recursive: true, force: true })
        return { applied: plan.downloads.length, deleted: plan.deletions.length }
    } catch (error) {
        for (const target of applied.reverse()) {
            try { await fs.promises.rm(target, { force: true }) } catch (cleanupError) {}
        }
        for (const item of backedUp.reverse()) {
            try {
                await fs.promises.mkdir(path.dirname(item.target), { recursive: true })
                await fs.promises.rename(item.backup, item.target)
            } catch (restoreError) {}
        }
        throw new Error(`La actualizacion incremental fallo y fue revertida: ${error.message}`)
    }
}

module.exports = {
    DEFAULT_MANAGED_ROOTS,
    MANIFEST_SCHEMA_VERSION,
    applyStagedUpdate,
    buildUpdatePlan,
    hashFileSha256,
    normalizeManifest,
    normalizeRelativePath,
    resolveInside,
    snapshotManagedFiles,
    stageUpdateDownloads
}
