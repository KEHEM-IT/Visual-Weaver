/**
 * VisualWeaver for Next.js (App Router) — copy into your project.
 * Requires: npm install visual-weaver
 *
 * Next.js App Router is server-first, so the editor must be a Client Component
 * and loaded with ssr: false via next/dynamic.
 *
 * Usage (app/editor/page.tsx):
 *   'use client'
 *   import dynamic from 'next/dynamic'
 *   import 'visual-weaver/dist/visual-weaver.css'
 *   const VisualWeaver = dynamic(() => import('./VisualWeaver'), { ssr: false })
 *   export default function Page() {
 *     return <VisualWeaver value="<p>Hello</p>" onChange={(html) => console.log(html)} />
 *   }
 */
'use client'

import { useEffect, useRef } from 'react'
import VisualWeaver from 'visual-weaver'
import type { VisualWeaverOptions } from 'visual-weaver'

export interface VisualWeaverNextProps extends Omit<VisualWeaverOptions, 'value' | 'onChange'> {
  value?: string
  onChange?: (html: string, text: string) => void
  onReady?: (editor: VisualWeaver) => void
}

export default function VisualWeaverNext({ value, onChange, onReady, ...options }: VisualWeaverNextProps) {
  const ref = useRef<HTMLDivElement>(null)
  const editorRef = useRef<VisualWeaver | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (!ref.current) return
    const editor = new VisualWeaver(ref.current, {
      ...options,
      value,
      onChange: (html, text) => onChangeRef.current?.(html, text),
      onReady: (ed) => onReady?.(ed as unknown as VisualWeaver)
    })
    editorRef.current = editor
    return () => editor.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const editor = editorRef.current
    if (editor && value !== undefined && editor.getValue() !== value) {
      editor.setValue(value)
    }
  }, [value])

  return <div ref={ref} />
}
