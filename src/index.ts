/**
 * VisualWeaver — free open-source WYSIWYG editor.
 * Zero dependencies. HTML + CSS + TypeScript + SVG icons.
 *
 * CDN:
 *   <link rel="stylesheet" href="https://unpkg.com/visual-weaver/dist/visual-weaver.css">
 *   <script src="https://unpkg.com/visual-weaver/dist/visual-weaver.umd.js"></script>
 *   <script>new VisualWeaver('#editor', { height: 300 })</script>
 *
 * NPM / ESM:
 *   import VisualWeaver from 'visual-weaver'
 *   import 'visual-weaver/dist/visual-weaver.css'
 *   const editor = new VisualWeaver('#editor')
 *
 * NPM / CJS:
 *   const VisualWeaver = require('visual-weaver')
 */
import { VisualWeaver } from './editor'

export { VisualWeaver } from './editor'
export type {
  VisualWeaverOptions,
  VisualWeaverCallbacks,
  ToolbarMode,
  EditorVariant,
  EditorEventName,
  ToolbarButtonName,
  EditorSelection,
  EditorCommand
} from './types'
export { icons, getIcon } from './icons'
export { DEFAULT_TOOLBAR, FLOATING_TOOLBAR, LITE_TOOLBAR, LITE_FLOATING_TOOLBAR } from './toolbar'
export { FONT_NAMES, FONT_SIZES, DEFAULT_COLORS } from './commands'

// Default export for `import VisualWeaver from 'visual-weaver'`
export default VisualWeaver

// UMD / IIFE global
declare global {
  interface Window {
    VisualWeaver: typeof VisualWeaver
  }
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.VisualWeaver = VisualWeaver
}

export type { MathRenderer } from './math'
