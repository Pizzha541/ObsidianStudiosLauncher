# ARCHIVADO — Contexto de Obsidian Control

> Documento histórico del intento de administración anterior. No describe el runtime vigente; consulta `GITHUB-FADEHOST.md`.

## Decisión actual

El 2 de diciembre de 2026 se retiró del Launcher el apartado **Administración / Obsidian Control**. Ya no existe una pestaña, vista, acceso desde Cuenta, solicitud automática de estado ni canales IPC disponibles para el renderer.

Esta retirada no borra datos. Las tablas, Functions, deployments, borradores locales y la credencial de GitHub cifrada se conservan como respaldo para no perder el trabajo realizado ni provocar una operación destructiva accidental.

## Qué se intentó construir

Obsidian Control se planteó como un panel protegido dentro del Launcher para administrar desde un solo lugar:

- proyectos y modpacks;
- versiones, changelogs, manifiestos SHA-256 y archivos incrementales;
- mods, configuraciones, shaders, resource packs, datapacks y scripts;
- importaciones ZIP y MRPACK;
- catálogo y noticias;
- usuarios, reportes, moderación, códigos de acceso y auditoría;
- publicación de paquetes mediante GitHub Releases;
- borradores locales antes de publicar cambios remotos;
- eliminación remota por etapas, con preparación, confirmación y reversión ante fallos.

El acceso administrativo debía exigir una cuenta Microsoft/Minecraft verificada y el rol de Discord configurado. Los secretos no debían almacenarse en el código ni enviarse al renderer.

## Comportamiento de acceso que se quería

Cada proyecto debía permitir seleccionar uno de estos modos y mostrar solamente los campos correspondientes:

| Modo | Campos requeridos |
| --- | --- |
| Público | Ninguno |
| Rol | Servidor de Discord y rol permitido |
| Clave | Clave de acceso, almacenada mediante hash seguro en el backend |
| Rol y clave | Servidor, rol y clave; ambos requisitos debían cumplirse |

La interfaz anterior no terminó de implementar correctamente este comportamiento condicional. En una reconstrucción, el formulario debe cambiar al seleccionar el modo, validar los campos visibles y no conservar secretos en el estado del renderer.

## Estado que se alcanzó

- Se preparó el esquema de Appwrite con 20 tablas en `obsidian-main` (`6b074352001f3578e103`).
- Se creó el bucket privado `6b07439400357fd50910`, con límite documentado de 50 MB y sin uso para modpacks grandes.
- Se crearon `obsidian-api` y `obsidian-jobs`.
- El deployment activo observado fue `6b0b8636083f6c80dd64`.
- El deployment posterior `6b10af08634745d6d281` compiló correctamente, pero quedó inactivo.
- Se preparó y probó localmente el editor de proyectos, noticias, manifiestos, publicación y eliminación por etapas.
- Un borrador llegó a resolver y verificar 65 archivos externos y a contener 502 archivos administrados.

Nada de lo anterior se ha eliminado de Appwrite ni del almacenamiento local al retirar la pantalla.

## Arquitectura que utilizaba Administración

### Launcher Electron

- `src/index.html` contenía la vista de Obsidian Control.
- `src/renderer.js` mantenía el editor visual, borradores, noticias, códigos y resultados de publicación.
- `preload.js` exponía únicamente una lista permitida de canales IPC.
- `main.js` realizaba importaciones, análisis de archivos, cifrado local, descargas externas y publicación en GitHub.
- `src/main/admin-contract.js` validaba nombres y estructura de acciones.
- `src/main/modpack-admin.js` analizaba ZIP/MRPACK, normalizaba rutas, calculaba hashes y generaba manifiestos.
- `src/main/manifest-v2.js` aplicaba archivos mediante staging, preservación y rollback.

### APIs y servicios

- **Appwrite REST/Functions:** autenticación, catálogo, noticias, perfiles, permisos, códigos y auditoría.
- **Minecraft Services API:** comprobación de la identidad Minecraft auténtica obtenida mediante Microsoft.
- **Discord API:** vínculo de la cuenta y comprobación del servidor/rol administrativo en backend.
- **GitHub Releases API:** creación de releases, carga de ZIP/manifiesto y publicación final.
- **Modrinth API:** resolución de dependencias y archivos externos de MRPACK.
- **Electron `safeStorage`:** cifrado en Windows de la credencial local de GitHub y configuraciones sensibles.

### Endpoints preparados

