const fs = require('fs')
const path = require('path')
const { buildCatalogMigrationPlan } = require('../src/main/modpack-admin')

const root = path.join(__dirname, '..')
const sourcePath = path.join(root, 'content', 'launcher-content.json')
const outputPath = path.join(root, 'tmp', 'catalog-migration-plan.json')
const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
const plan = buildCatalogMigrationPlan(source)
plan.blockers = [
    'No retirar el RAW hasta desplegar y verificar /v1/catalog contra las filas migradas.',
    'Las versiones heredadas conservan el ZIP/MRPACK completo; todavía no poseen un manifest v2 incremental publicado.',
    'Este archivo es una vista previa local: no escribe en Appwrite ni GitHub.'
]
fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, `${JSON.stringify(plan, null, 2)}\n`)
console.log(`Plan local generado: ${outputPath}`)
console.log(`${plan.checks.projectCount} proyectos, ${plan.checks.versionCount} versiones, ${plan.checks.archiveCount} archivos de distribución`)
