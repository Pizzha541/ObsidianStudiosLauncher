# Runtime vigente: GitHub Raw + OBSIDIAN BOT

El Launcher no utiliza Appwrite ni Convex en runtime.

## Contenido público

Catálogo, noticias y configuración pública se descargan desde:

`https://raw.githubusercontent.com/Pizzha541/ObsidianStudiosLauncher/main/content/launcher-content.json`

El documento se limita a 5 MB, se valida antes de aceptarlo y se guarda mediante escritura atómica. Las fuentes visibles son `github-raw`, `github-cache` y `local`. GitHub Releases continúa alojando instaladores, modpacks, manifiestos y archivos grandes.

El catálogo público puede declarar tipos de acceso e IDs públicos de servidor/rol, pero nunca concede permisos ni contiene códigos, tokens o secretos.

## API privada

OBSIDIAN BOT está alojado en FadeHost en `https://obsidian-bot.fadehost.app`. El 13 de diciembre de 2026 se desplegó el código actual, se confirmó que escucha en `0.0.0.0:8080` y `/health` respondió con `ok: true`, `service: obsidian-bot` y `mode: discord`:

```json
"enabled": true,
"api_base_url": "https://obsidian-bot.fadehost.app"
```

El contenido público, las instalaciones locales, las sesiones privadas y la comprobación de roles funcionan en este estado. Social informa de forma explícita que espera persistencia del lado servidor; no inventa amigos, presencia ni mensajes.

La API ofrece `/health`, autenticación Minecraft/sesión, vínculo Discord y comprobación de acceso. El Bot Token, Client Secret y credenciales de GitHub permanecen únicamente en FadeHost.

## Contrato Social pendiente en OBSIDIAN BOT

El Launcher ya consume estas rutas y habilita cada control únicamente cuando el servidor anuncia la capacidad correspondiente:

- `GET /v1/social/state`: perfil, presencia, amigos, solicitudes, bloqueados, notificaciones, conversaciones y `capabilities`.
- `GET /v1/social/users?q=nombre`: perfiles Minecraft verificados; mínimo tres caracteres.
- `POST /v1/social/actions`: solicitudes, amistad, bloqueo, presencia, conversaciones y mensajes.

Para completar Social, OBSIDIAN BOT necesita almacenamiento persistente para perfiles, relaciones, solicitudes, bloqueos, presencia, conversaciones y mensajes. La identidad siempre debe derivarse de la sesión Minecraft verificada; nunca de un ID enviado libremente por el cliente. Bloqueos, amistad, límites de frecuencia y autorización de cada conversación se validan en el servidor. Hasta entonces el Launcher muestra `social_not_implemented`, permite reintentar y mantiene disponibles las demás funciones.

## Discord

- Application/Client ID público: `1381170351630848070`.
- Redirect: `http://127.0.0.1:53124/callback`.
- OAuth del Launcher: `identify`.
- Guild administrativo: `1308300647497601104`.
- Rol administrativo: `1408681068248174622`.

El Launcher consulta únicamente identidad del usuario con un token temporal, no registra ese token y no usa Bot Token. OBSIDIAN BOT será la única autoridad para consultar servidores, roles, códigos y entitlements.

## Documentación histórica

Los documentos `APPWRITE-*` y `CONVEX_*` se conservan únicamente como archivo histórico. No describen el runtime vigente.
