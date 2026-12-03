const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const AdmZip = require('adm-zip')
const { analyzeAdminArchive, analyzeAdminFiles, buildAdminManifest, buildCatalogMigrationPlan, diffAdminFiles, isProtectedPath, normalizePackPath, safeDownloadUrl, windowsPathKey } = require('../src/main/modpack-admin')

async function main() {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'obsidian-admin-test-'))
    try {
        assert.throws(() => normalizePackPath('../escape.jar'), /salir/)
        assert.equal(normalizePackPath('mods/'), 'mods')
        assert.equal(windowsPathKey('Mods\\Example.JAR'), 'mods/example.jar')
        assert.equal(isProtectedPath('saves/world/level.dat'), true)
        assert.equal(safeDownloadUrl('http://cdn.modrinth.com/file.jar'), '')
        assert.match(safeDownloadUrl('https://cdn.modrinth.com/data/file.jar'), /^https:/)

        const modPath = path.join(temp, 'example.jar')
        fs.writeFileSync(modPath, Buffer.from('safe test mod'))
        const loose = await analyzeAdminFiles([modPath], 'mod')
        assert.equal(loose.files.length, 1)
        assert.match(loose.files[0].sha256, /^[a-f0-9]{64}$/)

        const zipPath = path.join(temp, 'sample.zip')
        const zip = new AdmZip()
        zip.addFile('mods/example.jar', Buffer.from('mod-v1'))
        zip.addFile('config/example.toml', Buffer.from('enabled=true'))
        zip.addFile('saves/private/level.dat', Buffer.from('do not manage'))
        zip.addFile('manifest.json', Buffer.from(JSON.stringify({ name: 'Pack CurseForge', version: '2.0.0', minecraft: { version: '1.20.1', modLoaders: [{ id: 'forge-47.4.10', primary: true }] } })))
        zip.writeZip(zipPath)
        const analyzed = await analyzeAdminArchive(zipPath)
        assert.equal(analyzed.files.length, 2)
        assert(analyzed.warnings.some((warning) => warning.includes('protegida')))
        assert.equal(analyzed.metadata.minecraftVersion, '1.20.1')
        assert.equal(analyzed.metadata.loader, 'forge')
        assert.equal(analyzed.metadata.loaderVersion, '47.4.10')

        const duplicateContentPath = path.join(temp, 'duplicate-content.zip')
        const duplicateContent = new AdmZip()
        duplicateContent.addFile('config/default-a.json', Buffer.from('{"enabled":true}'))
        duplicateContent.addFile('defaultconfigs/default-b.json', Buffer.from('{"enabled":true}'))
        duplicateContent.writeZip(duplicateContentPath)
        const duplicateAnalysis = await analyzeAdminArchive(duplicateContentPath)
        assert.equal(duplicateAnalysis.conflicts.length, 0, 'contenido igual en rutas distintas no debe bloquear el manifiesto')
        assert(duplicateAnalysis.warnings.some((warning) => warning.includes('Contenido idéntico en rutas distintas')))

        const mrpackPath = path.join(temp, 'sample.mrpack')
        const mrpack = new AdmZip()
        mrpack.addFile('modrinth.index.json', Buffer.from(JSON.stringify({ formatVersion: 1, game: 'minecraft', name: 'Pack Modrinth', versionId: '3.0.0', dependencies: { minecraft: '1.21.1', 'fabric-loader': '0.16.9' }, files: [] })))
        mrpack.addFile('overrides/config/test.json', Buffer.from('{}'))
        mrpack.writeZip(mrpackPath)
        const mrpackAnalysis = await analyzeAdminArchive(mrpackPath)
        assert.equal(mrpackAnalysis.metadata.loader, 'fabric')
        assert.equal(mrpackAnalysis.metadata.loaderVersion, '0.16.9')

        const manifest = buildAdminManifest({ projectId: 'sample', version: '1.0.0', minecraftVersion: '1.21.1', loader: 'neoforge', loaderVersion: '21.1.1', files: analyzed.files })
        assert.equal(manifest.manifest.schema_version, 2)
        assert.match(manifest.sha256, /^[a-f0-9]{64}$/)
        const changed = { ...analyzed.files[0], sha256: 'a'.repeat(64) }
        const diff = diffAdminFiles(analyzed.files, [changed, analyzed.files[1]])
        assert.equal(diff.modified.length, 1)

        const source = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'launcher-content.json'), 'utf8'))
        const plan = buildCatalogMigrationPlan(source)
        assert.equal(plan.projects.length, source.projects.length)
        assert.equal(plan.checks.destructive, false)
        console.log(`modpack-admin: OK (${analyzed.files.length} archivos seguros, ${plan.projects.length} proyectos migrables)`)
    } finally {
        fs.rmSync(temp, { recursive: true, force: true })
    }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
