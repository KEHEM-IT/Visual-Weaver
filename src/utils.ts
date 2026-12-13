import { cleanMath, MATH_NAMESPACE } from './math'
/**
 * Small DOM + HTML helpers. No dependencies.
 */

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | undefined> = {},
  children: (string | Node)[] = []
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue
    if (k === 'class') node.className = v as string
    else if (k === 'html') node.innerHTML = v as string
    else if (k.startsWith('data-') || k.startsWith('aria-')) node.setAttribute(k, String(v))
    else if (v === true) node.setAttribute(k, '')
    else node.setAttribute(k, String(v))
  }
  for (const child of children) {
    if (typeof child === 'string') node.appendChild(document.createTextNode(child))
    else node.appendChild(child)
  }
  return node
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function escapeAttr(str: string): string {
  return escapeHtml(str)
}

/** Very small sanitizer: strips script/style/iframe(on*), javascript: URLs. Not a full DOMPurify replacement — use DOMPurify in production for untrusted HTML. */
const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'sub', 'sup', 'small', 'mark',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'a', 'img', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  'hr', 'div', 'span', 'figure', 'figcaption', 'video', 'source', 'iframe',
  'font', 'center'
])

export function sanitizeHtml(html: string): string {
  if (!html) return ''
  const template = document.createElement('template')
  template.innerHTML = html
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT)
  const toRemove: Element[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode as Element
    const tag = node.tagName.toLowerCase()
    if (node.namespaceURI === MATH_NAMESPACE && tag === 'math') {
      cleanMath(node)
      // The subtree was sanitized independently using the MathML allowlist.
      // Move the walker to the last element in this MathML subtree.
      let last = node
      while (last.lastElementChild) last = last.lastElementChild
      walker.currentNode = last
      continue
    }
    if (!ALLOWED_TAGS.has(tag)) {
      toRemove.push(node)
      continue
    }
    // Strip event handlers and javascript: URLs
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase()
      const value = attr.value.trim().toLowerCase()
      if (name.startsWith('on') || name === 'style' && /expression|javascript:/i.test(attr.value)) {
        node.removeAttribute(attr.name)
      }
      if ((name === 'href' || name === 'src' || name === 'xlink:href') && (value.startsWith('javascript:') || value.startsWith('data:text/html'))) {
        node.removeAttribute(attr.name)
      }
    }
    if (tag === 'iframe') {
      const src = node.getAttribute('src') || ''
      node.removeAttribute('srcdoc')
      if (!isAllowedEmbed(src)) {
        toRemove.push(node)
      } else {
        node.setAttribute('loading', 'lazy')
        node.setAttribute('allowfullscreen', '')
        node.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
      }
    }
    if (tag === 'img') {
      node.setAttribute('loading', 'lazy')
      if (!node.hasAttribute('alt')) node.setAttribute('alt', '')
    }
  }
  for (const node of toRemove) {
    // Unwrap disallowed tags but keep children (except script/style which are dropped entirely)
    const tag = node.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'object' || tag === 'embed' || tag === 'form') {
      node.remove()
    } else {
      const parent = node.parentNode
      if (parent) {
        while (node.firstChild) parent.insertBefore(node.firstChild, node)
        parent.removeChild(node)
      }
    }
  }
  return template.innerHTML
}

export function prettyHtml(html: string): string {
  // Lightweight formatter for code view: one block element per line
  const blockTags = ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'table', 'tr', 'blockquote', 'pre', 'hr', 'figure']
  let formatted = html
  for (const tag of blockTags) {
    formatted = formatted.replace(new RegExp(`(<${tag}[\\s>])`, 'gi'), '\n$1')
    formatted = formatted.replace(new RegExp(`(</${tag}>)`, 'gi'), '$1\n')
  }
  return formatted
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}

export function youtubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1]
  }
  return null
}

export function vimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(\d+)/)
  return m ? m[1] : null
}

export function isAllowedEmbed(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
    return ((url.hostname === 'www.youtube-nocookie.com' || url.hostname === 'www.youtube.com') && /^\/embed\/[\w-]{11}$/.test(url.pathname)) ||
      (url.hostname === 'player.vimeo.com' && /^\/video\/\d+$/.test(url.pathname)) ||
      (url.hostname === 'www.facebook.com' && url.pathname === '/plugins/video.php')
  } catch { return false }
}

export function videoEmbedUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null
    const host = url.hostname.replace(/^www\./, '')
    if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
      const parts = url.pathname.split('/')
      const id = host === 'youtu.be' ? parts[1] : url.pathname === '/watch' ? url.searchParams.get('v') : ['shorts','embed','live'].includes(parts[1]) ? parts[2] : null
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1]
      return id ? `https://player.vimeo.com/video/${id}` : null
    }
    if (['facebook.com','m.facebook.com','fb.watch'].includes(host) && (host === 'fb.watch' || /\/(?:videos|watch|reel|share)(?:\/|$)/.test(url.pathname))) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false`
    }
  } catch { /* Invalid URL */ }
  return null
}

export function imageSource(value: string): string | null {
  if (/^data:image\/(?:png|jpeg|gif|webp|avif|bmp);base64,[a-z0-9+/=]+$/i.test(value)) return value
  try {
    const url = new URL(value, document.baseURI)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch { return null }
}

export function debounce<T extends (...args: any[]) => void>(fn: T, wait = 150): T {
  let timeout: ReturnType<typeof setTimeout> | null = null
  return ((...args: any[]) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => fn(...args), wait)
  }) as T
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function isUrl(str: string): boolean {
  try {
    const u = new URL(str)
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:'
  } catch {
    return false
  }
}

export function normalizeHeight(h: number | string | undefined, fallback: number): string {
  if (h === undefined) return `${fallback}px`
  if (typeof h === 'number') return `${h}px`
  return h
}

export function countWords(text: string): { words: number; chars: number; charsNoSpace: number } {
  const trimmed = text.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  return { words, chars: text.length, charsNoSpace: text.replace(/\s/g, '').length }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
