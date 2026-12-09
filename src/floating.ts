/**
 * Floating toolbar — appears above text selection (Froala / Medium style).
 * Positioned relative to the editor root, clamped to viewport.
 */
import { clamp } from './utils'

export class FloatingToolbarController {
  private toolbar: HTMLElement
  private root: HTMLElement
  private editable: HTMLElement
  private visible = false
  private raf = 0

  constructor(toolbar: HTMLElement, root: HTMLElement, editable: HTMLElement) {
    this.toolbar = toolbar
    this.root = root
    this.editable = editable
    this.toolbar.style.display = 'none'
    this.toolbar.setAttribute('aria-hidden', 'true')
  }

  show(): void {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      this.hide()
      return
    }
    const range = sel.getRangeAt(0)
    // Must be inside editable
    if (!this.editable.contains(range.commonAncestorContainer)) {
      this.hide()
      return
    }
    const rect = range.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) {
      this.hide()
      return
    }
    const rootRect = this.root.getBoundingClientRect()
    // Position above selection, centered
    const toolbarWidth = this.toolbar.offsetWidth || 320
    const toolbarHeight = this.toolbar.offsetHeight || 40
    let left = rect.left + rect.width / 2 - toolbarWidth / 2
    let top = rect.top - toolbarHeight - 8

    // Clamp horizontally to root
    left = clamp(left, rootRect.left + 4, rootRect.right - toolbarWidth - 4)
    // If not enough space above, show below
    if (top < rootRect.top + 4) {
      top = rect.bottom + 8
    }

    this.toolbar.style.display = 'flex'
    this.toolbar.style.left = `${left - rootRect.left + this.root.scrollLeft}px`
    this.toolbar.style.top = `${top - rootRect.top + this.root.scrollTop}px`
    this.toolbar.setAttribute('aria-hidden', 'false')
    this.visible = true
  }

  hide(): void {
    if (!this.visible) return
    this.toolbar.style.display = 'none'
    this.toolbar.setAttribute('aria-hidden', 'true')
    this.visible = false
  }

  isVisible(): boolean {
    return this.visible
  }

  scheduleShow(): void {
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(() => this.show())
  }

  destroy(): void {
    cancelAnimationFrame(this.raf)
    this.hide()
  }
}
