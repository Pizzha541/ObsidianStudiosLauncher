const desktop = window.obsidianDesktop
if (!desktop) throw new Error('No se pudo cargar el puente seguro del launcher.')

const webUtils = { getPathForFile: (file) => desktop.getPathForFile(file) }
const ipcRenderer = {
    send: (channel, payload) => desktop.send(channel, payload),
    on: (channel, listener) => desktop.on(channel, (...args) => listener(null, ...args)),
    invoke: (channel, payload) => desktop.invoke(channel, payload)
}

let targetServerId = null
let selectedProject = null
let installButtonLabel = 'Instalar'
let skinViewer = null
let appearanceSkinViewer = null
let detectedCapeUrl = ''
let currentServers = []
let lastContentStatus = {}
let catalogFilter = ''
let catalogAccessFilter = 'all'
let catalogStateFilter = 'all'
let catalogSort = 'featured'
let pendingCardAction = null
let accessRequestId = 0
let pendingAccess = null
let localProjects = []
let lobbyState = { code: 'LOCAL', ready: false, sharedProject: null }

const heroPanel = document.getElementById('hero-panel')
const heroBackdrop = document.getElementById('hero-backdrop')
const heroTitle = document.getElementById('hero-title')
const heroDesc = document.getElementById('hero-desc')
const heroDetails = document.getElementById('hero-details')
const heroAccess = document.getElementById('hero-access')
const launchStatusText = document.getElementById('launch-status-text')
const consoleLog = document.getElementById('log')
const logsWindow = document.getElementById('logs-window')
const toggleLogBtn = document.getElementById('toggle-log-btn')
const copyLogBtn = document.getElementById('copy-log-btn')
const logSearchInput = document.getElementById('log-search')
const logCount = document.getElementById('log-count')
const consoleModal = document.getElementById('console-modal')
const instanceContentTabs = document.getElementById('instance-content-tabs')
const instanceContentSearch = document.getElementById('instance-content-search')
const instanceContextMenu = document.getElementById('instance-context-menu')
const progressBar = document.getElementById('progressBar')
const minecraftName = document.getElementById('minecraft-name')
const minecraftMode = document.getElementById('minecraft-mode')
const minecraftUsername = document.getElementById('minecraft-username')
const skinUrlInput = document.getElementById('skin-url')
const skinAnimationSelect = document.getElementById('skin-animation')
const skinVariantSelect = document.getElementById('skin-variant')
const skinUploadButton = document.getElementById('skin-upload-button')
const appearanceModal = document.getElementById('appearance-modal')
const appearanceCurrentHead = document.getElementById('appearance-current-head')
const appearanceCurrentName = document.getElementById('appearance-current-name')
const appearanceCurrentDetail = document.getElementById('appearance-current-detail')
const appearanceVariantSelect = document.getElementById('appearance-skin-variant')
const skinLibraryGrid = document.getElementById('skin-library-grid')
const defaultSkinGrid = document.getElementById('default-skin-grid')
const appearanceViewer = document.getElementById('appearance-viewer')
const appearancePreviewName = document.getElementById('appearance-preview-name')
const appearancePreviewDetail = document.getElementById('appearance-preview-detail')
const appearanceAnimationSelect = document.getElementById('appearance-animation')
const appearanceApplyButton = document.getElementById('appearance-apply-button')
const capeLibraryGrid = document.getElementById('cape-library-grid')
const appearanceStatus = document.getElementById('appearance-status')
const capeSourceLabel = document.getElementById('cape-source-label')
const skinPreview = document.getElementById('skin-preview')
const profileBadges = document.getElementById('profile-badges')
const sidebarSkinHead = document.getElementById('sidebar-skin-head')
const titlebarSkinHead = document.getElementById('titlebar-skin-head')
const sidebarProfileName = document.getElementById('sidebar-profile-name')
const sidebarProfileMode = document.getElementById('sidebar-profile-mode')
const ramSlider = document.getElementById('ram-slider')
const ramValue = document.getElementById('ram-value')
const ramMaxLabel = document.getElementById('ram-max-label')
const ramSystemNote = document.getElementById('ram-system-note')
const skinSourceLabel = document.getElementById('skin-source-label')
const introOverlay = document.getElementById('intro-overlay')
const introVideo = document.getElementById('intro-video')
const introSkip = document.getElementById('intro-skip')
const introStart = document.getElementById('intro-start')
const changelogVersion = document.getElementById('changelog-version')
const changelogList = document.getElementById('changelog-list')
const trailerButton = document.getElementById('trailer-button')
const trailerModal = document.getElementById('trailer-modal')
const trailerTitle = document.getElementById('trailer-title')
const trailerMedia = document.getElementById('trailer-media')
const playtimeList = document.getElementById('playtime-list')
const announcementModal = document.getElementById('announcement-modal')
const announcementDate = document.getElementById('announcement-date')
const announcementLabel = document.getElementById('announcement-label')
const announcementImage = document.getElementById('announcement-image')
const announcementTitle = document.getElementById('announcement-title')
const announcementBody = document.getElementById('announcement-body')
const announcementAction = document.getElementById('announcement-action')
const newsLayout = document.getElementById('news-layout')
const newsFeed = document.getElementById('news-feed')
const accessHelp = document.getElementById('access-help')
const accessCodeBox = document.getElementById('access-code-box')
const accessRoleButton = document.getElementById('access-role-button')
const launcherUpdateModal = document.getElementById('launcher-update-modal')
const launcherUpdateTitle = document.getElementById('launcher-update-title')
const launcherUpdateBody = document.getElementById('launcher-update-body')
const launcherUpdateChangelog = document.getElementById('launcher-update-changelog')
const launcherUpdateProgress = document.getElementById('launcher-update-progress')
const launcherUpdateProgressLabel = document.getElementById('launcher-update-progress-label')
const launcherUpdateProgressPercent = document.getElementById('launcher-update-progress-percent')
const launcherUpdateProgressBar = document.getElementById('launcher-update-progress-bar')
const launcherUpdateDownloadBtn = document.getElementById('launcher-update-download-btn')
const launcherUpdateLaterBtn = document.getElementById('launcher-update-later-btn')
const launcherCurrentVersion = document.getElementById('launcher-current-version')
const launcherVersionState = document.getElementById('launcher-version-state')
const toastStack = document.getElementById('toast-stack')
const diagnosticGrid = document.getElementById('diagnostic-grid')
const backendReadinessGrid = document.getElementById('backend-readiness-grid')
const backendReadinessBadge = document.getElementById('backend-readiness-badge')
const backendReadinessTitle = document.getElementById('backend-readiness-title')
const backendReadinessCopy = document.getElementById('backend-readiness-copy')
const backendReadinessUpdated = document.getElementById('backend-readiness-updated')
const diagnosticSummary = document.getElementById('diagnostic-summary')
const socialHub = document.getElementById('social-hub')
const socialStatus = document.getElementById('social-status')
const socialNotificationCount = document.getElementById('social-notification-count')
const socialNavCount = document.getElementById('social-nav-count')
const socialList = document.getElementById('social-list')
const socialDetail = document.getElementById('social-detail')
const socialSearchInput = document.getElementById('social-search-input')
const socialPresenceSelect = document.getElementById('social-presence-select')
const downloadCenterModal = document.getElementById('download-center-modal')
const downloadMini = document.getElementById('download-mini')
const downloadTitle = document.getElementById('download-title')
const downloadPhase = document.getElementById('download-phase')
const downloadPercent = document.getElementById('download-percent')
const downloadBar = document.getElementById('download-bar')
const downloadFiles = document.getElementById('download-files')
const downloadSize = document.getElementById('download-size')
const downloadSpeed = document.getElementById('download-speed')
const downloadEta = document.getElementById('download-eta')
const downloadBreakdown = document.getElementById('download-breakdown')
const downloadPauseButton = document.getElementById('download-pause-btn')
const downloadResumeButton = document.getElementById('download-resume-btn')
const downloadCancelButton = document.getElementById('download-cancel-btn')
const serviceStrip = document.getElementById('service-strip')
const catalogServiceStatus = document.getElementById('catalog-service-status')
const microsoftServiceStatus = document.getElementById('microsoft-service-status')
const discordServiceStatus = document.getElementById('discord-service-status')
const catalogFilterDrawer = document.getElementById('catalog-filter-drawer')
const catalogFilterToggle = document.getElementById('catalog-filter-toggle')
const catalogFilterCount = document.getElementById('catalog-filter-count')
const accountLanguageList = document.getElementById('account-language-list')
const microsoftSyncStatus = document.getElementById('microsoft-sync-status')
const localGrid = document.getElementById('local-grid')
const localCount = document.getElementById('local-count')
const localEditorEmpty = document.getElementById('local-editor-empty')
const localEditorBody = document.getElementById('local-editor-body')
const localEditName = document.getElementById('local-edit-name')
const localEditDescription = document.getElementById('local-edit-description')
const localEditMinecraft = document.getElementById('local-edit-minecraft')
const localEditLoader = document.getElementById('local-edit-loader')
const localEditLoaderVersion = document.getElementById('local-edit-loader-version')
const modrinthQuery = document.getElementById('modrinth-query')
const modrinthType = document.getElementById('modrinth-type')
const modrinthResults = document.getElementById('modrinth-results')
const localContentList = document.getElementById('local-content-list')
const instanceContentModal = document.getElementById('instance-content-modal')
const instanceContentTitle = document.getElementById('instance-content-title')
const instanceContentSubtitle = document.getElementById('instance-content-subtitle')
const instanceContentList = document.getElementById('instance-content-list')
const instanceContentStatus = document.getElementById('instance-content-status')
const configTargetInstance = document.getElementById('config-target-instance')
const configSourceInstance = document.getElementById('config-source-instance')
const lobbyCode = document.getElementById('lobby-code')
const lobbyShare = document.getElementById('lobby-share')
const lobbyMembers = document.getElementById('lobby-members')
const lobbyReadyButton = document.getElementById('lobby-ready-button')
const localDropZone = document.getElementById('local-drop-zone')
const lobbyInstanceStrip = document.getElementById('lobby-instance-strip')
let activeAnnouncement = null
let currentTrailerUrl = ''
let activeLauncherUpdate = null
let logSearchTerm = ''
let installPulseTimer = null
let installPulseStep = 0
let lastImportantToast = ''
let lastImportantToastAt = 0
let lastToastSignature = ''
let lastToastAt = 0
let lastCompletionToastAt = 0
let currentLocalContent = {}
let currentInstanceContent = {}
let currentContentProjectId = ''
let currentContentTab = 'mods'
let contentSearchTerm = ''
let contextMenuProjectId = ''
let minecraftDefaults = null
let lastModrinthResults = []
let currentLanguage = localStorage.getItem('obsidian.language') || 'es'
let lastMinecraftProfile = {}
let lastSystemInfo = {}
let appearanceOperation = { loading: false, action: '', id: '' }
let appearanceSelection = null
let lastDiscordUser = null
let lastDiagnosticReport = ''
let lastDiagnosticData = null
let lastBackendReadiness = null
let lastDownloadState = null
let socialState = { available: false, reason: 'backend_disabled', friends: [], incomingRequests: [], outgoingRequests: [], blockedUsers: [], notifications: [], conversations: [], capabilities: {} }
let activeSocialView = 'friends'
let socialRequestSequence = 0
let selectedSocialTarget = ''

const translations = {
    es: {
        'app.title': 'Obsidian Studios Launcher',
        'app.network': 'Studios Network',
        'support.discord': 'Discord',
        'support.feedback': 'Feedback',
        'status.online': 'Online',
        'action.search': 'Buscar',
        'catalog.accessAll': 'Todo acceso',
        'catalog.public': 'Publicas',
        'catalog.private': 'Privadas',
        'catalog.stateAll': 'Todo estado',
        'catalog.installed': 'Instaladas',
        'catalog.updates': 'Con actualizacion',
        'catalog.missing': 'Sin instalar',
        'catalog.featured': 'Destacadas',
        'catalog.name': 'Nombre A-Z',
        'catalog.version': 'Version reciente',
        'action.unlock': 'Desbloquear',
        'action.checkRole': 'Comprobar rol',
        'search.instance': 'Buscar instancia...',
        'access.title': 'Acceso privado',
        'access.copy': 'Usa la clave de la instancia seleccionada.',
        'access.placeholder': 'Clave de acceso',
        'instance.status': 'Estado de la instancia',
        'instance.changes': 'Cambios de esta version',
        'instance.chooseChanges': 'Selecciona una instancia para ver sus cambios.',
        'instance.noChanges': 'No hay cambios publicados para esta version.',
        'instance.project': 'Proyecto',
        'instance.minecraft': 'Minecraft',
        'instance.loader': 'Loader',
        'instance.access': 'Acceso',
        'instance.private': 'Privado',
        'instance.public': 'Publico',
        'instance.state': 'Estado',
        'console.title': 'Consola del sistema',
        'console.filter': 'Filtrar log...',
        'console.copy': 'Copiar',
        'console.clear': 'Limpiar',
        'console.open': 'Abrir',
        'console.close': 'Cerrar',
        'nav.console': 'Consola',
        'nav.downloads': 'Descargas',
        'diagnostic.kicker': 'Soporte',
        'diagnostic.title': 'Comprobación del equipo',
        'diagnostic.copy': 'Revisa Java, memoria, instalación, conexión, cuenta y acceso de la instancia seleccionada.',
        'diagnostic.copyReport': 'Copiar para soporte',
        'diagnostic.reportCopy': 'Informe seguro con diagnóstico y especificaciones del PC.',
        'diagnostic.correct': 'correctas',
        'diagnostic.review': 'por revisar',
        'diagnostic.collecting': 'Recopilando especificaciones...',
        'diagnostic.ok': 'Correcto',
        'diagnostic.warn': 'Conviene revisarlo',
        'diagnostic.help': 'Si algo aparece en amarillo, selecciónalo junto con la consola cuando pidas ayuda. El botón copia un resumen técnico sin contraseñas ni tokens.',
        'diagnostic.checking': 'Comprobando el equipo...',
        'services.kicker': 'Servicios',
        'services.title': 'Servicios y backend',
        'services.copy': 'Disponibilidad real y configuración de seguridad.',
        'services.checking': 'Comprobando',
        'services.checkingAppwrite': 'Comprobando Appwrite...',
        'services.validating': 'Validando el servicio y los contratos locales.',
        'services.checkingServices': 'Comprobando servicios...',
        'services.pendingCheck': 'Última comprobación: pendiente',
        'action.refresh': 'Actualizar',
        'action.details': 'Ver detalles',
        'downloads.kicker': 'Actividad',
        'downloads.title': 'Centro de descargas',
        'downloads.copy': 'Mira progreso, velocidad y archivos procesados durante instalaciones.',
        'downloads.idle': 'Sin descargas activas',
        'downloads.open': 'Abrir centro',
        'downloads.pause': 'Pausar',
        'downloads.resume': 'Reanudar',
        'downloads.cancel': 'Cancelar',
        'home.eyebrow': 'Obsidian Network',
        'news.eyebrow': 'Obsidian Broadcast',
        'account.minecraftProfile': 'Perfil de Minecraft',
        'account.microsoftLogin': 'Iniciar Microsoft',
        'account.refreshSkin': 'Actualizar skin',
        'account.offlineMode': 'Modo offline',
        'account.gameIdentity': 'Identidad del juego',
        'account.offlineName': 'Nombre offline',
        'account.skinUrl': 'Skin por URL',
        'account.saveProfile': 'Guardar perfil',
        'account.preview': 'Previsualizar',
        'account.officialSkin': 'Skin oficial',
        'account.files': 'Archivos',
        'account.integration': 'Integracion',
        'account.linkDiscord': 'Vincular Discord',
        'account.closeDiscord': 'Cerrar Discord',
        'account.performance': 'Rendimiento',
        'account.ram': 'Memoria RAM',
        'account.currentVersion': 'Version actual',
        'account.checkVersions': 'Comprobar versiones',
        'account.activity': 'Actividad',
        'account.playtime': 'Tiempo jugado',
        'nav.instances': 'Instancias',
        'nav.news': 'Noticias',
        'nav.account': 'Mi Cuenta',
        'nav.settings': 'Configuracion',
        'account.subtitle': 'Tu identidad, skin y conexiones.',
        'settings.kicker': 'Preferencias del launcher',
        'settings.title': 'Configuracion',
        'settings.subtitle': 'Ajusta rendimiento, idioma y actualizaciones.',
        'settings.ramCopy': 'Memoria maxima que Minecraft puede utilizar.',
        'settings.ramRecommended': 'Recomendado: 6-8 GB',
        'settings.updateCopy': 'Busca nuevas versiones del launcher y cambios del catalogo.',
        'settings.currentInstall': 'Instalación actual',
        'settings.supportTitle': 'Ayuda y comunidad',
        'settings.supportCopy': 'Reporta errores o entra a la comunidad oficial.',
        'skin.walk': 'Caminar',
        'skin.idle': 'Reposo',
        'skin.run': 'Correr',
        'skin.wave': 'Saludar',
        'skin.fly': 'Volar',
        'skin.none': 'Sin animacion',
        'skin.current': 'Skin mostrada',
        'skin.default': 'Predeterminada',
        'skin.local': 'Archivo local',
        'skin.microsoft': 'Cuenta Microsoft',
        'skin.localHint': 'PNG 64x64 o 64x32. Con Microsoft se sincroniza tambien dentro del juego.',
        'skin.chooseLocal': 'Cambiar skin',
        'skin.useMicrosoft': 'Recargar skin de Microsoft',
        'skin.model': 'Modelo de brazos',
        'skin.classic': 'Clasico (Steve)',
        'skin.slim': 'Delgado (Alex)',
        'skin.uploading': 'Sincronizando...',
        'appearance.open': 'Seleccionar skin',
        'appearance.kicker': 'Personalizacion',
        'appearance.title': 'Tu apariencia',
        'appearance.subtitle': 'Cambia de skin y administra tus capas oficiales sin salir del launcher.',
        'appearance.active': 'Apariencia activa',
        'appearance.refresh': 'Actualizar perfil',
        'appearance.mySkins': 'Mis skins',
        'appearance.defaultSkins': 'Skins predeterminadas',
        'appearance.defaultSkinsHint': 'Personajes clasicos incluidos con Minecraft.',
        'appearance.preview': 'Vista previa',
        'appearance.animation': 'Animacion',
        'appearance.applySelection': 'Aplicar seleccion',
        'appearance.selected': 'Seleccionada',
        'appearance.added': 'Skin agregada a Mis skins.',
        'appearance.capes': 'Capas oficiales',
        'appearance.capesHint': 'Solo aparecen las capas asociadas a tu cuenta Microsoft.',
        'appearance.ready': 'Elige una apariencia para aplicarla.',
        'appearance.done': 'Listo',
        'appearance.addSkin': 'Agregar skin',
        'appearance.currentSkin': 'Skin actual',
        'appearance.noCape': 'Sin capa',
        'appearance.emptyCapes': 'No hay capas oficiales asociadas a esta cuenta.',
        'appearance.microsoftRequired': 'Inicia sesion con Microsoft para administrar capas.',
        'appearance.apply': 'Aplicar',
        'appearance.activeLabel': 'Activa',
        'appearance.remove': 'Eliminar',
        'appearance.rename': 'Renombrar',
        'appearance.renamePrompt': 'Nuevo nombre para la skin:',
        'appearance.renamed': 'Nombre de la skin actualizado.',
        'appearance.applying': 'Aplicando cambios...',
        'home.title': 'Instancias',
        'home.subtitle': 'Gestiona, actualiza y juega desde un solo lugar.',
        'home.library': 'Biblioteca',
        'home.projects': 'Proyectos',
        'home.featured': 'Proyecto destacado',
        'news.title': 'Noticias y anuncios',
        'account.kicker': 'Perfil de usuario',
        'account.title': 'Mi Cuenta',
        'account.languageKicker': 'Preferencias',
        'account.languageTitle': 'Idioma',
        'account.languageCopy': 'Elige el idioma principal del launcher. Si se agregan mas idiomas, apareceran aqui automaticamente.',
        'action.install': 'Instalar',
        'action.play': 'Jugar',
        'action.stop': 'Parar',
        'action.delete': 'Eliminar',
        'action.trailer': 'Ver trailer',
        'action.content': 'Contenido',
        'content.kicker': 'Biblioteca de instancia',
        'content.subtitle': 'Activa, desactiva o agrega archivos sin abrir carpetas manualmente.',
        'content.addMods': 'Agregar mods',
        'content.addResourcepacks': 'Agregar texturas',
        'content.addShaders': 'Agregar shaders',
        'content.refresh': 'Actualizar lista',
        'content.ready': 'Selecciona un archivo para cambiar su estado.',
        'content.search': 'Buscar archivo...',
        'content.files': 'Archivos',
        'content.addCurrent': 'Agregar',
        'content.enable': 'Activar',
        'content.disable': 'Desactivar',
        'content.remove': 'Eliminar',
        'settings.minecraftConfigKicker': 'Minecraft',
        'settings.minecraftConfigTitle': 'Configuracion del juego',
        'settings.minecraftConfigCopy': 'Importa presets de controles, opciones, resource packs, shaders y configs desde otra instancia o un modpack.',
        'settings.configTarget': 'Destino',
        'settings.configSource': 'Origen',
        'settings.importFromInstance': 'Importar desde instancia',
        'settings.importFromPack': 'Importar desde .zip/.mrpack',
        'settings.minecraftDefaultsKicker': 'Minecraft',
        'settings.minecraftDefaultsTitle': 'Ajustes predeterminados dentro de Minecraft',
        'settings.minecraftDefaultsCopy': 'Opciones base que el launcher aplicará a las instancias instaladas y antes de cada inicio.',
        'settings.enabled': 'Activo',
        'settings.videoSettings': 'Vídeo',
        'settings.controlSettings': 'Controles',
        'settings.soundSettings': 'Sonido',
        'settings.fullscreen': 'Pantalla completa',
        'settings.viewBobbing': 'Balanceo de cámara',
        'settings.guiScale': 'Escala de interfaz',
        'settings.gamma': 'Brillo',
        'settings.renderDistance': 'Distancia de renderizado',
        'settings.fov': 'Campo de visión',
        'settings.autoJump': 'Salto automático',
        'settings.invertMouse': 'Invertir ratón',
        'settings.mouseSensitivity': 'Sensibilidad del ratón',
        'settings.soundMaster': 'Volumen general',
        'settings.soundMusic': 'Música',
        'settings.soundRecord': 'Tocadiscos y bloques musicales',
        'settings.soundWeather': 'Clima',
        'settings.soundBlock': 'Bloques',
        'settings.soundHostile': 'Criaturas hostiles',
        'settings.soundFriendly': 'Criaturas amistosas',
        'settings.soundPlayer': 'Jugadores',
        'settings.soundAmbient': 'Ambiente',
        'settings.soundVoice': 'Voz',
        'settings.saveMinecraftDefaults': 'Guardar ajustes',
        'settings.resetMinecraftDefaults': 'Restablecer'
    },
    en: {
        'app.title': 'Obsidian Studios Launcher',
        'app.network': 'Studios Network',
        'support.discord': 'Discord',
        'support.feedback': 'Feedback',
        'status.online': 'Online',
        'action.search': 'Search',
        'catalog.accessAll': 'All access',
        'catalog.public': 'Public',
        'catalog.private': 'Private',
        'catalog.stateAll': 'All states',
        'catalog.installed': 'Installed',
        'catalog.updates': 'Updates available',
        'catalog.missing': 'Not installed',
        'catalog.featured': 'Featured',
        'catalog.name': 'Name A-Z',
        'catalog.version': 'Newest version',
        'action.unlock': 'Unlock',
        'action.checkRole': 'Check role',
        'search.instance': 'Search instance...',
        'access.title': 'Private access',
        'access.copy': 'Use the access key for the selected instance.',
        'access.placeholder': 'Access key',
        'instance.status': 'Instance status',
        'instance.changes': 'Version changes',
        'instance.chooseChanges': 'Select an instance to see its changes.',
        'instance.noChanges': 'No published changes for this version.',
        'instance.project': 'Project',
        'instance.minecraft': 'Minecraft',
        'instance.loader': 'Loader',
        'instance.access': 'Access',
        'instance.private': 'Private',
        'instance.public': 'Public',
        'instance.state': 'Status',
        'console.title': 'System Console',
        'console.filter': 'Filter log...',
        'console.copy': 'Copy',
        'console.clear': 'Clear',
        'console.open': 'Open',
        'console.close': 'Close',
        'nav.console': 'Console',
        'nav.downloads': 'Downloads',
        'diagnostic.kicker': 'Support',
        'diagnostic.title': 'Computer check',
        'diagnostic.copy': 'Checks Java, memory, installation, connection, account and access for the selected instance.',
        'diagnostic.copyReport': 'Copy for support',
        'diagnostic.reportCopy': 'Safe report with diagnostics and PC specifications.',
        'diagnostic.correct': 'correct',
        'diagnostic.review': 'to review',
        'diagnostic.collecting': 'Collecting specifications...',
        'diagnostic.ok': 'Correct',
        'diagnostic.warn': 'Worth reviewing',
        'diagnostic.help': 'If something appears in yellow, include it with the console when asking for help. The button copies a technical summary without passwords or tokens.',
        'diagnostic.checking': 'Checking this PC...',
        'services.kicker': 'Services',
        'services.title': 'Services and backend',
        'services.copy': 'Real availability and security configuration.',
        'services.checking': 'Checking',
        'services.checkingAppwrite': 'Checking Appwrite...',
        'services.validating': 'Validating the service and local contracts.',
        'services.checkingServices': 'Checking services...',
        'services.pendingCheck': 'Last check: pending',
        'action.refresh': 'Refresh',
        'action.details': 'View details',
        'downloads.kicker': 'Activity',
        'downloads.title': 'Download center',
        'downloads.copy': 'Track progress, speed, and processed files during installations.',
        'downloads.idle': 'No active downloads',
        'downloads.open': 'Open center',
        'downloads.pause': 'Pause',
        'downloads.resume': 'Resume',
        'downloads.cancel': 'Cancel',
        'home.eyebrow': 'Obsidian Network',
        'news.eyebrow': 'Obsidian Broadcast',
        'account.minecraftProfile': 'Minecraft profile',
        'account.microsoftLogin': 'Sign in Microsoft',
        'account.refreshSkin': 'Refresh skin',
        'account.offlineMode': 'Offline mode',
        'account.gameIdentity': 'Game identity',
        'account.offlineName': 'Offline name',
        'account.skinUrl': 'Skin URL',
        'account.saveProfile': 'Save profile',
        'account.preview': 'Preview',
        'account.officialSkin': 'Official skin',
        'account.files': 'Files',
        'account.integration': 'Integration',
        'account.linkDiscord': 'Link Discord',
        'account.closeDiscord': 'Close Discord',
        'account.performance': 'Performance',
        'account.ram': 'RAM memory',
        'account.currentVersion': 'Current version',
        'account.checkVersions': 'Check versions',
        'account.activity': 'Activity',
        'account.playtime': 'Play time',
        'nav.instances': 'Instances',
        'nav.news': 'News',
        'nav.account': 'My Account',
        'nav.settings': 'Settings',
        'account.subtitle': 'Your identity, skin, and connections.',
        'settings.kicker': 'Launcher preferences',
        'settings.title': 'Settings',
        'settings.subtitle': 'Adjust performance, language, and updates.',
        'settings.ramCopy': 'Maximum memory Minecraft can use.',
        'settings.ramRecommended': 'Recommended: 6-8 GB',
        'settings.updateCopy': 'Check launcher releases and catalog changes.',
        'settings.currentInstall': 'Current installation',
        'settings.supportTitle': 'Help and community',
        'settings.supportCopy': 'Report issues or join the official community.',
        'skin.walk': 'Walk',
        'skin.idle': 'Idle',
        'skin.run': 'Run',
        'skin.wave': 'Wave',
        'skin.fly': 'Fly',
        'skin.none': 'No animation',
        'skin.current': 'Displayed skin',
        'skin.default': 'Default',
        'skin.local': 'Local file',
        'skin.microsoft': 'Microsoft account',
        'skin.localHint': '64x64 or 64x32 PNG. Microsoft accounts also sync it in game.',
        'skin.chooseLocal': 'Change skin',
        'skin.useMicrosoft': 'Reload Microsoft skin',
        'skin.model': 'Arm model',
        'skin.classic': 'Classic (Steve)',
        'skin.slim': 'Slim (Alex)',
        'skin.uploading': 'Syncing...',
        'appearance.open': 'Select skin',
        'appearance.kicker': 'Customization',
        'appearance.title': 'Your appearance',
        'appearance.subtitle': 'Switch skins and manage official capes without leaving the launcher.',
        'appearance.active': 'Active appearance',
        'appearance.refresh': 'Refresh profile',
        'appearance.mySkins': 'My skins',
        'appearance.defaultSkins': 'Default skins',
        'appearance.defaultSkinsHint': 'Classic characters included with Minecraft.',
        'appearance.preview': 'Preview',
        'appearance.animation': 'Animation',
        'appearance.applySelection': 'Apply selection',
        'appearance.selected': 'Selected',
        'appearance.added': 'Skin added to My skins.',
        'appearance.capes': 'Official capes',
        'appearance.capesHint': 'Only capes linked to your Microsoft account are shown.',
        'appearance.ready': 'Choose an appearance to apply it.',
        'appearance.done': 'Done',
        'appearance.addSkin': 'Add skin',
        'appearance.currentSkin': 'Current skin',
        'appearance.noCape': 'No cape',
        'appearance.emptyCapes': 'There are no official capes linked to this account.',
        'appearance.microsoftRequired': 'Sign in with Microsoft to manage capes.',
        'appearance.apply': 'Apply',
        'appearance.activeLabel': 'Active',
        'appearance.remove': 'Remove',
        'appearance.rename': 'Rename',
        'appearance.renamePrompt': 'New name for the skin:',
        'appearance.renamed': 'Skin name updated.',
        'appearance.applying': 'Applying changes...',
        'home.title': 'Instances',
        'home.subtitle': 'Manage, update, and play from one place.',
        'home.library': 'Library',
        'home.projects': 'Projects',
        'home.featured': 'Featured project',
        'news.title': 'News and announcements',
        'account.kicker': 'User profile',
        'account.title': 'My Account',
        'account.languageKicker': 'Preferences',
        'account.languageTitle': 'Language',
        'account.languageCopy': 'Choose the main launcher language. If more languages are added, they will appear here automatically.',
        'action.install': 'Install',
        'action.play': 'Play',
        'action.stop': 'Stop',
        'action.delete': 'Delete',
        'action.trailer': 'Watch trailer',
        'action.content': 'Content',
        'content.kicker': 'Instance library',
        'content.subtitle': 'Enable, disable, or add files without opening folders manually.',
        'content.addMods': 'Add mods',
        'content.addResourcepacks': 'Add resource packs',
        'content.addShaders': 'Add shaders',
        'content.refresh': 'Refresh list',
        'content.ready': 'Choose a file to change its state.',
        'content.search': 'Search file...',
        'content.files': 'Files',
        'content.addCurrent': 'Add',
        'content.enable': 'Enable',
        'content.disable': 'Disable',
        'content.remove': 'Remove',
        'settings.minecraftConfigKicker': 'Minecraft',
        'settings.minecraftConfigTitle': 'Game configuration',
        'settings.minecraftConfigCopy': 'Import controls, options, resource packs, shaders, and configs from another instance or modpack.',
        'settings.configTarget': 'Target',
        'settings.configSource': 'Source',
        'settings.importFromInstance': 'Import from instance',
        'settings.importFromPack': 'Import from .zip/.mrpack',
        'settings.minecraftDefaultsKicker': 'Minecraft',
        'settings.minecraftDefaultsTitle': 'Minecraft In-Game Default Settings',
        'settings.minecraftDefaultsCopy': 'Base options the launcher applies to installed instances.',
        'settings.enabled': 'Enabled',
        'settings.videoSettings': 'Video Settings',
        'settings.controlSettings': 'Control Settings',
        'settings.soundSettings': 'Sound Settings',
        'settings.fullscreen': 'Full Screen',
        'settings.viewBobbing': 'View Bobbing',
        'settings.guiScale': 'GUI Scale',
        'settings.gamma': 'Brightness',
        'settings.renderDistance': 'Render Distance',
        'settings.fov': 'Field of View',
        'settings.autoJump': 'Auto-Jump',
        'settings.invertMouse': 'Invert Mouse',
        'settings.mouseSensitivity': 'Mouse Sensitivity',
        'settings.soundMaster': 'Master Volume',
        'settings.soundMusic': 'Music',
        'settings.soundRecord': 'Jukebox/Note Blocks',
        'settings.soundWeather': 'Weather',
        'settings.soundBlock': 'Blocks',
        'settings.soundHostile': 'Hostile Creatures',
        'settings.soundFriendly': 'Friendly Creatures',
        'settings.soundPlayer': 'Players',
        'settings.soundAmbient': 'Ambient/Environment',
        'settings.soundVoice': 'Voice/Speech',
        'settings.saveMinecraftDefaults': 'Save settings',
        'settings.resetMinecraftDefaults': 'Reset'
    }
}

