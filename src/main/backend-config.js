const fs = require('fs')
const path = require('path')

const FORBIDDEN_KEY = /(?:api[_-]?key|secret|private[_-]?key|access[_-]?token|bot[_-]?token|password|deploy[_-]?key)/i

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

function validateHttpsUrl(value, label, required, allowedHosts = []) {
    if (!value && !required) return ''
    try {
        const url = new URL(String(value || ''))
        if (url.protocol !== 'https:' || url.username || url.password || url.hash) return `${label} debe ser una URL HTTPS sin credenciales ni fragmentos.`
        if (allowedHosts.length && !allowedHosts.includes(url.hostname)) return `${label} debe usar ${allowedHosts.join(' o ')}.`
    } catch {
        return `${label} no es una URL válida.`
    }
    return ''
}

function validateBackendConfig(config) {
    const errors = []
    if (!config || typeof config !== 'object' || Array.isArray(config)) return ['La configuración backend debe ser un objeto.']
    if (config.schema_version !== 2) errors.push('schema_version debe ser 2.')
    if (config.provider !== 'github') errors.push('provider debe ser github.')
    if (!['development', 'production'].includes(config.environment)) errors.push('environment debe ser development o production.')
    if (typeof config.enabled !== 'boolean') errors.push('enabled debe ser booleano.')
    if (typeof config.content_enabled !== 'boolean') errors.push('content_enabled debe ser booleano.')
    const rawError = validateHttpsUrl(config.raw_content_url, 'raw_content_url', config.content_enabled === true, ['raw.githubusercontent.com'])
    const apiError = validateHttpsUrl(config.api_base_url, 'api_base_url', config.enabled === true)
    if (rawError) errors.push(rawError)
    if (apiError) errors.push(apiError)
    try {
        const rawUrl = new URL(String(config.raw_content_url || ''))
        if (config.content_enabled && !rawUrl.pathname.startsWith('/Pizzha541/ObsidianStudiosLauncher/main/')) errors.push('raw_content_url debe apuntar a Pizzha541/ObsidianStudiosLauncher en la rama main.')
    } catch {}
    const routes = config.routes && typeof config.routes === 'object' ? config.routes : {}
    const requiredRoutes = ['health', 'minecraft_exchange', 'session_refresh', 'session_logout', 'discord_link', 'discord_unlink', 'access_check', 'social_state', 'social_users', 'social_actions']
    for (const key of requiredRoutes) {
        if (!/^\/[a-z0-9/_-]+$/i.test(String(routes[key] || ''))) errors.push(`routes.${key} no es válido.`)
    }
    for (const key of findForbiddenKeys(config)) errors.push(`La configuración pública contiene un campo secreto prohibido: ${key}.`)
    return errors
}

function loadBackendConfig(filePath) {
    const resolved = path.resolve(filePath)
    const config = JSON.parse(fs.readFileSync(resolved, 'utf8'))
    const errors = validateBackendConfig(config)
    if (errors.length) throw new Error(`Configuración backend inválida:\n- ${errors.join('\n- ')}`)
    return Object.freeze({ ...config, routes: Object.freeze({ ...(config.routes || {}) }) })
}

module.exports = { findForbiddenKeys, loadBackendConfig, validateBackendConfig }
