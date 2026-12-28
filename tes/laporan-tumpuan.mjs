// Make a self-contained review sheet using the same images as the offline player.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { prayerFrames, nearestFrame } from '../src/isyarat.ts'
import { pose } from '../src/gerak.ts'
import { steps } from '../src/materi.ts'
import { massCenter, toeEdge } from './keseimbangan.mjs'
import { caption } from './petunjuk.mjs'

const regular = steps('Isya')
const alternate = steps('Isya', undefined, undefined, { kneesFirst: true, skipRest: true })
const map = JSON.parse(await readFile('src/poseAkhwat.json', 'utf8'))
const embed = async (file, type = 'image/webp') =>
  'data:' + type + ';base64,' + (await readFile(file)).toString('base64')

// Pick the paired side views, keeping the exact sample times even for the
// non-uniform intervals around contact. Both models share this skeleton.
async function movement(list, i, title, focus, note) {
  const { motion, seconds, variant } = list[i]
  const prev = list[i - 1].motion
  const { key, views, times } = prayerFrames(motion, prev, variant)
  const view = views.findIndex((f) => f.angle && !f.close && !f.feet && !f.gaze)
  if (view < 0) throw new Error(key)
  const frames = []
  for (const [index, time] of times.entries()) {
    const id = view * times.length + index
    const boy = await embed('public/pose/' + key + '-' + id + '.webp')
    const girl = await embed('public/akhwat/' + map[key][id] + '.webp')
    frames.push({ time, boy, girl, cue: caption(motion, prev, time, variant, false) })
  }
  const n = Math.round(seconds * 120)
  const z = []
  const hip = []
  const bands = [[], [], []]
  for (let j = 0; j <= n; j++) {
    const b = pose(motion, j / n, prev, 1.5, variant)
    z.push(Math.round(massCenter(b).z * 1000) / 1000)
    hip.push(Math.round(b.hip.y * 10000) / 10000)
    const contact = [
      b.leg.every((l) => Math.abs(l.pitch) <= 0.055),
      b.leg.every((l) => l.knee.y <= 0.166),
      b.arm.every((a) => a.wrist.y <= 0.084),
    ]
    for (const [k, active] of contact.entries()) {
      if (active !== (bands[k].length % 2 === 1)) bands[k].push(j / n)
    }
  }
  for (const band of bands) if (band.length % 2) band.push(1)
  return { title, seconds, note, z, hip, bands, frames, start: nearestFrame(times, focus) }
}

const routes = [
  [
    regular,
    3,
    'Rukuk',
    0.91,
    'Panggul bergerak ke belakang saat badan membungkuk. Kedua telapak kaki tetap menapak.',
  ],
  [regular, 4, 'I’tidal', 0.245, 'Panggul kembali ke depan saat punggung tegak. Amati kedua tumit.'],
  [
    regular,
    5,
    'Sujud • tangan dahulu',
    0.579,
    'Telapak tangan mencapai sajadah lebih dahulu. Siku menekuk saat lutut turun.',
  ],
  [
    alternate,
    5,
    'Sujud • lutut dahulu',
    0.544,
    'Kedua lutut menumpu sebelum telapak tangan menyentuh sajadah.',
  ],
  [
    regular,
    6,
    'Duduk di antara dua sujud',
    0.375,
    'Badan bergeser ke belakang sebelum telapak terangkat. Kaki kiri terlipat sebelum panggul turun.',
  ],
  [
    regular,
    7,
    'Sujud kedua',
    0.518,
    'Kedua lutut tetap di sajadah saat badan condong ke depan dan tangan kembali menumpu.',
  ],
  [
    regular,
    8,
    'Bangkit • duduk istirahat',
    0.608,
    'Setelah duduk sejenak, kedua tangan membantu mengangkat tubuh. Tumit kemudian turun.',
  ],
  [
    alternate,
    8,
    'Bangkit langsung',
    0.415,
    'Kedua tangan terangkat saat lutut masih menumpu. Amati kapan tumit kembali menapak.',
  ],
  [regular, 15, 'Tasyahud awal', 0.38, 'Kaki kiri terlipat lebih dahulu, lalu panggul turun perlahan.'],
  [
    regular,
    16,
    'Bangkit ke rakaat ketiga',
    0.385,
    'Panggul terangkat dan kaki kiri kembali menumpu pada ujung jari sebelum lutut terangkat.',
  ],
  [
    regular,
    30,
    'Tasyahud akhir',
    0.38,
    'Pada contoh tawaruk, kaki kiri bergeser ke kanan dan panggul turun ke sisi kiri.',
  ],
]
const data = []
for (const args of routes) data.push(await movement(...args))
const fonts = 'node_modules/@fontsource-variable/'
const html = (await readFile('tes/tumpuan.html', 'utf8'))
  .replace('LOGO_SRC', await embed('public/logo-terang.svg', 'image/svg+xml'))
  .replace(
    'BALOO_SRC',
    await embed(fonts + 'baloo-2/files/baloo-2-latin-wght-normal.woff2', 'font/woff2'),
  )
  .replace(
    'NUNITO_SRC',
    await embed(fonts + 'nunito-sans/files/nunito-sans-latin-wght-normal.woff2', 'font/woff2'),
  )
  .replace('AUDIT_DATA', () => JSON.stringify({ data, toeEdge }))
await mkdir('tes/hasil', { recursive: true })
await writeFile('tes/hasil/Keseimbangan-Shalat.html', html)
console.log(data.length, 'gerakan,', data.flatMap((d) => d.frames).length, 'pasang gambar')
