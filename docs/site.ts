(() => {
  const root = document.documentElement
  const themeKey = 'visual-weaver-doc-theme'
  type Theme = 'light' | 'dark' | 'auto'
  const isTheme = (value: string | null): value is Theme => value === 'light' || value === 'dark' || value === 'auto'
  let preference: Theme = 'auto'
  try {
    const saved = localStorage.getItem(themeKey)
    if (isTheme(saved)) preference = saved
  } catch { /* Storage may be unavailable. */ }
  root.dataset.docTheme = preference

  document.addEventListener('DOMContentLoaded', () => {
    const skip = document.querySelector<HTMLButtonElement>('.docs-skip')
    if (skip) {
      skip.hidden = false
      skip.addEventListener('click', () => {
        const content = document.getElementById('docs-content')
        content?.focus({ preventScroll: true })
        content?.scrollIntoView({ block: 'start' })
      })
    }

    function highlight() {
      const { hljs } = window as Window & { hljs?: { highlightElement: (code: HTMLElement) => void } }
      if (!hljs) return
      for (const code of document.querySelectorAll<HTMLElement>('.docs-content pre code, .hero-code pre code')) {
        if (code.dataset.highlighted) continue
        // The hero has local fallback colors. Hand only plain snippet text to the highlighter.
        if (code.childElementCount) code.textContent = code.textContent ?? ''
        hljs.highlightElement(code)
      }
    }
    document.getElementById('doc-highlighter')?.addEventListener('load', highlight, { once: true })
    highlight()

    const select = document.querySelector<HTMLSelectElement>('#doc-theme')
    if (select) {
      select.value = preference
      select.addEventListener('change', () => {
        if (!isTheme(select.value)) return
        root.dataset.docTheme = select.value
        document.dispatchEvent(new Event('visual-weaver-site-theme'))
        try { localStorage.setItem(themeKey, select.value) } catch { /* Apply for this page only. */ }
      })
    }

    const topbar = document.querySelector<HTMLElement>('.docs-topbar')
    if (topbar && typeof ResizeObserver !== 'undefined') {
      const measure = () => root.style.setProperty('--docs-topbar-height', `${topbar.offsetHeight}px`)
      new ResizeObserver(measure).observe(topbar)
      measure()
    }

    const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.hero-tabs [role="tab"]'))
    function activate(tab: HTMLButtonElement, focus = false) {
      for (const button of tabs) {
        const active = button === tab
        button.setAttribute('aria-selected', String(active))
        button.tabIndex = active ? 0 : -1
        const panel = document.getElementById(button.getAttribute('aria-controls') ?? '')
        if (panel) panel.hidden = !active
      }
      if (focus) tab.focus()
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab))
      tab.addEventListener('keydown', event => {
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : -1
        if (next === -1) return
        event.preventDefault()
        activate(tabs[next], true)
      })
    })

    function wireCopy(button: HTMLButtonElement, read: () => string) {
      button.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(read()); button.textContent = 'Copied' }
        catch { button.textContent = 'Select code to copy' }
        window.setTimeout(() => { button.textContent = 'Copy' }, 1600)
      })
    }
    const heroCopy = document.querySelector<HTMLButtonElement>('[data-copy-hero]')
    if (heroCopy && typeof navigator.clipboard?.writeText === 'function') {
      heroCopy.hidden = false
      wireCopy(heroCopy, () => document.querySelector('.hero-code [role="tabpanel"]:not([hidden]) pre')?.textContent?.trim() ?? '')
    }
    const labels: Record<string, string> = { bash: 'Terminal', css: 'CSS', html: 'HTML', javascript: 'JavaScript', plaintext: 'Text', python: 'Python', typescript: 'TypeScript', xml: 'HTML' }
    for (const pre of document.querySelectorAll<HTMLPreElement>('.docs-content pre')) {
      const wrapper = document.createElement('div')
      wrapper.className = 'snippet'
      pre.before(wrapper)
      const header = document.createElement('div')
      header.className = 'snippet-bar'
      const label = document.createElement('span')
      const language = Array.from(pre.querySelector('code')?.classList ?? [])
        .find(name => name.startsWith('language-'))?.slice('language-'.length)
      label.textContent = (language && labels[language]) || 'Example'
      header.append(label)
      if (typeof navigator.clipboard?.writeText === 'function') {
        const copy = document.createElement('button')
        copy.type = 'button'
        copy.className = 'copy-snippet'
        copy.textContent = 'Copy'
        wireCopy(copy, () => pre.textContent ?? '')
        header.append(copy)
      }
      wrapper.append(header, pre)
    }
  })
})()
