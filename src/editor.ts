import { fractionValues, mathTools, mathValueLabels, type MathToolId, type MathValues } from './math-tools'
import { renderFormula } from './math'
import { commandTool, nativeTool } from './tool-policy'
import { addReference } from './references'
/**
 * VisualWeaver — main class.
 *
 * Usage (Vanilla / CDN):
 *   const editor = new VisualWeaver('#editor', { height: 300, placeholder: 'Write something…' })
 *   editor.getValue() / editor.setValue(html) / editor.destroy()
 *
 * Usage (Textarea):
 *   const editor = new VisualWeaver(textareaElement, { mode: 'top' })
 *
 * Modes:
 *   'top'     — classic toolbar pinned on top
 *   'floating'— toolbar floats above text selection
 *   'both'    — both toolbars (default)
 */
import type { VisualWeaverOptions, EditorSelection } from './types'
import { el, sanitizeHtml, prettyHtml, countWords, normalizeHeight, videoEmbedUrl, imageSource, fileToDataUrl, debounce, escapeAttr } from './utils'
import { commands, enableStyleWithCSS } from './commands'
import { buildToolbar, buildFloatingToolbar, updateActiveStates, closeAllDropdowns, DEFAULT_TOOLBAR, FLOATING_TOOLBAR, LITE_TOOLBAR, LITE_FLOATING_TOOLBAR } from './toolbar'
import { FloatingToolbarController } from './floating'
import { ModalManager } from './modals'
import { ObjectControls, resizeHandle } from './resize'
import { getIcon } from './icons'

let instanceId = 0

export class VisualWeaver {
  private objects: ObjectControls
  private target: HTMLElement
  private originalTextarea: HTMLTextAreaElement | null = null
  private options: VisualWeaverOptions
  private root: HTMLElement
  private editingFormula: HTMLElement | null = null
  private inlineMath: { formula: HTMLElement; panel: HTMLElement } | null = null
  private blockedTools: Set<string>
  private toolbarEl: HTMLElement | null = null
  private floatingEl: HTMLElement | null = null
  private floatingCtrl: FloatingToolbarController | null = null
  private editable: HTMLElement
  private codeViewEl: HTMLTextAreaElement | null = null
  private footerEl: HTMLElement | null = null
  private wordCountEl: HTMLElement | null = null
  private modals: ModalManager
  private savedRange: Range | null = null
  private isCodeView = false
  private isFullscreen = false
  private isDestroyed = false
  private listeners: { target: EventTarget; type: string; handler: EventListener; options?: any }[] = []
  private eventHandlers: Map<string, Set<Function>> = new Map()
  private id: number

