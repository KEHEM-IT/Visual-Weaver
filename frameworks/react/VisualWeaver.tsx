/**
 * VisualWeaver for React (18/19) — copy this file into your project.
 * Requires: npm install visual-weaver
 * CSS: import 'visual-weaver/dist/visual-weaver.css'
 *
 * Usage:
 *   <VisualWeaver value={html} onChange={setHtml} height={320} placeholder="Write…" />
 */
import { useEffect, useRef } from 'react'
import VisualWeaver from 'visual-weaver'
import type { VisualWeaverOptions } from 'visual-weaver'

export interface VisualWeaverProps extends Omit<VisualWeaverOptions, 'value' | 'onChange'> {
  value?: string
  onChange?: (html: string, text: string) => void
  onReady?: (editor: VisualWeaver) => void
  className?: string
  id?: string
}

export default function VisualWeaverReact({
  value,
  onChange,
  onReady,
  className,
  id,
  ...options
}: VisualWeaverProps) {
  const ref = useRef<HTMLDivElement>(null)
  const editorRef = useRef<VisualWeaver | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const valueRef = useRef(value)
  valueRef.current = value

  useEffect(() => {
    if (!ref.current) return
    const editor = new VisualWeaver(ref.current, {
      ...options,
      value: valueRef.current,
      onChange: (html, text) => onChangeRef.current?.(html, text),
      onReady: (ed) => onReady?.(ed as unknown as VisualWeaver)
    })
    editorRef.current = editor
    return () => {
      editor.destroy()
      editorRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external value changes (controlled mode)
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (value !== undefined && editor.getValue() !== value) {
      editor.setValue(value)
    }
  }, [value])

  return <div ref={ref} id={id} className={className} />
}

// Also export imperative handle helper
export function useVisualWeaver(options: VisualWeaverOptions = {}) {
  const ref = useRef<HTMLDivElement>(null)
  const editorRef = useRef<VisualWeaver | null>(null)

  useEffect(() => {
    if (!ref.current) return
    const editor = new VisualWeaver(ref.current, options)
    editorRef.current = editor
    return () => editor.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { ref, editorRef }
}
