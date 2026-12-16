const assert = require('assert')
const { createApiClient, normalizeRoute } = require('../src/main/api-client')

const config = { enabled: true, api_base_url: 'https://bot.example.com', request_timeout_ms: 250 }

async function run() {
    assert.strictEqual(normalizeRoute('/v1/access/check'), '/v1/access/check')
    assert.throws(() => normalizeRoute('/../secret'), /Ruta de API no válida/)
    assert.throws(() => createApiClient({ axios: { request() {} }, config: { ...config, enabled: false } }), (error) => error.code === 'backend_disabled')
    const requests = []
    const client = createApiClient({
        config,
        getSessionToken: () => 'temporary-session',
        axios: { async request(options) { requests.push(options); return { status: 200, data: { ok: true } } } }
    })
    assert.deepStrictEqual(await client('/v1/social/state'), { ok: true })
    assert.strictEqual(requests[0].url, 'https://bot.example.com/v1/social/state')
    assert.strictEqual(requests[0].headers.Authorization, 'Bearer temporary-session')
    await client('/health', 'GET', {}, { authenticated: false })
    assert.strictEqual(requests[1].headers.Authorization, undefined)
    let attempts = 0
    const retryClient = createApiClient({
        config,
        axios: { async request() { attempts += 1; return attempts === 1 ? { status: 503, data: { message: 'busy' } } : { status: 200, data: { ok: true } } } }
    })
    assert.deepStrictEqual(await retryClient('/health', 'GET', {}, { authenticated: false }), { ok: true })
    assert.strictEqual(attempts, 2)
    console.log('Generic private API client: OK')
}

run().catch((error) => { console.error(error); process.exitCode = 1 })
