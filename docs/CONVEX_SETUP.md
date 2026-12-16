# ARCHIVADO — Preparación Convex descartada

> Documento histórico. No debe utilizarse para configurar el Launcher actual. Consulta `GITHUB-FADEHOST.md`.

## Desarrollo

1. En el repositorio externo **Obsidian Control**, selecciona el proyecto Convex existente `ObsidianControl` y el deployment de desarrollo `frugal-dogfish-259`.
2. Implementa las HTTP Actions de `CONVEX_API_CONTRACT.md` dentro de ese proyecto.
3. Ejecuta el flujo oficial de Convex del proyecto Admin para desplegar únicamente en desarrollo.
4. Comprueba que `GET https://frugal-dogfish-259.convex.site/health` devuelve exactamente un objeto con `ok: true` y `service: "obsidian-control"`.
5. En este repositorio ejecuta `npm run check`, `npm run test:convex` y después las pruebas visuales/funcionales del Launcher.

No añadas claves de Convex, GitHub, Discord ni Microsoft a `data/backend.development.json`. El Launcher solo necesita las URLs públicas y rutas.

## Discord

La aplicación Discord utilizada por el Launcher tiene el Application/Client ID público `1381170351630848070`. En Discord Developer Portal registra exactamente esta redirección OAuth2:

`http://127.0.0.1:53124/callback`

El Launcher solicita únicamente `identify`; usa el token del jugador una sola vez para vincular su Discord y no lo conserva en su archivo de sesión. La comprobación de servidor, membresía y roles corresponde a Obsidian Control mediante el bot.

Configura en cada deployment de Convex, desde el proyecto externo Obsidian Control:

- `DISCORD_APPLICATION_ID=1381170351630848070` — identificador público.
- `DISCORD_BOT_TOKEN` — secreto del bot; nunca debe copiarse al Launcher, GitHub, logs o documentación.
- `DISCORD_ADMIN_GUILD_ID=1308300647497601104` — servidor administrativo ya definido.
- `DISCORD_ADMIN_ROLE_ID=1408681068248174622` — rol administrativo ya definido.

Los IDs de los servidores y roles de acceso de cada modpack deben almacenarse en los registros privados correspondientes de Convex, porque pueden ser distintos del servidor administrativo. Instala el bot en cada servidor que deba consultar. Para verificar roles no necesita `Administrator` ni `Manage Roles`; habilita únicamente el acceso a miembros que realmente requiera la implementación. Si Obsidian Control consume listas o eventos de miembros mediante Gateway, habilita **Server Members Intent** en la pestaña Bot del Developer Portal.

Si en el futuro Obsidian Control cambia el vínculo a OAuth Authorization Code, el `DISCORD_CLIENT_SECRET` se configurará exclusivamente como secreto de Convex. El flujo actual del Launcher no lo necesita.

## Producción

Antes de generar una release:

1. Crea o identifica desde Obsidian Control un deployment **de producción distinto**.
2. Despliega y valida allí el mismo contrato.
3. Edita `data/backend.json`: establece las URLs `.convex.cloud` y `.convex.site` de producción y cambia `enabled` a `true`.
4. Ejecuta `npm run test:convex` y `npm run dist:dir`.
5. Inspecciona el paquete: no debe contener `backend.development.json`, `appwrite/`, `functions/`, secretos ni el slug `frugal-dogfish-259`.

La validación local rechaza explícitamente una configuración de producción que apunte al deployment dev. No se debe publicar hasta que el contrato remoto real pase las pruebas.
