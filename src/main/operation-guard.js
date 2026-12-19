const fs = require('fs')

function createExclusiveOperation() {
    let active = false
    let activePromise = null

    return Object.freeze({
        get active() { return active },
        get promise() { return activePromise },
        run(task) {
            if (active) return { accepted: false, promise: activePromise }
            active = true
            activePromise = Promise.resolve()
                .then(task)
                .finally(() => {
                    active = false
                    activePromise = null
                })
            return { accepted: true, promise: activePromise }
        }
    })
}

function getInstanceBusyResult({ installInProgress = false, launchInProgress = false, minecraftProcess = null } = {}) {
    if (installInProgress) return { ok: false, code: 'INSTALL_IN_PROGRESS', message: 'Espera a que termine la instalación.' }
    if (launchInProgress) return { ok: false, code: 'LAUNCH_IN_PROGRESS', message: 'Espera a que termine la preparación de Minecraft.' }
    if (minecraftProcess) return { ok: false, code: 'MINECRAFT_RUNNING', message: 'Cierra Minecraft antes de eliminar la instancia.' }
    return null
}

async function deleteDirectorySafely(targetPath, dependencies = {}) {
    const rm = dependencies.rm || fs.promises.rm.bind(fs.promises)
    const exists = dependencies.exists || fs.existsSync
    try {
        if (!exists(targetPath)) return { ok: true, missing: true }
        await rm(targetPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 })
        if (exists(targetPath)) {
            return { ok: false, code: 'INSTANCE_IN_USE', message: 'La carpeta todavía está siendo utilizada. Cierra los programas que la estén usando e inténtalo otra vez.' }
        }
        return { ok: true, missing: false }
    } catch (error) {
        const busy = ['ENOTEMPTY', 'EBUSY', 'EPERM'].includes(error?.code)
        return {
            ok: false,
            code: busy ? 'INSTANCE_IN_USE' : 'DELETE_FAILED',
            message: busy
                ? 'La carpeta todavía está siendo utilizada. Espera a que terminen las descargas e inténtalo otra vez.'
                : 'No se pudo eliminar la instancia. Inténtalo de nuevo.',
            errorCode: String(error?.code || '')
        }
    }
}

module.exports = { createExclusiveOperation, deleteDirectorySafely, getInstanceBusyResult }
