import { build, transform } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const sharedStyles = await Promise.all(['src/fonts.css', 'src/media.css'].map(file => readFile(file, 'utf8')))

for (const [name, script, style] of [
  ['visual-weaver', 'src/index.ts', 'src/styles.css'],
  ['visual-weaver-lite', 'src/lite-browser.ts', 'src/lite.css']
]) {
  const base = `dist/${name}`
  await build({ entryPoints:[script], outfile:`${base}.umd.js`, bundle:true, minify:true, format:'iife', target:'es2020' })
  const css = await transform([...sharedStyles, await readFile(style, 'utf8')].join('\n'), { loader:'css', minify:true })
  await writeFile(`${base}.css`, css.code)
}
