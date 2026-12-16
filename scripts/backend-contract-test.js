const assert = require('assert')
const path = require('path')
const { loadBackendConfig, validateBackendConfig } = require('../src/main/backend-config')

const root = path.join(__dirname, '..')
for (const filename of ['backend.json', 'backend.development.json']) {
    const config = loadBackendConfig(path.join(root, 'data', filename))
    assert.strictEqual(config.provider, 'github')
    assert.strictEqual(config.content_enabled, true)
    assert.strictEqual(config.enabled, true)
    assert.strictEqual(config.api_base_url, 'https://obsidian-bot.fadehost.app')
    assert.strictEqual(config.raw_content_url, 'https://raw.githubusercontent.com/Pizzha541/ObsidianStudiosLauncher/main/content/launcher-content.json')
}
const enabledWithoutUrl = loadBackendConfig(path.join(root, 'data', 'backend.json'))
assert(validateBackendConfig({ ...enabledWithoutUrl, enabled: true, api_base_url: '' }).some((message) => message.includes('api_base_url')))
assert(validateBackendConfig({ ...enabledWithoutUrl, provider: 'convex' }).some((message) => message.includes('provider debe ser github')))
assert(validateBackendConfig({ ...enabledWithoutUrl, bot_token: 'forbidden' }).some((message) => message.includes('campo secreto')))
console.log('GitHub Raw + FadeHost configuration contract: OK')
