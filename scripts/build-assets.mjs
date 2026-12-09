import { build, transform } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const fonts = await readFile('src/fonts.css', 'utf8')

for (const [name, script, style] of [
  ['visual-weaver', 'src/index.ts', 'src/styles.css'],
  ['visual-weaver-lite', 'src/lite-browser.ts', 'src/lite.css']
]) {
  const base = `dist/${name}`
  await build({ entryPoints:[script], outfile:`${base}.umd.js`, bundle:true, minify:true, format:'iife', target:'es2020' })
  const css = await transform(fonts + '\n' + await readFile(style, 'utf8'), { loader:'css', minify:true })
  await writeFile(`${base}.css`, css.code)
}
