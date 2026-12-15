# Visual Weaver

![Visual Weaver technology showcase](src/Visual-Weaver-Technology-Showcase.png)

Visual Weaver is an MIT-licensed rich-text editor for the browser. Built with HTML, CSS, TypeScript and inline SVG, with zero runtime dependencies.

See the [changelog](CHANGELOG.md) for release history.

## Build and try

```sh
npm ci
npm run demo
```

Open `http://localhost:3000/`. The documentation is available at `http://localhost:3000/docs/`. Select text to test the floating toolbar, or switch to the top toolbar using the playground controls.

## Plain HTML or CDN

Load Visual Weaver from jsDelivr using the version-pinned GitHub build below. No npm install or bundler is required. To self-host, copy the same CSS and JavaScript files from `dist/`.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver.css">
<textarea id="article" name="article"></textarea>
<script src="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver.umd.js"></script>
<script>
  const editor = new VisualWeaver('#article', {
    mode: 'both', // 'top' or 'floating' to show just one toolbar
    placeholder: 'Write your article…'
  });
</script>
```

A mounted textarea continues to submit under its original `name` when inside a form.

## JavaScript and TypeScript packages

Run `npm install visual-weaver` in your app. Import the class and stylesheet in your browser bundle:

```ts
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

const editor = new VisualWeaver('#article', { mode: 'floating' })
editor.setValue('<p>Hello, world.</p>')
console.log(editor.getValue())
// Call editor.destroy() when removing its host.
```

CommonJS: `const { VisualWeaver } = require('visual-weaver')`. Node.js can import the package and build or serve it, but constructing the editor requires a browser DOM. For SSR or other frontend frameworks, construct it after client mount and destroy it on unmount.

## Documentation and integrations

The [documentation site](https://kehem-it.github.io/Visual-Weaver/docs/) has separate step-by-step guides for:

- [HTML & CDN](https://kehem-it.github.io/Visual-Weaver/docs/html-cdn/), [Vanilla JavaScript](https://kehem-it.github.io/Visual-Weaver/docs/vanilla/), and [TypeScript](https://kehem-it.github.io/Visual-Weaver/docs/typescript/)
- [React](https://kehem-it.github.io/Visual-Weaver/docs/react/), [Next.js](https://kehem-it.github.io/Visual-Weaver/docs/next/), [Vue](https://kehem-it.github.io/Visual-Weaver/docs/vue/), [Nuxt](https://kehem-it.github.io/Visual-Weaver/docs/nuxt/), [Svelte](https://kehem-it.github.io/Visual-Weaver/docs/svelte/), and [Angular](https://kehem-it.github.io/Visual-Weaver/docs/angular/)
- [Node.js](https://kehem-it.github.io/Visual-Weaver/docs/node/), [Python](https://kehem-it.github.io/Visual-Weaver/docs/python/), [Flask](https://kehem-it.github.io/Visual-Weaver/docs/flask/), [Django](https://kehem-it.github.io/Visual-Weaver/docs/django/), and [WordPress](https://kehem-it.github.io/Visual-Weaver/docs/wordpress/)
- [Editor settings](https://kehem-it.github.io/Visual-Weaver/docs/settings/) and [dark mode](https://kehem-it.github.io/Visual-Weaver/docs/dark-mode/)

## API at a glance

- `new VisualWeaver(selectorOrElement, options)` — options include `mode`, `height`, `value`, `placeholder`, `theme`, `toolbar`, `floatingToolbar`, `onChange` and `onImageUpload`.
- `getValue()`, `getText()`, `setValue(html)`, `focus()`, `destroy()`.
- `insertLink()`, `insertImage()`, `insertVideo()`, `insertTable()` and `exec()`.
- For image uploads, supply `onImageUpload(file)` returning an image URL, or use `imageUploadUrl` for a multipart endpoint returning `{ "url": "…" }` or an ImgBB-style `{ "data": { "url": "…" } }`. Use `imageUploadField` for a custom file field. Keep provider keys in a server-side proxy.

Formatting uses the browser’s native editing engine (`contenteditable` and deprecated `execCommand`), so some behavior varies by browser. The built-in HTML filtering is not a trust boundary: validate permissions and sanitize submitted HTML server-side before storing or rendering it. Treat the integration files as starter examples.

### Math formulas (optional)

The Full editor supports LaTeX formulas with a live preview. Math is **off by default**. Load [KaTeX](https://katex.org/) first (or pass its imported `renderToString` function as `mathRenderer`), then enable it:

```js
new VisualWeaver('#editor', { math: true })
```

Use the **Σ toolbar row** to insert fractions, roots, powers, integrals, and other formula templates directly. Use **Σ Insert math formula** for custom LaTeX or display equations. Select an existing formula to edit its LaTeX, toggle bold, or change its font size. Saved HTML contains MathML that renders in modern browsers without KaTeX. See the [Math formulas guide](https://kehem-it.github.io/Visual-Weaver/docs/math/) for CDN and npm setup.

In **v1.3.3**, select a fraction and choose **Edit values** to change its numerator or denominator without LaTeX. In the LaTeX dialog, valid changes appear in the document automatically. Try both in the [Live Playground](https://kehem-it.github.io/Visual-Weaver/).

### Choose your editor tools

Use `disabledTools` to remove individual tools and their editor shortcuts, or use `toolbar` and `floatingToolbar` to show just the buttons you want. These options work in both Full and Lite.

```js
new VisualWeaver('#editor', {
  disabledTools: ['undo', 'redo', 'italic', 'table'],
  toolbar: [['bold', 'underline'], ['link']],
  floatingToolbar: ['bold', 'link']
})
```

See [Editor settings](https://kehem-it.github.io/Visual-Weaver/docs/settings/#editor-tools) for tool IDs and framework-specific guides.

## GitHub Pages

Run `npm run build:site` to stage the playground and full documentation in `_site/`. Preview with `python3 -m http.server 3000 --directory _site`. In GitHub, select **Settings → Pages → Source → GitHub Actions** to deploy from `main`.

### Visual Weaver Lite

Lite includes subscript, superscript, and linked citations alongside basic formatting. The separate minified assets can be loaded without the full editor:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver-lite.css">
<textarea id="article" name="article"></textarea>
<script src="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.3/cdn/visual-weaver-lite.umd.js"></script>
<script>new VisualWeaverLite('#article')</script>
```

```ts
import VisualWeaverLite from 'visual-weaver/lite'
import 'visual-weaver/lite.css'

const editor = new VisualWeaverLite('#article', { mode: 'both' })
```

The full bundle still accepts `variant: 'lite'` for the compact toolbar without a smaller download.

### Prepare an npm release

`npm pack` runs the build and produces a tarball containing minified Full and Lite JavaScript (ESM, CommonJS and browser scripts), minified CSS, and TypeScript declarations. The stylesheet entry points are `visual-weaver/style.css` and `visual-weaver/lite.css`. Install the tarball in a test project before running `npm publish` with your npm account.

### Updating an existing integration

Use the `visual-weaver` package, `VisualWeaver` constructor, and `visual-weaver.css` / `visual-weaver.umd.js` assets together. Update any editor-specific CSS overrides to the `visual-weaver-` prefix. For WordPress, use `[visual_weaver]`. Use the assets from the same build rather than mixing old and new files. If you migrate saved article markup, update generated editor class names to the new prefix. For references, keep citation IDs and fragment links in sync whenever you rename them.
