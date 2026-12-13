# Obsidian Studios Launcher

Launcher de escritorio de Obsidian Studios para instalar, administrar y ejecutar instancias de Minecraft. El proyecto cuenta con una implementacion Electron, una interfaz y un flujo de distribucion propios.

## Funciones principales

- Catalogo remoto y local de instancias.
- Instalacion de modpacks ZIP y Modrinth (`.mrpack`).
- Compatibilidad con Vanilla, Fabric, Forge y NeoForge.
- Inicio de sesion de Microsoft para Minecraft premium y modo offline.
- Biblioteca y previsualizacion 3D de skins y capas.
- Control de acceso mediante roles de Discord.
- Descargas con progreso, cache y diagnostico.
- Actualizaciones integradas mediante GitHub Releases, `electron-updater`, verificacion SHA-512 y barra de progreso.
- Recuperacion de la instalacion anterior cuando falla una actualizacion de instancia.
- Sesiones protegidas mediante el almacenamiento seguro de Windows.
- Filtros por acceso/estado, orden del catalogo, diagnostico y logs persistentes.
- Informe de soporte compacto en Markdown para Discord, copiado mediante el portapapeles nativo y redactado para no incluir secretos.
- Backend social preparado para Convex con identidad Minecraft verificada y sesión Obsidian de corta duración.
- Recuperación de instalaciones retiradas del catálogo, bloqueadas para cualquier acción salvo eliminar; el propietario autorizado dispone de un desbloqueo local temporal.

## Requisitos de desarrollo

- Node.js 20 o posterior.
- npm.
- Windows para generar el instalador NSIS configurado por el proyecto.

## Desarrollo

```bash
npm install
npm run check
npm run test:smoke
npm run test:manifest
npm run test:convex
npm run test:social
npm run audit:prod
npm start
```

## Compilacion

```bash
npm run dist
```

El instalador, `latest.yml` y el blockmap se generan en `dist/`. El script fuerza `--publish never`: compilar nunca publica ni crea una release. Esa carpeta, las dependencias instaladas y los archivos temporales no se versionan.

## Configuracion

El Launcher consume catálogo, noticias, acceso y Social desde las HTTP Actions declaradas en `data/backend.json`. El deployment de desarrollo vive en `data/backend.development.json` y se excluye del instalador. Producción permanece desactivada hasta configurar un deployment Convex distinto. Las actualizaciones del programa y los modpacks continúan distribuyéndose mediante GitHub Releases.

No incluyas contrasenas, tokens ni claves privadas en el repositorio. Los campos de acceso sensibles deben administrarse fuera del codigo publicado.

## Estructura

- `main.js`: proceso principal, instalaciones, autenticacion y lanzamiento de Minecraft.
- `preload.js`: puente IPC limitado entre la interfaz aislada y el proceso principal.
- `src/`: interfaz, estilos y logica del proceso de renderizado.
- `src/assets/`: recursos que usa la interfaz.
- `data/backend.json`: rutas públicas del deployment Convex de producción, sin secretos.
- `build/installer.nsh`: personalizacion del instalador de Windows.
- `docs/`: auditoria y procedimiento de preparacion/publicacion de la 1.0.9.

## Versión estable 1.1.01

La versión pública actual se muestra como 1.1.03 y usa internamente SemVer `1.1.3`. El apartado Obsidian Control fue retirado del Launcher y se mantiene como proyecto externo. La migración del cliente a Convex, su contrato y los pasos pendientes están documentados en `docs/CONVEX_MIGRATION.md`, `docs/CONVEX_API_CONTRACT.md` y `docs/CONVEX_SETUP.md`. El Launcher usa el nuevo Discord Application ID sin incluir el Bot Token ni otros secretos privilegiados.

## Créditos visuales

- Icono de Discord del paquete de Vanessa Benevento ([Wento](https://wento.itch.io/)); licencia incluida en `src/assets/social/wento-license-rights.txt`.

## Documentación técnica 1.0.9

Consulta [la auditoria tecnica](docs/AUDIT-1.0.9.md), [el procedimiento de release](docs/RELEASE-1.0.9.md) y [el changelog](CHANGELOG.md). El backup inicial verificado se conserva fuera del repositorio en `D:\Escritorio\BACKUP_OBSIDIAN_LAUNCHER_v1.0.8`.

## Licencia

Publicado bajo la licencia MIT. Consulta [LICENSE](LICENSE).
