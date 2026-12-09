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
    const container = this.editable.getBoundingClientRect()
    const topEdge = Math.max(0, rootRect.top, container.top)
    const bottomEdge = Math.min(window.innerHeight, rootRect.bottom, container.bottom)
    if (rect.bottom <= topEdge || rect.top >= bottomEdge || rect.right <= Math.max(0, container.left) || rect.left >= Math.min(window.innerWidth, container.right)) { this.hide(); return }
    this.toolbar.style.display = 'flex'
    this.visible = true
    const width = this.toolbar.offsetWidth
    const height = this.toolbar.offsetHeight
    const above = rect.top - topEdge - 8
    const below = bottomEdge - rect.bottom - 8
    if (above < height && below < height) { this.hide(); return }
    const placeAbove = above >= height && (below < height || above >= below)
    const top = placeAbove ? rect.top - height - 8 : rect.bottom + 8
    const left = clamp(rect.left + rect.width / 2 - width / 2, Math.max(0, rootRect.left) + 4, Math.min(window.innerWidth, rootRect.right) - width - 4)
    this.toolbar.classList.toggle('visual-weaver-floating-above', placeAbove)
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
