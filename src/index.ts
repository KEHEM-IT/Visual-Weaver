/**
 * WeaveEditor — free open-source WYSIWYG editor (Summernote/Froala style).
 * Zero dependencies. HTML + CSS + TypeScript + SVG icons.
 *
 * CDN:
 *   <link rel="stylesheet" href="https://unpkg.com/weave-editor/dist/weave-editor.css">
 *   <script src="https://unpkg.com/weave-editor/dist/weave-editor.umd.js"></script>
 *   <script>new WeaveEditor('#editor', { height: 300 })</script>
 *
 * NPM / ESM:
 *   import WeaveEditor from 'weave-editor'
 *   import 'weave-editor/dist/weave-editor.css'
 *   const editor = new WeaveEditor('#editor')
 *
 * NPM / CJS:
 *   const WeaveEditor = require('weave-editor')
 */
import { WeaveEditor } from './editor'

export { WeaveEditor } from './editor'
export type {
  WeaveEditorOptions,
  WeaveEditorCallbacks,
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

// Default export for `import WeaveEditor from 'weave-editor'`
export default WeaveEditor

// UMD / IIFE global
declare global {
  interface Window {
    WeaveEditor: typeof WeaveEditor
  }
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.WeaveEditor = WeaveEditor
}
