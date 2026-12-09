/**
 * Formatting commands — thin wrapper over document.execCommand with modern fallbacks.
 * execCommand is deprecated but still the only cross-browser contenteditable API without a full ProseMirror/TipTap-style model.
 * We keep it isolated here so it can be swapped later.
 */

export interface CommandContext {
  editable: HTMLElement
}

function exec(cmd: string, value?: string | null): boolean {
  try {
    return (document as any).execCommand(cmd, false, value ?? null)
  } catch {
    return false
  }
}

export function enableStyleWithCSS(): void {
  try {
    ;(document as any).execCommand('styleWithCSS', false, true)
  } catch {
    /* noop */
  }
  try {
    ;(document as any).execCommand('defaultParagraphSeparator', false, 'p')
  } catch {
    /* noop */
  }
}

export const commands = {
  bold: () => exec('bold'),
  italic: () => exec('italic'),
  underline: () => exec('underline'),
  strikethrough: () => exec('strikeThrough'),
  subscript: () => exec('subscript'),
  superscript: () => exec('superscript'),
  removeFormat: () => {
    exec('removeFormat')
    exec('unlink')
    return true
  },
  unlink: () => exec('unlink'),
  justifyLeft: () => exec('justifyLeft'),
  justifyCenter: () => exec('justifyCenter'),
  justifyRight: () => exec('justifyRight'),
  justifyFull: () => exec('justifyFull'),
  insertUnorderedList: () => exec('insertUnorderedList'),
  insertOrderedList: () => exec('insertOrderedList'),
  indent: () => exec('indent'),
  outdent: () => exec('outdent'),
  insertHorizontalRule: () => exec('insertHorizontalRule'),
  undo: () => exec('undo'),
  redo: () => exec('redo'),
  selectAll: () => exec('selectAll'),

  formatBlock(tag: string) {
    // execCommand needs <p> style values in some browsers
    const map: Record<string, string> = {
      p: 'p',
      h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6',
      blockquote: 'blockquote',
      pre: 'pre',
      code: 'pre'
    }
    return exec('formatBlock', map[tag] || tag)
  },

  fontName(name: string) {
    return exec('fontName', name)
  },

  fontSize(size: string) {
    // Map px sizes to execCommand 1-7 scale, then fix with CSS
    const px = parseInt(size, 10)
    const scale = px <= 10 ? '1' : px <= 12 ? '2' : px <= 14 ? '3' : px <= 18 ? '4' : px <= 24 ? '5' : px <= 32 ? '6' : '7'
    const ok = exec('fontSize', scale)
    if (ok) {
      // Replace <font size="n"> with styled span for accurate px
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0)
        // Find font tags inside range and convert
        const container = range.commonAncestorContainer
        const root = container.nodeType === 1 ? (container as Element) : container.parentElement
        if (root) {
          root.querySelectorAll('font[size]').forEach((font) => {
            const span = document.createElement('span')
            span.style.fontSize = size
            span.innerHTML = font.innerHTML
            font.replaceWith(span)
          })
        }
      }
    }
    return ok
  },

  foreColor(color: string) {
    return exec('foreColor', color)
  },

  backColor(color: string) {
    // hiliteColor is the standard name, backColor is IE legacy
    if (!exec('hiliteColor', color)) exec('backColor', color)
    return true
  },

  createLink(url: string) {
    return exec('createLink', url)
  },

  insertHTML(html: string) {
    if (document.queryCommandSupported?.('insertHTML')) {
      return exec('insertHTML', html)
    }
    // Fallback: insert via range
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const range = sel.getRangeAt(0)
    range.deleteContents()
    const template = document.createElement('template')
    template.innerHTML = html
    const frag = template.content
    const last = frag.lastChild
    range.insertNode(frag)
    if (last) {
      range.setStartAfter(last)
      range.collapse(true)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    return true
  },

  insertImage(url: string, alt = '') {
    return exec('insertImage', url)
  },

  insertText(text: string) {
    return exec('insertText', text)
  },

  queryState(cmd: string): boolean {
    try {
      return document.queryCommandState(cmd)
    } catch {
      return false
    }
  },

  queryValue(cmd: string): string {
    try {
      return document.queryCommandValue(cmd) || ''
    } catch {
      return ''
    }
  }
}

export const FONT_SIZES = ['10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px']
export const FONT_NAMES = [
  'Mekholi', 'Arial', 'Arial Black', 'Comic Sans MS', 'Courier New', 'Georgia',
  'Helvetica', 'Impact', 'Times New Roman', 'Trebuchet MS', 'Verdana'
]
export const DEFAULT_COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#cccccc', '#eeeeee', '#f3f3f3', '#ffffff',
  '#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4',
  '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800', '#ff5722',
  '#795548', '#607d8b'
]
