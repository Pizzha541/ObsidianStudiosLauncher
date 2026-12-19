const { app, BrowserWindow, clipboard, ipcMain } = require('electron')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const outputDir = path.join(root, 'tmp')
const screenshotPath = path.join(outputDir, 'instances-qa.png')
const filtersScreenshotPath = path.join(outputDir, 'instances-filters-qa.png')
const compactScreenshotPath = path.join(outputDir, 'instances-compact-qa.png')
const settingsScreenshotPath = path.join(outputDir, 'settings-qa.png')
const socialScreenshotPath = path.join(outputDir, 'social-qa.png')
const newsScreenshotPath = path.join(outputDir, 'news-qa.png')
const reportPath = path.join(outputDir, 'instances-qa.json')
const content = JSON.parse(fs.readFileSync(path.join(root, 'content', 'launcher-content.json'), 'utf8'))
const supportFixture = '**Obsidian Studios Launcher — Soporte**\n\n💻 **PC:** Windows 11\n⚙️ **CPU:** AMD Ryzen\n🎮 **GPU:** NVIDIA\n🧠 **RAM:** 16 GB\n☕ **Java:** Java 21\n📦 **Minecraft:** v1.21.8\n🟡 **Estado:** Hay elementos por revisar\n⚠️ **Problema:** Acceso privado pendiente'
let supportSendCount = 0

app.commandLine.appendSwitch('disable-gpu')

ipcMain.handle('copy-text', (event, payload = {}) => {
    const text = String(payload.text || '')
    if (!text) return { ok: false, error: 'Sin contenido' }
    clipboard.writeText(text)
    return { ok: clipboard.readText() === text, characters: text.length }
})
ipcMain.handle('refresh-catalog-now', () => ({ ok: true, source: 'github-raw', projects: content.projects.length, news: content.news.length, refreshedAt: new Date().toISOString() }))
ipcMain.handle('prepare-support-report', (event, payload = {}) => ({ ok: true, report: { reportId: 'QA-REPORT', createdAt: new Date().toISOString(), includeTechnical: payload.includeTechnical === true, preview: `Nuevo reporte del Launcher\n\nProblema\n${payload.description}\n\nIdentificación\nReporte: QA-REPORT` } }))
ipcMain.handle('send-support-report', async () => { supportSendCount += 1; await new Promise((resolve) => setTimeout(resolve, 40)); return { ok: false, code: 'REPORT_SEND_FAILED', message: 'No se pudo enviar el reporte. Puedes copiarlo y enviarlo manualmente.' } })

