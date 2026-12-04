const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { getSafeRamGB, readLauncherPreferences, saveLauncherPreferences } = require('../src/main/launcher-preferences')

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'obsidian-preferences-'))
const file = path.join(temp, 'data', 'launcher-preferences.json')
const total = 48 * 1024 ** 3

assert.strictEqual(getSafeRamGB('9G', total), 9)
assert.strictEqual(getSafeRamGB(99, total), 16)
assert.strictEqual(getSafeRamGB('invalid', total), 4)
assert.deepStrictEqual(readLauncherPreferences(file, total), { ramGB: 4 })
assert.deepStrictEqual(saveLauncherPreferences(file, { ramGB: '9G' }, total), { ramGB: 9 })
assert.deepStrictEqual(readLauncherPreferences(file, total), { ramGB: 9 })
assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).ramGB, 9)

fs.rmSync(temp, { recursive: true, force: true })
console.log('launcher-preferences-test: OK')
