/**
 * Toolbar builder — classic top toolbar.
 * Renders groups, dropdowns (style/font/size/color/align), and buttons with SVG icons.
 */
import { mathTools, type MathToolId } from './math-tools'
import { el } from './utils'
import { getIcon } from './icons'
import { FONT_NAMES, FONT_SIZES } from './commands'
import { DEFAULT_COLORS, colorLabel } from './palette'
import type { VisualWeaverOptions } from './types'

export interface ToolbarCallbacks {
  onCommand: (name: string, value?: string) => void
  onOpenModal: (type: 'link' | 'image' | 'video' | 'table' | 'reference' | 'math') => void
  onEditMathValues: () => void
  onInsertMathTool: (id: MathToolId, first: string, second: string) => string | null
  onToggleCodeView: () => void
  onToggleFullscreen: () => void
  onHelp: () => void
  getOptions: () => VisualWeaverOptions
  isCodeView: () => boolean
  isFullscreen: () => boolean
  refreshActiveStates: () => void
}

export const DEFAULT_TOOLBAR: string[][] = [
  ['undo', 'redo'],
  ['style', 'font', 'fontsize', 'color'],
  ['bold', 'italic', 'underline', 'strikethrough', 'subscript', 'superscript', 'reference', 'clear'],
  ['align', 'ul', 'ol', 'indent', 'outdent'],
  ['link', 'image', 'video', 'table', 'hr'],
  ['blockquote', 'code'],
  ['codeview', 'fullscreen']
]

export const FLOATING_TOOLBAR: string[] = [
  'bold', 'italic', 'underline', 'strikethrough', 'link', 'reference', 'color', 'fontsize', 'style'
]

export { LITE_TOOLBAR, LITE_FLOATING_TOOLBAR } from './lite-tools'

const BUTTON_DEFS: Record<string, { icon: string; label: string; title: string; shortcut?: string }> = {
  bold: { icon: 'bold', label: 'Bold', title: 'Bold (Ctrl+B)', shortcut: 'Ctrl+B' },
  italic: { icon: 'italic', label: 'Italic', title: 'Italic (Ctrl+I)', shortcut: 'Ctrl+I' },
  underline: { icon: 'underline', label: 'Underline', title: 'Underline (Ctrl+U)', shortcut: 'Ctrl+U' },
  strikethrough: { icon: 'strikethrough', label: 'Strikethrough', title: 'Strikethrough' },
  subscript: { icon: 'subscript', label: 'Subscript', title: 'Subscript' },
  reference: { icon: 'reference', label: 'Insert reference', title: 'Insert citation and reference' },
  superscript: { icon: 'superscript', label: 'Superscript', title: 'Superscript' },
  clear: { icon: 'clear', label: 'Clear formatting', title: 'Clear formatting' },
  ul: { icon: 'ul', label: 'Bulleted list', title: 'Bulleted list' },
  ol: { icon: 'ol', label: 'Numbered list', title: 'Numbered list' },
  indent: { icon: 'indent', label: 'Indent', title: 'Indent (Tab)' },
  outdent: { icon: 'outdent', label: 'Outdent', title: 'Outdent (Shift+Tab)' },
  link: { icon: 'link', label: 'Insert link', title: 'Insert link (Ctrl+K)' },
  unlink: { icon: 'unlink', label: 'Remove link', title: 'Remove link' },
  image: { icon: 'image', label: 'Insert image', title: 'Insert image' },
  video: { icon: 'video', label: 'Insert video', title: 'Insert video (YouTube/Vimeo)' },
  table: { icon: 'table', label: 'Insert table', title: 'Insert table' },
  hr: { icon: 'hr', label: 'Horizontal line', title: 'Horizontal line' },
  blockquote: { icon: 'blockquote', label: 'Blockquote', title: 'Blockquote' },
  code: { icon: 'code', label: 'Code block', title: 'Code block' },
  undo: { icon: 'undo', label: 'Undo', title: 'Undo (Ctrl+Z)' },
  redo: { icon: 'redo', label: 'Redo', title: 'Redo (Ctrl+Y)' },
  codeview: { icon: 'codeview', label: 'Code view', title: 'Code view (HTML)' },
  fullscreen: { icon: 'fullscreen', label: 'Fullscreen', title: 'Fullscreen' },
  math: { icon: 'math', label: 'Insert math formula', title: 'Insert math formula (LaTeX)' },
  help: { icon: 'help', label: 'Help', title: 'Help & shortcuts' }
}

