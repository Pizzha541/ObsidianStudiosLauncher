const assert = require('assert')
const { createConvexHttpClient, normalizeRoute } = require('../src/main/convex-client')

const config = {
    enabled: true,
    http_actions_url: 'https://example.convex.site',
    request_timeout_ms: 250
}

async function run() {
    assert.strictEqual(normalizeRoute('/v1/catalog'), '/v1/catalog')
    assert.throws(() => normalizeRoute('/../secret'), /Ruta Convex no válida/)

    const requests = []
    const axios = {
        async request(options) {
            requests.push(options)
            return { status: 200, data: { ok: true } }
        }
    }
    const client = createConvexHttpClient({ axios, config, getSessionToken: () => 'session-test' })
    assert.deepStrictEqual(await client('/v1/social/state'), { ok: true })
    assert.strictEqual(requests[0].headers.Authorization, 'Bearer session-test')
    assert.strictEqual(requests[0].url, 'https://example.convex.site/v1/social/state')

    await client('/health', 'GET', {}, { authenticated: false })
    assert.strictEqual(requests[1].headers.Authorization, undefined)

    let attempts = 0
    const retryClient = createConvexHttpClient({
        config,
        axios: { async request() { attempts += 1; return attempts === 1 ? { status: 503, data: { message: 'busy' } } : { status: 200, data: { ok: true } } } }
    })
    assert.deepStrictEqual(await retryClient('/health', 'GET', {}, { authenticated: false }), { ok: true })
    assert.strictEqual(attempts, 2)

    let rejected = false
    const rejectedClient = createConvexHttpClient({
        config,
        getSessionToken: () => 'expired',
        onSessionRejected: () => { rejected = true },
        axios: { async request() { return { status: 401, data: { error: 'session_expired', message: 'expired' } } } }
    })
    await assert.rejects(() => rejectedClient('/v1/social/state'), (error) => error.code === 'session_expired' && error.status === 401)
    assert.strictEqual(rejected, true)
    console.log('Convex HTTP client: OK')
}

run().catch((error) => { console.error(error); process.exitCode = 1 })
