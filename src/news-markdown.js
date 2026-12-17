(function exposeMarkdown(root, factory) {
    const api = factory()
    if (typeof module === 'object' && module.exports) module.exports = api
    if (root) root.obsidianMarkdown = api
})(typeof window !== 'undefined' ? window : globalThis, function createMarkdownApi() {
    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (character) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[character]))
    }

    function renderInline(value) {
        const tokens = []
        const keep = (html) => `\u0000${tokens.push(html) - 1}\u0000`
        let text = escapeHtml(String(value || ''))
        text = text.replace(/`([^`\n]{1,400})`/g, (_match, code) => keep(`<code>${code}</code>`))
        text = text.replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s)]{1,2048})\)/gi, (_match, label, url) => keep(`<a href="${url}" target="_blank" rel="noreferrer noopener">${label}</a>`))
        text = text.replace(/\*\*([^*\n]{1,600})\*\*/g, '<strong>$1</strong>')
        text = text.replace(/__([^_\n]{1,600})__/g, '<strong>$1</strong>')
        text = text.replace(/~~([^~\n]{1,600})~~/g, '<del>$1</del>')
        text = text.replace(/(^|[\s(])\*([^*\n]{1,600})\*(?=$|[\s).,!?:;])/g, '$1<em>$2</em>')
        text = text.replace(/(^|[\s(])_([^_\n]{1,600})_(?=$|[\s).,!?:;])/g, '$1<em>$2</em>')
        return text.replace(/\u0000(\d+)\u0000/g, (_match, index) => tokens[Number(index)] || '')
    }

    function renderMarkdown(value) {
        const lines = String(value || '').replace(/\r\n?/g, '\n').split('\n').slice(0, 1200)
        const output = []
        let list = ''
        const closeList = () => {
            if (!list) return
            output.push(`</${list}>`)
            list = ''
        }
        for (const rawLine of lines) {
            const line = rawLine.slice(0, 4000)
            if (!line.trim()) { closeList(); continue }
            const unordered = line.match(/^\s*[-+*]\s+(.+)$/)
            const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/)
            if (unordered || ordered) {
                const nextList = unordered ? 'ul' : 'ol'
                if (list && list !== nextList) closeList()
                if (!list) { list = nextList; output.push(`<${list}>`) }
                output.push(`<li>${renderInline((unordered || ordered)[1])}</li>`)
                continue
            }
            closeList()
            if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { output.push('<hr>'); continue }
            const heading = line.match(/^\s*(#{1,3})\s+(.+)$/)
            if (heading) { const level = heading[1].length + 1; output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`); continue }
            const quote = line.match(/^\s*>\s?(.*)$/)
            if (quote) { output.push(`<blockquote>${renderInline(quote[1])}</blockquote>`); continue }
            output.push(`<p>${renderInline(line)}</p>`)
        }
        closeList()
        return output.join('')
    }

    function markdownToPlainText(value, maxLength = 500) {
        return String(value || '')
            .replace(/\[([^\]]+)\]\((?:https:\/\/)?[^)]+\)/gi, '$1')
            .replace(/^\s{0,3}#{1,6}\s+/gm, '')
            .replace(/^\s*(?:[-+*]|\d+[.)])\s+/gm, '')
            .replace(/^\s*>\s?/gm, '')
            .replace(/[*_~`]/g, '')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, Math.max(0, Number(maxLength) || 500))
    }

    return Object.freeze({ escapeHtml, markdownToPlainText, renderMarkdown })
})
