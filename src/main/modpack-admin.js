const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const AdmZip = require('adm-zip')
const { normalizeManifest, normalizeRelativePath } = require('./manifest-v2')

const MAX_ARCHIVE_BYTES = 2 * 1024 * 1024 * 1024
const MAX_ENTRY_BYTES = 512 * 1024 * 1024
const MAX_ENTRIES = 10000
const MAX_COMPRESSION_RATIO = 200
const SAFE_DOWNLOAD_HOSTS = new Set(['cdn.modrinth.com', 'github.com', 'objects.githubusercontent.com', 'raw.githubusercontent.com'])
const PROTECTED_ROOTS = new Set(['saves', 'screenshots', 'logs', 'crash-reports', 'backups', 'world', 'worlds'])

function sha256Buffer(value) {
    return crypto.createHash('sha256').update(value).digest('hex')
}

function stableId(prefix, value) {
    const cleanPrefix = String(prefix || 'item').replace(/[^a-z0-9_-]/gi, '').slice(0, 12) || 'item'
    return `${cleanPrefix}_${sha256Buffer(String(value || '')).slice(0, 23)}`
}

function normalizePackPath(value) {
    const clean = String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '')
    if (!clean || clean.includes('\0') || clean.startsWith('/') || /^[a-z]:/i.test(clean)) throw new Error('Ruta absoluta o vacía no permitida.')
    const normalized = path.posix.normalize(clean)
    if (normalized.startsWith('../') || normalized.split('/').some((part) => !part || part === '..')) throw new Error('La ruta intenta salir del modpack.')
    if (normalized.length > 512) throw new Error('La ruta supera el límite de 512 caracteres.')
    return normalized
}

function windowsPathKey(value) {
    return normalizePackPath(value).normalize('NFC').toLocaleLowerCase('en-US')
}

function isProtectedPath(relativePath) {
    const root = normalizePackPath(relativePath).split('/')[0].toLowerCase()
    return PROTECTED_ROOTS.has(root)
}

function classifyPackPath(relativePath) {
    const normalized = normalizePackPath(relativePath)
    const root = normalized.split('/')[0].toLowerCase()
    const ext = path.extname(normalized).toLowerCase()
    if (root === 'mods' || ext === '.jar') return 'mod'
    if (root === 'shaderpacks') return 'shader'
    if (root === 'resourcepacks' || root === 'texturepacks') return 'resourcepack'
    if (root === 'datapacks') return 'datapack'
    if (root === 'scripts' || root === 'kubejs') return 'script'
    if (root === 'config' || root === 'defaultconfigs' || ['.json', '.toml', '.cfg', '.properties', '.txt'].includes(ext)) return 'config'
    return 'other'
}

function parseJsonBuffer(buffer, label) {
    try { return JSON.parse(buffer.toString('utf8')) } catch { throw new Error(`Metadata JSON inválida en ${label}.`) }
}

function normalizeLoaderName(value) {
    const loader = String(value || '').toLowerCase().replace(/^minecraft/, '')
    if (loader.includes('neoforge')) return 'neoforge'
    if (loader.includes('fabric')) return 'fabric'
    if (loader.includes('quilt')) return 'quilt'
    if (loader.includes('forge')) return 'forge'
    if (loader.includes('vanilla')) return 'vanilla'
    return ''
}

function parseLoaderIdentifier(value) {
    const raw = String(value || '').trim()
    const loader = normalizeLoaderName(raw)
    if (!loader) return null
    const version = raw.replace(/^.*?(?:neoforge|forge|fabric-loader|fabric|quilt-loader|quilt)[-: ]*/i, '')
    return { loader, version: version === raw ? '' : version }
}

