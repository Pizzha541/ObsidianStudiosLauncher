const RETRYABLE_STATUS = new Set([408, 429, 502, 503, 504])

function normalizeRoute(value) {
    const route = String(value || '').trim()
    if (!/^\/[a-z0-9/_-]+(?:\?[a-z0-9%&=._~-]*)?$/i.test(route) || route.includes('..')) throw new Error('Ruta Convex no válida.')
    return route
}

function createConvexHttpClient({ axios, config, getSessionToken = () => '', onSessionRejected = () => {} }) {
    if (!axios || typeof axios.request !== 'function') throw new Error('Falta el cliente HTTP.')
    if (!config?.enabled) throw Object.assign(new Error('El backend Convex está desactivado para este entorno.'), { code: 'backend_disabled' })
    const baseUrl = String(config.http_actions_url || '').replace(/\/$/, '')
    if (!baseUrl) throw new Error('Falta la URL de HTTP Actions de Convex.')
    return async function request(route, method = 'GET', body = {}, options = {}) {
        const pathname = normalizeRoute(route)
        const verb = String(method || 'GET').toUpperCase()
        if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(verb)) throw new Error('Método Convex no permitido.')
        const authenticated = options.authenticated !== false
        const token = authenticated ? String(getSessionToken() || '') : ''
        if (authenticated && !token) throw Object.assign(new Error('La sesión de Obsidian no está disponible.'), { code: 'backend_session_required', status: 401 })
        const headers = { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Obsidian-Client': 'launcher' }
        if (token) headers.Authorization = `Bearer ${token}`
        if (options.requestId) headers['X-Obsidian-Request-Id'] = String(options.requestId).slice(0, 96)
        const attempts = verb === 'GET' || options.idempotent === true ? 2 : 1
        let lastError
        for (let attempt = 0; attempt < attempts; attempt += 1) {
            try {
                const response = await axios.request({ url: `${baseUrl}${pathname}`, method: verb, data: verb === 'GET' ? undefined : body, headers, timeout: Number(config.request_timeout_ms || 20000), validateStatus: () => true })
                if (response.status === 401 && authenticated) onSessionRejected()
                if (response.status >= 400) {
                    const error = new Error(response.data?.message || `Convex respondió ${response.status}.`)
                    error.status = response.status
                    error.code = response.data?.error || 'backend_error'
                    if (attempt + 1 < attempts && RETRYABLE_STATUS.has(response.status)) { lastError = error; continue }
                    throw error
                }
                return response.data && typeof response.data === 'object' ? response.data : {}
            } catch (error) {
                if (error.status) throw error
                lastError = error
                if (attempt + 1 >= attempts) break
            }
        }
        const failure = new Error(`Convex no está disponible: ${lastError?.message || 'error de red'}`)
        failure.code = 'backend_unavailable'
        throw failure
    }
}

module.exports = { createConvexHttpClient, normalizeRoute }
