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

