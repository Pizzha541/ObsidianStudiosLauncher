function decodeHtmlEntities(value) {
    const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
    return String(value || '')
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
        .replace(/&([a-z]+);/gi, (match, name) => entities[name.toLowerCase()] ?? match)
}

function htmlToPlainText(value) {
    return decodeHtmlEntities(String(value || '')
        .replace(/<\s*br\s*\/?>/gi, '\n')
        .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, '\n')
        .replace(/<li\b[^>]*>/gi, '- ')
        .replace(/<[^>]+>/g, ' '))
        .replace(/\r/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .trim()
}

function releaseNotesToChangelog(value) {
    const notes = Array.isArray(value) ? value.map((item) => item?.note || item) : [value]
    return notes
        .flatMap((item) => htmlToPlainText(item).split(/\n/))
        .map((line) => line.replace(/^\s*(?:[-*+]\s+|#{1,6}\s*)/, '').trim())
        .filter((line) => line && !/^https?:\/\//i.test(line))
        .slice(0, 16)
}

function formatDisplayVersion(value) {
    const normalized = String(value || '').replace(/^v/i, '').trim()
    const match = normalized.match(/^(\d+)\.(\d+)\.(\d+)$/)
    if (!match) return normalized
    return `${match[1]}.${match[2]}.${match[3].padStart(2, '0')}`
}

module.exports = { decodeHtmlEntities, formatDisplayVersion, htmlToPlainText, releaseNotesToChangelog }
