# ARCHIVADO — Migración descartada del Launcher a Convex

> Documento histórico. Convex fue retirado del runtime. Consulta `GITHUB-FADEHOST.md` para la arquitectura vigente.

## Estado local

- Configuración pública con esquema Convex v2 y validación estricta.
- Desarrollo usa `frugal-dogfish-259`; producción queda desactivada hasta recibir URLs reales.
- Catálogo y noticias se consultan exclusivamente mediante HTTP Actions de Convex.
- Caché separada por proveedor, entorno y deployment; no se reutiliza entre entornos.
- Sesión Obsidian con intercambio de identidad Minecraft, renovación, cierre y Bearer token en memoria.
- Discord se vincula mediante el backend. El token se mantiene cifrado con `safeStorage` y nunca se envía al renderer.
- Acceso por rol/código/híbrido se decide únicamente en Convex.
- Social usa rutas configuradas de Convex y muestra estado no disponible cuando el backend falta; no inventa usuarios ni datos.
- Instalaciones locales y retiradas del catálogo se preservan.
- El panel administrativo y la publicación pertenecen al proyecto externo Obsidian Control.
- La configuración de desarrollo, Appwrite y Functions heredadas están fuera del paquete de producción.

## Verificación remota realizada

La inspección de solo lectura a `https://frugal-dogfish-259.convex.site` devolvió HTTP 404 para `/`, `/health`, `/v1/catalog` y `/v1/news`, con el mensaje de Convex indicando que el deployment no tiene HTTP Actions habilitadas. Por ello no se migraron datos, no se escribieron recursos remotos y no se declara integración online completada.

## Pendiente externo

Obsidian Control debe implementar y desplegar en desarrollo las HTTP Actions descritas en `CONVEX_API_CONTRACT.md`. Después se podrán ejecutar pruebas reales de identidad, catálogo, acceso, Discord y Social. La publicación requiere además un deployment de producción distinto y sus dos URLs públicas.

## Pruebas realizadas

- `npm run check`: sintaxis del proceso principal, preload, renderer, módulos y pruebas validada.
- `npm run test:convex`: configuración, bloqueo dev/producción, rutas, Bearer token, errores 401 y reintento idempotente validados.
- `npm run test:smoke`: 57 envíos IPC y 53 eventos verificados, incluida la ausencia del panel administrativo.
- Manifiestos v2, ajustes de Minecraft, preferencias, actualización, Social y hardware: todas sus pruebas existentes pasan.
- `npm run test:visual`: arranque Electron offscreen, navegación, acceso privado, instalaciones retiradas, Social, idiomas, soporte, portapapeles y ausencia de desbordamiento verificados.
- `npm run dist:dir`: compilación Windows desempaquetada completada sin publicar ni firmar.
- Inspección de `app.asar`: incluye la configuración de producción y el cliente Convex; no incluye `backend.development.json`, `appwrite/` ni `functions/`.

Las pruebas del cliente usan respuestas controladas únicamente para comprobar el contrato y los errores; no crean usuarios, proyectos ni datos remotos. Las pruebas reales de autenticación, renovación, Discord, permisos y catálogo quedan bloqueadas hasta que las HTTP Actions existan.

## Configuración manual pendiente

No hay secretos ni variables que deban añadirse al Launcher. Obsidian Control deberá configurar del lado servidor sus proveedores, secretos, validadores, índices, autorización, rate limiting y auditoría. Para una futura build pública solo se deben colocar en `data/backend.json` las URLs públicas del deployment Convex de producción y activar `enabled` después de validar `/health`.

## Appwrite heredado

No se eliminó ni modificó Appwrite remoto. Los archivos locales históricos pueden conservarse como referencia, pero no forman parte del runtime ni del instalador nuevo y no existe fallback hacia ellos.
