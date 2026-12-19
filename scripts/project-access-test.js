const assert = require('assert')
const {
    accessPolicyFingerprint,
    createProjectAccessStore,
    isProtectedProject,
    validateProjectAccessResult
} = require('../src/main/project-access')

const publicProject = { id: 'pack', access_type: 'public', project_version: '1.0.0' }
const roleProject = {
    id: 'pack',
    access_type: 'discord_role',
    discord_guild_id: '1515139525624725616',
    discord_role_id: '1534292064685002782',
    project_version: '1.0.1'
}

assert.equal(isProtectedProject(publicProject), false)
assert.equal(isProtectedProject(roleProject), true)
assert.deepEqual(validateProjectAccessResult(roleProject, { granted: true, method: 'admin_role' }), { valid: false, reason: 'project_role_required' }, 'el rol administrativo no debe desbloquear modpacks')
assert.equal(validateProjectAccessResult(roleProject, { granted: true, method: 'role' }).valid, true, 'el rol específico confirmado por el backend sí debe funcionar')
assert.equal(validateProjectAccessResult(roleProject, { granted: true, method: 'code' }).valid, false, 'una clave no sustituye un proyecto configurado solo por rol')
assert.equal(validateProjectAccessResult(roleProject, { granted: true, method: 'role', roleId: '999999999999999999' }).valid, false, 'si el backend informa el rol, debe coincidir exactamente')
assert.notEqual(accessPolicyFingerprint(publicProject), accessPolicyFingerprint(roleProject), 'cambiar de público a rol debe cambiar la política')

let time = 1000
const store = createProjectAccessStore({ ttlMs: 5000, now: () => time })
store.remember(roleProject, 'discord_role')
assert(store.get(roleProject), 'el permiso de rol recién comprobado debe registrarse')
assert.equal(store.canReuseWithoutBackend(roleProject), false, 'un rol siempre debe volver a comprobarse antes de instalar o jugar')

const changedRole = { ...roleProject, discord_role_id: '1534292064685002783' }
assert.equal(store.get(changedRole), null, 'un permiso anterior no puede sobrevivir a un cambio de rol')

const codeProject = { id: 'code-pack', access_type: 'code', requires_code: true, project_version: '2.0.0' }
store.remember(codeProject, 'code')
assert.equal(store.canReuseWithoutBackend(codeProject), true, 'una clave válida puede reutilizarse brevemente sin guardar la clave')
time += 5001
assert.equal(store.canReuseWithoutBackend(codeProject), false, 'el permiso temporal de clave debe caducar')

store.remember(roleProject, 'discord_role')
store.invalidateChanged([roleProject], [changedRole])
assert.equal(store.get(roleProject), null, 'refrescar un catálogo con otra política debe invalidar la autorización')

console.log('Project access tests passed')