const DEFAULT_APPEARANCE_SKINS = [
    { id: 'steve', name: 'Steve', variant: 'classic', skinUrl: 'assets/skins/defaults/steve.png' },
    { id: 'alex', name: 'Alex', variant: 'slim', skinUrl: 'assets/skins/defaults/alex.png' },
    { id: 'noor', name: 'Noor', variant: 'slim', skinUrl: 'assets/skins/defaults/noor.png' },
    { id: 'sunny', name: 'Sunny', variant: 'classic', skinUrl: 'assets/skins/defaults/sunny.png' },
    { id: 'ari', name: 'Ari', variant: 'slim', skinUrl: 'assets/skins/defaults/ari.png' },
    { id: 'zuri', name: 'Zuri', variant: 'slim', skinUrl: 'assets/skins/defaults/zuri.png' },
    { id: 'makena', name: 'Makena', variant: 'classic', skinUrl: 'assets/skins/defaults/makena.png' },
    { id: 'kai', name: 'Kai', variant: 'slim', skinUrl: 'assets/skins/defaults/kai.png' },
    { id: 'efe', name: 'Efe', variant: 'classic', skinUrl: 'assets/skins/defaults/efe.png' }
]

function t(key, fallback = '') {
    return translations[currentLanguage]?.[key] || translations.es?.[key] || fallback || key
}

function renderLocalizedProfileState(profile = lastMinecraftProfile) {
    if (!profile || !profile.username) return
    if (minecraftMode) minecraftMode.innerText = currentLanguage === 'en' ? (profile.mode === 'premium' ? 'Premium account' : 'Offline mode') : (profile.mode === 'premium' ? 'Cuenta premium' : 'Modo offline')
    if (sidebarProfileMode) sidebarProfileMode.innerText = currentLanguage === 'en' ? (profile.mode === 'premium' ? 'Microsoft account' : 'Offline profile') : (profile.mode === 'premium' ? 'Cuenta Microsoft' : 'Perfil offline')
    renderProfileBadges(profile)
}

const DEFAULT_MINECRAFT_DEFAULTS = {
    enabled: true,
    fullscreen: false,
    viewBobbing: true,
    guiScale: 3,
    gamma: 50,
    renderDistance: 12,
    fov: 105,
    autoJump: true,
    invertMouse: false,
    mouseSensitivity: 100,
    soundMaster: 100,
    soundMusic: 0,
    soundRecord: 100,
    soundWeather: 100,
    soundBlock: 100,
    soundHostile: 100,
    soundFriendly: 100,
    soundPlayer: 100,
    soundAmbient: 0,
    soundVoice: 93
}

function getMinecraftDefaultInputs() {
    return Array.from(document.querySelectorAll('[data-mc-option]'))
}

function readMinecraftDefaultInputs() {
    const next = { ...DEFAULT_MINECRAFT_DEFAULTS }
    getMinecraftDefaultInputs().forEach((input) => {
        const key = input.dataset.mcOption
        if (!key) return
        next[key] = input.type === 'checkbox' ? input.checked : Number(input.value)
    })
    return next
}

function renderMinecraftDefaultSettings(settings = minecraftDefaults || DEFAULT_MINECRAFT_DEFAULTS) {
    minecraftDefaults = { ...DEFAULT_MINECRAFT_DEFAULTS, ...(settings || {}) }
    getMinecraftDefaultInputs().forEach((input) => {
        const key = input.dataset.mcOption
        if (!key || minecraftDefaults[key] === undefined) return
        if (input.type === 'checkbox') input.checked = Boolean(minecraftDefaults[key])
        else input.value = String(minecraftDefaults[key])
    })
    document.querySelectorAll('[data-mc-value]').forEach((node) => {
        const key = node.dataset.mcValue
        if (key && minecraftDefaults[key] !== undefined) node.innerText = String(minecraftDefaults[key])
    })
}

window.updateMinecraftDefaultSettings = function() {
    minecraftDefaults = readMinecraftDefaultInputs()
    renderMinecraftDefaultSettings(minecraftDefaults)
}
window.saveMinecraftDefaultSettings = function() {
    minecraftDefaults = readMinecraftDefaultInputs()
    localStorage.setItem('obsidian.minecraftDefaults', JSON.stringify(minecraftDefaults))
    ipcRenderer.send('save-minecraft-defaults', minecraftDefaults)
}
window.resetMinecraftDefaultSettings = function() {
    minecraftDefaults = { ...DEFAULT_MINECRAFT_DEFAULTS }
    renderMinecraftDefaultSettings(minecraftDefaults)
    localStorage.setItem('obsidian.minecraftDefaults', JSON.stringify(minecraftDefaults))
    ipcRenderer.send('save-minecraft-defaults', minecraftDefaults)
}

function renderSystemInfo(data = lastSystemInfo) {
    if (!data || !Object.keys(data).length) return
    const maxRam = Math.max(8, Number(data.maxRamGB) || 16)
    if (ramSlider) ramSlider.max = String(maxRam)
    if (ramMaxLabel) ramMaxLabel.innerText = `${maxRam} GB`
    if (ramSystemNote) ramSystemNote.innerText = currentLanguage === 'en' ? `${data.totalMemoryGB || maxRam} GB detected on this PC.` : `${data.totalMemoryGB || maxRam} GB detectados en este equipo.`
    const selectedRam = Math.max(2, Math.min(maxRam, Number(data.selectedRamGB) || Number(ramSlider?.value) || 4))
    if (ramSlider) ramSlider.value = String(selectedRam)
    if (ramValue) ramValue.innerText = String(selectedRam)
    localStorage.setItem('obsidian.ram', String(selectedRam))
}

function renderDiscordState(user = lastDiscordUser) {
    const name = document.getElementById('username')
    const status = document.getElementById('discord-status')
    const avatar = document.getElementById('discord-avatar')
    if (!name || !status || !avatar) return
    if (!user) {
        name.innerText = currentLanguage === 'en' ? 'Not linked' : 'Sin vincular'
        status.innerText = currentLanguage === 'en' ? 'Use your browser to sign in.' : 'Usa tu navegador para iniciar sesion.'
        avatar.style.backgroundImage = ''
        avatar.innerText = ''
        avatar.classList.add('uses-default-icon')
        return
    }
    name.innerText = user.global_name || user.username
    status.innerText = currentLanguage === 'en' ? 'Linked through your browser.' : 'Vinculado desde el navegador.'
    if (user.avatarUrl) { avatar.style.backgroundImage = `url('${user.avatarUrl}')`; avatar.innerText = ''; avatar.classList.remove('uses-default-icon') }
    else { avatar.style.backgroundImage = ''; avatar.innerText = ''; avatar.classList.add('uses-default-icon') }
}



function applyLanguage(language = currentLanguage) {
    currentLanguage = translations[language] ? language : 'es'
    localStorage.setItem('obsidian.language', currentLanguage)
    document.documentElement.lang = currentLanguage
    document.querySelectorAll('[data-i18n]').forEach((node) => {
        const value = translations[currentLanguage][node.dataset.i18n]
        if (value) node.innerText = value
    })
    document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
        const value = translations[currentLanguage][node.dataset.i18nPlaceholder]
        if (value) node.setAttribute('placeholder', value)
    })
    document.querySelectorAll('.language-option').forEach((button) => {
        const buttonLanguage = button.dataset.language || button.id.replace('lang-', '')
        button.classList.toggle('active', buttonLanguage === currentLanguage)
    })
    renderAccountLanguageOptions()
    renderSkinSource(lastMinecraftProfile)
    renderLocalizedProfileState(lastMinecraftProfile)
    if (appearanceModal?.classList.contains('open')) renderAppearanceManager(lastMinecraftProfile)
    renderSystemInfo(lastSystemInfo)
    renderDiscordState(lastDiscordUser)
    if (lastDiagnosticData) renderDiagnosticReport(lastDiagnosticData)
    if (lastBackendReadiness) renderBackendReadiness(lastBackendReadiness)
}

const languageNames = { es: 'Espanol', en: 'English' }

function renderAccountLanguageOptions() {
    if (!accountLanguageList) return
    accountLanguageList.innerHTML = Object.keys(translations).map((language) => {
        const label = languageNames[language] || language.toUpperCase()
        const active = language === currentLanguage ? ' active' : ''
        return `<button class="language-option account-language-option${active}" data-language="${escapeHtml(language)}" onclick="setLanguage('${escapeHtml(language)}')"><strong>${escapeHtml(label)}</strong><span>${escapeHtml(language.toUpperCase())}</span></button>`
    }).join('')
}

window.setLanguage = function(language) {
    applyLanguage(language)
    showToast(language === 'en' ? 'Language set to English.' : 'Idioma cambiado a Espanol.')
}

function shouldToastImportantLine(line) {
    const value = String(line || '')
    if (/\[WARN\]|warning|Error loading class|ClassNotFound/i.test(value)) return false
    if (!/(Error de instalacion|No se pudo|crash|fatal|Exception in thread|fallo con codigo|invalid_request)/i.test(value)) return false
    const now = Date.now()
    const key = value.slice(0, 140)
    if (key === lastImportantToast && now - lastImportantToastAt < 4500) return false
    lastImportantToast = key
    lastImportantToastAt = now
    return true
}

function startInstallPulse() {
    clearInterval(installPulseTimer)
    installPulseStep = 0
    document.body.classList.add('is-installing')
    installPulseTimer = setInterval(() => {
        installPulseStep += 1
        const labels = [
            'Preparando archivos de la instancia',
            'Verificando librerias y loader',
            'Minecraft sigue trabajando en segundo plano',
            'Casi listo, no cierres el launcher'
        ]
        setLaunchStatus(labels[installPulseStep % labels.length], 'installing')
    }, 5500)
}

function stopInstallPulse() {
    clearInterval(installPulseTimer)
    installPulseTimer = null
    document.body.classList.remove('is-installing')
}

let announcements = {}
const logHistory = ['Inicializando componentes base del entorno...']
const SUPPORT_URL = 'https://sites.google.com/view/obsidianstudios/feedback-launcher'
const BUG_DISCORD_URL = 'https://discord.gg/eU8n9PYN9Q'

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]))
}

function formatNewsDate(value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat(currentLanguage === 'en' ? 'en-US' : 'es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

function setServiceState(node, statusNode, state, label) {
    if (node) node.dataset.state = state
    if (statusNode) statusNode.innerText = label
}

function renderServiceStatus() {
    if (!serviceStrip) return
    const catalogNode = serviceStrip.querySelector('[data-service="catalog"]')
    const microsoftNode = serviceStrip.querySelector('[data-service="microsoft"]')
    const discordNode = serviceStrip.querySelector('[data-service="discord"]')
    const hasCatalog = currentServers.length > 0
    setServiceState(catalogNode, catalogServiceStatus, hasCatalog ? 'ok' : lastContentStatus.source ? 'warn' : 'loading', hasCatalog ? `${currentServers.length} disponibles` : lastContentStatus.source ? 'Sin proyectos' : 'Conectando')
    setServiceState(microsoftNode, microsoftServiceStatus, lastMinecraftProfile?.mode === 'premium' ? 'ok' : 'warn', lastMinecraftProfile?.mode === 'premium' ? 'Conectado' : 'Modo offline')
    setServiceState(discordNode, discordServiceStatus, lastDiscordUser ? 'ok' : 'warn', lastDiscordUser ? 'Conectado' : 'Sin vincular')
}

function renderDynamicNews(items = []) {
    if (!newsLayout || !newsFeed) return
    const list = Array.isArray(items) ? items.filter((item) => item && item.id) : []
    announcements = Object.fromEntries(list.map((item) => [item.id, {
        ...item,
        date: formatNewsDate(item.date),
        actionLabel: item.action?.label || 'Abrir'
    }]))
    if (!list.length) {
        newsLayout.innerHTML = '<article class="news-featured news-placeholder"><span class="news-date">Obsidian Broadcast</span><h2>Sin publicaciones disponibles</h2><p>El catalogo sigue funcionando. Vuelve a sincronizar para consultar las noticias.</p></article><div class="news-feed" id="news-feed"></div>'
        return
    }
    const featured = list.find((item) => item.featured) || list[0]
    const rest = list.filter((item) => item.id !== featured.id)
    newsLayout.innerHTML = '<article class="news-featured reveal-item" role="button" tabindex="0" data-announcement-id="' + escapeHtml(featured.id) + '"><span class="news-date">' + escapeHtml(formatNewsDate(featured.date)) + '</span><div class="news-badge">' + escapeHtml(featured.label || featured.type || 'Noticia') + '</div><h2>' + escapeHtml(featured.title) + '</h2><p>' + escapeHtml(featured.summary || featured.body) + '</p><span class="news-read">' + escapeHtml(featured.action?.label || 'Leer anuncio') + ' -&gt;</span></article><div class="news-feed" id="news-feed">' + rest.map((item) => '<article class="news-item reveal-item" role="button" tabindex="0" data-announcement-id="' + escapeHtml(item.id) + '"><span>' + escapeHtml(formatNewsDate(item.date)) + '</span><div><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.summary || item.body) + '</p><b>' + escapeHtml(item.action?.label || 'Leer anuncio') + ' -&gt;</b></div></article>').join('') + '</div>'
    newsLayout.querySelectorAll('[data-announcement-id]').forEach((node) => {
        const open = () => window.openAnnouncement(node.dataset.announcementId)
        node.addEventListener('click', open)
        node.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open() }
        })
    })
}

function renderLauncherUpdate(update) {
    if (!launcherUpdateModal || !update) return
    activeLauncherUpdate = update
    const currentVersion = update.current_display_version || update.current_version || '0.0.0'
    const latestVersion = update.latest_display_version || update.latest_version || '0.0.0'
    launcherUpdateTitle.innerText = currentLanguage === 'en' ? `New version v${latestVersion}` : `Nueva versión v${latestVersion}`
    launcherUpdateBody.innerText = update.required
        ? (currentLanguage === 'en' ? `Your current launcher is v${currentVersion}. This update is required to continue using Obsidian Studios Launcher.` : `Tu launcher actual es v${currentVersion}. Esta actualización es obligatoria para seguir usando Obsidian Studios Launcher.`)
        : (currentLanguage === 'en' ? `Your current launcher is v${currentVersion}. You can download the new version whenever you want.` : `Tu launcher actual es v${currentVersion}. Puedes descargar la nueva versión cuando quieras.`)
    const changes = Array.isArray(update.changelog) ? update.changelog : []
    launcherUpdateChangelog.innerHTML = changes.length
        ? changes.map((item) => {
            const parser = document.createElement('div')
            parser.innerHTML = String(item || '')
            return `<li>${escapeHtml(parser.textContent || '')}</li>`
        }).join('')
        : `<li>${escapeHtml(t('instance.noChanges', 'No hay cambios publicados para esta version.'))}</li>`
    resetLauncherUpdateProgress()
    launcherUpdateModal.classList.add('open')
    launcherUpdateModal.setAttribute('aria-hidden', 'false')
}

function resetLauncherUpdateProgress() {
    if (launcherUpdateProgress) launcherUpdateProgress.hidden = true
    if (launcherUpdateProgressLabel) launcherUpdateProgressLabel.innerText = currentLanguage === 'en' ? 'Preparing download...' : 'Preparando descarga...'
    if (launcherUpdateProgressPercent) launcherUpdateProgressPercent.innerText = '0%'
    if (launcherUpdateProgressBar) launcherUpdateProgressBar.style.width = '0%'
    if (launcherUpdateDownloadBtn) { launcherUpdateDownloadBtn.disabled = false; launcherUpdateDownloadBtn.innerText = currentLanguage === 'en' ? 'Download and install' : 'Descargar e instalar' }
    if (launcherUpdateLaterBtn) launcherUpdateLaterBtn.disabled = false
}

function setLauncherUpdateProgress(percent, label) {
    const safe = Math.max(0, Math.min(100, Number(percent) || 0))
    if (launcherUpdateProgress) launcherUpdateProgress.hidden = false
    if (launcherUpdateProgressLabel) launcherUpdateProgressLabel.innerText = label || 'Descargando actualizacion...'
    if (launcherUpdateProgressPercent) launcherUpdateProgressPercent.innerText = `${Math.round(safe)}%`
    if (launcherUpdateProgressBar) launcherUpdateProgressBar.style.width = `${safe}%`
}

window.closeLauncherUpdate = function() {
    if (!launcherUpdateModal || launcherUpdateInDownload()) return
    launcherUpdateModal.classList.remove('open')
    launcherUpdateModal.setAttribute('aria-hidden', 'true')
}

function launcherUpdateInDownload() {
    return Boolean(launcherUpdateDownloadBtn?.disabled && launcherUpdateProgress && !launcherUpdateProgress.hidden)
}

