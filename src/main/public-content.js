const MAX_PUBLIC_CONTENT_BYTES = 5 * 1024 * 1024
const MAX_PROJECTS = 500
const MAX_NEWS = 500
const FORBIDDEN_PUBLIC_KEY = /^(?:codigo_acceso|access_code|password|secret|api_key|bot_token|client_secret|github_token|private_key)$/i

function isValidPublicUrl(value, { allowRelative = false } = {}) {
    const candidate = String(value || '').trim()
    if (!candidate) return true
    if (allowRelative && /^\.\.\/(?!.*(?:^|\/)\.\.(?:\/|$))[a-z0-9_./-]+$/i.test(candidate)) return true
    try {
        const url = new URL(candidate)
        return url.protocol === 'https:' && !url.username && !url.password
    } catch {
        return false
    }
}

function findForbiddenPublicKeys(value, prefix = '') {
    const found = []
    if (!value || typeof value !== 'object') return found
    for (const [key, nested] of Object.entries(value)) {
        const current = prefix ? `${prefix}.${key}` : key
        if (FORBIDDEN_PUBLIC_KEY.test(key)) found.push(current)
        found.push(...findForbiddenPublicKeys(nested, current))
    }
    return found
}

function validatePublicContentDocument(document, options = {}) {
    const errors = []
    if (!document || typeof document !== 'object' || Array.isArray(document)) return ['El contenido público debe ser un objeto JSON.']
    let bytes = Infinity
    try { bytes = Buffer.byteLength(JSON.stringify(document), 'utf8') } catch {}
    if (bytes > Number(options.maxBytes || MAX_PUBLIC_CONTENT_BYTES)) errors.push('El contenido público supera el límite de 5 MB.')
    const projects = Array.isArray(document.projects) ? document.projects : Array.isArray(document.instances) ? document.instances : Array.isArray(document.modpacks) ? document.modpacks : null
    const news = document.news === undefined ? [] : document.news
    if (!projects) errors.push('El catálogo debe contener un arreglo projects, instances o modpacks.')
    if (!Array.isArray(news)) errors.push('news debe ser un arreglo.')
    if (projects?.length > MAX_PROJECTS) errors.push(`El catálogo supera ${MAX_PROJECTS} proyectos.`)
    if (Array.isArray(news) && news.length > MAX_NEWS) errors.push(`Las noticias superan ${MAX_NEWS} elementos.`)
    for (const key of findForbiddenPublicKeys(document)) errors.push(`El contenido público contiene un campo sensible prohibido: ${key}.`)
    for (const [index, project] of (projects || []).entries()) {
        if (!project || typeof project !== 'object' || Array.isArray(project)) { errors.push(`projects[${index}] no es un objeto.`); continue }
        if (!String(project.id || '').trim()) errors.push(`projects[${index}].id es obligatorio.`)
        if (!String(project.name || '').trim()) errors.push(`projects[${index}].name es obligatorio.`)
        const urls = [
            ['image', project.image], ['bg_image', project.bg_image], ['trailer_url', project.trailer_url],
            ['modpack_url', project.modpack_url], ['manifest_url', project.manifest_url],
            ['file.url', project.file?.url], ['manifest.url', project.manifest?.url]
        ]
        for (const [field, value] of urls) if (!isValidPublicUrl(value)) errors.push(`projects[${index}].${field} debe ser HTTPS.`)
        const access = project.access && typeof project.access === 'object' ? project.access : {}
        const accessType = String(access.type || project.access_type || 'public').toLowerCase()
        if (!['public', 'discord_role', 'role', 'code', 'hybrid', 'private', 'entitlement', ''].includes(accessType)) errors.push(`projects[${index}].access.type no es válido.`)
        for (const [field, value] of [['guild_id', access.guild_id || project.discord_guild_id], ['role_id', access.role_id || project.discord_role_id]]) {
            if (value && !/^\d{15,22}$/.test(String(value))) errors.push(`projects[${index}].${field} no es un ID público válido.`)
        }
    }
    for (const [index, item] of (Array.isArray(news) ? news : []).entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push(`news[${index}] no es un objeto.`); continue }
        if (!String(item.id || '').trim() || !String(item.title || '').trim()) errors.push(`news[${index}] requiere id y title.`)
        if (!isValidPublicUrl(item.image, { allowRelative: true })) errors.push(`news[${index}].image debe ser HTTPS o un recurso local seguro.`)
        if (item.action?.type === 'external' && !isValidPublicUrl(item.action.value)) errors.push(`news[${index}].action.value debe ser HTTPS.`)
    }
    return errors
}

function assertPublicContentDocument(document, options = {}) {
    const errors = validatePublicContentDocument(document, options)
    if (errors.length) throw Object.assign(new Error(`Contenido público inválido:\n- ${errors.join('\n- ')}`), { code: 'invalid_public_content' })
    return document
}

module.exports = { MAX_PUBLIC_CONTENT_BYTES, assertPublicContentDocument, findForbiddenPublicKeys, isValidPublicUrl, validatePublicContentDocument }
