const assert = require('assert')
const { createExclusiveOperation, deleteDirectorySafely, getInstanceBusyResult } = require('../src/main/operation-guard')

async function run() {
    const guard = createExclusiveOperation()
    let launches = 0
    let release
    const gate = new Promise((resolve) => { release = resolve })
    const first = guard.run(async () => { launches += 1; await gate; return 'started' })
    const second = guard.run(async () => { launches += 1 })
    assert.strictEqual(first.accepted, true)
    assert.strictEqual(second.accepted, false)
    assert.strictEqual(guard.active, true)
    release()
    assert.strictEqual(await first.promise, 'started')
    assert.strictEqual(guard.active, false)
    assert.strictEqual(launches, 1)

    const failure = guard.run(async () => { throw new Error('fallo esperado') })
    await assert.rejects(failure.promise, /fallo esperado/)
    assert.strictEqual(guard.active, false)

    assert.strictEqual(getInstanceBusyResult({ launchInProgress: true }).code, 'LAUNCH_IN_PROGRESS')
    assert.strictEqual(getInstanceBusyResult({ minecraftProcess: {} }).code, 'MINECRAFT_RUNNING')
    assert.strictEqual(getInstanceBusyResult({ installInProgress: true }).code, 'INSTALL_IN_PROGRESS')

    let receivedOptions
    const removed = await deleteDirectorySafely('C:\\fake-instance', {
        exists: (() => { let calls = 0; return () => calls++ === 0 })(),
        rm: async (_target, options) => { receivedOptions = options }
    })
    assert.strictEqual(removed.ok, true)
    assert.deepStrictEqual(receivedOptions, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 })
    const busy = await deleteDirectorySafely('C:\\busy-instance', {
        exists: () => true,
        rm: async () => { const error = new Error('busy'); error.code = 'ENOTEMPTY'; throw error }
    })
    assert.strictEqual(busy.ok, false)
    assert.strictEqual(busy.code, 'INSTANCE_IN_USE')
    console.log('Operation guard: concurrencia, recuperación y borrado seguro verificados.')
}

run().catch((error) => { console.error(error); process.exitCode = 1 })
