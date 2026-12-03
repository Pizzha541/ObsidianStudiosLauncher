const fs = require('fs')
const path = require('path')

const DEFAULT_SETTINGS = Object.freeze({
    enabled: true, fullscreen: false, viewBobbing: true, guiScale: 3, gamma: 50,
    renderDistance: 12, fov: 105, autoJump: true, invertMouse: false, mouseSensitivity: 100,
    soundMaster: 100, soundMusic: 0, soundRecord: 100, soundWeather: 100, soundBlock: 100,
    soundHostile: 100, soundFriendly: 100, soundPlayer: 100, soundAmbient: 0, soundVoice: 93
})

function numberInRange(value, fallback, min, max) {
    const number = Number(value)
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback
}

function normalizeMinecraftSettings(value = {}) {
    const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
    return {
        enabled: input.enabled !== false,
        fullscreen: Boolean(input.fullscreen),
        viewBobbing: input.viewBobbing !== false,
        guiScale: Math.round(numberInRange(input.guiScale, DEFAULT_SETTINGS.guiScale, 1, 4)),
        gamma: Math.round(numberInRange(input.gamma, DEFAULT_SETTINGS.gamma, 0, 100)),
        renderDistance: Math.round(numberInRange(input.renderDistance, DEFAULT_SETTINGS.renderDistance, 2, 32)),
        fov: Math.round(numberInRange(input.fov, DEFAULT_SETTINGS.fov, 30, 110)),
        autoJump: input.autoJump !== false,
        invertMouse: Boolean(input.invertMouse),
        mouseSensitivity: Math.round(numberInRange(input.mouseSensitivity, DEFAULT_SETTINGS.mouseSensitivity, 0, 200)),
        soundMaster: Math.round(numberInRange(input.soundMaster, DEFAULT_SETTINGS.soundMaster, 0, 100)),
        soundMusic: Math.round(numberInRange(input.soundMusic, DEFAULT_SETTINGS.soundMusic, 0, 100)),
        soundRecord: Math.round(numberInRange(input.soundRecord, DEFAULT_SETTINGS.soundRecord, 0, 100)),
        soundWeather: Math.round(numberInRange(input.soundWeather, DEFAULT_SETTINGS.soundWeather, 0, 100)),
        soundBlock: Math.round(numberInRange(input.soundBlock, DEFAULT_SETTINGS.soundBlock, 0, 100)),
        soundHostile: Math.round(numberInRange(input.soundHostile, DEFAULT_SETTINGS.soundHostile, 0, 100)),
        soundFriendly: Math.round(numberInRange(input.soundFriendly, DEFAULT_SETTINGS.soundFriendly, 0, 100)),
        soundPlayer: Math.round(numberInRange(input.soundPlayer, DEFAULT_SETTINGS.soundPlayer, 0, 100)),
        soundAmbient: Math.round(numberInRange(input.soundAmbient, DEFAULT_SETTINGS.soundAmbient, 0, 100)),
        soundVoice: Math.round(numberInRange(input.soundVoice, DEFAULT_SETTINGS.soundVoice, 0, 100))
    }
}

function optionPercent(value) {
    return Math.max(0, Math.min(1, Number(value) / 100))
}

function buildMinecraftOptionUpdates(value = {}) {
    const settings = normalizeMinecraftSettings(value)
    return {
        fullscreen: settings.fullscreen,
        bobView: settings.viewBobbing,
        guiScale: settings.guiScale,
        gamma: optionPercent(settings.gamma),
        renderDistance: settings.renderDistance,
        fov: Math.max(-1, Math.min(1, (settings.fov - 70) / 40)),
        autoJump: settings.autoJump,
        invertYMouse: settings.invertMouse,
        mouseSensitivity: Math.max(0, Math.min(1, settings.mouseSensitivity / 200)),
        soundCategory_master: optionPercent(settings.soundMaster),
        soundCategory_music: optionPercent(settings.soundMusic),
        soundCategory_record: optionPercent(settings.soundRecord),
        soundCategory_weather: optionPercent(settings.soundWeather),
        soundCategory_block: optionPercent(settings.soundBlock),
        soundCategory_hostile: optionPercent(settings.soundHostile),
        soundCategory_neutral: optionPercent(settings.soundFriendly),
        soundCategory_player: optionPercent(settings.soundPlayer),
        soundCategory_ambient: optionPercent(settings.soundAmbient),
        soundCategory_voice: optionPercent(settings.soundVoice)
    }
}

