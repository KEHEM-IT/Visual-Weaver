import { el } from './utils'
import { addTableColumn, addTableRow } from './table-grid'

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
  readonly ui = el('div', { class: 'visual-weaver-object-tools', role: 'group', 'aria-label': 'Selected object' })
  private outline = el('div', { class: 'visual-weaver-object-outline', 'aria-hidden': 'true' })
  private label = el('span')
  private object: HTMLElement | null = null
  private resize: HTMLButtonElement
  private cell: HTMLTableCellElement | null = null
  private plus = el('div', { class: 'visual-weaver-table-tools', role: 'group', 'aria-label': 'Table insertion' })
  private rowButton = this.plusButton('Add row below', 'row')
  private columnButton = this.plusButton('Add column after', 'column')

  constructor(private editable: HTMLElement, private root: HTMLElement, private changed: () => void) {
    this.resize = resizeHandle('Resize selected object', () => this.object?.getBoundingClientRect().width || 0, width => {
      if (!this.object) return
      const style = getComputedStyle(this.editable)
      const available = Math.max(32, this.editable.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))
      const previousRect = this.object.getBoundingClientRect()
      this.object.style.width = `${Math.round(Math.max(32, Math.min(width, available)))}px`
      if (this.object instanceof HTMLImageElement) this.object.style.height = 'auto'
      else if (this.object instanceof HTMLTableElement) this.object.style.tableLayout = 'fixed'
      else if (!this.object.matches('.visual-weaver-video-wrap')) {
        const rect = previousRect
        if (!this.object.style.aspectRatio && rect.width && rect.height) this.object.style.aspectRatio = `${rect.width} / ${rect.height}`
        this.object.style.height = 'auto'
      }
      this.refresh()
    }, changed)
    const remove = el('button', { type: 'button' }, ['Delete'])
    remove.addEventListener('click', () => this.remove())
    this.ui.addEventListener('keydown', event => {
      if (event.key === 'Escape') { this.clear(); this.editable.focus() }
      if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.remove() }
    })
    this.ui.append(this.label, this.resize, remove)
    this.plus.append(this.rowButton, this.columnButton)
    this.root.append(this.outline, this.plus)
    this.plus.addEventListener('keydown', event => {
      if (event.key === 'Escape') { this.clear(); this.editable.focus() }
    })
    this.clear()
  }

  private plusButton(label: string, direction: 'row' | 'column'): HTMLButtonElement {
    const button = el('button', { type: 'button', class: `visual-weaver-table-plus visual-weaver-table-plus-${direction}`, 'aria-label': label, title: label }, ['+'])
    button.addEventListener('pointerdown', event => event.preventDefault())
    button.addEventListener('click', () => this.add(direction))
    return button
  }

  private add(direction: 'row' | 'column'): void {
    if (!this.cell || !this.editable.contains(this.cell) || !this.editable.isContentEditable) return
    const table = this.cell.closest('table')
    if (!table) return
    const next = direction === 'row' ? addTableRow(table, this.cell) : addTableColumn(table, this.cell)
    if (!next) return
    this.editable.focus({ preventScroll: true })
    const range = document.createRange()
    range.selectNodeContents(next)
    range.collapse(true)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    this.select(next)
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.changed()
  }

  setActiveCell(target: EventTarget | null): void {
    const next = target instanceof Element ? target.closest<HTMLTableCellElement>('td,th') : null
    if (!next || !this.editable.contains(next) || !this.editable.isContentEditable || this.cell === next) return
    this.cell = next
    this.placePlus()
  }

  select(target: EventTarget | null, focus = false, point?: { x: number; y: number }): boolean {
    let object = target instanceof Element ? target.closest<HTMLElement>('img, iframe, video, .visual-weaver-video-wrap, table') : null
    // An iframe consumes pointer events in its own document. In visual editing
    // the frame is click-through; resolve the actual media by its client bounds.
    if (point && (!object || object.tagName === 'TABLE')) {
      const media = Array.from(this.editable.querySelectorAll<HTMLElement>('iframe,video')).find(node => {
        const box = node.getBoundingClientRect()
        return point.x >= box.left && point.x < box.right && point.y >= box.top && point.y < box.bottom
      })
      if (media) object = media
    }
    if (!object || !this.editable.contains(object) || !this.editable.isContentEditable) { this.clear(); return false }
    const wrapper = object.closest<HTMLElement>('.visual-weaver-video-wrap')
    this.object = wrapper && this.editable.contains(wrapper) ? wrapper : object
    const isTable = this.object.tagName === 'TABLE'
    this.label.textContent = isTable ? 'Table selected' : this.object.tagName === 'IMG' ? 'Image selected' : 'Video selected'
    this.cell = null
    if (isTable) this.setActiveCell(target)
    this.refresh()
    if ((focus || (!!point && !isTable)) && !this.ui.hidden) this.resize.focus({ preventScroll: true })
    return true
  }

  clear(): void { this.object = null; this.cell = null; this.ui.hidden = true; this.outline.hidden = true; this.plus.hidden = true }

  private placePlus(): void {
    const cell = this.cell
    if (!cell || !this.editable.contains(cell) || !this.editable.isContentEditable) { this.plus.hidden = true; return }
    const table = cell.closest('table')
    if (!table) { this.plus.hidden = true; return }
    const area = this.editable.getBoundingClientRect(), rect = cell.getBoundingClientRect(), tableBox = table.getBoundingClientRect()
    if (rect.right <= area.left || rect.left >= area.right || rect.bottom <= area.top || rect.top >= area.bottom) { this.plus.hidden = true; return }
    const root = this.root.getBoundingClientRect()
    const x = root.left + this.root.clientLeft, y = root.top + this.root.clientTop
    const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max))
    this.plus.hidden = false
    const rowX = clamp(tableBox.right + 2, area.left, area.right - this.rowButton.offsetWidth - 3)
    const rowY = clamp((rect.top + rect.bottom - this.rowButton.offsetHeight) / 2, area.top + 2, area.bottom - this.rowButton.offsetHeight - 2)
    const colX = clamp((rect.left + rect.right - this.columnButton.offsetWidth) / 2, area.left + 2, area.right - this.columnButton.offsetWidth - 2)
    const colY = clamp(rect.bottom - this.columnButton.offsetHeight / 2, area.top + 2, area.bottom - this.columnButton.offsetHeight - 2)
    Object.assign(this.rowButton.style, { left: `${rowX - x}px`, top: `${rowY - y}px` })
    Object.assign(this.columnButton.style, { left: `${colX - x}px`, top: `${colY - y}px` })
  }

  refresh(): void {
    this.placePlus()
    if (!this.object || !this.editable.contains(this.object)) { this.object = null; this.ui.hidden = true; this.outline.hidden = true; return }
    const item = this.object.getBoundingClientRect()
    const area = this.editable.getBoundingClientRect()
    const root = this.root.getBoundingClientRect()
    const top = Math.max(item.top, area.top), bottom = Math.min(item.bottom, area.bottom)
    const left = Math.max(item.left, area.left), right = Math.min(item.right, area.right)
    const x = root.left + this.root.clientLeft, y = root.top + this.root.clientTop
    this.outline.hidden = this.ui.hidden = bottom <= top || right <= left
    if (this.ui.hidden) return
    Object.assign(this.outline.style, { top: `${top - y}px`, left: `${left - x}px`, width: `${right - left}px`, height: `${bottom - top}px` })
    const buttonTop = top - this.ui.offsetHeight - 3 >= area.top ? top - this.ui.offsetHeight - 3 : Math.min(bottom + 3, area.bottom - this.ui.offsetHeight)
    Object.assign(this.ui.style, { top: `${buttonTop - y}px`, left: `${Math.max(area.left + 3, right - this.ui.offsetWidth) - x}px` })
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
