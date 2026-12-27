import { build } from 'vite'
import { repeatedPoses } from './gambar.mjs'
import { extname } from 'node:path'
import { readdir, readFile, writeFile } from 'node:fs/promises'
const app = await build({
  logLevel: 'error',
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    minify: 'oxc',
    cssCodeSplit: false,
    lib: { entry: 'src/main.tsx', formats: ['iife'], name: 'LangkahIbadahku' },
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const all = (Array.isArray(app) ? app : [app]).flatMap((out) => out.output)
const js = all.find((s) => s.type === 'chunk').code
const css = all.find((s) => s.fileName.endsWith('.css')).source
if (all.filter((s) => s.type === 'chunk').length !== 1 || !css.includes('data:font/'))
  throw Error('Paket aplikasi belum lengkap.')
const types = {
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
}
const files = {}
const aliases = await repeatedPoses('public')
for (const f of await readdir('public', { recursive: true })) {
  if (aliases['/' + f]) continue
  const type = types[extname(f)]
  if (type && (type !== 'image/png' || f === 'apple-touch-icon.png'))
    files['/' + f] = 'data:' + type + ';base64,' + (await readFile('public/' + f)).toString('base64')
}
const licences = await Promise.all(
  [
    'react',
    'react-dom',
    'three',
    'lucide-react',
    '@fontsource-variable/nunito-sans',
    '@fontsource-variable/baloo-2',
    '@fontsource-variable/noto-naskh-arabic',
  ].map(async (p) => p + '\n' + (await readFile('node_modules/' + p + '/LICENSE', 'utf8'))),
)
const notes = licences.join('\n\n')
await writeFile('LISENSI.txt', notes)
// A single script containing every pose forces the browser to compile
// hundreds of megabytes of image data as JavaScript on first load.
// Read small blocks as data and release each DOM node before the next.
function embedImages(assets) {
  const blocks = []
  let batch = {},
    bytes = 0
  function flush() {
    if (!bytes) return
    const data = JSON.stringify(batch).replaceAll('<', '\\u003c')
    blocks.push(`<script type="application/json">${data}</script>
<script>{
  const block = document.currentScript.previousElementSibling
  Object.assign(globalThis.langkahAssets, JSON.parse(block.textContent))
  block.remove()
  document.currentScript.remove()
}</script>`)
    batch = {}
    bytes = 0
  }
  for (const [name, url] of Object.entries(assets)) {
    if (bytes + url.length > 2 * 1024 * 1024) flush()
    batch[name] = url
    bytes += url.length
  }
  flush()
  return blocks.join('\n')
}
const html = `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#11675d">
<title>Langkah Ibadahku</title>
<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="${files['/favicon.ico']}">
<link rel="apple-touch-icon" sizes="180x180" href="${files['/apple-touch-icon.png']}">
<style>${css}</style>
</head><body style="margin:0"><div id="root"></div>
<script>globalThis.langkahAssets={}</script>
${embedImages(files)}
<script>for(const [copy,original] of Object.entries(${JSON.stringify(aliases)})) langkahAssets[copy]=langkahAssets[original]</script>
<script src="data:text/javascript;charset=utf-8;base64,${Buffer.from(js).toString('base64')}"></script>
<script type="text/plain" id="lisensi">${notes}</script></body></html>`
await writeFile('Langkah Ibadahku.html', html)
console.log('Aplikasi portabel', Buffer.byteLength(html), 'byte')
