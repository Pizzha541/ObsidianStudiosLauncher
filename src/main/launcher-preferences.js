const fs = require('fs')
const path = require('path')

function getSafeRamGB(value, totalMemoryBytes) {
    const requested = Math.round(Number.parseFloat(String(value ?? '').replace(/[^0-9.]/g, '')))
    const totalGB = Math.max(1, Math.floor(Number(totalMemoryBytes) / 1024 ** 3) || 4)
    const systemLimit = Math.max(2, Math.min(16, totalGB - 2))
    return Math.max(2, Math.min(Number.isFinite(requested) ? requested : 4, systemLimit))
}

function readLauncherPreferences(filePath, totalMemoryBytes) {
    try {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
        return { ramGB: getSafeRamGB(parsed?.ramGB, totalMemoryBytes) }
    } catch {
        return { ramGB: getSafeRamGB(4, totalMemoryBytes) }
    }
}

function saveLauncherPreferences(filePath, value, totalMemoryBytes) {
    const preferences = { ramGB: getSafeRamGB(value?.ramGB, totalMemoryBytes) }
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    const temporary = `${filePath}.tmp`
    fs.writeFileSync(temporary, `${JSON.stringify(preferences, null, 2)}\n`, 'utf8')
    fs.copyFileSync(temporary, filePath)
    fs.rmSync(temporary, { force: true })
    return preferences
}

module.exports = { getSafeRamGB, readLauncherPreferences, saveLauncherPreferences }
