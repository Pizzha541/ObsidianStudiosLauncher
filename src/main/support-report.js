const crypto = require('crypto')
const os = require('os')

const FIELD_LIMITS = Object.freeze({ description: 1200, technicalDetails: 1800, short: 240 })

function redactSupportValue(value, homeDirectory = os.homedir()) {
    let safe = String(value || '')
    if (homeDirectory) safe = safe.replaceAll(homeDirectory, '[carpeta de usuario]')
    return safe
        .replace(/C:\\Users\\[^\\\s]+/gi, '[carpeta de usuario]')
        .replace(/https?:\/\/[^\s]+/gi, (url) => {
            try {
                const parsed = new URL(url)
                return `${parsed.origin}${parsed.pathname}`
            } catch (_) {
                return '[URL censurada]'
            }
        })
        .replace(/(--accessToken\s+)(\S+)/gi, '$1[secreto censurado]')
        .replace(/((?:access|refresh)[_-]?token|token|authorization|client[_-]?secret|api[_-]?key|password|cookie|session|webhook|secret|oauth[_-]?code)["']?\s*[:=]\s*["']?([^"',\s]+)/gi, '$1=[secreto censurado]')
        .replace(/([?&](?:code|token|key|secret|session|password)=)([^&\s]+)/gi, '$1[secreto censurado]')
        .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[IP censurada]')
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[correo censurado]')
        .replace(/```/g, '`\u200b``')
}

function cleanField(value, maxLength = FIELD_LIMITS.short) {
    return redactSupportValue(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, maxLength)
}

function buildSupportReport(input = {}) {
    const reportId = cleanField(input.reportId || crypto.randomUUID(), 64)
    const createdAt = input.createdAt || new Date().toISOString()
    const description = cleanField(input.description, FIELD_LIMITS.description)
    if (description.length < 8) throw new Error('Describe el problema con al menos 8 caracteres.')
    const includeTechnical = input.includeTechnical === true
    const data = input.diagnostic || {}
    const hardware = data.hardware || {}
    const technicalDetails = includeTechnical ? cleanField(input.technicalDetails || data.technicalDetails, FIELD_LIMITS.technicalDetails) : ''
    const payload = {
        _subject: 'Nuevo reporte de Obsidian Launcher',
        reportId,
        launcherVersion: cleanField(input.launcherVersion || 'No disponible'),
        instance: cleanField(data.instance || 'No seleccionada'),
        minecraftVersion: cleanField(data.minecraftVersion || 'No disponible'),
        operatingSystem: cleanField(hardware.platform || 'No disponible'),
        cpu: cleanField(hardware.cpu || 'No disponible'),
        gpu: cleanField(hardware.gpu || 'No disponible'),
        ram: cleanField(hardware.totalMemory || 'No disponible'),
        java: cleanField(data.java || 'No disponible'),
        status: cleanField(data.status || 'Reporte del usuario'),
        problem: description,
        technicalDetails
    }
    const preview = [
        'Nuevo reporte del Launcher', '',
        'Resumen',
        `Instancia: ${payload.instance}`,
        `Minecraft: ${payload.minecraftVersion}`,
        `Estado: ${payload.status}`, '',
        'Sistema',
        `Windows: ${payload.operatingSystem}`,
        `CPU: ${payload.cpu}`,
        `GPU: ${payload.gpu}`,
        `RAM: ${payload.ram}`,
        `Java: ${payload.java}`, '',
        'Problema', payload.problem
    ]
    if (technicalDetails) preview.push('', 'Detalles técnicos', technicalDetails)
    preview.push('', 'Identificación', `Launcher: ${payload.launcherVersion}`, `Reporte: ${reportId}`, `Fecha: ${createdAt}`)
    return Object.freeze({ reportId, createdAt, includeTechnical, payload: Object.freeze(payload), preview: preview.join('\n') })
}

function buildDiscordWebhookPayload(report) {
    const value = report?.payload || {}
    const technical = cleanField(value.technicalDetails, 900)
    const fields = [
        { name: 'Instancia', value: cleanField(value.instance) || 'No seleccionada', inline: true },
        { name: 'Minecraft', value: cleanField(value.minecraftVersion) || 'No disponible', inline: true },
        { name: 'Launcher', value: cleanField(value.launcherVersion) || 'No disponible', inline: true },
        { name: 'Sistema', value: [value.operatingSystem, value.cpu, value.gpu, `${value.ram} RAM`, `Java ${value.java}`].map((item) => cleanField(item)).join('\n').slice(0, 1000), inline: false },
        { name: 'Problema', value: cleanField(value.problem, 1000), inline: false }
    ]
    if (technical) fields.push({ name: 'Detalles técnicos', value: technical, inline: false })
    return {
        username: 'Obsidian Launcher Support',
        allowed_mentions: { parse: [] },
        embeds: [{
            title: 'Nuevo reporte del Launcher',
            description: cleanField(value.problem, 300),
            color: 11141375,
            fields,
            footer: { text: `Reporte ID: ${cleanField(report?.reportId, 64)}` },
            timestamp: report?.createdAt || new Date().toISOString()
        }]
    }
}

module.exports = { FIELD_LIMITS, buildDiscordWebhookPayload, buildSupportReport, redactSupportValue }