function makeButton(name: string, cb: ToolbarCallbacks): HTMLButtonElement {
  const def = BUTTON_DEFS[name] || { icon: name, label: name, title: name }
  const btn = el('button', {
    type: 'button',
    class: 'visual-weaver-btn',
    'data-command': name,
    'aria-label': def.label,
    title: def.title
  }) as HTMLButtonElement
  btn.innerHTML = getIcon(def.icon)
  btn.addEventListener('mousedown', (e) => e.preventDefault())
  btn.addEventListener('click', (e) => {
    e.preventDefault()
    handleButton(name, cb)
  })
  return btn
}

function handleButton(name: string, cb: ToolbarCallbacks) {
  switch (name) {
    case 'link':
    case 'image':
    case 'video':
    case 'table':
    case 'reference':
    case 'math':
      cb.onOpenModal(name)
      break
    case 'codeview':
      cb.onToggleCodeView()
      break
    case 'fullscreen':
      cb.onToggleFullscreen()
      break
    case 'help':
      cb.onHelp()
      break
    case 'hr':
      cb.onCommand('insertHorizontalRule')
      break
    case 'blockquote':
      cb.onCommand('formatBlock', 'blockquote')
      break
    case 'code':
      cb.onCommand('formatBlock', 'pre')
      break
    case 'clear':
      cb.onCommand('removeFormat')
      break
    case 'strikethrough':
      cb.onCommand('strikeThrough')
      break
    default:
      cb.onCommand(name)
      break
  }
}

function buildColorGroup(title: string, values: string[], command: 'foreColor' | 'backColor', cb: ToolbarCallbacks): HTMLElement {
  const group = el('div', { class: 'visual-weaver-color-group', role: 'group', 'aria-label': title })
  const readout = el('span', { class: 'visual-weaver-color-readout', 'aria-hidden': 'true' }, ['Choose a color'])
  group.append(el('div', { class: 'visual-weaver-color-label' }, [title, readout]))
  const grid = el('div', { class: 'visual-weaver-color-grid' })
  const update = () => {
    const swatch = grid.querySelector<HTMLButtonElement>('button:hover') ?? grid.querySelector<HTMLButtonElement>('button:focus')
    readout.textContent = swatch?.title || 'Choose a color'
  }
  for (const color of values) {
    const label = colorLabel(color)
    const swatch = el('button', {
      type: 'button', class: 'visual-weaver-color-swatch', role: 'menuitem',
      title: label, 'aria-label': label, 'data-value': color
    })
    swatch.style.backgroundColor = color
    swatch.addEventListener('mousedown', event => event.preventDefault())
    swatch.addEventListener('pointerenter', () => { readout.textContent = label })
    swatch.addEventListener('pointerleave', update)
    swatch.addEventListener('focus', () => { readout.textContent = label })
    swatch.addEventListener('blur', update)
    swatch.addEventListener('click', () => {
      cb.onCommand(command, color)
      closeAllDropdowns()
    })
    grid.append(swatch)
  }
  group.append(grid)
  return group
}