window.downloadLauncherUpdate = function() {
    if (!activeLauncherUpdate?.download_url && !activeLauncherUpdate?.provider) return
    const readyToInstall = Boolean(activeLauncherUpdate.ready_to_install)
    if (launcherUpdateDownloadBtn) {
        launcherUpdateDownloadBtn.disabled = true
        launcherUpdateDownloadBtn.innerText = readyToInstall ? 'Reiniciando...' : 'Descargando...'
    }
    if (launcherUpdateLaterBtn) launcherUpdateLaterBtn.disabled = true
    setLauncherUpdateProgress(readyToInstall ? 100 : 0, readyToInstall ? 'Preparando reinicio...' : 'Iniciando descarga...')
    showToast(readyToInstall
        ? (currentLanguage === 'en' ? 'Restarting to install...' : 'Reiniciando para instalar...')
        : (currentLanguage === 'en' ? 'Downloading launcher update...' : 'Descargando actualizacion del launcher...'))
    ipcRenderer.send('download-and-install-launcher-update', activeLauncherUpdate)
}
function escapeRegExp(value) {
    return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function showToast(message, type = 'info') {
    if (!toastStack) return
    const signature = type + '|' + String(message || '')
    const now = Date.now()
    if (signature === lastToastSignature && now - lastToastAt < 2200) return
    lastToastSignature = signature
    lastToastAt = now
    while (toastStack.children.length > 4) toastStack.firstElementChild?.remove()
    const toast = document.createElement('div')
    toast.className = 'toast ' + type
    const title = type === 'error' ? 'Atencion' : type === 'success' ? 'Listo' : 'Sistema'
    toast.innerHTML = '<strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(message) + '</span>'
    toastStack.appendChild(toast)
    requestAnimationFrame(() => toast.classList.add('show'))
    setTimeout(() => {
        toast.classList.remove('show')
        setTimeout(() => toast.remove(), 220)
    }, type === 'error' ? 5200 : 2800)
}

async function copyTextSafely(value, options = {}) {
    const text = String(value || '')
    const button = options.button || null
    const originalLabel = button?.textContent || ''
    try {
        const result = await ipcRenderer.invoke('copy-text', { text })
        if (!result?.ok) throw new Error(result?.error || 'Windows rechazó el portapapeles.')
        if (button) {
            button.dataset.copyState = 'success'
            button.textContent = options.successLabel || 'Copiado'
        }
        showToast(options.successMessage || 'Información copiada al portapapeles.', 'success')
        return true
    } catch (error) {
        if (button) {
            button.dataset.copyState = 'error'
            button.textContent = 'Error al copiar'
        }
        showToast(error?.message || 'No se pudo copiar al portapapeles.', 'error')
        return false
    } finally {
        if (button) setTimeout(() => {
            button.dataset.copyState = ''
            button.textContent = originalLabel
        }, 1600)
    }
}

function getProjectStatus(project = {}, state = {}) {
    const rawStatus = String(project.status || '').toLowerCase()
    if (project.orphaned) {
        const unlocked = Boolean(project.ownerOverrideUnlocked || state.ownerOverrideUnlocked)
        return unlocked
            ? { mode: 'ready', label: 'Propietario', action: 'Jugar' }
            : { mode: 'orphaned', label: 'Retirada', action: 'Eliminar' }
    }
    if (project.maintenance || rawStatus === 'maintenance' || rawStatus === 'mantenimiento' || rawStatus === 'disabled') {
        return { mode: 'maintenance', label: 'No disponible', action: 'Mantenimiento' }
    }
    if (rawStatus === 'needs_curseforge_api' || project.requires_curseforge_api) return { mode: 'error', label: 'Pack incompleto', action: 'Reparar' }
    if (rawStatus === 'needs_config') return { mode: 'error', label: 'Configurar', action: 'Reparar' }
    if (state.error || rawStatus === 'error') return { mode: 'error', label: 'Reparar', action: 'Reparar' }
    if (state.installing) return { mode: 'installing', label: 'Instalando', action: 'Instalando' }
    if (state.isUpdateAvailable || project.isUpdateAvailable) return { mode: 'update', label: 'Actualizar', action: 'Actualizar' }
    if (state.isInstalled || project.isInstalled) return { mode: 'ready', label: 'Actualizado', action: 'Jugar' }
    return { mode: 'install', label: 'Sin instalar', action: 'Instalar' }
}

function syncHeroStatus(mode) {
    if (heroPanel) heroPanel.dataset.status = mode || 'idle'
    if (launchStatusText) launchStatusText.dataset.status = mode || 'idle'
}

function inferStatusMode(label) {
    const text = String(label || '').toLowerCase()
    if (text.includes('error') || text.includes('fall') || text.includes('no se pudo')) return 'error'
    if (text.includes('actualizacion') || text.includes('actualizar')) return 'update'
    if (text.includes('instalando') || text.includes('preparando') || text.includes('procesando')) return 'installing'
    if (text.includes('jugar') || text.includes('ejecucion') || text.includes('completada')) return 'ready'
    if (text.includes('restringido') || text.includes('clave')) return 'locked'
    if (text.includes('discord') || text.includes('comprobando')) return 'checking'
    return 'idle'
}
function titleCase(value) {
    const text = String(value || 'vanilla')
    return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatLoader(project) {
    const loader = titleCase(project?.loader || 'vanilla')
    return project?.loader_version ? `${loader} ${project.loader_version}` : loader
}

function isRestricted(project) {
    return Boolean(project?.requires_code || project?.codigo_acceso || project?.discord_role_id)
}

function cleanImageUrl(value) {
    let url = String(value || '').trim()
    if (url === '../56x56-Logo.png' || /^assets\/[a-z0-9_./-]+$/i.test(url)) return url
    if (url.startsWith('file://')) return url
    if (/^[a-zA-Z]:\\|^\\\\|^\//.test(url)) return 'file:///' + url.replace(/\\/g, '/').replace(/^\/+/, '')
    if (!url.startsWith('https://')) return ''
    if (url.includes('www.dropbox.com')) {
        url = url.replace('www.dropbox.com', 'dl.dropboxusercontent.com')
        if (!url.includes('dl=1')) url += url.includes('?') ? '&dl=1' : '?dl=1'
    }
    return url
}
function renderLogHistory() {
    const term = logSearchTerm.trim().toLowerCase()
    const lines = term ? logHistory.filter((line) => line.toLowerCase().includes(term)) : logHistory
    const pattern = term ? new RegExp(escapeRegExp(term), 'ig') : null
    consoleLog.innerHTML = lines.map((line) => {
        const safe = escapeHtml(line)
        return pattern ? safe.replace(pattern, (match) => `<mark>${match}</mark>`) : safe
    }).join('\n')
    if (logCount) logCount.innerText = `${lines.length} linea${lines.length === 1 ? '' : 's'}`
    consoleLog.scrollTop = consoleLog.scrollHeight
}

function setHeroImage(project) {
    if (!heroBackdrop) return
    const imageUrl = cleanImageUrl(project?.bg_image)
    heroBackdrop.style.backgroundImage = imageUrl ? `url("${imageUrl.replace(/"/g, '%22')}")` : ''
    heroBackdrop.classList.toggle('has-image', Boolean(imageUrl))
}

function setHeroAccess(label, state = 'locked') {
    if (!heroAccess) return
    heroAccess.innerText = label
    heroAccess.dataset.state = state
}

function setLaunchStatus(label, mode = '') {
    if (launchStatusText) launchStatusText.innerText = label
    syncHeroStatus(mode || inferStatusMode(label))
}

function renderHeroDetails(project, state = {}) {
    if (!heroDetails) return
    if (!project) {
        heroDetails.innerHTML = ''
        return
    }

    const status = getProjectStatus(project, state)
    const installedVersion = state.installedVersion || project.installedVersion || ''
    const projectVersion = state.projectVersion || project.projectVersion || project.project_version || '1.0.0'
    const installState = status.mode === 'update' && installedVersion
        ? `${installedVersion} -> ${projectVersion}`
        : status.label

    const chips = [
        [t('instance.project', 'Proyecto'), `v${projectVersion}`, 'version'],
        [t('instance.minecraft', 'Minecraft'), project.minecraft_version || '-', 'minecraft'],
        [t('instance.loader', 'Loader'), formatLoader(project), 'loader'],
        [t('instance.access', 'Acceso'), isRestricted(project) ? t('instance.private', 'Privado') : t('instance.public', 'Publico'), 'access'],
        [t('instance.state', 'Estado'), installState, status.mode]
    ]

    heroDetails.innerHTML = chips.map(([label, value, mode]) => `
        <div class="detail-chip" data-kind="${escapeHtml(mode)}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>
    `).join('')
}

function getProjectChangelog(project) {
    if (Array.isArray(project?.changelog)) return project.changelog.filter(Boolean).map(String)
    return String(project?.changelog || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
}

function renderChangelog(project) {
    if (!changelogVersion || !changelogList) return
    const changes = getProjectChangelog(project)
    changelogVersion.innerText = project ? `v${project.project_version || '1.0.0'}` : 'v--'
    changelogList.innerHTML = changes.length
        ? changes.map((change) => `<li>${escapeHtml(change)}</li>`).join('')
        : `<li>${escapeHtml(t('instance.noChanges', 'No hay cambios publicados para esta version.'))}</li>`
}

function renderTrailerAvailability(project) {
    if (!trailerButton) return
    trailerButton.style.display = String(project?.trailer_url || '').trim() ? 'inline-flex' : 'none'
}

function compareProjectVersions(a, b) {
    const left = String(a || '').split(/[^0-9]+/).filter(Boolean).map(Number)
    const right = String(b || '').split(/[^0-9]+/).filter(Boolean).map(Number)
    const length = Math.max(left.length, right.length)
    for (let index = 0; index < length; index += 1) {
        const difference = (left[index] || 0) - (right[index] || 0)
        if (difference) return difference
    }
    return 0
}

function getFilteredServers() {
    const filtered = currentServers.filter((server) => {
        const searchable = [server.name, server.description, server.minecraft_version, server.loader, server.loader_version, server.project_version, server.status, server.source]
            .join(' ').toLowerCase()
        if (catalogFilter && !searchable.includes(catalogFilter)) return false
        if (catalogAccessFilter !== 'all' && (catalogAccessFilter === 'private') !== isRestricted(server)) return false
        const status = getProjectStatus(server).mode
        if (catalogStateFilter === 'installed' && status !== 'ready') return false
        if (catalogStateFilter === 'updates' && status !== 'update') return false
        if (catalogStateFilter === 'missing' && status !== 'install') return false
        return true
    })

    if (catalogSort === 'name') return filtered.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), currentLanguage))
    if (catalogSort === 'version') return filtered.sort((a, b) => compareProjectVersions(b.project_version, a.project_version) || String(a.name || '').localeCompare(String(b.name || ''), currentLanguage))
    return filtered
}

function renderCatalogStats() {
    const total = currentServers.length
    const visible = getFilteredServers().length
    const count = document.getElementById('catalog-count')
    const hasFilters = Boolean(catalogFilter || catalogAccessFilter !== 'all' || catalogStateFilter !== 'all')
    if (count) count.innerText = hasFilters ? `${visible} de ${total}` : `${total} ${currentLanguage === 'en' ? 'active' : 'activos'}`
    const activeFilterCount = Number(catalogAccessFilter !== 'all') + Number(catalogStateFilter !== 'all')
    if (catalogFilterCount) {
        catalogFilterCount.innerText = String(activeFilterCount)
        catalogFilterCount.hidden = activeFilterCount === 0
    }
}

function drawSkinHead(canvas, image) {
    const context = canvas.getContext('2d')
    const size = canvas.width
    const scale = image.naturalWidth / 64
    context.clearRect(0, 0, size, size)
    context.imageSmoothingEnabled = false
    context.drawImage(image, 8 * scale, 8 * scale, 8 * scale, 8 * scale, 0, 0, size, size)
    if (image.naturalWidth >= 64) {
        context.drawImage(image, 40 * scale, 8 * scale, 8 * scale, 8 * scale, 0, 0, size, size)
    }
}

function renderSidebarHead(skinUrl) {
    const canvases = [sidebarSkinHead, titlebarSkinHead].filter(Boolean)
    const fallbacks = document.querySelectorAll('.fallback-profile-logo, .titlebar-fallback-logo')
    if (!canvases.length) return

    if (!skinUrl) {
        canvases.forEach((canvas) => { canvas.style.display = 'none' })
        fallbacks.forEach((fallback) => { fallback.style.display = 'block' })
        return
    }

    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
        canvases.forEach((canvas) => {
            drawSkinHead(canvas, image)
            canvas.style.display = 'block'
        })
        fallbacks.forEach((fallback) => { fallback.style.display = 'none' })
    }
    image.onerror = () => {
        canvases.forEach((canvas) => { canvas.style.display = 'none' })
        fallbacks.forEach((fallback) => { fallback.style.display = 'block' })
    }
    const separator = String(skinUrl).includes('?') ? '&' : '?'
    image.src = `${skinUrl}${separator}obsidian_refresh=${Date.now()}`
}
function paintAppearanceHead(canvas, skinUrl) {
    if (!canvas) return
    const context = canvas.getContext('2d')
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (!skinUrl) {
        context.fillStyle = '#17131f'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#7d718b'
        context.font = '700 28px sans-serif'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText('?', canvas.width / 2, canvas.height / 2)
        return
    }
    const image = new Image()
    if (!String(skinUrl).startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => drawSkinHead(canvas, image)
    image.onerror = () => paintAppearanceHead(canvas, '')
    image.src = skinUrl
}

function paintCapePreview(canvas, capeUrl) {
    if (!canvas || !capeUrl) return
    const context = canvas.getContext('2d')
    context.clearRect(0, 0, canvas.width, canvas.height)
    const image = new Image()
    if (!String(capeUrl).startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => {
        const scale = Math.max(1, image.naturalWidth / 64)
        context.imageSmoothingEnabled = false
        context.drawImage(image, 1 * scale, 1 * scale, 10 * scale, 16 * scale, 0, 0, canvas.width, canvas.height)
    }
    image.src = capeUrl
}
function appearanceSourceLabel(profile = {}) {
    const source = profile.skinSource || (profile.skinUrl ? 'microsoft' : 'default')
    if (source === 'local') return t('skin.local', 'Archivo local')
    if (source === 'microsoft') return t('skin.microsoft', 'Cuenta Microsoft')
    return t('skin.default', 'Predeterminada')
}

function paintSkinFigure(canvas, skinUrl, variant = 'classic') {
    if (!canvas || !skinUrl) return
    const context = canvas.getContext('2d')
    context.clearRect(0, 0, canvas.width, canvas.height)
    const image = new Image()
    if (!String(skinUrl).startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => {
        context.imageSmoothingEnabled = false
        const scale = Math.max(1, image.naturalWidth / 64)
        const slim = variant === 'slim'
        const armWidth = slim ? 3 : 4
        const unit = 3.7
        const center = canvas.width / 2
        const headSize = 8 * unit
        const torsoWidth = 8 * unit
        const torsoHeight = 12 * unit
        const limbWidth = armWidth * unit
        const legWidth = 4 * unit
        const top = 4
        const bodyTop = top + headSize
        const legTop = bodyTop + torsoHeight
        const torsoLeft = center - torsoWidth / 2
        const draw = (sx, sy, sw, sh, dx, dy, dw, dh) => context.drawImage(image, sx * scale, sy * scale, sw * scale, sh * scale, dx, dy, dw, dh)
        draw(8, 8, 8, 8, center - headSize / 2, top, headSize, headSize)
        draw(40, 8, 8, 8, center - headSize / 2, top, headSize, headSize)
        draw(20, 20, 8, 12, torsoLeft, bodyTop, torsoWidth, torsoHeight)
        draw(20, 36, 8, 12, torsoLeft, bodyTop, torsoWidth, torsoHeight)
        draw(44, 20, armWidth, 12, torsoLeft - limbWidth, bodyTop, limbWidth, torsoHeight)
        draw(44, 36, armWidth, 12, torsoLeft - limbWidth, bodyTop, limbWidth, torsoHeight)
        draw(36, 52, armWidth, 12, torsoLeft + torsoWidth, bodyTop, limbWidth, torsoHeight)
        draw(52, 52, armWidth, 12, torsoLeft + torsoWidth, bodyTop, limbWidth, torsoHeight)
        draw(4, 20, 4, 12, center - legWidth, legTop, legWidth, torsoHeight)
        draw(4, 36, 4, 12, center - legWidth, legTop, legWidth, torsoHeight)
        draw(20, 52, 4, 12, center, legTop, legWidth, torsoHeight)
        draw(4, 52, 4, 12, center, legTop, legWidth, torsoHeight)
    }
    image.src = skinUrl
}

function getActiveAppearanceSelection(profile = lastMinecraftProfile) {
    const safeProfile = profile || {}
    const skins = Array.isArray(safeProfile.skinLibrary) ? safeProfile.skinLibrary : []
    const capes = Array.isArray(safeProfile.availableCapes) ? safeProfile.availableCapes : []
    const activeCape = capes.find((cape) => cape.active)
    const activeSaved = skins.find((item) => item.id === safeProfile.activeSkinLibraryId)
    const activeDefault = DEFAULT_APPEARANCE_SKINS.find((item) => item.id === safeProfile.activeDefaultSkinId)
    const skin = activeSaved || activeDefault
    return {
        skinKind: activeSaved ? 'saved' : activeDefault ? 'default' : 'current',
        skinId: skin?.id || '',
        skinUrl: skin?.skinUrl || safeProfile.skinUrl || '',
        skinName: skin?.name || safeProfile.username || t('appearance.currentSkin', 'Skin actual'),
        skinVariant: skin?.variant || safeProfile.skinVariant || 'classic',
        capeId: activeCape?.id || '',
        capeUrl: activeCape?.url || '',
        capeName: activeCape?.alias || t('appearance.noCape', 'Sin capa')
    }
}

function normalizeAppearanceSelection(profile = lastMinecraftProfile) {
    const safeProfile = profile || {}
    const skins = Array.isArray(safeProfile.skinLibrary) ? safeProfile.skinLibrary : []
    const capes = Array.isArray(safeProfile.availableCapes) ? safeProfile.availableCapes : []
    if (!appearanceSelection) appearanceSelection = getActiveAppearanceSelection(safeProfile)
    if (appearanceSelection.skinKind === 'saved' && !skins.some((item) => item.id === appearanceSelection.skinId)) appearanceSelection = getActiveAppearanceSelection(safeProfile)
    if (appearanceSelection.skinKind === 'default' && !DEFAULT_APPEARANCE_SKINS.some((item) => item.id === appearanceSelection.skinId)) appearanceSelection = getActiveAppearanceSelection(safeProfile)
    if (appearanceSelection.capeId && !capes.some((cape) => cape.id === appearanceSelection.capeId)) {
        appearanceSelection.capeId = ''
        appearanceSelection.capeUrl = ''
        appearanceSelection.capeName = t('appearance.noCape', 'Sin capa')
    }
    return appearanceSelection
}

function renderAppearanceViewer(selection) {
    if (!appearanceViewer) return
    if (appearanceSkinViewer && typeof appearanceSkinViewer.dispose === 'function') {
        try { appearanceSkinViewer.dispose() } catch (err) {}
    }
    appearanceSkinViewer = null
    appearanceViewer.innerHTML = ''
    if (!selection?.skinUrl || !window.skinview3d?.SkinViewer) {
        appearanceViewer.innerHTML = '<span class="appearance-viewer-empty">SKIN</span>'
        return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 290
    canvas.height = 410
    appearanceViewer.appendChild(canvas)
    try {
        const animationMode = appearanceAnimationSelect?.value || localStorage.getItem('obsidian.appearanceAnimation') || 'idle'
        appearanceSkinViewer = new window.skinview3d.SkinViewer({
            canvas,
            width: 290,
            height: 410,
            skin: selection.skinUrl,
            cape: selection.capeUrl || undefined,
            enableControls: true,
            animation: createSkinAnimation(animationMode)
        })
        appearanceSkinViewer.fov = 42
        appearanceSkinViewer.zoom = selection.capeUrl ? 0.76 : 0.84
        appearanceSkinViewer.globalLight.intensity = 2.8
        appearanceSkinViewer.cameraLight.intensity = 0.6
        appearanceSkinViewer.autoRotate = false
        appearanceSkinViewer.controls.enablePan = false
        appearanceSkinViewer.controls.enableZoom = true
        appearanceSkinViewer.controls.rotateSpeed = 0.72
        appearanceSkinViewer.playerObject.rotation.y = selection.capeUrl ? -0.62 : -0.34
    } catch (err) {
        appearanceViewer.innerHTML = '<span class="appearance-viewer-empty">SKIN</span>'
    }
}

function renderAppearanceManager(profile = lastMinecraftProfile) {
    if (!appearanceModal || !skinLibraryGrid || !defaultSkinGrid || !capeLibraryGrid) return
    const safeProfile = profile || {}
    const skins = Array.isArray(safeProfile.skinLibrary) ? safeProfile.skinLibrary : []
    const capes = Array.isArray(safeProfile.availableCapes) ? safeProfile.availableCapes : []
    const activeCape = capes.find((cape) => cape.active)
    const isPremium = safeProfile.mode === 'premium' && safeProfile.premiumReady !== false
    const isBusy = Boolean(appearanceOperation.loading)
    const selection = normalizeAppearanceSelection(safeProfile)
    const activeSelection = getActiveAppearanceSelection(safeProfile)
    const activeSkinKey = activeSelection.skinKind + ':' + activeSelection.skinId
    const selectedSkinKey = selection.skinKind + ':' + selection.skinId
    const hasChanges = activeSkinKey !== selectedSkinKey || activeSelection.capeId !== selection.capeId || String(activeSelection.skinVariant || 'classic') !== String(selection.skinVariant || 'classic')

    if (appearanceCurrentName) appearanceCurrentName.innerText = safeProfile.username || 'PlayerTest'
    if (appearanceCurrentDetail) appearanceCurrentDetail.innerText = appearanceSourceLabel(safeProfile) + ' - ' + (activeCape?.alias || t('appearance.noCape', 'Sin capa'))
    if (appearancePreviewName) appearancePreviewName.innerText = selection.skinName || safeProfile.username || 'PlayerTest'
    if (appearancePreviewDetail) appearancePreviewDetail.innerText = (selection.skinVariant === 'slim' ? t('skin.slim', 'Delgado (Alex)') : t('skin.classic', 'Clasico (Steve)')) + ' - ' + (selection.capeName || t('appearance.noCape', 'Sin capa'))
    if (appearanceVariantSelect) appearanceVariantSelect.value = selection.skinVariant === 'slim' ? 'slim' : 'classic'
    if (appearanceAnimationSelect && !appearanceAnimationSelect.dataset.ready) {
        appearanceAnimationSelect.value = localStorage.getItem('obsidian.appearanceAnimation') || 'idle'
        appearanceAnimationSelect.dataset.ready = 'true'
    }
    if (appearanceApplyButton) {
        appearanceApplyButton.disabled = isBusy || !hasChanges
        appearanceApplyButton.innerText = isBusy ? t('appearance.applying', 'Aplicando cambios...') : t('appearance.applySelection', 'Aplicar seleccion')
    }

    paintAppearanceHead(appearanceCurrentHead, safeProfile.skinUrl || '')
    renderAppearanceViewer(selection)

    const activeSavedId = safeProfile.activeSkinLibraryId || ''
    const activeDefaultId = safeProfile.activeDefaultSkinId || ''
    const skinCards = []
    skinCards.push('<button class="skin-add-card" onclick="chooseLocalSkin()" ' + (isBusy ? 'disabled' : '') + '><span>+</span><strong>' + escapeHtml(t('appearance.addSkin', 'Agregar skin')) + '</strong><small>PNG 64x64 / 64x32</small></button>')
    if (safeProfile.skinUrl && !activeSavedId && !activeDefaultId) {
        const selected = selection.skinKind === 'current'
        skinCards.push('<article class="skin-library-card active readonly' + (selected ? ' selected' : '') + '"><button type="button" class="skin-card-select" onclick="previewCurrentAppearance()"><div class="skin-card-preview"><canvas width="92" height="128" data-current-skin="true"></canvas><span>' + escapeHtml(selected ? t('appearance.selected', 'Seleccionada') : t('appearance.activeLabel', 'Activa')) + '</span></div><div class="skin-card-copy"><strong>' + escapeHtml(t('appearance.currentSkin', 'Skin actual')) + '</strong><small>' + escapeHtml(appearanceSourceLabel(safeProfile)) + '</small></div></button></article>')
    }
    skins.forEach((item, index) => {
        const active = item.id === activeSavedId
        const selected = selection.skinKind === 'saved' && selection.skinId === item.id
        skinCards.push('<article class="skin-library-card' + (active ? ' active' : '') + (selected ? ' selected' : '') + '"><button type="button" class="skin-card-select" onclick="previewSavedAppearance(\'' + escapeHtml(item.id) + '\')" ' + (isBusy ? 'disabled' : '') + '><div class="skin-card-preview"><canvas width="92" height="128" data-skin-index="' + index + '"></canvas><span>' + escapeHtml(selected ? t('appearance.selected', 'Seleccionada') : active ? t('appearance.activeLabel', 'Activa') : t('appearance.preview', 'Vista previa')) + '</span></div><div class="skin-card-copy"><strong>' + escapeHtml(item.name || 'Skin') + '</strong><small>' + escapeHtml(item.variant === 'slim' ? t('skin.slim', 'Delgado (Alex)') : t('skin.classic', 'Clasico (Steve)')) + '</small></div></button><button type="button" class="skin-card-rename" data-skin-id="' + escapeHtml(item.id) + '" title="' + escapeHtml(t('appearance.rename', 'Renombrar')) + '" aria-label="' + escapeHtml(t('appearance.rename', 'Renombrar')) + '" onclick="renameSavedSkin(event, \'' + escapeHtml(item.id) + '\')" ' + (isBusy ? 'disabled' : '') + '>&#9998;</button><button type="button" class="skin-card-remove" title="' + escapeHtml(t('appearance.remove', 'Eliminar')) + '" onclick="removeSavedSkin(event, \'' + escapeHtml(item.id) + '\')" ' + (isBusy || active ? 'disabled' : '') + '>x</button></article>')
    })
    skinLibraryGrid.innerHTML = skinCards.join('')
    skinLibraryGrid.querySelectorAll('.skin-card-rename').forEach((button) => button.addEventListener('click', (event) => window.renameSavedSkin(event, button.dataset.skinId)))
    skinLibraryGrid.querySelectorAll('canvas[data-skin-index]').forEach((canvas) => {
        const item = skins[Number(canvas.dataset.skinIndex)]
        if (item) paintSkinFigure(canvas, item.skinUrl, item.variant)
    })
    paintSkinFigure(skinLibraryGrid.querySelector('canvas[data-current-skin]'), safeProfile.skinUrl || '', safeProfile.skinVariant || 'classic')

    defaultSkinGrid.innerHTML = DEFAULT_APPEARANCE_SKINS.map((item, index) => {
        const active = item.id === activeDefaultId
        const selected = selection.skinKind === 'default' && selection.skinId === item.id
        return '<article class="skin-library-card default-skin-card' + (active ? ' active' : '') + (selected ? ' selected' : '') + '"><button type="button" class="skin-card-select" onclick="previewDefaultAppearance(\'' + item.id + '\')" ' + (isBusy ? 'disabled' : '') + '><div class="skin-card-preview"><canvas width="92" height="128" data-default-skin-index="' + index + '"></canvas><span>' + escapeHtml(selected ? t('appearance.selected', 'Seleccionada') : active ? t('appearance.activeLabel', 'Activa') : t('appearance.preview', 'Vista previa')) + '</span></div><div class="skin-card-copy"><strong>' + item.name + '</strong><small>' + escapeHtml(item.variant === 'slim' ? t('skin.slim', 'Delgado (Alex)') : t('skin.classic', 'Clasico (Steve)')) + '</small></div></button></article>'
    }).join('')
    defaultSkinGrid.querySelectorAll('canvas[data-default-skin-index]').forEach((canvas) => {
        const item = DEFAULT_APPEARANCE_SKINS[Number(canvas.dataset.defaultSkinIndex)]
        if (item) paintSkinFigure(canvas, item.skinUrl, item.variant)
    })

    const capeCards = []
    const noCapeActive = !activeCape
    const noCapeSelected = !selection.capeId
    capeCards.push('<button class="cape-library-card no-cape' + (noCapeActive ? ' active' : '') + (noCapeSelected ? ' selected' : '') + '" onclick="previewAppearanceCape(\'\')" ' + (isBusy ? 'disabled' : '') + '><span class="cape-none-icon">x</span><div><strong>' + escapeHtml(t('appearance.noCape', 'Sin capa')) + '</strong><small>' + escapeHtml(noCapeSelected ? t('appearance.selected', 'Seleccionada') : noCapeActive ? t('appearance.activeLabel', 'Activa') : t('appearance.preview', 'Vista previa')) + '</small></div></button>')
    capes.forEach((cape, index) => {
        const selected = selection.capeId === cape.id
        capeCards.push('<button class="cape-library-card' + (cape.active ? ' active' : '') + (selected ? ' selected' : '') + '" onclick="previewAppearanceCape(\'' + escapeHtml(cape.id) + '\')" ' + (isBusy ? 'disabled' : '') + '><span class="cape-preview"><canvas width="70" height="112" data-cape-index="' + index + '"></canvas></span><div><strong>' + escapeHtml(cape.alias || 'Minecraft Cape') + '</strong><small>' + escapeHtml(selected ? t('appearance.selected', 'Seleccionada') : cape.active ? t('appearance.activeLabel', 'Activa') : t('appearance.preview', 'Vista previa')) + '</small></div></button>')
    })
    if (!isPremium) capeCards.push('<div class="appearance-empty"><strong>' + escapeHtml(t('appearance.microsoftRequired', 'Inicia sesion con Microsoft para administrar capas.')) + '</strong></div>')
    else if (!capes.length) capeCards.push('<div class="appearance-empty"><strong>' + escapeHtml(t('appearance.emptyCapes', 'No hay capas oficiales asociadas a esta cuenta.')) + '</strong></div>')
    capeLibraryGrid.innerHTML = capeCards.join('')
    capeLibraryGrid.querySelectorAll('canvas[data-cape-index]').forEach((canvas) => {
        const cape = capes[Number(canvas.dataset.capeIndex)]
        if (cape) paintCapePreview(canvas, cape.url)
    })
    if (appearanceStatus) appearanceStatus.innerText = isBusy ? t('appearance.applying', 'Aplicando cambios...') : hasChanges ? t('appearance.ready', 'Elige una apariencia para aplicarla.') : (currentLanguage === 'en' ? 'This appearance is active.' : 'Esta apariencia ya esta activa.')
}

window.openAppearanceManager = function() {
    appearanceSelection = null
    renderAppearanceManager(lastMinecraftProfile)
    appearanceModal?.classList.add('open')
    appearanceModal?.setAttribute('aria-hidden', 'false')
}
window.closeAppearanceManager = function() {
    if (appearanceOperation.loading) return
    appearanceModal?.classList.remove('open')
    appearanceModal?.setAttribute('aria-hidden', 'true')
    if (appearanceSkinViewer && typeof appearanceSkinViewer.dispose === 'function') {
        try { appearanceSkinViewer.dispose() } catch (err) {}
    }
    appearanceSkinViewer = null
}
window.refreshAppearanceProfile = function() {
    if (appearanceStatus) appearanceStatus.innerText = currentLanguage === 'en' ? 'Refreshing Microsoft profile...' : 'Actualizando perfil de Microsoft...'
    ipcRenderer.send(lastMinecraftProfile?.mode === 'premium' ? 'refresh-minecraft-profile' : 'get-minecraft-profile')
}
window.previewCurrentAppearance = function() {
    const active = getActiveAppearanceSelection(lastMinecraftProfile)
    appearanceSelection = { ...active, skinKind: 'current', skinId: '', skinUrl: lastMinecraftProfile.skinUrl || '', skinName: lastMinecraftProfile.username || t('appearance.currentSkin', 'Skin actual'), skinVariant: lastMinecraftProfile.skinVariant || 'classic' }
    renderAppearanceManager(lastMinecraftProfile)
}
window.previewSavedAppearance = function(id) {
    const item = (lastMinecraftProfile.skinLibrary || []).find((skin) => skin.id === id)
    if (!item) return
    const current = normalizeAppearanceSelection(lastMinecraftProfile)
    appearanceSelection = { ...current, skinKind: 'saved', skinId: item.id, skinUrl: item.skinUrl, skinName: item.name || 'Skin', skinVariant: item.variant || 'classic' }
    renderAppearanceManager(lastMinecraftProfile)
}
window.previewDefaultAppearance = function(id) {
    const item = DEFAULT_APPEARANCE_SKINS.find((skin) => skin.id === id)
    if (!item) return
    const current = normalizeAppearanceSelection(lastMinecraftProfile)
    appearanceSelection = { ...current, skinKind: 'default', skinId: item.id, skinUrl: item.skinUrl, skinName: item.name, skinVariant: item.variant }
    renderAppearanceManager(lastMinecraftProfile)
}
window.previewAppearanceCape = function(id) {
    const cape = (lastMinecraftProfile.availableCapes || []).find((item) => item.id === id)
    const current = normalizeAppearanceSelection(lastMinecraftProfile)
    appearanceSelection = { ...current, capeId: cape?.id || '', capeUrl: cape?.url || '', capeName: cape?.alias || t('appearance.noCape', 'Sin capa') }
    renderAppearanceManager(lastMinecraftProfile)
}
window.updateAppearanceVariant = function(variant) {
    const current = normalizeAppearanceSelection(lastMinecraftProfile)
    appearanceSelection = { ...current, skinVariant: variant === 'slim' ? 'slim' : 'classic' }
    renderAppearanceManager(lastMinecraftProfile)
}
window.updateAppearanceAnimation = function(mode) {
    localStorage.setItem('obsidian.appearanceAnimation', mode)
    if (appearanceSkinViewer) appearanceSkinViewer.animation = createSkinAnimation(mode)
}
window.applyAppearanceSelection = function() {
    if (appearanceOperation.loading || !appearanceSelection) return
    ipcRenderer.send('apply-appearance-selection', {
        skinKind: appearanceSelection.skinKind,
        skinId: appearanceSelection.skinId,
        skinVariant: appearanceSelection.skinVariant,
        capeId: appearanceSelection.capeId
    })
}
window.applySavedSkin = function(id) {
    if (appearanceOperation.loading) return
    ipcRenderer.send('apply-saved-skin', id)
}
window.renameSavedSkin = function(event, id) {
    event?.preventDefault()
    event?.stopPropagation()
    if (appearanceOperation.loading) return
    const item = (lastMinecraftProfile.skinLibrary || []).find((skin) => skin.id === id)
    if (!item) return
    const nextName = window.prompt(t('appearance.renamePrompt', 'Nuevo nombre para la skin:'), item.name || 'Skin')
    if (nextName === null) return
    const normalized = String(nextName).trim().slice(0, 48)
    if (!normalized || normalized === item.name) return
    item.name = normalized
    if (appearanceSelection?.skinKind === 'saved' && appearanceSelection.skinId === id) appearanceSelection.skinName = normalized
    if (appearanceModal?.classList.contains('open')) renderAppearanceManager(lastMinecraftProfile)
    ipcRenderer.send('rename-saved-skin', { id, name: normalized })
}
window.removeSavedSkin = function(event, id) {
    event?.stopPropagation()
    if (appearanceOperation.loading) return
    const message = currentLanguage === 'en' ? 'Remove this skin from the launcher library?' : 'Eliminar esta skin de la biblioteca del launcher?'
    if (window.confirm(message)) {
        if (appearanceSelection?.skinKind === 'saved' && appearanceSelection.skinId === id) appearanceSelection = null
        ipcRenderer.send('remove-saved-skin', id)
    }
}
window.setMinecraftCape = function(id) {
    if (appearanceOperation.loading || lastMinecraftProfile?.mode !== 'premium') return
    ipcRenderer.send('set-minecraft-cape', id || '')
}
function renderMicrosoftSyncStatus(profile = {}) {
    if (!microsoftSyncStatus) return
    const synced = profile.mode === 'premium' && profile.premiumReady !== false
    microsoftSyncStatus.dataset.state = synced ? 'synced' : 'offline'
    const title = currentLanguage === 'en'
        ? (synced ? 'Microsoft synced' : 'Microsoft not synced')
        : (synced ? 'Microsoft sincronizado' : 'Microsoft no sincronizado')
    const detail = currentLanguage === 'en'
        ? (synced ? 'Premium account ready to play.' : 'Sign in to use your premium account.')
        : (synced ? 'Cuenta premium lista para jugar.' : 'Inicia sesion para usar tu cuenta premium.')
    microsoftSyncStatus.innerHTML = `<span class="sync-dot"></span><div><strong>${escapeHtml(title)}</strong><small>${escapeHtml(detail)}</small></div>`
}

function renderSkinSource(profile = {}) {
    if (!skinSourceLabel) return
    const source = profile.skinSource || (profile.skinUrl ? 'microsoft' : 'default')
    const labels = {
        local: t('skin.local', 'Archivo local'),
        microsoft: t('skin.microsoft', 'Cuenta Microsoft'),
        default: t('skin.default', 'Predeterminada')
    }
    skinSourceLabel.innerText = labels[source] || labels.default
    skinSourceLabel.dataset.source = source
}

function renderProfileBadges(profile = {}) {
    if (!profileBadges) return
    const labels = currentLanguage === 'en'
        ? [profile.mode === 'premium' ? 'Premium' : 'Offline', profile.skinUrl ? 'Active skin' : 'Default skin', profile.capeUrl ? 'Cape detected' : 'No cape']
        : [profile.mode === 'premium' ? 'Premium' : 'Offline', profile.skinUrl ? 'Skin activa' : 'Skin por defecto', profile.capeUrl ? 'Capa detectada' : 'Sin capa']
    profileBadges.innerHTML = labels.map((label) => `<span>${escapeHtml(label)}</span>`).join('')
    renderMicrosoftSyncStatus(profile)
    renderSkinSource(profile)
}

function getMaintenanceMessage(project = selectedProject) {
    return project?.maintenance_message || remoteCatalogMessage?.message || (currentLanguage === 'en' ? 'Some features may be temporarily unavailable.' : 'Algunas funciones pueden no estar disponibles temporalmente.')
}

function renderProjectPreview(project) {
    selectedProject = project
    const status = getProjectStatus(project)
    heroTitle.innerText = project?.name || 'Selecciona una instancia'
    heroDesc.innerText = project
        ? `${project.description || 'Sin descripcion disponible.'}${status.mode === 'orphaned' ? '\nConservada únicamente para que puedas eliminar sus archivos locales.' : status.mode === 'maintenance' ? `\n${getMaintenanceMessage(project)}` : `\nProyecto v${project.project_version || '1.0.0'}`}`
        : 'Elige una instancia del catalogo para ver sus detalles.'
    setHeroImage(project)
    renderHeroDetails(project)
    renderChangelog(project)
    renderTrailerAvailability(project)
    renderAccessOptions(project)
    setHeroAccess(project?.orphaned ? 'Retirada del catálogo' : project && isRestricted(project) ? 'Acceso privado' : 'Acceso publico', project?.orphaned ? 'locked' : project && isRestricted(project) ? 'locked' : 'public')
    setLaunchStatus(project ? (status.mode === 'orphaned' ? 'Solo disponible para eliminar' : status.mode === 'maintenance' ? 'Instancia en mantenimiento' : 'Comprobando acceso') : 'Lista para seleccionar', status.mode === 'orphaned' ? 'locked' : status.mode === 'maintenance' ? 'maintenance' : 'checking')
    setAccessPendingButtonState(project, status)
    renderCatalogStats()
}

function renderAccessOptions(project) {
    const orphaned = Boolean(project?.orphaned)
    const hasCode = Boolean(project?.requires_code || project?.codigo_acceso)
    const hasRole = Boolean(project?.discord_role_id)
    if (accessCodeBox) accessCodeBox.hidden = orphaned || !hasCode
    if (accessRoleButton) {
        accessRoleButton.hidden = !orphaned && !hasRole
        accessRoleButton.innerText = orphaned ? 'Desbloqueo propietario' : 'Comprobar rol'
        accessRoleButton.onclick = orphaned ? () => window.unlockRemovedInstance(project.id) : () => window.recheckDiscordAccess()
    }
    if (accessHelp) {
        accessHelp.innerText = orphaned
            ? 'Esta instancia ya no existe en el catálogo. Puedes eliminarla; el propietario verificado puede desbloquearla temporalmente.'
            : !project
            ? 'Selecciona una instancia para comprobar su acceso.'
            : hasCode && hasRole
                ? 'Usa la clave privada o comprueba tu rol de Discord.'
                : hasRole
                    ? 'Vincula Discord y comprueba el rol requerido.'
                    : hasCode
                        ? 'Introduce la clave privada de esta instancia.'
                        : 'Esta instancia no requiere credenciales.'
    }
}

function requestProjectAccess(serverId, password = '', recheck = false) {
    if (!serverId) return
    const normalizedPassword = String(password || '')
    if (pendingAccess?.serverId === serverId && !normalizedPassword && !recheck) {
        setHeroAccess('Verificando acceso', 'checking')
        setLaunchStatus('Comprobando rol de Discord...')
        return
    }
    accessRequestId += 1
    pendingAccess = { serverId, requestId: accessRequestId }
    setHeroAccess('Verificando acceso', 'checking')
    setLaunchStatus('Comprobando rol de Discord...')
    const channel = recheck ? 'recheck-discord-access' : 'request-server-access'
    ipcRenderer.send(channel, { serverId, password: normalizedPassword, requestId: accessRequestId })
}

function finishAccessRequest(data = {}) {
    if (!isCurrentAccessResponse(data)) return false
    if (!data.requestId || pendingAccess?.requestId === Number(data.requestId)) pendingAccess = null
    return true
}

function isCurrentAccessResponse(data = {}) {
    if (data.requestId && Number(data.requestId) !== accessRequestId) return false
    if (data.serverId && String(data.serverId) !== String(targetServerId)) return false
    const responseProjectId = data.project?.id
    return !responseProjectId || String(responseProjectId) === String(targetServerId)
}

function renderMinecraftConfigSourceOptions() {
    const projects = currentServers.filter((project) => project && project.id && (!project.orphaned || project.ownerOverrideUnlocked))
    const options = projects.map((project) => '<option value="' + escapeHtml(project.id) + '">' + escapeHtml(project.name || project.id) + '</option>').join('')
    if (configTargetInstance) {
        configTargetInstance.innerHTML = options || '<option value="">Sin instancias</option>'
        configTargetInstance.value = selectedProject?.id || targetServerId || projects[0]?.id || ''
    }
    if (configSourceInstance) {
        configSourceInstance.innerHTML = options || '<option value="">Sin instancias</option>'
        const fallback = projects.find((project) => project.id !== (configTargetInstance?.value || targetServerId)) || projects[0]
        configSourceInstance.value = fallback?.id || ''
    }
}

function getConfigPresetGroups() {
    return Array.from(document.querySelectorAll('.config-preset-options input:checked')).map((node) => node.value)
}
function closeInstanceContextMenu() {
    if (!instanceContextMenu) return
    instanceContextMenu.classList.remove('open')
    instanceContextMenu.setAttribute('aria-hidden', 'true')
}

function openInstanceContextMenu(event, server) {
    if (!instanceContextMenu || !server) return
    event.preventDefault()
    event.stopPropagation()
    contextMenuProjectId = server.id
    const status = getProjectStatus(server)
    if (server.orphaned && !server.ownerOverrideUnlocked) {
        instanceContextMenu.innerHTML = '<button onclick="unlockRemovedInstance(contextMenuProjectId); closeInstanceContextMenu()">Desbloqueo propietario</button><button class="danger" onclick="eliminarInstancia(contextMenuProjectId); closeInstanceContextMenu()">Eliminar instalación</button>'
    } else {
        instanceContextMenu.innerHTML = '<button onclick="openSelectedInstanceFolder(contextMenuProjectId); closeInstanceContextMenu()">Carpeta</button><button onclick="openInstanceContent(contextMenuProjectId); closeInstanceContextMenu()">Contenido</button>' + (server.orphaned ? '<button onclick="changeOwnerOverrideKey(contextMenuProjectId); closeInstanceContextMenu()">Cambiar clave de propietario</button>' : '<button onclick="recheckProjectAccess(contextMenuProjectId); closeInstanceContextMenu()">Comprobar acceso</button>') + (['ready', 'update'].includes(status.mode) ? '<button class="danger" onclick="eliminarInstancia(contextMenuProjectId); closeInstanceContextMenu()">Eliminar instalacion</button>' : '')
    }
    instanceContextMenu.style.left = Math.min(event.clientX, window.innerWidth - 230) + 'px'
    instanceContextMenu.style.top = Math.min(event.clientY, window.innerHeight - 170) + 'px'
    instanceContextMenu.classList.add('open')
    instanceContextMenu.setAttribute('aria-hidden', 'false')
}

function getCardActionIcon(mode) {
    if (mode === 'ready') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>'
    if (mode === 'update') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 0 1 6.2 3.8L20 7v5h-5l1.8-1.8A5 5 0 1 0 17 15h2.2A7 7 0 1 1 12 5z"/></svg>'
    if (mode === 'maintenance' || mode === 'error') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v9h-2zm0 11h2v2h-2zM12 2l10 19H2z"/></svg>'
    if (mode === 'orphaned') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10l-1 13H8zm2-3h6l1 2H8z"/></svg>'
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v10l3.5-3.5 1.4 1.4-5.9 5.9-5.9-5.9 1.4-1.4L11 13zm-6 15h14v2H5z"/></svg>'
}

function selectCatalogProject(server, status, action = '') {
    pendingCardAction = action ? { projectId: server.id, action } : null
    targetServerId = server.id
    document.querySelectorAll('.card').forEach((item) => item.classList.toggle('active', item.dataset.serverId === server.id))
    renderProjectPreview(server)
    if (status.mode === 'orphaned') {
        pendingCardAction = null
        setHeroAccess('Retirada del catálogo', 'locked')
        setLaunchStatus('Solo disponible para eliminar', 'locked')
        setButtonState({ canDelete: Boolean(server.isInstalled) })
        return
    }
    if (status.mode === 'maintenance') {
        pendingCardAction = null
        setHeroAccess('No disponible', 'locked')
        setLaunchStatus('Instancia en mantenimiento', 'maintenance')
        setButtonState({ canDelete: Boolean(server.isInstalled) })
        showToast(getMaintenanceMessage(server), 'info')
        return
    }
    requestProjectAccess(server.id)
}

function renderServerCards() {
    const grid = document.getElementById('instance-grid')
    const servers = getFilteredServers()
    grid.innerHTML = ''

    if (!servers.length) {
        grid.innerHTML = `<div class="empty-state">${currentServers.length ? 'No hay coincidencias para esta busqueda.' : 'No hay instancias disponibles.'}</div>`
        renderCatalogStats()
        return
    }

    servers.forEach((server, index) => {
        const locked = isRestricted(server)
        const imageUrl = cleanImageUrl(server.bg_image)
        const status = getProjectStatus(server)
        const card = document.createElement('article')
        card.className = `card ${targetServerId === server.id ? 'active' : ''}`
        card.dataset.serverId = server.id
        card.dataset.status = status.mode
        card.style.animationDelay = `${Math.min(index * 35, 220)}ms`
        card.innerHTML = `
            <div class="card-media" style="${imageUrl ? `background-image:url('${escapeHtml(imageUrl)}')` : ''}">
                <span class="card-lock">${server.orphaned ? 'Retirada' : locked ? 'Privada' : 'Publica'}</span>
            </div>
            <div class="card-body">
                <div class="card-title">${escapeHtml(server.name)}</div>
                <div class="card-description">${escapeHtml(server.description || 'Sin descripcion disponible.')}</div>
                <div class="card-meta"><span>${escapeHtml(server.minecraft_version || '-')}</span><span class="dot"></span><span>${escapeHtml(titleCase(server.loader || 'vanilla'))}</span><span class="card-version">v${escapeHtml(server.project_version || '1.0.0')}</span></div>
                <div class="card-footer"><span class="card-state">${escapeHtml(status.label)}</span><span class="card-actions"><button class="card-quick-action" type="button" title="${escapeHtml(status.action)}" aria-label="${escapeHtml(status.action)}">${getCardActionIcon(status.mode)}</button><button class="card-more-action" type="button" title="Más opciones" aria-label="Más opciones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg></button></span></div>
            </div>
        `

        card.oncontextmenu = (event) => openInstanceContextMenu(event, server)
        card.querySelector('.card-quick-action')?.addEventListener('click', (event) => {
            event.stopPropagation()
            if (status.mode === 'orphaned') {
                selectCatalogProject(server, status)
                window.eliminarInstancia(server.id)
                return
            }
            const action = status.mode === 'ready' ? 'play' : ['install', 'update'].includes(status.mode) ? 'install' : ''
            selectCatalogProject(server, status, action)
        })
        card.querySelector('.card-more-action')?.addEventListener('click', (event) => {
            event.stopPropagation()
            openInstanceContextMenu(event, server)
        })

        card.onclick = () => selectCatalogProject(server, status)
        grid.appendChild(card)
    })

    renderCatalogStats()
}

function createSkinAnimation(mode) {
    if (!window.skinview3d) return null
    const animations = {
        idle: window.skinview3d.IdleAnimation,
        walk: window.skinview3d.WalkingAnimation,
        run: window.skinview3d.RunningAnimation,
        wave: window.skinview3d.WaveAnimation,
        fly: window.skinview3d.FlyingAnimation
    }
    const Animation = animations[mode]
    if (!Animation) return null
    const animation = new Animation()
    animation.speed = mode === 'run' ? 0.85 : mode === 'walk' ? 0.75 : 0.65
    if (mode === 'walk' && 'headBobbing' in animation) animation.headBobbing = true
    return animation
}

function closeIntro() {
    if (!introOverlay) return
    introOverlay.classList.add('hidden')
    introOverlay.setAttribute('aria-hidden', 'true')
    if (introVideo) { introVideo.pause(); introVideo.currentTime = 0 }
}

function initIntro() {
    if (!introOverlay || !introVideo) return
    introOverlay.setAttribute('aria-hidden', 'false')
    introVideo.volume = 0.08
    introVideo.addEventListener('ended', closeIntro)
    introSkip?.addEventListener('click', closeIntro)
    introOverlay.addEventListener('dblclick', closeIntro)
    introStart?.addEventListener('click', async () => {
        introOverlay.classList.remove('needs-start')
        try { await introVideo.play() } catch (err) { closeIntro() }
    })
    introVideo.play().catch(() => introOverlay.classList.add('needs-start'))
}

function setAccessPendingButtonState(project = selectedProject, status = getProjectStatus(project)) {
    if (project?.orphaned && !project.ownerOverrideUnlocked) {
        setButtonState({ canDelete: Boolean(project.isInstalled) })
        return
    }
    setButtonState({
        canDelete: Boolean(project?.isInstalled),
        canInstall: ['install', 'update'].includes(status.mode),
        canPlay: status.mode === 'ready',
        installLabel: status.mode === 'update' ? 'Actualizar' : 'Instalar',
        actionsDisabled: true
    })
}

function setPrimaryGameButtonState(button, { visible = false, running = false, disabled = false } = {}) {
    if (!button) return
    button.style.display = visible ? 'inline-flex' : 'none'
    button.disabled = disabled
    button.dataset.mode = running ? 'stop' : 'play'
    button.classList.toggle('is-stop', running)
    button.setAttribute('aria-label', running ? 'Parar Minecraft' : 'Jugar')
    button.title = running ? 'Parar Minecraft' : 'Jugar'
    const icon = button.querySelector('svg')
    if (icon) icon.innerHTML = running ? '<path d="M6 6h12v12H6z"/>' : '<path d="m8 5 11 7-11 7z"/>'
    const label = button.querySelector('span')
    if (label) {
        label.dataset.i18n = running ? 'action.stop' : 'action.play'
        label.innerText = running ? t('action.stop', 'Parar') : t('action.play', 'Jugar')
    }
}

function setButtonState({ canInstall = false, canPlay = false, canStop = false, canDelete = false, installLabel = 'Instalar', actionsDisabled = false } = {}) {
    const installButton = document.querySelector('.btn.install')
    const playButton = document.querySelector('.btn.play')
    const deleteButton = document.querySelector('.btn.delete-instance')
    installButtonLabel = installLabel
    if (installButton) {
        installButton.style.display = canInstall ? 'inline-flex' : 'none'
        installButton.disabled = !canInstall || actionsDisabled
        const label = installButton.querySelector('span')
        if (label) label.innerText = installLabel
        else installButton.innerText = installLabel
        installButton.dataset.action = installLabel.toLowerCase()
    }
    setPrimaryGameButtonState(playButton, { visible: canPlay || canStop, running: canStop, disabled: canStop ? false : (!canPlay || actionsDisabled) })
    if (deleteButton) {
        deleteButton.style.display = canDelete ? 'inline-flex' : 'none'
        deleteButton.disabled = !canDelete || actionsDisabled
    }
}

function renderSkinPreview(skinUrl, capeUrl = '', animationMode = 'walk') {
    if (skinViewer && typeof skinViewer.dispose === 'function') { try { skinViewer.dispose() } catch (err) {} }
    skinViewer = null
    skinPreview.style.backgroundImage = ''
    skinPreview.innerHTML = ''

    if (!skinUrl) { skinPreview.classList.remove('has-skin-model'); skinPreview.innerText = 'SKIN'; return }
    skinPreview.classList.add('has-skin-model')
    const canvas = document.createElement('canvas')
    canvas.className = 'skin-viewer'
    canvas.width = 300
    canvas.height = 330
    skinPreview.appendChild(canvas)

    if (!window.skinview3d?.SkinViewer) { skinPreview.classList.remove('has-skin-model'); skinPreview.innerText = 'SKIN'; return }
    try {
        skinViewer = new window.skinview3d.SkinViewer({ canvas, width: 300, height: 330, skin: skinUrl, cape: capeUrl || undefined, enableControls: true, animation: createSkinAnimation(animationMode) })
        skinViewer.fov = 44
        skinViewer.zoom = capeUrl ? 0.82 : 0.9
        skinViewer.globalLight.intensity = 2.8
        skinViewer.cameraLight.intensity = 0.55
        skinViewer.autoRotate = false
        skinViewer.controls.enablePan = false
        skinViewer.controls.enableZoom = true
        skinViewer.controls.rotateSpeed = 0.75
        skinViewer.controls.zoomSpeed = 0.7
        skinViewer.playerObject.rotation.y = -0.38
    } catch (err) { skinPreview.classList.remove('has-skin-model'); skinPreview.innerText = 'SKIN' }
}


function getLocalImportOptions() {
    return {
        name: document.getElementById('local-pack-name')?.value || '',
        minecraft_version: document.getElementById('local-minecraft-version')?.value || '',
        loader: document.getElementById('local-loader')?.value || '',
        loader_version: document.getElementById('local-loader-version')?.value || ''
    }
}

function localProjectStatus(project) {
    if (project.requires_curseforge_api || project.status === 'needs_curseforge_api') return { label: 'Pack incompleto', mode: 'error' }
    const needsConfig = project.status === 'needs_config' || !project.minecraft_version || (!project.loader && project.loader !== 'vanilla') || (project.loader && project.loader !== 'vanilla' && !project.loader_version)
    if (needsConfig) return { label: 'Configurar', mode: 'warn' }
    if (project.isInstalled) return { label: 'Local instalado', mode: 'ready' }
    return { label: 'Local', mode: 'local' }
}

function renderLocalInstances(projects = localProjects) {
    if (!localGrid) return
    const entries = Array.isArray(projects) ? projects : []
    renderLocalEditor()
    if (localCount) localCount.innerText = entries.length + (entries.length === 1 ? ' local' : ' locales')
    if (!entries.length) {
        localGrid.innerHTML = '<div class="local-empty"><strong>Suelta tu primer modpack</strong><span>Tambien puedes usar el boton Elegir archivo.</span></div>'
        return
    }
    localGrid.innerHTML = entries.map((project) => {
        const imageUrl = cleanImageUrl(project.bg_image || project.local_image_path)
        const selected = targetServerId === project.id ? ' active' : ''
        const loader = project.loader ? titleCase(project.loader) : 'Configurar'
        const status = localProjectStatus(project)
        return '<article class="local-item visual' + selected + '" data-local-id="' + escapeHtml(project.id) + '">' +
            '<button class="local-remove" title="Quitar local" onclick="removeLocalProject(event, this.closest(\'.local-item\').dataset.localId)">x</button>' +
            '<div class="local-thumb" style="' + (imageUrl ? 'background-image:url(\'' + escapeHtml(imageUrl) + '\')' : '') + '"><span>Local</span><b>' + escapeHtml(project.local_pack_type || 'zip') + '</b></div>' +
            '<div class="local-info"><strong>' + escapeHtml(project.name || 'Modpack local') + '</strong><p>' + escapeHtml(project.description || 'Importado localmente') + '</p><div><span>' + escapeHtml(project.minecraft_version || 'Sin version') + '</span><span>' + escapeHtml(loader) + '</span><b class="' + status.mode + '">' + status.label + '</b></div></div>' +
            '</article>'
    }).join('')
    localGrid.querySelectorAll('.local-item').forEach((card) => {
        card.addEventListener('click', () => previewLocalProject(card.dataset.localId))
    })
}

function previewLocalProject(projectId) {
    const project = currentServers.find((server) => server.id === projectId) || localProjects.find((server) => server.id === projectId)
    if (!project) return
    targetServerId = project.id
    selectedProject = project
    renderProjectPreview(project)
    renderLocalInstances()
    renderLocalEditor(project)
    if (project.local) ipcRenderer.send('get-local-content', { projectId: project.id })
    renderServerCards()
    requestProjectAccess(project.id)
}

function getSelectedLocalProject() {
    if (selectedProject?.local) return selectedProject
    if (!targetServerId) return null
    return localProjects.find((project) => project.id === targetServerId) || currentServers.find((project) => project.id === targetServerId && project.local) || null
}

function renderLocalEditor(project = getSelectedLocalProject()) {
    const localProject = project?.local ? project : null
    if (localEditorEmpty) localEditorEmpty.hidden = Boolean(localProject)
    if (localEditorBody) localEditorBody.hidden = !localProject
    if (!localProject) return
    if (localEditName) localEditName.value = localProject.name || ''
    if (localEditDescription) localEditDescription.value = localProject.description || ''
    if (localEditMinecraft) localEditMinecraft.value = localProject.minecraft_version || ''
    if (localEditLoader) localEditLoader.value = localProject.loader || 'fabric'
    if (localEditLoaderVersion) localEditLoaderVersion.value = localProject.loader_version || localProject.fabric_version || ''
}

function formatBytes(value) {
    const size = Number(value || 0)
    if (size >= 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + ' MB'
    if (size >= 1024) return Math.round(size / 1024) + ' KB'
    return size + ' B'
}

function getProjectById(projectId) {
    return currentServers.find((project) => String(project.id) === String(projectId)) || localProjects.find((project) => String(project.id) === String(projectId)) || null
}

function getSelectedContentProject() {
    return getProjectById(currentContentProjectId) || selectedProject || getProjectById(targetServerId)
}

function getContentGroupLabel(kind) {
    const labels = {
        mods: 'Mods',
        resourcepacks: currentLanguage === 'en' ? 'Resource packs' : 'Texturas',
        shaders: 'Shaders',
        config: 'Config'
    }
    return labels[kind] || kind
}

function getContentIcon(file, kind) {
    if (kind === 'mods') return 'JAR'
    if (kind === 'resourcepacks') return 'RP'
    if (kind === 'shaders') return 'FX'
    if (/\.(toml)$/i.test(file.name)) return 'TOML'
    if (/\.(json)$/i.test(file.name)) return 'JSON'
    return 'CFG'
}

function renderContentGroups(target, content = {}) {
    if (!target) return
    const groups = ['mods', 'resourcepacks', 'shaders', 'config']
    if (!groups.includes(currentContentTab)) currentContentTab = 'mods'
    if (instanceContentTabs) {
        instanceContentTabs.querySelectorAll('button').forEach((button) => {
            const kind = button.dataset.tab
            const count = Array.isArray(content[kind]) ? content[kind].length : 0
            button.classList.toggle('active', kind === currentContentTab)
            const badge = button.querySelector('b')
            if (badge) badge.innerText = String(count)
        })
    }
    const files = (Array.isArray(content[currentContentTab]) ? content[currentContentTab] : [])
        .filter((file) => !contentSearchTerm || String(file.name || '').toLowerCase().includes(contentSearchTerm))
    if (!files.length) {
        target.innerHTML = '<div class="content-empty wide">' + (contentSearchTerm ? (currentLanguage === 'en' ? 'No files match your search.' : 'No hay archivos con esa busqueda.') : (currentLanguage === 'en' ? 'Nothing here yet.' : 'Nada instalado aqui.')) + '</div>'
        return
    }
    target.innerHTML = files.map((file) => {
        const disabled = Boolean(file.disabled)
        const toggleLabel = disabled ? t('content.enable', 'Activar') : t('content.disable', 'Desactivar')
        const toggleButton = currentContentTab === 'config' ? '' : '<button class="content-toggle" data-action="toggle" data-kind="' + escapeHtml(currentContentTab) + '" data-file="' + escapeHtml(file.name) + '">' + escapeHtml(toggleLabel) + '</button>'
        return '<article class="content-file-row ' + (disabled ? 'disabled' : '') + '"><span class="content-file-icon">' + escapeHtml(getContentIcon(file, currentContentTab)) + '</span><div class="content-file-main"><strong>' + escapeHtml(file.name) + '</strong><small>' + escapeHtml(formatBytes(file.size)) + (disabled ? ' - disabled' : '') + '</small></div><div class="content-file-actions">' + toggleButton + '<button class="content-remove" data-action="delete" data-kind="' + escapeHtml(currentContentTab) + '" data-file="' + escapeHtml(file.name) + '">' + escapeHtml(t('content.remove', 'Eliminar')) + '</button></div></article>'
    }).join('')
    target.querySelectorAll('[data-action="toggle"]').forEach((button) => button.addEventListener('click', () => window.toggleInstanceContentFile(button.dataset.kind, button.dataset.file)))
    target.querySelectorAll('[data-action="delete"]').forEach((button) => button.addEventListener('click', () => window.deleteInstanceContentFile(button.dataset.kind, button.dataset.file)))
}

window.setInstanceContentTab = function(kind) {
    currentContentTab = ['mods', 'resourcepacks', 'shaders', 'config'].includes(kind) ? kind : 'mods'
    renderInstanceContent(currentInstanceContent)
}

window.filterInstanceContent = function(value) {
    contentSearchTerm = String(value || '').trim().toLowerCase()
    renderInstanceContent(currentInstanceContent)
}

function renderLocalContent(content = currentLocalContent) {
    currentLocalContent = content || {}
    renderContentGroups(localContentList, currentLocalContent)
}

function renderInstanceContent(content = currentInstanceContent) {
    currentInstanceContent = content || {}
    renderContentGroups(instanceContentList, currentInstanceContent)
}

window.openInstanceContent = function(projectId = '') {
    const project = projectId ? getProjectById(projectId) : (selectedProject || getProjectById(targetServerId))
    if (!project) return showToast(currentLanguage === 'en' ? 'Choose an instance first.' : 'Selecciona una instancia primero.', 'error')
    currentContentProjectId = project.id
    if (instanceContentTitle) instanceContentTitle.innerText = project.name || 'Contenido'
    if (instanceContentSubtitle) instanceContentSubtitle.innerText = (currentLanguage === 'en' ? 'Managing files for ' : 'Administrando archivos de ') + (project.name || project.id)
    instanceContentModal?.classList.add('open')
    instanceContentModal?.setAttribute('aria-hidden', 'false')
    ipcRenderer.send('get-instance-content', { projectId: project.id })
}

window.closeInstanceContent = function() {
    instanceContentModal?.classList.remove('open')
    instanceContentModal?.setAttribute('aria-hidden', 'true')
}

window.refreshInstanceContent = function() {
    const project = getSelectedContentProject()
    if (!project) return showToast(currentLanguage === 'en' ? 'Choose an instance first.' : 'Selecciona una instancia primero.', 'error')
    ipcRenderer.send('get-instance-content', { projectId: project.id })
}

window.toggleInstanceContentFile = function(kind, fileName) {
    const project = getSelectedContentProject()
    if (!project) return showToast(currentLanguage === 'en' ? 'Choose an instance first.' : 'Selecciona una instancia primero.', 'error')
    ipcRenderer.send('toggle-instance-content-file', { projectId: project.id, kind, fileName })
}

window.deleteInstanceContentFile = function(kind, fileName) {
    const project = getSelectedContentProject()
    if (!project) return showToast(currentLanguage === 'en' ? 'Choose an instance first.' : 'Selecciona una instancia primero.', 'error')
    if (!window.confirm((currentLanguage === 'en' ? 'Remove ' : 'Quitar ') + '"' + fileName + '"?')) return
    ipcRenderer.send('delete-instance-content-file', { projectId: project.id, kind, fileName })
}

window.addInstanceContent = function(kind) {
    const project = getSelectedContentProject()
    if (!project) return showToast(currentLanguage === 'en' ? 'Choose an instance first.' : 'Selecciona una instancia primero.', 'error')
    ipcRenderer.send('choose-instance-assets', { projectId: project.id, kind })
}

window.refreshLocalContent = function() {
    const project = getSelectedLocalProject()
    if (!project) return showToast('Selecciona una instancia local primero.', 'error')
    ipcRenderer.send('get-local-content', { projectId: project.id })
}

window.deleteLocalContentFile = function(kind, fileName) {
    const project = getSelectedLocalProject()
    if (!project) return showToast('Selecciona una instancia local primero.', 'error')
    if (!window.confirm('Quitar "' + fileName + '" de esta instancia?')) return
    ipcRenderer.send('delete-local-content-file', { projectId: project.id, kind, fileName })
}

function updateLocalProjectInMemory(project) {
    if (!project?.id) return
    localProjects = [project, ...localProjects.filter((item) => item.id !== project.id)]
    currentServers = currentServers.map((item) => item.id === project.id ? { ...item, ...project } : item)
    if (!currentServers.some((item) => item.id === project.id)) currentServers.push(project)
    if (targetServerId === project.id || selectedProject?.id === project.id) selectedProject = { ...(selectedProject || {}), ...project }
}

window.saveLocalEditor = function() {
    const project = getSelectedLocalProject()
    if (!project) return showToast('Selecciona una instancia local primero.', 'error')
    ipcRenderer.send('update-local-instance', {
        projectId: project.id,
        updates: {
            name: localEditName?.value || '',
            description: localEditDescription?.value || '',
            minecraft_version: localEditMinecraft?.value || '',
            loader: localEditLoader?.value || '',
            loader_version: localEditLoaderVersion?.value || ''
        }
    })
}

window.addLocalAssets = function(kind) {
    const project = getSelectedLocalProject()
    if (!project) return showToast('Selecciona una instancia local primero.', 'error')
    ipcRenderer.send('choose-local-assets', { projectId: project.id, kind })
}

window.importMinecraftConfigFromInstance = function() {
    const targetProjectId = configTargetInstance?.value || targetServerId
    const sourceProjectId = configSourceInstance?.value || ''
    if (!targetProjectId || !sourceProjectId) return showToast('Selecciona origen y destino.', 'error')
    if (targetProjectId === sourceProjectId) return showToast('El origen y destino deben ser distintos.', 'error')
    ipcRenderer.send('import-minecraft-config-preset', { mode: 'instance', targetProjectId, sourceProjectId, groups: getConfigPresetGroups() })
}

window.importMinecraftConfigFromPack = function() {
    const targetProjectId = configTargetInstance?.value || targetServerId
    if (!targetProjectId) return showToast('Selecciona una instancia destino.', 'error')
    ipcRenderer.send('import-minecraft-config-preset', { mode: 'pack', targetProjectId, groups: getConfigPresetGroups() })
}

window.searchModrinth = function() {
    const projectType = modrinthType?.value || 'mod'
    const project = getSelectedLocalProject()
    const options = getLocalImportOptions()
    const minecraftVersion = project?.minecraft_version || options.minecraft_version
    const loader = project?.loader || options.loader
    if (projectType !== 'modpack') {
        if (!project) return showToast('Selecciona una instancia local primero.', 'error')
        if (!minecraftVersion || (!loader && loader !== 'vanilla')) return showToast('Configura Minecraft y loader antes de buscar.', 'error')
    }
    const query = modrinthQuery?.value || ''
    if (!query.trim()) return showToast('Escribe un nombre para buscar en Modrinth.', 'error')
    const copy = projectType === 'modpack' ? 'Buscando modpacks publicos.' : 'Filtrando por tu version y loader.'
    if (modrinthResults) modrinthResults.innerHTML = '<div class="local-empty"><strong>Buscando...</strong><span>' + copy + '</span></div>'
    ipcRenderer.send('modrinth-search', {
        projectId: project?.id || '',
        query,
        projectType,
        minecraft_version: minecraftVersion,
        loader
    })
}

function renderModrinthResults(items = [], error = '') {
    if (!modrinthResults) return
    lastModrinthResults = Array.isArray(items) ? items : []
    if (error) {
        modrinthResults.innerHTML = '<div class="local-empty error"><strong>No se pudo buscar</strong><span>' + escapeHtml(error) + '</span></div>'
        return
    }
    if (!items.length) {
        modrinthResults.innerHTML = '<div class="local-empty"><strong>Sin resultados</strong><span>Prueba otro nombre o revisa version/loader.</span></div>'
        return
    }
    modrinthResults.innerHTML = items.map((item) => {
        const type = item.project_type || 'mod'
        const action = type === 'modpack' ? 'Importar' : 'Instalar'
        return '<article class="modrinth-result ' + escapeHtml(type) + '"><span class="modrinth-icon" style="' + (item.icon_url ? 'background-image:url(\'' + escapeHtml(item.icon_url) + '\')' : '') + '"></span><div><strong>' + escapeHtml(item.title || item.slug) + '</strong><p>' + escapeHtml(item.description || 'Proyecto de Modrinth') + '</p><small>' + escapeHtml(type) + ' - ' + Number(item.downloads || 0).toLocaleString() + ' descargas</small></div><button class="btn-secondary modrinth-install" data-slug="' + escapeHtml(item.slug || item.project_id) + '" data-title="' + escapeHtml(item.title || item.slug) + '" data-type="' + escapeHtml(type) + '">' + action + '</button></article>'
    }).join('')
    modrinthResults.querySelectorAll('.modrinth-install').forEach((button) => {
        button.addEventListener('click', () => {
            const projectType = button.dataset.type || 'mod'
            const item = lastModrinthResults.find((result) => (result.slug || result.project_id) === button.dataset.slug) || {}
            button.disabled = true
            button.innerText = projectType === 'modpack' ? 'Importando...' : 'Instalando...'
            if (projectType === 'modpack') {
                const project = getSelectedLocalProject()
                const options = getLocalImportOptions()
                ipcRenderer.send('modrinth-install-modpack', {
                    slug: button.dataset.slug,
                    title: button.dataset.title,
                    description: item.description || '',
                    icon_url: item.icon_url || '',
                    minecraft_version: project?.minecraft_version || options.minecraft_version,
                    loader: project?.loader || options.loader
                })
                return
            }
            const project = getSelectedLocalProject()
            if (!project) {
                button.disabled = false
                button.innerText = 'Instalar'
                return showToast('Selecciona una instancia local primero.', 'error')
            }
            ipcRenderer.send('modrinth-install-project', { projectId: project.id, slug: button.dataset.slug, title: button.dataset.title, projectType })
        })
    })
}

function renderLobbyInstances() {
    if (!lobbyInstanceStrip) return
    const projects = currentServers.length ? currentServers : localProjects
    if (!projects.length) {
        lobbyInstanceStrip.innerHTML = '<div class="empty-state">No hay instancias para compartir.</div>'
        return
    }
    lobbyInstanceStrip.innerHTML = projects.map((project) => {
        const imageUrl = cleanImageUrl(project.bg_image || project.local_image_path)
        const active = lobbyState.sharedProject?.id === project.id ? ' active' : ''
        const source = project.local ? 'Local' : 'Remota'
        return '<button class="lobby-instance-card' + active + '" data-project-id="' + escapeHtml(project.id) + '" onclick="shareProjectToLobby(this.dataset.projectId)">' +
            '<span class="lobby-instance-art" style="' + (imageUrl ? 'background-image:url(\'' + escapeHtml(imageUrl) + '\')' : '') + '"></span>' +
            '<strong>' + escapeHtml(project.name) + '</strong><small>' + escapeHtml(source + ' - ' + (project.minecraft_version || '-') + ' - ' + titleCase(project.loader || 'vanilla')) + '</small>' +
            '</button>'
    }).join('')
}

function renderLobby() {
    if (lobbyCode) lobbyCode.innerText = lobbyState.code
    if (lobbyShare) {
        const imageUrl = cleanImageUrl(lobbyState.sharedProject?.bg_image || lobbyState.sharedProject?.local_image_path)
        lobbyShare.innerHTML = lobbyState.sharedProject
            ? '<div class="lobby-shared-art" style="' + (imageUrl ? 'background-image:url(\'' + escapeHtml(imageUrl) + '\')' : '') + '"></div><div><span>Instancia compartida</span><strong>' + escapeHtml(lobbyState.sharedProject.name) + '</strong><small>' + escapeHtml((lobbyState.sharedProject.minecraft_version || '-') + ' - ' + titleCase(lobbyState.sharedProject.loader || 'vanilla')) + '</small></div>'
            : '<div><span>Sin instancia</span><strong>Elige un proyecto</strong><small>El host decide que instancia se prepara para todos.</small></div>'
    }
    if (lobbyMembers) {
        const displayName = minecraftName?.innerText || sidebarProfileName?.innerText || 'Tu jugador'
        lobbyMembers.innerHTML = '<div class="lobby-member"><span class="member-dot"></span><div><strong>' + escapeHtml(displayName) + '</strong><small>Host local</small></div><b class="' + (lobbyState.ready ? 'ready' : '') + '">' + (lobbyState.ready ? 'Listo' : 'Esperando') + '</b></div><div class="lobby-member ghost"><span class="member-dot muted"></span><div><strong>Invitado pendiente</strong><small>Codigo o link de invitacion</small></div><b>Offline</b></div>'
    }
    if (lobbyReadyButton) lobbyReadyButton.innerText = lobbyState.ready ? 'No listo' : 'Listo'
    renderLobbyInstances()
}

window.importLocalPack = function() {
    showToast('Selecciona un archivo .mrpack o .zip local.')
    ipcRenderer.send('import-local-pack', getLocalImportOptions())
}

window.createLocalInstance = function() {
    const options = getLocalImportOptions()
    if (!options.name) options.name = 'Nueva instancia local'
    ipcRenderer.send('create-local-instance', options)
}

window.importLocalPackFiles = function(filePaths) {
    const paths = Array.isArray(filePaths) ? filePaths.filter(Boolean) : []
    if (!paths.length) return showToast('No se pudo leer la ruta del archivo arrastrado.', 'error')
    ipcRenderer.send('import-local-pack-files', { filePaths: paths, options: getLocalImportOptions() })
}

window.refreshLocalInstances = function() {
    ipcRenderer.send('get-local-instances')
    showToast('Actualizando instancias locales...')
}

window.selectLocalProject = function(projectId) { previewLocalProject(projectId) }

window.removeLocalProject = function(event, projectId) {
    event?.stopPropagation()
    const project = localProjects.find((item) => item.id === projectId)
    if (!project) return
    if (!window.confirm('Quitar "' + project.name + '" de Local?\n\nEsto borra el pack importado guardado por el launcher, pero no toca tu ZIP original.')) return
    ipcRenderer.send('delete-local-instance', projectId)
}

window.createLocalLobby = function() {
    lobbyState.code = 'OBS-' + Math.random().toString(36).slice(2, 7).toUpperCase()
    lobbyState.ready = false
    renderLobby()
    showToast('Lobby local creado.')
}

window.shareProjectToLobby = function(projectId) {
    const project = currentServers.find((server) => server.id === projectId) || localProjects.find((server) => server.id === projectId)
    if (!project) return
    lobbyState.sharedProject = project
    selectedProject = project
    targetServerId = project.id
    renderLobby()
    showToast('Instancia enviada al lobby.')
}

window.shareSelectedToLobby = function() {
    if (!selectedProject) return showToast('Selecciona una instancia primero.', 'info')
    window.shareProjectToLobby(selectedProject.id)
}

window.copyLobbyCode = function() { return copyTextSafely(lobbyState.code, { successMessage: 'Código de lobby copiado.' }) }
window.copyLobbyLink = function() { return copyTextSafely('obsidian://lobby/' + encodeURIComponent(lobbyState.code), { successMessage: 'Link de lobby copiado. Funciona en equipos con el launcher instalado.' }) }
window.toggleLobbyReady = function() { lobbyState.ready = !lobbyState.ready; renderLobby() }

window.switchTab = function(tabId) {
    const requestedTab = ['home', 'news', 'account', 'social', 'settings'].includes(tabId) ? tabId : 'home'
    document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.remove('active'))
    document.querySelectorAll('.tab-view').forEach((view) => view.classList.remove('active'))
    document.getElementById(`tab-${requestedTab}`)?.classList.add('active')
    document.getElementById(`view-${requestedTab}`)?.classList.add('active')
    if (requestedTab === 'settings') {
        ipcRenderer.send('request-diagnostic-report')
        ipcRenderer.send('request-backend-readiness')
    }
    if (requestedTab === 'social') ipcRenderer.send('request-social-state')
}
window.openSupport = function() { ipcRenderer.send('open-external-url', SUPPORT_URL) }
window.openCommunityDiscord = function() { ipcRenderer.send('open-external-url', BUG_DISCORD_URL) }
window.focusAccountLanguage = function() {
    window.switchTab('settings')
    const languageCard = document.querySelector('#view-settings .language-card')
    languageCard?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    languageCard?.classList.add('attention')
    setTimeout(() => languageCard?.classList.remove('attention'), 1200)
}
window.openAnnouncement = function(id) {
    const item = announcements[id]
    if (!item || !announcementModal) return
    activeAnnouncement = item
    announcementDate.innerText = item.date
    announcementLabel.innerText = item.label
    if (announcementImage) {
        const relatedProject = item.action?.type === 'project' ? currentServers.find((project) => project.id === item.action.value) : null
        const imageUrl = cleanImageUrl(item.image || relatedProject?.announcement_image || relatedProject?.bg_image)
        announcementImage.hidden = !imageUrl
        announcementImage.src = imageUrl
        announcementImage.alt = imageUrl ? item.title : ''
    }
    announcementTitle.innerText = item.title
    announcementBody.innerText = item.body
    announcementAction.innerText = item.actionLabel
    announcementAction.style.display = item.action ? 'inline-flex' : 'none'
    announcementModal.classList.add('open')
    announcementModal.setAttribute('aria-hidden', 'false')
}
window.closeAnnouncement = function() {
    if (!announcementModal) return
    announcementModal.classList.remove('open')
    announcementModal.setAttribute('aria-hidden', 'true')
}
window.runAnnouncementAction = function() {
    const action = activeAnnouncement?.action
    if (!action) return
    window.closeAnnouncement()
    if (action.type === 'project') window.selectProjectById(action.value)
    if (action.type === 'tab') window.switchTab(action.value)
    if (action.type === 'versions') window.checkVersions()
    if (action.type === 'external') ipcRenderer.send('open-external-url', action.value)
}
window.activateAnnouncement = function(event, id) {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        window.openAnnouncement(id)
    }
}
window.selectProjectById = function(projectId) {
    const project = currentServers.find((server) => server.id === projectId)
    if (!project) return
    targetServerId = project.id
    window.switchTab('home')
    renderProjectPreview(project)
    renderServerCards()
    requestProjectAccess(project.id)
}
window.openTrailer = function() {
    const url = String(selectedProject?.trailer_url || '').trim()
    if (!url) return showToast('Esta instancia no tiene trailer configurado.', 'info')
    currentTrailerUrl = url
    ipcRenderer.send('open-external-url', url)
    showToast(currentLanguage === 'en' ? 'Opening trailer in your browser.' : 'Abriendo trailer en tu navegador.')
}
window.openTrailerExternal = function() {
    if (currentTrailerUrl) ipcRenderer.send('open-external-url', currentTrailerUrl)
}
window.closeTrailer = function() {
    if (!trailerModal || !trailerMedia) return
    trailerModal.classList.remove('open')
    trailerModal.setAttribute('aria-hidden', 'true')
    trailerMedia.innerHTML = ''
}
window.filterCatalog = function(value) { catalogFilter = String(value || '').trim().toLowerCase(); renderServerCards() }
window.filterCatalogAccess = function(value) { catalogAccessFilter = ['public', 'private'].includes(value) ? value : 'all'; renderServerCards() }
window.filterCatalogState = function(value) { catalogStateFilter = ['installed', 'updates', 'missing'].includes(value) ? value : 'all'; renderServerCards() }
window.sortCatalog = function(value) { catalogSort = ['name', 'version'].includes(value) ? value : 'featured'; renderServerCards() }
window.toggleCatalogFilters = function(target = 'filters') {
    if (!catalogFilterDrawer) return
    const open = !catalogFilterDrawer.classList.contains('open')
    catalogFilterDrawer.classList.toggle('open', open)
    catalogFilterDrawer.setAttribute('aria-hidden', String(!open))
    document.querySelectorAll('.catalog-tool-button').forEach((button) => button.setAttribute('aria-expanded', String(open)))
    if (open) setTimeout(() => document.getElementById(target === 'sort' ? 'catalog-sort' : 'catalog-access-filter')?.focus(), 180)
}
window.closeCatalogFilters = function() {
    catalogFilterDrawer?.classList.remove('open')
    catalogFilterDrawer?.setAttribute('aria-hidden', 'true')
    document.querySelectorAll('.catalog-tool-button').forEach((button) => button.setAttribute('aria-expanded', 'false'))
}
window.minimize = function() { ipcRenderer.send('minimize-app') }
window.toggleMaximize = function() { ipcRenderer.send('toggle-maximize-app') }
window.closeApp = function() { ipcRenderer.send('close-app') }
window.openConsoleWindow = function() {
    consoleModal?.classList.add('open')
    consoleModal?.setAttribute('aria-hidden', 'false')
    if (toggleLogBtn) toggleLogBtn.innerText = t('console.close', 'Cerrar')
    setTimeout(() => logSearchInput?.focus(), 80)
}
window.closeConsoleWindow = function() {
    consoleModal?.classList.remove('open')
    consoleModal?.setAttribute('aria-hidden', 'true')
    if (toggleLogBtn) toggleLogBtn.innerText = t('console.open', 'Abrir')
}
window.toggleLogPanel = function() {
    if (consoleModal?.classList.contains('open')) window.closeConsoleWindow()
    else window.openConsoleWindow()
}
function openLogPanel() {
    if (logCount) logCount.classList.add('pulse')
    setTimeout(() => logCount?.classList.remove('pulse'), 450)
}
window.copyLogContent = async function() {
    const content = logHistory.join('\n')
    await copyTextSafely(content, {
        button: copyLogBtn,
        successMessage: currentLanguage === 'en' ? 'Console copied.' : 'Consola copiada.'
    })
}
window.clearLogContent = function() {
    logHistory.splice(0, logHistory.length, 'Consola limpiada.')
    logSearchTerm = ''
    if (logSearchInput) logSearchInput.value = ''
    renderLogHistory()
    showToast(currentLanguage === 'en' ? 'Console cleared.' : 'Consola limpiada.')
}
window.searchLogContent = function(value) {
    logSearchTerm = String(value || '')
    renderLogHistory()
}
window.updateSkinAnimation = function(mode) { localStorage.setItem('obsidian.skinAnimation', mode); if (skinViewer) skinViewer.animation = createSkinAnimation(mode) }
window.enviarCodigo = function() { if (!targetServerId) return; openLogPanel(); requestProjectAccess(targetServerId, document.getElementById('code-input').value) }
window.refreshCatalog = async function(options = {}) {
    const button = document.getElementById('catalog-refresh-button')
    if (button?.disabled) return null
    if (!options.quiet) setLaunchStatus('Actualizando catálogo', 'checking')
    if (button) { button.disabled = true; button.classList.add('is-loading') }
    try {
        const result = await ipcRenderer.invoke('refresh-catalog-now')
        if (!result?.ok) throw new Error('Appwrite no respondió y no existe una caché verificada disponible.')
        if (!options.quiet) showToast(`Catálogo actualizado: ${Number(result.projects || 0)} proyectos y ${Number(result.news || 0)} noticias.`, 'success')
        return result
    } catch (error) {
        showToast(error.message || 'No se pudo actualizar el catálogo.', 'error')
        return null
    } finally {
        if (button) { button.disabled = false; button.classList.remove('is-loading') }
    }
}

function formatDownloadBytes(bytes = 0) {
    const value = Number(bytes) || 0
    if (value >= 1024 * 1024 * 1024) return (value / 1024 / 1024 / 1024).toFixed(2) + ' GB'
    if (value >= 1024 * 1024) return (value / 1024 / 1024).toFixed(1) + ' MB'
    if (value >= 1024) return (value / 1024).toFixed(1) + ' KB'
    return Math.round(value) + ' B'
}

function localizeStatusText(value) {
    const text = String(value || '')
    if (currentLanguage !== 'en') return text
    const exact = {
        'Java': 'Java',
        'Versión de Minecraft': 'Minecraft version',
        'Cargador de mods': 'Mod loader',
        'Memoria asignada': 'Allocated memory',
        'Instalación': 'Installation',
        'Catálogo': 'Catalog',
        'Cuenta Microsoft': 'Microsoft account',
        'Acceso privado': 'Private access',
        'Conectado': 'Connected',
        'Listo': 'Ready',
        'Lista': 'Ready',
        'Todavía no instalada': 'Not installed yet',
        'Modo offline': 'Offline mode',
        'Pendiente de comprobar': 'Pending check',
        'Falta configurar': 'Not configured',
        'No se pudo sincronizar': 'Could not sync',
        'Conexión Appwrite': 'Appwrite connection',
        'Esquema local': 'Local schema',
        'Obsidian API': 'Obsidian API',
        'Tareas automáticas': 'Automated jobs',
        'Privilegios': 'Privileges',
        'Archivos': 'Files',
        'Servicios conectados': 'Services connected'
    }
    if (exact[text]) return exact[text]
    return text
        .replace(/^Selecciona una instancia$/, 'Select an instance')
        .replace(/^Necesita Java /, 'Requires Java ')
        .replace(/ GB \(correcto\)$/, ' GB (correct)')
        .replace(/ GB; usa al menos 4 GB$/, ' GB; use at least 4 GB')
        .replace(/^Última comprobación:/, 'Last check:')
}

function renderDiagnosticReport(data = {}) {
    lastDiagnosticData = data
    lastDiagnosticReport = data.report || ''
    if (!diagnosticGrid) return
    const rows = Array.isArray(data.rows) ? data.rows : []
    if (diagnosticSummary) {
        const ok = rows.filter((row) => row.state === 'ok').length
        const attention = rows.length - ok
        diagnosticSummary.innerHTML = '<span><b>' + ok + '</b> ' + escapeHtml(t('diagnostic.correct', 'correctas')) + '</span><span data-state="' + (attention ? 'warn' : 'ok') + '"><b>' + attention + '</b> ' + escapeHtml(t('diagnostic.review', 'por revisar')) + '</span><small>' + escapeHtml(data.hardware ? (currentLanguage === 'en' ? 'PC and services ready to copy' : 'Equipo y servicios listos para copiar') : t('diagnostic.collecting', 'Recopilando especificaciones...')) + '</small>'
    }
    diagnosticGrid.innerHTML = rows.length
        ? rows.map((row) => {
            const state = row.state === 'ok' ? 'ok' : row.state === 'error' ? 'error' : 'warn'
            const icon = state === 'ok' ? '✓' : state === 'error' ? '×' : '!'
            return '<div class="diagnostic-row" data-state="' + state + '"><i class="diagnostic-state-icon" aria-hidden="true">' + icon + '</i><strong>' + escapeHtml(localizeStatusText(row.key)) + '</strong><span>' + escapeHtml(localizeStatusText(row.value)) + '</span></div>'
        }).join('')
        : '<div class="diagnostic-empty">' + escapeHtml(currentLanguage === 'en' ? 'No diagnostic information is available.' : 'No hay diagnóstico disponible.') + '</div>'
}

function renderBackendReadiness(data = {}) {
    lastBackendReadiness = data
    const state = ['online', 'offline', 'error'].includes(data.state) ? data.state : 'error'
    const badgeLabels = currentLanguage === 'en' ? { online: 'Connected', offline: 'Offline', error: 'Review' } : { online: 'Conectado', offline: 'Sin conexión', error: 'Revisar' }
    if (backendReadinessBadge) {
        backendReadinessBadge.dataset.state = state
        const label = backendReadinessBadge.querySelector('b')
        if (label) label.innerText = badgeLabels[state]
    }
    if (backendReadinessTitle) backendReadinessTitle.innerText = localizeStatusText(data.title || (currentLanguage === 'en' ? 'Status unavailable' : 'Estado no disponible'))
    if (backendReadinessCopy) backendReadinessCopy.innerText = localizeStatusText(data.description || (currentLanguage === 'en' ? 'No remote connection was made.' : 'No se realizó ninguna conexión remota.'))
    if (backendReadinessUpdated) {
        const date = new Date(data.checked_at || '')
        backendReadinessUpdated.innerText = Number.isNaN(date.getTime())
            ? (currentLanguage === 'en' ? 'Last check: unavailable' : 'Última comprobación: no disponible')
            : (currentLanguage === 'en' ? 'Last check: ' : 'Última comprobación: ') + date.toLocaleString(currentLanguage === 'en' ? 'en-US' : 'es-MX')
    }
    if (!backendReadinessGrid) return
    const rows = Array.isArray(data.rows) ? data.rows : []
    backendReadinessGrid.innerHTML = rows.length
        ? rows.map((row) => {
            const rowState = row.state === 'ok' ? 'ok' : row.state === 'error' ? 'error' : 'warn'
            const icon = rowState === 'ok' ? '✓' : rowState === 'error' ? '×' : '!'
            return '<div class="backend-readiness-row" data-state="' + rowState + '"><i aria-hidden="true">' + icon + '</i><span><strong>' + escapeHtml(localizeStatusText(row.key)) + '</strong><small>' + escapeHtml(localizeStatusText(row.value)) + '</small></span></div>'
        }).join('')
        : '<div class="diagnostic-empty">' + escapeHtml(currentLanguage === 'en' ? 'No readiness data is available.' : 'No hay datos de preparación disponibles.') + '</div>'
}

window.refreshBackendReadiness = function() {
    if (backendReadinessBadge) {
        backendReadinessBadge.dataset.state = 'loading'
        const label = backendReadinessBadge.querySelector('b')
        if (label) label.innerText = 'Comprobando'
    }
    ipcRenderer.send('request-backend-readiness')
}

window.copyDiagnosticReport = async function() {
    if (!lastDiagnosticReport) ipcRenderer.send('request-diagnostic-report')
    const started = Date.now()
    while (!lastDiagnosticReport && Date.now() - started < 2500) await new Promise((resolve) => setTimeout(resolve, 50))
    if (!lastDiagnosticReport) return showToast('El diagnóstico aún se está generando.', 'info')
    const button = document.getElementById('copy-diagnostic-button')
    return copyTextSafely(lastDiagnosticReport, {
        button,
        successLabel: 'Informe copiado',
        successMessage: 'Informe de soporte y especificaciones copiado.'
    })
}

window.toggleSupportPanel = function(panel) {
    const card = panel === 'backend'
        ? document.querySelector('.backend-readiness-card')
        : document.querySelector('.diagnostic-card')
    const button = document.getElementById(panel === 'backend' ? 'toggle-backend-details' : 'toggle-diagnostic-details')
    if (!card) return
    const expanded = card.classList.toggle('expanded')
    button?.setAttribute('aria-expanded', String(expanded))
    if (button) button.textContent = expanded ? 'Ocultar detalles' : 'Ver detalles'
}

function socialInitials(name) {
    return String(name || '?').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

function socialProfileName(item = {}) {
    const profile = item.user || item.peer || item
    return profile.minecraftName || profile.minecraft_name || profile.name || profile.username || 'Jugador'
}

function socialItemId(item = {}) {
    const value = String(item.id || item.userId || item.user_id || '')
    return /^[a-zA-Z0-9._-]{1,64}$/.test(value) ? value : ''
}

function socialEmpty(title, copy) {
    return '<div class="social-empty"><i aria-hidden="true">◇</i><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(copy) + '</span></div>'
}

function socialAvatar(profile = {}, name = 'Jugador', size = '') {
    const skinUrl = String(profile.skinUrl || profile.skin_url || '')
    const safeSkin = /^https:\/\//i.test(skinUrl) ? skinUrl : ''
    const presence = ['online', 'away', 'busy', 'playing'].includes(profile.presence) ? profile.presence : 'offline'
    return '<div class="social-avatar' + (size ? ' ' + size : '') + '"><b>' + escapeHtml(socialInitials(name)) + '</b>' + (safeSkin ? '<span class="social-skin-head"><img src="' + escapeHtml(safeSkin) + '" alt="" onerror="this.parentElement.hidden=true"></span>' : '') + '<i data-presence="' + presence + '"></i></div>'
}

function socialUserRow(item = {}, actions = '') {
    const id = socialItemId(item)
    const name = socialProfileName(item)
    const profile = item.user || item.peer || item
    const presence = ['online', 'away', 'busy', 'playing'].includes(profile.presence) ? profile.presence : 'offline'
    const activity = profile.activity || (presence === 'playing' ? 'Jugando Minecraft' : presence === 'online' ? 'En línea' : 'Desconectado')
    return '<article class="social-user-row" data-user-id="' + escapeHtml(id) + '">' + socialAvatar({ ...profile, presence }, name) + '<button class="social-user-main" onclick="selectSocialUser(\'' + escapeHtml(id) + '\')"><strong>' + escapeHtml(name) + '</strong><small>' + escapeHtml(activity) + '</small></button><div class="social-row-actions">' + actions + '</div></article>'
}

function renderSocialDetail() {
    if (!socialDetail) return
    if (activeSocialView === 'messages') {
        const active = socialState.activeConversation || null
        const messages = active?.messages || []
        const ownId = socialState.profile?.id || ''
        const messageHtml = messages.length ? messages.map((message) => '<article class="social-message ' + (message.sender_id === ownId ? 'mine' : 'theirs') + '"><p>' + escapeHtml(message.content) + '</p><span>' + escapeHtml(message.status || 'sent') + ' · ' + escapeHtml(message.created_at || '') + '</span></article>').join('') : socialEmpty(active ? 'Aún no hay mensajes' : 'Selecciona una conversación', socialState.available ? 'El historial se actualiza al abrir el chat.' : 'Inicia sesión con Minecraft para conectar el chat.')
        const canSend = Boolean(socialState.capabilities?.chat && active?.conversationId)
        socialDetail.innerHTML = '<div class="social-chat-shell"><header><div><span>Chat privado</span><strong>' + escapeHtml(active?.title || (active ? 'Conversación activa' : 'Selecciona un amigo')) + '</strong></div><span class="social-encryption-note">Solo amigos</span></header><div class="social-chat-messages">' + messageHtml + '</div><form class="social-compose" onsubmit="sendSocialMessage(event)"><input id="social-message-input" maxlength="2000" placeholder="Escribe un mensaje..." ' + (canSend ? '' : 'disabled') + '><button class="btn-secondary primary" ' + (canSend ? '' : 'disabled') + '>Enviar</button></form></div>'
        return
    }
    const allUsers = [...(socialState.friends || []), ...(socialState.searchResults || []), ...(socialState.blockedUsers || [])]
    const item = allUsers.find((candidate) => String(candidate.id || candidate.userId || candidate.user_id) === selectedSocialTarget)
    if (!item) {
        socialDetail.innerHTML = socialState.available
            ? '<div class="social-quick-start"><span>Obsidian Social</span><h3>Tu comunidad Minecraft</h3><p>Encuentra jugadores verificados, gestiona solicitudes y abre chats privados solo con tus amigos.</p><div><button class="btn-secondary primary" onclick="setSocialView(\'search\')">Buscar jugadores</button><button class="btn-secondary" onclick="setSocialView(\'requests\')">Ver solicitudes</button></div></div>'
            : socialEmpty('Social requiere Minecraft', 'Inicia sesión con Microsoft para crear tu perfil verificado y sincronizar tus contactos.')
        return
    }
    const name = socialProfileName(item)
    socialDetail.innerHTML = '<div class="social-profile-detail"><div class="social-profile-hero">' + socialAvatar(item, name, 'large') + '<div><span>Perfil de Minecraft</span><h3>' + escapeHtml(name) + '</h3><p>' + escapeHtml(item.activity || 'Sin actividad pública') + '</p></div></div><div class="social-profile-actions"><button class="btn-secondary primary" onclick="openSocialConversation(\'' + escapeHtml(selectedSocialTarget) + '\')">Mensaje</button><button class="btn-secondary" onclick="runSocialAction(\'user.block\', \'' + escapeHtml(selectedSocialTarget) + '\')">Bloquear</button></div></div>'
}

function renderSocialState(data = socialState) {
    socialState = { ...socialState, ...data, capabilities: { ...(data.capabilities || {}) } }
    const notices = Array.isArray(socialState.notifications) ? socialState.notifications.length : 0
    const incoming = Array.isArray(socialState.incomingRequests) ? socialState.incomingRequests.length : 0
    if (socialNotificationCount) {
        socialNotificationCount.textContent = String(notices + incoming)
        socialNotificationCount.hidden = notices + incoming === 0
    }
    if (socialNavCount) {
        socialNavCount.textContent = String(notices + incoming)
        socialNavCount.hidden = notices + incoming === 0
    }
    if (socialStatus) {
        socialStatus.dataset.state = socialState.available ? 'online' : 'prepared'
        socialStatus.innerHTML = socialState.available
            ? '<i></i><span><b>Social conectado</b><small>Presencia y amigos sincronizados</small></span>'
            : '<i></i><span><b>Social sin conexión</b><small>' + escapeHtml(socialState.reason === 'minecraft_required' ? 'Vincula una cuenta Microsoft verificada' : (socialState.message || 'No se pudo conectar con Appwrite')) + '</small></span>'
    }
    if (socialPresenceSelect) {
        socialPresenceSelect.value = ['online', 'away', 'busy', 'offline'].includes(socialState.presence) ? socialState.presence : 'offline'
        socialPresenceSelect.disabled = !socialState.capabilities?.presence
        socialPresenceSelect.title = socialPresenceSelect.disabled ? 'La presencia se habilitará al conectar el backend social.' : ''
    }
    document.querySelectorAll('[data-social-view]').forEach((button) => button.classList.toggle('active', button.dataset.socialView === activeSocialView))
    if (!socialList) return
    let content = ''
    if (activeSocialView === 'friends') {
        const items = socialState.friends || []
        content = items.length ? items.map((item) => socialUserRow(item, '<button title="Mensaje" onclick="openSocialConversation(\'' + socialItemId(item) + '\')">↗</button>')).join('') : socialEmpty('Aún no hay amigos', socialState.available ? 'Busca perfiles de Minecraft y envía tu primera solicitud.' : 'Conecta una cuenta de Minecraft para sincronizar tus amigos.')
    } else if (activeSocialView === 'requests') {
        const incomingItems = (socialState.incomingRequests || []).map((item) => socialUserRow(item, '<button title="Aceptar" onclick="runSocialAction(\'request.accept\', \'' + socialItemId(item) + '\')">✓</button><button title="Rechazar" onclick="runSocialAction(\'request.reject\', \'' + socialItemId(item) + '\')">×</button>'))
        const outgoingItems = (socialState.outgoingRequests || []).map((item) => socialUserRow(item, '<button title="Cancelar" onclick="runSocialAction(\'request.cancel\', \'' + socialItemId(item) + '\')">×</button>'))
        content = [...incomingItems, ...outgoingItems].join('') || socialEmpty('Sin solicitudes pendientes', 'Las solicitudes recibidas y enviadas aparecerán aquí.')
    } else if (activeSocialView === 'search') {
        const items = socialState.searchResults || []
        content = items.length ? items.map((item) => socialUserRow(item, '<button title="Enviar solicitud" onclick="runSocialAction(\'request.send\', \'' + socialItemId(item) + '\')">＋</button>')).join('') : socialEmpty('Busca por nombre de Minecraft', 'Escribe al menos 3 caracteres para encontrar perfiles verificados.')
    } else if (activeSocialView === 'blocked') {
        const items = socialState.blockedUsers || []
        content = items.length ? items.map((item) => socialUserRow(item, '<button title="Desbloquear" onclick="runSocialAction(\'user.unblock\', \'' + socialItemId(item) + '\')">↺</button>')).join('') : socialEmpty('No hay usuarios bloqueados', 'Los perfiles bloqueados se administrarán desde este apartado.')
    } else if (activeSocialView === 'activity') {
        const items = socialState.notifications || []
        content = items.length ? items.map((item) => '<article class="social-activity-row"><i>•</i><div><strong>' + escapeHtml(item.title || item.type || 'Actividad social') + '</strong><span>' + escapeHtml(item.message || item.body || '') + '</span><small>' + escapeHtml(item.created_at || '') + '</small></div></article>').join('') : socialEmpty('Sin actividad reciente', 'Las solicitudes, mensajes y novedades sociales aparecerán aquí.')
    } else {
        const items = socialState.conversations || []
        content = items.length ? items.map((item) => '<article class="social-user-row">' + socialAvatar(item.peer || item, socialProfileName(item)) + '<button class="social-user-main" onclick="openExistingSocialConversation(\'' + escapeHtml(item.id || '') + '\')"><strong>' + escapeHtml(socialProfileName(item)) + '</strong><small>' + escapeHtml(item.lastMessage?.content || 'Sin mensajes') + '</small></button><div class="social-row-actions"><button title="Abrir chat" onclick="openExistingSocialConversation(\'' + escapeHtml(item.id || '') + '\')">↗</button></div></article>').join('') : socialEmpty('Sin conversaciones', 'El chat privado está disponible únicamente entre amigos.')
    }
    socialList.innerHTML = content
    renderSocialDetail()
}

window.setSocialView = function(view) {
    if (!['friends', 'requests', 'search', 'messages', 'activity', 'blocked'].includes(view)) return
    activeSocialView = view
    if (view !== 'messages') selectedSocialTarget = ''
    renderSocialState(socialState)
    if (view === 'search') setTimeout(() => socialSearchInput?.focus(), 50)
}

window.selectSocialUser = function(userId) {
    selectedSocialTarget = String(userId || '')
    renderSocialDetail()
}

window.runSocialAction = function(type, targetId = '', extra = {}) {
    const requestId = 'social-' + Date.now() + '-' + (++socialRequestSequence)
    ipcRenderer.send('social-action', { type, targetId, requestId, ...extra })
    return requestId
}

window.searchSocialUsers = function(event) {
    event?.preventDefault()
    const query = String(socialSearchInput?.value || '').trim()
    if (query.length < 3) return showToast('Escribe al menos 3 caracteres para buscar.', 'info')
    window.runSocialAction('users.search', '', { query })
}

window.updateSocialPresence = function(presence) {
    window.runSocialAction('presence.update', '', { presence })
}

window.openSocialConversation = function(userId) {
    selectedSocialTarget = String(userId || '')
    activeSocialView = 'messages'
    socialState.activeConversation = null
    renderSocialState(socialState)
    window.runSocialAction('conversation.open', selectedSocialTarget)
}

window.openExistingSocialConversation = function(conversationId) {
    const cached = (socialState.conversations || []).find((item) => String(item.id) === String(conversationId))
    if (!cached?.peer?.id) return showToast('No se pudo identificar al participante.', 'error')
    window.openSocialConversation(cached.peer.id)
}

window.sendSocialMessage = function(event) {
    event?.preventDefault()
    const input = document.getElementById('social-message-input')
    const message = String(input?.value || '').trim()
    if (!message) return
    const conversationId = socialState.activeConversation?.conversationId
    if (!conversationId) return showToast('Selecciona una conversación válida.', 'info')
    window.runSocialAction('message.send', conversationId, { message })
}

// Código histórico de Obsidian Control conservado únicamente como referencia local.
// No se registra, muestra ni ejecuta desde el Launcher.
if (false) {
function adminEmpty(title, copy = '') {
    return '<div class="admin-empty"><strong>' + escapeHtml(title) + '</strong>' + (copy ? '<span>' + escapeHtml(copy) + '</span>' : '') + '</div>'
}

function renderAdminEntry() {
    if (!adminEntry) return
    const authorized = adminState.available && adminState.authorized
    if (adminNavButton) {
        adminNavButton.hidden = !authorized
        adminNavButton.setAttribute('aria-hidden', authorized ? 'false' : 'true')
    }
    if (adminAccessBadge) {
        adminAccessBadge.dataset.state = authorized ? 'authorized' : 'locked'
        adminAccessBadge.textContent = authorized ? 'Autorizado' : 'Bloqueado'
    }
    if (adminEntryCopy) {
        const reasons = {
            minecraft_required: 'Vincula una cuenta Microsoft/Minecraft verificada.',
            backend_disabled: 'Backend desactivado: ninguna operación administrativa está disponible.',
            backend_session_required: 'La sesión segura de Appwrite todavía no está conectada.',
            forbidden: 'Tu cuenta no tiene un rol administrativo activo.'
        }
        adminEntryCopy.textContent = authorized ? 'Rol verificado por el backend. Todas las acciones quedan auditadas.' : (reasons[adminState.reason] || 'Acceso administrativo no disponible.')
    }
}

function adminCountsHtml() {
    const counts = adminState.counts || {}
    return '<div class="admin-count-grid"><article><span>Usuarios</span><strong>' + Number(counts.users || 0) + '</strong></article><article><span>Instancias</span><strong>' + Number(counts.projects || 0) + '</strong></article><article><span>Versiones</span><strong>' + Number(counts.versions || 0) + '</strong></article><article><span>Privadas</span><strong>' + Number(counts.privateProjects || 0) + '</strong></article><article><span>Reportes</span><strong>' + Number(counts.pendingReports || 0) + '</strong></article><article><span>Códigos activos</span><strong>' + Number(counts.activeCodes || 0) + '</strong></article></div>'
}

function adminItemTitle(item = {}) {
    return item.minecraft_name || item.name || item.title || item.label || item.action || item.reason || item.$id || 'Recurso'
}

function createEmptyAdminProjectDraft() {
    return { name: '', slug: '', summary: '', imageUrl: '', trailerUrl: '', featured: false, accessType: 'public', minecraftVersion: '', loader: '', loaderVersion: '', version: '1.0.0', visibility: 'draft', status: 'active', requiresCode: false, updatePolicy: 'managed', files: [], previousFiles: [], warnings: [], conflicts: [], detection: null }
}

function adminDraftSnapshot(draft = adminProjectDraft) {
    if (!draft) return ''
    const clean = { ...draft }
    delete clean.updatedAt
    return JSON.stringify(clean)
}

function rememberAdminProjectBaseline() {
    adminProjectBaseline = adminDraftSnapshot()
}

function adminProjectHasUnsavedChanges() {
    captureAdminProjectDraft()
    return Boolean(adminProjectDraft && adminDraftSnapshot() !== adminProjectBaseline)
}

function mergeAdminAnalysisFiles(analysis = {}) {
    if (!adminProjectDraft) return
    const current = new Map(adminProjectDraft.files.map((file) => [String(file.path || '').replace(/\\/g, '/').normalize('NFC').toLowerCase(), file]))
    for (const file of (analysis.files || [])) {
        const key = String(file.path || '').replace(/\\/g, '/').normalize('NFC').toLowerCase()
        const existing = current.get(key)
        if (!existing) {
            adminProjectDraft.files.push(file)
            current.set(key, file)
        } else if (existing.sha256 === file.sha256) {
            adminProjectDraft.warnings.push(`El archivo ${file.path} ya estaba agregado con el mismo SHA-256; no se duplicó.`)
        } else {
            adminProjectDraft.conflicts.push(`La ruta ${file.path} ya existe con contenido diferente. Usa Reemplazar para elegir cuál conservar.`)
        }
    }
    adminProjectDraft.warnings.push(...(analysis.warnings || []))
    adminProjectDraft.conflicts.push(...(analysis.conflicts || []))
    adminProjectDraft.warnings = [...new Set(adminProjectDraft.warnings)]
    adminProjectDraft.conflicts = [...new Set(adminProjectDraft.conflicts)]
}

function adminSlug(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100)
}

function captureAdminProjectDraft() {
    if (!adminProjectDraft) return
    const fields = ['name', 'slug', 'summary', 'imageUrl', 'trailerUrl', 'accessType', 'minecraftVersion', 'loader', 'loaderVersion', 'version', 'visibility', 'status', 'updatePolicy']
    fields.forEach((name) => {
        const input = adminEditor?.querySelector('[name="' + name + '"]')
        if (input) adminProjectDraft[name] = String(input.value || '').trim()
    })
    const requiresCode = adminEditor?.querySelector('[name="requiresCode"]')
    if (requiresCode) adminProjectDraft.requiresCode = Boolean(requiresCode.checked)
    const featured = adminEditor?.querySelector('[name="featured"]')
    if (featured) adminProjectDraft.featured = Boolean(featured.checked)
}

function adminFileCategoryLabel(kind) {
    return ({ mod: 'Mod', shader: 'Shader', resourcepack: 'Resource pack', datapack: 'Datapack', config: 'Configuración', script: 'Script', other: 'Otro' })[kind] || 'Otro'
}

function adminProjectStepsHtml() {
    return '<nav class="admin-wizard-steps">' + [['info','1','Información'],['content','2','Contenido'],['config','3','Configuración'],['review','4','Revisar']].map(([key, number, label]) => '<button type="button" class="' + (adminProjectStep === key ? 'active' : '') + '" onclick="setAdminProjectStep(\'' + key + '\')"><b>' + number + '</b><span>' + label + '</span></button>').join('') + '</nav>'
}

function renderAdminContentManager() {
    const files = adminProjectDraft.files || []
    const query = String(document.getElementById('admin-content-search')?.value || '').toLowerCase()
    const visible = files.filter((file) => (adminProjectFilter === 'all' || file.kind === adminProjectFilter) && (!query || file.path.toLowerCase().includes(query)))
    const rows = visible.map((file) => {
        const index = files.indexOf(file)
        const metadata = file.metadata ? ' · ' + (file.metadata.name || 'Mod') + (file.metadata.version ? ' ' + file.metadata.version : '') + (file.metadata.loader ? ' · ' + file.metadata.loader : '') : ''
        return '<article class="admin-file-row"><div><strong>' + escapeHtml(file.name || file.path) + '</strong><span>' + escapeHtml(file.path) + ' · ' + formatDownloadBytes(file.size || 0) + escapeHtml(metadata) + '</span></div><select aria-label="Categoría" onchange="changeAdminDraftFileCategory(' + index + ', this.value)">' + ['mod','config','shader','resourcepack','datapack','script','other'].map((kind) => '<option value="' + kind + '"' + (file.kind === kind ? ' selected' : '') + '>' + adminFileCategoryLabel(kind) + '</option>').join('') + '</select><span class="admin-file-state ' + (file.status === 'ready' ? 'ready' : 'pending') + '">' + (file.status === 'ready' ? 'SHA-256 listo' : 'Pendiente') + '</span><div class="admin-file-actions"><button type="button" class="icon-button" title="Reemplazar archivo" onclick="replaceAdminDraftFile(' + index + ')">↻</button><button type="button" class="icon-button" title="Eliminar del borrador" onclick="removeAdminDraftFile(' + index + ')">×</button></div></article>'
    }).join('')
    return '<section class="admin-content-manager"><div class="admin-content-actions"><button type="button" class="btn-secondary primary" onclick="addAdminContentFiles()">+ Añadir archivos</button><button type="button" class="btn-secondary" onclick="importAdminModpack()">Importar .mrpack / .zip</button><input id="admin-content-search" type="search" placeholder="Buscar Sodium, config..." oninput="renderAdminProjectEditor()"></div><div class="admin-filter-row">' + ['all','mod','config','shader','resourcepack','datapack','script','other'].map((kind) => '<button type="button" class="' + (adminProjectFilter === kind ? 'active' : '') + '" onclick="setAdminProjectFilter(\'' + kind + '\')">' + (kind === 'all' ? 'Todo' : adminFileCategoryLabel(kind)) + '</button>').join('') + '</div><div class="admin-file-summary"><strong>' + files.length + ' archivos</strong><span>' + formatDownloadBytes(files.reduce((sum, file) => sum + Number(file.size || 0), 0)) + '</span><span>' + files.filter((file) => file.status !== 'ready').length + ' pendientes</span></div><div class="admin-file-list">' + (rows || adminEmpty('Sin contenido', 'Añade archivos o importa un modpack para analizarlos.')) + '</div></section>'
}

function renderAdminProjectEditor() {
    if (!adminProjectDraft || !adminEditor) return
    let body = ''
    if (adminProjectStep === 'info') body = '<div class="admin-form admin-form-grid"><label>Nombre<input name="name" maxlength="160" value="' + escapeHtml(adminProjectDraft.name) + '" oninput="syncAdminProjectName(this.value)"></label><label>Slug<input name="slug" maxlength="100" value="' + escapeHtml(adminProjectDraft.slug) + '"></label><label class="wide">Descripción<textarea name="summary" maxlength="1000">' + escapeHtml(adminProjectDraft.summary) + '</textarea></label><label class="wide">URL de portada<input name="imageUrl" maxlength="2048" value="' + escapeHtml(adminProjectDraft.imageUrl || '') + '"></label><label class="wide">URL del tráiler<input name="trailerUrl" maxlength="2048" value="' + escapeHtml(adminProjectDraft.trailerUrl || '') + '"></label><label>Minecraft<input name="minecraftVersion" maxlength="32" placeholder="1.21.1" value="' + escapeHtml(adminProjectDraft.minecraftVersion) + '"></label><label>Loader<select name="loader">' + [['','Sin confirmar'],['neoforge','NeoForge'],['forge','Forge'],['fabric','Fabric'],['quilt','Quilt'],['vanilla','Vanilla']].map(([loader,label]) => '<option value="' + loader + '"' + (adminProjectDraft.loader === loader ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Versión del loader<input name="loaderVersion" maxlength="64" value="' + escapeHtml(adminProjectDraft.loaderVersion) + '"></label><label>Versión inicial<input name="version" maxlength="64" value="' + escapeHtml(adminProjectDraft.version) + '"></label>' + (adminProjectDraft.detection ? '<div class="admin-detection-note wide" data-state="' + (adminProjectDraft.detection.ambiguous ? 'warning' : 'confirmed') + '"><strong>' + (adminProjectDraft.detection.confirmed ? 'Detección confirmada' : 'Detección por revisar') + '</strong><span>' + escapeHtml((adminProjectDraft.detection.evidence || []).map((item) => item.source + ': ' + item.loader + (item.version ? ' ' + item.version : '')).join(' · ') || 'No hubo metadata suficiente; corrige los campos manualmente.') + '</span></div>' : '') + '</div>'
    if (adminProjectStep === 'content') body = renderAdminContentManager()
    if (adminProjectStep === 'config') body = '<div class="admin-form admin-form-grid"><label>Visibilidad<select name="visibility">' + [['draft','Borrador'],['public','Pública'],['private','Privada'],['unlisted','Oculta / no listada']].map(([value,label]) => '<option value="' + value + '"' + (adminProjectDraft.visibility === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Estado<select name="status">' + [['active','Activa'],['blocked','Desactivada'],['archived','Archivada']].map(([value,label]) => '<option value="' + value + '"' + (adminProjectDraft.status === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Acceso<select name="accessType">' + [['public','Público'],['discord_role','Rol de Discord'],['code','Código'],['hybrid','Discord o código']].map(([value,label]) => '<option value="' + value + '"' + (adminProjectDraft.accessType === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Política de actualización<select name="updatePolicy"><option value="managed"' + (adminProjectDraft.updatePolicy === 'managed' ? ' selected' : '') + '>Administrada e incremental</option><option value="prompt"' + (adminProjectDraft.updatePolicy === 'prompt' ? ' selected' : '') + '>Preguntar antes de actualizar</option></select></label><label class="admin-check"><input type="checkbox" name="requiresCode"' + (adminProjectDraft.requiresCode ? ' checked' : '') + '> Requiere código de acceso validado por backend</label><label class="admin-check"><input type="checkbox" name="featured"' + (adminProjectDraft.featured ? ' checked' : '') + '> Proyecto destacado</label><div class="admin-safety-note wide"><strong>Estados independientes</strong><span>Privado conserva su tarjeta y exige acceso; oculto no aparece; desactivado queda bloqueado; borrador no se publica.</span></div></div>'
    if (adminProjectStep === 'review') {
        const ready = adminProjectDraft.files.filter((file) => file.status === 'ready').length
        const pending = adminProjectDraft.files.length - ready
        body = '<div class="admin-review-grid"><article><span>Instancia</span><strong>' + escapeHtml(adminProjectDraft.name || 'Sin nombre') + '</strong><small>' + escapeHtml(adminProjectDraft.minecraftVersion || 'Minecraft pendiente') + ' · ' + escapeHtml(adminProjectDraft.loader) + '</small></article><article><span>Versión</span><strong>' + escapeHtml(adminProjectDraft.version) + '</strong><small>' + escapeHtml(adminProjectDraft.visibility) + '</small></article><article><span>Contenido</span><strong>' + adminProjectDraft.files.length + ' archivos</strong><small>' + ready + ' verificados · ' + pending + ' pendientes</small></article><article><span>Tamaño</span><strong>' + formatDownloadBytes(adminProjectDraft.files.reduce((sum, file) => sum + Number(file.size || 0), 0)) + '</strong><small>Estimado sin comprimir</small></article></div>' + (adminExternalProgress ? '<div class="admin-manifest-ok"><strong>Verificando externos ' + Number(adminExternalProgress.position || 0) + ' / ' + Number(adminExternalProgress.total || 0) + '</strong><span>' + escapeHtml(adminExternalProgress.path || 'Preparando descargas seguras…') + '</span></div>' : '') + ((adminProjectDraft.warnings || []).length ? '<div class="admin-validation-list warning"><strong>Advertencias</strong>' + adminProjectDraft.warnings.map((warning) => '<span>' + escapeHtml(warning) + '</span>').join('') + '</div>' : '') + ((adminProjectDraft.conflicts || []).length ? '<div class="admin-validation-list danger"><strong>Conflictos</strong>' + adminProjectDraft.conflicts.map((warning) => '<span>' + escapeHtml(warning) + '</span>').join('') + '</div>' : '') + (adminManifestPreview ? '<div class="admin-manifest-ok"><strong>Manifiesto v2 validado</strong><span>SHA-256 ' + escapeHtml(adminManifestPreview.sha256) + '</span><span>Nuevos ' + adminManifestPreview.diff.added + ' · Modificados ' + adminManifestPreview.diff.modified + ' · Eliminados ' + adminManifestPreview.diff.removed + '</span></div>' : '<button type="button" class="btn-secondary" onclick="validateAdminManifest()"' + (adminExternalProgress ? ' disabled' : '') + '>' + (pending ? `Descargar y verificar ${pending} externos` : 'Validar manifiesto y cambios') + '</button>')
        body += adminGitHubStatus.configured
            ? '<div class="admin-safety-note"><strong>GitHub conectado</strong><span>' + escapeHtml(adminGitHubStatus.repository || 'Pizzha541/testmodpack') + ' · credencial cifrada por Windows.</span></div><button type="button" class="btn-secondary primary" onclick="publishAdminProjectRelease()"' + (!adminProjectDraft.id || !adminManifestPreview || adminPublishInFlight ? ' disabled' : '') + '>' + (adminPublishInFlight ? 'Publicando y verificando…' : 'Publicar Release y versión') + '</button>'
            : (adminGitHubStatus.error ? '<div class="admin-validation-list danger"><strong>GitHub no está disponible para publicar</strong><span>' + escapeHtml(adminGitHubStatus.error) + '</span></div>' : '') + '<form class="admin-form" onsubmit="configureAdminGitHub(event)"><h3>' + (adminGitHubStatus.credentialStored ? 'Reemplazar credencial' : 'Conectar publicación') + '</h3><p>Token fine-grained limitado a Pizzha541/testmodpack con Contents: Read and write. Se cifra con Windows y nunca se envía a Appwrite.</p><label>Token de GitHub<input name="token" type="password" required autocomplete="new-password" placeholder="github_pat_..."></label><button class="btn-secondary primary">Verificar y guardar</button></form>'
    }
    adminEditor.innerHTML = '<div class="admin-project-editor"><header><div><span class="eyebrow">Editor visual</span><h3>' + escapeHtml(adminProjectDraft.name || 'Nuevo modpack') + '</h3></div><div class="admin-editor-header-actions"><button type="button" class="btn-secondary" onclick="resetAdminProjectEditor()">Nuevo modpack</button><button type="button" class="icon-button" onclick="closeAdminProjectEditor()" title="Cerrar">×</button></div></header>' + adminProjectStepsHtml() + '<div class="admin-wizard-body">' + body + '</div><footer><button type="button" class="btn-secondary" onclick="saveAdminProjectDraft()">Guardar borrador</button><div><button type="button" class="btn-secondary" onclick="moveAdminProjectStep(-1)">Anterior</button><button type="button" class="btn-secondary primary" onclick="moveAdminProjectStep(1)">' + (adminProjectStep === 'review' ? 'Guardar en Appwrite' : 'Continuar') + '</button></div></footer></div>'
    if (adminProjectStep === 'config') {
        adminEditor.querySelector('[name="visibility"]').value = adminProjectDraft.visibility
        adminEditor.querySelector('[name="status"]').value = adminProjectDraft.status
        adminEditor.querySelector('[name="updatePolicy"]').value = adminProjectDraft.updatePolicy
    }
}

window.resetAdminProjectEditor = function(skipConfirmation = false) {
    if (!skipConfirmation && adminProjectHasUnsavedChanges() && !window.confirm('Hay cambios sin guardar. ¿Limpiar el editor y comenzar un modpack nuevo?')) return false
    adminProjectDraft = createEmptyAdminProjectDraft()
    adminProjectStep = 'info'
    adminProjectFilter = 'all'
    adminManifestPreview = null
    adminPublishInFlight = false
    rememberAdminProjectBaseline()
    loadAdminGitHubStatus()
    renderAdminProjectEditor()
    return true
}
window.openAdminProjectCreator = function() { return window.resetAdminProjectEditor(!adminProjectDraft) }
window.closeAdminProjectEditor = function() { if (adminProjectHasUnsavedChanges() && !window.confirm('Hay cambios sin guardar. ¿Cerrar el editor?')) return; adminProjectDraft = null; adminProjectBaseline = ''; adminManifestPreview = null; renderAdminWorkspace() }
window.syncAdminProjectName = function(value) { if (adminProjectDraft && !adminProjectDraft.slug) { adminProjectDraft.name = value; const slug = adminEditor.querySelector('[name="slug"]'); if (slug) slug.value = adminSlug(value) } }
window.setAdminProjectStep = function(step) { captureAdminProjectDraft(); if (['info','content','config','review'].includes(step)) { adminProjectStep = step; renderAdminProjectEditor() } }
window.moveAdminProjectStep = function(direction) { captureAdminProjectDraft(); const steps = ['info','content','config','review']; const index = steps.indexOf(adminProjectStep); if (adminProjectStep === 'review' && direction > 0) return window.saveAdminProjectDraft(); adminProjectStep = steps[Math.max(0, Math.min(steps.length - 1, index + direction))]; renderAdminProjectEditor() }
window.setAdminProjectFilter = function(kind) { adminProjectFilter = kind; renderAdminProjectEditor() }
window.removeAdminDraftFile = function(index) { if (!adminProjectDraft) return; adminProjectDraft.files.splice(index, 1); adminManifestPreview = null; renderAdminProjectEditor() }
window.changeAdminDraftFileCategory = function(index, kind) { if (adminProjectDraft?.files[index]) adminProjectDraft.files[index].kind = kind }

window.replaceAdminDraftFile = async function(index) {
    const previous = adminProjectDraft?.files[index]
    if (!previous) return
    try {
        const result = await ipcRenderer.invoke('admin-select-content-files', { category: previous.kind })
        if (result.canceled || !result.analysis.files[0]) return
        if (result.analysis.files.length > 1) showToast('Para reemplazar se utilizó únicamente el primer archivo seleccionado.', 'info')
        adminProjectDraft.files.splice(index, 1, result.analysis.files[0])
        adminProjectDraft.warnings.push(...result.analysis.warnings)
        adminProjectDraft.conflicts.push(...result.analysis.conflicts)
        adminManifestPreview = null
        renderAdminProjectEditor()
    } catch (error) { showToast(error.message || 'No se pudo reemplazar el archivo.', 'error') }
}

window.addAdminContentFiles = async function() {
    try { const result = await ipcRenderer.invoke('admin-select-content-files', { category: adminProjectFilter === 'all' ? '' : adminProjectFilter }); if (!result.canceled) { mergeAdminAnalysisFiles(result.analysis); adminManifestPreview = null; renderAdminProjectEditor() } } catch (error) { showToast(error.message || 'No se pudieron analizar los archivos.', 'error') }
}

window.importAdminModpack = async function() {
    try { const result = await ipcRenderer.invoke('admin-import-modpack'); if (result.canceled) return; const analysis = result.analysis; adminProjectDraft.files = analysis.files; adminProjectDraft.warnings = analysis.warnings; adminProjectDraft.conflicts = analysis.conflicts; Object.assign(adminProjectDraft, { name: analysis.metadata.name || adminProjectDraft.name, version: analysis.metadata.version || adminProjectDraft.version, summary: analysis.metadata.summary || adminProjectDraft.summary, minecraftVersion: analysis.metadata.minecraftVersion || '', loader: analysis.metadata.loader || '', loaderVersion: analysis.metadata.loaderVersion || '', detection: analysis.metadata.detection || null }); adminProjectDraft.slug ||= adminSlug(adminProjectDraft.name); adminManifestPreview = null; renderAdminProjectEditor(); showToast('Importación analizada. Revisa el contenido antes de guardar.', 'success') } catch (error) { showToast(error.message || 'El modpack no superó la validación.', 'error') }
}

window.importAdminModpackFromWelcome = function() { window.openAdminProjectCreator(); adminProjectStep = 'content'; renderAdminProjectEditor(); window.importAdminModpack() }

window.editExistingAdminProject = function(resourceId) {
    const item = (adminState.items || []).find((entry) => String(entry.$id || entry.id) === String(resourceId))
    if (!item) return
    const existingFiles = (item.files || []).map((file) => ({ ...file, id: file.$id || file.id, name: String(file.path || '').split('/').pop(), status: 'ready', policy: file.client_policy || 'managed', source: 'published' }))
    adminProjectDraft = { ...createEmptyAdminProjectDraft(), id: resourceId, name: item.name || '', slug: item.slug || '', summary: item.summary || '', imageUrl: item.image_url || '', trailerUrl: item.trailer_url || '', featured: Boolean(item.featured), accessType: item.access_type || 'public', visibility: item.visibility || 'draft', status: item.status || 'active', requiresCode: Boolean(item.requires_code), minecraftVersion: item.currentVersion?.minecraft_version || '', loader: item.currentVersion?.loader || '', loaderVersion: item.currentVersion?.loader_version || '', version: item.currentVersion?.version || '1.0.0', files: existingFiles.map((file) => ({ ...file })), previousFiles: existingFiles.map((file) => ({ ...file })) }
    adminProjectStep = 'info'
    rememberAdminProjectBaseline()
    renderAdminProjectEditor()
}

window.archiveAdminProject = function(resourceId) {
    if (!window.confirm('¿Archivar esta instancia? Quedará oculta y desactivada, pero no se borrarán versiones ni archivos.')) return
    runAdminAction('project.archive', { targetId: resourceId, resource: 'project', data: {} })
}

window.deleteAdminProject = async function(resourceId) {
    const item = (adminState.items || []).find((entry) => String(entry.$id || entry.id) === String(resourceId))
    if (!item) return showToast('El proyecto ya no está disponible.', 'error')
    const details = `${Number(item.version_count || 0)} versiones, ${Number(item.file_count || 0)} archivos y ${Number(item.active_code_count || 0)} códigos activos`
    if (!window.confirm(`Eliminar definitivamente "${item.name}"?\n\nSe procesarán ${details}. Las noticias y conversaciones conservarán su contenido, pero perderán el vínculo al proyecto. Esta acción no es equivalente a archivar.`)) return
    const confirmation = window.prompt(`Escribe exactamente el slug para confirmar:\n${item.slug}`, '')
    if (confirmation !== item.slug) return showToast('La confirmación no coincide; no se eliminó nada.', 'info')
    try {
        const result = await ipcRenderer.invoke('admin-delete-project', { projectId: resourceId, confirmSlug: confirmation, allowActive: item.status === 'active' })
        if (!result?.ok || result.result?.status !== 'deleted') throw new Error('El backend no confirmó la eliminación completa.')
        adminProjectDraft = null
        showToast(`Proyecto eliminado. ${result.counts?.versions || 0} versiones y ${result.counts?.files || 0} archivos procesados.`, 'success')
        window.refreshAdminView()
        window.refreshCatalog({ quiet: true })
    } catch (error) {
        showToast(error.message || 'La eliminación no se completó; revisa la auditoría y el trabajo de limpieza.', 'error')
    }
}

window.changeAdminProjectVisibility = function(resourceId, visibility) {
    runAdminAction('project.visibility', { targetId: resourceId, resource: 'project', data: { visibility } })
}

window.changeAdminProjectStatus = function(resourceId, status) {
    runAdminAction('project.status', { targetId: resourceId, resource: 'project', data: { status } })
}

window.validateAdminManifest = async function() {
    captureAdminProjectDraft()
    try {
        const pending = adminProjectDraft.files.filter((file) => !/^[a-f0-9]{64}$/i.test(String(file.sha256 || '')))
        if (pending.length) {
            const bytes = pending.reduce((sum, file) => sum + Number(file.size || 0), 0)
            if (!window.confirm(`Hay ${pending.length} archivos externos (${formatDownloadBytes(bytes)}). Se descargarán desde sus URLs declaradas y se comprobarán SHA-1/SHA-512 y SHA-256 antes de continuar. ¿Verificar ahora?`)) return
            adminExternalProgress = { position: 0, total: pending.length, path: '', phase: 'starting' }
            renderAdminProjectEditor()
            const resolved = await ipcRenderer.invoke('admin-resolve-external-files', { files: adminProjectDraft.files })
            adminProjectDraft.files = resolved.files
            adminProjectDraft.warnings = [...new Set([...(adminProjectDraft.warnings || []), `${resolved.resolved} archivos externos descargados y verificados.`])]
            await ipcRenderer.invoke('admin-save-draft', adminProjectDraft)
            adminExternalProgress = null
        }
        adminManifestPreview = await ipcRenderer.invoke('admin-build-manifest', { projectId: adminProjectDraft.slug, version: adminProjectDraft.version, minecraftVersion: adminProjectDraft.minecraftVersion, loader: adminProjectDraft.loader, loaderVersion: adminProjectDraft.loaderVersion, files: adminProjectDraft.files, previousFiles: adminProjectDraft.previousFiles })
        renderAdminProjectEditor()
        showToast('Manifiesto generado con SHA-256 verificados.', 'success')
    } catch (error) {
        adminExternalProgress = null
        adminManifestPreview = null
        renderAdminProjectEditor()
        showToast(error.message || 'El manifiesto contiene errores.', 'error')
    }
}

async function loadAdminLocalDrafts() {
    try {
        const result = await ipcRenderer.invoke('admin-load-drafts')
        adminLocalDrafts = Array.isArray(result.drafts) ? result.drafts : []
        if (activeAdminView === 'projects' && !adminProjectDraft) renderAdminWorkspace()
    } catch { adminLocalDrafts = [] }
}

async function loadAdminGitHubStatus() {
    try {
        adminGitHubStatus = await ipcRenderer.invoke('admin-github-status')
    } catch {
        adminGitHubStatus = { configured: false, canPublish: false, repository: 'Pizzha541/testmodpack' }
    }
    if (adminProjectDraft && adminProjectStep === 'review') renderAdminProjectEditor()
}

window.configureAdminGitHub = async function(event) {
    event.preventDefault()
    const input = event.currentTarget.querySelector('[name="token"]')
    const token = String(input?.value || '')
    if (input) input.value = ''
    try {
        adminGitHubStatus = await ipcRenderer.invoke('admin-save-github-token', { token })
        showToast('GitHub verificado. La credencial quedó cifrada por Windows.', 'success')
        renderAdminProjectEditor()
    } catch (error) {
        showToast(error.message || 'No se pudo verificar la credencial de GitHub.', 'error')
    }
}

window.publishAdminProjectRelease = async function() {
    if (adminPublishInFlight) return
    captureAdminProjectDraft()
    if (!adminProjectDraft?.id) return showToast('Guarda primero el proyecto en Appwrite.', 'error')
    if (!adminManifestPreview) return showToast('Valida primero el manifiesto y sus hashes.', 'error')
    if (!window.confirm('¿Crear y publicar esta Release en GitHub y activar la versión en Appwrite?')) return
    adminPublishInFlight = true
    renderAdminProjectEditor()
    try {
        showToast('Preparando Release, Appwrite y verificación del catálogo. No cierres el Launcher.', 'info')
        const result = await ipcRenderer.invoke('admin-publish-release', { ...adminProjectDraft, changelog: adminProjectDraft.changelog || '' })
        if (!result?.ok || !result.releaseUrl || !result.versionId || result.catalogSynced !== true) throw new Error('La publicación no pudo verificarse de extremo a extremo. Revisa la Release y el borrador en Appwrite.')
        showToast(`Versión publicada correctamente (${result.tag}).`, 'success')
        adminManifestPreview = null
        rememberAdminProjectBaseline()
        window.refreshAdminView()
        window.refreshCatalog({ quiet: true })
    } catch (error) {
        showToast(error.message || 'La publicación no se completó; la Release quedó en borrador cuando fue posible.', 'error')
    } finally {
        adminPublishInFlight = false
        if (adminProjectDraft) renderAdminProjectEditor()
    }
}

window.openAdminLocalDraft = function(slug) {
    const draft = adminLocalDrafts.find((item) => item.slug === slug)
    if (!draft) return showToast('El borrador local ya no está disponible.', 'error')
    adminProjectDraft = { ...createEmptyAdminProjectDraft(), ...draft, files: Array.isArray(draft.files) ? draft.files : [], previousFiles: Array.isArray(draft.previousFiles) ? draft.previousFiles : [] }
    adminProjectStep = 'info'
    adminManifestPreview = null
    rememberAdminProjectBaseline()
    renderAdminProjectEditor()
}

window.saveAdminProjectDraft = async function() {
    captureAdminProjectDraft()
    if (!adminProjectDraft.name || !adminProjectDraft.slug) return showToast('Nombre y slug son obligatorios.', 'error')
    try {
        await ipcRenderer.invoke('admin-save-draft', adminProjectDraft)
        await loadAdminLocalDrafts()
        rememberAdminProjectBaseline()
        showToast('Borrador guardado localmente con hashes y referencias.', 'success')
    } catch (error) { return showToast(error.message || 'No se pudo guardar el borrador local.', 'error') }
    if (adminState.authorized) runAdminAction(adminProjectDraft.id ? 'project.update' : 'project.create', { targetId: adminProjectDraft.id || '', resource: 'project', data: { slug: adminProjectDraft.slug, name: adminProjectDraft.name, summary: adminProjectDraft.summary, imageUrl: adminProjectDraft.imageUrl, trailerUrl: adminProjectDraft.trailerUrl, featured: adminProjectDraft.featured, accessType: adminProjectDraft.accessType, visibility: adminProjectDraft.visibility, status: adminProjectDraft.status, requiresCode: adminProjectDraft.requiresCode } })
}

function emptyAdminNewsDraft() {
    return { id: '', slug: '', title: '', excerpt: '', body: '', imageUrl: '', category: 'launcher', tags: [], publishAt: '', featured: false, priority: 0, projectSlug: '', version: '', actionLabel: '', actionUrl: '', status: 'draft' }
}

function newsDraftFromItem(item = {}) {
    let tags = []
    let action = null
    try { tags = item.tags_json ? JSON.parse(item.tags_json) : [] } catch {}
    try { action = item.action_json ? JSON.parse(item.action_json) : null } catch {}
    return { ...emptyAdminNewsDraft(), id: item.$id || '', slug: item.slug || '', title: item.title || '', excerpt: item.excerpt || '', body: item.body || '', imageUrl: item.image_url || '', category: item.category || 'launcher', tags: Array.isArray(tags) ? tags : [], publishAt: item.publish_at ? String(item.publish_at).slice(0, 16) : '', featured: Boolean(item.featured), priority: Number(item.priority || 0), projectSlug: item.project_slug || '', version: item.version || '', actionLabel: action?.label || '', actionUrl: action?.value || '', status: item.status || 'draft' }
}

function captureAdminNewsDraft() {
    if (!adminNewsDraft || !adminEditor) return
    for (const name of ['slug','title','excerpt','body','imageUrl','category','publishAt','projectSlug','version','actionLabel','actionUrl','status']) {
        const input = adminEditor.querySelector(`[name="${name}"]`)
        if (input) adminNewsDraft[name] = String(input.value || '').trim()
    }
    adminNewsDraft.tags = String(adminEditor.querySelector('[name="tags"]')?.value || '').split(',').map((item) => item.trim()).filter(Boolean).slice(0, 20)
    adminNewsDraft.priority = Number(adminEditor.querySelector('[name="priority"]')?.value || 0)
    adminNewsDraft.featured = Boolean(adminEditor.querySelector('[name="featured"]')?.checked)
}

function newsPreviewBody(value) {
    return String(value || '').split(/\r?\n/).map((line) => {
        const safe = escapeHtml(line)
        if (/^###\s+/.test(line)) return '<h4>' + escapeHtml(line.replace(/^###\s+/, '')) + '</h4>'
        if (/^##\s+/.test(line)) return '<h3>' + escapeHtml(line.replace(/^##\s+/, '')) + '</h3>'
        if (/^#\s+/.test(line)) return '<h2>' + escapeHtml(line.replace(/^#\s+/, '')) + '</h2>'
        if (/^[-*]\s+/.test(line)) return '<div class="news-preview-list">• ' + escapeHtml(line.replace(/^[-*]\s+/, '')) + '</div>'
        if (/^---+$/.test(line.trim())) return '<hr>'
        return safe ? '<p>' + safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') + '</p>' : '<br>'
    }).join('')
}

function renderAdminNewsEditor() {
    if (!adminNewsDraft || !adminEditor) return
    if (adminNewsPreview) {
        adminEditor.innerHTML = '<div class="admin-news-editor"><header><div><span class="eyebrow">Vista previa del Launcher</span><h3>' + escapeHtml(adminNewsDraft.title || 'Noticia sin título') + '</h3></div><button class="btn-secondary" onclick="toggleAdminNewsPreview(false)">Volver al editor</button></header><article class="admin-news-preview">' + (adminNewsDraft.imageUrl ? '<img src="' + escapeHtml(adminNewsDraft.imageUrl) + '" alt="">' : '') + '<span>' + escapeHtml(adminNewsDraft.category || 'launcher') + (adminNewsDraft.publishAt ? ' · ' + escapeHtml(adminNewsDraft.publishAt) : '') + '</span><h2>' + escapeHtml(adminNewsDraft.title || 'Noticia sin título') + '</h2><strong>' + escapeHtml(adminNewsDraft.excerpt || '') + '</strong><div>' + newsPreviewBody(adminNewsDraft.body) + '</div>' + (adminNewsDraft.tags.length ? '<footer>' + adminNewsDraft.tags.map((tag) => '<em>#' + escapeHtml(tag) + '</em>').join('') + '</footer>' : '') + '</article></div>'
        return
    }
    adminEditor.innerHTML = '<form class="admin-news-editor admin-form" onsubmit="saveAdminNews(event)"><header><div><span class="eyebrow">Editor de Noticias</span><h3>' + escapeHtml(adminNewsDraft.id ? 'Editar noticia' : 'Nueva noticia') + '</h3></div><button type="button" class="btn-secondary" onclick="toggleAdminNewsPreview(true)">Vista previa</button></header><div class="admin-form admin-form-grid"><label>Título<input name="title" required maxlength="200" value="' + escapeHtml(adminNewsDraft.title) + '"></label><label>Slug<input name="slug" required maxlength="120" value="' + escapeHtml(adminNewsDraft.slug) + '" oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9_-]+/g,\'-\')"></label><label class="wide">Descripción breve<textarea name="excerpt" maxlength="1000">' + escapeHtml(adminNewsDraft.excerpt) + '</textarea></label><label class="wide">Contenido Markdown<textarea class="admin-news-body" name="body" required maxlength="12000" placeholder="# Encabezado\n\nTexto, **negrita** y listas.">' + escapeHtml(adminNewsDraft.body) + '</textarea></label><label class="wide">Imagen principal HTTPS<input name="imageUrl" maxlength="2048" value="' + escapeHtml(adminNewsDraft.imageUrl) + '"></label><label>Categoría<input name="category" maxlength="80" value="' + escapeHtml(adminNewsDraft.category) + '"></label><label>Etiquetas separadas por coma<input name="tags" maxlength="500" value="' + escapeHtml(adminNewsDraft.tags.join(', ')) + '"></label><label>Fecha y hora<input name="publishAt" type="datetime-local" value="' + escapeHtml(adminNewsDraft.publishAt) + '"></label><label>Estado<select name="status">' + [['draft','Borrador'],['scheduled','Programada'],['published','Publicada'],['archived','Archivada']].map(([value,label]) => '<option value="' + value + '"' + (adminNewsDraft.status === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Prioridad<input name="priority" type="number" min="-1000" max="1000" value="' + Number(adminNewsDraft.priority || 0) + '"></label><label class="admin-check"><input name="featured" type="checkbox"' + (adminNewsDraft.featured ? ' checked' : '') + '> Destacar noticia</label><label>Proyecto relacionado<input name="projectSlug" maxlength="100" value="' + escapeHtml(adminNewsDraft.projectSlug) + '"></label><label>Versión relacionada<input name="version" maxlength="64" value="' + escapeHtml(adminNewsDraft.version) + '"></label><label>Texto del enlace<input name="actionLabel" maxlength="80" value="' + escapeHtml(adminNewsDraft.actionLabel) + '"></label><label>URL del enlace<input name="actionUrl" maxlength="2048" value="' + escapeHtml(adminNewsDraft.actionUrl) + '"></label></div><footer><div><button type="button" class="btn-secondary" onclick="openAdminNewsEditor()">Limpiar</button>' + (adminNewsDraft.id ? '<button type="button" class="btn-secondary danger" onclick="deleteAdminNews(\'' + escapeHtml(adminNewsDraft.id) + '\')">Eliminar</button>' : '') + '</div><div>' + (adminNewsDraft.id && adminNewsDraft.status === 'published' ? '<button type="button" class="btn-secondary" onclick="unpublishAdminNews(\'' + escapeHtml(adminNewsDraft.id) + '\')">Despublicar</button>' : adminNewsDraft.id ? '<button type="button" class="btn-secondary" onclick="publishAdminNews(\'' + escapeHtml(adminNewsDraft.id) + '\')">Publicar</button>' : '') + '<button class="btn-secondary primary">Guardar</button></div></footer></form>'
}

window.openAdminNewsEditor = function(resourceId = '') {
    const item = (adminState.items || []).find((entry) => String(entry.$id || '') === String(resourceId))
    adminNewsDraft = item ? newsDraftFromItem(item) : emptyAdminNewsDraft()
    adminNewsPreview = false
    renderAdminNewsEditor()
}

window.toggleAdminNewsPreview = function(show) {
    captureAdminNewsDraft()
    if (!adminNewsDraft.title || !adminNewsDraft.body) return showToast('Añade título y contenido antes de previsualizar.', 'info')
    adminNewsPreview = Boolean(show)
    renderAdminNewsEditor()
}

window.saveAdminNews = function(event) {
    event.preventDefault()
    captureAdminNewsDraft()
    const action = adminNewsDraft.actionUrl ? { type: 'external', label: adminNewsDraft.actionLabel || 'Abrir enlace', value: adminNewsDraft.actionUrl } : null
    const data = { slug: adminNewsDraft.slug, title: adminNewsDraft.title, excerpt: adminNewsDraft.excerpt, body: adminNewsDraft.body, imageUrl: adminNewsDraft.imageUrl, category: adminNewsDraft.category, tags: adminNewsDraft.tags, publishAt: adminNewsDraft.publishAt ? new Date(adminNewsDraft.publishAt).toISOString() : null, featured: adminNewsDraft.featured, priority: adminNewsDraft.priority, projectSlug: adminNewsDraft.projectSlug, version: adminNewsDraft.version, action, status: adminNewsDraft.status }
    runAdminAction(adminNewsDraft.id ? 'news.update' : 'news.create', { targetId: adminNewsDraft.id, resource: 'news', data })
}

window.publishAdminNews = function(resourceId) { if (window.confirm('¿Publicar esta noticia y mostrarla en el Launcher?')) runAdminAction('news.publish', { targetId: resourceId, resource: 'news', data: {} }) }
window.unpublishAdminNews = function(resourceId) { if (window.confirm('¿Despublicar esta noticia y conservarla como borrador?')) runAdminAction('news.unpublish', { targetId: resourceId, resource: 'news', data: {} }) }
window.deleteAdminNews = function(resourceId) {
    const item = (adminState.items || []).find((entry) => String(entry.$id || '') === String(resourceId))
    if (!item || !window.confirm(`Eliminar definitivamente la noticia "${item.title}"?`)) return
    const confirmation = window.prompt(`Escribe exactamente ${item.slug} para confirmar:`, '')
    if (confirmation !== item.slug) return showToast('La confirmación no coincide.', 'info')
    runAdminAction('news.delete', { targetId: resourceId, resource: 'news', data: { confirmSlug: confirmation } })
}

window.setAdminNewsFilter = function(value) { adminNewsFilter = value; renderAdminWorkspace() }

function renderAdminWorkspace() {
    renderAdminEntry()
    if (!adminList || !adminEditor) return
    document.querySelectorAll('[data-admin-view]').forEach((button) => button.classList.toggle('active', button.dataset.adminView === activeAdminView))
    const primaryAction = document.getElementById('admin-primary-action')
    if (primaryAction) {
        primaryAction.hidden = !['projects', 'news'].includes(activeAdminView) || !adminState.authorized
        primaryAction.textContent = activeAdminView === 'news' ? '+ Nueva noticia' : '+ Crear modpack'
        primaryAction.onclick = activeAdminView === 'news' ? () => window.openAdminNewsEditor() : () => window.openAdminProjectCreator()
    }
    if (adminPanelStatus) adminPanelStatus.textContent = adminState.authorized ? 'Autorización verificada por obsidian-api.' : 'Sin autorización remota. No se permiten operaciones.'
    if (!adminState.authorized) {
        adminList.innerHTML = adminEmpty('Panel protegido', 'Las herramientas se habilitarán únicamente tras una respuesta autorizada de la Function.')
        adminEditor.innerHTML = adminEmpty('Denegación por defecto', 'Ocultar botones no concede permisos; el backend vuelve a validar cada acción.')
        return
    }
    if (activeAdminView === 'overview') {
        adminList.innerHTML = adminCountsHtml()
        const audit = adminState.recentAudit || []
        adminEditor.innerHTML = '<h3>Actividad reciente</h3>' + (audit.length ? audit.map((item) => '<article class="admin-audit-row"><strong>' + escapeHtml(item.action) + '</strong><span>' + escapeHtml(item.resource_type || '') + ' · ' + escapeHtml(item.created_at || '') + '</span></article>').join('') : adminEmpty('Sin actividad reciente'))
        return
    }
    const allItems = Array.isArray(adminState.items) ? adminState.items : []
    const items = activeAdminView === 'news' && adminNewsFilter !== 'all' ? allItems.filter((item) => item.status === adminNewsFilter) : allItems
    const remoteRows = items.map((item) => activeAdminView === 'projects'
        ? '<button class="admin-project-row" onclick="selectAdminResource(\'' + escapeHtml(item.$id || item.id || '') + '\')"><span class="admin-project-thumb">' + escapeHtml(String(item.name || '?').slice(0, 1).toUpperCase()) + '</span><span><strong>' + escapeHtml(adminItemTitle(item)) + '</strong><small>' + escapeHtml(item.currentVersion ? item.currentVersion.minecraft_version + ' · ' + item.currentVersion.loader + ' · ' + item.currentVersion.version : item.summary || 'Sin versión publicada') + '</small><em>' + escapeHtml(item.visibility || 'draft') + ' · ' + Number(item.file_count || 0) + ' archivos</em></span></button>'
        : '<button class="admin-resource-row" onclick="selectAdminResource(\'' + escapeHtml(item.$id || item.id || '') + '\')"><strong>' + escapeHtml(adminItemTitle(item)) + '</strong><span>' + escapeHtml(item.status || item.visibility || item.category || item.resource_type || '') + (activeAdminView === 'news' && item.featured ? ' · DESTACADA' : '') + '</span></button>').join('')
    const localRows = activeAdminView === 'projects' ? adminLocalDrafts.map((draft) => '<button class="admin-project-row local" onclick="openAdminLocalDraft(\'' + escapeHtml(draft.slug) + '\')"><span class="admin-project-thumb">' + escapeHtml(String(draft.name || '?').slice(0, 1).toUpperCase()) + '</span><span><strong>' + escapeHtml(draft.name) + '</strong><small>' + escapeHtml(draft.summary || 'Borrador guardado en este equipo') + '</small><em>LOCAL · ' + escapeHtml(draft.version || 'sin versión') + '</em></span></button>').join('') : ''
    adminList.innerHTML = remoteRows + localRows || adminEmpty('Sin resultados', 'Actualiza este apartado o crea un recurso cuando corresponda.')
    if (activeAdminView === 'projects') {
        if (adminProjectDraft) renderAdminProjectEditor()
        else adminEditor.innerHTML = '<div class="admin-project-welcome"><span class="admin-project-orb">◆</span><h3>Administra el catálogo desde un solo lugar</h3><p>Selecciona una instancia para editarla o crea un modpack con contenido verificable y versiones integradas.</p><button class="btn-secondary primary" onclick="openAdminProjectCreator()">+ Crear modpack</button><button class="btn-secondary" onclick="importAdminModpackFromWelcome()">Importar modpack</button></div>'
    } else if (activeAdminView === 'news') {
        adminList.insertAdjacentHTML('afterbegin', '<div class="admin-news-filters">' + [['all','Todas'],['draft','Borradores'],['scheduled','Programadas'],['published','Publicadas'],['archived','Archivadas']].map(([value,label]) => '<button class="' + (adminNewsFilter === value ? 'active' : '') + '" onclick="setAdminNewsFilter(\'' + value + '\')">' + label + '</button>').join('') + '</div>')
        if (adminNewsDraft) renderAdminNewsEditor()
        else adminEditor.innerHTML = '<div class="admin-project-welcome"><span class="admin-project-orb">◆</span><h3>Noticias del Launcher</h3><p>Crea borradores, programa publicaciones y revisa la vista previa antes de hacerlas visibles.</p><button class="btn-secondary primary" onclick="openAdminNewsEditor()">+ Nueva noticia</button></div>'
    } else if (activeAdminView === 'codes') {
        adminEditor.innerHTML = '<form class="admin-form" onsubmit="createAdminAccessCode(event)"><h3>Nuevo código</h3><label>ID de instancia<input name="projectId" required maxlength="36"></label><label>Etiqueta<input name="label" maxlength="100"></label><label>Código<input name="code" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label>Usos máximos<input name="maxUses" type="number" min="0"></label><button class="btn-secondary primary">Crear código seguro</button><small>Solo el hash scrypt y su salt se enviarán a la base de datos.</small></form>'
    } else {
        adminEditor.innerHTML = adminEmpty('Gestión de ' + activeAdminView, 'Selecciona un elemento para ver sus acciones permitidas.')
    }
}

function runAdminAction(type, options = {}) {
    const requestId = 'admin-' + Date.now() + '-' + (++adminRequestSequence)
    ipcRenderer.send('admin-action', { type, requestId, ...options })
    return requestId
}

window.openAdminPanel = function() {
    if (!adminState.authorized) return showToast('El backend no ha autorizado esta cuenta como administradora.', 'error')
    window.switchTab('admin')
    activeAdminView = 'overview'
    renderAdminWorkspace()
    runAdminAction('admin.refresh')
}

window.closeAdminPanel = function() {
    window.switchTab('account')
}

window.setAdminView = function(view) {
    if (!['overview', 'users', 'reports', 'projects', 'news', 'codes', 'audit'].includes(view)) return
    if (adminProjectDraft && adminProjectHasUnsavedChanges() && !window.confirm('Hay cambios sin guardar en el editor. ¿Cambiar de apartado y descartarlos?')) return
    activeAdminView = view
    adminProjectDraft = null
    adminProjectBaseline = ''
    adminManifestPreview = null
    if (view !== 'news') { adminNewsDraft = null; adminNewsPreview = false }
    renderAdminWorkspace()
    if (view === 'projects') loadAdminLocalDrafts()
    if (view === 'projects') loadAdminGitHubStatus()
    if (view !== 'overview') runAdminAction('resource.list', { resource: view, query: String(adminSearch?.value || '').trim() })
}

window.refreshAdminView = function() {
    if (activeAdminView === 'overview') runAdminAction('admin.refresh')
    else runAdminAction('resource.list', { resource: activeAdminView, query: String(adminSearch?.value || '').trim() })
}

window.selectAdminProjectPanel = function(resourceId, panel = 'info') {
    const item = (adminState.items || []).find((entry) => String(entry.$id || entry.id) === String(resourceId))
    if (!item || !adminEditor) return
    const id = escapeHtml(item.$id || item.id || '')
    const tabs = [['info','Información'],['versions','Versiones'],['content','Contenido'],['codes','Códigos'],['history','Historial']].map(([key,label]) => '<button class="' + (panel === key ? 'active' : '') + '" onclick="selectAdminProjectPanel(\'' + id + '\',\'' + key + '\')">' + label + '</button>').join('')
    let body = ''
    if (panel === 'info') body = '<div class="admin-project-meta"><article><span>Estado</span><strong>' + escapeHtml(item.status || 'active') + '</strong></article><article><span>Visibilidad</span><strong>' + escapeHtml(item.visibility || 'draft') + '</strong></article><article><span>Versión actual</span><strong>' + escapeHtml(item.currentVersion?.version || 'Sin publicar') + '</strong></article><article><span>Acceso</span><strong>' + escapeHtml(item.access_type || (item.requires_code ? 'code' : 'public')) + '</strong></article></div><div class="admin-form admin-form-grid"><label>Visibilidad<select onchange="changeAdminProjectVisibility(\'' + id + '\',this.value)">' + [['public','Pública'],['private','Privada'],['unlisted','Oculta'],['draft','Borrador']].map(([value,label]) => '<option value="' + value + '"' + (item.visibility === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><label>Estado<select onchange="changeAdminProjectStatus(\'' + id + '\',this.value)">' + [['active','Activa'],['blocked','Desactivada'],['archived','Archivada']].map(([value,label]) => '<option value="' + value + '"' + (item.status === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label></div><div class="admin-safety-note"><strong>Eliminación por etapas</strong><span>Primero se oculta el proyecto, después se limpian Releases propias y finalmente Appwrite elimina versiones, archivos, códigos y accesos. Si falla antes del commit, se restaura; los trabajos incompletos quedan diagnosticados.</span></div><div class="admin-detail-actions"><button class="btn-secondary" onclick="editExistingAdminProject(\'' + id + '\')">Editar instancia</button><button class="btn-secondary" onclick="archiveAdminProject(\'' + id + '\')">Archivar instancia</button><button class="btn-secondary danger" onclick="deleteAdminProject(\'' + id + '\')">Eliminar definitivamente</button></div>'
    if (panel === 'versions') body = '<div class="admin-project-panel-head"><div><strong>Versiones</strong><span>' + Number(item.version_count || 0) + ' registradas</span></div></div><form class="admin-form admin-form-grid" onsubmit="createAdminVersionForProject(event,\'' + id + '\')"><label>Versión<input name="version" required maxlength="64" placeholder="1.1.0"></label><label>Minecraft<input name="minecraftVersion" required maxlength="32" value="' + escapeHtml(item.currentVersion?.minecraft_version || '') + '"></label><label>Loader<select name="loader">' + ['neoforge','forge','fabric','quilt','vanilla'].map((value) => '<option value="' + value + '"' + (item.currentVersion?.loader === value ? ' selected' : '') + '>' + value + '</option>').join('') + '</select></label><label>Versión loader<input name="loaderVersion" maxlength="64"></label><label class="wide">ID del manifiesto<input name="manifestFileId" required maxlength="36" placeholder="manifest_..."></label><label class="wide">Cambios<textarea name="changelog" maxlength="12000"></textarea></label><button class="btn-secondary primary wide">Crear versión borrador</button></form>' + ((item.versions || []).map((version) => '<article class="admin-version-row"><div><strong>' + escapeHtml(version.version) + '</strong><span>' + escapeHtml(version.minecraft_version) + ' · ' + escapeHtml(version.loader) + ' ' + escapeHtml(version.loader_version || '') + '</span></div><em data-state="' + escapeHtml(version.status) + '">' + escapeHtml(version.status) + '</em>' + (version.status === 'draft' && (version.manifest_url || version.archive_url) ? '<button class="btn-secondary primary" onclick="publishAdminVersion(\'' + escapeHtml(version.$id) + '\')">Publicar</button>' : '') + '</article>').join('') || adminEmpty('Sin versiones'))
    if (panel === 'content') body = '<div class="admin-project-panel-head"><div><strong>Contenido administrado</strong><span>' + Number(item.file_count || 0) + ' archivos</span></div><button class="btn-secondary primary" onclick="editExistingAdminProject(\'' + id + '\'); setAdminProjectStep(\'content\')">Modificar contenido</button></div><div class="admin-file-list">' + ((item.files || []).map((file) => '<article class="admin-file-row"><div><strong>' + escapeHtml(file.path.split('/').pop()) + '</strong><span>' + escapeHtml(file.path) + ' · ' + formatDownloadBytes(file.size || 0) + '</span></div><span>' + escapeHtml(adminFileCategoryLabel(file.kind)) + '</span><span class="admin-file-state ready">SHA-256</span></article>').join('') || adminEmpty('Sin archivos publicados')) + '</div>'
    if (panel === 'codes') body = '<form class="admin-inline-code-form" onsubmit="createAdminProjectCode(event,\'' + id + '\')"><input name="label" maxlength="100" placeholder="Etiqueta"><input name="code" type="password" minlength="8" maxlength="128" required placeholder="Código nuevo"><input name="maxUses" type="number" min="0" placeholder="Usos"><button class="btn-secondary primary">Crear</button></form>' + ((item.codes || []).map((code) => '<article class="admin-version-row"><div><strong>' + escapeHtml(code.label || 'Código') + '</strong><span>' + Number(code.use_count || 0) + ' usos' + (code.max_uses != null ? ' / ' + Number(code.max_uses) : '') + '</span></div><em data-state="' + escapeHtml(code.status) + '">' + escapeHtml(code.status) + '</em>' + (code.status === 'active' ? '<button class="icon-button" onclick="revokeAdminAccessCode(\'' + escapeHtml(code.$id) + '\')">×</button>' : '') + '</article>').join('') || adminEmpty('Sin códigos'))
    if (panel === 'history') body = ((item.history || []).map((event) => '<article class="admin-audit-row"><strong>' + escapeHtml(event.action) + '</strong><span>' + escapeHtml(event.created_at || '') + '</span></article>').join('') || adminEmpty('Sin actividad registrada'))
    adminEditor.innerHTML = '<div class="admin-project-detail"><header><div><span class="eyebrow">Instancia</span><h3>' + escapeHtml(item.name || 'Sin nombre') + '</h3><p>' + escapeHtml(item.summary || 'Sin descripción') + '</p></div><span class="admin-access-badge" data-state="authorized">' + escapeHtml(item.visibility || 'draft') + '</span></header><nav class="admin-project-subnav">' + tabs + '</nav><section class="admin-project-panel">' + body + '</section></div>'
}

window.createAdminProjectCode = function(event, projectId) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('access-code.create', { resource: 'access_code', data: { projectId, label: form.get('label'), code: form.get('code'), maxUses: form.get('maxUses') ? Number(form.get('maxUses')) : null } })
    event.currentTarget.querySelector('[name="code"]').value = ''
}

window.selectAdminResource = function(resourceId) {
    const item = (adminState.items || []).find((entry) => String(entry.$id || entry.id) === String(resourceId))
    if (!item || !adminEditor) return
    const id = escapeHtml(item.$id || item.id || '')
    const detail = '<div class="admin-resource-detail"><span>' + escapeHtml(activeAdminView) + '</span><h3>' + escapeHtml(adminItemTitle(item)) + '</h3><pre>' + escapeHtml(JSON.stringify(item, null, 2)) + '</pre></div>'
    if (activeAdminView === 'projects') {
        window.selectAdminProjectPanel(resourceId, 'info')
        return
    }
    if (activeAdminView === 'news') {
        window.openAdminNewsEditor(resourceId)
        return
    }
    if (activeAdminView === 'users') {
        const nextStatus = item.status === 'suspended' ? 'active' : 'suspended'
        adminEditor.innerHTML = detail + '<button class="btn-secondary' + (nextStatus === 'suspended' ? ' danger' : ' primary') + '" onclick="changeAdminUserStatus(\'' + id + '\', \'' + nextStatus + '\')">' + (nextStatus === 'suspended' ? 'Suspender usuario' : 'Reactivar usuario') + '</button>'
    } else if (activeAdminView === 'reports') {
        adminEditor.innerHTML = detail + '<div class="admin-detail-actions"><button class="btn-secondary" onclick="changeAdminReportStatus(\'' + id + '\', \'reviewing\')">En revisión</button><button class="btn-secondary primary" onclick="changeAdminReportStatus(\'' + id + '\', \'resolved\')">Resolver</button><button class="btn-secondary danger" onclick="changeAdminReportStatus(\'' + id + '\', \'dismissed\')">Descartar</button></div>'
    } else if (activeAdminView === 'codes' && item.status === 'active') {
        adminEditor.innerHTML = detail + '<button class="btn-secondary danger" onclick="revokeAdminAccessCode(\'' + id + '\')">Revocar código</button>'
    } else {
        adminEditor.innerHTML = detail
    }
}

window.changeAdminUserStatus = function(targetId, status) {
    runAdminAction('user.status', { targetId, resource: 'user', data: { status } })
}

window.changeAdminReportStatus = function(targetId, status) {
    runAdminAction('report.status', { targetId, resource: 'report', data: { status } })
}

window.revokeAdminVersion = function(targetId) {
    runAdminAction('version.revoke', { targetId, resource: 'version', data: {} })
}

window.revokeAdminAccessCode = function(targetId) {
    runAdminAction('access-code.revoke', { targetId, resource: 'access_code', data: {} })
}

window.createAdminProject = function(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('project.create', { resource: 'project', data: { slug: form.get('slug'), name: form.get('name'), summary: form.get('summary'), visibility: form.get('visibility'), requiresCode: form.get('requiresCode') === 'on' } })
}

window.createAdminVersion = function(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('version.create', { resource: 'version', data: { projectId: form.get('projectId'), version: form.get('version'), minecraftVersion: form.get('minecraftVersion'), loader: form.get('loader'), loaderVersion: form.get('loaderVersion'), manifestFileId: form.get('manifestFileId'), changelog: form.get('changelog') } })
}

window.createAdminVersionForProject = function(event, projectId) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('version.create', { resource: 'version', data: { projectId, version: form.get('version'), minecraftVersion: form.get('minecraftVersion'), loader: form.get('loader'), loaderVersion: form.get('loaderVersion'), manifestFileId: form.get('manifestFileId'), changelog: form.get('changelog') } })
}

window.publishAdminVersion = function(targetId) {
    if (!window.confirm('¿Publicar esta versión y convertirla en la versión actual del proyecto?')) return
    runAdminAction('version.publish', { targetId, resource: 'version', data: {} })
}

window.createAdminNews = function(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('news.create', { resource: 'news', data: { slug: form.get('slug'), title: form.get('title'), body: form.get('body'), status: form.get('status') } })
}

window.createAdminAccessCode = function(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    runAdminAction('access-code.create', { resource: 'access_code', data: { projectId: form.get('projectId'), label: form.get('label'), code: form.get('code'), maxUses: form.get('maxUses') ? Number(form.get('maxUses')) : null } })
    event.currentTarget.querySelector('[name="code"]').value = ''
}
}

function renderDownloadCenter(data = {}) {
    lastDownloadState = { ...lastDownloadState, ...data }
    const state = lastDownloadState || {}
    const percent = Math.max(0, Math.min(100, Number(state.percent) || 0))
    const title = state.title || t('downloads.idle', 'Sin descargas activas')
    const phase = state.phase || 'Preparado'
    if (downloadTitle) downloadTitle.innerText = title
    if (downloadPhase) downloadPhase.innerText = phase
    if (downloadPercent) downloadPercent.innerText = Math.round(percent) + '%'
    if (downloadBar) downloadBar.style.width = percent + '%'
    if (downloadFiles) downloadFiles.innerText = 'Archivos ' + (state.filesDone || 0) + ' / ' + (state.filesTotal || 0)
    if (downloadSize) downloadSize.innerText = formatDownloadBytes(state.downloaded || 0) + ' / ' + formatDownloadBytes(state.total || 0)
    if (downloadSpeed) downloadSpeed.innerText = 'Velocidad: ' + formatDownloadBytes(state.speed || 0) + '/s'
    if (downloadEta) downloadEta.innerText = 'Tiempo restante: ' + (state.eta || '--:--')
    if (downloadBreakdown) downloadBreakdown.innerHTML = '<span>Mods ' + (state.modsDone || 0) + ' / ' + (state.modsTotal || 0) + '</span><span>Texturas ' + (state.resourcepacksDone || 0) + ' / ' + (state.resourcepacksTotal || 0) + '</span><span>Configuraciones ' + (state.configDone || 0) + ' / ' + (state.configTotal || 0) + '</span>'
    if (downloadMini) downloadMini.innerHTML = '<strong>' + escapeHtml(title) + '</strong><span>' + Math.round(percent) + '%</span>'
    if (downloadPauseButton) downloadPauseButton.disabled = !state.cancellable || Boolean(state.paused)
    if (downloadResumeButton) downloadResumeButton.disabled = !state.cancellable || !state.paused
    if (downloadCancelButton) downloadCancelButton.disabled = !state.cancellable
}

window.openDownloadCenter = function() {
    downloadCenterModal?.classList.add('open')
    downloadCenterModal?.setAttribute('aria-hidden', 'false')
    renderDownloadCenter(lastDownloadState || {})
}

window.closeDownloadCenter = function() {
    downloadCenterModal?.classList.remove('open')
    downloadCenterModal?.setAttribute('aria-hidden', 'true')
}

window.pauseDownloadCenter = function() { ipcRenderer.send('pause-current-download') }
window.resumeDownloadCenter = function() { ipcRenderer.send('resume-current-download') }
window.cancelDownloadCenter = function() {
    const message = currentLanguage === 'en' ? 'Cancel the active download?' : 'Cancelar la descarga activa?'
    if (!lastDownloadState?.cancellable || !window.confirm(message)) return
    ipcRenderer.send('cancel-current-download')
}

window.checkVersions = function() {
    openLogPanel()
    setLaunchStatus(currentLanguage === 'en' ? 'Checking launcher and instance versions' : 'Comprobando versiones del launcher e instancias', 'checking')
    showToast(currentLanguage === 'en' ? 'Checking versions...' : 'Comprobando versiones...')
    ipcRenderer.send('check-launcher-update')
    ipcRenderer.send('refresh-catalog')
}
window.refreshMinecraftProfile = function() { openLogPanel(); ipcRenderer.send('refresh-minecraft-profile') }
window.chooseLocalSkin = function() { ipcRenderer.send('select-local-skin', { variant: appearanceVariantSelect?.value || skinVariantSelect?.value || 'classic' }) }
function applyOwnerOverrideResult(result = {}) {
    if (!result?.project?.id || !result.unlocked) return
    currentServers = currentServers.map((project) => project.id === result.project.id ? { ...project, ...result.project, ownerOverrideUnlocked: true } : project)
    selectedProject = currentServers.find((project) => project.id === result.project.id) || result.project
    targetServerId = selectedProject.id
    renderProjectPreview(selectedProject)
    renderServerCards()
    renderMinecraftConfigSourceOptions()
    setHeroAccess('Propietario verificado', 'granted')
    setLaunchStatus('Desbloqueada durante 15 minutos', 'ready')
    setButtonState({ canPlay: true, canDelete: true })
}
window.unlockRemovedInstance = async function(projectId = '') {
    const project = getProjectById(projectId) || selectedProject
    if (!project?.orphaned) return
    try {
        const status = await ipcRenderer.invoke('owner-override', { action: 'status', projectId: project.id })
        let result
        if (!status.configured) {
            const newKey = window.prompt('Crea una clave local de propietario (mínimo 12 caracteres). Solo podrá configurarla una cuenta autorizada por el backend.')
            if (!newKey) return
            const confirmation = window.prompt('Repite la nueva clave de propietario.')
            if (newKey !== confirmation) return showToast('Las claves no coinciden.', 'error')
            result = await ipcRenderer.invoke('owner-override', { action: 'configure', projectId: project.id, newKey })
        } else {
            const key = window.prompt('Introduce la clave de propietario para desbloquear esta instancia durante 15 minutos.')
            if (!key) return
            result = await ipcRenderer.invoke('owner-override', { action: 'unlock', projectId: project.id, key })
        }
        applyOwnerOverrideResult(result)
        showToast('Instancia desbloqueada temporalmente como propietario.', 'success')
    } catch (error) {
        showToast(error?.message || 'No se pudo verificar el acceso de propietario.', 'error')
    }
}
window.changeOwnerOverrideKey = async function(projectId = '') {
    const project = getProjectById(projectId) || selectedProject
    if (!project?.orphaned) return
    const currentKey = window.prompt('Introduce la clave actual de propietario.')
    if (!currentKey) return
    const newKey = window.prompt('Introduce la nueva clave de propietario (mínimo 12 caracteres).')
    if (!newKey) return
    const confirmation = window.prompt('Repite la nueva clave de propietario.')
    if (newKey !== confirmation) return showToast('Las claves no coinciden.', 'error')
    try {
        const result = await ipcRenderer.invoke('owner-override', { action: 'change', projectId: project.id, currentKey, newKey })
        applyOwnerOverrideResult(result)
        showToast('Clave de propietario actualizada.', 'success')
    } catch (error) {
        showToast(error?.message || 'No se pudo cambiar la clave de propietario.', 'error')
    }
}
window.recheckProjectAccess = function(projectId = '') {
    const project = getProjectById(projectId) || selectedProject
    if (!project?.id) return showToast('Selecciona una instancia primero.', 'info')
    if (project.id !== selectedProject?.id) {
        targetServerId = project.id
        document.querySelectorAll('.card').forEach((item) => item.classList.toggle('active', item.dataset.serverId === project.id))
        renderProjectPreview(project)
        renderServerCards()
    }
    openLogPanel()
    requestProjectAccess(project.id, '', true)
}
window.recheckDiscordAccess = function() { window.recheckProjectAccess(targetServerId) }
window.loginDiscord = function() { ipcRenderer.send('login-discord') }
window.logoutDiscord = function() { ipcRenderer.send('logout-discord'); lastDiscordUser = null; renderDiscordState(); renderServiceStatus() }
window.instalar = function() {
    if (selectedProject?.orphaned) return showToast('Una instancia retirada no se puede instalar ni actualizar.', 'error')
    if (selectedProject?.maintenance) return showToast(getMaintenanceMessage(selectedProject), 'error')
    if (selectedProject?.isUpdateAvailable) {
        const message = currentLanguage === 'en'
            ? 'Update ' + selectedProject.name + '? The launcher will replace managed modpack files. Custom mods, shaders, resource packs or configs you added manually may need to be installed again.'
            : 'Actualizar ' + selectedProject.name + '? El launcher reemplazara los archivos del modpack. Si agregaste mods, shaders, texturas o configs manualmente, puede que tengas que instalarlos otra vez.'
        if (!window.confirm(message)) return
    }
    openLogPanel()
    ipcRenderer.send('install-pack', { update: Boolean(selectedProject?.isUpdateAvailable) })
}
window.eliminarInstancia = function(projectId = '') {
    const project = getProjectById(projectId) || selectedProject
    if (!project?.id) return
    const confirmed = window.confirm(`Eliminar los archivos locales de "${project.name}"?\n\nPodras instalarla de nuevo despues.`)
    if (!confirmed) return
    openLogPanel()
    setLaunchStatus('Eliminando archivos locales')
    ipcRenderer.send('delete-instance', { serverId: project.id })
}
window.jugar = function() { if (selectedProject?.orphaned && !selectedProject.ownerOverrideUnlocked) return showToast('Solo el propietario verificado puede iniciar una instancia retirada.', 'error'); if (selectedProject?.maintenance) return showToast(getMaintenanceMessage(selectedProject), 'error'); openLogPanel(); ipcRenderer.send('launch-game') }
window.detenerJuego = function() { ipcRenderer.send('kill-instance') }
window.runPrimaryGameAction = function() {
    const button = document.getElementById('game-action-button')
    if (button?.dataset.mode === 'stop') window.detenerJuego()
    else window.jugar()
}
window.abrirCarpeta = function() {
    if (!selectedProject?.id) return showToast('Selecciona una instancia primero.', 'info')
    window.openSelectedInstanceFolder(selectedProject.id)
}
window.openSelectedInstanceMenu = function(event) {
    if (!selectedProject) return showToast('Selecciona una instancia primero.', 'info')
    openInstanceContextMenu(event, selectedProject)
}
window.openSelectedInstanceFolder = function(projectId = '') {
    const project = projectId ? getProjectById(projectId) : getSelectedContentProject()
    ipcRenderer.send('open-instance-folder', { projectId: project?.id || targetServerId || '' })
}
window.limpiarCache = function() {
    const message = currentLanguage === 'en' ? 'Clear the selected instance cache? Local files will need to be downloaded again.' : 'Vaciar la cache de la instancia seleccionada? Los archivos locales tendran que descargarse de nuevo.'
    if (window.confirm(message)) ipcRenderer.send('clear-cache')
}
window.loginMinecraftPremium = function() { ipcRenderer.send('login-minecraft-premium') }
window.openMinecraftSkinPage = function() { ipcRenderer.send('open-minecraft-skin-page') }
window.logoutMinecraft = function() { ipcRenderer.send('logout-minecraft') }
let ramSaveTimer = null
window.updateRamValue = function(val) {
    const ramGB = Math.max(2, Math.round(Number(val) || 4))
    if (ramValue) ramValue.innerText = String(ramGB)
    localStorage.setItem('obsidian.ram', String(ramGB))
    clearTimeout(ramSaveTimer)
    ramSaveTimer = setTimeout(() => ipcRenderer.send('set-ram', `${ramGB}G`), 120)
}
window.previewSkin = function() { renderSkinPreview((skinUrlInput?.value || '').trim(), detectedCapeUrl, skinAnimationSelect?.value || 'walk') }
window.saveMinecraftProfile = function() { ipcRenderer.send('save-minecraft-profile', { username: minecraftUsername.value, skinAnimation: skinAnimationSelect?.value || 'walk' }) }

ipcRenderer.on('launcher-update-available', (event, update) => {
    renderLauncherUpdate(update)
})
ipcRenderer.on('diagnostic-report', (event, data = {}) => { renderDiagnosticReport(data) })
ipcRenderer.on('backend-readiness', (event, data = {}) => { renderBackendReadiness(data) })
ipcRenderer.on('social-state', (event, data = {}) => { renderSocialState(data) })
ipcRenderer.on('social-action-result', (event, data = {}) => {
    if (data.ok) {
        const result = data.result || data
        if (result.action === 'conversation.open' && result.conversationId) {
            socialState.activeConversation = { conversationId: result.conversationId, title: 'Conversación privada', messages: result.messages || [] }
            selectedSocialTarget = result.conversationId
            activeSocialView = 'messages'
            renderSocialState(socialState)
        } else if (result.action === 'message.send' && result.message) {
            const active = socialState.activeConversation
            if (active?.conversationId === result.message.conversation_id) active.messages = [...(active.messages || []), result.message]
            renderSocialDetail()
        } else if (result.users) {
            socialState.searchResults = result.users
            renderSocialState(socialState)
        }
        showToast(data.message || 'Acción social completada.', 'success')
        ipcRenderer.send('request-social-state')
    } else {
        showToast(data.message || 'La acción social todavía no está disponible.', data.code === 'invalid_request' ? 'error' : 'info')
    }
})
ipcRenderer.on('minecraft-defaults-saved', (event, data = {}) => {
    if (!data.ok) return showToast(data.message || (currentLanguage === 'en' ? 'Minecraft settings could not be applied.' : 'No se pudieron aplicar los ajustes de Minecraft.'), 'error')
    minecraftDefaults = { ...DEFAULT_MINECRAFT_DEFAULTS, ...(data.settings || {}) }
    localStorage.setItem('obsidian.minecraftDefaults', JSON.stringify(minecraftDefaults))
    renderMinecraftDefaultSettings(minecraftDefaults)
    const count = Number(data.appliedInstances || 0)
    showToast(currentLanguage === 'en'
        ? (count ? `Settings saved and applied to ${count} instance${count === 1 ? '' : 's'}.` : 'Settings saved; they will be applied before every modpack launch.')
        : (count ? `Ajustes guardados y aplicados a ${count} instancia${count === 1 ? '' : 's'}.` : 'Ajustes guardados; se aplicarán antes de iniciar cada modpack.'), 'success')
})
ipcRenderer.on('ram-updated', (event, data = {}) => {
    const ramGB = Math.max(2, Number(data.ramGB) || 4)
    if (ramSlider) ramSlider.value = String(ramGB)
    if (ramValue) ramValue.innerText = String(ramGB)
    localStorage.setItem('obsidian.ram', String(ramGB))
    if (data.persisted === false) showToast(data.error || (currentLanguage === 'en' ? 'RAM allocation could not be saved.' : 'No se pudo guardar la memoria asignada.'), 'error')
})
ipcRenderer.on('download-center-update', (event, data = {}) => { renderDownloadCenter(data) })

ipcRenderer.on('launcher-update-download-started', () => {
    if (launcherUpdateDownloadBtn) { launcherUpdateDownloadBtn.disabled = true; launcherUpdateDownloadBtn.innerText = currentLanguage === 'en' ? 'Downloading...' : 'Descargando...' }
    if (launcherUpdateLaterBtn) launcherUpdateLaterBtn.disabled = true
    setLauncherUpdateProgress(0, currentLanguage === 'en' ? 'Downloading update...' : 'Descargando actualizacion...')
})

ipcRenderer.on('launcher-update-download-progress', (event, data = {}) => {
    setLauncherUpdateProgress(data.percent, currentLanguage === 'en' ? 'Downloading update...' : 'Descargando actualizacion...')
})

ipcRenderer.on('launcher-update-downloaded', (event, update = {}) => {
    activeLauncherUpdate = { ...activeLauncherUpdate, ...update, ready_to_install: true }
    setLauncherUpdateProgress(100, currentLanguage === 'en' ? 'Verified and ready to install.' : 'Verificada y lista para instalar.')
    if (launcherUpdateDownloadBtn) {
        launcherUpdateDownloadBtn.disabled = false
        launcherUpdateDownloadBtn.innerText = currentLanguage === 'en' ? 'Restart and install' : 'Reiniciar e instalar'
    }
    if (launcherUpdateLaterBtn) launcherUpdateLaterBtn.disabled = false
    showToast(currentLanguage === 'en' ? 'Update verified and ready.' : 'Actualizacion verificada y lista.', 'success')
})

ipcRenderer.on('launcher-update-installing', () => {
    setLauncherUpdateProgress(100, currentLanguage === 'en' ? 'Installing and restarting...' : 'Instalando y reiniciando...')
    if (launcherUpdateDownloadBtn) launcherUpdateDownloadBtn.innerText = 'Instalando...'
})

ipcRenderer.on('launcher-update-error', (event, data = {}) => {
    if (launcherUpdateDownloadBtn) { launcherUpdateDownloadBtn.disabled = false; launcherUpdateDownloadBtn.innerText = 'Reintentar' }
    if (launcherUpdateLaterBtn) launcherUpdateLaterBtn.disabled = false
    setLauncherUpdateProgress(0, currentLanguage === 'en' ? 'Update failed.' : 'No se pudo actualizar.')
    showToast(data.message || 'No se pudo actualizar automaticamente el launcher.', 'error')
})


ipcRenderer.on('launcher-update-current', (event, update) => {
    activeLauncherUpdate = update
    const visibleVersion = update?.current_display_version || update?.current_version || ''
    const version = visibleVersion ? 'v' + visibleVersion : ''
    if (launcherCurrentVersion && update?.current_version) launcherCurrentVersion.innerText = version
    if (launcherVersionState) launcherVersionState.innerText = currentLanguage === 'en' ? 'Up to date' : 'Actualizado'
    showToast(currentLanguage === 'en' ? 'Launcher is up to date ' + version + '.' : 'Launcher actualizado ' + version + '.')
    setLaunchStatus(currentLanguage === 'en' ? 'Launcher version checked' : 'Version del launcher comprobada', 'ready')
})

ipcRenderer.on('launcher-version', (event, data = {}) => {
    const version = data.version ? 'v' + data.version : 'v--'
    if (launcherCurrentVersion) launcherCurrentVersion.innerText = version
    if (launcherVersionState) launcherVersionState.innerText = currentLanguage === 'en' ? 'Current installation' : 'Instalacion actual'
})

ipcRenderer.on('system-info', (event, data = {}) => { lastSystemInfo = data; renderSystemInfo(data) })

ipcRenderer.on('local-skin-selected', (event, data = {}) => {
    const item = (lastMinecraftProfile.skinLibrary || []).find((skin) => skin.id === data.id)
    if (item) {
        const current = normalizeAppearanceSelection(lastMinecraftProfile)
        appearanceSelection = { ...current, skinKind: 'saved', skinId: item.id, skinUrl: item.skinUrl, skinName: item.name || 'Skin', skinVariant: item.variant || 'classic' }
        if (appearanceModal?.classList.contains('open')) renderAppearanceManager(lastMinecraftProfile)
    }
    showToast(t('appearance.added', currentLanguage === 'en' ? 'Skin added to My skins.' : 'Skin agregada a Mis skins.'), 'success')
})
ipcRenderer.on('local-skin-error', (event, data = {}) => {
    showToast(data.message || (currentLanguage === 'en' ? 'Could not load the skin.' : 'No se pudo cargar la skin.'), 'error')
})
ipcRenderer.on('skin-upload-state', (event, data = {}) => {
    const loading = Boolean(data.loading)
    if (skinUploadButton) {
        skinUploadButton.disabled = loading
        skinUploadButton.dataset.loading = loading ? 'true' : 'false'
        skinUploadButton.innerText = loading ? t('skin.uploading', 'Sincronizando...') : t('skin.chooseLocal', 'Cambiar skin')
    }
    appearanceOperation = { loading, action: 'skin', id: appearanceOperation.id || '' }
    if (appearanceModal?.classList.contains('open')) renderAppearanceManager(lastMinecraftProfile)
})
ipcRenderer.on('appearance-state', (event, data = {}) => {
    appearanceOperation = { loading: Boolean(data.loading), action: data.action || '', id: data.id || '' }
    if (!appearanceOperation.loading && data.action === 'appearance') appearanceSelection = null
    if (appearanceModal?.classList.contains('open')) renderAppearanceManager(lastMinecraftProfile)
})
ipcRenderer.on('appearance-success', (event, data = {}) => {
    const messages = {
        skin: currentLanguage === 'en' ? 'Skin applied to your profile.' : 'Skin aplicada a tu perfil.',
        cape: currentLanguage === 'en' ? 'Official cape updated.' : 'Capa oficial actualizada.',
        appearance: currentLanguage === 'en' ? 'Appearance applied to your Minecraft profile.' : 'Apariencia aplicada a tu perfil de Minecraft.',
        removed: currentLanguage === 'en' ? 'Skin removed from the library.' : 'Skin eliminada de la biblioteca.',
        renamed: t('appearance.renamed', 'Nombre de la skin actualizado.')
    }
    showToast(messages[data.type] || (currentLanguage === 'en' ? 'Appearance updated.' : 'Apariencia actualizada.'), 'success')
})
ipcRenderer.on('appearance-error', (event, data = {}) => {
    showToast(data.message || (currentLanguage === 'en' ? 'Could not update appearance.' : 'No se pudo actualizar la apariencia.'), 'error')
})
ipcRenderer.on('local-instances-info', (event, projects) => {
    localProjects = Array.isArray(projects) ? projects : []
    renderLocalInstances()
    renderLocalEditor()
    renderLobby()
})

ipcRenderer.on('local-pack-imported', (event, project) => {
    if (project) {
        updateLocalProjectInMemory(project)
        renderLocalInstances()
        renderLocalEditor(project)
        renderLobby()
        if (targetServerId === project.id) renderProjectPreview(project)
        renderServiceStatus()
    }
    showToast('Modpack local importado.', 'success')
})

ipcRenderer.on('local-pack-import-error', (event, data = {}) => {
    showToast(data.message || 'No se pudo importar el modpack local.', 'error')
})

ipcRenderer.on('local-instance-deleted', (event, data = {}) => {
    localProjects = localProjects.filter((item) => item.id !== data.id)
    currentServers = currentServers.filter((item) => item.id !== data.id)
    if (targetServerId === data.id) { targetServerId = null; selectedProject = null }
    renderLocalInstances()
    renderLobby()
    renderServiceStatus()
    showToast('Instancia local quitada.')
})
ipcRenderer.on('local-instance-updated', (event, project) => {
    updateLocalProjectInMemory(project)
    renderLocalInstances()
    renderLocalEditor(project)
    renderServerCards()
    renderLobby()
    if (targetServerId === project.id) renderProjectPreview(project)
    renderServiceStatus()
    showToast('Configuracion local guardada.', 'success')
})
ipcRenderer.on('local-assets-added', (event, data = {}) => {
    if (data.content) renderLocalContent(data.content)
    showToast('Archivos agregados: ' + (data.copied || 0), 'success')
})
ipcRenderer.on('instance-assets-added', (event, data = {}) => {
    if (data.content) renderInstanceContent(data.content)
    showToast('Archivos agregados: ' + (data.copied || 0), 'success')
})
ipcRenderer.on('modrinth-search-results', (event, data = {}) => {
    renderModrinthResults(data.items || [], data.error || '')
})
ipcRenderer.on('modrinth-install-complete', (event, data = {}) => {
    if (data.content) renderLocalContent(data.content)
    showToast('Instalado desde Modrinth: ' + (data.title || data.file || 'contenido'), 'success')
})
ipcRenderer.on('modrinth-modpack-imported', (event, project) => {
    if (project) {
        updateLocalProjectInMemory(project)
        targetServerId = project.id
        selectedProject = project
        renderLocalInstances()
        renderLocalEditor(project)
        renderServerCards()
        renderLobby()
        renderProjectPreview(project)
        renderServiceStatus()
    }
    showToast('Modpack de comunidad agregado a Local.', 'success')
})
ipcRenderer.on('modrinth-install-error', (event, data = {}) => {
    showToast(data.message || 'No se pudo instalar desde Modrinth.', 'error')
})
ipcRenderer.on('local-content-info', (event, data = {}) => {
    if (data.error) return showToast(data.error, 'error')
    renderLocalContent(data.content || {})
})
ipcRenderer.on('instance-content-info', (event, data = {}) => {
    if (data.error) return showToast(data.error, 'error')
    currentContentProjectId = data.projectId || currentContentProjectId
    renderInstanceContent(data.content || {})
    if (instanceContentStatus) instanceContentStatus.innerText = data.message || (currentLanguage === 'en' ? 'Content list updated.' : 'Contenido actualizado.')
})
ipcRenderer.on('minecraft-config-imported', (event, data = {}) => {
    if (data.error) return showToast(data.error, 'error')
    showToast(data.message || 'Preset importado.', 'success')
})
ipcRenderer.on('lobby-invite-code', () => {
    window.switchTab('home')
    showToast('Lobby esta desactivado temporalmente.', 'info')
})
ipcRenderer.on('catalog-message', (event, message = null) => {
    remoteCatalogMessage = message && typeof message === 'object' ? message : null
    const signature = remoteCatalogMessage ? `${remoteCatalogMessage.maintenance ? '1' : '0'}|${remoteCatalogMessage.message || ''}` : ''
    if (signature && signature !== lastCatalogMessageSignature) {
        lastCatalogMessageSignature = signature
        showToast(remoteCatalogMessage.message || (currentLanguage === 'en' ? 'Catalog notice received.' : 'Aviso del catalogo recibido.'), remoteCatalogMessage.maintenance ? 'error' : 'info')
    }
})
ipcRenderer.on('content-news', (event, items = []) => {
    renderDynamicNews(items)
})
ipcRenderer.on('content-status', (event, status = {}) => {
    lastContentStatus = status || {}
    const sourceLabels = { remote: 'remota central', 'legacy-remote': 'remota de compatibilidad', cache: 'cache verificada', packaged: 'incluida en el launcher', 'legacy-local': 'local de emergencia' }
    logHistory.push(`Contenido: ${status.projects || 0} proyectos y ${status.news || 0} noticias desde fuente ${sourceLabels[status.source] || status.source || 'desconocida'}.`)
    renderLogHistory()
    renderServiceStatus()
})
ipcRenderer.on('all-servers-info', (event, servers) => {
    currentServers = Array.isArray(servers) ? servers : []
    if (currentServers.length && !selectedProject) { const initialProject = currentServers.find((server) => server.featured) || currentServers[0]; targetServerId = initialProject.id; renderProjectPreview(initialProject) }
    renderServerCards()
    renderMinecraftConfigSourceOptions()
    renderServiceStatus()
})

ipcRenderer.on('access-granted', (event, data) => {
    if (!finishAccessRequest(data)) return
    const project = data.project ? data.project : data
    const isInstalled = data.isInstalled || false
    const isUpdateAvailable = data.isUpdateAvailable || false
    const projectVersion = data.projectVersion || project.project_version || '1.0.0'
    const installedVersion = data.installedVersion || 'sin registro'
    selectedProject = { ...project, isInstalled, isUpdateAvailable, installedVersion, projectVersion }
    currentServers = currentServers.map((server) => server.id === project.id ? { ...server, isInstalled, isUpdateAvailable, installedVersion, projectVersion } : server)
    targetServerId = project.id
    heroTitle.innerText = project.name
    heroDesc.innerText = project.maintenance ? `${project.description}\n${getMaintenanceMessage(project)}` : (isUpdateAvailable ? `${project.description}\nActualizacion disponible: v${installedVersion} -> v${projectVersion}.` : `${project.description}\nProyecto v${projectVersion}.`)
    setHeroImage(project)
    renderHeroDetails(project, { isInstalled, isUpdateAvailable, installedVersion, projectVersion })
    renderChangelog(project)
    renderTrailerAvailability(project)
    renderAccessOptions(project)
    setHeroAccess('Acceso concedido', 'granted')
    const status = getProjectStatus(selectedProject, { isInstalled, isUpdateAvailable, installedVersion, projectVersion })
    setLaunchStatus(isUpdateAvailable ? 'Actualizacion disponible' : isInstalled ? 'Lista para jugar' : 'Lista para instalar', status.mode)
    renderServerCards()
    setButtonState({ canInstall: !isInstalled || isUpdateAvailable, canPlay: isInstalled && !isUpdateAvailable, canStop: false, canDelete: isInstalled, installLabel: isUpdateAvailable ? 'Actualizar' : 'Instalar' })
    renderServiceStatus()
    ipcRenderer.send('request-diagnostic-report')
    if (pendingCardAction?.projectId === project.id) {
        const action = pendingCardAction.action
        pendingCardAction = null
        if (action === 'play' && isInstalled && !isUpdateAvailable) setTimeout(() => window.jugar(), 0)
        if (action === 'install' && (!isInstalled || isUpdateAvailable)) setTimeout(() => window.instalar(), 0)
    }
})

ipcRenderer.on('access-check-delayed', (event, data = {}) => {
    if (!finishAccessRequest(data)) return
    setHeroAccess('Discord ocupado', 'checking')
    setLaunchStatus('Discord limito la consulta. Reintenta en unos segundos.')
    setAccessPendingButtonState()
})

ipcRenderer.on('access-denied', (event, data = {}) => {
    if (!finishAccessRequest(data)) return
    setHeroAccess('Acceso restringido', 'locked')
    setLaunchStatus(data.message || 'Introduce una clave válida o vincula Discord')
    if (data.message) showToast(data.message, data.code === 'code_backend_unavailable' ? 'info' : 'error')
    renderHeroDetails(selectedProject)
    setAccessPendingButtonState()
    pendingCardAction = null
    renderServiceStatus()
})

ipcRenderer.on('discord-login-success', (event, user) => {
    lastDiscordUser = user || null
    renderDiscordState(lastDiscordUser)
    if (targetServerId) requestProjectAccess(targetServerId)
    renderServiceStatus()
})

ipcRenderer.on('game-state', (event, running) => {
    const playButton = document.querySelector('.btn.play')
    setPrimaryGameButtonState(playButton, { visible: Boolean(running || selectedProject?.isInstalled), running: Boolean(running), disabled: false })
    setLaunchStatus(running ? 'Minecraft en ejecucion' : 'Lista para jugar')
})

ipcRenderer.on('install-state', (event, isInstalling) => {
    const installButton = document.querySelector('.btn.install')
    const playButton = document.querySelector('.btn.play')
    const deleteButton = document.querySelector('.btn.delete-instance')
    if (installButton) {
        installButton.disabled = isInstalling
        const label = installButton.querySelector('span')
        if (label) label.innerText = isInstalling ? 'Instalando' : installButtonLabel
        else installButton.innerText = isInstalling ? 'Instalando' : installButtonLabel
    }
    if (playButton) playButton.disabled = isInstalling
    if (deleteButton) deleteButton.disabled = isInstalling
    if (isInstalling) {
        setLaunchStatus('Preparando archivos de la instancia', 'installing')
        startInstallPulse()
        showToast('Instalacion iniciada.')
    } else {
        stopInstallPulse()
    }
})

ipcRenderer.on('minecraft-profile', (event, profile) => {
    lastMinecraftProfile = profile || {}
    minecraftUsername.value = profile.username || 'PlayerTest'
    skinUrlInput.value = profile.skinUrl || ''
    detectedCapeUrl = profile.capeUrl || ''
    skinAnimationSelect.value = profile.skinAnimation || localStorage.getItem('obsidian.skinAnimation') || 'walk'
    if (skinVariantSelect) skinVariantSelect.value = String(profile.skinVariant || 'classic').toLowerCase() === 'slim' ? 'slim' : 'classic'
    minecraftName.innerText = profile.username || 'PlayerTest'
    minecraftMode.innerText = currentLanguage === 'en' ? (profile.mode === 'premium' ? 'Premium account' : 'Offline mode') : (profile.mode === 'premium' ? 'Cuenta premium' : 'Modo offline')
    sidebarProfileName.innerText = profile.username || 'Obsidian'
    sidebarProfileMode.innerText = currentLanguage === 'en' ? (profile.mode === 'premium' ? 'Microsoft account' : 'Offline profile') : (profile.mode === 'premium' ? 'Cuenta Microsoft' : 'Perfil offline')
    renderSidebarHead(profile.skinUrl || '')
    renderLocalizedProfileState(profile)
    const activeCape = Array.isArray(profile.availableCapes) ? profile.availableCapes.find((cape) => cape.active) : null
    if (capeSourceLabel) capeSourceLabel.innerText = activeCape?.alias || (currentLanguage === 'en' ? 'No active cape' : 'Sin capa activa')
    if (appearanceModal?.classList.contains('open') && !appearanceOperation.loading) renderAppearanceManager(profile)
    previewSkin()
    renderServiceStatus()
    ipcRenderer.send('request-social-state')
})

ipcRenderer.on('playtime-stats', (event, projects) => {
    if (!playtimeList) return
    const entries = Array.isArray(projects) ? projects : []
    playtimeList.innerHTML = entries.length
        ? entries.map((project) => {
            const totalMinutes = Math.floor(Math.max(0, Number(project.milliseconds) || 0) / 60000)
            const hours = Math.floor(totalMinutes / 60)
            const minutes = totalMinutes % 60
            const time = hours ? `${hours} h ${minutes} min` : `${minutes} min`
            return `<div class="playtime-entry"><div><strong>${escapeHtml(project.name)}</strong><span>Tiempo registrado</span></div><b>${time}</b></div>`
        }).join('')
        : '<div class="playtime-empty">Todavia no hay sesiones registradas.</div>'
})

ipcRenderer.on('instance-deleted', (event, data) => {
    if (data.project?.orphaned) {
        currentServers = currentServers.filter((server) => server.id !== data.project.id)
        if (selectedProject?.id === data.project.id) {
            selectedProject = null
            targetServerId = currentServers[0]?.id || null
            if (currentServers[0]) renderProjectPreview(currentServers[0])
        }
        renderServerCards()
        renderMinecraftConfigSourceOptions()
        renderServiceStatus()
        showToast('Instancia retirada eliminada del equipo.', 'success')
        return
    }
    selectedProject = { ...(data.project || selectedProject), isInstalled: false, isUpdateAvailable: false }
    currentServers = currentServers.map((server) => server.id === selectedProject.id ? { ...server, isInstalled: false, isUpdateAvailable: false } : server)
    progressBar.style.width = '0%'
    renderHeroDetails(selectedProject, data)
    renderServerCards()
    renderServiceStatus()
    setLaunchStatus('Instancia eliminada   lista para instalar')
    setButtonState({ canInstall: true, canPlay: false, canStop: false, canDelete: false, installLabel: 'Instalar' })
})
ipcRenderer.on('premium-login-unavailable', () => { minecraftMode.innerText = 'No se pudo iniciar Microsoft'; renderMicrosoftSyncStatus({ mode: 'offline', premiumReady: false }); renderServiceStatus() })
ipcRenderer.on('log', (event, msg) => { const lines = String(msg || '').split(/\r?\n/).filter((line) => line.trim()); logHistory.push(...lines); if (logHistory.length > 400) logHistory.splice(0, logHistory.length - 400); renderLogHistory(); const important = lines.find(shouldToastImportantLine); if (important) { setLaunchStatus('Error detectado', 'error'); showToast(important.slice(0, 140), 'error') } })
ipcRenderer.on('progress', (event, percent) => { const safe = Math.max(0, Math.min(100, Number(percent) || 0)); progressBar.style.width = `${safe}%`; if (progressBar) progressBar.dataset.value = String(Math.round(safe)); if (safe > 0 && safe < 100) setLaunchStatus(`Procesando instancia - ${Math.round(safe)}%`, 'installing'); if (safe === 100) { setLaunchStatus('Preparacion completada', 'ready'); showToast('Instancia preparada.'); setButtonState({ canPlay: true, canStop: false, canDelete: true }) } })

setButtonState()
renderServiceStatus()
try { renderMinecraftDefaultSettings(JSON.parse(localStorage.getItem('obsidian.minecraftDefaults') || 'null') || DEFAULT_MINECRAFT_DEFAULTS) } catch (err) { renderMinecraftDefaultSettings(DEFAULT_MINECRAFT_DEFAULTS) }
applyLanguage(currentLanguage)
initIntro()
const savedRam = localStorage.getItem('obsidian.ram') || '4'
ramSlider.value = savedRam
ramValue.innerText = savedRam
ipcRenderer.send('get-minecraft-profile')
ipcRenderer.send('get-playtime')
ipcRenderer.send('get-launcher-version')
ipcRenderer.send('get-system-info')
ipcRenderer.send('request-diagnostic-report') // request-diagnostic-report-initial
ipcRenderer.send('request-backend-readiness')
ipcRenderer.send('request-social-state')

setInterval(() => {
    if (socialState.available && document.visibilityState === 'visible') ipcRenderer.send('request-social-state')
}, 20000)

document.getElementById('code-input')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') window.enviarCodigo()
})
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && introOverlay && !introOverlay.classList.contains('hidden')) {
        closeIntro()
        return
    }
    if (event.key === 'Escape' && catalogFilterDrawer?.classList.contains('open')) {
        window.closeCatalogFilters()
        catalogFilterToggle?.focus()
        return
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        document.getElementById('catalog-search')?.focus()
    }
    if (event.key === 'Escape' && appearanceModal?.classList.contains('open')) {
        window.closeAppearanceManager()
        return
    }
    if (event.key === 'Escape' && announcementModal?.classList.contains('open')) {
        window.closeAnnouncement()
        return
    }
    if (event.key === 'Escape' && trailerModal?.classList.contains('open')) {
        window.closeTrailer()
        return
    }
    if (event.key === 'Escape' && downloadCenterModal?.classList.contains('open')) {
        window.closeDownloadCenter()
        return
    }
    if (event.key === 'Escape' && consoleModal?.classList.contains('open')) window.closeConsoleWindow()
    closeInstanceContextMenu()
})

window.addEventListener('error', (event) => {
    ipcRenderer.send('renderer-error', `${event.message || 'Error desconocido'} (${event.filename || 'interfaz'}:${event.lineno || 0})`)
})
window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason?.stack || event.reason?.message || String(event.reason || 'Promesa rechazada')
    ipcRenderer.send('renderer-error', reason)
})
















localDropZone?.addEventListener('dragover', (event) => {
    event.preventDefault()
    localDropZone.classList.add('drag-over')
})
localDropZone?.addEventListener('dragleave', () => localDropZone.classList.remove('drag-over'))
localDropZone?.addEventListener('drop', (event) => {
    event.preventDefault()
    localDropZone.classList.remove('drag-over')
    const files = Array.from(event.dataTransfer?.files || [])
    const paths = files.map((file) => {
        try {
            return webUtils?.getPathForFile ? webUtils.getPathForFile(file) : file.path
        } catch (err) {
            return file.path || ''
        }
    }).filter((filePath) => /\.(zip|mrpack)$/i.test(filePath || ''))
    window.importLocalPackFiles(paths)
})




document.addEventListener('click', (event) => {
    if (instanceContextMenu?.classList.contains('open') && !instanceContextMenu.contains(event.target)) closeInstanceContextMenu()
    if (catalogFilterDrawer?.classList.contains('open') && !event.target.closest('.catalog-actions')) window.closeCatalogFilters()
})



