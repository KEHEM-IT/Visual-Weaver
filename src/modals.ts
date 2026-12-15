/**
 * Lightweight modals for Link / Image / Video / Table / Help.
 * No external UI library. Focus-trapped, ESC to close, Enter to submit.
 */
import { el, isUrl, imageSource, videoEmbedUrl, fileToDataUrl } from './utils'
import { getIcon } from './icons'
import type { VisualWeaverOptions } from './types'

type ModalTheme = NonNullable<VisualWeaverOptions['theme']>

export type ModalType = 'link' | 'image' | 'video' | 'table' | 'reference' | 'math' | 'help'

export interface MathDraft { latex: string; display: boolean }

export interface ModalCallbacks {
  onInsertLink: (url: string, text: string, targetBlank: boolean) => void
  onInsertImage: (url: string, alt: string, caption: string) => void
  onInsertVideo: (url: string) => void
  onInsertReference: (number: string, text: string, url: string) => string | null
  onRenderMath: (latex: string, display: boolean) => string
  onCloseMath: (editingExisting: boolean) => void
  onLiveMath: (latex: string, math: string) => string | null
  onInsertTable: (rows: number, cols: number, header: boolean) => void
  onUploadImage?: (file: File) => Promise<string> | string
}

export class ModalManager {
  private overlay: HTMLElement | null = null
  private mathSession: boolean | null = null
  private lastFocus: HTMLElement | null = null
  private cb: ModalCallbacks

  constructor(cb: ModalCallbacks, private theme: ModalTheme = 'light') {
    this.cb = cb
  }

  setTheme(theme: ModalTheme): void {
    this.theme = theme
    this.overlay?.setAttribute('data-theme', theme)
  }

