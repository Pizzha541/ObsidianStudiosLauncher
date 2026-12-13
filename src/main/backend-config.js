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

function validateConvexUrl(value, suffix, label, required) {
    if (!value && !required) return ''
    try {
        const url = new URL(String(value || ''))
        if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.endsWith(suffix) || url.pathname !== '/') {
            return `${label} debe ser una URL HTTPS raíz de Convex terminada en ${suffix}.`
        }
    } catch {
        return `${label} no es una URL válida.`
    }
    return ''
}

function validateBackendConfig(config) {
    const errors = []
    if (!config || typeof config !== 'object' || Array.isArray(config)) return ['La configuración backend debe ser un objeto.']
    if (config.schema_version !== 2) errors.push('schema_version debe ser 2.')
    if (config.provider !== 'convex') errors.push('provider debe ser convex.')
    if (!['development', 'production'].includes(config.environment)) errors.push('environment debe ser development o production.')
    const required = config.enabled === true
    const deploymentError = validateConvexUrl(config.deployment_url, '.convex.cloud', 'deployment_url', required)
    const httpError = validateConvexUrl(config.http_actions_url, '.convex.site', 'http_actions_url', required)
    if (deploymentError) errors.push(deploymentError)
    if (httpError) errors.push(httpError)
    if (config.environment === 'production' && /frugal-dogfish-259/i.test(`${config.deployment_url || ''} ${config.http_actions_url || ''}`)) {
        errors.push('Producción no puede apuntar al despliegue de desarrollo frugal-dogfish-259.')
    }
    const routes = config.routes && typeof config.routes === 'object' ? config.routes : {}
    for (const key of ['health', 'catalog', 'news', 'minecraft_exchange', 'session_refresh', 'session_logout', 'discord_link', 'discord_unlink', 'access_check', 'social_state', 'social_users', 'social_actions', 'admin_authorize']) {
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
