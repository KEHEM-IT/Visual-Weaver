import { readFileSync } from 'node:fs'

const CDN = 'https://cdn.jsdelivr.net/gh/KEHEM-IT/Visual-Weaver@v1.3.2/cdn'
const repo = 'https://github.com/KEHEM-IT/Visual-Weaver/tree/main/frameworks'
const esc = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const siteUrl = 'https://kehem-it.github.io/Visual-Weaver/'
export const socialCover = 'Visual-Weaver-Technology-Showcase.png'

export function socialMetadata(path, title, description) {
  const url = new URL(path, siteUrl).href
  const image = new URL(socialCover, siteUrl).href
  const alt = 'Visual Weaver technology showcase'
  const meta = (attribute, values) => Object.entries(values).map(([key, value]) =>
    `<meta ${attribute}="${key}" content="${esc(value).replaceAll('"', '&quot;')}">`).join('\n')
  return `
<link rel="canonical" href="${url}">
${meta('name', { description, 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': alt })}
${meta('property', { 'og:type': 'website', 'og:site_name': 'Visual Weaver', 'og:title': title, 'og:description': description, 'og:url': url, 'og:image': image, 'og:image:type': 'image/png', 'og:image:width': '1670', 'og:image:height': '941', 'og:image:alt': alt })}
`
}

