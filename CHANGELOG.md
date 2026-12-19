# Changelog

## 1.1.08 (internamente 1.1.8) - 2026-12-19

- Corregido un bypass por el que el rol administrativo podía conceder acceso universal a modpacks privados.
- Los proyectos configurados por rol ahora aceptan únicamente la confirmación del rol específico del proyecto.
- Si OBSIDIAN BOT devuelve IDs de servidor o rol, el Launcher exige que coincidan exactamente con el catálogo vigente.

## 1.1.07 (internamente 1.1.7) - 2026-12-19

- Los accesos por rol se vuelven a comprobar antes de instalar, actualizar o jugar; cambiar el rol, servidor o versión invalida permisos anteriores.
- Cancelación completa de descargas e instalaciones, con limpieza de archivos parciales y restauración de la instalación anterior durante una actualización.
- Las diferencias entre el tamaño informativo del catálogo y el archivo descargado ya no bloquean la instalación; SHA-256 continúa validando su integridad.
- La selección visible se actualiza y vuelve a comprobar automáticamente cuando cambia la política de acceso del catálogo.

## 1.1.06 (internamente 1.1.6) - 2026-12-19

- Bloqueo real de lanzamientos duplicados mientras Java, loaders y assets se preparan.
- Eliminación asíncrona de instancias con reintentos, errores controlados y protección cuando Minecraft está ocupado.
- Nuevo formulario de soporte con descripción, vista previa, confirmación, censura de datos sensibles y copia manual.
- Envío opcional de reportes mediante Formspree, con timeout, prevención de duplicados y cooldown local.
- Integración de Discord preparada para backend sin incluir ni exponer ningún webhook en el Launcher.

## 1.1.05 (internamente 1.1.5) - 2026-12-17

- Noticias con imágenes visibles desde las tarjetas, incluyendo la imagen del modpack relacionado cuando corresponde.
- Contenido completo de noticias con Markdown seguro y enlaces HTTPS protegidos.
- Nuevo ajuste persistente para controlar el desenfoque de las imágenes de Noticias.
- Social queda identificado claramente como función en desarrollo, sin mostrar capacidades que todavía no funcionan.
- Nuevos textos y estados disponibles en español e inglés.

## 1.1.04 (internamente 1.1.4) - 2026-12-16

- Catálogo y noticias servidos desde GitHub Raw con validación, caché atómica y respaldo de instalaciones locales.
- API privada conectada a OBSIDIAN BOT en FadeHost para sesiones Minecraft, Discord y comprobación de roles.
- Eliminados Appwrite y Convex del runtime y del instalador, conservando únicamente documentación histórica archivada.
- Social ahora informa capacidades reales, evita acciones duplicadas y ofrece carga, reintento y estados claros en español e inglés.
- Las funciones sociales que aún no existen en el servidor se mantienen desactivadas sin mostrar datos ficticios.

## 1.1.03 (internamente 1.1.3) - 2026-12-12

- Actualizado Discord al nuevo Application ID `1381170351630848070`.
- El OAuth del Launcher solicita únicamente identidad y descarta el token del usuario después de vincularlo.
- Catálogo y noticias migrados a GitHub Raw con validación estricta, caché atómica y respaldo local.
- API privada conectada a OBSIDIAN BOT en FadeHost mediante sesiones cifradas por `safeStorage`, sin secretos permanentes en el Launcher.
- Accesos privados y Social se deniegan de forma segura mientras FadeHost no esté disponible; el contenido público continúa funcionando.
- Social distingue Microsoft pendiente, servicio inaccesible y backend social aún no desplegado; incluye reintento, carga, prevención de acciones duplicadas y traducción español/inglés.
- Retirados del runtime los clientes y transportes históricos de Appwrite y Convex.
- Conservadas las instalaciones locales y retiradas del catálogo, los manifiestos, las descargas GitHub y la configuración de Minecraft.

## 1.1.01 (internamente 1.1.1) - 2026-12-02