function makeDropdown(name: string, cb: ToolbarCallbacks): HTMLElement {
  const opts = cb.getOptions()
  const wrap = el('div', { class: 'visual-weaver-dropdown', 'data-dropdown': name })
  const def = BUTTON_DEFS[name] || { icon: name, label: name, title: name }
  const toggle = el('button', {
    type: 'button',
    class: 'visual-weaver-btn visual-weaver-dropdown-toggle',
    'aria-haspopup': 'true',
    'aria-expanded': 'false',
    title: def.title || name
  }) as HTMLButtonElement
  toggle.innerHTML = `${getIcon(def.icon)}<span class="visual-weaver-caret">${getIcon('chevronDown')}</span>`
  toggle.addEventListener('mousedown', (e) => e.preventDefault())
  toggle.addEventListener('click', (e) => {
    e.stopPropagation()
    const isOpen = wrap.classList.contains('visual-weaver-open')
    closeAllDropdowns()
    if (!isOpen) {
      wrap.classList.add('visual-weaver-open')
      toggle.setAttribute('aria-expanded', 'true')
    }
  })

  const menu = el('div', { class: 'visual-weaver-dropdown-menu', role: 'menu' })

  if (name === 'style') {
    const styles: [string, string, string][] = [
      ['p', 'Paragraph', 'p'],
      ['h1', 'Heading 1', 'h1'],
      ['h2', 'Heading 2', 'h2'],
      ['h3', 'Heading 3', 'h3'],
      ['h4', 'Heading 4', 'h4'],
      ['h5', 'Heading 5', 'h5'],
      ['h6', 'Heading 6', 'h6'],
      ['blockquote', 'Blockquote', 'blockquote'],
      ['pre', 'Code', 'pre']
    ]
    for (const [value, label, tag] of styles) {
      const item = el('button', { type: 'button', class: 'visual-weaver-dropdown-item', role: 'menuitem', 'data-value': value }) as HTMLButtonElement
      item.innerHTML = `<${tag} style="margin:0;font-size:${tag === 'p' ? '14px' : tag === 'h1' ? '22px' : tag === 'h2' ? '19px' : '16px'};font-weight:600">${label}</${tag}>`
      item.addEventListener('mousedown', (e) => e.preventDefault())
      item.addEventListener('click', () => {
        cb.onCommand('formatBlock', value)
        closeAllDropdowns()
      })
      menu.appendChild(item)
    }
  } else if (name === 'font') {
    const fonts = opts.fontNames || FONT_NAMES
    for (const font of fonts) {
      const item = el('button', { type: 'button', class: 'visual-weaver-dropdown-item', role: 'menuitem', 'data-value': font }) as HTMLButtonElement
      item.style.fontFamily = font
      item.textContent = font
      item.addEventListener('mousedown', (e) => e.preventDefault())
      item.addEventListener('click', () => {
        cb.onCommand('fontName', font)
        closeAllDropdowns()
      })
      menu.appendChild(item)
    }
  } else if (name === 'fontsize') {
    const sizes = opts.fontSizes || FONT_SIZES
    for (const size of sizes) {
      const item = el('button', { type: 'button', class: 'visual-weaver-dropdown-item', role: 'menuitem', 'data-value': size }) as HTMLButtonElement
      item.innerHTML = `<span style="font-size:${size}">${size}</span>`
      item.addEventListener('mousedown', (e) => e.preventDefault())
      item.addEventListener('click', () => {
        cb.onCommand('fontSize', size)
        closeAllDropdowns()
      })
      menu.appendChild(item)
    }
  } else if (name === 'color') {
    menu.append(
      buildColorGroup('Text color', opts.colors ?? DEFAULT_COLORS, 'foreColor', cb),
      buildColorGroup('Highlight', opts.backgroundColors ?? DEFAULT_COLORS, 'backColor', cb)
    )
    // Custom color input
    const customRow = el('div', { class: 'visual-weaver-custom-color' })
    const input = el('input', { type: 'color', class: 'visual-weaver-color-input', 'aria-label': 'Custom text color' }) as HTMLInputElement
    input.value = '#000000'
    input.addEventListener('mousedown', (e) => e.preventDefault())
    input.addEventListener('change', () => {
      cb.onCommand('foreColor', input.value)
      closeAllDropdowns()
    })
    customRow.appendChild(input)
    customRow.appendChild(el('span', {}, ['Custom color']))
    menu.appendChild(customRow)
  } else if (name === 'align') {
    const aligns: [string, string, string][] = [
      ['justifyLeft', 'alignLeft', 'Align left'],
      ['justifyCenter', 'alignCenter', 'Align center'],
      ['justifyRight', 'alignRight', 'Align right'],
      ['justifyFull', 'alignJustify', 'Justify']
    ]
    for (const [cmd, icon, label] of aligns) {
      const item = el('button', { type: 'button', class: 'visual-weaver-dropdown-item', role: 'menuitem', 'data-value': cmd }) as HTMLButtonElement
      item.innerHTML = `${getIcon(icon)}<span>${label}</span>`
      item.addEventListener('mousedown', (e) => e.preventDefault())
      item.addEventListener('click', () => {
        cb.onCommand(cmd)
        closeAllDropdowns()
      })
      menu.appendChild(item)
    }
  }

  wrap.appendChild(toggle)
  wrap.appendChild(menu)
  return wrap
}

export function closeAllDropdowns(root: Document | HTMLElement = document): void {
  root.querySelectorAll('.visual-weaver-dropdown.visual-weaver-open').forEach((d) => {
    d.classList.remove('visual-weaver-open')
    const t = d.querySelector('.visual-weaver-dropdown-toggle')
    if (t) t.setAttribute('aria-expanded', 'false')
  })
}

