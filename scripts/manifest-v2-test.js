const assert = require('assert')
const crypto = require('crypto')
const fs = require('fs')
const os = require('os')
const path = require('path')

const {
    applyStagedUpdate,
    buildUpdatePlan,
    normalizeManifest,
    normalizeRelativePath,
    snapshotManagedFiles,
    stageUpdateDownloads
} = require('../src/main/manifest-v2')

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

function write(root, relativePath, value) {
    const target = path.join(root, ...relativePath.split('/'))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, value)
    return target
}

function manifestFile(relativePath, value, policy = 'managed', url = 'https://example.invalid/file') {
    return {
        path: relativePath,
        size: Buffer.byteLength(value),
        sha256: sha256(value),
        policy,
        downloads: [url]
    }
}

async function run() {
    assert.strictEqual(normalizeRelativePath('mods\\example.jar'), 'mods/example.jar')
    for (const invalid of ['../secret', '/absolute', 'C:\\secret', 'saves/world/level.dat', 'screenshots/test.png']) {
        assert.throws(() => normalizeRelativePath(invalid), /ruta|reservada/i)
    }

    assert.throws(() => normalizeManifest({
        schema_version: 2,
        project_id: 'test',
        project_version: '1.0.0',
        files: [manifestFile('mods/A.jar', 'a'), manifestFile('mods/a.jar', 'b')]
    }), /duplicada/i)

    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'obsidian-manifest-v2-'))
    const gamePath = path.join(tempRoot, 'game')
    const sources = path.join(tempRoot, 'sources')
    const stagingRoot = path.join(tempRoot, 'staging')
    const backupRoot = path.join(tempRoot, 'backup')

    try {
        write(gamePath, 'mods/replace.jar', 'old')
        write(gamePath, 'mods/remove.jar', 'remove-me')
        write(gamePath, 'mods/custom.jar', 'custom-local')
        write(gamePath, 'config/modified.txt', 'user-change')
        write(gamePath, 'config/default.txt', 'user-default')
        write(gamePath, 'saves/world/level.dat', 'personal-world')

        const targetFiles = [
            manifestFile('mods/replace.jar', 'new', 'managed', 'https://example.invalid/replace'),
            manifestFile('mods/add.jar', 'added', 'managed', 'https://example.invalid/add'),
            manifestFile('mods/custom.jar', 'catalog-value', 'managed', 'https://example.invalid/custom'),
            manifestFile('config/modified.txt', 'catalog-config', 'managed', 'https://example.invalid/config'),
            manifestFile('config/default.txt', 'recommended', 'default_once', 'https://example.invalid/default')
        ]
        const targetManifest = {
            schema_version: 2,
            project_id: 'test-pack',
            project_version: '2.0.0',
            generated_at: '2026-11-25T00:00:00.000Z',
            files: targetFiles
        }
        const installedManifest = {
            files: [
                manifestFile('mods/replace.jar', 'old'),
                manifestFile('mods/remove.jar', 'remove-me'),
                manifestFile('config/modified.txt', 'original-config')
            ]
        }

        const plan = await buildUpdatePlan({ gamePath, targetManifest, installedManifest })
        assert.deepStrictEqual(plan.downloads.map((item) => item.file.path).sort(), ['mods/add.jar', 'mods/replace.jar'])
        assert.deepStrictEqual(plan.deletions.map((item) => item.path), ['mods/remove.jar'])
        assert(plan.conflicts.some((item) => item.path === 'mods/custom.jar'))
        assert(plan.conflicts.some((item) => item.path === 'config/modified.txt'))
        assert(plan.preserved.some((item) => item.path === 'config/default.txt'))

        write(sources, 'replace.bin', 'new')
        write(sources, 'add.bin', 'added')
        const sourceByUrl = new Map([
            ['https://example.invalid/replace', path.join(sources, 'replace.bin')],
            ['https://example.invalid/add', path.join(sources, 'add.bin')]
        ])
        await stageUpdateDownloads({
            plan,
            stagingRoot,
            downloadFile: async (url, target) => fs.promises.copyFile(sourceByUrl.get(url), target)
        })
        await applyStagedUpdate({ gamePath, plan, stagingRoot, backupRoot })

        assert.strictEqual(fs.readFileSync(path.join(gamePath, 'mods', 'replace.jar'), 'utf8'), 'new')
        assert.strictEqual(fs.readFileSync(path.join(gamePath, 'mods', 'add.jar'), 'utf8'), 'added')
        assert(!fs.existsSync(path.join(gamePath, 'mods', 'remove.jar')))
        assert.strictEqual(fs.readFileSync(path.join(gamePath, 'mods', 'custom.jar'), 'utf8'), 'custom-local')
        assert.strictEqual(fs.readFileSync(path.join(gamePath, 'config', 'modified.txt'), 'utf8'), 'user-change')
        assert.strictEqual(fs.readFileSync(path.join(gamePath, 'saves', 'world', 'level.dat'), 'utf8'), 'personal-world')

        const snapshot = await snapshotManagedFiles(gamePath)
        assert(snapshot.some((item) => item.path === 'mods/replace.jar' && item.sha256 === sha256('new')))
        assert(!snapshot.some((item) => item.path.startsWith('saves/')))

        const rollbackGame = path.join(tempRoot, 'rollback-game')
        const rollbackStage = path.join(tempRoot, 'rollback-stage')
        const rollbackBackup = path.join(tempRoot, 'rollback-backup')
        write(rollbackGame, 'mods/first.jar', 'before')
        write(rollbackStage, 'mods/first.jar', 'after')
        const rollbackPlan = {
            downloads: [
                { file: manifestFile('mods/first.jar', 'after') },
                { file: manifestFile('mods/missing.jar', 'missing') }
            ],
            deletions: []
        }
        await assert.rejects(
            applyStagedUpdate({ gamePath: rollbackGame, plan: rollbackPlan, stagingRoot: rollbackStage, backupRoot: rollbackBackup }),
            /revertida/i
        )
        assert.strictEqual(fs.readFileSync(path.join(rollbackGame, 'mods', 'first.jar'), 'utf8'), 'before')
    } finally {
        fs.rmSync(tempRoot, { recursive: true, force: true })
    }

    console.log('Manifest v2: rutas, hashes, preservacion, staging y rollback verificados.')
}

run().catch((error) => {
    console.error(error)
    process.exitCode = 1
})
