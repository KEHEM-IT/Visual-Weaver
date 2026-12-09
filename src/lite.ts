import { commandTool, nativeTool } from './tool-policy'
import { el, sanitizeHtml, normalizeHeight, countWords } from './utils'
import { LITE_TOOLBAR, LITE_FLOATING_TOOLBAR } from './lite-tools'
import { FloatingToolbarController } from './floating'
import { addReference } from './references'
import { resizeHandle } from './resize-handle'
import { getIcon } from './icons'
import type { ToolbarMode, VisualWeaverOptions as Options } from './types'

export type VisualWeaverLiteOptions = Pick<Options, 'height' | 'value' | 'placeholder' | 'theme' | 'wordCount' | 'mode' | 'sanitize' | 'autofocus' | 'readonly' | 'disabled' | 'spellcheck' | 'className' | 'toolbar' | 'floatingToolbar' | 'disabledTools' | 'resize'> & {
  onChange?: (html: string, text: string, editor: VisualWeaverLite) => void
  onReady?: (editor: VisualWeaverLite) => void
}

const tools: Record<string, [string, string]> = {
  undo: ['Undo','undo'], redo: ['Redo','redo'], bold: ['Bold','bold'], italic: ['Italic','italic'], underline: ['Underline','underline'],
  subscript: ['Subscript','subscript'], superscript: ['Superscript','superscript'], reference: ['Insert reference','reference'],
  ul: ['Bulleted list','insertUnorderedList'], ol: ['Numbered list','insertOrderedList'], link: ['Insert link','link'], clear: ['Clear formatting','removeFormat']
}

export class VisualWeaverLite {
  private blockedTools: Set<string>
  private root: HTMLElement
  private area: HTMLElement
  private source?: HTMLTextAreaElement
  private sourceHidden = false
  private abort = new AbortController()
  private floating?: FloatingToolbarController
  private saved?: Range
  private status?: HTMLElement
  private dialog?: HTMLDialogElement
  private dead = false
  private lastValue = ''