function makeMathRow(cb: ToolbarCallbacks): HTMLElement {
  const row = el('div', { class: 'visual-weaver-math-row', role: 'group', 'aria-label': 'Math tools' })
  row.append(makeButton('math', cb))
  const edit = el('button', { type: 'button', class: 'visual-weaver-btn-secondary visual-weaver-edit-math-values', 'data-command': 'math-edit-values' }, ['Edit values'])
  edit.hidden = true
  edit.addEventListener('mousedown', event => event.preventDefault())
  edit.addEventListener('click', () => cb.onEditMathValues())
  row.append(edit)
  const buttons = el('div', { class: 'visual-weaver-math-buttons' })
  const operands = el('div', { class: 'visual-weaver-math-operands', role: 'group', 'aria-label': 'Optional formula values' })
  const first = el('input', { type: 'text', maxlength: '1000', spellcheck: 'false', placeholder: 'Optional', 'aria-label': 'First math value' })
  const second = el('input', { type: 'text', maxlength: '1000', spellcheck: 'false', placeholder: 'Optional', 'aria-label': 'Second math value' })
  operands.append(el('label', {}, ['A', first]), el('label', {}, ['B', second]))
  const status = el('span', { class: 'visual-weaver-math-status', role: 'status' })
  for (const tool of mathTools) {
    if (cb.getOptions().disabledTools?.includes(`math-${tool.id}`)) continue
    const button = el('button', {
      type: 'button', class: 'visual-weaver-btn visual-weaver-math-button',
      'data-command': `math-${tool.id}`, 'aria-label': `Insert ${tool.label.toLowerCase()}`, title: `Insert ${tool.label.toLowerCase()}`
    }, [tool.icon])
    button.addEventListener('mousedown', event => event.preventDefault())
    button.addEventListener('click', () => {
      const error = cb.onInsertMathTool(tool.id, first.value, second.value)
      status.textContent = error || `${tool.label} inserted.`
    })
    buttons.append(button)
  }
  if (buttons.childElementCount) row.append(buttons, operands)
  row.append(status)
  return row
}

export function buildToolbar(cb: ToolbarCallbacks, groups: string[][]): HTMLElement {
  const toolbar = el('div', { class: 'visual-weaver-toolbar', role: 'toolbar', 'aria-label': 'Formatting toolbar' })
  const dropdownNames = new Set(['style', 'font', 'fontsize', 'color', 'align'])

  const hasMath = groups.some(group => group.includes('math'))
  const regularGroups = groups.map(group => group.filter(name => name !== 'math')).filter(group => group.length)
  regularGroups.forEach((group, gi) => {
    const groupEl = el('div', { class: 'visual-weaver-toolbar-group' })
    for (const name of group) {
      if (dropdownNames.has(name)) {
        groupEl.appendChild(makeDropdown(name, cb))
      } else {
        groupEl.appendChild(makeButton(name, cb))
      }
    }
    toolbar.appendChild(groupEl)
    if (gi < regularGroups.length - 1) {
      toolbar.appendChild(el('div', { class: 'visual-weaver-toolbar-divider', 'aria-hidden': 'true' }))
    }
  })

  if (hasMath) toolbar.append(makeMathRow(cb))

  // Close dropdowns on outside click
  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('.visual-weaver-dropdown')) closeAllDropdowns()
  })

  return toolbar
}

export function buildFloatingToolbar(cb: ToolbarCallbacks, buttons: string[]): HTMLElement {
  const toolbar = el('div', { class: 'visual-weaver-floating-toolbar', role: 'toolbar', 'aria-label': 'Floating formatting toolbar' })
  const dropdownNames = new Set(['style', 'font', 'fontsize', 'color', 'align'])
  for (const name of buttons) {
    if (dropdownNames.has(name)) toolbar.appendChild(makeDropdown(name, cb))
    else toolbar.appendChild(makeButton(name, cb))
  }
  return toolbar
}

export function updateActiveStates(root: HTMLElement): void {
  const map: Record<string, string> = {
    bold: 'bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'strikeThrough',
    subscript: 'subscript',
    superscript: 'superscript',
    ul: 'insertUnorderedList',
    ol: 'insertOrderedList'
  }
  for (const [btnName, cmd] of Object.entries(map)) {
    const btn = root.querySelector(`[data-command="${btnName}"]`)
    if (!btn) continue
    let active = false
    try {
      active = document.queryCommandState(cmd)
    } catch {
      active = false
    }
    btn.classList.toggle('visual-weaver-active', active)
    btn.setAttribute('aria-pressed', String(active))
  }
  const selection = window.getSelection()
  const anchor = selection?.anchorNode
  const element = anchor instanceof Element ? anchor : anchor?.parentElement
  for (const [name, tag] of [['blockquote','blockquote'], ['code','pre']]) {
    const active = !!element?.closest(tag)
    root.querySelectorAll(`[data-command="${name}"]`).forEach(btn => {
      btn.classList.toggle('visual-weaver-active', active)
      btn.setAttribute('aria-pressed', String(active))
    })
  }
  // Align active
  const alignMap: Record<string, string> = {
    justifyLeft: 'justifyLeft',
    justifyCenter: 'justifyCenter',
    justifyRight: 'justifyRight',
    justifyFull: 'justifyFull'
  }
  for (const [cmd] of Object.entries(alignMap)) {
    try {
      if (document.queryCommandState(cmd)) {
        root.querySelectorAll('.visual-weaver-dropdown[data-dropdown="align"] .visual-weaver-dropdown-item').forEach((item) => {
          item.classList.toggle('visual-weaver-active', (item as HTMLElement).dataset.value === cmd)
        })
      }
    } catch { /* noop */ }
  }
}