  constructor(target: string | HTMLElement, options: VisualWeaverOptions = {}) {
    const elTarget = typeof target === 'string' ? document.querySelector(target) : target
    if (!elTarget) throw new Error(`VisualWeaver: target not found — ${String(target)}`)
    this.target = elTarget as HTMLElement
    this.id = ++instanceId

    // Merge nested callbacks
    const merged: VisualWeaverOptions = { ...options, ...(options.callbacks || {}) }
    // Nested image upload callback
    if (!merged.onImageUpload && (options.callbacks as any)?.onImageUpload) {
      merged.onImageUpload = (options.callbacks as any).onImageUpload
    }
    const lite = merged.variant === 'lite'
    this.options = {
      variant: 'full',
      height: 300,
      placeholder: 'Write something…',
      mode: lite ? 'top' : 'both',
      toolbar: lite ? LITE_TOOLBAR : DEFAULT_TOOLBAR,
      floatingToolbar: lite ? LITE_FLOATING_TOOLBAR : FLOATING_TOOLBAR,
      theme: 'light',
      spellcheck: true,
      wordCount: true,
      codeView: !lite,
      fullscreen: !lite,
      sanitize: true,
      pasteHTML: true,
      ...merged
    }

    this.blockedTools = new Set(this.options.disabledTools)
    if (this.options.codeView === false) this.blockedTools.add('codeview')
    if (this.options.fullscreen === false) this.blockedTools.add('fullscreen')
    if (!this.options.math || lite) this.blockedTools.add('math')
    const allowed = (name: string) => !this.blockedTools.has(name)
    const configuredTop = merged.toolbar ?? (allowed('math') ? [...DEFAULT_TOOLBAR, ['math']] : this.options.toolbar ?? DEFAULT_TOOLBAR)
    const topTools = configuredTop.map(group => group.filter(allowed)).filter(group => group.length)
    const floatTools = (merged.floatingToolbar ?? (allowed('math') ? [...FLOATING_TOOLBAR, 'math'] : this.options.floatingToolbar ?? FLOATING_TOOLBAR)).filter(allowed)
    enableStyleWithCSS()

    // If target is a textarea, replace it with editor but keep it synced (form-friendly)
    if (this.target.tagName === 'TEXTAREA') {
      this.originalTextarea = this.target as HTMLTextAreaElement
      if (!this.options.value && this.originalTextarea.value) {
        this.options.value = this.originalTextarea.value
      }
    }

    // Build DOM
    this.root = el('div', {
      class: `visual-weaver visual-weaver-${this.id} ${this.options.className || ''}`,
      'data-theme': this.options.theme || 'light'
    })
    this.root.style.setProperty('--visual-weaver-height', normalizeHeight(this.options.height as any, 300))

    const toolbarCb = {
      onCommand: (name: string, value?: string) => this.execCommand(name, value),
      onOpenModal: (type: 'link' | 'image' | 'video' | 'table' | 'reference' | 'math') => this.openModal(type),
      onEditMathValues: () => this.openInlineMath(),
      onInsertMathTool: (id: MathToolId, first: string, second: string) => this.insertMathTool(id, first, second),
      onToggleCodeView: () => this.toggleCodeView(),
      onToggleFullscreen: () => this.toggleFullscreen(),
      onHelp: () => this.modals.open('help'),
      getOptions: () => this.options,
      isCodeView: () => this.isCodeView,
      isFullscreen: () => this.isFullscreen,
      refreshActiveStates: () => this.refreshStates()
    }

    const mode = this.options.mode || 'both'

    if (topTools.length && (mode === 'top' || mode === 'both')) {
      this.toolbarEl = buildToolbar(toolbarCb, topTools)
      this.root.appendChild(this.toolbarEl)
    }

    // Editable area wrapper
    const editorWrap = el('div', { class: 'visual-weaver-wrap' })
    this.editable = el('div', {
      class: 'visual-weaver-editable',
      contenteditable: this.options.readonly || this.options.disabled ? 'false' : 'true',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': 'Rich text editor',
      'data-placeholder': this.options.placeholder || '',
      spellcheck: this.options.spellcheck ? 'true' : 'false'
    }) as HTMLElement
    if (this.options.autofocus) this.editable.setAttribute('data-autofocus', 'true')

    // Initial value
    const initial = this.options.value ?? (this.originalTextarea?.value || '')
    this.editable.innerHTML = initial ? (this.options.sanitize ? sanitizeHtml(initial) : initial) : ''

    editorWrap.appendChild(this.editable)

    // Code view textarea (hidden by default)
    if (this.options.codeView && allowed('codeview')) {
      this.codeViewEl = el('textarea', {
        class: 'visual-weaver-codeview',
        'aria-label': 'HTML code view',
        spellcheck: 'false'
      }) as HTMLTextAreaElement
      this.codeViewEl.style.display = 'none'
      editorWrap.appendChild(this.codeViewEl)
    }

    this.root.appendChild(editorWrap)

    this.objects = new ObjectControls(this.editable, this.root, () => this.emitChange(), tool => allowed(tool))
    if (this.options.objectControls !== false) this.root.append(this.objects.ui)

    // Footer with word count
    if (this.options.wordCount) {
      this.footerEl = el('div', { class: 'visual-weaver-footer' })
      this.wordCountEl = el('span', { class: 'visual-weaver-wordcount' }, ['0 words'])
      this.footerEl.appendChild(this.wordCountEl)
      const hint = el('span', { class: 'visual-weaver-footer-hint' }, ['Visual Weaver · ', el('a', { href: 'https://kehem.com', target: '_blank', rel: 'noopener noreferrer' }, ['KEHEM IT'])])
      this.footerEl.appendChild(hint)
      this.root.appendChild(this.footerEl)
    }

    if (this.options.resize !== false) {
      const grip = resizeHandle('Resize editor height', () => (this.isCodeView ? this.codeViewEl : this.editable)?.offsetHeight || 300, height => {
        if (!this.isFullscreen) {
          this.root.style.setProperty('--visual-weaver-height', `${Math.max(120, Math.min(1200, Math.round(height)))}px`)
          this.root.classList.add('visual-weaver-user-resized')
          this.floatingCtrl?.hide()
          this.objects.refresh()
        }
      }, () => {}, true)
      grip.className = 'visual-weaver-grip'
      this.root.append(grip)
    }

    // Floating toolbar
    if (floatTools.length && (mode === 'floating' || mode === 'both')) {
      this.floatingEl = buildFloatingToolbar(toolbarCb, floatTools)
      this.root.appendChild(this.floatingEl)
      this.floatingCtrl = new FloatingToolbarController(this.floatingEl, this.root, this.editable)
    }

    // Modals
    this.modals = new ModalManager({
      onInsertLink: (url, text, targetBlank) => this.insertLink(url, text, targetBlank),
      onInsertImage: (url, alt, caption) => this.insertImage(url, alt, caption),
      onInsertVideo: (url) => this.insertVideo(url),
      onInsertReference: (number, text, url) => this.insertReference(number, text, url),
      onRenderMath: (latex, display) => renderFormula(latex, display, this.options.mathRenderer),
      onCloseMath: (editingExisting) => {
        const formula = this.editingFormula
        this.editingFormula = null
        if (!this.isDestroyed && editingExisting && formula && this.editable.contains(formula)) this.selectFormula(formula)
      },
      onLiveMath: (latex, math) => this.applyLiveMath(latex, math),
      onInsertTable: (rows, cols, header) => this.insertTable(rows, cols, header),
      onUploadImage: (file) => this.resolveImageUpload(file)
    }, this.options.theme)

    // Mount
    if (this.originalTextarea) {
      this.originalTextarea.style.display = 'none'
      this.originalTextarea.parentNode?.insertBefore(this.root, this.originalTextarea.nextSibling)
    } else {
      // Replace target content: keep target as container, append editor inside it
      // If target is a div with existing HTML, use it as initial value
      if (this.options.value === undefined && this.target.innerHTML) {
        this.editable.innerHTML = this.options.sanitize ? sanitizeHtml(this.target.innerHTML) : this.target.innerHTML
      }
      this.target.replaceChildren()
      this.target.appendChild(this.root)
    }

    this.bindEvents()
    this.updateWordCount()
    this.refreshStates()

    if (this.options.autofocus) {
      setTimeout(() => this.focus(), 50)
    }

    this.emit('ready', this)
    this.options.onReady?.(this)
  }

  // ---------- Public API ----------

  /** Get current HTML */
  getValue(): string {
    if (this.isCodeView && this.codeViewEl) return this.codeViewEl.value
    return this.editable.innerHTML
  }

  /** Get plain text */
  getText(): string {
    return this.editable.innerText || this.editable.textContent || ''
  }