  constructor(target: string | HTMLElement, private options: VisualWeaverLiteOptions = {}) {
    const host = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
    if (!host) throw new Error('Visual Weaver Lite: target not found')
    this.source = host instanceof HTMLTextAreaElement ? host : undefined
    this.root = el('div', { class: `visual-weaver visual-weaver-lite ${options.className ?? ''}`, 'data-theme': options.theme ?? 'light' })
    this.root.style.setProperty('--visual-weaver-height', normalizeHeight(options.height, 300))
    this.area = el('div', { class: 'visual-weaver-editable', contenteditable: String(!options.readonly && !options.disabled), role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Rich text editor', 'data-placeholder': options.placeholder ?? 'Write something…', spellcheck: String(options.spellcheck !== false) })
    this.area.innerHTML = this.clean(options.value ?? this.source?.value ?? host.innerHTML)
    this.blockedTools = new Set(options.disabledTools)
    const allowed = (name: string) => Object.prototype.hasOwnProperty.call(tools, name) && !this.blockedTools.has(name)
    const topTools = (options.toolbar ?? LITE_TOOLBAR).flat().filter(allowed)
    const floatTools = (options.floatingToolbar ?? LITE_FLOATING_TOOLBAR).filter(allowed)
    const mode: ToolbarMode = options.mode ?? 'top'
    if (mode !== 'floating' && topTools.length) this.root.append(this.toolbar(topTools, false))
    this.root.append(this.area)
    if (options.wordCount !== false) {
      this.status = el('span', { class: 'visual-weaver-wordcount' })
      this.root.append(el('div', { class: 'visual-weaver-footer' }, [this.status, el('span', {}, ['Visual Weaver · ', el('a', { href: 'https://kehem.com', target: '_blank', rel: 'noopener noreferrer' }, ['KEHEM IT'])])]))
    }
    if (options.resize !== false) {
      const grip = resizeHandle('Resize editor height', () => this.area.offsetHeight, value => {
        this.area.style.height = `${Math.min(1200, Math.max(120, Math.round(value)))}px`
        this.area.style.minHeight = '0'
        this.area.style.maxHeight = 'none'
        this.floating?.hide()
      }, () => {}, true)
      grip.className = 'visual-weaver-editor-grip'
      this.root.append(grip)
    }
    if (mode !== 'top' && floatTools.length) {
      const bar = this.toolbar(floatTools, true)
      this.root.append(bar)
      this.floating = new FloatingToolbarController(bar, this.root, this.area)
    }
    if (this.source) {
      this.sourceHidden = this.source.hidden
      this.source.hidden = true
      this.source.after(this.root)
    } else host.replaceChildren(this.root)
    const { signal } = this.abort
    this.area.addEventListener('input', () => this.sync(), { signal })
    this.area.addEventListener('beforeinput', event => {
      if (this.blockedTools.has(nativeTool(event.inputType))) event.preventDefault()
    }, { signal })
    this.area.addEventListener('keydown', event => {
      if ((!event.ctrlKey && !event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if ((key === 'z' && this.blockedTools.has(event.shiftKey ? 'redo' : 'undo')) || (key === 'y' && this.blockedTools.has('redo'))) { event.preventDefault(); return }
      const cmd = event.shiftKey ? event.code === 'Period' ? 'superscript' : event.code === 'Comma' ? 'subscript' : '' : ({ b:'bold', i:'italic', u:'underline', k:'link' } as Record<string, string>)[key]
      if (cmd) { event.preventDefault(); this.run(cmd) }
    }, { signal })
    this.area.addEventListener('paste', event => {
      if (!event.clipboardData || options.sanitize === false) return
      const html = event.clipboardData.getData('text/html')
      if (html) { event.preventDefault(); this.exec('insertHTML', this.clean(html)) }
    }, { signal })
    this.area.addEventListener('click', event => {
      const anchor = (event.target as Element).closest('a')
      if (!anchor) return
      event.preventDefault()
      const href = anchor.getAttribute('href') ?? ''
      if (/^#visual-weaver-ref-[a-z0-9-]+$/i.test(href)) this.area.querySelector(href)?.scrollIntoView({ block: 'nearest' })
    }, { signal })
    document.addEventListener('selectionchange', () => {
      this.capture()
      if (this.dialog?.open) return
      this.floating?.scheduleShow()
      this.root.querySelectorAll<HTMLButtonElement>('button[data-toggle]').forEach(button => {
        const active = !!this.currentRange() && document.queryCommandState(button.dataset.toggle!)
        button.setAttribute('aria-pressed', String(active))
      })
    }, { signal })
    this.area.addEventListener('scroll', () => this.floating?.scheduleShow(), { signal, passive: true })
    window.addEventListener('resize', () => this.floating?.scheduleShow(), { signal })
    window.addEventListener('scroll', () => this.floating?.scheduleShow(), { signal, capture: true, passive: true })
    this.sync(false)
    if (options.autofocus) this.focus()
    options.onReady?.(this)
  }

  private toolbar(names: string[], floating: boolean): HTMLElement {
    const bar = el('div', { class: floating ? 'visual-weaver-floating-toolbar' : 'visual-weaver-toolbar', role:'toolbar', 'aria-label': floating ? 'Selection formatting' : 'Formatting toolbar' })
    for (const name of names) {
      const [label, cmd] = tools[name]
      const button = el('button', { type:'button', class:'visual-weaver-btn', title:label, 'aria-label':label, 'data-command':name })
      if (['bold','italic','underline','subscript','superscript','ul','ol'].includes(name)) { button.dataset.toggle = cmd; button.setAttribute('aria-pressed', 'false') }
      button.innerHTML = getIcon(name)
      button.disabled = !this.area.isContentEditable && this.area.contentEditable === 'false'
      button.addEventListener('mousedown', event => event.preventDefault())
      button.addEventListener('click', () => this.run(name))
      bar.append(button)
    }
    return bar
  }

  private run(name: string): void {
    if (this.dead || !this.area.isContentEditable || this.blockedTools.has(name)) return
    if (name === 'link' || name === 'reference') this.open(name)
    else this.exec(tools[name][1])
  }

  private currentRange(): Range | undefined {
    const selection = window.getSelection()
    const range = selection?.rangeCount ? selection.getRangeAt(0) : undefined
    return range && this.area.contains(range.commonAncestorContainer) ? range : undefined
  }
  private capture(): void { const range = this.currentRange(); if (range) this.saved = range.cloneRange() }
  private restore(): void {
    const current = this.currentRange()
    const range = (document.activeElement === this.area ? current : undefined) ?? this.saved ?? current
    this.area.focus({ preventScroll: true })
    const selection = window.getSelection()
    const fallback = document.createRange()
    fallback.selectNodeContents(this.area)
    fallback.collapse(false)
    selection?.removeAllRanges()
    selection?.addRange(range && this.area.contains(range.commonAncestorContainer) ? range : fallback)
  }
  private clean(html: string): string { return this.options.sanitize === false ? html : sanitizeHtml(html) }
  private sync(notify = true): void {
    const html = this.getValue()
    if (this.source) this.source.value = html
    if (this.status) this.status.textContent = `${countWords(this.getText()).words} words`
    const changed = html !== this.lastValue
    this.lastValue = html
    if (notify && changed) this.options.onChange?.(html, this.getText(), this)
  }

  private open(type: 'link' | 'reference'): void {
    this.capture()
    this.floating?.hide()
    const selected = this.saved?.toString() ?? ''
    this.dialog?.remove()
    const title = type === 'reference' ? 'Insert reference' : 'Insert link'
    const dialog = el('dialog', { class:'visual-weaver-lite-dialog', 'aria-label':title })
    const form = el('form')
    const label = (name: string, input: HTMLElement) => el('label', {}, [name, input])
    const number = el('input', { inputmode: 'numeric' })
    const text = el('input', { required: true })
    const url = el('input', { type:'url', placeholder:'https://example.com', required:type === 'link' })
    if (type === 'reference') {
      const used = new Set(Array.from(this.area.querySelectorAll('.visual-weaver-references li[value]'), item => item.getAttribute('value')))
      let next = 1
      while (used.has(String(next))) next++
      number.value = /^[1-9]\d{0,5}$/.test(selected.trim()) ? selected.trim() : String(next)
      form.append(label('Reference number', number), label('Reference text', text), label('Source URL (optional)', url))
    } else {
      text.value = selected
      form.append(label('Link text', text), label('URL', url))
    }
    const error = el('p', { role:'alert' })
    const cancel = el('button', { type:'button' }, ['Cancel'])
    cancel.onclick = () => dialog.close()
    form.append(error, el('div', { class:'visual-weaver-lite-actions' }, [cancel, el('button', { type:'submit' }, [title])]))
    dialog.append(el('h2', {}, [title]), form)
    dialog.addEventListener('close', () => { if (dialog.open) return; if (this.dialog === dialog) this.dialog = undefined; dialog.remove(); if (!this.dead) this.restore() })
    form.onsubmit = event => {
      event.preventDefault()
      let destination = ''
      if (url.value.trim()) {
        try { const value = new URL(url.value.trim()); if (!['https:', 'http:'].includes(value.protocol)) throw new Error(); destination = value.href }
        catch { error.textContent = 'Enter a valid HTTP or HTTPS URL.'; return }
      }
      // A modal prevents focusing nodes outside it. Close it before restoring the editor selection.
      dialog.close()
      if (type === 'reference') {
        const message = this.insertReference(number.value.trim(), text.value.trim(), destination)
        if (message) {
          // Keep the original typed values for correction on this synchronous reopen.
          error.textContent = message
          dialog.showModal()
        }
      } else this.exec('insertHTML', el('a', { href:destination }, [text.value.trim() || destination]).outerHTML)
    }
    this.dialog = dialog
    // Native modal dialogs use the top layer without leaving the editor theme scope.
    this.root.append(dialog)
    dialog.showModal()
  }

  getValue(): string { return this.area.innerHTML }
  getText(): string { return this.area.innerText }
  setValue(html: string): this { this.area.innerHTML = this.clean(html); this.saved = undefined; this.sync(); return this }
  focus(): this { this.restore(); return this }
  exec(command: string, value?: string): boolean {
    if (this.dead || !this.area.isContentEditable || this.blockedTools.has(commandTool(command, value))) return false
    this.restore()
    const ok = document.execCommand(command, false, command === 'insertHTML' ? this.clean(value ?? '') : value)
    this.capture()
    if (ok) this.sync()
    return ok
  }
  insertReference(number: string, text: string, url = ''): string | null {
    if (this.blockedTools.has('reference')) return 'The reference tool is disabled.'
    if (this.dead || !this.area.isContentEditable) return 'The editor is not editable.'
    this.restore()
    const error = addReference(this.area, number, text, url)
    if (!error) { this.capture(); this.sync() }
    return error
  }
  destroy(): void {
    if (this.dead) return
    this.dead = true
    this.abort.abort()
    this.floating?.destroy()
    this.dialog?.remove()
    this.root.remove()
    if (this.source) this.source.hidden = this.sourceHidden
  }
}

export default VisualWeaverLite
