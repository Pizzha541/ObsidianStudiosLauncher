const assert = require('assert')
const { buildDiscordWebhookPayload, buildSupportReport, redactSupportValue } = require('../src/main/support-report')

const diagnostic = {
    instance: 'hardcore leif y sebastian', minecraftVersion: '26.3', java: '25', status: 'Error al eliminar archivos',
    hardware: { platform: 'Windows 11 Pro', cpu: 'AMD Ryzen 7 5800XT', gpu: 'NVIDIA RTX 3060 Ti — 8 GB', totalMemory: '47.88 GB' },
    technicalDetails: 'ENOTEMPTY C:\\Users\\Martin\\AppData token=abc 192.168.0.2 https://example.com/path?token=secret'
}
const report = buildSupportReport({ description: 'La carpeta todavía estaba siendo utilizada.', includeTechnical: true, launcherVersion: '1.1.05', diagnostic })
assert(report.preview.includes('Nuevo reporte del Launcher'))
assert(report.preview.includes('[carpeta de usuario]'))
assert(report.preview.includes('[IP censurada]'))
assert(!report.preview.includes('abc'))
assert(!report.preview.includes('token=secret'))
assert.strictEqual(report.payload.problem, 'La carpeta todavía estaba siendo utilizada.')
assert(report.payload.technicalDetails)

const privateReport = buildSupportReport({ description: 'El juego no pudo iniciar correctamente.', includeTechnical: false, launcherVersion: '1.1.05', diagnostic })
assert.strictEqual(privateReport.payload.technicalDetails, '')
assert(!privateReport.preview.includes('ENOTEMPTY'))

const discord = buildDiscordWebhookPayload(report)
assert.deepStrictEqual(discord.allowed_mentions, { parse: [] })
assert(!JSON.stringify(discord).includes('@everyone'))
assert.strictEqual(redactSupportValue('password=hunter2'), 'password=[secreto censurado]')
console.log('Support report: vista previa, consentimiento técnico, censura y Discord seguro verificados.')
