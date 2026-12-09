import { guides, docsNav, docsCards, themeSelect, guidePage } from '../docs/guides.mjs';
import { mkdir, cp, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
await rm('_site', { recursive:true, force:true });
await mkdir('_site/docs', { recursive:true });
await mkdir('_site/demo', { recursive:true });
await copyFile('demo/index.html', '_site/demo/index.html');
await cp('dist', '_site/dist', { recursive:true });
await cp('examples', '_site/examples', { recursive:true });
await copyFile('site.css', '_site/site.css');
const overview = await readFile('docs/index.html', 'utf8');
await writeFile('_site/docs/index.html', overview.replace('<!-- DOC_NAV -->', docsNav()).replace('<!-- DOC_CARDS -->', docsCards()).replace('<!-- DOC_THEME -->', themeSelect));
await copyFile('docs/theme.js', '_site/docs/theme.js');
for (const slug of Object.keys(guides)) {
  await mkdir(`_site/docs/${slug}`, { recursive: true });
  await writeFile(`_site/docs/${slug}/index.html`, guidePage(slug));
}
await writeFile('_site/index.html', (await readFile('demo/index.html','utf8')).replaceAll('../site.css', './site.css').replaceAll('../dist/', './dist/').replaceAll('../docs/', './docs/'));
await writeFile('_site/.nojekyll', '');
