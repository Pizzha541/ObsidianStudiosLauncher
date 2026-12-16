# ARCHIVADO — Contrato Convex descartado

> Documento histórico. Convex fue retirado del runtime. Consulta `GITHUB-FADEHOST.md` para el contrato vigente.

Este documento es el límite entre el Launcher (este repositorio) y **Obsidian Control** (proyecto externo que administra Convex). El Launcher solo consume HTTP Actions. No contiene funciones de administración, credenciales de servidor ni acceso directo a tablas.

## Transporte y errores

- Base de desarrollo: `https://frugal-dogfish-259.convex.site`.
- Producción debe usar otro deployment y nunca puede apuntar al slug de desarrollo.
- Respuestas JSON y `Content-Type: application/json`.
- Rutas protegidas: `Authorization: Bearer <sessionToken>`.
- Error uniforme: `{ "error": "machine_code", "message": "Mensaje seguro" }` con estado HTTP correcto.
- No deben aparecer tokens de Microsoft, Discord, claves, hashes de códigos ni detalles internos en respuestas o logs del Launcher.

## Requisitos internos de Obsidian Control

Las HTTP Actions son una capa de compatibilidad, no el modelo de datos. Deben delegar lecturas a queries, escrituras a mutations y llamadas a Microsoft, Discord o GitHub a actions. Todas las funciones públicas deben declarar validators; las consultas por usuario, proyecto, estado, versión y entitlement deben usar índices, no recorridos completos.

El backend debe aplicar autorización en cada operación protegida, límites por sesión/IP/acción, claves de idempotencia cuando haya escrituras repetibles y auditoría redactada. Los datos públicos, perfiles privados, sesiones, entitlements y administración deben permanecer separados. Ninguna ruta de este contrato concede acceso por recibir del cliente un UUID, rol, estado administrativo o entitlement.

## Rutas públicas

### `GET /health`

Respuesta: `{ "ok": true, "service": "obsidian-control", "environment": "development|production", "version": "..." }`.

### `GET /v1/catalog`

Respuesta: `{ "projects": Project[] }`. `Project` admite los campos que consume o preserva el Launcher: `id`, `slug`, `name`, `description`, `category`, `bg_image`, `trailer_url`, `project_version`, `recommended_version`, `available_versions`, `minecraft_version`, `loader`, `loader_version`, `recommended_ram_gb`, `java_version`, compatibilidad de cliente/servidor, `modpack_url`, `manifest_url`, `sha256`, `changelog`, `featured`, `visibility`, `status`, `access_type`, `requires_code`, `discord_guild_id`, `discord_role_id` y metadatos de descarga. Nunca debe incluir el código de acceso en texto plano.

Solo se devuelven proyectos visibles para catálogo. Los instalados que desaparezcan del catálogo se preservan localmente como retirados y únicamente se pueden eliminar, salvo autorización de propietario.

### `GET /v1/news`

Respuesta: `{ "news": News[] }`, donde cada noticia puede incluir `id`, `slug`, `title`, `excerpt`, `body`, `image`, `category`, `status`, `date`, `project_slug`, `version`, `featured`, `priority`, `tags` y `action`. Las categorías admitidas son `launcher`, `update`, `event` y `community`.

## Identidad

### `POST /v1/auth/minecraft/exchange`

Entrada: `{ "accessToken": "Microsoft/Minecraft access token" }`. Obsidian Control valida el token contra Minecraft y devuelve `{ "sessionToken": "opaque", "expiresIn": 3600, "profile": { "id": "...", "minecraftUuid": "...", "minecraftName": "...", "skinUrl": "...", "verified": true } }`.

### `POST /v1/auth/session/refresh`

Ruta protegida. Devuelve el mismo formato de sesión. El token renovado debe invalidar o rotar el anterior según la política del backend.

### `POST /v1/auth/session/logout`

Ruta protegida. Revoca la sesión actual y responde `{ "ok": true }`.

### `POST /v1/auth/discord/link`

Ruta protegida. Entrada: `{ "accessToken": "Discord OAuth token con scope identify" }`. El backend valida Discord, guarda solo el ID y perfil necesarios, descarta el token del jugador y responde `{ "linked": true, "profile": { ... } }`. La membresía y roles se comprueban desde Obsidian Control usando su Bot Token secreto y los IDs configurados; nunca mediante confianza en datos enviados por el Launcher.

### `POST /v1/auth/discord/unlink`

Ruta protegida. Revoca el vínculo y responde `{ "unlinked": true }` o `{ "ok": true }`.

## Acceso a proyectos

### `POST /v1/access/check`

Ruta protegida. Entrada: `{ "projectId": "...", "code": "opcional" }`. Respuesta: `{ "granted": true|false, "method": "public|role|code|entitlement", "reason": "...", "message": "...", "entitlement": { ... } }`.

El backend es la autoridad única para roles, códigos, modos híbridos, revocación y límites. El Launcher nunca compara códigos ni concede permisos por observar un rol directamente.

### `POST /v1/admin/authorize`

Ruta protegida y de alcance mínimo. Responde únicamente `{ "authorized": true|false }`. Se usa para autorizar el desbloqueo local temporal de una instalación retirada; no expone ni implementa un panel administrativo.

## Social

- `GET /v1/social/state`: perfil, presencia, amigos, solicitudes, bloqueados, notificaciones y conversaciones disponibles.
- `GET /v1/social/users?q=texto`: `{ "users": [...] }`, limitado y paginado por el backend.
- `POST /v1/social/actions`: `{ "action", "targetId", "message", "presence", "activity", "projectId" }`. Acciones permitidas por el contrato local: solicitudes, aceptar/rechazar/cancelar, eliminar amigo, bloquear/desbloquear, presencia y mensajes.

Todas las acciones vuelven a validar sesión, propiedad y bloqueo en el backend. El cliente no se considera confiable.
