# Weave Editor

MIT-licensed browser WYSIWYG editor inspired by Summernote, Froala and [Visual Weaver](https://github.com/surajit-singha-sisir/Visual-Weaver-Text-Editor). Built with HTML, CSS, TypeScript and inline SVG, with zero runtime dependencies.

## Build and try

```sh
npm ci
npm run build
npm run demo
```

Open `http://localhost:3000/demo/`. Select text to test the floating toolbar, or switch to the top toolbar using the playground controls.

## Plain HTML or CDN

Host `dist/weave-editor.css` and `dist/weave-editor.umd.js` on your site or CDN. The latter is a classic browser script; no bundler is required. This project has not been published to npm or a public CDN as part of this delivery.

```html
<link rel="stylesheet" href="/assets/weave-editor.css">
<textarea id="article" name="article"></textarea>
<script src="/assets/weave-editor.umd.js"></script>
<script>
  const editor = new WeaveEditor('#article', {
    mode: 'both', // 'top' or 'floating' to show just one toolbar
    placeholder: 'Write your article…'
  });
</script>
```

A mounted textarea continues to submit under its original `name` when inside a form.

## JavaScript and TypeScript packages

Run `npm pack` after building and install the resulting `.tgz` in your app. Import the class and stylesheet in your browser bundle:

```ts
import WeaveEditor from 'weave-editor'
import 'weave-editor/dist/weave-editor.css'

const editor = new WeaveEditor('#article', { mode: 'floating' })
editor.setValue('<p>Hello, world.</p>')
console.log(editor.getValue())
// Call editor.destroy() when removing its host.
```

CommonJS: `const { WeaveEditor } = require('weave-editor')`. Node.js can import the package and build or serve it, but constructing the editor requires a browser DOM. For SSR or other frontend frameworks, construct it after client mount and destroy it on unmount.

## Integrations

| Environment | Setup |
| --- | --- |
| Vanilla JS | See [classic script](examples/cdn.html) or [ES modules](examples/vanilla.html). |
| React | Copy [WeaveEditor.tsx](frameworks/react/WeaveEditor.tsx) and import the stylesheet. |
| Next.js | Copy the [client component](frameworks/next/WeaveEditor.tsx); load CSS in your app layout. |
| Vue 3 | Copy the [Vue component](frameworks/vue/WeaveEditor.vue) and use `v-model`. |
| Nuxt | Copy the [component](frameworks/nuxt/WeaveEditor.vue); add `weave-editor/dist/weave-editor.css` to `nuxt.config.ts` `css`. A client plugin is optional. |
| WordPress | Put [the PHP plugin](frameworks/wordpress/weave-editor.php) in `wp-content/plugins/weave-editor/`, copy both build assets into its `assets/` directory, activate it, and embed `[weave_editor]`. This is a shortcode, not a Gutenberg block. |
| Python | Serve the two build assets as static files; see the [Flask](frameworks/python/flask_app.py) or [Django](frameworks/python/django_views.py) form example. |

## API at a glance

- `new WeaveEditor(selectorOrElement, options)` — options include `mode`, `height`, `value`, `placeholder`, `theme`, `toolbar`, `floatingToolbar`, `onChange` and `onImageUpload`.
- `getValue()`, `getText()`, `setValue(html)`, `focus()`, `destroy()`.
- `insertLink()`, `insertImage()`, `insertVideo()`, `insertTable()` and `exec()`.
- For image uploads, supply `onImageUpload(file)` returning an image URL, or use `imageUploadUrl` for a multipart endpoint returning `{ "url": "…" }`.

Formatting uses the browser’s native editing engine (`contenteditable` and deprecated `execCommand`), so some behavior varies by browser. The built-in HTML filtering is not a trust boundary: validate permissions and sanitize submitted HTML server-side before storing or rendering it. Treat the integration files as starter examples.

## GitHub Pages

Run `npm run build:site` to stage the playground and full documentation in `_site/`. Preview with `python3 -m http.server 3000 --directory _site`. In GitHub, select **Settings → Pages → Source → GitHub Actions** to deploy from `main`.

### Lite editor

Use `new WeaveEditor('#article', { variant: 'lite' })` for essential formatting only. It defaults to a top toolbar; `mode: 'floating'` or `'both'` also works. Lite is a preset in the same bundle and preserves existing rich HTML.