function mergeMinecraftOptionLines(existing, updates) {
    const lines = String(existing || '').split(/\r?\n/).filter((line) => line.trim())
    const seen = new Set()
    const merged = lines.map((line) => {
        const index = line.indexOf(':')
        if (index < 0) return line
        const key = line.slice(0, index)
        if (!Object.prototype.hasOwnProperty.call(updates, key)) return line
        seen.add(key)
        return `${key}:${updates[key]}`
    })
    for (const [key, value] of Object.entries(updates)) if (!seen.has(key)) merged.push(`${key}:${value}`)
    return `${merged.join('\n')}\n`
}

function parseMinecraftOptions(content) {
    const result = {}
    for (const line of String(content || '').split(/\r?\n/)) {
        const index = line.indexOf(':')
        if (index > 0) result[line.slice(0, index)] = line.slice(index + 1)
    }
    return result
}

function applyMinecraftOptionsFile(optionsPath, value = {}) {
    const settings = normalizeMinecraftSettings(value)
    if (!settings.enabled) return { applied: false, verified: true, settings, optionsPath }
    const updates = buildMinecraftOptionUpdates(settings)
    fs.mkdirSync(path.dirname(optionsPath), { recursive: true })
    const current = fs.existsSync(optionsPath) ? fs.readFileSync(optionsPath, 'utf8') : ''
    const next = mergeMinecraftOptionLines(current, updates)
    const temporary = `${optionsPath}.obsidian-tmp`
    const backup = `${optionsPath}.obsidian-backup`
    if (fs.existsSync(optionsPath)) fs.copyFileSync(optionsPath, backup)
    try {
        fs.writeFileSync(temporary, next, 'utf8')
        fs.copyFileSync(temporary, optionsPath)
        const parsed = parseMinecraftOptions(fs.readFileSync(optionsPath, 'utf8'))
        const mismatches = Object.entries(updates).filter(([key, expected]) => String(parsed[key]) !== String(expected)).map(([key]) => key)
        if (mismatches.length) throw new Error(`Minecraft no conservó estas opciones: ${mismatches.join(', ')}`)
        if (fs.existsSync(backup)) fs.rmSync(backup, { force: true })
    } catch (error) {
        if (fs.existsSync(backup)) fs.copyFileSync(backup, optionsPath)
        throw error
    } finally {
        if (fs.existsSync(temporary)) fs.rmSync(temporary, { force: true })
        if (fs.existsSync(backup)) fs.rmSync(backup, { force: true })
    }
    return { applied: true, verified: true, settings, updates, optionsPath }
}

function applyKnownModSoundSettings(gamePath, value = {}) {
    const settings = normalizeMinecraftSettings(value)
    if (!settings.enabled) return { changed: [] }
    const changed = []
    const fancyMenuPath = path.join(gamePath, 'config', 'fancymenu', 'options.txt')
    if (fs.existsSync(fancyMenuPath)) {
        const current = fs.readFileSync(fancyMenuPath, 'utf8')
        const enabled = settings.soundMaster > 0 && settings.soundMusic > 0
        const next = current.replace(/B:play_vanilla_menu_music\s*=\s*'(?:true|false)';/i, `B:play_vanilla_menu_music = '${enabled}';`)
        if (next !== current) {
            fs.writeFileSync(fancyMenuPath, next, 'utf8')
            changed.push('FancyMenu')
        }
    }
    const ambientPath = path.join(gamePath, 'config', 'ambientsounds-client.json')
    if (fs.existsSync(ambientPath)) {
        try {
            const data = JSON.parse(fs.readFileSync(ambientPath, 'utf8'))
            const volume = Math.max(0, Math.min(1, (settings.soundMaster / 100) * (settings.soundAmbient / 100)))
            const target = data.general && typeof data.general === 'object' ? data.general : data
            const redundantRoot = target !== data && (Object.prototype.hasOwnProperty.call(data, 'volume') || Object.prototype.hasOwnProperty.call(data, 'useSoundMasterSource'))
            if (Number(target.volume) !== volume || target.useSoundMasterSource !== true || redundantRoot) {
                target.volume = volume
                target.useSoundMasterSource = true
                if (target !== data) {
                    delete data.volume
                    delete data.useSoundMasterSource
                }
                fs.writeFileSync(ambientPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
                changed.push('AmbientSounds')
            }
        } catch (error) {
            throw new Error(`AmbientSounds contiene JSON inválido: ${error.message}`)
        }
    }
    return { changed }
}

module.exports = { DEFAULT_SETTINGS, applyKnownModSoundSettings, applyMinecraftOptionsFile, buildMinecraftOptionUpdates, mergeMinecraftOptionLines, normalizeMinecraftSettings, parseMinecraftOptions }