- `GET /v1/catalog` y `GET /v1/news`: contenido público filtrado.
- `POST /v1/auth/minecraft`: intercambio de identidad Minecraft por una sesión corta.
- `POST /v1/auth/discord/link`: vínculo Discord y validación administrativa.
- `POST /v1/access/unlock`: validación backend de códigos de proyecto.
- `GET /v1/admin`: estado administrativo y capacidades autorizadas.
- `GET /v1/admin/:resource`: listados protegidos.
- `POST /v1/admin/actions`: operaciones de proyectos, versiones, noticias, códigos, usuarios y auditoría.

### Tablas principales utilizadas

El esquema de 20 tablas incluía perfiles e identidades, amistades, solicitudes, bloqueos, presencia, conversaciones, miembros, mensajes, notificaciones, proyectos, versiones, archivos, códigos de acceso, permisos concedidos, noticias, roles administrativos, reportes, auditoría, trabajos de eliminación y límites de solicitudes.

### Seguridad prevista

- La identidad principal era Microsoft/Minecraft verificada; el cliente no podía proclamarse administrador.
- Discord aportaba el rol administrativo, pero la autorización se comprobaba en la Function.
- Los códigos se almacenaban con `scrypt` y salt; nunca en el catálogo público.
- Los JWT eran de corta duración y los secretos permanecían en variables de Function o cifrados localmente.
- La publicación se preparaba como draft antes de activar una versión.
- La eliminación remota usaba `plan`, `prepare`, `commit` y `abort` para reducir borrados accidentales.

## Instancias retiradas del catálogo

Desde la versión 1.1.01, el Launcher vuelve a descubrir una instalación mediante su archivo local `obsidian-instance.json` aunque el proyecto desaparezca del catálogo. Se muestra como **Retirada** y, por defecto, únicamente permite eliminar sus archivos.

El desbloqueo excepcional de propietario no contiene una contraseña en GitHub:

- exige que Appwrite confirme la autorización administrativa real;
- permite crear una clave local de al menos 12 caracteres;
- guarda solamente un derivado `scrypt`, dentro de un archivo cifrado con `safeStorage`;
- nunca registra ni envía esa clave a Appwrite;
- concede acceso temporal durante 15 minutos;
- permite cambiar la clave comprobando primero la anterior.

Por esta razón `ObsidianPIzzha25` puede elegirse manualmente si se desea, pero no se incluye como valor predeterminado ni aparece en el código público.

## Problemas encontrados

- Los borradores locales y los proyectos remotos se mostraban juntos sin distinguir suficientemente su origen.
- Era posible conservar un borrador local después de eliminar o dejar de ver su proyecto remoto, produciendo la sensación de una “instancia fantasma”.
- No existía una acción clara y recuperable para borrar únicamente un borrador local.
- El selector de acceso no revelaba de forma fiable los campos de rol, clave o ambos.
- La publicación dependía de una credencial de GitHub válida; una credencial probada respondió `401` y no debía considerarse conectada.
- La interfaz acumuló demasiadas responsabilidades y estados dentro del Launcher.
- Había deployments con capacidades diferentes, por lo que era fácil que la interfaz y el backend activo no coincidieran.

## Cómo debería retomarse

Si se reconstruye, conviene hacerlo como módulo separado y con estas reglas:

1. Separar visualmente **Borradores locales** y **Proyectos de Appwrite**.
2. Mostrar en cada elemento su origen, ID, estado y última sincronización.
3. Permitir borrar un borrador local con confirmación y opción de recuperación, sin tocar Appwrite.
4. Permitir eliminar un proyecto remoto únicamente con un flujo autenticado, previsualización exacta y confirmación final.
5. Implementar primero el formulario condicional de acceso (público, rol, clave, ambos) y probarlo de extremo a extremo.
6. Versionar la API y verificar que el deployment activo ofrece exactamente las capacidades que anuncia la interfaz.
7. Mantener publicación, secretos y descargas privilegiadas exclusivamente en backend.
8. Probar con recursos de QA aislados antes de operar sobre proyectos reales.

## Datos preservados

Según la instalación habitual, los borradores y la credencial cifrada se encuentran bajo la carpeta de datos de usuario de Obsidian Studios Launcher, en:

- `data/admin-modpack-drafts`
- `data/admin-github.secure.json`
- `data/admin-publish`
- `data/owner-override.secure.json` (solo después de configurar el desbloqueo de propietario)

La credencial permanece cifrada mediante Electron y no se incluye en este documento. No se deben copiar esos archivos a GitHub ni a registros de soporte.

## Alcance de la retirada

Se retiraron la navegación, la vista, los disparadores del renderer y la exposición IPC de Administración. El código histórico de backend y migración se conserva desactivado como referencia técnica; no puede invocarse desde la interfaz del Launcher. La infraestructura remota queda sin cambios.
