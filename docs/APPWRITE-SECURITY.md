# ARCHIVADO — Seguridad de las Functions de Appwrite

> Documento histórico. Appwrite fue retirado del runtime del Launcher. Consulta `GITHUB-FADEHOST.md` para la arquitectura vigente.

Esta guía define el contrato de mínimo privilegio para `obsidian-api` y `obsidian-jobs`. El contrato ejecutable está en `appwrite/security-policy.json`. No contiene valores secretos y no modifica recursos remotos.

## Perfiles de scopes

| Function | Al crearla | Al activarla | Aplazados |
| --- | --- | --- | --- |
| `obsidian-api` | `users.read`, `users.write`, `sessions.write`, `rows.read`, `rows.write` | Los mismos cinco scopes | `files.read`, `files.write`, únicamente cuando existan rutas verificadas para recursos pequeños |
| `obsidian-jobs` | Ninguno | `rows.read`, `rows.write` | Ninguno |

No se conceden scopes de bases, tablas, columnas, índices, buckets, API keys, Functions, equipos ni `sessions.read`. `sessions.write` se limita a emitir la sesión corta necesaria después de verificar Minecraft. Appwrite inyecta una clave efímera por ejecución mediante `x-appwrite-key`; no se crea ni almacena una API key propia.

`users.write` se reserva para crear la identidad Appwrite después de validar una cuenta Microsoft/Minecraft. La Function crea una sesión de servidor, emite un JWT de una hora y elimina únicamente la sesión más antigua cuando se alcanza el límite interno. No autoriza borrado de usuarios en la política interna. El JWT se mantiene en memoria del proceso principal y no se guarda en el repositorio ni en logs.

Los scopes de Appwrite son globales por servicio, no por tabla. Por eso cada Function usa además una allowlist de tablas y operaciones y debe acceder a TablesDB exclusivamente mediante su `table-gateway.js`.

## Matriz de tablas de `obsidian-api`

| Tabla | Operaciones permitidas | Restricción principal |
| --- | --- | --- |
| `profiles` | leer, crear, actualizar | Sin borrado físico |
| `identity_links` | leer, crear, actualizar, borrar | Solo el propietario o un administrador |
| `admin_roles` | leer, crear, actualizar | Sin borrado; revocación por estado |
| `projects` | leer, crear, actualizar | Archivar en lugar de borrar |
| `project_versions` | leer, crear, actualizar | Una versión publicada es inmutable salvo revocación |
| `project_files` | leer, crear, actualizar, borrar borradores | Nunca borrar archivos de una versión publicada |
| `access_codes` | leer, crear, actualizar | No devolver hash/salt; revocar por estado |
| `entitlements` | leer, crear, actualizar | Revocar por estado |
| `news` | leer, crear, actualizar | Archivar en lugar de borrar |
| `friend_requests` | leer, crear, actualizar | Solo emisor y receptor |
| `friendships` | leer, crear, borrar | Solo participantes |
| `blocks` | leer, crear, borrar | Solo quien bloquea |
| `conversations` | leer, crear, actualizar | Solo miembros |
| `conversation_members` | leer, crear, actualizar, borrar | Validar rol y pertenencia |
| `messages` | leer, crear, actualizar | Borrado lógico, sin borrado físico |
| `presence` | leer, crear, actualizar | Cada usuario solo actualiza su presencia |
| `reports` | leer, crear, actualizar | Lectura y resolución administrativa |
| `rate_limits` | leer, crear, actualizar | Nunca exponer al cliente |
| `audit_events` | leer, crear | Inmutables |
| `publication_jobs` | leer, crear, actualizar | Sin ejecución de publicación en esta fase |

## Matriz de tablas de `obsidian-jobs`

| Tabla | Operaciones permitidas | Uso |
| --- | --- | --- |
| `news` | leer, actualizar | Publicar noticias programadas |
| `presence` | leer, actualizar | Marcar presencia expirada como desconectada |
| `access_codes` | leer, actualizar | Marcar códigos vencidos |
| `entitlements` | leer, actualizar | Marcar accesos vencidos |
| `rate_limits` | leer, borrar | Eliminar ventanas expiradas |
| `audit_events` | crear | Registrar resultados de tareas |

Jobs no puede acceder a usuarios, sesiones, Storage, proyectos, versiones, archivos de proyectos, chat, amigos, administración o colas de publicación. Tampoco tiene cliente de Storage en su código.

## Variables de `obsidian-api`

