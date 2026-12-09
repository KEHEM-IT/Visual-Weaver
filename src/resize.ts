import { el } from './utils'

/** Pointer and keyboard resizing shared by the editor and selected objects. */
export function resizeHandle(label: string, read: () => number, apply: (value: number) => void, finish: () => void, vertical = false): HTMLButtonElement {
  const button = el('button', { type: 'button', 'aria-label': label, title: `${label} · drag or use arrow keys` }, [vertical ? '⠿' : '↔'])
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    event.preventDefault()
    button.focus({ preventScroll: true })
    const start = vertical ? event.clientY : event.clientX
    const size = read()
    let changed = false
    button.setPointerCapture(event.pointerId)
    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      const delta = (vertical ? e.clientY : e.clientX) - start
      if (!delta && !changed) return
      changed = true
      apply(size + delta)
    }
    const end = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      button.removeEventListener('pointermove', move)
      button.removeEventListener('lostpointercapture', end)
      if (changed) finish()
    }
    button.addEventListener('pointermove', move)
    button.addEventListener('lostpointercapture', end)
  })
  button.addEventListener('keydown', event => {
    const [less, more] = vertical ? ['ArrowUp','ArrowDown'] : ['ArrowLeft','ArrowRight']
    if (event.key !== less && event.key !== more) return
    event.preventDefault()
    apply(read() + (event.key === more ? 16 : -16))
    finish()
  })
  return button
}

export class ObjectControls {
  readonly ui = el('div', { class: 'weave-object-tools', role: 'group', 'aria-label': 'Selected object' })
  private outline = el('div', { class: 'weave-object-outline', 'aria-hidden': 'true' })
  private label = el('span')
  private object: HTMLElement | null = null
  private resize: HTMLButtonElement

  constructor(private editable: HTMLElement, private root: HTMLElement, private changed: () => void) {
    this.resize = resizeHandle('Resize selected object', () => this.object?.getBoundingClientRect().width || 0, width => {
      if (!this.object) return
      const style = getComputedStyle(this.editable)
      const available = Math.max(32, this.editable.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))
      this.object.style.width = `${Math.round(Math.max(32, Math.min(width, available)))}px`
      if (this.object instanceof HTMLImageElement) this.object.style.height = 'auto'
      else this.object.style.tableLayout = 'fixed'
      this.refresh()
    }, changed)
    const remove = el('button', { type: 'button' }, ['Delete'])
    remove.addEventListener('click', () => this.remove())
    this.ui.addEventListener('keydown', event => {
      if (event.key === 'Escape') { this.clear(); this.editable.focus() }
      if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.remove() }
    })
    this.ui.append(this.label, this.resize, remove)
    this.root.append(this.outline)
    this.clear()
  }

  select(target: EventTarget | null, focus = false): boolean {
    const object = target instanceof Element ? target.closest<HTMLElement>('img,table') : null
    if (!object || !this.editable.contains(object) || !this.editable.isContentEditable) { this.clear(); return false }
    this.object = object
    this.label.textContent = object.tagName === 'IMG' ? 'Image selected' : 'Table selected'
    this.ui.hidden = false
    this.refresh()
    if (focus) this.resize.focus({ preventScroll: true })
    return true
  }

  clear(): void { this.object = null; this.ui.hidden = true; this.outline.hidden = true }

  refresh(): void {
    if (!this.object || !this.editable.contains(this.object)) { this.clear(); return }
    const item = this.object.getBoundingClientRect()
    const area = this.editable.getBoundingClientRect()
    const root = this.root.getBoundingClientRect()
    const top = Math.max(item.top, area.top), bottom = Math.min(item.bottom, area.bottom)
    const left = Math.max(item.left, area.left), right = Math.min(item.right, area.right)
    this.outline.hidden = bottom <= top || right <= left
    Object.assign(this.outline.style, { top: `${top - root.top - this.root.clientTop}px`, left: `${left - root.left - this.root.clientLeft}px`, width: `${right - left}px`, height: `${bottom - top}px` })
  }

  private remove(): void {
    if (!this.object || !this.editable.contains(this.object) || !this.editable.isContentEditable) { this.clear(); return }
    const figure = this.object instanceof HTMLImageElement ? this.object.closest('figure') : null
    const object = figure && this.editable.contains(figure) ? figure : this.object
    this.clear()
    this.editable.focus()
    const range = document.createRange()
    range.selectNode(object)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    if (!document.execCommand('delete') || this.editable.contains(object)) object.remove()
    this.changed()
  }
}
