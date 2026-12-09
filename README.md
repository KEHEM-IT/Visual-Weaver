# Visual Weaver

MIT-licensed browser WYSIWYG editor inspired by Summernote, Froala and [the original Visual Weaver Text Editor](https://github.com/surajit-singha-sisir/Visual-Weaver-Text-Editor). Built with HTML, CSS, TypeScript and inline SVG, with zero runtime dependencies.

## Build and try

```sh
npm ci
npm run build
npm run demo
```

Open `http://localhost:3000/demo/`. Select text to test the floating toolbar, or switch to the top toolbar using the playground controls.

## Plain HTML or CDN

Load Visual Weaver from jsDelivr using the version-pinned GitHub build below. No npm install or bundler is required. To self-host, copy the same CSS and JavaScript files from `dist/`.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.1.0/cdn/visual-weaver.css">
<textarea id="article" name="article"></textarea>
<script src="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.1.0/cdn/visual-weaver.umd.js"></script>
<script>
  const editor = new VisualWeaver('#article', {
    mode: 'both', // 'top' or 'floating' to show just one toolbar
    placeholder: 'Write your article…'
  });
</script>
```

A mounted textarea continues to submit under its original `name` when inside a form.

## JavaScript and TypeScript packages

Run `npm pack` after building and install the resulting `.tgz` in your app. Import the class and stylesheet in your browser bundle:

```ts
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/dist/visual-weaver.css'

const editor = new VisualWeaver('#article', { mode: 'floating' })
editor.setValue('<p>Hello, world.</p>')
console.log(editor.getValue())
// Call editor.destroy() when removing its host.
```

CommonJS: `const { VisualWeaver } = require('visual-weaver')`. Node.js can import the package and build or serve it, but constructing the editor requires a browser DOM. For SSR or other frontend frameworks, construct it after client mount and destroy it on unmount.

## Integrations

| Environment | Setup |
| --- | --- |
| Vanilla JS | See [classic script](examples/cdn.html) or [ES modules](examples/vanilla.html). |
| React | Copy [VisualWeaver.tsx](frameworks/react/VisualWeaver.tsx) and import the stylesheet. |
| Next.js | Copy the [client component](frameworks/next/VisualWeaver.tsx); load CSS in your app layout. |
| Vue 3 | Copy the [Vue component](frameworks/vue/VisualWeaver.vue) and use `v-model`. |
| Nuxt | Copy the [component](frameworks/nuxt/VisualWeaver.vue); add `visual-weaver/dist/visual-weaver.css` to `nuxt.config.ts` `css`. A client plugin is optional. |
| WordPress | Put [the PHP plugin](frameworks/wordpress/visual-weaver.php) in `wp-content/plugins/visual-weaver/`, copy both build assets into its `assets/` directory, activate it, and embed `[visual_weaver]`. This is a shortcode, not a Gutenberg block. |
| Python | Serve the two build assets as static files; see the [Flask](frameworks/python/flask_app.py) or [Django](frameworks/python/django_views.py) form example. |

## API at a glance

- `new VisualWeaver(selectorOrElement, options)` — options include `mode`, `height`, `value`, `placeholder`, `theme`, `toolbar`, `floatingToolbar`, `onChange` and `onImageUpload`.
- `getValue()`, `getText()`, `setValue(html)`, `focus()`, `destroy()`.
- `insertLink()`, `insertImage()`, `insertVideo()`, `insertTable()` and `exec()`.
- For image uploads, supply `onImageUpload(file)` returning an image URL, or use `imageUploadUrl` for a multipart endpoint returning `{ "url": "…" }`.

Formatting uses the browser’s native editing engine (`contenteditable` and deprecated `execCommand`), so some behavior varies by browser. The built-in HTML filtering is not a trust boundary: validate permissions and sanitize submitted HTML server-side before storing or rendering it. Treat the integration files as starter examples.

## GitHub Pages

Run `npm run build:site` to stage the playground and full documentation in `_site/`. Preview with `python3 -m http.server 3000 --directory _site`. In GitHub, select **Settings → Pages → Source → GitHub Actions** to deploy from `main`.

### Visual Weaver Lite

Lite includes subscript, superscript, and linked citations alongside basic formatting. The separate minified assets can be loaded without the full editor:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.1.0/cdn/visual-weaver-lite.css">
<textarea id="article" name="article"></textarea>
<script src="https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.1.0/cdn/visual-weaver-lite.umd.js"></script>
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
