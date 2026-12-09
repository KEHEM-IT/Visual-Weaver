import { build } from 'esbuild';
import { guides, docsNav, docsCards, docsTopbar, highlightAssets, guidePage } from '../docs/guides.mjs';
import { mkdir, cp, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
await rm('_site', { recursive:true, force:true });
await mkdir('_site/docs', { recursive:true });
await mkdir('_site/demo', { recursive:true });
await cp('dist', '_site/dist', { recursive:true });
await cp('examples', '_site/examples', { recursive:true });
await copyFile('site.css', '_site/site.css');
await copyFile('src/visual-weaver-logo.png', '_site/visual-weaver-logo.png');
const overview = await readFile('docs/index.html', 'utf8');
await writeFile('_site/docs/index.html', overview.replace('<!-- DOC_NAV -->', docsNav()).replace('<!-- DOC_CARDS -->', docsCards()).replace('<!-- DOC_TOPBAR -->', docsTopbar('./', '../')));
await build({ entryPoints: ['docs/site.ts'], outfile: '_site/docs/site.js', bundle: true, minify: true, format: 'iife', target: 'es2020' });
for (const slug of Object.keys(guides)) {
  await mkdir(`_site/docs/${slug}`, { recursive: true });
  await writeFile(`_site/docs/${slug}/index.html`, guidePage(slug));
}
const playground = await readFile('demo/index.html', 'utf8');
const hero = await readFile('demo/hero.html', 'utf8');
function renderPlayground(isRoot) {
  const home = isRoot ? './' : '../';
  const docs = `${home}docs/`;
  const template = isRoot ? playground.replaceAll('../', './') : playground;
  return template.replace('<!-- SITE_TOPBAR -->', docsTopbar(docs, home, 'home'))
    .replace('<!-- HOME_HERO -->', hero.replaceAll('{{docs}}', docs))
    .replace('<!-- HIGHLIGHT_ASSETS -->', highlightAssets);
}
await writeFile('_site/index.html', renderPlayground(true));
await writeFile('_site/demo/index.html', renderPlayground(false));
await writeFile('_site/.nojekyll', '');