function detectJarMetadata(buffer, fileName = '') {
    if (!/\.jar$/i.test(fileName) || buffer.length > 64 * 1024 * 1024) return null
    try {
        const jar = new AdmZip(buffer)
        const get = (name) => jar.getEntry(name)?.getData()
        const fabric = get('fabric.mod.json')
        if (fabric) {
            const data = parseJsonBuffer(fabric, `${fileName}:fabric.mod.json`)
            const minecraft = data.depends?.minecraft
            return { id: data.id || '', name: data.name || data.id || path.basename(fileName, '.jar'), version: data.version || '', loader: 'fabric', minecraft: typeof minecraft === 'string' ? minecraft : '', source: 'fabric.mod.json', confirmed: true }
        }
        const quilt = get('quilt.mod.json')
        if (quilt) {
            const data = parseJsonBuffer(quilt, `${fileName}:quilt.mod.json`)
            const meta = data.quilt_loader?.metadata || {}
            return { id: data.quilt_loader?.id || '', name: meta.name || data.quilt_loader?.id || path.basename(fileName, '.jar'), version: data.quilt_loader?.version || '', loader: 'quilt', minecraft: '', source: 'quilt.mod.json', confirmed: true }
        }
        const neo = get('META-INF/neoforge.mods.toml')
        const forge = neo || get('META-INF/mods.toml')
        if (forge) {
            const text = forge.toString('utf8')
            const value = (key) => text.match(new RegExp(`^\\s*${key}\\s*=\\s*["']([^"']+)["']`, 'mi'))?.[1] || ''
            const dependencies = [...text.matchAll(/modId\s*=\s*["']minecraft["'][\s\S]{0,500}?versionRange\s*=\s*["']([^"']+)["']/gi)]
            return { id: value('modId'), name: value('displayName') || value('modId') || path.basename(fileName, '.jar'), version: value('version'), loader: neo ? 'neoforge' : 'forge', minecraft: dependencies[0]?.[1] || '', source: neo ? 'neoforge.mods.toml' : 'mods.toml', confirmed: true }
        }
    } catch {
        return { id: '', name: path.basename(fileName, '.jar'), version: '', loader: '', minecraft: '', source: 'unreadable-jar', confirmed: false }
    }
    return null
}

function resolveDetection(evidence = []) {
    const useful = evidence.filter((item) => item && item.loader)
    const loaders = [...new Set(useful.map((item) => item.loader))]
    const versions = [...new Set(useful.map((item) => item.version).filter(Boolean))]
    return {
        loader: loaders.length === 1 ? loaders[0] : '',
        loaderVersion: loaders.length === 1 && versions.length === 1 ? versions[0] : '',
        confirmed: loaders.length === 1,
        ambiguous: loaders.length > 1 || versions.length > 1,
        evidence: useful
    }
}

function detectZipPackMetadata(entries) {
    const evidence = []
    let minecraftVersion = ''
    let name = ''
    let version = ''
    const find = (target) => entries.find((entry) => !entry.isDirectory && entry.entryName.replace(/\\/g, '/').toLowerCase() === target)
    const curse = find('manifest.json')
    if (curse) {
        try {
            const data = parseJsonBuffer(entryData(curse), 'manifest.json')
            if (data.minecraft?.version) minecraftVersion = String(data.minecraft.version)
            for (const item of data.minecraft?.modLoaders || []) {
                const parsed = parseLoaderIdentifier(item.id)
                if (parsed) evidence.push({ ...parsed, source: 'CurseForge manifest.json', confirmed: Boolean(item.primary) })
            }
            name = String(data.name || '')
            version = String(data.version || '')
        } catch {}
    }
    const mmc = find('mmc-pack.json')
    if (mmc) {
        try {
            const data = parseJsonBuffer(entryData(mmc), 'mmc-pack.json')
            for (const component of data.components || []) {
                if (component.uid === 'net.minecraft') minecraftVersion = String(component.version || minecraftVersion)
                const parsed = parseLoaderIdentifier(component.uid)
                if (parsed) evidence.push({ loader: parsed.loader, version: String(component.version || ''), source: 'Prism mmc-pack.json', confirmed: true })
            }
        } catch {}
    }
    for (const entry of entries) {
        if (entry.isDirectory || !/\.jar$/i.test(entry.entryName) || Number(entry.header?.size || 0) > 64 * 1024 * 1024) continue
        const metadata = detectJarMetadata(entryData(entry), entry.entryName)
        if (metadata?.loader) evidence.push({ loader: metadata.loader, version: '', source: `${entry.entryName}:${metadata.source}`, confirmed: false })
        if (!minecraftVersion && metadata?.minecraft) minecraftVersion = metadata.minecraft
    }
    return { name, version, minecraftVersion, ...resolveDetection(evidence) }
}

function safeDownloadUrl(value) {
    try {
        const url = new URL(String(value || ''))
        return url.protocol === 'https:' && SAFE_DOWNLOAD_HOSTS.has(url.hostname.toLowerCase()) ? url.toString() : ''
    } catch {
        return ''
    }
}

function entryData(entry) {
    const size = Number(entry?.header?.size || 0)
    const compressed = Math.max(1, Number(entry?.header?.compressedSize || size || 1))
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_ENTRY_BYTES) throw new Error(`Entrada demasiado grande: ${entry.entryName}`)
    if (size > 10 * 1024 * 1024 && size / compressed > MAX_COMPRESSION_RATIO) throw new Error(`Posible ZIP bomb detectado: ${entry.entryName}`)
    const data = entry.getData()
    if (data.length !== size) throw new Error(`Tamaño inconsistente en ${entry.entryName}`)
    return data
}

function validateArchiveEntries(entries) {
    if (entries.length > MAX_ENTRIES) throw new Error(`El archivo supera ${MAX_ENTRIES} entradas.`)
    let total = 0
    const seen = new Map()
    for (const entry of entries) {
        const relativePath = normalizePackPath(entry.entryName)
        const key = windowsPathKey(relativePath)
        const previous = seen.get(key)
        if (previous) {
            if (previous.isDirectory && entry.isDirectory) continue
            throw new Error(`Ruta duplicada para Windows: ${previous.path} y ${relativePath}`)
        }
        seen.set(key, { path: relativePath, isDirectory: Boolean(entry.isDirectory) })
        if (entry.isDirectory) continue
        const size = Number(entry.header?.size || 0)
        total += size
        if (total > MAX_ARCHIVE_BYTES) throw new Error('El contenido descomprimido supera 2 GB.')
        if (size > MAX_ENTRY_BYTES) throw new Error(`Entrada demasiado grande: ${relativePath}`)
        const compressed = Math.max(1, Number(entry.header?.compressedSize || size || 1))
        if (size > 10 * 1024 * 1024 && size / compressed > MAX_COMPRESSION_RATIO) throw new Error(`Posible ZIP bomb detectado: ${relativePath}`)
    }
    return total
}

function fileRecord({ relativePath, size, sha256 = '', source = 'archive', sourcePath = '', downloads = [], hashes = {}, metadata = null }) {
    const normalized = normalizePackPath(relativePath)
    return {
        id: stableId('file', `${normalized}:${sha256 || JSON.stringify(hashes)}`),
        path: normalized,
        name: path.posix.basename(normalized),
        kind: classifyPackPath(normalized),
        size,
        sha256,
        source,
        sourcePath,
        downloads,
        hashes,
        metadata,
        policy: classifyPackPath(normalized) === 'config' ? 'default_once' : 'managed',
        status: sha256 ? 'ready' : 'pending_download'
    }
}

function analyzeMrpack(zip, archivePath, entries, warnings) {
    const indexEntry = entries.find((entry) => !entry.isDirectory && entry.entryName.replace(/\\/g, '/').toLowerCase() === 'modrinth.index.json')
    if (!indexEntry) throw new Error('El MRPACK no contiene modrinth.index.json.')
    let index
    try { index = JSON.parse(entryData(indexEntry).toString('utf8')) } catch (error) { throw new Error(`Índice MRPACK inválido: ${error.message}`) }
    if (Number(index.formatVersion) !== 1 || !index.game || !index.versionId) throw new Error('El índice MRPACK no contiene metadata compatible.')
    const files = []
    for (const item of Array.isArray(index.files) ? index.files : []) {
        const relativePath = normalizePackPath(item.path)
        if (isProtectedPath(relativePath)) { warnings.push(`Se omitió ruta protegida: ${relativePath}`); continue }
        const downloads = (Array.isArray(item.downloads) ? item.downloads : []).map(safeDownloadUrl).filter(Boolean)
        if (!downloads.length) warnings.push(`Origen externo no autorizado o ausente: ${relativePath}`)
        files.push(fileRecord({ relativePath, size: Number(item.fileSize || 0), downloads, hashes: item.hashes || {}, source: 'modrinth' }))
    }
    for (const entry of entries) {
        if (entry.isDirectory) continue
        const name = normalizePackPath(entry.entryName)
        if (!name.toLowerCase().startsWith('overrides/')) continue
        const relativePath = name.slice('overrides/'.length)
        if (!relativePath || isProtectedPath(relativePath)) { warnings.push(`Se omitió override protegido: ${relativePath || name}`); continue }
        const data = entryData(entry)
        files.push(fileRecord({ relativePath, size: data.length, sha256: sha256Buffer(data), source: 'mrpack_override', sourcePath: archivePath }))
    }
    const dependency = Object.entries(index.dependencies || {}).find(([key]) => ['forge', 'neoforge', 'fabric-loader', 'quilt-loader'].includes(key))
    const loader = dependency ? normalizeLoaderName(dependency[0]) : 'vanilla'
    return { metadata: { name: index.name || '', version: index.versionId, summary: index.summary || '', minecraftVersion: index.dependencies?.minecraft || '', loader, loaderVersion: dependency?.[1] || '', detection: { confirmed: Boolean(index.dependencies?.minecraft && loader), ambiguous: false, evidence: [{ source: 'modrinth.index.json', loader, version: dependency?.[1] || '', confirmed: true }] } }, files }
}

function analyzeZip(zip, archivePath, entries, warnings) {
    const files = []
    const detected = detectZipPackMetadata(entries)
    for (const entry of entries) {
        if (entry.isDirectory) continue
        const relativePath = normalizePackPath(entry.entryName)
        if (['manifest.json', 'modrinth.index.json'].includes(relativePath.toLowerCase())) continue
        if (isProtectedPath(relativePath)) { warnings.push(`Se omitió ruta protegida: ${relativePath}`); continue }
        const data = entryData(entry)
        files.push(fileRecord({ relativePath, size: data.length, sha256: sha256Buffer(data), source: 'zip', sourcePath: archivePath, metadata: detectJarMetadata(data, relativePath) }))
    }
    if (!files.some((item) => ['mod', 'config', 'shader', 'resourcepack', 'datapack', 'script'].includes(item.kind))) warnings.push('No se detectó una estructura típica de modpack; revisa el contenido antes de guardarlo.')
    if (detected.ambiguous) warnings.push('La detección de loader es ambigua; revisa y corrige el loader manualmente.')
    if (!detected.loader) warnings.push('No se pudo confirmar el loader desde metadata; no se inventó ningún valor.')
    return { metadata: { name: detected.name, version: detected.version, minecraftVersion: detected.minecraftVersion, loader: detected.loader, loaderVersion: detected.loaderVersion, detection: detected }, files }
}

function summarizeAnalysis(files, warnings = []) {
    const pathKeys = new Map()
    const hashes = new Map()
    const conflicts = []
    for (const file of files) {
        const pathKey = windowsPathKey(file.path)
        if (pathKeys.has(pathKey)) conflicts.push(`Ruta repetida para Windows: ${pathKeys.get(pathKey)} y ${file.path}. Conserva solo una.`)
        else pathKeys.set(pathKey, file.path)
        if (file.sha256) {
            if (hashes.has(file.sha256) && windowsPathKey(hashes.get(file.sha256)) !== pathKey) warnings.push(`Contenido idéntico en rutas distintas: ${hashes.get(file.sha256)} y ${file.path}. Es válido si el modpack necesita ambas copias.`)
            else hashes.set(file.sha256, file.path)
        }
    }
    return {
        files,
        warnings: [...new Set(warnings)],
        conflicts: [...new Set(conflicts)],
        totals: files.reduce((total, file) => ({ files: total.files + 1, bytes: total.bytes + Number(file.size || 0), ready: total.ready + Number(file.status === 'ready'), pending: total.pending + Number(file.status !== 'ready') }), { files: 0, bytes: 0, ready: 0, pending: 0 })
    }
}

async function analyzeAdminArchive(archivePath) {
    const resolved = path.resolve(String(archivePath || ''))
    const stat = await fs.promises.stat(resolved)
    if (!stat.isFile() || stat.size > MAX_ARCHIVE_BYTES) throw new Error('El archivo no es válido o supera 2 GB.')
    const extension = path.extname(resolved).toLowerCase()
    if (!['.zip', '.mrpack'].includes(extension)) throw new Error('Solo se admiten ZIP y MRPACK.')
    const zip = new AdmZip(resolved)
    const entries = zip.getEntries()
    const unpackedBytes = validateArchiveEntries(entries)
    const warnings = []
    const result = extension === '.mrpack' ? analyzeMrpack(zip, resolved, entries, warnings) : analyzeZip(zip, resolved, entries, warnings)
    return { type: extension.slice(1), archive: { name: path.basename(resolved), size: stat.size, unpackedBytes }, metadata: result.metadata, ...summarizeAnalysis(result.files, warnings) }
}

async function analyzeAdminFiles(filePaths, category = '') {
    const records = []
    for (const filePath of [...new Set((filePaths || []).map((value) => path.resolve(String(value))))].slice(0, 1000)) {
        const stat = await fs.promises.stat(filePath)
        if (!stat.isFile() || stat.size > MAX_ENTRY_BYTES) throw new Error(`Archivo no válido o demasiado grande: ${path.basename(filePath)}`)
        const kind = ['mod', 'config', 'shader', 'resourcepack', 'datapack', 'script', 'other'].includes(category) ? category : classifyPackPath(path.basename(filePath))
        const root = { mod: 'mods', config: 'config', shader: 'shaderpacks', resourcepack: 'resourcepacks', datapack: 'datapacks', script: 'scripts', other: 'files' }[kind]
        const relativePath = normalizePackPath(`${root}/${path.basename(filePath)}`)
        const data = await fs.promises.readFile(filePath)
        const record = fileRecord({ relativePath, size: stat.size, sha256: sha256Buffer(data), source: 'local', sourcePath: filePath, metadata: detectJarMetadata(data, relativePath) })
        record.kind = kind
        records.push(record)
    }
    return summarizeAnalysis(records)
}

function diffAdminFiles(previous = [], next = []) {
    const before = new Map(previous.map((file) => [String(file.path).toLowerCase(), file]))
    const after = new Map(next.map((file) => [String(file.path).toLowerCase(), file]))
    return {
        added: [...after].filter(([key]) => !before.has(key)).map(([, file]) => file),
        modified: [...after].filter(([key, file]) => before.has(key) && before.get(key).sha256 !== file.sha256).map(([, file]) => file),
        removed: [...before].filter(([key]) => !after.has(key)).map(([, file]) => file),
        unchanged: [...after].filter(([key, file]) => before.get(key)?.sha256 === file.sha256).map(([, file]) => file)
    }
}

function buildAdminManifest({ projectId, version, minecraftVersion, loader, loaderVersion, files }) {
    const pending = (files || []).filter((file) => !/^[a-f0-9]{64}$/i.test(String(file.sha256 || '')))
    if (pending.length) throw new Error(`${pending.length} archivos externos requieren descarga y verificación SHA-256 antes de publicar.`)
    const document = {
        schema_version: 2,
        project_id: projectId,
        project_version: version,
        minecraft_version: minecraftVersion,
        loader,
        loader_version: loaderVersion || '',
        generated_at: new Date().toISOString(),
        files: files.map((file) => ({ path: file.path, size: file.size, sha256: file.sha256, policy: file.policy || 'managed', downloads: file.downloads || [] }))
    }
    const manifest = normalizeManifest(document, { requireDownloads: false })
    const json = JSON.stringify(manifest, null, 2)
    return { manifest, json, sha256: sha256Buffer(json), size: Buffer.byteLength(json) }
}

function buildCatalogMigrationPlan(content) {
    const projects = []
    const versions = []
    const files = []
    const news = []
    const migratedAt = String(content?.generated_at || new Date().toISOString())
    const migrationActor = 'migration_catalog_v1'
    for (const source of Array.isArray(content?.projects) ? content.projects : []) {
        const slug = String(source.id || source.slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 100)
        if (!slug) throw new Error('El catálogo contiene un proyecto sin ID migrable.')
        const projectId = stableId('prj', slug)
        const versionId = stableId('ver', `${slug}:${source.project_version}`)
        const manifestId = stableId('manifest', `${slug}:${source.project_version}`)
        const accessType = ['discord_role', 'code', 'hybrid'].includes(source.access?.type) ? source.access.type : 'public'
        const assetId = source.file?.url ? stableId('asset', source.file.url) : null
        projects.push({ $id: projectId, slug, name: source.name, summary: source.description || null, visibility: accessType === 'public' ? 'public' : 'private', status: 'active', current_version_id: versionId, hero_file_id: null, requires_code: Boolean(source.access?.requires_code), image_url: source.image || null, trailer_url: source.trailer_url || null, featured: Boolean(source.featured), access_type: accessType, discord_guild_id: source.access?.guild_id || null, discord_role_id: source.access?.role_id || null, created_by: migrationActor, created_at: migratedAt, updated_at: migratedAt })
        versions.push({ $id: versionId, project_id: projectId, version: source.project_version, minecraft_version: source.minecraft_version, loader: source.loader, loader_version: source.loader_version || null, changelog: Array.isArray(source.changelog) ? source.changelog.join('\n') : null, manifest_file_id: manifestId, archive_file_id: assetId, archive_format: source.file?.type || 'zip', manifest_url: null, archive_url: source.file?.url || null, status: 'published', published_at: migratedAt, created_by: migrationActor, created_at: migratedAt })
        if (source.file?.url) {
            const relativePath = `archives/${path.posix.basename(new URL(source.file.url).pathname) || `${slug}.${source.file.type || 'zip'}`}`
            files.push({ $id: assetId, version_id: versionId, path: relativePath, path_hash: sha256Buffer(relativePath.toLowerCase()), kind: 'other', sha256: source.file.sha256, size: source.file.size, storage_file_id: stableId('release', source.file.url), download_url: source.file.url, client_policy: 'replace', created_at: migratedAt })
        }
    }
    for (const item of Array.isArray(content?.news) ? content.news : []) {
        const slug = String(item.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 120)
        news.push({ $id: stableId('news', slug), slug, title: item.title, excerpt: item.summary || null, body: item.content || item.summary || '', category: item.type || null, image_file_id: null, image_url: item.image || null, project_slug: item.project_id || null, version: item.version || null, featured: Boolean(item.featured), priority: Math.max(0, Number(item.priority || 0)), action_json: item.action ? JSON.stringify(item.action) : null, tags_json: Array.isArray(item.tags) ? JSON.stringify(item.tags) : null, status: item.status || 'draft', publish_at: item.publish_at || migratedAt, author_id: migrationActor, created_at: migratedAt, updated_at: migratedAt })
    }
    return { schema_version: 2, mode: 'dry-run', source: 'content/launcher-content.json', projects, project_versions: versions, project_files: files, news, checks: { projectCount: projects.length, versionCount: versions.length, archiveCount: files.length, newsCount: news.length, destructive: false } }
}

module.exports = { MAX_ARCHIVE_BYTES, MAX_ENTRY_BYTES, MAX_ENTRIES, analyzeAdminArchive, analyzeAdminFiles, buildAdminManifest, buildCatalogMigrationPlan, classifyPackPath, diffAdminFiles, isProtectedPath, normalizePackPath, safeDownloadUrl, stableId, windowsPathKey }
