import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('cdn', { recursive:true })
for (const name of ['visual-weaver', 'visual-weaver-lite']) {
  for (const extension of ['css', 'umd.js']) {
    const file = `${name}.${extension}`
    await copyFile(`dist/${file}`, `cdn/${file}`)
  }
}
