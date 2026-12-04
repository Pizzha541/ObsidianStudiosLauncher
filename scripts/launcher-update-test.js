const assert = require('assert')
const { formatDisplayVersion, htmlToPlainText, releaseNotesToChangelog } = require('../src/main/launcher-update')

assert.strictEqual(formatDisplayVersion('v1.1.1'), '1.1.01')
assert.strictEqual(formatDisplayVersion('1.1.12'), '1.1.12')
assert.strictEqual(htmlToPlainText('<p>Actualización estable &amp; segura.</p>'), 'Actualización estable & segura.')
assert.deepStrictEqual(
    releaseNotesToChangelog('<p>Actualización estable 1.1.01.</p><ul><li>RAM persistente</li><li>Sin música</li></ul>'),
    ['Actualización estable 1.1.01.', 'RAM persistente', 'Sin música']
)
assert.deepStrictEqual(releaseNotesToChangelog([{ note: '<p>Uno</p>' }, { note: '<p>Dos</p>' }]), ['Uno', 'Dos'])
console.log('launcher-update-test: OK')
