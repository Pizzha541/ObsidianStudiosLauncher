function formatVramMiB(value) {
    const mib = Number(value)
    if (!Number.isFinite(mib) || mib <= 0) return ''
    const gib = mib / 1024
    const rounded = Math.abs(gib - Math.round(gib)) < 0.08 ? String(Math.round(gib)) : gib.toFixed(1)
    return `${rounded} GB VRAM`
}

function parseNvidiaSmi(output) {
    return String(output || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
        const separator = line.lastIndexOf(',')
        if (separator < 1) return null
        const name = line.slice(0, separator).trim()
        const memory = formatVramMiB(line.slice(separator + 1).replace(/[^0-9.]/g, ''))
        if (!name || !/nvidia|geforce|quadro|tesla|rtx|gtx/i.test(name)) return null
        return memory ? `${name} (${memory})` : name
    }).filter(Boolean)
}

function formatAdapterBytes(value) {
    const bytes = Number(value)
    if (!Number.isFinite(bytes) || bytes <= 0) return ''
    return formatVramMiB(bytes / (1024 ** 2))
}

function parseWindowsVideoControllers(output) {
    try {
        const parsed = JSON.parse(String(output || '').trim() || '[]')
        const rows = Array.isArray(parsed) ? parsed : [parsed]
        return rows.map((row) => {
            const name = String(row?.Name || '').trim()
            if (!name || /microsoft basic|remote display|virtual display/i.test(name)) return null
            const memory = formatAdapterBytes(row?.AdapterRAM)
            return memory ? `${name} (${memory})` : name
        }).filter(Boolean)
    } catch {
        return []
    }
}

function normalizeGlRenderer(value) {
    let renderer = String(value || '').trim()
    if (!renderer) return ''
    const angle = renderer.match(/^ANGLE \([^,]+,\s*([^,]+)(?:,.*)?\)$/i)
    if (angle) renderer = angle[1].trim()
    renderer = renderer
        .replace(/\s*\((?:0x)?[0-9a-f]{4,}[^)]*\)\s*$/i, '')
        .replace(/,?\s*(?:Direct3D|D3D|OpenGL|Vulkan).*$/i, '')
        .trim()
    if (/^(?:GPU\s+)?[0-9a-f]{4}:[0-9a-f]{4}/i.test(renderer)) return ''
    return renderer
}

function detectWindowsGpu(childProcess) {
    if (process.platform !== 'win32') return []
    try {
        const nvidia = childProcess.spawnSync('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits'], {
            encoding: 'utf8', windowsHide: true, timeout: 5000
        })
        const detected = parseNvidiaSmi(nvidia.stdout)
        if (detected.length) return detected
    } catch {}
    try {
        const command = 'Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM | ConvertTo-Json -Compress'
        const cim = childProcess.spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
            encoding: 'utf8', windowsHide: true, timeout: 7000
        })
        return parseWindowsVideoControllers(cim.stdout)
    } catch {
        return []
    }
}

module.exports = { detectWindowsGpu, formatVramMiB, normalizeGlRenderer, parseNvidiaSmi, parseWindowsVideoControllers }