  /** Set HTML content */
  setValue(html: string): this {
    this.closeInlineMath()
    this.objects.clear()
    const clean = this.options.sanitize ? sanitizeHtml(html) : html
    this.editable.innerHTML = clean || '<p><br></p>'
    if (this.codeViewEl) this.codeViewEl.value = prettyHtml(clean)
    this.syncTextarea()
    this.updateWordCount()
    this.emitChange()
    return this
  }

  /** Alias for reading or setting HTML */
  code(html?: string): string | this {
    if (html !== undefined) return this.setValue(html)
    return this.getValue()
  }

  /** Check whether the editor contains text */
  isEmpty(): boolean {
    const text = this.getText().trim()
    return text.length === 0
  }

  focus(): this {
    this.editable.focus()
    // Place caret at end if empty selection
    const sel = window.getSelection()
    if (sel && sel.rangeCount === 0) {
      const range = document.createRange()
      range.selectNodeContents(this.editable)
      range.collapse(false)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    return this
  }

  blur(): this {
    this.editable.blur()
    return this
  }

  /** Execute a formatting command */
  execCommand(name: string, value?: string): boolean {
    if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return false
    if (this.blockedTools.has(commandTool(name, value))) return false
    if (name === 'bold' || name === 'fontSize') {
      const formula = this.selectedFormula()
      if (formula) {
        if (name === 'bold') formula.style.fontWeight = this.isFormulaBold(formula) ? 'normal' : 'bold'
        else {
          formula.style.fontSize = value || '16px'
          if (!formula.style.fontSize) return false
        }
        this.selectFormula(formula)
        this.emitChange()
        return true
      }
    }
    const alignment = name === 'justifyCenter' ? 'center' : name === 'justifyLeft' ? 'left' : name === 'justifyRight' ? 'right' : undefined
    if (alignment && this.objects.alignMedia(alignment)) {
      this.emitChange()
      return true
    }
    this.restoreSelection()
    let result = false
    switch (name) {
      case 'bold': result = commands.bold(); break
      case 'italic': result = commands.italic(); break
      case 'underline': result = commands.underline(); break
      case 'strikeThrough': result = commands.strikethrough(); break
      case 'subscript': result = commands.subscript(); break
      case 'superscript': result = commands.superscript(); break
      case 'removeFormat': result = commands.removeFormat(); break
      case 'unlink': result = commands.unlink(); break
      case 'justifyLeft': result = commands.justifyLeft(); break
      case 'justifyCenter': result = commands.justifyCenter(); break
      case 'justifyRight': result = commands.justifyRight(); break
      case 'justifyFull': result = commands.justifyFull(); break
      case 'insertUnorderedList': result = commands.insertUnorderedList(); break
      case 'insertOrderedList': result = commands.insertOrderedList(); break
      case 'indent': result = commands.indent(); break
      case 'outdent': result = commands.outdent(); break
      case 'insertHorizontalRule': result = commands.insertHorizontalRule(); break
      case 'undo': result = commands.undo(); break
      case 'redo': result = commands.redo(); break
      case 'formatBlock': result = this.toggleBlock(value || 'p'); break
      case 'fontName': result = commands.fontName(value || 'Arial'); break
      case 'fontSize': result = commands.fontSize(value || '16px'); break
      case 'foreColor': result = commands.foreColor(value || '#000000'); break
      case 'backColor': result = commands.backColor(value || '#ffff00'); break
      case 'createLink': result = commands.createLink(value || '#'); break
      case 'insertHTML': result = commands.insertHTML(value || ''); break
      case 'insertImage': result = commands.insertImage(value || ''); break
      case 'insertText': result = commands.insertText(value || ''); break
      default:
        try { result = (document as any).execCommand(name, false, value ?? null) } catch { result = false }
    }
    this.saveSelection()
    this.objects.refresh()
    this.refreshStates()
    this.emitChange()
    return result
  }

  /** Alias */
  exec(name: string, value?: string): boolean {
    return this.execCommand(name, value)
  }

  insertHTML(html: string): this {
    if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return this
    this.restoreSelection()
    commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html)
    this.emitChange()
    return this
  }

  private selectedFormula(): HTMLElement | null {
    const selection = window.getSelection()
    const live = selection?.rangeCount ? selection.getRangeAt(0) : null
    const range = live && this.editable.contains(live.commonAncestorContainer) ? live : this.savedRange
    if (!range || !this.editable.contains(range.commonAncestorContainer) || range.collapsed || range.startContainer !== range.endContainer || range.endOffset !== range.startOffset + 1) return null
    const node = range.startContainer.childNodes[range.startOffset]
    return node instanceof HTMLElement && node.matches('.visual-weaver-formula') && node.firstElementChild?.localName === 'math' ? node : null
  }

  private selectFormula(formula: HTMLElement): void {
    this.editable.focus({ preventScroll: true })
    const range = document.createRange()
    range.selectNode(formula)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    this.savedRange = range.cloneRange()
    this.refreshStates()
  }

  private isFormulaBold(formula: HTMLElement): boolean {
    const weight = getComputedStyle(formula).fontWeight
    return weight === 'bold' || Number(weight) >= 600
  }

  private formulaSource(formula: HTMLElement): string {
    return formula.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? ''
  }

  private formulaValues(formula: HTMLElement): MathValues | null {
    const latex = this.formulaSource(formula)
    const tool = mathTools.find(item => item.id === formula.dataset.mathTool)
    const a = formula.dataset.mathA ?? '', b = formula.dataset.mathB ?? ''
    if (tool && 'a' in tool && tool.latex(a, b).trim() === latex.trim()) return { id: tool.id, a, b }
    return fractionValues(latex)
  }

  private closeInlineMath(focus = false): void {
    const state = this.inlineMath
    this.inlineMath = null
    state?.panel.remove()
    if (focus && state && this.editable.contains(state.formula)) this.selectFormula(state.formula)
  }

