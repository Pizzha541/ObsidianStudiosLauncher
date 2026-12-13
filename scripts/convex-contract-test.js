const assert = require('assert')
const path = require('path')
const { loadBackendConfig, validateBackendConfig } = require('../src/main/backend-config')

const root = path.join(__dirname, '..')
const development = loadBackendConfig(path.join(root, 'data', 'backend.development.json'))
const production = loadBackendConfig(path.join(root, 'data', 'backend.json'))

assert.strictEqual(development.provider, 'convex')
assert.strictEqual(development.environment, 'development')
assert.strictEqual(development.http_actions_url, 'https://frugal-dogfish-259.convex.site')
assert.strictEqual(production.environment, 'production')
assert.strictEqual(production.enabled, false)
assert.strictEqual(production.http_actions_url, '')

const requiredRoutes = ['health', 'catalog', 'news', 'minecraft_exchange', 'session_refresh', 'session_logout', 'discord_link', 'discord_unlink', 'access_check', 'social_state', 'social_users', 'social_actions', 'admin_authorize']
for (const key of requiredRoutes) assert.match(development.routes[key], /^\//, `Falta routes.${key}`)

const unsafeProduction = JSON.parse(JSON.stringify(development))
unsafeProduction.environment = 'production'
assert(validateBackendConfig(unsafeProduction).some((message) => message.includes('frugal-dogfish-259')))

const secretConfig = JSON.parse(JSON.stringify(development))
secretConfig.api_key = 'forbidden'
assert(validateBackendConfig(secretConfig).some((message) => message.includes('campo secreto')))
console.log('Convex configuration contract: OK')
