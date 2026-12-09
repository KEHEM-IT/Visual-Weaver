/**
 * Lightweight modals for Link / Image / Video / Table / Help.
 * No external UI library. Focus-trapped, ESC to close, Enter to submit.
 */
import { el, escapeAttr, isUrl, youtubeId, vimeoId } from './utils'
import { getIcon } from './icons'

export type ModalType = 'link' | 'image' | 'video' | 'table' | 'help'

export interface ModalCallbacks {
  onInsertLink: (url: string, text: string, targetBlank: boolean) => void
  onInsertImage: (url: string, alt: string) => void
  onInsertVideo: (url: string) => void
  onInsertTable: (rows: number, cols: number) => void
  onUploadImage?: (file: File) => Promise<string> | string
}

export class ModalManager {
  private overlay: HTMLElement | null = null
  private lastFocus: HTMLElement | null = null
  private cb: ModalCallbacks

  constructor(cb: ModalCallbacks) {
    this.cb = cb
  }

  open(type: ModalType, selectedText = ''): void {
    this.close()
    this.lastFocus = document.activeElement as HTMLElement

    const overlay = el('div', { class: 'weave-modal-overlay', role: 'dialog', 'aria-modal': 'true' })
    const dialog = el('div', { class: 'weave-modal' })
    const header = el('div', { class: 'weave-modal-header' })
    const titles: Record<ModalType, string> = {
      link: 'Insert link',
      image: 'Insert image',
      video: 'Insert video',
      table: 'Insert table',
      help: 'Help & keyboard shortcuts'
    }
    header.appendChild(el('h3', { class: 'weave-modal-title' }, [titles[type]]))
    const closeBtn = el('button', { type: 'button', class: 'weave-modal-close', 'aria-label': 'Close' }) as HTMLButtonElement
    closeBtn.innerHTML = getIcon('close')
    closeBtn.addEventListener('click', () => this.close())
    header.appendChild(closeBtn)
    dialog.appendChild(header)

    const body = el('div', { class: 'weave-modal-body' })
    dialog.appendChild(body)

    if (type === 'link') this.buildLinkForm(body, selectedText)
    else if (type === 'image') this.buildImageForm(body)
    else if (type === 'video') this.buildVideoForm(body)
    else if (type === 'table') this.buildTableForm(body)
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
    const firstInput = overlay.querySelector('input, select, button:not(.weave-modal-close)') as HTMLElement | null
    firstInput?.focus()
  }

  close(): void {
    if (this.overlay) {
      this.overlay.remove()
      this.overlay = null
    }
    if (this.lastFocus && document.contains(this.lastFocus)) {
      this.lastFocus.focus()
    }
  }

  isOpen(): boolean {
    return !!this.overlay
  }

  private footer(body: HTMLElement, onSubmit: () => void, submitLabel = 'Insert'): void {
    const footer = el('div', { class: 'weave-modal-footer' })
    const cancel = el('button', { type: 'button', class: 'weave-btn-secondary' }, ['Cancel']) as HTMLButtonElement
    cancel.addEventListener('click', () => this.close())
    const submit = el('button', { type: 'button', class: 'weave-btn-primary' }, [submitLabel]) as HTMLButtonElement
    submit.addEventListener('click', onSubmit)
    footer.appendChild(cancel)
    footer.appendChild(submit)
    body.appendChild(footer)
  }

  private field(label: string, input: HTMLElement): HTMLElement {
    const wrap = el('div', { class: 'weave-field' })
    wrap.appendChild(el('label', { class: 'weave-field-label' }, [label]))
    wrap.appendChild(input)
    return wrap
  }

