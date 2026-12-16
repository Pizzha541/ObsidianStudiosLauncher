const assert = require('assert')
const { SOCIAL_ACTIONS, createUnavailableSocialState, normalizeSocialAction, socialCapabilityForAction } = require('../src/main/social-contract')

assert(SOCIAL_ACTIONS.has('request.send'))
assert(SOCIAL_ACTIONS.has('request.accept'))
assert(SOCIAL_ACTIONS.has('request.reject'))
assert(SOCIAL_ACTIONS.has('request.cancel'))
assert(SOCIAL_ACTIONS.has('user.block'))
assert(SOCIAL_ACTIONS.has('message.send'))
assert(SOCIAL_ACTIONS.has('conversation.read'))

const search = normalizeSocialAction({ type: 'users.search', requestId: 'r1', query: '  Martin\u0000  ' })
assert.strictEqual(search.query, 'Martin')
assert.throws(() => normalizeSocialAction({ type: 'users.search', requestId: 'r2', query: 'ab' }), /3 caracteres/)
assert.throws(() => normalizeSocialAction({ type: 'request.send', requestId: 'r3' }), /destino/)
assert.throws(() => normalizeSocialAction({ type: 'unknown', requestId: 'r4' }), /no permitida/)
assert.throws(() => normalizeSocialAction({ type: 'message.send', requestId: 'r5', targetId: 'chat-1' }), /mensaje/)

const offline = createUnavailableSocialState({
    backendEnabled: false,
    profile: { minecraftName: 'PlayerTest', verified: false }
})
assert.strictEqual(offline.available, false)
assert.strictEqual(offline.reason, 'minecraft_required')
assert.deepStrictEqual(offline.friends, [])
assert.strictEqual(offline.capabilities.chat, false)

const prepared = createUnavailableSocialState({
    backendEnabled: false,
    profile: { minecraftName: 'Martin', minecraftUuid: '0123456789abcdef0123456789abcdef', verified: true }
})
assert.strictEqual(prepared.reason, 'backend_disabled')
assert.strictEqual(prepared.profile.verified, true)
assert.strictEqual(prepared.profile.minecraftUuid.length, 32)

const waiting = createUnavailableSocialState({
    backendEnabled: true,
    profile: { minecraftName: 'Martin', minecraftUuid: '0123456789abcdef0123456789abcdef', verified: true }
})
assert.strictEqual(waiting.reason, 'social_unavailable')
assert.strictEqual(socialCapabilityForAction('users.search'), 'search')
assert.strictEqual(socialCapabilityForAction('request.accept'), 'requests')
assert.strictEqual(socialCapabilityForAction('presence.update'), 'presence')
assert.strictEqual(socialCapabilityForAction('message.send'), 'chat')

console.log(`Social contract OK: ${SOCIAL_ACTIONS.size} acciones y estados de indisponibilidad validados.`)
