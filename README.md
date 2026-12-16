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
- Contenido público desde GitHub Raw y API privada preparada para OBSIDIAN BOT en FadeHost.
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
npm run test:backend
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

El Launcher consume catálogo y noticias desde GitHub Raw. GitHub Releases aloja instaladores, modpacks, manifiestos y archivos grandes. OBSIDIAN BOT está publicado en `https://obsidian-bot.fadehost.app`; su ruta `/health` fue validada y la integración privada está habilitada con denegación segura para cualquier endpoint todavía no implementado.

No incluyas contrasenas, tokens ni claves privadas en el repositorio. Los campos de acceso sensibles deben administrarse fuera del codigo publicado.

## Estructura

- `main.js`: proceso principal, instalaciones, autenticacion y lanzamiento de Minecraft.
- `preload.js`: puente IPC limitado entre la interfaz aislada y el proceso principal.
- `src/`: interfaz, estilos y logica del proceso de renderizado.
- `src/assets/`: recursos que usa la interfaz.
- `data/backend.json`: URL pública de GitHub Raw y contrato configurable de FadeHost, sin secretos.
- `build/installer.nsh`: personalizacion del instalador de Windows.
- `docs/`: auditoria y procedimiento de preparacion/publicacion de la 1.0.9.

## Versión estable 1.1.01

La versión pública actual se muestra como 1.1.04 y usa internamente SemVer `1.1.4`. Appwrite y Convex no forman parte del runtime. La arquitectura vigente está documentada en `docs/GITHUB-FADEHOST.md`. El Launcher usa Discord Application ID `1381170351630848070` sin incluir Bot Token, GitHub Token, Client Secret ni credenciales permanentes.

## Créditos visuales

- Icono de Discord del paquete de Vanessa Benevento ([Wento](https://wento.itch.io/)); licencia incluida en `src/assets/social/wento-license-rights.txt`.

## Documentación técnica 1.0.9

Consulta [la auditoria tecnica](docs/AUDIT-1.0.9.md), [el procedimiento de release](docs/RELEASE-1.0.9.md) y [el changelog](CHANGELOG.md). El backup inicial verificado se conserva fuera del repositorio en `D:\Escritorio\BACKUP_OBSIDIAN_LAUNCHER_v1.0.8`.

## Licencia

Publicado bajo la licencia MIT. Consulta [LICENSE](LICENSE).
