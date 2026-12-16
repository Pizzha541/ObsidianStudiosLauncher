# ARCHIVADO — Appwrite local: esquema y Functions

> Documento histórico. Appwrite fue retirado del runtime del Launcher. Consulta `GITHUB-FADEHOST.md` para la arquitectura vigente.

Este paquete mantiene el esquema y las Functions como código. Las 20 tablas y ambas Functions existen en Appwrite. El Launcher consume `obsidian-api` mediante ejecuciones autenticadas y no contiene claves privilegiadas; `obsidian-jobs` permanece inerte.

El contrato de mínimo privilegio, variables y protección de ejecución está documentado en `APPWRITE-SECURITY.md`.

## Recursos enlazados

- Endpoint: `https://nyc.cloud.appwrite.io/v1`
- Proyecto existente: `6b074314002ecd2b64ea`
- Base de datos existente: nombre `obsidian-main`, ID `6b074352001f3578e103`
- Bucket existente y sin cambios: nombre `obsidian-assets`, ID `6b07439400357fd50910`
- Functions existentes: `obsidian-api` y `obsidian-jobs`

`appwrite.config.json` usa archivos incluidos en `appwrite/`. Las 20 tablas están declaradas con seguridad por fila y sin permisos públicos. La API centraliza autenticación, catálogo, proyectos privados, noticias, amigos, chat, presencia y administración. La segunda Function agrupa publicación programada, expiraciones y limpieza para respetar el límite gratuito de dos Functions.

Los códigos de proyecto se modelan únicamente como hash scrypt y salt. El flujo actual verifica Discord con el token temporal del propio usuario y no necesita credenciales privilegiadas. Cualquier secreto futuro se agregará únicamente como variable secreta de Appwrite cuando exista una función concreta que lo requiera; nunca al repositorio ni al Launcher.

El bucket permanece privado y conserva su límite remoto de 50 MB por archivo. Se reserva para recursos pequeños del catálogo, imágenes y adjuntos autorizados; los ZIP, MRPACK y demás paquetes grandes seguirán distribuyéndose mediante GitHub Releases.

## Estado remoto actual

- `obsidian-api` está habilitada, con deployment activo y `execute: ["any"]`; las rutas privadas siguen requiriendo un JWT Appwrite válido y las administrativas además verifican el rol del servidor.
- Sus scopes son únicamente `users.read`, `users.write`, `sessions.write`, `rows.read` y `rows.write`.
- Tiene ocho variables públicas de configuración y ningún secreto remoto. No necesita secreto Microsoft ni token de bot para el flujo actual.
- `obsidian-jobs` permanece desactivada, con scopes, ejecución, variables, eventos e intervalo vacíos.
- `data/backend.json` mantiene `enabled: true` y el estado de Ajustes comprueba `/health` realmente.
- Los clientes de servidor esperan la clave efímera `x-appwrite-key` que Appwrite entrega durante una ejecución. No se define una API key propia.
- Los archivos `.env.example` contienen nombres y valores públicos o vacíos, nunca secretos reales.

## Verificación local

Desde la raíz:

```powershell
npm run test:appwrite
npm run test:functions
npm run check
```

Cada Function también puede comprobarse por separado con `npm run check` y `npm test` dentro de su carpeta. Las dependencias se fijan mediante su propio `package-lock.json`, porque Appwrite construye cada Function de forma independiente.

## Validación posterior

La salud remota, los rechazos de autenticación y los contratos se pueden comprobar sin credenciales personales. La prueba completa de Social requiere iniciar Microsoft/Minecraft desde el Launcher; ese intercambio crea el perfil verificado y conserva el JWT únicamente en memoria. Vincular Discord verifica el servidor y rol administrativos con el token del propio usuario. No se deben añadir secretos, eventos, horarios ni habilitar `obsidian-jobs` hasta que exista una ruta concreta que los necesite.