- Eliminada por completo la guía de inicio; el Launcher vuelve a abrir directamente su interfaz principal.
- El informe de soporte se redujo a un único mensaje compacto para Discord, sin almacenamiento, versiones internas, Electron ni detalles extensos.
- Implementadas localmente las operaciones reales de amistades, bloqueos, presencia, conversaciones, mensajes e historial sobre Appwrite.
- Retirado Obsidian Control de la interfaz y de los canales IPC del Launcher; su contexto técnico se conserva sin borrar datos ni infraestructura remota.
- Restaurado el flujo de acceso híbrido por código o Discord; los códigos se validan con `scrypt` y salt en la Function, nunca desde el catálogo público.
- Añadido el contrato local de Appwrite con endpoint e identificadores publicos, desactivado hasta configurar tablas y Functions.
- Añadido el manifiesto de instancia por archivos administrados con tamaño y SHA-256.
- Añadido un motor v2 que valida rutas, preserva cambios del usuario, prepara descargas en staging y revierte aplicaciones fallidas.
- El catalogo acepta de forma compatible un manifiesto v2 verificable sin retirar los paquetes ZIP y MRPACK existentes.
- Preparadas y compiladas `obsidian-api` y `obsidian-jobs` con pruebas unitarias de autenticación, origen, límites y mínimo privilegio.
- Añadido en Ajustes un panel de Servicios y backend que informa el estado local real sin simular conexión con Appwrite.
- `obsidian-api` queda disponible para catálogo, identidad y funciones sociales; `obsidian-jobs` permanece desactivada, sin eventos ni horarios.
- Añadido el primer hub de Obsidian Social dentro de Cuenta: amigos, solicitudes, búsqueda, bloqueos, presencia y diseño de chat privado, con estado explícitamente desconectado mientras Appwrite siga inactivo.
- Soporte y Servicios ahora usan resúmenes compactos con detalles bajo demanda.
- El portapapeles usa IPC nativo de Electron, confirma la escritura en Windows y muestra errores reales.
- El informe para soporte incluye sistema, CPU, GPU, RAM, arquitectura, pantalla, almacenamiento, Electron, Minecraft, servicios y errores recientes redactados.
- Las instancias instaladas que desaparecen del catálogo siguen visibles como retiradas y solo permiten eliminarse.
- Añadido un desbloqueo temporal de propietario con autorización backend, clave local cifrada y duración de 15 minutos; no existe ninguna clave incrustada en el código.

## 1.1.0 - 2026-11-25

### Nuevo

- Instancias vuelve a ser la pantalla principal con la identidad grafito y violeta de la 1.1.0.
- Estado compacto de Catálogo, Microsoft y Discord dentro de Instancias.
- Prueba visual offscreen para comprobar el diseño sin mostrar la aplicación.

### Mejorado

- Nueva identidad visual grafito y violeta con superficies más limpias, proporciones compactas y diseño adaptable.
- Diagnóstico explicado como una comprobación del equipo con estados claros y un informe seguro para soporte.
- Iconos en controles de ventana, Discord, comunidad y feedback.
- Cerrar o actualizar el Launcher ya no detiene una sesión de Minecraft en ejecución.
- Biblioteca de instancias con desplazamiento independiente, filtros desplegables y tarjetas compactas.
- Acciones simplificadas: Jugar cambia a Parar, Ver tráiler permanece visible y Contenido/Carpeta están en el menú contextual.
- Corrección de los botones contextuales y del texto animado `Instalando`.

## 1.0.9 - 2026-11-24

### Nuevo

- Actualizador integrado con GitHub Releases, progreso, descarga diferencial y verificacion SHA-512.
- Filtros de acceso y estado, orden del catalogo y estados vacios.
- Diagnostico, registro persistente con rotacion y prueba automatizada de humo.
- Recuperacion automatica de la instalacion anterior si falla una actualizacion de instancia.
- Catalogo y noticias dinamicas desde un manifiesto central con cache y respaldo local.
- Validacion de contenido, panel administrativo local y workflow de comprobacion sin publicacion automatica.
- Verificacion SHA-256 y tamano esperado para los paquetes de cada proyecto.

### Mejorado

- Renderer aislado con `contextIsolation`, sandbox, CSP y un `preload` con canales permitidos.
- Sesiones y tokens cifrados mediante `safeStorage` de Windows, con migracion del formato anterior.
- Extraccion segura de ZIP/JAR con limites, bloqueo de rutas relativas, duplicados y enlaces simbolicos.
- Guardado atomico de configuracion, validacion de RAM, proyectos y enlaces externos.
- Dependencias, empaquetado NSIS, accesibilidad por teclado y diseño adaptable.
- Logs sin tokens y mensajes de descarga/actualizacion mas claros.
- Acceso privado por roles de Discord; las claves incluidas en fuentes publicas antiguas se ignoran.
- Correccion del error `EPIPE` al ejecutar la aplicacion empaquetada y consolidacion del diseño para evitar superposiciones.

### Compatibilidad

- Se conservan catalogo, instancias, skins, configuracion, cuentas e introducciones existentes.
- El manifiesto de actualizacion antiguo permanece solo como respaldo temporal.
