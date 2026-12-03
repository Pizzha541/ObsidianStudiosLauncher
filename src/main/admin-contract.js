const ADMIN_ACTIONS = new Set([
    'admin.refresh', 'resource.list', 'user.status', 'report.status',
    'project.create', 'project.update', 'project.visibility', 'project.status', 'project.archive',
    'project.delete.plan', 'project.delete.prepare', 'project.delete.commit', 'project.delete.abort',
    'version.create', 'version.update', 'version.publish', 'version.revoke',
    'file.create', 'file.update', 'file.delete', 'news.create', 'news.update', 'news.publish', 'news.unpublish', 'news.delete',
    'access-code.create', 'access-code.revoke'
])

function clean(value, maxLength) {
    return String(value || '').trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength)
}

function normalizeAdminAction(payload = {}) {
    const type = clean(payload.type, 64)
    if (!ADMIN_ACTIONS.has(type)) throw new Error('Acción administrativa no permitida.')
    const requestId = clean(payload.requestId, 80)
    if (!requestId) throw new Error('Falta el identificador de auditoría.')
    const targetId = clean(payload.targetId, 64)
    const resource = clean(payload.resource, 32)
    const query = clean(payload.query, 64)
    const data = payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : {}
    if (type === 'resource.list' && !['users', 'projects', 'versions', 'reports', 'news', 'codes', 'audit'].includes(resource)) throw new Error('Recurso administrativo no permitido.')
    const requiresTarget = /\.(?:update|status|visibility|publish|unpublish|revoke|archive|delete|plan|prepare|commit|abort)$/.test(type)
    if (requiresTarget && !targetId) throw new Error('Falta el recurso administrativo de destino.')
    return Object.freeze({ type, requestId, targetId, resource, query, data: Object.freeze({ ...data }) })
}

function createUnavailableAdminState({ backendEnabled = false, verified = false } = {}) {
    return Object.freeze({
        available: false,
        authorized: false,
        reason: !verified ? 'minecraft_required' : backendEnabled ? 'backend_session_required' : 'backend_disabled',
        counts: Object.freeze({ users: 0, projects: 0, versions: 0, pendingReports: 0, news: 0, activeCodes: 0 }),
        items: Object.freeze([]),
        capabilities: Object.freeze({ users: false, moderation: false, projects: false, versions: false, news: false, codes: false, audit: false })
    })
}

module.exports = { ADMIN_ACTIONS, createUnavailableAdminState, normalizeAdminAction }