  open(type: ModalType, selectedText = '', mathDraft?: MathDraft): void {
    this.close()
    if (type === 'math') this.mathSession = !!mathDraft
    this.lastFocus = document.activeElement as HTMLElement

    const overlay = el('div', { class: 'visual-weaver-modal-overlay', 'data-theme': this.theme, role: 'dialog', 'aria-modal': 'true' })
    const dialog = el('div', { class: 'visual-weaver-modal' })
    const header = el('div', { class: 'visual-weaver-modal-header' })
    const titles: Record<ModalType, string> = {
      link: 'Insert link',
      image: 'Insert image',
      video: 'Insert video',
      table: 'Insert table',
      reference: 'Insert reference',
      math: mathDraft ? 'Edit math formula' : 'Insert math formula',
      help: 'Help & keyboard shortcuts'
    }
    header.appendChild(el('h3', { class: 'visual-weaver-modal-title' }, [titles[type]]))
    const closeBtn = el('button', { type: 'button', class: 'visual-weaver-modal-close', 'aria-label': 'Close' }) as HTMLButtonElement
    closeBtn.innerHTML = getIcon('close')
    closeBtn.addEventListener('click', () => this.close())
    header.appendChild(closeBtn)
    dialog.appendChild(header)

    const body = el('div', { class: 'visual-weaver-modal-body' })
    dialog.appendChild(body)

    if (type === 'link') this.buildLinkForm(body, selectedText)
    else if (type === 'image') this.buildImageForm(body)
    else if (type === 'video') this.buildVideoForm(body)
    else if (type === 'table') this.buildTableForm(body)
    else if (type === 'reference') this.buildReferenceForm(body, selectedText)
    else if (type === 'math') this.buildMathForm(body, mathDraft)
    else if (type === 'help') this.buildHelp(body)

    overlay.appendChild(dialog)
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) this.close()
    })
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close()
    })
    document.body.appendChild(overlay)
    this.overlay = overlay

    // Focus first input
    const firstInput = overlay.querySelector('textarea, input, select, button:not(.visual-weaver-modal-close)') as HTMLElement | null
    firstInput?.focus()
  }

  close(): void {
    const restoreFocus = this.overlay?.contains(document.activeElement)
    if (this.overlay) {
      this.overlay.remove()
      this.overlay = null
    }
    if (restoreFocus && this.lastFocus && document.contains(this.lastFocus)) {
      this.lastFocus.focus()
    }
    this.lastFocus = null
    const mathSession = this.mathSession
    this.mathSession = null
    if (mathSession !== null) this.cb.onCloseMath(mathSession)
  }

  isOpen(): boolean {
    return !!this.overlay
  }

  private footer(body: HTMLElement, onSubmit: () => void, submitLabel = 'Insert'): HTMLButtonElement {
    const footer = el('div', { class: 'visual-weaver-modal-footer' })
    const cancel = el('button', { type: 'button', class: 'visual-weaver-btn-secondary' }, ['Cancel']) as HTMLButtonElement
    cancel.addEventListener('click', () => this.close())
    const submit = el('button', { type: 'button', class: 'visual-weaver-btn-primary' }, [submitLabel]) as HTMLButtonElement
    submit.addEventListener('click', onSubmit)
    footer.appendChild(cancel)
    footer.appendChild(submit)
    body.appendChild(footer)
    return submit
  }

  private field(label: string, input: HTMLElement): HTMLElement {
    const wrap = el('div', { class: 'visual-weaver-field' })
    wrap.appendChild(el('label', { class: 'visual-weaver-field-label' }, [label, input]))
    return wrap
  }

  private buildReferenceForm(body: HTMLElement, number: string): void {
    const num = el('input', { type: 'text', inputmode: 'numeric', class: 'visual-weaver-input' })
    num.value = number
    const citation = el('input', { type: 'text', class: 'visual-weaver-input', placeholder: 'A Brief History of Time — Stephen Hawking' })
    const url = el('input', { type: 'url', class: 'visual-weaver-input', placeholder: 'https://example.com/source' })
    const error = el('p', { class: 'visual-weaver-error', role: 'alert' })
    error.hidden = true
    body.append(this.field('Reference number', num), this.field('Reference text', citation), this.field('Source URL (optional)', url), error)
    const submit = () => {
      const message = this.cb.onInsertReference(num.value.trim(), citation.value.trim(), url.value.trim())
      if (!message) { this.close(); return }
      error.textContent = message
      error.hidden = false
    }
    this.footer(body, submit, 'Insert reference')
    body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); submit() } })
  }

  private buildLinkForm(body: HTMLElement, selectedText: string): void {
    const urlInput = el('input', { type: 'url', class: 'visual-weaver-input', placeholder: 'https://example.com' }) as HTMLInputElement
    const textInput = el('input', { type: 'text', class: 'visual-weaver-input', placeholder: 'Link text' }) as HTMLInputElement
    textInput.value = selectedText
    const checkWrap = el('label', { class: 'visual-weaver-check' })
    const check = el('input', { type: 'checkbox' }) as HTMLInputElement
    check.checked = true
    checkWrap.appendChild(check)
    checkWrap.appendChild(el('span', {}, ['Open in new tab']))

    body.appendChild(this.field('URL', urlInput))
    body.appendChild(this.field('Text', textInput))
    body.appendChild(checkWrap)

    const error = el('div', { class: 'visual-weaver-error', style: 'display:none' })
    body.appendChild(error)

    const submit = () => {
      let url = urlInput.value.trim()
      if (!url) {
        error.textContent = 'Please enter a URL.'
        error.style.display = 'block'
        return
      }
      if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) url = `https://${url}`
      if (!isUrl(url)) {
        error.textContent = 'That URL does not look valid.'
        error.style.display = 'block'
        return
      }
      this.cb.onInsertLink(url, textInput.value.trim() || url, check.checked)
      this.close()
    }
    urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit() })
    this.footer(body, submit, 'Insert link')
  }

  private buildImageForm(body: HTMLElement): void {
    const input = (type: string, placeholder: string) => el('input', { type, class: 'visual-weaver-input', placeholder })
    const url = input('text', 'https://example.com/image.jpg')
    const alt = input('text', 'Describe the image')
    const caption = input('text', 'Optional visible caption')
    const file = input('file', '')
    file.accept = 'image/*'
    const preview = el('div', { class: 'visual-weaver-preview' })
    const status = el('p', { class: 'visual-weaver-status', role: 'status' })
    body.append(this.field('Image URL', url), this.field('Alt text', alt), this.field('Caption', caption), this.field('Or upload a file', file), preview, status)
    let verified: string | null = null
    let request = 0
    const submit = this.footer(body, () => {
      if (!verified || submit.disabled) return
      this.cb.onInsertImage(verified, alt.value.trim(), caption.value.trim())
      this.close()
    }, 'Insert image')
    submit.disabled = true
    const clear = (text: string) => {
      verified = null
      submit.disabled = true
      preview.replaceChildren()
      status.textContent = text
      return ++request
    }
    const show = () => {
      const candidate = url.value.trim()
      const source = candidate && imageSource(candidate)
      const id = clear(source ? 'Loading image preview…' : 'Enter a valid image URL or choose a file.')
      if (!source) return
      const img = el('img', { alt: 'Image preview' })
      img.onload = () => {
        if (id !== request || !body.isConnected || !img.naturalWidth) return
        verified = source
        submit.disabled = false
        status.textContent = 'Image preview ready.'
      }
      img.onerror = () => {
        if (id === request) clear('Image preview unavailable. Check the URL or choose another file.')
      }
      preview.append(img)
      img.src = source
    }
    url.addEventListener('input', show)
    file.addEventListener('change', async () => {
      const selected = file.files?.[0]
      if (!selected) return
      url.value = ''
      const id = clear('Preparing image…')
      try {
        const source = this.cb.onUploadImage ? await this.cb.onUploadImage(selected) : await fileToDataUrl(selected)
        if (id !== request || !body.isConnected) return
        url.value = source
        show()
      } catch {
        if (id === request) clear('Could not upload or preview the image. Try another file or URL.')
      }
    })
  }

  private buildVideoForm(body: HTMLElement): void {
    const url = el('input', { type: 'url', class: 'visual-weaver-input', placeholder: 'Public YouTube, Vimeo or Facebook URL' })
    const preview = el('div', { class: 'visual-weaver-preview' })
    const status = el('p', { class: 'visual-weaver-status', role: 'status' }, ['Paste a public YouTube, Vimeo or Facebook URL to preview it.'])
    body.append(this.field('Video URL', url), preview, status)
    let candidate = ''
    let pending = 0
    let timeout = 0
    const submit = this.footer(body, () => {
      if (submit.disabled || !candidate || candidate !== url.value.trim()) return
      this.cb.onInsertVideo(candidate)
      this.close()
    }, 'Insert video')
    const reset = () => {
      window.clearTimeout(pending)
      window.clearTimeout(timeout)
      candidate = ''
      submit.disabled = true
      preview.replaceChildren()
    }
    reset()
    url.addEventListener('input', () => {
      reset()
      const original = url.value.trim()
      const embed = videoEmbedUrl(original)
      if (!embed) { status.textContent = 'Enter a supported public video URL.'; return }
      status.textContent = 'Loading video preview…'
      pending = window.setTimeout(() => {
        if (!body.isConnected) return
        const frame = el('iframe', { title: 'Video preview', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' })
        const unavailable = (message: string) => {
          if (!frame.isConnected) return
          reset()
          status.textContent = message
        }
        timeout = window.setTimeout(() => unavailable('Video preview timed out. Check the link and try again.'), 15000)
        frame.addEventListener('load', () => {
          if (!frame.isConnected) return
          window.clearTimeout(timeout)
          // Cross-origin iframe load reports navigation, not provider playback success.
          candidate = original
          submit.disabled = false
          status.textContent = 'Preview loaded. Try playing it to check that embedding is allowed.'
        }, { once: true })
        frame.addEventListener('error', () => unavailable('Video preview unavailable. Try another link.'), { once: true })
        frame.src = embed
        preview.append(frame)
      }, 350)
    })
  }

  private buildMathForm(body: HTMLElement, draft?: MathDraft): void {
    const input = el('textarea', { class: 'visual-weaver-input', rows: '4', maxlength: '4000', spellcheck: 'false' })
    input.placeholder = String.raw`\frac{a}{b} + \sqrt{x}`
    const display = el('input', { type: 'checkbox' })
    input.value = draft?.latex ?? ''
    display.checked = draft?.display ?? false
    const preview = el('div', { class: 'visual-weaver-math-preview', 'aria-label': 'Formula preview' })
    const status = el('p', { class: 'visual-weaver-status', role: 'status' }, ['Enter LaTeX without dollar signs to preview your formula.'])
    body.append(this.field('LaTeX formula', input), el('label', { class: 'visual-weaver-check' }, [display, 'Display on its own line']), preview, status)
    const footer = el('div', { class: 'visual-weaver-modal-footer' })
    const done = el('button', { type: 'button', class: 'visual-weaver-btn-primary' }, ['Done'])
    done.onclick = () => this.close()
    footer.append(done)
    body.append(footer)
    let applied = draft ? JSON.stringify([draft.latex.trim(), draft.display]) : ''
    const update = () => {
      const latex = input.value.trim()
      if (!latex) {
        preview.replaceChildren()
        status.textContent = 'Enter LaTeX. Valid formulas update the editor automatically.'
        return
      }
      try {
        const math = this.cb.onRenderMath(latex, display.checked)
        const key = JSON.stringify([latex, display.checked])
        if (applied !== key) {
          const active = document.activeElement
          const error = this.cb.onLiveMath(latex, math)
          if (active instanceof HTMLElement && body.contains(active) && document.activeElement !== active) active.focus({ preventScroll: true })
          if (error) throw new Error(error)
          applied = key
        }
        preview.innerHTML = math
        status.textContent = 'Formula is up to date in the editor.'
      } catch (error) {
        status.textContent = (error instanceof Error ? error.message : 'Invalid LaTeX formula.') + ' The last valid equation is unchanged.'
      }
    }
    input.addEventListener('input', update)
    display.addEventListener('change', update)
    if (draft) update()
  }

  private buildTableForm(body: HTMLElement): void {
    const rowsInput = el('input', { type: 'number', class: 'visual-weaver-input', min: '1', max: '20', value: '3' }) as HTMLInputElement
    const colsInput = el('input', { type: 'number', class: 'visual-weaver-input', min: '1', max: '10', value: '3' }) as HTMLInputElement
    const headCheck = el('input', { type: 'checkbox' }) as HTMLInputElement
    headCheck.checked = true
    const checkWrap = el('label', { class: 'visual-weaver-check' })
    checkWrap.appendChild(headCheck)
    checkWrap.appendChild(el('span', {}, ['First row is header']))

    const sizeFields = el('div', { class: 'visual-weaver-table-size-fields' }, [this.field('Rows', rowsInput), this.field('Columns', colsInput)])
    const grid = el('div', { class: 'visual-weaver-table-picker', role: 'group', 'aria-label': 'Choose table size visually' })
    const hint = el('p', { class: 'visual-weaver-hint' }, ['Choose a size below or enter the dimensions above.'])
    const status = el('p', { class: 'visual-weaver-status visual-weaver-table-picker-status', role: 'status' })
    const maxRows = 8, maxCols = 10
    const cells: HTMLButtonElement[][] = []
    let focusIndex = 0
    const read = (input: HTMLInputElement) => Math.min(Number(input.max), Math.max(1, Math.trunc(input.valueAsNumber) || 1))
    const setTab = (index: number) => {
      const flat = cells.flat()
      flat[focusIndex].tabIndex = -1
      focusIndex = index
      flat[index].tabIndex = 0
    }
    const paint = (previewRows?: number, previewCols?: number) => {
      const rows = read(rowsInput), cols = read(colsInput)
      const r = previewRows ?? rows, c = previewCols ?? cols
      status.textContent = `${r} rows × ${c} columns${previewRows ? ' (preview)' : ''}`
      cells.forEach((line, y) => line.forEach((button, x) => {
        button.classList.toggle('visual-weaver-table-picker-filled', y < r && x < c)
        button.setAttribute('aria-pressed', String(y + 1 === rows && x + 1 === cols))
      }))
    }
    for (let y = 0; y < maxRows; y++) {
      const line: HTMLButtonElement[] = []
      cells.push(line)
      for (let x = 0; x < maxCols; x++) {
        const button = el('button', { type: 'button', 'aria-label': `${y + 1} ${y === 0 ? 'row' : 'rows'} by ${x + 1} ${x === 0 ? 'column' : 'columns'}` })
        button.tabIndex = -1
        button.addEventListener('pointerenter', () => paint(y + 1, x + 1))
        button.addEventListener('focus', () => { setTab(y * maxCols + x); paint(y + 1, x + 1) })
        button.addEventListener('click', () => {
          rowsInput.value = String(y + 1)
          colsInput.value = String(x + 1)
          setTab(y * maxCols + x)
          paint()
        })
        button.addEventListener('keydown', event => {
          const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
          const move = moves[event.key]
          if (!move) return
          event.preventDefault()
          cells[Math.min(maxRows - 1, Math.max(0, y + move[0]))][Math.min(maxCols - 1, Math.max(0, x + move[1]))].focus()
        })
        line.push(button)
        grid.append(button)
      }
    }
    const sync = () => {
      setTab((Math.min(maxRows, read(rowsInput)) - 1) * maxCols + Math.min(maxCols, read(colsInput)) - 1)
      paint()
    }
    for (const input of [rowsInput, colsInput]) input.addEventListener('input', sync)
    grid.addEventListener('pointerleave', () => paint())
    grid.addEventListener('focusout', event => { if (!grid.contains(event.relatedTarget as Node | null)) paint() })
    body.append(sizeFields, hint, grid, status, checkWrap)
    sync()
    const submit = () => {
      this.cb.onInsertTable(read(rowsInput), read(colsInput), headCheck.checked)
      this.close()
    }
    this.footer(body, submit, 'Insert table')
  }

  private buildHelp(body: HTMLElement): void {
    const rows: [string, string][] = [
      ['Ctrl / Cmd + B', 'Bold'],
      ['Ctrl / Cmd + I', 'Italic'],
      ['Ctrl / Cmd + U', 'Underline'],
      ['Ctrl / Cmd + Shift + X', 'Strikethrough'],
      ['Ctrl / Cmd + Shift + .', 'Superscript'],
      ['Ctrl / Cmd + Shift + ,', 'Subscript'],
      ['Ctrl / Cmd + K', 'Insert link'],
      ['Ctrl / Cmd + Z / Y', 'Undo / Redo'],
      ['Enter', 'New paragraph'],
      ['Select text', 'Floating toolbar appears (in floating/both mode)']
    ]
    const table = el('table', { class: 'visual-weaver-help-table' })
    for (const [key, desc] of rows) {
      const tr = el('tr')
      tr.appendChild(el('td', {}, [key]))
      tr.appendChild(el('td', {}, [desc]))
      table.appendChild(tr)
    }
    body.appendChild(table)
    body.appendChild(el('p', { class: 'visual-weaver-hint' }, ['Visual Weaver is free & open source (MIT). Zero dependencies. Works with CDN, React, Vue, Next, Nuxt, WordPress and Python.']))
  }
}
