/**
 * WeaveEditor for React (18/19) — copy this file into your project.
 * Requires: npm install weave-editor
 * CSS: import 'weave-editor/dist/weave-editor.css'
 *
 * Usage:
 *   <WeaveEditor value={html} onChange={setHtml} height={320} placeholder="Write…" />
 */
import { useEffect, useRef } from 'react'
import WeaveEditor from 'weave-editor'
import type { WeaveEditorOptions } from 'weave-editor'

export interface WeaveEditorProps extends Omit<WeaveEditorOptions, 'value' | 'onChange'> {
  value?: string
  onChange?: (html: string, text: string) => void
  onReady?: (editor: WeaveEditor) => void
  className?: string
  id?: string
}

export default function WeaveEditorReact({
  value,
  onChange,
  onReady,
  className,
  id,
  ...options
}: WeaveEditorProps) {
  const ref = useRef<HTMLDivElement>(null)
  const editorRef = useRef<WeaveEditor | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const valueRef = useRef(value)
  valueRef.current = value

  useEffect(() => {
    if (!ref.current) return
    const editor = new WeaveEditor(ref.current, {
      ...options,
      value: valueRef.current,
      onChange: (html, text) => onChangeRef.current?.(html, text),
      onReady: (ed) => onReady?.(ed as unknown as WeaveEditor)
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
export function useWeaveEditor(options: WeaveEditorOptions = {}) {
  const ref = useRef<HTMLDivElement>(null)
  const editorRef = useRef<WeaveEditor | null>(null)

  useEffect(() => {
    if (!ref.current) return
    const editor = new WeaveEditor(ref.current, options)
    editorRef.current = editor
    return () => editor.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { ref, editorRef }
}
