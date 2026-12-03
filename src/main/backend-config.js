const fs = require('fs')
const path = require('path')

const FORBIDDEN_KEY = /(?:api[_-]?key|secret|private[_-]?key|access[_-]?token|bot[_-]?token|password)/i

function findForbiddenKeys(value, prefix = '') {
    const found = []
    if (!value || typeof value !== 'object') return found
    for (const [key, nested] of Object.entries(value)) {
        const current = prefix ? `${prefix}.${key}` : key
        if (FORBIDDEN_KEY.test(key)) found.push(current)
        found.push(...findForbiddenKeys(nested, current))
    }
    return found
}

function validateBackendConfig(config) {
    const errors = []
    if (!config || typeof config !== 'object' || Array.isArray(config)) return ['La configuracion backend debe ser un objeto.']
    if (config.schema_version !== 1) errors.push('schema_version debe ser 1.')
    if (config.provider !== 'appwrite') errors.push('provider debe ser appwrite.')

    try {
        const endpoint = new URL(String(config.endpoint || ''))
        if (endpoint.protocol !== 'https:' || endpoint.pathname.replace(/\/$/, '') !== '/v1') errors.push('endpoint debe ser una URL HTTPS de Appwrite terminada en /v1.')
    } catch (error) {
        errors.push('endpoint no es una URL valida.')
    }

    for (const key of ['project_id', 'database_id', 'asset_bucket_id']) {
        if (!/^[a-zA-Z0-9._-]{1,64}$/.test(String(config[key] || ''))) errors.push(`${key} no es valido.`)
    }

    const catalog = config.catalog && typeof config.catalog === 'object' ? config.catalog : {}
    if (!['legacy_pending_migration', 'appwrite'].includes(catalog.source || 'legacy_pending_migration')) errors.push('catalog.source no es válido.')
    for (const key of ['api_path', 'news_path']) {
        if (catalog[key] && !/^\/v1\/[a-z/-]+$/.test(String(catalog[key]))) errors.push(`catalog.${key} no es válido.`)
    }

    const functions = config.functions && typeof config.functions === 'object' ? config.functions : {}
    if (config.enabled === true && (!functions.api || !functions.jobs)) {
        errors.push('No se puede habilitar Appwrite hasta configurar las Functions api y jobs.')
    }
    for (const key of findForbiddenKeys(config)) errors.push(`La configuracion publica contiene un campo secreto prohibido: ${key}.`)
    return errors
}

function loadBackendConfig(filePath) {
    const resolved = path.resolve(filePath)
    const config = JSON.parse(fs.readFileSync(resolved, 'utf8'))
    const errors = validateBackendConfig(config)
    if (errors.length) throw new Error(`Configuracion backend invalida:\n- ${errors.join('\n- ')}`)
    return Object.freeze({
        ...config,
        functions: Object.freeze({ ...(config.functions || {}) }),
        catalog: Object.freeze({ ...(config.catalog || {}) })
    })
}

module.exports = { findForbiddenKeys, loadBackendConfig, validateBackendConfig }
