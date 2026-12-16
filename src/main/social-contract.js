const SOCIAL_ACTIONS = new Set([
    'profile.refresh', 'users.search', 'request.send', 'request.accept', 'request.reject',
    'request.cancel', 'friend.remove', 'user.block', 'user.unblock', 'presence.update',
    'conversation.open', 'conversation.read', 'message.send'
])

function cleanText(value, maxLength) {
    return String(value || '').trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength)
}

function normalizeSocialAction(payload = {}) {
    const type = cleanText(payload.type, 48)
    if (!SOCIAL_ACTIONS.has(type)) throw new Error('Acción social no permitida.')
    const requestId = cleanText(payload.requestId, 80)
    if (!requestId) throw new Error('Falta el identificador de la solicitud.')
    const targetId = cleanText(payload.targetId, 64)
    const query = cleanText(payload.query, 32)
    const message = cleanText(payload.message, 2000)
    const activity = cleanText(payload.activity, 120)
    const projectId = cleanText(payload.projectId, 36)
    if (type === 'users.search' && query.length < 3) throw new Error('Escribe al menos 3 caracteres para buscar.')
    if (/^(?:request\.|friend\.|user\.|conversation\.)/.test(type) && !targetId) throw new Error('Falta el usuario o recurso de destino.')
    if (type === 'message.send' && (!targetId || !message)) throw new Error('Falta la conversación o el mensaje.')
    const presence = ['online', 'away', 'busy', 'offline'].includes(payload.presence) ? payload.presence : 'online'
    return Object.freeze({ type, requestId, targetId, query, message, presence, activity, projectId })
}

function createUnavailableSocialState({ backendEnabled = false, profile = {} } = {}) {
    const verified = profile.verified === true && Boolean(profile.minecraftUuid)
    const reason = !verified ? 'minecraft_required' : backendEnabled ? 'social_unavailable' : 'backend_disabled'
    return Object.freeze({
        available: false,
        reason,
        profile: Object.freeze({
            minecraftName: cleanText(profile.minecraftName, 32) || 'Jugador',
            minecraftUuid: verified ? cleanText(profile.minecraftUuid, 36) : '',
            skinUrl: cleanText(profile.skinUrl, 2048),
            verified
        }),
        presence: 'offline', friends: [], incomingRequests: [], outgoingRequests: [], blockedUsers: [],
        notifications: [], conversations: [],
        capabilities: Object.freeze({ search: false, requests: false, presence: false, blocks: false, chat: false })
    })
}

function socialCapabilityForAction(type = '') {
    const action = cleanText(type, 48)
    if (action === 'users.search') return 'search'
    if (action.startsWith('request.') || action === 'friend.remove') return 'requests'
    if (action.startsWith('user.')) return 'blocks'
    if (action === 'presence.update') return 'presence'
    if (action.startsWith('conversation.') || action === 'message.send') return 'chat'
    return ''
}

module.exports = { SOCIAL_ACTIONS, createUnavailableSocialState, normalizeSocialAction, socialCapabilityForAction }
