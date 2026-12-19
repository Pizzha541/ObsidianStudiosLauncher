const crypto = require('crypto')

const PROTECTED_ACCESS_TYPES = new Set([
    'private',
    'entitlement',
    'role',
    'discord_role',
    'code',
    'hybrid'
])

function normalizeAccessType(project = {}) {
    return String(project.access_type || 'public').trim().toLowerCase() || 'public'
}

function isProtectedProject(project = {}) {
    return Boolean(
        project.requires_code ||
        project.discord_role_id ||
        PROTECTED_ACCESS_TYPES.has(normalizeAccessType(project))
    )
}

function accessPolicyFingerprint(project = {}) {
    const policy = {
        id: String(project.id || ''),
        type: normalizeAccessType(project),
        requiresCode: Boolean(project.requires_code),
        guildId: String(project.discord_guild_id || ''),
        roleId: String(project.discord_role_id || ''),
        version: String(project.project_version || '')
    }
    return crypto.createHash('sha256').update(JSON.stringify(policy)).digest('hex')
}

function normalizeAccessMethod(value = '') {
    const method = String(value || '').trim().toLowerCase()
    if (['code', 'password', 'access_code'].includes(method)) return 'code'
    if (['role', 'discord', 'discord_role'].includes(method)) return 'discord_role'
    if (method === 'public') return 'public'
    return method || 'entitlement'
}

function validateProjectAccessResult(project = {}, result = {}) {
    if (result?.granted !== true) return { valid: false, reason: result?.reason || 'access_denied' }
    const type = normalizeAccessType(project)
    const method = normalizeAccessMethod(result.method)
    if (['admin', 'admin_role', 'owner', 'owner_override'].includes(String(result.method || '').trim().toLowerCase())) {
        return { valid: false, reason: 'project_role_required' }
    }
    if (['role', 'discord_role'].includes(type) && method !== 'discord_role') {
        return { valid: false, reason: 'project_role_required' }
    }
    if (type === 'code' && method !== 'code') {
        return { valid: false, reason: 'project_code_required' }
    }
    if (type === 'hybrid' && !['discord_role', 'code'].includes(method)) {
        return { valid: false, reason: 'project_access_required' }
    }
    const confirmedGuildId = String(result.guildId || result.guild_id || result.entitlement?.guildId || result.entitlement?.guild_id || '')
    const confirmedRoleId = String(result.roleId || result.role_id || result.entitlement?.roleId || result.entitlement?.role_id || '')
    if (confirmedGuildId && project.discord_guild_id && confirmedGuildId !== String(project.discord_guild_id)) {
        return { valid: false, reason: 'project_guild_mismatch' }
    }
    if (confirmedRoleId && project.discord_role_id && confirmedRoleId !== String(project.discord_role_id)) {
        return { valid: false, reason: 'project_role_mismatch' }
    }
    return { valid: true, method }
}

function createProjectAccessStore({ ttlMs = 10 * 60 * 1000, now = () => Date.now() } = {}) {
    const grants = new Map()

    function remember(project, method) {
        const projectId = String(project?.id || '')
        if (!projectId || !isProtectedProject(project)) {
            if (projectId) grants.delete(projectId)
            return null
        }
        const grant = {
            projectId,
            fingerprint: accessPolicyFingerprint(project),
            method: normalizeAccessMethod(method),
            expiresAt: now() + ttlMs
        }
        grants.set(projectId, grant)
        return grant
    }

    function get(project) {
        const projectId = String(project?.id || '')
        const grant = grants.get(projectId)
        if (!grant) return null
        if (grant.expiresAt <= now() || grant.fingerprint !== accessPolicyFingerprint(project)) {
            grants.delete(projectId)
            return null
        }
        return grant
    }

    function canReuseWithoutBackend(project) {
        const grant = get(project)
        return Boolean(grant && grant.method === 'code')
    }

    function invalidate(projectId) {
        grants.delete(String(projectId || ''))
    }

    function invalidateChanged(previousProjects = [], nextProjects = []) {
        const previous = new Map(previousProjects.map((project) => [String(project?.id || ''), project]))
        const next = new Map(nextProjects.map((project) => [String(project?.id || ''), project]))
        for (const projectId of grants.keys()) {
            const before = previous.get(projectId)
            const after = next.get(projectId)
            if (!after || !before || accessPolicyFingerprint(before) !== accessPolicyFingerprint(after)) grants.delete(projectId)
        }
    }

    return { remember, get, canReuseWithoutBackend, invalidate, invalidateChanged }
}

module.exports = {
    accessPolicyFingerprint,
    createProjectAccessStore,
    isProtectedProject,
    normalizeAccessMethod,
    normalizeAccessType,
    validateProjectAccessResult
}
