import { el } from './utils'

export function addReference(editable: HTMLElement, number: string, text: string, url = ''): string | null {
    if (!/^[1-9]\d{0,5}$/.test(number)) return 'Enter a positive reference number (up to six digits).'
    if (!text.trim()) return 'Enter the reference text.'
    let source = ''
    if (url) {
      try {
        const parsed = new URL(url)
        if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error()
        source = parsed.href
      } catch { return 'Enter a valid http or https source URL.' }
    }
    const references = editable.querySelector<HTMLDivElement>(':scope > .visual-weaver-references')
    const list = references?.querySelector<HTMLOListElement>(':scope > ol')
    if (list?.querySelector(`li[value="${number}"]`)) return `Reference ${number} already exists. Choose a different number.`
    const selection = window.getSelection()
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null
    if (!range || !editable.contains(range.commonAncestorContainer)) return 'Place the cursor inside the article.'
    for (const node of [range.startContainer, range.endContainer]) {
      const element = node instanceof Element ? node : node.parentElement
      if (element?.closest('a, .visual-weaver-references')) return 'Place the citation in the article, outside existing links and references.'
    }
    if (!range.collapsed && range.toString().trim() !== number) {
      // Keep selected article text intact; put the citation after it.
      selection!.collapse(range.endContainer, range.endOffset)
    }
    const key = `visual-weaver-ref-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`
    const marker = el('sup', { class: 'visual-weaver-reference-marker', id: `${key}-cite` }, [el('a', { href: `#${key}`, 'aria-label': `Go to reference ${number}` }, [number])])
    document.execCommand('insertHTML', false, marker.outerHTML)
    if (!editable.querySelector(`#${key}-cite`)) return 'The browser could not insert the citation at this position.'
    const backlink = el('a', { class: 'visual-weaver-reference-backlink', href: `#${key}-cite`, 'aria-label': `Back to citation ${number}`, title: `Back to citation ${number}` }, ['⚓︎'])
    const entry = el('li', { id: key, value: number }, [source ? el('a', { href: source }, [text.trim()]) : text.trim(), ' ', backlink])
    const section = references ?? el('div', { class: 'visual-weaver-references' }, [el('h2', {}, ['References:']), el('hr')])
    const entries = list ?? el('ol')
    if (!list) section.append(entries)
    const next = Array.from(entries.children).find(item => Number(item.getAttribute('value')) > Number(number))
    entries.insertBefore(entry, next ?? null)
    if (editable.lastElementChild !== section) editable.append(section)
  return null
}