  private positionInlineMath(): void {
    const state = this.inlineMath
    if (!state) return
    if (!this.editable.contains(state.formula)) { this.closeInlineMath(); return }
    const bounds = this.editable.parentElement!.getBoundingClientRect(), anchor = state.formula.getBoundingClientRect()
    if (anchor.bottom < bounds.top || anchor.top > bounds.bottom) { this.closeInlineMath(); return }
    const left = Math.max(4, Math.min(anchor.left - bounds.left, bounds.width - state.panel.offsetWidth - 4))
    const below = anchor.bottom - bounds.top + 6, above = anchor.top - bounds.top - state.panel.offsetHeight - 6
    state.panel.style.left = `${left}px`
    state.panel.style.top = `${Math.max(4, below + state.panel.offsetHeight > bounds.height && above >= 4 ? above : below)}px`
  }

  private openInlineMath(part = 0): boolean {
    if (this.blockedTools.has('math') || this.isCodeView || !this.editable.isContentEditable) return false
    const formula = this.selectedFormula(), values = formula && this.formulaValues(formula)
    const tool = values && mathTools.find(item => item.id === values.id)
    if (!formula || !values || !tool || !('a' in tool)) return false
    this.closeInlineMath()
    this.floatingCtrl?.hide()
    const labels = mathValueLabels(values.id)
    const panel = el('div', { class: 'visual-weaver-inline-math', role: 'group', 'aria-label': `Edit ${tool.label.toLowerCase()} values` })
    const field = (name: string, value: string) => {
      const input = el('input', { type: 'text', maxlength: '1000', spellcheck: 'false', 'aria-label': name })
      input.value = value
      return input
    }
    const a = field(labels[0], values.a), b = field(labels[1], values.b)
    const fields = el('div', { class: 'visual-weaver-inline-math-fields' }, [el('label', {}, [labels[0], a])])
    if ('b' in tool) fields.append(el('label', {}, [labels[1], b]))
    const done = el('button', { type: 'button', class: 'visual-weaver-btn-secondary' }, ['Done'])
    const status = el('span', { class: 'visual-weaver-inline-math-status', role: 'status' })
    panel.append(fields, done, status)
    const display = formula.querySelector('math')?.getAttribute('display') === 'block'
    const update = () => {
      if (!this.editable.contains(formula) || !this.editable.isContentEditable) { this.closeInlineMath(); return }
      try {
        if (!a.value.trim() || ('b' in tool && !b.value.trim())) { status.textContent = 'Enter a value to update the formula.'; return }
        const math = renderFormula(tool.latex(a.value, b.value), display, this.options.mathRenderer)
        formula.innerHTML = math
        formula.dataset.mathTool = values.id
        formula.dataset.mathA = a.value
        formula.dataset.mathB = b.value
        status.textContent = ''
        this.emitChange()
      } catch (error) { status.textContent = error instanceof Error ? error.message : 'Invalid formula value.' }
      this.positionInlineMath()
    }
    a.addEventListener('input', update)
    b.addEventListener('input', update)
    done.onclick = () => this.closeInlineMath(true)
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape' || (event.key === 'Enter' && event.target instanceof HTMLInputElement)) { event.preventDefault(); this.closeInlineMath(true) }
    })
    this.editable.parentElement!.append(panel)
    this.inlineMath = { formula, panel }
    this.positionInlineMath()
    const input = part === 1 && 'b' in tool ? b : a
    input.focus({ preventScroll: true })
    input.select()
    return true
  }

  private applyLiveMath(latex: string, math: string): string | null {
    if (this.blockedTools.has('math') || this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return 'Math editing is unavailable.'
    const formula = this.editingFormula
    if (!formula) {
      this.editingFormula = this.insertMathMarkup(math)
      if (!this.editingFormula) return 'Place the cursor in the editor and try again.'
    } else {
      if (!this.editable.contains(formula)) return 'The formula is no longer in the editor.'
      if (this.formulaSource(formula) !== latex) {
        delete formula.dataset.mathTool
        delete formula.dataset.mathA
        delete formula.dataset.mathB
      }
      formula.innerHTML = math
      this.emitChange()
    }
    return null
  }

  private insertMathTool(id: MathToolId, first: string, second: string): string | null {
    const tool = mathTools.find(item => item.id === id)
    if (!tool || this.blockedTools.has('math') || this.blockedTools.has(`math-${id}`) || this.isCodeView || !this.editable.isContentEditable) return 'This math tool is unavailable.'
    this.saveSelection()
    const selected = this.savedRange?.toString().trim()
    const a = first.trim() || selected || ('a' in tool ? tool.a : '')
    const b = second.trim() || ('b' in tool ? tool.b : '')
    try {
      const markup = renderFormula(tool.latex(a, b), false, this.options.mathRenderer)
      return this.insertMathMarkup(markup, 'a' in tool ? { id, a, b } : undefined) ? null : 'Place the cursor in the editor and try again.'
    } catch (error) { return error instanceof Error ? error.message : 'Could not render this formula.' }
  }

  private insertMathMarkup(math: string, values?: MathValues): HTMLElement | null {
    this.restoreSelection()
    const existing = new Set(this.editable.querySelectorAll<HTMLElement>('.visual-weaver-formula'))
    const metadata = values ? ` data-math-tool="${values.id}" data-math-a="${escapeAttr(values.a)}" data-math-b="${escapeAttr(values.b)}"` : ''
    const html = `<span class="visual-weaver-formula" contenteditable="false"${metadata}>${math}</span>&nbsp;`
    if (!commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html)) return null
    const formula = Array.from(this.editable.querySelectorAll<HTMLElement>('.visual-weaver-formula')).find(node => !existing.has(node))
    this.saveSelection()
    this.emitChange()
    return formula ?? null
  }

  /** Insert a LaTeX formula as portable MathML; return an error or null on success. */
  insertMath(latex: string, display = false): string | null {
    if (this.blockedTools.has('math') || this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return 'Math insertion is unavailable.'
    try {
      return this.insertMathMarkup(renderFormula(latex, display, this.options.mathRenderer)) ? null : 'Place the cursor in the editor and try again.'
    } catch (error) { return error instanceof Error ? error.message : 'Could not render this formula.' }
  }

  insertImage(url: string, alt = '', caption = ''): this {
    if (this.blockedTools.has('image')) return this
    const source = imageSource(url)
    if (!source || this.isCodeView || !this.editable.isContentEditable) return this
    const img = `<img src="${escapeAttr(source)}" alt="${escapeAttr(alt)}">`
    return this.insertHTML(caption ? `<figure class="visual-weaver-image-figure">${img}<figcaption class="visual-weaver-image-caption">${escapeAttr(caption)}</figcaption></figure><p><br></p>` : img)
  }

  insertLink(url: string, text?: string, targetBlank = true): this {
    if (this.blockedTools.has('link')) return this
    this.restoreSelection()
    const sel = window.getSelection()
    const selected = sel ? sel.toString() : ''
    const linkText = text || selected || url
    if (selected && selected === linkText) {
      commands.createLink(url)
      if (targetBlank) this.setCurrentLinkTarget('_blank')
    } else {
      const html = `<a href="${escapeAttr(url)}"${targetBlank ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeAttr(linkText)}</a>&nbsp;`
      commands.insertHTML(html)
    }
    this.emitChange()
    this.options.onLinkInsert?.(url, linkText, this)
    return this
  }

  insertVideo(url: string): this {
    if (this.blockedTools.has('video')) return this
    this.restoreSelection()
    const embedUrl = videoEmbedUrl(url)
    if (!embedUrl) return this
    const html = `<div class="visual-weaver-video-wrap"><iframe src="${escapeAttr(embedUrl)}" width="100%" height="315" frameborder="0" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="Embedded video"></iframe></div><p><br></p>`
    commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html)
    this.emitChange()
    this.options.onVideoInsert?.(url, this)
    return this
  }

  /** Add a numbered citation at the selection and a matching entry at the end. Returns an error message on failure. */
  insertReference(number: string, text: string, url = ''): string | null {
    if (this.blockedTools.has('reference')) return 'The reference tool is disabled.'
    if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return 'Switch to visual editing first.'
    this.restoreSelection()
    const error = addReference(this.editable, number, text, url)
    if (error) return error
    this.saveSelection()
    this.emitChange()
    return null
  }

  insertTable(rows = 3, cols = 3, header = true): this {
    if (this.blockedTools.has('table')) return this
    this.restoreSelection()
    let html = '<table class="visual-weaver-table"><tbody>'
    for (let r = 0; r < rows; r++) {
      html += '<tr>'
      for (let c = 0; c < cols; c++) {
        const tag = r === 0 && header ? 'th' : 'td'
        html += `<${tag}>&nbsp;</${tag}>`
      }
      html += '</tr>'
    }
    html += '</tbody></table><p><br></p>'
    commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html)
    this.emitChange()
    return this
  }

  /** Upload image file via callback or imageUploadUrl, then insert */
  async uploadImage(file: File): Promise<string> {
    if (this.blockedTools.has('image')) throw new Error('Image uploads are disabled.')
    const url = await this.resolveImageUpload(file)
    if (!this.isDestroyed && url) this.insertImage(url)
    return url
  }

  private async resolveImageUpload(file: File): Promise<string> {
    if (this.options.onImageUpload) return this.options.onImageUpload(file, this)
    if (!this.options.imageUploadUrl) return fileToDataUrl(file)
    const form = new FormData()
    form.append(this.options.imageUploadField || 'file', file)
    const res = await fetch(this.options.imageUploadUrl, { method: 'POST', body: form })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    const data = await res.json()
    const candidate = [data?.url, data?.src, data?.path, data?.data?.url].find(value => typeof value === 'string' && value.trim())
    const url = candidate && imageSource(candidate.trim())
    if (!url) throw new Error('Missing or invalid image URL')
    return url
  }

  toggleCodeView(): this {
    if (!this.codeViewEl) return this
    this.closeInlineMath()
    this.objects.clear()
    this.isCodeView = !this.isCodeView
    if (this.isCodeView) {
      this.codeViewEl.value = prettyHtml(this.editable.innerHTML)
      this.codeViewEl.style.display = 'block'
      this.editable.style.display = 'none'
      this.codeViewEl.focus()
      this.floatingCtrl?.hide()
    } else {
      const html = this.codeViewEl.value
      this.editable.innerHTML = this.options.sanitize ? sanitizeHtml(html) : html
      this.codeViewEl.style.display = 'none'
      this.editable.style.display = 'block'
      this.focus()
      this.emitChange()
    }
    this.refreshStates()
    return this
  }

  toggleFullscreen(): this {
    if (this.blockedTools.has('fullscreen')) return this
    this.isFullscreen = !this.isFullscreen
    this.root.classList.toggle('visual-weaver-fullscreen', this.isFullscreen)
    this.objects.refresh()
    if (this.isFullscreen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    const btn = this.root.querySelector('[data-command="fullscreen"]')
    if (btn) btn.innerHTML = getIcon(this.isFullscreen ? 'exitFullscreen' : 'fullscreen')
    this.options.onFullscreen?.(this.isFullscreen, this)
    this.emit('fullscreen', this.isFullscreen)
    return this
  }

  setOptions(opts: Partial<VisualWeaverOptions>): this {
    this.options = { ...this.options, ...opts }
    if (opts.height !== undefined) {
      this.root.style.setProperty('--visual-weaver-height', normalizeHeight(opts.height as any, 300))
    }
    if (opts.placeholder !== undefined) {
      this.editable.setAttribute('data-placeholder', opts.placeholder)
    }
    if (opts.readonly !== undefined || opts.disabled !== undefined) {
      const ro = opts.readonly || opts.disabled
      this.editable.contentEditable = ro ? 'false' : 'true'
      if (ro) this.objects.clear()
      this.root.classList.toggle('visual-weaver-readonly', !!ro)
    }
    if (opts.theme !== undefined) {
      this.root.setAttribute('data-theme', opts.theme)
      this.modals.setTheme(opts.theme)
    }
    return this
  }

  enable(): this {
    this.editable.contentEditable = 'true'
    this.root.classList.remove('visual-weaver-readonly', 'visual-weaver-disabled')
    return this
  }

  disable(): this {
    this.editable.contentEditable = 'false'
    this.objects.clear()
    this.root.classList.add('visual-weaver-disabled')
    return this
  }

  setReadonly(readonly: boolean): this {
    this.editable.contentEditable = readonly ? 'false' : 'true'
    if (readonly) this.objects.clear()
    this.root.classList.toggle('visual-weaver-readonly', readonly)
    return this
  }

  getSelection(): EditorSelection {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return { range: null, node: null, offset: 0, text: '', isCollapsed: true }
    const range = sel.getRangeAt(0)
    return {
      range: range.cloneRange(),
      node: range.commonAncestorContainer,
      offset: range.startOffset,
      text: sel.toString(),
      isCollapsed: sel.isCollapsed
    }
  }

  saveSelection(): void {
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0)
      if (this.editable.contains(range.commonAncestorContainer)) {
        this.savedRange = range.cloneRange()
      }
    }
  }

  restoreSelection(): void {
    const current = window.getSelection()
    if (document.activeElement === this.editable && current?.rangeCount && this.editable.contains(current.getRangeAt(0).commonAncestorContainer)) return
    this.editable.focus()
    if (!this.savedRange || !this.editable.contains(this.savedRange.commonAncestorContainer)) return
    const sel = window.getSelection()
    if (!sel) return
    sel.removeAllRanges()
    try {
      sel.addRange(this.savedRange)
    } catch {
      /* range may be stale */
    }
  }

  wordCount(): { words: number; chars: number; charsNoSpace: number } {
    return countWords(this.getText())
  }

  on(event: string, handler: Function): this {
    if (!this.eventHandlers.has(event)) this.eventHandlers.set(event, new Set())
    this.eventHandlers.get(event)!.add(handler)
    return this
  }

  off(event: string, handler?: Function): this {
    if (!handler) {
      this.eventHandlers.delete(event)
    } else {
      this.eventHandlers.get(event)?.delete(handler)
    }
    return this
  }

  emit(event: string, ...args: any[]): void {
    this.eventHandlers.get(event)?.forEach((fn) => {
      try { fn(...args) } catch { /* noop */ }
    })
  }

  destroy(): void {
    if (this.isDestroyed) return
    this.isDestroyed = true
    for (const { target, type, handler, options } of this.listeners) {
      target.removeEventListener(type, handler as EventListener, options)
    }
    this.listeners = []
    this.modals.close()
    this.floatingCtrl?.destroy()
    closeAllDropdowns(this.root)
    this.root.remove()
    if (this.originalTextarea) {
      this.originalTextarea.style.display = ''
    }
    document.body.style.overflow = ''
    this.eventHandlers.clear()
  }

  // ---------- Internals ----------

  private addListener(target: EventTarget, type: string, handler: EventListener, options?: any): void {
    target.addEventListener(type, handler, options)
    this.listeners.push({ target, type, handler, options })
  }

  private bindEvents(): void {
    const debouncedChange = debounce(() => this.emitChange(), 120)
    const debouncedSelection = debounce(() => {
      this.saveSelection()
      this.refreshStates()
      this.options.onSelectionChange?.(this)
      this.emit('selectionChange', this)
      if (this.floatingCtrl && !this.isCodeView) this.floatingCtrl.scheduleShow()
    }, 80)

    this.addListener(this.editable, 'input', () => {
      this.objects.refresh()
      this.syncTextarea()
      this.updateWordCount()
      debouncedChange()
      this.options.onInput?.(this.getValue(), this.getText(), this)
      this.emit('input', this.getValue(), this.getText())
      this.refreshStates()
    })

    this.addListener(this.editable, 'focus', () => {
      this.options.onFocus?.(this)
      this.emit('focus', this)
    })

    this.addListener(this.editable, 'blur', () => {
      this.options.onBlur?.(this)
      this.emit('blur', this)
      setTimeout(() => this.floatingCtrl?.hide(), 150)
    })

    if (this.options.variant !== 'lite' && this.options.objectControls !== false) this.addListener(this.editable, 'pointermove', e => this.objects.setActiveCell(e.target))
    this.addListener(this.editable, 'keyup', () => debouncedSelection())
    this.addListener(this.editable, 'mouseup', () => debouncedSelection())
    this.addListener(this.editable, 'beforeinput', event => {
      if (this.blockedTools.has(nativeTool((event as InputEvent).inputType))) event.preventDefault()
    })
    this.addListener(this.editable, 'keydown', (e) => this.handleKeydown(e as KeyboardEvent))

    // Paste: optionally strip to HTML, sanitize
    this.addListener(this.editable, 'paste', (e) => {
      if (!this.options.pasteHTML) return
      const clipboard = (e as ClipboardEvent).clipboardData
      if (!clipboard) return
      const html = clipboard.getData('text/html')
      if (html) {
        e.preventDefault()
        const clean = this.options.sanitize ? sanitizeHtml(html) : html
        this.restoreSelection()
        commands.insertHTML(clean)
        this.emitChange()
      }
    })

    // Drop images
    this.addListener(this.editable, 'dragover', (e) => e.preventDefault())
    this.addListener(this.editable, 'drop', async (e) => {
      e.preventDefault()
      const files = (e as DragEvent).dataTransfer?.files
      if (this.blockedTools.has('image') || this.options.variant === 'lite' || !files || files.length === 0) return
      for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
          try { await this.uploadImage(file) } catch { /* noop */ }
        }
      }
    })

    // Click on links inside editor should not navigate
    this.addListener(document, 'pointerdown', event => {
      const state = this.inlineMath, target = event.target
      if (state && target instanceof Node && !state.panel.contains(target) && !state.formula.contains(target)) this.closeInlineMath()
    })
    this.addListener(this.editable, 'scroll', () => this.positionInlineMath(), { passive: true })
    this.addListener(window, 'resize', () => this.positionInlineMath())
    this.addListener(this.editable, 'click', (e) => {
      const target = e.target as Element
      const formula = target.closest<HTMLElement>('.visual-weaver-formula')
      if (formula && this.editable.isContentEditable) {
        e.preventDefault()
        this.selectFormula(formula)
        if ((e as MouseEvent).detail >= 2) {
          const fraction = formula.querySelector('mfrac')
          const part = fraction?.children[1]?.contains(target) ? 1 : 0
          if (!this.openInlineMath(part)) this.openModal('math')
        }
        return
      }
      const anchor = target.closest('a')
      if (anchor) {
        e.preventDefault()
        const hash = anchor.getAttribute('href') || ''
        if (anchor.closest('.visual-weaver-reference-marker, .visual-weaver-reference-backlink') && /^#visual-weaver-ref-[a-z0-9-]+$/i.test(hash)) {
          const destination = this.editable.querySelector<HTMLElement>(hash)
          if (destination) {
            destination.scrollIntoView({ block: 'nearest' })
            const jump = document.createRange()
            jump.selectNodeContents(destination)
            jump.collapse(true)
            const selection = window.getSelection()
            selection?.removeAllRanges()
            selection?.addRange(jump)
            this.saveSelection()
          }
        }
      }
      if (this.options.variant !== 'lite' && this.options.objectControls !== false) this.objects.select(target, false, { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY })
    })

    // Code view sync
    if (this.codeViewEl) {
      this.addListener(this.codeViewEl, 'input', () => {
        // Live preview not applied until toggle off — keep textarea as source of truth
      })
    }

    // Global selection change (for floating toolbar)
    this.addListener(document, 'selectionchange', () => {
      const sel = window.getSelection()
      if (this.options.variant !== 'lite' && this.options.objectControls !== false && sel?.isCollapsed && document.activeElement === this.editable) {
        const node = sel.anchorNode
        this.objects.setActiveCell(node instanceof Element ? node : node?.parentElement ?? null)
      }
      if (!sel || sel.isCollapsed || !this.editable.contains(sel.anchorNode) || !this.editable.contains(sel.focusNode)) {
        this.floatingCtrl?.hide()
        if (sel && this.editable.contains(sel.anchorNode)) this.saveSelection()
        return
      }
      if (sel.anchorNode && this.editable.contains(sel.anchorNode)) {
        debouncedSelection()
      }
    })

    // Hide floating on scroll/resize of root
    this.addListener(window, 'resize', () => { this.objects.refresh(); this.floatingCtrl?.scheduleShow() })
    this.addListener(this.editable, 'scroll', () => { this.objects.refresh(); this.floatingCtrl?.scheduleShow() }, { passive: true })
    this.addListener(window, 'scroll', () => this.floatingCtrl?.scheduleShow(), { capture: true, passive: true })

    // ESC exits fullscreen
    this.addListener(document, 'keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape' && this.isFullscreen) {
        this.toggleFullscreen()
      }
    })
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'F2' && !this.blockedTools.has('math') && this.selectedFormula()) { e.preventDefault(); if (!this.openInlineMath()) this.openModal('math'); return }
    const key = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && !e.altKey && ((key === 'z' && this.blockedTools.has(e.shiftKey ? 'redo' : 'undo')) || (key === 'y' && this.blockedTools.has('redo')))) { e.preventDefault(); return }
    const mod = (e.ctrlKey || e.metaKey) && !e.altKey
    if (this.options.variant !== 'lite' && this.options.objectControls !== false && e.altKey && e.key === 'Enter') {
      const anchor = window.getSelection()?.anchorNode
      if (this.objects.select(anchor instanceof Element ? anchor : anchor?.parentElement ?? null, true)) e.preventDefault()
      return
    }
    if (e.key === 'Escape') this.objects.clear()
    if (mod && e.shiftKey) {
      const command = this.options.variant !== 'lite' && (e.code === 'KeyX' || e.key.toLowerCase() === 'x') ? 'strikeThrough' : e.code === 'Period' || e.key === '>' ? 'superscript' : e.code === 'Comma' || e.key === '<' ? 'subscript' : null
      if (command) { e.preventDefault(); this.execCommand(command); return }
    }
    if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); this.execCommand('bold') }
    else if (mod && e.key.toLowerCase() === 'i') { e.preventDefault(); this.execCommand('italic') }
    else if (mod && e.key.toLowerCase() === 'u') { e.preventDefault(); this.execCommand('underline') }
    else if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); this.openModal('link') }
    else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); this.emitChange() }

  }

  private toggleBlock(value: string): boolean {
    const tag = value.replace(/[<>]/g, '').toLowerCase()
    const selection = window.getSelection()
    if (!selection?.rangeCount) return commands.formatBlock(tag)
    const range = selection.getRangeAt(0)
    const start = range.startContainer
    const element = start instanceof Element ? start : start.parentElement
    const block = /^(blockquote|pre|h[1-6])$/.test(tag) ? element?.closest(tag) : null
    if (!block || !this.editable.contains(block) || !block.contains(range.endContainer)) return commands.formatBlock(tag)
    if (tag !== 'blockquote') return commands.formatBlock('p')
    // Chromium can put a paragraph inside a blockquote rather than removing it.
    const end = range.endContainer, startOffset = range.startOffset, endOffset = range.endOffset
    const fragment = document.createDocumentFragment()
    let paragraph: HTMLParagraphElement | null = null
    for (const child of Array.from(block.childNodes)) {
      if (child instanceof Element && /^(P|DIV|H[1-6]|UL|OL|PRE|TABLE|FIGURE|BLOCKQUOTE)$/.test(child.tagName)) {
        paragraph = null
        fragment.append(child)
      } else {
        if (!paragraph) { paragraph = el('p'); fragment.append(paragraph) }
        paragraph.append(child)
      }
    }
    if (!fragment.firstChild) fragment.append(el('p', {}, [el('br')]))
    const replacement = fragment.firstChild!
    block.replaceWith(fragment)
    const next = document.createRange()
    if (this.editable.contains(start) && this.editable.contains(end)) {
      next.setStart(start, startOffset)
      next.setEnd(end, endOffset)
    } else {
      next.selectNodeContents(replacement)
      next.collapse(false)
    }
    selection.removeAllRanges()
    selection.addRange(next)
    return true
  }

  private openModal(type: 'link' | 'image' | 'video' | 'table' | 'reference' | 'math'): void {
    if (this.blockedTools.has(type)) return
    this.saveSelection()
    if (type === 'math') {
      this.closeInlineMath()
      this.modals.close()
      if (this.isCodeView || !this.editable.isContentEditable) return
      const formula = this.selectedFormula()
      const math = formula?.querySelector('math')
      const latex = math?.querySelector('annotation[encoding="application/x-tex"]')?.textContent
      this.editingFormula = formula && latex ? formula : null
      this.modals.open('math', '', this.editingFormula && latex ? { latex, display: math?.getAttribute('display') === 'block' } : undefined)
      return
    }
    const sel = window.getSelection()
    const selectedText = this.savedRange?.toString() || ''
    if (type === 'reference') {
      if (this.isCodeView || !this.editable.isContentEditable) return
      const used = new Set(Array.from(this.editable.querySelectorAll('.visual-weaver-references li[value]'), item => item.getAttribute('value')))
      let next = 1
      while (used.has(String(next))) next++
      this.modals.open(type, /^[1-9]\d{0,5}$/.test(selectedText.trim()) ? selectedText.trim() : String(next))
      return
    }
    this.modals.open(type, sel ? sel.toString() : selectedText)
  }

  private setCurrentLinkTarget(target: string): void {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const node = sel.anchorNode
    const elNode = node?.nodeType === 1 ? (node as HTMLElement) : node?.parentElement
    const link = elNode?.closest?.('a')
    if (link) {
      link.setAttribute('target', target)
      link.setAttribute('rel', 'noopener noreferrer')
    }
  }

  private refreshStates(): void {
    if (this.isDestroyed) return
    updateActiveStates(this.root)
    if (this.floatingEl) updateActiveStates(this.floatingEl)
    const formula = this.selectedFormula()
    const editValues = this.root.querySelector<HTMLButtonElement>('[data-command="math-edit-values"]')
    if (editValues) editValues.hidden = !formula || !this.formulaValues(formula)
    for (const button of this.root.querySelectorAll('[data-command="math"]')) {
      button.setAttribute('aria-label', formula ? 'Edit math formula' : 'Insert math formula')
      button.setAttribute('title', formula ? 'Edit selected formula (F2)' : 'Insert math formula (LaTeX)')
    }
    if (formula) {
      for (const button of this.root.querySelectorAll('[data-command="bold"]')) {
        const bold = this.isFormulaBold(formula)
        button.classList.toggle('visual-weaver-active', bold)
        button.setAttribute('aria-pressed', String(bold))
      }
    }
    // Code view button active state
    const codeBtn = this.root.querySelector('[data-command="codeview"]')
    if (codeBtn) {
      codeBtn.classList.toggle('visual-weaver-active', this.isCodeView)
      codeBtn.setAttribute('aria-pressed', String(this.isCodeView))
    }
  }

  private updateWordCount(): void {
    if (!this.wordCountEl) return
    const { words, chars } = this.wordCount()
    this.wordCountEl.textContent = `${words} word${words === 1 ? '' : 's'} · ${chars} char${chars === 1 ? '' : 's'}`
  }

  private syncTextarea(): void {
    if (this.originalTextarea) {
      this.originalTextarea.value = this.getValue()
      this.originalTextarea.dispatchEvent(new Event('input', { bubbles: true }))
      this.originalTextarea.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }

  private emitChange(): void {
    if (this.isDestroyed) return
    const html = this.getValue()
    const text = this.getText()
    this.syncTextarea()
    this.updateWordCount()
    this.options.onChange?.(html, text, this)
    this.emit('change', html, text)
  }

  // ---------- Static helpers ----------

  /** Create editor (alias for constructor) */
  static create(target: string | HTMLElement, options?: VisualWeaverOptions): VisualWeaver {
    return new VisualWeaver(target, options)
  }

  /** Initialize all elements matching selector */
  static initAll(selector = '.visual-weaver-init', options: VisualWeaverOptions = {}): VisualWeaver[] {
    const nodes = document.querySelectorAll(selector)
    return Array.from(nodes).map((n) => new VisualWeaver(n as HTMLElement, options))
  }

  /** Alias for initializing all matching hosts */
  static init(selector: string, options: VisualWeaverOptions = {}): VisualWeaver[] {
    return VisualWeaver.initAll(selector, options)
  }
}
