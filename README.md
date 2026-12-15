# Visual Weaver

A rich-text editor for JavaScript and TypeScript apps. Add a toolbar above the editor, show it when text is selected, or use both. Configure the tools per editor instance and save the result as HTML. MIT licensed, with zero runtime dependencies for the core editor.

[Live playground](https://kehem-it.github.io/Visual-Weaver/) · [Documentation](https://kehem-it.github.io/Visual-Weaver/docs/) · [GitHub](https://github.com/KEHEM-IT/Visual-Weaver) · [Changelog](https://github.com/KEHEM-IT/Visual-Weaver/blob/main/CHANGELOG.md)

## Quick start

Install the package in your frontend project:

```bash
npm install visual-weaver
```

Add a mount element to your page:

```html
<div id="editor"></div>
```

Import both the editor and its stylesheet in your client entry point:

```ts
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

const editor = new VisualWeaver('#editor', {
  mode: 'both',
  placeholder: 'Write an article…',
  value: '<p>Start editing here.</p>',
  onChange(html) {
    // Keep your app's draft state in sync here.
    console.log(html)
  }
})

// Read the current HTML when the user saves.
const html = editor.getValue()
```

You can also mount on a `<textarea id="editor" name="article"></textarea>` inside a form. Visual Weaver keeps the original field in sync so a regular form submission includes the HTML.

**Using React, Vue, or another framework?** Create the editor after the component mounts in the browser and call `editor.destroy()` on unmount. Don’t construct it during server rendering. TypeScript declarations are included.

## Full or Lite?

| Build | Choose it when you need… | Imports |
| --- | --- | --- |
| **Full** | Rich formatting, resizable tables and media, HTML source view, citations, or optional math formulas. | `visual-weaver` and `visual-weaver/style.css` |
| **Lite** | A smaller editor for everyday formatting, lists, links, subscript, superscript, and citations. | `visual-weaver/lite` and `visual-weaver/lite.css` |

To switch to the standalone Lite build, replace both imports and use its constructor:

```ts
import VisualWeaverLite from 'visual-weaver/lite'
import 'visual-weaver/lite.css'

const editor = new VisualWeaverLite('#editor', { mode: 'both' })
```

## Choose which tools to show

Use `disabledTools` to remove tools and their editor shortcuts while keeping the rest of the default toolbar:

```ts
new VisualWeaver('#editor', {
  mode: 'both', // 'top', 'floating', or 'both'
  theme: 'auto', // 'light', 'dark', or 'auto'
  height: 320,
  disabledTools: ['video', 'table', 'fullscreen']
})
```

To define the exact layout instead, pass `toolbar` as groups (for example, `[['undo', 'redo'], ['bold', 'italic'], ['link']]`) and `floatingToolbar` as a flat list (for example, `['bold', 'link']`). Use `[]` to hide either toolbar. Toolbar layout alone doesn’t disable a command. See [Editor settings](https://kehem-it.github.io/Visual-Weaver/docs/settings/#editor-tools) for the tool IDs.

## Optional: math formulas and image uploads

**Math formulas** are off by default. In the Full editor, install KaTeX alongside Visual Weaver and pass its renderer:

```bash
npm install katex
```

```ts
import katex from 'katex'
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

new VisualWeaver('#editor', {
  math: true,
  mathRenderer: katex.renderToString
})
```

Use the **Σ** row to insert or edit formula templates, or open the LaTeX dialog for custom equations. Valid LaTeX changes appear in the document as you type. Saved formulas are MathML, so modern browsers can display them without loading KaTeX. See the [math guide](https://kehem-it.github.io/Visual-Weaver/docs/math/).

**Image uploads:** Set `imageUploadUrl: '/api/images'` to POST a multipart file to your backend. The default field name is `file`; set `imageUploadField` if yours differs. Return `{ "url": "https://example.com/image.png" }`, or supply `onImageUpload(file)` to handle the request yourself. Keep provider keys on the server. See the [upload and ImgBB guide](https://kehem-it.github.io/Visual-Weaver/docs/forms-media/#imgbb).

## Use without a bundler (CDN Link)

Load matching CSS and JavaScript from the same release. The browser script exposes `VisualWeaver` globally:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver.css">
<textarea id="editor" name="article"></textarea>
<script src="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver.umd.js"></script>
<script>
  new VisualWeaver('#editor', { mode: 'both' })
</script>
```

See the [HTML/CDN guide](https://kehem-it.github.io/Visual-Weaver/docs/html-cdn/) for self-hosting and the [Lite guide](https://kehem-it.github.io/Visual-Weaver/docs/lite/) for Lite CDN assets.

## API essentials

| Method | Use it to… |
| --- | --- |
| `editor.getValue()` | Read the current HTML. |
| `editor.getText()` | Read plain text. |
| `editor.setValue(html)` | Replace the content, such as when loading a saved draft. |
| `editor.focus()` | Move focus to the editor. |
| `editor.destroy()` | Clean up before removing or remounting the editor. |

See the [API reference](https://kehem-it.github.io/Visual-Weaver/docs/api/) for events and insertion methods. **Before rendering user-submitted HTML, sanitize it on the server.** The editor’s filtering is not a security boundary. Editing behavior can also vary by browser because Visual Weaver uses native browser editing APIs.

## Integration guides

- **Frontend:** [React](https://kehem-it.github.io/Visual-Weaver/docs/react/) · [Next.js](https://kehem-it.github.io/Visual-Weaver/docs/next/) · [Vue](https://kehem-it.github.io/Visual-Weaver/docs/vue/) · [Nuxt](https://kehem-it.github.io/Visual-Weaver/docs/nuxt/) · [Svelte](https://kehem-it.github.io/Visual-Weaver/docs/svelte/) · [Angular](https://kehem-it.github.io/Visual-Weaver/docs/angular/)
- **Server-rendered pages:** [Node.js](https://kehem-it.github.io/Visual-Weaver/docs/node/) · [Python](https://kehem-it.github.io/Visual-Weaver/docs/python/) · [Flask](https://kehem-it.github.io/Visual-Weaver/docs/flask/) · [Django](https://kehem-it.github.io/Visual-Weaver/docs/django/) · [WordPress](https://kehem-it.github.io/Visual-Weaver/docs/wordpress/)
- **Contributing or building from source:** [Development and deployment](https://kehem-it.github.io/Visual-Weaver/docs/development/)

![Visual Weaver technology showcase](https://kehem-it.github.io/Visual-Weaver/Visual-Weaver-Technology-Showcase.png)