const language = text => {
  if (/^<|<(?:template>|script setup>)/.test(text)) return 'xml'
  if (/^(?:npm |cd |python -m |git |node )/.test(text)) return 'bash'
  if (/^(?:from (?:flask|django)|def )/.test(text)) return 'python'
  if (/^\.[\w-]+(?:\[|\s*\{)/.test(text)) return 'css'
  if (/^(?:\[visual_weaver|wp-content\/)/.test(text)) return 'plaintext'
  return /(?:^| \b)(?:interface|implements|type VisualWeaver)|<HTMLDivElement>/.test(text) ? 'typescript' : 'javascript'
}
const block = (source, syntax) => {
  const text = source.trim()
  return `<pre><code class="language-${syntax ?? language(text)}">${esc(text)}</code></pre>`
}
const reference = slug => readFileSync(new URL(`./reference/${slug}.html`, import.meta.url), 'utf8')
const step = (title, html, id) => `<section${id ? ` id="${id}"` : ''}><h2>${title}</h2>${html}</section>`
const tip = text => `<p class="doc-note">${text}</p>`
const install = block('npm install visual-weaver')

export const guides = {
  'html-cdn': ['HTML & CDN', 'Paste two jsDelivr links into any HTML page. No npm or build step.',
    step('1. Create index.html', block(`<!doctype html>
<html lang="en" class="vw-site-root">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Visual Weaver example</title>
  <link rel="stylesheet" href="${CDN}/visual-weaver.css">
</head>
<body>
  <textarea id="article" name="article"></textarea>
  <script src="${CDN}/visual-weaver.umd.js"></script>
  <script>
    const editor = new VisualWeaver('#article', { mode: 'both' });
    // Call editor.getValue() when you need the HTML.
  </script>
</body>
</html>`)) + step('2. Open the page', '<p>Open <code>index.html</code> in a browser. Select text to try the floating toolbar. For form submission, move the textarea inside a form and keep its <code>name</code>.</p>') + step('3. Use Lite instead', `<p>Use only the Lite stylesheet and script, then initialize <code>VisualWeaverLite</code>:</p>${block(`<link rel="stylesheet" href="${CDN}/visual-weaver-lite.css">
<textarea id="article" name="article"></textarea>
<script src="${CDN}/visual-weaver-lite.umd.js"></script>
<script>new VisualWeaverLite('#article');</script>`)}${tip('Keep the CSS and JavaScript on the same release tag. Self-hosting works too: download the matching files and replace the URLs.')}`, 'lite')],
  vanilla: ['Vanilla JavaScript', 'Use plain browser JavaScript and a bundler such as Vite.',
    step('1. Create a vanilla project', block(`npm create vite@latest my-editor -- --template vanilla
cd my-editor
npm install
npm install visual-weaver`)) + step('2. Add a host and load your module', block(`<div id="article"></div>
<button id="read" type="button">Read HTML</button>
<pre id="output"></pre>
<script type="module" src="/src/main.js"></script>`)) + step('3. Replace src/main.js', block(`import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

const editor = new VisualWeaver('#article', {
  value: '<p>Start writing…</p>',
  mode: 'both'
})

document.querySelector('#read').onclick = () => {
  document.querySelector('#output').textContent = editor.getValue()
}

// Call editor.destroy() before removing its host in a routed app.`) + '<p>Run <code>npm run dev</code>. For an existing project, use the same JavaScript in your browser entry point. For no bundler, follow the <a href="../html-cdn/">HTML &amp; CDN guide</a>.</p>')],
  typescript: ['TypeScript', 'Get typed options and build with your existing frontend tooling.',
    step('1. Install the package', `${install}<p>Declarations are included; no separate <code>@types</code> package is needed. For a new Vite app use <code>npm create vite@latest my-editor -- --template vanilla-ts</code>.</p>`) + step('2. Initialize in src/main.ts', '<p>Add <code>&lt;div id="article"&gt;&lt;/div&gt;</code> to the page that loads this module.</p>' + block(`import VisualWeaver, { type VisualWeaverOptions } from 'visual-weaver'
import 'visual-weaver/style.css'

const host = document.querySelector<HTMLDivElement>('#article')
if (!host) throw new Error('Missing #article')

const options: VisualWeaverOptions = {
  height: 320,
  mode: 'both',
  onChange(html, text) {
    console.log(text.length, html)
  }
}
const editor = new VisualWeaver(host, options)`)) + step('3. Use Lite types', block(`import VisualWeaverLite, { type VisualWeaverLiteOptions } from 'visual-weaver/lite'
import 'visual-weaver/lite.css'

const options: VisualWeaverLiteOptions = { mode: 'both' }
const editor = new VisualWeaverLite('#article', options)`))],
  react: ['React', 'Mount Visual Weaver into a ref and send editor changes to component state.',
    step('1. Install the package', install) + step('2. Create ArticleEditor.jsx', block(`import { useEffect, useRef, useState } from 'react'
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

export default function ArticleEditor() {
  const host = useRef(null)
  const [html, setHtml] = useState('<p>Start writing…</p>')

  useEffect(() => {
    if (!host.current) return
    const editor = new VisualWeaver(host.current, {
      value: '<p>Start writing…</p>',
      onChange: setHtml
    })
    return () => editor.destroy()
  }, [])

  return <><div ref={host} /><pre>{html}</pre></>
}`)) + step('3. Render it', block(`import ArticleEditor from './ArticleEditor'

export default function App() {
  return <ArticleEditor />
}`) + `<p>The host stays empty in React JSX so the editor can manage it. For <code>value</code> and <code>onChange</code> props, see the <a href="${repo}/react">React wrapper</a>.</p>`) ],
  next: ['Next.js', 'Use an App Router client component so editing starts only in the browser.',
    step('1. Install the package and load CSS', `${install}<p>Add <code>import 'visual-weaver/style.css'</code> to your existing <code>app/layout.tsx</code>.</p>`) + step('2. Create app/article/ArticleEditor.tsx', block(`'use client'

import { useEffect, useRef } from 'react'
import VisualWeaver from 'visual-weaver'

export default function ArticleEditor() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!host.current) return
    const editor = new VisualWeaver(host.current, { placeholder: 'Write your article…' })
    return () => editor.destroy()
  }, [])

  return <div ref={host} />
}`)) + step('3. Render it from app/article/page.tsx', block(`import ArticleEditor from './ArticleEditor'

export default function Page() {
  return <ArticleEditor />
}`) + '<p>Visit <code>/article</code>. Keep editor construction in <code>useEffect</code>; the page itself can remain a Server Component.</p>')],
  vue: ['Vue 3', 'Use a Vue component with v-model for HTML.',
    step('1. Install the package', install) + step('2. Create ArticleEditor.vue', block(`<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import VisualWeaver from 'visual-weaver'
import 'visual-weaver/style.css'

const html = defineModel({ type: String, default: '' })
const host = ref(null)
let editor

onMounted(() => {
  editor = new VisualWeaver(host.value, {
    value: html.value,
    onChange: value => { html.value = value }
  })
})
watch(html, value => {
  if (editor && editor.getValue() !== value) editor.setValue(value)
})
onBeforeUnmount(() => editor?.destroy())
</script>

<template><div ref="host" /></template>`)) + step('3. Bind the article HTML', block(`<script setup>
import { ref } from 'vue'
import ArticleEditor from './ArticleEditor.vue'
const draft = ref('<p>Hello from Vue.</p>')
</script>

<template><ArticleEditor v-model="draft" /></template>`) + `<p>This example uses <code>defineModel</code> (Vue 3.4+). For explicit model props and emits, see the <a href="${repo}/vue">Vue wrapper</a>.</p>`) ],
  nuxt: ['Nuxt', 'Register the CSS globally and mount the editor as a client-only component.',
    step('1. Install the package', install) + step('2. Add CSS to nuxt.config.ts', block(`export default defineNuxtConfig({
  css: ['visual-weaver/style.css']
})`)) + step('3. Add a client component', '<p>Create <code>components/ArticleEditor.client.vue</code> in Nuxt 3, or <code>app/components/ArticleEditor.client.vue</code> in Nuxt 4’s default structure:</p>' + block(`<script setup>
import VisualWeaver from 'visual-weaver'

const html = defineModel({ type: String, default: '' })
const host = ref(null)
let editor

onMounted(() => {
  editor = new VisualWeaver(host.value, {
    value: html.value,
    theme: 'auto',
    onChange: value => { html.value = value }
  })
})
watch(html, value => {
  if (editor && editor.getValue() !== value) editor.setValue(value)
})
onBeforeUnmount(() => editor?.destroy())
</script>

<template><div ref="host" /></template>`)) + step('4. Add the editor to a page', block(`<script setup>
const draft = ref('<p>Hello from Nuxt.</p>')
</script>

<template><ArticleEditor v-model="draft" /></template>`) + `<p>Place the page under <code>pages/</code> (Nuxt 3) or <code>app/pages/</code> (Nuxt 4). See the <a href="${repo}/nuxt">Nuxt wrapper and client plugin</a> for more options.</p>`) ],
  python: ['Python', 'Use Visual Weaver in the browser and receive its HTML in a Python view.',
    step('Pick a framework', '<div class="doc-cards"><a class="doc-card" href="../flask/"><strong>Flask</strong><p>A single form route and a Jinja template.</p></a><a class="doc-card" href="../django/"><strong>Django</strong><p>A URL, view, template and CSRF-protected form.</p></a></div>') + step('How it works', '<ol><li>Serve the browser assets from jsDelivr or your own static directory.</li><li>Mount on a named textarea inside a form.</li><li>Read the submitted field on the server. Keep autoescaping enabled for source previews and sanitize HTML server-side before rendering it as rich content.</li></ol><p>No Python package for the editor is required.</p>')],
  flask: ['Flask', 'Use a named textarea in a Jinja template and read it from request.form.',
    step('1. Install Flask', block('python -m pip install flask')) + step('2. Create app.py', block(`from flask import Flask, render_template, request

app = Flask(__name__)

@app.route('/', methods=['GET', 'POST'])
def article():
    html = request.form.get('article', '') if request.method == 'POST' else ''
    return render_template('article.html', html=html)`)) + step('3. Create templates/article.html', block(`<link rel="stylesheet" href="${CDN}/visual-weaver.css">
<form method="post">
  <textarea id="article" name="article">{{ html }}</textarea>
  <button>Preview submitted HTML</button>
</form>
<pre>{{ html }}</pre>
<script src="${CDN}/visual-weaver.umd.js"></script>
<script>new VisualWeaver('#article', { codeView: false });</script>`) + '<p>Run <code>python -m flask --app app run</code> and open the URL Flask prints. This example displays submitted HTML as text; it does not save or render it. Add CSRF protection and authorization before storing user submissions.</p>')],
  django: ['Django', 'Use a CSRF-protected template form and process the HTML in a Django view.',
    step('1. Add a view and route', '<p>In an existing project, register the following in your project’s <code>urls.py</code> alongside any existing routes:</p>' + block(`from django.shortcuts import render
from django.urls import path

def article(request):
    html = request.POST.get('article', '') if request.method == 'POST' else ''
    return render(request, 'article.html', {'html': html})

urlpatterns = [path('article/', article, name='article')]`)) + step('2. Add article.html', '<p>Put it in a template directory already configured for Django.</p>' + block(`<link rel="stylesheet" href="${CDN}/visual-weaver.css">
<form method="post">
  {% csrf_token %}
  <textarea id="article" name="article">{{ html }}</textarea>
  <button>Preview submitted HTML</button>
</form>
<pre>{{ html }}</pre>
<script src="${CDN}/visual-weaver.umd.js"></script>
<script>new VisualWeaver('#article', { codeView: false });</script>`) + '<p>Run <code>python manage.py runserver</code> and open <code>/article/</code>. Leave template autoescaping enabled. For deployment, use an allowlist sanitizer before rendering rich user HTML.</p>')],
  wordpress: ['WordPress', 'Install the shortcode plugin and embed an editor on a page.',
    step('1. Prepare the plugin folder', `<p>Download <a href="${repo}/wordpress">visual-weaver.php</a> from the repository. Save the <a href="${CDN}/visual-weaver.css">stylesheet</a> and <a href="${CDN}/visual-weaver.umd.js">browser script</a> under <code>assets/</code>:</p>${block(`wp-content/plugins/visual-weaver/
├── visual-weaver.php
└── assets/
    ├── visual-weaver.css
    └── visual-weaver.umd.js`)}`) + step('2. Activate and add a shortcode', '<p>In WordPress admin, open <strong>Plugins</strong> and activate <strong>Visual Weaver</strong>. Add a Shortcode block with:</p>' + block('[visual_weaver name="article" height="320" mode="both" placeholder="Write your article…"]')) + step('3. Handle submissions if needed', '<p>The shortcode renders an editor, not a form handler or Gutenberg replacement. To save edits, render it inside a form from your own plugin or theme template, then validate the nonce and permissions and use an appropriate allowlist such as <code>wp_kses_post()</code> before displaying submitted content. Review allowed tags for embeds and other rich features.</p>')],
  node: ['Node.js', 'Serve the editor to a browser from a Node.js backend.',
    step('1. Install Express and Visual Weaver', block('npm install express visual-weaver')) + step('2. Create server.cjs', block(`const express = require('express')
const path = require('node:path')
const app = express()

app.get('/editor.css', (_, res) => {
  res.sendFile(require.resolve('visual-weaver/style.css'))
})
app.get('/editor.js', (_, res) => {
  res.sendFile(require.resolve('visual-weaver/dist/visual-weaver.umd.js'))
})
app.use(express.static(path.join(__dirname, 'public')))
app.listen(3000, () => console.log('http://localhost:3000'))`)) + step('3. Create public/index.html', block(`<link rel="stylesheet" href="/editor.css">
<textarea id="article"></textarea>
<script src="/editor.js"></script>
<script>new VisualWeaver('#article');</script>`) + '<p>Run <code>node server.cjs</code>. The browser constructs the editor; do not call its constructor in server-side Node.js.</p>')],
  svelte: ['Svelte', 'Mount inside onMount so the editor works with SvelteKit SSR too.',
    step('1. Install the package', install) + step('2. Create ArticleEditor.svelte', block(`<script>
  import { onMount } from 'svelte'
  import VisualWeaver from 'visual-weaver'
  import 'visual-weaver/style.css'

  let host
  onMount(() => {
    const editor = new VisualWeaver(host, { theme: 'auto' })
    return () => editor.destroy()
  })
</script>

<div bind:this={host}></div>`) + '<p>Import and render <code>&lt;ArticleEditor /&gt;</code> in a component or route. Pass <code>onChange</code> to the constructor if you need HTML state in your app.</p>')],
  angular: ['Angular', 'Initialize the editor after the view exists and clean it up when leaving.',
    step('1. Install the package', install + '<p>Add <code>node_modules/visual-weaver/dist/visual-weaver.css</code> to your app’s <code>styles</code> array in <code>angular.json</code>. Restart <code>ng serve</code> after changing the configuration.</p>') + step('2. Create a standalone component', block(`import { Component, ElementRef, ViewChild, PLATFORM_ID, inject,
  type AfterViewInit, type OnDestroy } from '@angular/core'
import { isPlatformBrowser } from '@angular/common'
import VisualWeaver from 'visual-weaver'

@Component({
  selector: 'app-article-editor',
  standalone: true,
  template: '<div #host></div>'
})
export class ArticleEditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>
  private platformId = inject(PLATFORM_ID)
  private editor?: VisualWeaver

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.editor = new VisualWeaver(this.host.nativeElement)
    }
  }
  ngOnDestroy() { this.editor?.destroy() }
}`) + '<p>Add the component to your parent component’s <code>imports</code>, then render <code>&lt;app-article-editor /&gt;</code>.</p>')],
  settings: ['Editor settings', 'Set up toolbar location, Full or Lite, height, themes, and content in one place.',
    step('Start with one options object', block(`const editor = new VisualWeaver('#article', {
  mode: 'both',             // 'top', 'floating', or 'both'
  theme: 'auto',            // 'auto', 'light', or 'dark'
  height: 320,              // pixels or a CSS length
  placeholder: 'Write your article…',
  value: '<p>Start writing here.</p>',
  wordCount: true,
  onChange(html) { console.log(html) }
})`)) + step('Pick the tools you want', block(`new VisualWeaver('#article', {
  mode: 'both',
  toolbar: [['undo', 'redo'], ['bold', 'italic', 'underline'], ['link', 'reference']],
  floatingToolbar: ['bold', 'italic', 'link', 'reference'],
  codeView: false,
  fullscreen: false
})`) + '<p>Top toolbar items are grouped; floating items use one flat array. Set <code>variant: \'lite\'</code> for a preset in the full bundle, or load the <a href="../lite/">standalone Lite assets</a> to reduce download size.</p>') + step('Change settings after mounting', block(`editor.setOptions({ theme: 'dark', height: 400 })
editor.setValue('<p>Updated text</p>')
console.log(editor.getValue())`) + '<p><code>setOptions()</code> is part of the Full API. To change the toolbar mode or layout, save the HTML, destroy the instance, and create a new one. See the <a href="../api/">API overview</a> and the <a href="../dark-mode/">dark mode guide</a>.</p>')],
  'dark-mode': ['Dark mode', 'Choose how the editor appears when you embed it in your own site.',
    step('Website appearance', '<p>The Visual Weaver homepage and documentation stay dark. The live playground alone has a Light / Dark switch for comparing the editor themes. This does not change the defaults for editors embedded in your app.</p>') + step('Make the editor follow the system', block(`const editor = new VisualWeaver('#article', { theme: 'auto' })
// Or initialize Lite with its separate stylesheet:
// const editor = new VisualWeaverLite('#article', { theme: 'auto' })`)) + step('Match an app-controlled theme', block(`// Full editor: update without rebuilding the editor.
editor.setOptions({ theme: isDark ? 'dark' : 'light' })`) + '<p>For standalone Lite, pass the theme when you construct it. To change an existing Lite instance, save its HTML and recreate it using the new theme and saved value.</p>') + step('Customize the Full dark palette', block(`.visual-weaver[data-theme="dark"] {
  --visual-weaver-bg: #171b28;
  --visual-weaver-fg: #f2f4fa;
  --visual-weaver-toolbar-bg: #22283a;
  --visual-weaver-primary: #91b5ff;
}`) + '<p>Load overrides after the editor stylesheet. Style published article content separately; the editor theme changes its editing UI, not the HTML saved in your article.</p>')]
}

Object.assign(guides, {
  'quick-start': ['Quick start', 'Install the browser editor with npm or load it directly from jsDelivr.', reference('quick-start')],
  lite: ['Visual Weaver Lite', 'Load only the essentials with the standalone Lite CSS and JavaScript.', reference('lite')],
  api: ['API and events', 'Read and write HTML, run formatting commands, and listen for editor changes.', reference('api')],
  citations: ['Citations and references', 'Add a linked superscript citation and a reference at the end of an article.', reference('citations')],
  math: ['Math formulas', 'Enable LaTeX authoring and insert portable MathML in the Full editor.', reference('math')],
  'forms-media': ['Forms & media', 'Submit HTML, insert and resize media and tables, or connect image uploads.', reference('forms-media')],
  troubleshooting: ['Troubleshooting', 'Solve common setup issues and prepare your integration for production.', reference('troubleshooting')],
  development: ['Development & deployment', 'Build the playground and docs locally or deploy them with GitHub Pages.', reference('development')]
})
const featureOption = "disabledTools: ['undo', 'redo', 'italic', 'table']"
const standardFeatures = `new VisualWeaver('#article', { ${featureOption} })`
const featureExamples = {
  'html-cdn': [`<script>
  ${standardFeatures}
</script>`, 'html'],
  vanilla: [standardFeatures],
  typescript: [`const options: VisualWeaverOptions = { ${featureOption} }
new VisualWeaver('#article', options)`, 'typescript'],
  react: [`// If using the wrapper from the repository:
<VisualWeaver disabledTools={['undo', 'redo', 'italic', 'table']} />`, 'jsx'],
  next: [`// Pass the option to the client-side wrapper:
<VisualWeaver disabledTools={['undo', 'redo', 'italic', 'table']} />`, 'jsx'],
  vue: [`<!-- With the VisualWeaver.vue wrapper from the repository -->
<VisualWeaver :options="{ ${featureOption} }" />`, 'html'],
  nuxt: [`<!-- With the VisualWeaver.vue wrapper, inside ClientOnly -->
<VisualWeaver :options="{ ${featureOption} }" />`, 'html'],
  svelte: [`// Inside onMount:
const editor = new VisualWeaver(host, { ${featureOption} })`],
  angular: [`// Inside ngAfterViewInit, after the browser check:
this.editor = new VisualWeaver(this.host.nativeElement, { ${featureOption} })`, 'typescript'],
  wordpress: ['[visual_weaver name="article" disabled_tools="undo,redo,italic,table"]', 'plaintext'],
  lite: ["new VisualWeaverLite('#article', { disabledTools: ['undo', 'redo', 'italic'] })"],
}
for (const slug of ['quick-start','html-cdn','vanilla','typescript','lite','react','next','vue','nuxt','svelte','angular','node','python','flask','django','wordpress']) {
  const [example, syntax = 'javascript'] = featureExamples[slug] ?? [standardFeatures]
  const note = slug === 'wordpress' ? 'Use the updated plugin and matching Full browser assets.' : ['react','next','vue','nuxt'].includes(slug) ? 'If constructing the editor directly, pass the same <code>disabledTools</code> array in its constructor options.' : ['node','python','flask','django'].includes(slug) ? 'Put this JavaScript in the page or template served to the browser, not in your server handler.' : 'Set this when creating the editor. Tools not listed keep their default settings.'
  guides[slug][2] += step('Choose which features to keep', `<p>${note} See <a href="../settings/#editor-tools">all configurable tools</a>.</p>` + block(example, syntax))
}

guides.settings[2] += reference('settings')
guides['html-cdn'][2] += step('Optional: math formulas', '<p>To enable LaTeX formulas, see the <a href="../math/">Math formulas guide</a> for the CDN setup.</p>')

export const highlightAssets = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.11.1/styles/github-dark.min.css" integrity="sha384-wH75j6z1lH97ZOpMOInqhgKzFkAInZPPSPlZpYKYTOqsaizPvhQZmAtLcPKXpLyH" crossorigin="anonymous"><script id="doc-highlighter" async src="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.11.1/highlight.min.js" integrity="sha384-RH2xi4eIQ/gjtbs9fUXM68sLSi99C7ZWBRX1vDrVv6GQXRibxXLbwO2NGZB74MbU" crossorigin="anonymous"></script>`

export const groups = [
  ['Setup', ['settings','quick-start','html-cdn','vanilla','typescript','lite','dark-mode']],
  ['Frontend frameworks', ['react','next','vue','nuxt','svelte','angular']],
  ['Server & CMS', ['node','python','flask','django','wordpress']],
  ['Reference', ['api','citations','forms-media','math','troubleshooting','development']]
]

const groupIcons = ['gear', 'layer-group', 'server', 'circle-info']
const icon = name => `<!-- ICON:${name} -->`

function guidePager(slug) {
  const order = groups.flatMap(([, routes]) => routes)
  const index = order.indexOf(slug)
  const link = (route, direction, label) => route ? `<a class="docs-pager-${direction}" href="../${route}/" rel="${direction}">${icon(direction === 'prev' ? 'chevron-left' : 'chevron-right')}<span><small>${label}</small><strong>${esc(guides[route][0])}</strong></span></a>` : ''
  return `<nav class="docs-pager" aria-label="Previous and next guides">${link(order[index - 1], 'prev', 'Previous')}${link(order[index + 1], 'next', 'Next')}</nav>`
}

function guideLinks(base, current) {
  return `<a href="${base}"${current ? '' : ' aria-current="page"'}>${icon('house')} Overview</a>${groups.map(([label, routes], i) => `<strong>${icon(groupIcons[i])} ${label}</strong>${routes.map(slug => `<a href="${base}${slug}/"${current === slug ? ' aria-current="page"' : ''}>${esc(guides[slug][0])}</a>`).join('')}`).join('')}`
}

export function docsNav(base = './', current = '') {
  return `<aside class="docs-nav panel" aria-label="Documentation sections">${guideLinks(base, current)}</aside>`
}

export function docsCards() {
  return groups.map(([label, slugs], i) => `<div class="doc-card-group"><h3>${icon(groupIcons[i])} ${esc(label)}</h3><div class="doc-cards">${slugs.map(slug => `<a class="doc-card" href="./${slug}/"><strong>${esc(guides[slug][0])}${icon('arrow-up-right-from-square')}</strong><p>${esc(guides[slug][1])}</p></a>`).join('')}</div></div>`).join('')
}


export function docsTopbar(base, home, current = 'docs', currentGuide = '') {
  const primaryLinks = `<a href="${base}"${current === 'docs' ? ' aria-current="page"' : ''}>${icon('book-open')} Documentation</a><a href="${home}"${current === 'home' ? ' aria-current="page"' : ''}>${icon('play')} Playground</a><a href="https://github.com/KEHEM-IT/Visual-Weaver">${icon('github')} GitHub</a>`
  const getStarted = `<a class="site-nav-cta" href="${base}quick-start/">Get Started ${icon('arrow-up-right-from-square')}</a>`
  const guideMenu = current === 'docs' ? `<nav class="mobile-guide-links" aria-label="Documentation sections"><h3>Documentation guides</h3>${guideLinks(base, currentGuide)}</nav>` : ''
  return `<button type="button" class="docs-skip" hidden>Skip to content</button>
<nav class="docs-topbar" aria-label="Primary"><div class="docs-topbar-inner"><a class="docs-brand" href="${home}"><img src="${home}visual-weaver-logo.png" width="34" height="34" alt=""><span>Visual Weaver</span></a><div class="docs-topbar-links">${primaryLinks}</div>${getStarted}
<button type="button" class="mobile-nav-trigger" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-site-menu">${icon('bars')}</button></div></nav>
<dialog id="mobile-site-menu" class="mobile-nav-drawer" aria-labelledby="mobile-site-menu-title"><div class="mobile-nav-header"><h2 id="mobile-site-menu-title">Menu</h2><button type="button" data-close-site-menu aria-label="Close navigation menu" autofocus>${icon('xmark')}</button></div><div class="mobile-nav-scroll"><nav class="mobile-primary-links" aria-label="Mobile primary">${primaryLinks}${getStarted}</nav>${guideMenu}</div></dialog>`
}

export function guidePage(slug) {
  const [title, intro, body] = guides[slug]
  return `<!doctype html><html lang="en" class="vw-site-root"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Visual Weaver</title>${socialMetadata(`docs/${slug}/`, `${title} · Visual Weaver`, intro)}<link rel="stylesheet" href="../../site.css"><link rel="icon" type="image/png" href="../../visual-weaver-logo.png"><script src="../site.js"></script>${highlightAssets}</head><body class="docs-site">
${docsTopbar('../', '../../', 'docs', slug)}
<main class="docs-layout">${docsNav('../', slug)}<article class="docs-content" id="docs-content" tabindex="-1"><header><p class="eyebrow">VISUAL WEAVER / DOCUMENTATION</p><h1>${esc(title)}</h1><p>${esc(intro)}</p></header>${body}${guidePager(slug)}<footer><a href="../">${icon('book-open')} All guides</a> · <a href="../settings/">${icon('gear')} Editor settings</a> · <a href="../../">${icon('play')} Try the playground</a></footer></article></main></body></html>`
}
