import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { guides, docsNav, docsCards, docsTopbar, guidePage, socialMetadata, socialCover } from '../docs/guides.mjs';
import { mkdir, cp, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
await rm('_site', { recursive:true, force:true });
await mkdir('_site/docs', { recursive:true });
await mkdir('_site/demo', { recursive:true });
await cp('dist', '_site/dist', { recursive:true });
await cp('examples', '_site/examples', { recursive:true });
await copyFile('site.css', '_site/site.css');
await copyFile('src/visual-weaver-logo.png', '_site/visual-weaver-logo.png');
await copyFile(`src/${socialCover}`, `_site/${socialCover}`);
await build({ entryPoints: ['docs/site.ts'], outfile: '_site/docs/site.js', bundle: true, minify: true, format: 'iife', target: 'es2020' });
// Pages can cache site assets independently. Change their URL when the bytes change.
const assetVersions = new Map();
for (const asset of ['site.css', 'docs/site.js', 'dist/visual-weaver.css', 'dist/visual-weaver.umd.js', 'dist/visual-weaver-lite.css', 'dist/visual-weaver-lite.umd.js']) {
  const bytes = await readFile(`_site/${asset}`);
  assetVersions.set(asset.split('/').at(-1), createHash('sha256').update(bytes).digest('hex').slice(0, 12));
}
const iconSprite = await readFile('docs/site-icons.svg', 'utf8');
const icons = new Map(Array.from(iconSprite.matchAll(/<symbol id="fa-([\w-]+)" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/g),
  ([, name, viewBox, paths]) => [name, { viewBox, paths }]));
await copyFile('docs/FONTAWESOME-LICENSE.txt', '_site/FONTAWESOME-LICENSE.txt');
function versionAssets(html) {
  if (html.includes('<!-- ICON:')) {
    html = html.replace('</head>', '<!-- Icons: Font Awesome Free 6.7.2 by Fonticons, Inc. (CC BY 4.0) --></head>');
    html = html.replace(/<!-- ICON:([\w-]+) -->/g, (_, name) => {
      const icon = icons.get(name);
      if (!icon) throw new Error(`Unknown site icon: ${name}`);
      return `<svg class="site-icon" viewBox="${icon.viewBox}" fill="currentColor" aria-hidden="true" focusable="false">${icon.paths}</svg>`;
    });
  }
  return html.replace(/\b(href|src)="(\.[^"<>]+)"/g, (match, attr, url) => {
    const version = assetVersions.get(url.split('/').at(-1));
    return version ? `${attr}="${url}?v=${version}"` : match;
  });
}
const overview = await readFile('docs/index.html', 'utf8');
await writeFile('_site/docs/index.html', versionAssets(overview.replace('<!-- SOCIAL_METADATA -->', () => socialMetadata('docs/', 'Visual Weaver Documentation', 'Learn how to install, configure, and integrate the Visual Weaver rich text editor.')).replace('<!-- DOC_NAV -->', docsNav()).replace('<!-- DOC_CARDS -->', docsCards()).replace('<!-- DOC_TOPBAR -->', docsTopbar('./', '../'))));
for (const slug of Object.keys(guides)) {
  await mkdir(`_site/docs/${slug}`, { recursive: true });
  await writeFile(`_site/docs/${slug}/index.html`, versionAssets(guidePage(slug)));
}
const playground = await readFile('demo/index.html', 'utf8');
const hero = await readFile('demo/hero.html', 'utf8');
function renderPlayground(isRoot) {
  const home = isRoot ? './' : '../';
  const docs = `${home}docs/`;
  return playground.replace('<!-- SOCIAL_METADATA -->', () => socialMetadata('', 'Visual Weaver — Open-source rich text editor', 'Try Visual Weaver, a lightweight rich text editor with Full and Lite versions and zero runtime dependencies.')).replace('<!-- SITE_TOPBAR -->', () => docsTopbar(docs, home, 'home'))
    .replace('<!-- HOME_HERO -->', () => hero)
    .replaceAll('{{home}}', home).replaceAll('{{docs}}', docs);
}
await writeFile('_site/index.html', versionAssets(renderPlayground(true)));
await writeFile('_site/demo/index.html', versionAssets(renderPlayground(false)));
await writeFile('_site/.nojekyll', '');
