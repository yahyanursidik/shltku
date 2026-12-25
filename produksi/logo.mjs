// Derive every size from the supplied paths so that the letters, mark
// and star need no fonts, tracings or screenshots.
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const svg = await readFile('public/logo-terang.svg', 'utf8')
const groups = Array.from(svg.matchAll(/<g transform="[^"]+">([\s\S]*?)<\/g>/g), (m) => m[1])
if (groups.length !== 2) throw new Error('Periksa grup simbol dan tulisan di logo-terang.svg')
const [mark, word] = groups
const frame = (view, width, height, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${width}" height="${height}" role="img" aria-label="Langkah Ibadahku">${body}</svg>`
const icon = frame('-3 -52 464 464', 512, 512, mark)
await writeFile('public/ikon.svg', icon)
const dark = svg.replaceAll('stroke="#00535A"', 'stroke="#FFFFFF"')
await writeFile('public/logo-gelap.svg', dark)
const stacked = frame(
  '0 0 644 482',
  644,
  482,
  `<g transform="translate(93 8)">${mark}</g><g transform="translate(29 403) scale(.94)">${word}</g>`,
)
await writeFile('public/logo-tegak.svg', stacked)
for (const n of [192, 512]) {
  await sharp(Buffer.from(icon))
    .resize(n, n)
    .png()
    .toFile('public/ikon-' + n + '.png')
}
const tile = frame(
  '0 0 574 574',
  512,
  512,
  `<rect width="574" height="574" fill="#FFF9EF"/><g transform="translate(58 107)">${mark}</g>`,
)
for (const [file, n] of [
  ['ikon-maskable', 512],
  ['apple-touch-icon', 180],
]) {
  await sharp(Buffer.from(tile))
    .resize(n, n)
    .png()
    .toFile('public/' + file + '.png')
}
