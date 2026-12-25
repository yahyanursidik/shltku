import { readdir, stat, writeFile, copyFile } from 'node:fs/promises'
import { repeatedPoses } from './gambar.mjs'
await copyFile('LISENSI.txt', 'dist/LISENSI.txt')
const files = (await readdir('dist', { recursive: true })).filter(
  (f) => !['sw.js', 'paket.json'].includes(f),
)
const paths = []
const aliases = await repeatedPoses('dist')
let bytes = 0
for (const file of files) {
  if (aliases['/' + file]) continue
  const info = await stat('dist/' + file)
  if (info.isFile()) {
    paths.push('/' + file)
    bytes += info.size
  }
}
const version = 'langkah-luring-' + Date.now()
paths.push('/paket.json')
await writeFile('dist/paket.json', JSON.stringify({ version, bytes, paths }))
await writeFile(
  'dist/sw.js',
  `
const version='${version}'
const aliases=${JSON.stringify(aliases)}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const list=await (await fetch('/paket.json',{cache:'reload'})).json()
  if(list.version!==version)throw Error('Paket berubah')
  const cache=await caches.open(version)
  try{
    for(let i=0;i<list.paths.length;i+=100)
      await cache.addAll(list.paths.slice(i,i+100).map(url=>new Request(url,{cache:'reload'})))
  }
  catch(err){await caches.delete(version);throw err}
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('langkah-luring-')&&k!==version)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const req=e.request
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return
  e.respondWith((async()=>{
    const cache=await caches.open(version)
    const path=aliases[new URL(req.url).pathname] || req
    const file=await cache.match(req.mode==='navigate'?'/index.html':path,{ignoreSearch:true,ignoreVary:true})
    if(!file)return fetch(req)
    const range=req.headers.get('range')?.match(/^bytes=(\\d+)-(\\d*)$/)
    if(!range)return file
    const data=await file.arrayBuffer(),s=Number(range[1]),end=range[2]?Math.min(+range[2]+1,data.byteLength):data.byteLength
    return new Response(data.slice(s,end),{status:206,headers:{'Content-Type':file.headers.get('Content-Type'),'Content-Range':'bytes '+s+'-'+(end-1)+'/'+data.byteLength,'Content-Length':end-s}})
  })())
})
`,
)
console.log('Paket luring', paths.length, 'berkas', bytes, 'byte')
