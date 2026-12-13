import type { MathRenderer } from './math'

/**
 * VisualWeaver — public types
 * Zero-dependency WYSIWYG editor. HTML + CSS + TypeScript + SVG.
 */

export type EditorVariant = 'full' | 'lite'

export type ToolbarMode = 'top' | 'floating' | 'both'

export type EditorEventName =
  | 'change'
  | 'input'
  | 'focus'
  | 'blur'
  | 'ready'
  | 'selectionChange'
  | 'imageUpload'
  | 'videoInsert'
  | 'linkInsert'
  | 'fullscreen'

export type ToolbarButtonName =
  | 'style'
  | 'font'
  | 'fontsize'
  | 'color'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'subscript'
  | 'superscript'
  | 'reference'
  | 'clear'
  | 'align'
  | 'ul'
  | 'ol'
  | 'indent'
  | 'outdent'
  | 'link'
  | 'unlink'
  | 'image'
  | 'video'
  | 'table'
  | 'hr'
  | 'blockquote'
  | 'code'
  | 'undo'
  | 'redo'
  | 'math'
  | 'codeview'
  | 'fullscreen'
  | 'wordcount'
  | 'help'
  | string

export interface VisualWeaverCallbacks {
  onChange?: (html: string, text: string, editor: any) => void
  onInput?: (html: string, text: string, editor: any) => void
  onFocus?: (editor: any) => void
  onBlur?: (editor: any) => void
  onReady?: (editor: any) => void
  onImageUpload?: (file: File, editor: any) => Promise<string> | string
  onVideoInsert?: (url: string, editor: any) => void
  onLinkInsert?: (url: string, text: string, editor: any) => void
  onSelectionChange?: (editor: any) => void
  onFullscreen?: (isFullscreen: boolean, editor: any) => void
  /** Image upload callback alias */
  onImageUploadHandler?: (file: File, editor: any) => Promise<string> | string
}

export interface VisualWeaverOptions extends VisualWeaverCallbacks {
  /** Full toolbar or essentials-only preset. Default: full. */
  variant?: EditorVariant
  /** Editor height. Number = px. String = CSS value. Default: 300 */
  height?: number | string
  minHeight?: number | string
  maxHeight?: number | string
  placeholder?: string
  /** 'top' = classic toolbar on top. 'floating' = toolbar on text selection. 'both' = both. Default: 'both' */
  mode?: ToolbarMode
  /** Toolbar layout. Array of groups. Each group is array of button names. */
  toolbar?: string[][]
  /** Floating toolbar buttons. Default: compact inline set */
  floatingToolbar?: string[]
  /** Tool IDs to disable for this instance, including matching shortcuts. Set at initialization. */
  disabledTools?: ToolbarButtonName[]
  /** Show the editor height resize handle. Default: true. */
  resize?: boolean
  /** Show contextual resize, delete and table controls in Full. Default: true. */
  objectControls?: boolean
  theme?: 'light' | 'dark' | 'auto'
  language?: string
  fontNames?: string[]
  fontSizes?: string[]
  colors?: string[]
  backgroundColors?: string[]
  /** URL to POST image file to (multipart/form-data, default field: file). Accepts JSON url, src, path, or data.url. onImageUpload takes precedence. */
  imageUploadUrl?: string
  imageUploadField?: string
  tableRows?: number
  tableCols?: number
  spellcheck?: boolean
  autofocus?: boolean
  readonly?: boolean
  disabled?: boolean
  value?: string
  /** Show word/character count footer. Default: true */
  wordCount?: boolean
  /** Enable LaTeX formulas in Full. Off by default; load KaTeX or provide mathRenderer. */
  math?: boolean
  /** Optional imported KaTeX renderToString function (instead of the browser global). */
  mathRenderer?: MathRenderer
  /** Show HTML code view toggle. Default: true */
  codeView?: boolean
  /** Show fullscreen toggle. Default: true */
  fullscreen?: boolean
  /** Extra CSS class on root */
  className?: string
  /** Nested callbacks object */
  callbacks?: VisualWeaverCallbacks
  /** Allow pasting HTML. Default: true */
  pasteHTML?: boolean
  /** Strip disallowed tags on paste/input (basic XSS guard). Default: true */
  sanitize?: boolean
}

export interface EditorSelection {
  range: Range | null
  node: Node | null
  offset: number
  text: string
  isCollapsed: boolean
}

export type EditorCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikeThrough'
  | 'subscript'
  | 'superscript'
  | 'removeFormat'
  | 'unlink'
  | 'justifyLeft'
  | 'justifyCenter'
  | 'justifyRight'
  | 'justifyFull'
  | 'insertUnorderedList'
  | 'insertOrderedList'
  | 'indent'
  | 'outdent'
  | 'insertHorizontalRule'
  | 'undo'
  | 'redo'
  | 'selectAll'
  | 'formatBlock'
  | 'fontName'
  | 'fontSize'
  | 'foreColor'
  | 'hiliteColor'
  | 'backColor'
  | 'createLink'
  | 'insertHTML'
  | 'insertImage'
  | 'insertTable'
  | 'insertVideo'
  | string