| Variable | Clase | Uso |
| --- | --- | --- |
| `OBSIDIAN_BACKEND_ENABLED` | Pública | Interruptor de rutas; activo en producción |
| `OBSIDIAN_DATABASE_ID` | Pública | ID de `obsidian-main` |
| `OBSIDIAN_ASSET_BUCKET_ID` | Pública | Bucket privado para recursos menores de 50 MB; uso aplazado |
| `OBSIDIAN_ADMIN_GUILD_ID` | Pública | Servidor Discord administrativo |
| `OBSIDIAN_ADMIN_ROLE_ID` | Pública | Rol Discord administrativo |
| `OBSIDIAN_DISCORD_APPLICATION_ID` | Pública | ID de la aplicación Discord |
| `OBSIDIAN_ALLOWED_ORIGINS` | Pública | Orígenes web separados por coma; vacío bloquea todo origen web |
| `OBSIDIAN_MAX_BODY_BYTES` | Pública | Límite de cuerpo; `1048576` por defecto |
| `OBSIDIAN_DISCORD_CLIENT_SECRET` | Secreta opcional | Reservada para un flujo OAuth confidencial futuro; no se usa ni está configurada |
| `OBSIDIAN_DISCORD_BOT_TOKEN` | Secreta opcional | Reservada para automatización futura; no se usa ni está configurada |
| `OBSIDIAN_ACCESS_CODE_PEPPER` | Secreta opcional | Endurecimiento adicional futuro; no se usa ni está configurada |

Los secretos solo se cargan desde Variables de la Function en Appwrite. Deben permanecer vacíos en `.env.example`, no sincronizarse con `--with-variables` y no aparecer en logs.

No se necesita secreto Microsoft dentro del Launcher ni de la Function: el backend verificará el token presentado y la identidad Minecraft. Si más adelante se elige un OAuth confidencial distinto, se revisará como cambio separado.

## Variables de `obsidian-jobs`

| Variable | Clase | Uso |
| --- | --- | --- |
| `OBSIDIAN_JOBS_ENABLED` | Pública | Interruptor; comienza en `false` |
| `OBSIDIAN_DATABASE_ID` | Pública | ID de `obsidian-main` |
| `OBSIDIAN_JOBS_BATCH_SIZE` | Pública | Máximo de filas por ciclo, entre 1 y 500 |
| `OBSIDIAN_PRESENCE_TTL_SECONDS` | Pública | Vencimiento de presencia; mínimo 60 segundos |
| `OBSIDIAN_RATE_LIMIT_RETENTION_HOURS` | Pública | Retención de ventanas de rate limit |

Jobs no requiere secretos propios. Solo acepta `x-appwrite-trigger: schedule` junto con la clave efímera inyectada por Appwrite.

## Contexto administrado por Appwrite

No configurar manualmente:

- `APPWRITE_FUNCTION_API_ENDPOINT`
- `APPWRITE_FUNCTION_PROJECT_ID`
- `x-appwrite-key`
- `x-appwrite-trigger`
- `x-appwrite-user-id`
- `x-appwrite-user-jwt`
- `x-appwrite-client-ip`

La API valida la sesión con `x-appwrite-user-jwt` mediante Account y comprueba que el usuario obtenido coincida con `x-appwrite-user-id`. Una ruta administrativa necesitará además un registro `admin_roles` activo y una comprobación reciente del rol Discord. Ninguna cabecera o ID enviado dentro del JSON del cliente debe considerarse identidad.

## Protección de ejecución

- `obsidian-api` usa `execute: ["any"]` para permitir el intercambio inicial de Minecraft; cada ruta posterior aplica su propio guard de sesión y rol en el servidor.
- `obsidian-api` está habilitada sin eventos ni horario y con un deployment probado. No recibe una API key persistente.
- Solo salud, catálogo, noticias y el intercambio Microsoft pueden ser públicos. Amigos, chat, presencia y cuenta requieren sesión Appwrite verificada.
- Las rutas administrativas requieren sesión, rol local activo y rol Discord vigente.
- Jobs conserva `execute: []`; se activa únicamente con horario y rechaza triggers HTTP o event.
- Los cuerpos se limitan a 1 MiB, los orígenes web usan allowlist y las respuestas incorporan cabeceras de endurecimiento.
- Tokens, cookies, claves efímeras y JWT se redactan y nunca se registran.
- Los códigos de proyecto se almacenan como hash, salt y pepper; nunca en texto claro.

## Operaciones prohibidas

- Crear, listar o borrar API keys desde las Functions.
- Cambiar bases, tablas, columnas, índices, permisos estructurales o configuración del bucket.
- Hacer público el bucket o distribuir modpacks grandes desde él.
- Borrar usuarios, auditorías, versiones publicadas o mensajes físicamente.
- Permitir que Jobs gestione usuarios, archivos, chat, amigos, proyectos o administración.
- Confiar en roles, UUID, IDs de usuario u otros datos enviados en el cuerpo sin verificación del servidor.

## Configuración aplicada y futuras ampliaciones

1. `obsidian-api` está desplegada con ocho variables públicas, cinco scopes mínimos, ejecución HTTP y sin secretos.
2. Salud, build, rechazo de tokens inválidos y guards locales están probados.
3. Los scopes de archivos requieren una autorización posterior separada y una ruta concreta; el bucket sigue privado.
4. `obsidian-jobs` solo se habilitará si se implementa y prueba una tarea programada real; hasta entonces conserva `execute: []`, sin scopes ni horario.
5. Cualquier secreto futuro se cargará manualmente en Appwrite solo después de implementar la ruta que lo necesite.

No usar `--with-variables` ni un push general. Cada cambio debe revisarse por Function y por scope.
