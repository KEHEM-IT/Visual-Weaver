(() => {
  const root = document.documentElement
  document.addEventListener('DOMContentLoaded', () => {
    const menuTrigger = document.querySelector<HTMLButtonElement>('.mobile-nav-trigger')
    const drawer = document.querySelector<HTMLDialogElement>('#mobile-site-menu')
    if (menuTrigger && drawer && typeof drawer.showModal === 'function') {
      const mobile = window.matchMedia('(max-width: 760px)')
      root.classList.add('has-mobile-nav')
      menuTrigger.addEventListener('click', () => {
        if (!mobile.matches || drawer.open) return
        drawer.showModal()
        menuTrigger.setAttribute('aria-expanded', 'true')
        root.classList.add('mobile-nav-open')
      })
      drawer.querySelector('[data-close-site-menu]')?.addEventListener('click', () => drawer.close())
      drawer.addEventListener('click', event => {
        if (event.target !== drawer) return
        const box = drawer.getBoundingClientRect()
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) drawer.close()
      })
      drawer.addEventListener('close', () => {
        menuTrigger.setAttribute('aria-expanded', 'false')
        root.classList.remove('mobile-nav-open')
        if (mobile.matches) menuTrigger.focus({ preventScroll: true })
      })
      window.addEventListener('resize', () => {
        if (!mobile.matches && drawer.open) drawer.close()
      })
    }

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
      for (const code of document.querySelectorAll<HTMLElement>('.docs-content pre code')) {
        if (code.dataset.highlighted) continue
        if (code.childElementCount) code.textContent = code.textContent ?? ''
        hljs.highlightElement(code)
      }
    }
    document.getElementById('doc-highlighter')?.addEventListener('load', highlight, { once: true })
    highlight()

    const topbar = document.querySelector<HTMLElement>('.docs-topbar')
    if (topbar && typeof ResizeObserver !== 'undefined') {
      const measure = () => root.style.setProperty('--docs-topbar-height', `${topbar.offsetHeight}px`)
      new ResizeObserver(measure).observe(topbar)
      measure()
    }

    document.querySelector<HTMLButtonElement>('[data-open-playground]')?.addEventListener('click', () => {
      const target = document.getElementById('docs-content')
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    })

    function wireCopy(button: HTMLButtonElement, read: () => string) {
      button.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(read()); button.textContent = 'Copied' }
        catch { button.textContent = 'Select code to copy' }
        window.setTimeout(() => { button.textContent = 'Copy' }, 1600)
      })
    }
    const installCopy = document.querySelector<HTMLButtonElement>('[data-copy-install]')
    if (installCopy && typeof navigator.clipboard?.writeText === 'function') {
      installCopy.hidden = false
      wireCopy(installCopy, () => 'npm install visual-weaver')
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