app.whenReady().then(async () => {
    const previousClipboard = clipboard.readText()
    fs.mkdirSync(outputDir, { recursive: true })
    fs.writeFileSync(reportPath, JSON.stringify({ status: 'starting' }, null, 2))
    const win = new BrowserWindow({
        width: 1380,
        height: 780,
        show: false,
        frame: false,
        webPreferences: {
            preload: path.join(root, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            offscreen: true,
            backgroundThrottling: false
        }
    })

    await win.loadFile(path.join(root, 'src', 'index.html'))
    await win.webContents.executeJavaScript(`
        window.switchTab('home');
    `)

    const projects = content.projects.map((project, index) => ({
        ...project,
        bg_image: project.image,
        requires_code: Boolean(project.access?.requires_code),
        discord_role_id: project.access?.role_id || '',
        isInstalled: index === 0,
        isUpdateAvailable: index === 1
    }))
    while (projects.length < 3 && projects[0]) {
        const index = projects.length
        projects.push({ ...projects[0], id: `visual-fixture-${index}`, name: `Instancia visual ${index + 1}`, featured: false, isInstalled: false, isUpdateAvailable: index === 1 })
    }
    if (projects[1] && !projects.some((project) => project.requires_code)) {
        projects[1] = { ...projects[1], access: { type: 'hybrid', requires_code: true, role_id: 'qa-role' }, access_type: 'hybrid', requires_code: true, discord_role_id: 'qa-role' }
    }
    const news = content.news.map((item) => ({
        ...item,
        date: item.publish_at,
        body: item.content,
        label: item.type
    }))
    while (news.length < 2 && news[0]) news.push({ ...news[0], id: `visual-news-${news.length}`, title: 'Noticia visual secundaria', featured: false })
    win.webContents.send('all-servers-info', projects)
    win.webContents.send('content-news', news)
    win.webContents.send('launcher-version', { version: '1.1.01', technical_version: '1.1.1' })
    win.webContents.send('system-info', { totalMemoryGB: 48, maxRamGB: 16, selectedRamGB: 9, cpu: 'AMD Ryzen', gpu: 'NVIDIA GeForce RTX 3060 Ti' })
    win.webContents.send('minecraft-profile', { mode: 'premium', username: 'Martin' })
    win.webContents.send('diagnostic-report', {
        rows: [
            { key: 'Java', value: 'Listo (Java 21)', state: 'ok' },
            { key: 'Versión de Minecraft', value: 'v1.21.8', state: 'ok' },
            { key: 'Cargador de mods', value: 'neoforge 21.8.53', state: 'ok' },
            { key: 'Memoria asignada', value: '6 GB (correcto)', state: 'ok' },
            { key: 'Instalación', value: 'Lista', state: 'ok' },
            { key: 'Catálogo', value: 'Conectado', state: 'ok' },
            { key: 'Cuenta Microsoft', value: 'Martin', state: 'ok' },
            { key: 'Acceso privado', value: 'Pendiente de comprobar', state: 'warn' }
        ],
        report: supportFixture
    })
    win.webContents.send('backend-readiness', {
        state: 'online',
        enabled: true,
        connection: 'verified',
        title: 'Servicios conectados',
        description: 'GitHub Raw entrega el contenido público y OBSIDIAN BOT respondió correctamente.',
        checked_at: new Date().toISOString(),
        rows: [
            { key: 'Contenido público', value: 'GitHub Raw configurado', state: 'ok' },
            { key: 'Fuente activa', value: 'GitHub Raw', state: 'ok' },
            { key: 'API de OBSIDIAN BOT', value: 'FadeHost disponible y verificado', state: 'ok' },
            { key: 'Entorno', value: 'Desarrollo', state: 'ok' },
            { key: 'Acceso privado y Social', value: 'Autorizados únicamente por OBSIDIAN BOT', state: 'ok' }
        ]
    })
    win.webContents.send('social-state', {
        available: true,
        reason: '',
        profile: { minecraftName: 'Martin', minecraftUuid: '0123456789abcdef0123456789abcdef', verified: true },
        presence: 'offline',
        friends: [], incomingRequests: [], outgoingRequests: [], blockedUsers: [], notifications: [], conversations: [],
        capabilities: { search: true, requests: true, presence: true, blocks: true, chat: true }
    })
    await new Promise((resolve) => setTimeout(resolve, 500))

    const introPresent = await win.webContents.executeJavaScript(`Boolean(document.getElementById('intro-overlay') && document.getElementById('intro-video'))`)
    if (!introPresent) throw new Error('La introducción original debe conservarse.')
    await win.webContents.executeJavaScript(`document.getElementById('intro-overlay')?.classList.add('hidden')`)

    const layout = await win.webContents.executeJavaScript(`(() => {
        const view = document.getElementById('view-home');
        const feature = document.getElementById('hero-panel');
        const rect = (node) => {
            const value = node?.getBoundingClientRect();
            return value ? { x: value.x, y: value.y, width: value.width, height: value.height } : null;
        };
        return {
            active: view?.classList.contains('active'),
            viewport: { width: innerWidth, height: innerHeight },
            feature: rect(feature),
            horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            cards: document.querySelectorAll('#instance-grid .card').length,
            cardActions: document.querySelectorAll('#instance-grid .card-actions').length,
            services: document.querySelectorAll('#service-strip > span').length,
            navItems: document.querySelectorAll('.nav-list .nav-item').length,
            guideOverlays: document.querySelectorAll('[data-startup-guide], #startup-guide, #guide-overlay').length
        };
    })()`)

    if (!layout.active || layout.horizontalOverflow || layout.cards < 3 || layout.cardActions !== layout.cards || layout.services !== 3 || layout.navItems !== 5 || layout.guideOverlays !== 0) {
        throw new Error(`Fallo visual de Instancias: ${JSON.stringify(layout)}`)
    }
    const catalogRefresh = await win.webContents.executeJavaScript(`(async () => {
        const result = await window.refreshCatalog();
        const button = document.getElementById('catalog-refresh-button');
        return {
            ok: result?.ok === true,
            source: result?.source,
            enabledAgain: button?.disabled === false,
            loadingCleared: button?.classList.contains('is-loading') === false
        };
    })()`)
    if (!catalogRefresh.ok || catalogRefresh.source !== 'github-raw' || !catalogRefresh.enabledAgain || !catalogRefresh.loadingCleared) {
        throw new Error(`Fallo del refresco manual del catálogo: ${JSON.stringify(catalogRefresh)}`)
    }
    const privateProject = projects.find((project) => project.requires_code)
    const privateAccessLayout = await win.webContents.executeJavaScript(`(() => {
        const card = document.querySelector('[data-server-id="${privateProject?.id || ''}"]');
        card?.click();
        const codeBox = document.getElementById('access-code-box');
        const roleButton = document.getElementById('access-role-button');
        return {
            selected: card?.classList.contains('active') === true,
            codeVisible: codeBox ? getComputedStyle(codeBox).display !== 'none' : false,
            roleVisible: roleButton ? getComputedStyle(roleButton).display !== 'none' : false,
            passwordType: document.getElementById('code-input')?.type,
            help: document.getElementById('access-help')?.textContent
        };
    })()`)
    if (!privateAccessLayout.selected || !privateAccessLayout.codeVisible || !privateAccessLayout.roleVisible || privateAccessLayout.passwordType !== 'password' || !privateAccessLayout.help.includes('clave')) {
        throw new Error(`Fallo del acceso privado híbrido: ${JSON.stringify(privateAccessLayout)}`)
    }
    const image = await win.webContents.capturePage()
    fs.writeFileSync(screenshotPath, image.toPNG())

    const selectedId = await win.webContents.executeJavaScript(`document.querySelector('#instance-grid .card.active')?.dataset.serverId || document.querySelector('#instance-grid .card')?.dataset.serverId || ''`)
    const selectedFixture = projects.find((project) => project.id === selectedId) || projects[0]
    win.webContents.send('access-granted', { serverId: selectedFixture.id, project: selectedFixture, isInstalled: false, isUpdateAvailable: false })
    await new Promise((resolve) => setTimeout(resolve, 150))
    const actionButtons = await win.webContents.executeJavaScript(`(() => {
        const install = document.querySelector('.btn.install');
        document.querySelector('#instance-grid .card.active')?.click();
        const before = install ? getComputedStyle(install).display : 'missing';
        const checkingDisabled = install?.disabled === true;
        document.querySelector('.btn.more')?.click();
        const menuOpen = document.getElementById('instance-context-menu')?.classList.contains('open') === true;
        const after = install ? getComputedStyle(install).display : 'missing';
        const contentMenuButton = Array.from(document.querySelectorAll('#instance-context-menu button')).find((button) => button.textContent.trim() === 'Contenido');
        contentMenuButton?.click();
        const contentOpen = document.getElementById('instance-content-modal')?.classList.contains('open') === true;
        window.closeInstanceContent();
        return {
            before,
            after,
            checkingDisabled,
            menuOpen,
            contentOpen,
            duplicatedActions: document.querySelectorAll('.launch-actions .btn.content, .launch-actions .btn.folder, .launch-actions .btn.kill').length,
            trailerButtons: document.querySelectorAll('.launch-actions #trailer-button').length,
            primaryGameButtons: document.querySelectorAll('.launch-actions #game-action-button').length
        };
    })()`)
    win.webContents.send('install-state', true)
    await new Promise((resolve) => setTimeout(resolve, 50))
    const installingLabel = await win.webContents.executeJavaScript(`document.querySelector('.btn.install span')?.textContent || ''`)
    win.webContents.send('install-state', false)
    win.webContents.send('game-state', true)
    await new Promise((resolve) => setTimeout(resolve, 50))
    const stopState = await win.webContents.executeJavaScript(`(() => { const button = document.getElementById('game-action-button'); return { mode: button?.dataset.mode, label: button?.querySelector('span')?.textContent, visible: button ? getComputedStyle(button).display : 'missing', stopStyle: button?.classList.contains('is-stop') === true }; })()`)
    win.webContents.send('game-state', false)
    await new Promise((resolve) => setTimeout(resolve, 50))
    const playState = await win.webContents.executeJavaScript(`(() => { const button = document.getElementById('game-action-button'); return { mode: button?.dataset.mode, label: button?.querySelector('span')?.textContent }; })()`)
    if (actionButtons.before === 'none' || actionButtons.after !== actionButtons.before || !actionButtons.checkingDisabled || !actionButtons.menuOpen || !actionButtons.contentOpen || actionButtons.duplicatedActions !== 0 || actionButtons.trailerButtons !== 1 || actionButtons.primaryGameButtons !== 1 || installingLabel !== 'Instalando' || stopState.mode !== 'stop' || stopState.label !== 'Parar' || stopState.visible === 'none' || !stopState.stopStyle || playState.mode !== 'play' || playState.label !== 'Jugar') {
        throw new Error(`Fallo de acciones del detalle: ${JSON.stringify({ ...actionButtons, installingLabel, stopState, playState })}`)
    }

    await win.webContents.executeJavaScript(`window.toggleCatalogFilters('filters')`)
    await new Promise((resolve) => setTimeout(resolve, 250))
    const filterLayout = await win.webContents.executeJavaScript(`(() => {
        const list = document.getElementById('instance-grid');
        list.scrollTop = 60;
        return {
            open: document.getElementById('catalog-filter-drawer')?.classList.contains('open') === true,
            listScrollable: list.scrollHeight > list.clientHeight,
            listMoved: list.scrollTop > 0,
            heroScrollable: document.getElementById('hero-panel').scrollHeight > document.getElementById('hero-panel').clientHeight
        };
    })()`)
    if (!filterLayout.open || !filterLayout.listScrollable || !filterLayout.listMoved) {
        throw new Error(`Fallo de filtros o desplazamiento: ${JSON.stringify(filterLayout)}`)
    }
    const filtersImage = await win.webContents.capturePage()
    fs.writeFileSync(filtersScreenshotPath, filtersImage.toPNG())
    await win.webContents.executeJavaScript(`window.closeCatalogFilters(); document.getElementById('instance-grid').scrollTop = 0;`)

    win.setSize(1024, 700)
    await new Promise((resolve) => setTimeout(resolve, 300))
    const compactLayout = await win.webContents.executeJavaScript(`(() => ({
        viewport: { width: innerWidth, height: innerHeight },
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        pageScrollable: document.getElementById('view-home').scrollHeight > document.getElementById('view-home').clientHeight,
        cards: document.querySelectorAll('#instance-grid .card').length
    }))()`)
    if (compactLayout.horizontalOverflow || !compactLayout.pageScrollable || compactLayout.cards < 3) {
        throw new Error(`Fallo del diseño compacto: ${JSON.stringify(compactLayout)}`)
    }
    const compactImage = await win.webContents.capturePage()
    fs.writeFileSync(compactScreenshotPath, compactImage.toPNG())
    win.setSize(1380, 780)
    await new Promise((resolve) => setTimeout(resolve, 250))
    const interactions = await win.webContents.executeJavaScript(`(() => {
        const tabs = ['home', 'news', 'account', 'settings'];
        const activeViews = tabs.map((tab) => {
            window.switchTab(tab);
            return document.getElementById('view-' + tab)?.classList.contains('active') === true;
        });
        window.openConsoleWindow();
        const consoleOpens = document.getElementById('console-modal')?.classList.contains('open') === true;
        window.closeConsoleWindow();
        window.openDownloadCenter();
        const downloadsOpen = document.getElementById('download-center-modal')?.classList.contains('open') === true;
        window.closeDownloadCenter();
        window.switchTab('home');
        return { activeViews, consoleOpens, downloadsOpen };
    })()`)
    if (!interactions.activeViews.every(Boolean) || !interactions.consoleOpens || !interactions.downloadsOpen) {
        throw new Error(`Fallo de interaccion: ${JSON.stringify(interactions)}`)
    }
    const newsExperience = await win.webContents.executeJavaScript(`(() => {
        window.switchTab('news');
        const cardsBeforeClick = document.querySelectorAll('[data-announcement-id]').length;
        const imagesBeforeClick = document.querySelectorAll('.news-featured-image, .news-item-image').length;
        window.updateNewsImageBlur(7);
        const blur = getComputedStyle(document.documentElement).getPropertyValue('--news-image-blur').trim();
        window.openAnnouncement('pruebas');
        const body = document.getElementById('announcement-body');
        const result = {
            cardsBeforeClick,
            imagesBeforeClick,
            blur,
            markdownHeading: Boolean(body?.querySelector('h2, h3')),
            markdownStrong: Boolean(body?.querySelector('strong')),
            markdownList: Boolean(body?.querySelector('ul')),
            unsafeHtml: Boolean(body?.querySelector('script')),
            modalOpen: document.getElementById('announcement-modal')?.classList.contains('open') === true
        };
        window.closeAnnouncement();
        window.updateNewsImageBlur(0);
        return result;
    })()`)
    if (newsExperience.cardsBeforeClick < 2 || newsExperience.imagesBeforeClick < 2 || newsExperience.blur !== '7px' || !newsExperience.markdownHeading || !newsExperience.markdownStrong || !newsExperience.markdownList || newsExperience.unsafeHtml || !newsExperience.modalOpen) {
        throw new Error(`Fallo de noticias con imágenes o Markdown: ${JSON.stringify(newsExperience)}`)
    }
    await win.webContents.executeJavaScript(`window.switchTab('news')`)
    await new Promise((resolve) => setTimeout(resolve, 120))
    const newsImage = await win.webContents.capturePage()
    fs.writeFileSync(newsScreenshotPath, newsImage.toPNG())
    const socialLayout = await win.webContents.executeJavaScript(`(() => {
        window.switchTab('social');
        window.setSocialView('messages');
        return {
            active: document.getElementById('view-social')?.classList.contains('active') === true,
            hub: Boolean(document.getElementById('social-hub')),
            tabs: document.querySelectorAll('[data-social-view]').length,
            prepared: document.getElementById('social-status')?.dataset.state,
            chat: Boolean(document.querySelector('.social-chat-shell')),
            composerDisabled: document.getElementById('social-message-input')?.disabled === true,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            accountMixed: document.querySelector('#view-account #social-hub') !== null
        };
    })()`)
    if (!socialLayout.active || !socialLayout.hub || socialLayout.tabs !== 6 || socialLayout.prepared !== 'prepared' || !socialLayout.chat || !socialLayout.composerDisabled || socialLayout.overflow || socialLayout.accountMixed) {
        throw new Error(`Fallo visual del sistema social: ${JSON.stringify(socialLayout)}`)
    }
    await win.webContents.executeJavaScript(`document.getElementById('social-hub')?.scrollIntoView({ block: 'start' })`)
    await new Promise((resolve) => setTimeout(resolve, 250))
    const socialImage = await win.webContents.capturePage()
    fs.writeFileSync(socialScreenshotPath, socialImage.toPNG())
    win.webContents.send('social-state', {
        available: false,
        reason: 'social_not_implemented',
        message: 'El almacenamiento social todavía no está desplegado.',
        profile: { minecraftName: 'Martin', minecraftUuid: '0123456789abcdef0123456789abcdef', verified: true },
        presence: 'offline', friends: [], incomingRequests: [], outgoingRequests: [], blockedUsers: [], notifications: [], conversations: [],
        capabilities: { search: false, requests: false, presence: false, blocks: false, chat: false }
    })
    await new Promise((resolve) => setTimeout(resolve, 80))
    const unavailableSocial = await win.webContents.executeJavaScript(`(() => {
        window.setSocialView('friends');
        const spanish = document.getElementById('social-detail')?.textContent || '';
        window.setLanguage('en');
        const english = document.getElementById('social-detail')?.textContent || '';
        const searchDisabled = document.getElementById('social-search-input')?.disabled === true;
        window.setLanguage('es');
        return { spanish, english, searchDisabled, state: document.getElementById('social-status')?.dataset.state };
    })()`)
    if (!unavailableSocial.spanish.includes('Social — En desarrollo') || !unavailableSocial.english.includes('Social — Work in progress') || !unavailableSocial.searchDisabled || unavailableSocial.state !== 'prepared') {
        throw new Error(`Fallo del estado Social no disponible: ${JSON.stringify(unavailableSocial)}`)
    }
    win.webContents.send('all-servers-info', [...projects, {
        id: 'retired-pack', name: 'Instancia retirada', description: 'Conservada desde el manifiesto local.',
        minecraft_version: '1.21.1', loader: 'neoforge', loader_version: '21.1.1', project_version: '1.0.0',
        orphaned: true, catalog_removed: true, isInstalled: true, ownerOverrideUnlocked: false
    }])
    await new Promise((resolve) => setTimeout(resolve, 80))
    const orphanLayout = await win.webContents.executeJavaScript(`(() => {
        const card = document.querySelector('[data-server-id="retired-pack"]');
        card?.click();
        const more = card?.querySelector('.card-more-action');
        more?.click();
        return {
            visible: Boolean(card),
            state: card?.dataset.status,
            quickAction: card?.querySelector('.card-quick-action')?.getAttribute('title'),
            accessAction: document.getElementById('access-role-button')?.textContent.trim(),
            codeHidden: document.getElementById('access-code-box')?.hidden === true,
            contextActions: Array.from(document.querySelectorAll('#instance-context-menu button')).map((button) => button.textContent.trim()),
            playHidden: getComputedStyle(document.getElementById('game-action-button')).display === 'none',
            installHidden: getComputedStyle(document.querySelector('.btn.install')).display === 'none'
        };
    })()`)
    if (!orphanLayout.visible || orphanLayout.state !== 'orphaned' || orphanLayout.quickAction !== 'Eliminar' || orphanLayout.accessAction !== 'Desbloqueo propietario' || !orphanLayout.codeHidden || orphanLayout.contextActions.join('|') !== 'Desbloqueo propietario|Eliminar instalación' || !orphanLayout.playHidden || !orphanLayout.installHidden) throw new Error(`Fallo de instancia retirada: ${JSON.stringify(orphanLayout)}`)
    win.webContents.send('all-servers-info', projects)
    await new Promise((resolve) => setTimeout(resolve, 80))
    const adminRemovedLayout = await win.webContents.executeJavaScript(`({
        tab: Boolean(document.getElementById('tab-admin')),
        view: Boolean(document.getElementById('view-admin')),
        entry: Boolean(document.getElementById('admin-entry'))
    })`)
    if (adminRemovedLayout.tab || adminRemovedLayout.view || adminRemovedLayout.entry) throw new Error(`Administración continúa visible: ${JSON.stringify(adminRemovedLayout)}`)
    if (false) {
    win.webContents.send('admin-state', { available: true, authorized: true, reason: '', counts: { users: 2, projects: 3, versions: 4, pendingReports: 1, news: 4, activeCodes: 1 }, items: [{ $id: 'project-1', slug: 'la-tierra-de-nadie', name: 'La Tierra de Nadie', summary: 'SMP con mods y amigos.', visibility: 'private', status: 'active', current_version_id: 'version-1', requires_code: true }], capabilities: { users: true, moderation: true, projects: true, versions: true, news: true, codes: true, audit: true } })
    await new Promise((resolve) => setTimeout(resolve, 80))
    const adminLayout = await win.webContents.executeJavaScript(`(() => {
        window.switchTab('admin');
        window.setAdminView('projects');
        window.openAdminProjectCreator();
        const nameInput = document.querySelector('.admin-project-editor [name="name"]');
        if (nameInput) nameInput.value = 'Cambio sin guardar';
        const originalConfirm = window.confirm;
        window.confirm = () => false;
        const cancelReset = window.resetAdminProjectEditor();
        const preservedName = document.querySelector('.admin-project-editor [name="name"]')?.value;
        window.confirm = () => true;
        const acceptedReset = window.resetAdminProjectEditor();
        window.confirm = originalConfirm;
        return {
            entry: Boolean(document.getElementById('admin-entry')),
            tabs: document.querySelectorAll('[data-admin-view]').length,
            badge: document.getElementById('admin-access-badge')?.textContent,
            navVisible: document.getElementById('tab-admin')?.hidden === false,
            active: document.getElementById('view-admin')?.classList.contains('active') === true,
            creator: Boolean(document.querySelector('.admin-project-editor')),
            steps: document.querySelectorAll('.admin-wizard-steps button').length,
            createButton: document.getElementById('admin-primary-action')?.hidden === false,
            newModpackButton: Array.from(document.querySelectorAll('.admin-editor-header-actions button')).some((button) => button.textContent.trim() === 'Nuevo modpack'),
            resetProtection: cancelReset === false && preservedName === 'Cambio sin guardar' && acceptedReset === true && document.querySelector('.admin-project-editor [name="name"]')?.value === '',
            versionsIntegrated: document.querySelector('[data-admin-view="versions"]') === null,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
    })()`)
    if (!adminLayout.entry || adminLayout.tabs !== 7 || adminLayout.badge !== 'Autorizado' || !adminLayout.navVisible || !adminLayout.active || !adminLayout.creator || adminLayout.steps !== 4 || !adminLayout.createButton || !adminLayout.newModpackButton || !adminLayout.resetProtection || !adminLayout.versionsIntegrated || adminLayout.overflow) {
        throw new Error(`Fallo de la sección administrativa protegida: ${JSON.stringify(adminLayout)}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 180))
    const adminImage = await win.webContents.capturePage()
    fs.writeFileSync(adminScreenshotPath, adminImage.toPNG())
    win.webContents.send('admin-action-result', { ok: true, result: { items: [{ $id: 'news-qa', slug: 'noticia-qa', title: 'Actualización de Obsidian', excerpt: 'Resumen visible en el Launcher.', body: '# Novedades\n\n**Mejoras** de estabilidad.\n\n- Catálogo actualizado\n- Descargas verificadas', category: 'launcher', image_url: '', tags_json: '["launcher","qa"]', action_json: null, featured: true, priority: 10, status: 'draft', publish_at: null }] } })
    await new Promise((resolve) => setTimeout(resolve, 80))
    const adminNewsLayout = await win.webContents.executeJavaScript(`(() => {
        window.setAdminView('news');
        window.selectAdminResource('news-qa');
        const editor = document.querySelector('.admin-news-editor');
        window.toggleAdminNewsPreview(true);
        return {
            editor: Boolean(editor),
            filters: document.querySelectorAll('.admin-news-filters button').length,
            fields: editor?.querySelectorAll('input, textarea, select').length || 0,
            preview: Boolean(document.querySelector('.admin-news-preview')),
            heading: document.querySelector('.admin-news-preview h2')?.textContent,
            featured: document.querySelector('.admin-resource-row span')?.textContent.includes('DESTACADA') === true,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
    })()`)
    if (!adminNewsLayout.editor || adminNewsLayout.filters !== 5 || adminNewsLayout.fields < 12 || !adminNewsLayout.preview || adminNewsLayout.heading !== 'Actualización de Obsidian' || !adminNewsLayout.featured || adminNewsLayout.overflow) throw new Error(`Fallo del editor de Noticias: ${JSON.stringify(adminNewsLayout)}`)
    await new Promise((resolve) => setTimeout(resolve, 180))
    const adminNewsImage = await win.webContents.capturePage()
    fs.writeFileSync(adminNewsScreenshotPath, adminNewsImage.toPNG())
    }
    const diagnosticLayout = await win.webContents.executeJavaScript(`(() => {
        window.switchTab('settings');
        const diagnosticCard = document.querySelector('.diagnostic-card');
        const backendCard = document.querySelector('.backend-readiness-card');
        const initiallyCompact = getComputedStyle(document.getElementById('diagnostic-grid')).display === 'none' && getComputedStyle(document.getElementById('backend-readiness-grid')).display === 'none';
        window.toggleSupportPanel('diagnostic');
        window.toggleSupportPanel('backend');
        return {
            rows: document.querySelectorAll('#diagnostic-grid .diagnostic-row').length,
            icons: document.querySelectorAll('#diagnostic-grid .diagnostic-state-icon').length,
            consoleButton: Boolean(document.querySelector('.diagnostic-actions button[onclick="openConsoleWindow()"]')),
            backendRows: document.querySelectorAll('#backend-readiness-grid .backend-readiness-row').length,
            backendState: document.getElementById('backend-readiness-badge')?.dataset.state,
            backendTitle: document.getElementById('backend-readiness-title')?.textContent,
            supportForm: Boolean(document.getElementById('support-problem')),
            supportPreviewButton: Boolean(document.getElementById('support-preview-button')),
            initiallyCompact,
            diagnosticExpanded: diagnosticCard?.classList.contains('expanded') === true,
            backendExpanded: backendCard?.classList.contains('expanded') === true
        };
    })()`)
    if (diagnosticLayout.rows !== 8 || diagnosticLayout.icons !== 8 || !diagnosticLayout.consoleButton || !diagnosticLayout.supportForm || !diagnosticLayout.supportPreviewButton || diagnosticLayout.backendRows !== 5 || diagnosticLayout.backendState !== 'online' || !diagnosticLayout.backendTitle.includes('conectados') || !diagnosticLayout.initiallyCompact || !diagnosticLayout.diagnosticExpanded || !diagnosticLayout.backendExpanded) {
        throw new Error(`Fallo visual del diagnóstico: ${JSON.stringify(diagnosticLayout)}`)
    }
    const supportFlow = await win.webContents.executeJavaScript(`(async () => {
        const input = document.getElementById('support-problem');
        input.value = 'La carpeta siguió ocupada al eliminar la instancia.';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('support-include-technical').checked = true;
        await window.previewSupportReport();
        const beforeConfirm = document.getElementById('support-confirm-send').disabled;
        document.getElementById('support-confirm-checkbox').checked = true;
        window.updateSupportConfirmation();
        const afterConfirm = document.getElementById('support-confirm-send').disabled;
        const first = window.sendSupportReport();
        const second = window.sendSupportReport();
        await Promise.all([first, second]);
        return {
            modalOpen: document.getElementById('support-preview-modal').classList.contains('open'),
            previewVisible: document.getElementById('support-preview-text').textContent.includes('QA-REPORT'),
            beforeConfirm,
            afterConfirm,
            failurePreserved: document.getElementById('support-report-state').textContent.includes('copiarlo')
        };
    })()`)
    if (!supportFlow.modalOpen || !supportFlow.previewVisible || !supportFlow.beforeConfirm || supportFlow.afterConfirm || !supportFlow.failurePreserved || supportSendCount !== 1) throw new Error(`Fallo del flujo seguro de soporte: ${JSON.stringify({ supportFlow, supportSendCount })}`)
    await win.webContents.executeJavaScript(`window.closeSupportPreview()`)
    win.webContents.send('access-granted', { project: projects[0], isInstalled: true, isUpdateAvailable: false })
    await new Promise((resolve) => setTimeout(resolve, 40))
    win.webContents.send('launch-state', { preparing: true, running: false, message: 'Preparando Minecraft y descargando assets' })
    await new Promise((resolve) => setTimeout(resolve, 40))
    const launchPreparingLayout = await win.webContents.executeJavaScript(`(() => { const deleteButton = document.querySelector('.btn.delete-instance'); return { playDisabled: document.querySelector('.btn.play')?.disabled, installDisabled: document.querySelector('.btn.install')?.disabled, deleteBlocked: !deleteButton || deleteButton.disabled, status: document.getElementById('launch-status-text')?.textContent }; })()`)
    if (!launchPreparingLayout.playDisabled || !launchPreparingLayout.installDisabled || !launchPreparingLayout.deleteBlocked || !launchPreparingLayout.status.includes('Preparando')) throw new Error(`Fallo del bloqueo durante preparación: ${JSON.stringify(launchPreparingLayout)}`)
    win.webContents.send('launch-state', { preparing: false, running: false, message: 'No se pudo iniciar.', error: true })
    await new Promise((resolve) => setTimeout(resolve, 40))
    const launchRecovery = await win.webContents.executeJavaScript(`(() => ({ playEnabled: document.querySelector('.btn.play')?.disabled === false, status: document.getElementById('launch-status-text')?.textContent }))()`)
    if (!launchRecovery.playEnabled || !launchRecovery.status.includes('No se pudo iniciar')) throw new Error(`Fallo al recuperar botones después de error: ${JSON.stringify(launchRecovery)}`)
    const settingsTranslation = await win.webContents.executeJavaScript(`(() => {
        window.setLanguage('es');
        const spanish = {
            title: document.querySelector('[data-i18n="settings.minecraftDefaultsTitle"]')?.textContent,
            fullscreen: document.querySelector('[data-i18n="settings.fullscreen"]')?.textContent,
            music: document.querySelector('[data-i18n="settings.soundMusic"]')?.textContent,
            ram: document.getElementById('ram-value')?.textContent
        };
        window.setLanguage('en');
        const english = {
            title: document.querySelector('[data-i18n="settings.minecraftDefaultsTitle"]')?.textContent,
            fullscreen: document.querySelector('[data-i18n="settings.fullscreen"]')?.textContent,
            music: document.querySelector('[data-i18n="settings.soundMusic"]')?.textContent,
            services: document.querySelector('[data-i18n="services.title"]')?.textContent
        };
        window.setLanguage('es');
        return { spanish, english };
    })()`)
    if (settingsTranslation.spanish.title !== 'Ajustes predeterminados dentro de Minecraft' || settingsTranslation.spanish.fullscreen !== 'Pantalla completa' || settingsTranslation.spanish.music !== 'Música' || settingsTranslation.spanish.ram !== '9' || settingsTranslation.english.title !== 'Minecraft In-Game Default Settings' || settingsTranslation.english.fullscreen !== 'Full Screen' || settingsTranslation.english.music !== 'Music' || settingsTranslation.english.services !== 'Services and backend') {
        throw new Error(`Fallo de idioma o RAM en Ajustes: ${JSON.stringify(settingsTranslation)}`)
    }
    win.webContents.send('launcher-update-available', {
        current_version: '1.1.2', current_display_version: '1.1.02', latest_version: '1.1.3', latest_display_version: '1.1.03',
        changelog: ['<p>Actualización limpia &amp; verificada.</p>']
    })
    await new Promise((resolve) => setTimeout(resolve, 80))
    const updateModal = await win.webContents.executeJavaScript(`(() => ({
        title: document.getElementById('launcher-update-title')?.textContent,
        body: document.getElementById('launcher-update-body')?.textContent,
        changes: document.getElementById('launcher-update-changelog')?.textContent,
        htmlTagVisible: document.getElementById('launcher-update-changelog')?.textContent.includes('<p>') === true
    }))()`)
    if (updateModal.title !== 'Nueva versión v1.1.03' || !updateModal.body.includes('v1.1.02') || updateModal.htmlTagVisible || !updateModal.changes.includes('Actualización limpia & verificada.')) {
        throw new Error(`Fallo del modal de actualización: ${JSON.stringify(updateModal)}`)
    }
    await win.webContents.executeJavaScript(`window.closeLauncherUpdate()`)
    await win.webContents.executeJavaScript(`window.copyDiagnosticReport()`)
    await new Promise((resolve) => setTimeout(resolve, 100))
    const clipboardValue = clipboard.readText()
    const clipboardTest = {
        copied: clipboardValue === supportFixture,
        markdown: clipboardValue.includes('**Obsidian Studios Launcher — Soporte**') && clipboardValue.includes('**Problema:**'),
        emoji: clipboardValue.includes('💻') && clipboardValue.includes('🟡'),
        compact: clipboardValue.length < 1900 && !clipboardValue.includes('Electron') && !clipboardValue.includes('Almacenamiento'),
        value: clipboardValue
    }
    clipboard.writeText(previousClipboard)
    if (!clipboardTest.copied || !clipboardTest.markdown || !clipboardTest.emoji || !clipboardTest.compact) throw new Error(`Fallo real del portapapeles: ${JSON.stringify(clipboardTest)}`)
    await win.webContents.executeJavaScript(`window.toggleSupportPanel('diagnostic'); window.toggleSupportPanel('backend');`)
    await new Promise((resolve) => setTimeout(resolve, 250))
    const settingsImage = await win.webContents.capturePage()
    fs.writeFileSync(settingsScreenshotPath, settingsImage.toPNG())
    const report = { ...layout, catalogRefresh, privateAccessLayout, orphanLayout, adminRemovedLayout, actionButtons: { ...actionButtons, installingLabel, stopState, playState }, filterLayout, compactLayout, interactions, newsExperience, socialLayout, diagnosticLayout, supportFlow, launchPreparingLayout, launchRecovery, settingsTranslation, updateModal, clipboardTest: { copied: clipboardTest.copied, markdown: clipboardTest.markdown, emoji: clipboardTest.emoji, compact: clipboardTest.compact }, screenshot: screenshotPath, filtersScreenshot: filtersScreenshotPath, compactScreenshot: compactScreenshotPath, newsScreenshot: newsScreenshotPath, socialScreenshot: socialScreenshotPath, settingsScreenshot: settingsScreenshotPath }
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report, null, 2))
    win.destroy()
    app.quit()
}).catch((error) => {
    fs.mkdirSync(outputDir, { recursive: true })
    fs.writeFileSync(reportPath, JSON.stringify({ error: error?.stack || String(error) }, null, 2))
    console.error(error)
    app.exit(1)
})
