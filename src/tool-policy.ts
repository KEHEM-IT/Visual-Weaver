/** Map browser command names to the editor tool that owns them. */
export function commandTool(command: string, value?: string): string {
  const name = command.toLowerCase()
  if (name === 'formatblock') {
    const tag = value?.replace(/[<>]/g, '').toLowerCase()
    return tag === 'blockquote' ? 'blockquote' : tag === 'pre' ? 'code' : 'style'
  }
  if (/^justify(left|center|right|full)$/.test(name)) return 'align'
  switch (name) {
    case 'removeformat': return 'clear'
    case 'insertunorderedlist': return 'ul'
    case 'insertorderedlist': return 'ol'
    case 'inserthorizontalrule': return 'hr'
    case 'fontname': return 'font'
    case 'forecolor': case 'backcolor': case 'hilitecolor': return 'color'
    case 'createlink': return 'link'
    case 'insertimage': return 'image'
    default: return name
  }
}

export function nativeTool(inputType: string): string {
  if (inputType === 'historyUndo') return 'undo'
  if (inputType === 'historyRedo') return 'redo'
  if (inputType.startsWith('format')) return commandTool(inputType.slice(6))
  return commandTool(inputType)
}