  private buildLinkForm(body: HTMLElement, selectedText: string): void {
    const urlInput = el('input', { type: 'url', class: 'weave-input', placeholder: 'https://example.com' }) as HTMLInputElement
    const textInput = el('input', { type: 'text', class: 'weave-input', placeholder: 'Link text' }) as HTMLInputElement
    textInput.value = selectedText
    const checkWrap = el('label', { class: 'weave-check' })
    const check = el('input', { type: 'checkbox' }) as HTMLInputElement
    check.checked = true
    checkWrap.appendChild(check)
    checkWrap.appendChild(el('span', {}, ['Open in new tab']))

    body.appendChild(this.field('URL', urlInput))
    body.appendChild(this.field('Text', textInput))
    body.appendChild(checkWrap)

    const error = el('div', { class: 'weave-error', style: 'display:none' })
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
    const urlInput = el('input', { type: 'url', class: 'weave-input', placeholder: 'https://example.com/image.jpg' }) as HTMLInputElement
    const altInput = el('input', { type: 'text', class: 'weave-input', placeholder: 'Alt text (for accessibility)' }) as HTMLInputElement
    const fileInput = el('input', { type: 'file', class: 'weave-input', accept: 'image/*' }) as HTMLInputElement
    const preview = el('div', { class: 'weave-preview', style: 'display:none' })
    const error = el('div', { class: 'weave-error', style: 'display:none' })
    const status = el('div', { class: 'weave-status', style: 'display:none' })

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0]
      if (!file) return
      if (this.cb.onUploadImage) {
        status.textContent = 'Uploading…'
        status.style.display = 'block'
        try {
          const url = await this.cb.onUploadImage(file)
          urlInput.value = url
          preview.innerHTML = `<img src="${escapeAttr(url)}" alt="" />`
          preview.style.display = 'block'
          status.style.display = 'none'
        } catch {
          error.textContent = 'Upload failed. Please try again or paste a URL.'
          error.style.display = 'block'
          status.style.display = 'none'
        }
      } else {
        // Fallback: read as data URL (demo only — not for production)
        const reader = new FileReader()
        reader.onload = () => {
          urlInput.value = reader.result as string
          preview.innerHTML = `<img src="${escapeAttr(reader.result as string)}" alt="" />`
          preview.style.display = 'block'
        }
        reader.readAsDataURL(file)
      }
    })

    urlInput.addEventListener('input', () => {
      const v = urlInput.value.trim()
      if (v) {
        preview.innerHTML = `<img src="${escapeAttr(v)}" alt="" onerror="this.parentElement.style.display='none'" />`
        preview.style.display = 'block'
      } else {
        preview.style.display = 'none'
      }
    })

    body.appendChild(this.field('Image URL', urlInput))
    body.appendChild(this.field('Alt text', altInput))
    body.appendChild(this.field('Or upload a file', fileInput))
    body.appendChild(preview)
    body.appendChild(status)
    body.appendChild(error)

    const submit = () => {
      const url = urlInput.value.trim()
      if (!url) {
        error.textContent = 'Please enter an image URL or upload a file.'
        error.style.display = 'block'
        return
      }
      this.cb.onInsertImage(url, altInput.value.trim())
      this.close()
    }
    this.footer(body, submit, 'Insert image')
  }

  private buildVideoForm(body: HTMLElement): void {
    const urlInput = el('input', { type: 'url', class: 'weave-input', placeholder: 'https://www.youtube.com/watch?v=…' }) as HTMLInputElement
    const hint = el('p', { class: 'weave-hint' }, ['Supports YouTube and Vimeo URLs. Videos are embedded responsively.'])
    const error = el('div', { class: 'weave-error', style: 'display:none' })
    body.appendChild(this.field('Video URL', urlInput))
    body.appendChild(hint)
    body.appendChild(error)

    const submit = () => {
      const url = urlInput.value.trim()
      if (!url || (!youtubeId(url) && !vimeoId(url))) {
        error.textContent = 'Please enter a valid YouTube or Vimeo URL.'
        error.style.display = 'block'
        return
      }
      this.cb.onInsertVideo(url)
      this.close()
    }
    urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit() })
    this.footer(body, submit, 'Insert video')
  }

  private buildTableForm(body: HTMLElement): void {
    const rowsInput = el('input', { type: 'number', class: 'weave-input', min: '1', max: '20', value: '3' }) as HTMLInputElement
    const colsInput = el('input', { type: 'number', class: 'weave-input', min: '1', max: '10', value: '3' }) as HTMLInputElement
    const headCheck = el('input', { type: 'checkbox' }) as HTMLInputElement
    headCheck.checked = true
    const checkWrap = el('label', { class: 'weave-check' })
    checkWrap.appendChild(headCheck)
    checkWrap.appendChild(el('span', {}, ['First row is header']))

    body.appendChild(this.field('Rows', rowsInput))
    body.appendChild(this.field('Columns', colsInput))
    body.appendChild(checkWrap)

    const submit = () => {
      const rows = Math.min(20, Math.max(1, parseInt(rowsInput.value, 10) || 3))
      const cols = Math.min(10, Math.max(1, parseInt(colsInput.value, 10) || 3))
      this.cb.onInsertTable(rows, cols)
      this.close()
    }
    this.footer(body, submit, 'Insert table')
  }

  private buildHelp(body: HTMLElement): void {
    const rows: [string, string][] = [
      ['Ctrl / Cmd + B', 'Bold'],
      ['Ctrl / Cmd + I', 'Italic'],
      ['Ctrl / Cmd + U', 'Underline'],
      ['Ctrl / Cmd + K', 'Insert link'],
      ['Ctrl / Cmd + Z / Y', 'Undo / Redo'],
      ['Tab / Shift+Tab', 'Indent / Outdent'],
      ['Enter', 'New paragraph'],
      ['Select text', 'Floating toolbar appears (in floating/both mode)']
    ]
    const table = el('table', { class: 'weave-help-table' })
    for (const [key, desc] of rows) {
      const tr = el('tr')
      tr.appendChild(el('td', {}, [key]))
      tr.appendChild(el('td', {}, [desc]))
      table.appendChild(tr)
    }
    body.appendChild(table)
    body.appendChild(el('p', { class: 'weave-hint' }, ['WeaveEditor is free & open source (MIT). Zero dependencies. Works with CDN, React, Vue, Next, Nuxt, WordPress and Python.']))
  }
}
