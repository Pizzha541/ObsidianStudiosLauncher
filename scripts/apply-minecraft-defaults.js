const fs = require('fs')
const path = require('path')
const { applyKnownModSoundSettings, applyMinecraftOptionsFile, normalizeMinecraftSettings } = require('../src/main/minecraft-options')

const appData = process.env.APPDATA
if (!appData) throw new Error('APPDATA no está disponible.')
const dataDir = path.join(appData, 'Obsidian Studios Launcher', 'data')
const settingsPath = path.join(dataDir, 'minecraft-defaults.json')
const instancesDir = path.join(dataDir, 'instancias')
if (!fs.existsSync(settingsPath)) throw new Error('No existe una configuración guardada de Minecraft.')
const settings = normalizeMinecraftSettings(JSON.parse(fs.readFileSync(settingsPath, 'utf8')))
if (!settings.enabled) throw new Error('Los ajustes predeterminados están desactivados.')
const entries = fs.existsSync(instancesDir) ? fs.readdirSync(instancesDir, { withFileTypes: true }) : []
let applied = 0
for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const gamePath = path.join(instancesDir, entry.name, 'game')
    if (!fs.existsSync(gamePath)) continue
    const result = applyMinecraftOptionsFile(path.join(gamePath, 'options.txt'), settings)
    const mods = applyKnownModSoundSettings(gamePath, settings)
    if (result.applied && result.verified) {
        applied += 1
        console.log(`${entry.name}: música ${settings.soundMusic}%, volumen ${settings.soundMaster}%, render ${settings.renderDistance}${mods.changed.length ? `, mods: ${mods.changed.join(', ')}` : ''}`)
    }
}
console.log(`Ajustes verificados en ${applied} instancia(s).`)
