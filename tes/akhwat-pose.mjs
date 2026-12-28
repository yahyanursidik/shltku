import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
import { writeFile, mkdir, readFile } from 'node:fs/promises'
import { prayerFrames, leftFrames, rightFrames } from '../src/isyarat.ts'
import { rinseFrames, washBridges } from '../src/sela.ts'
import { steps } from '../src/materi.ts'
import { prayerTransfer, sequences } from '../produksi/urutan.mjs'
import { wipeViews } from '../src/usap.ts'
import { repeatedPoses } from '../produksi/gambar.mjs'
import { pose } from '../src/gerak.ts'
import { trailingPose } from '../src/mukena.ts'
import { seatedLoad } from '../src/kainDuduk.ts'

// The same joint positions can be reached from two directions. Only reuse
// a still if the preceding movement of the cape, sleeves and skirt matches as well.
function clothMotion(m, p, previous, variant) {
  const now = pose(m, p, previous, 1.5, variant)
  const past = trailingPose(now)
  const delta = (a, b) => a.clone().sub(b).toArray()
  return [
    now.bend - past.bend,
    // A held pose can share the same limbs while the hood is still
    // following the turn or the hem is settling behind the ankles.
    seatedLoad(now),
    now.greeting * now.turn,
    past.greeting * past.turn,
    ...delta(now.hip, past.hip),
    ...now.arm.flatMap((a, i) => [
      ...delta(a.elbow, past.arm[i].elbow),
      ...delta(a.wrist, past.arm[i].wrist),
    ]),
    ...now.leg.flatMap((l, i) => delta(l.knee, past.leg[i].knee)),
  ]
    .map((x) => Math.round(x * 1e5))
    .join(',')
}

const preview = process.argv.includes('--lihat')
const seatedOnly = process.argv.includes('--tasyahud')
const washOnly = process.argv.includes('--wudhu')
const riseOnly = process.argv.includes('--bangkit')
const transferOnly = riseOnly || process.argv.includes('--perpindahan-shalat')
const partial = seatedOnly || washOnly || transferOnly
const where = preview ? 'tes/hasil/akhwat-pose' : 'public/akhwat'
await mkdir(where, { recursive: true })
const browser = await openBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 720 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    const { mount } = await import('/src/dunia.ts')
    window.start = async (m, w, h, e) => {
      window.world?.dispose()
      const canvas = document.createElement('canvas')
      document.body.replaceChildren(canvas)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      window.world = await mount(canvas, m, 'Subuh', e)
    }
    window.capture = (f, png) => {
      window.world.render({ time: 1.5, progress: 1, ...f })
      return document.querySelector('canvas').toDataURL(png ? 'image/png' : 'image/webp', 0.821)
    }
  })
  const start = (m, w = 688, h = 541, e = 'Akhwat') =>
    page.evaluate((args) => window.start(...args), [m, w, h, e])
  const capture = async (frame, png = false) =>
    Buffer.from(
      (await page.evaluate(([f, png]) => window.capture(f, png), [frame, png])).split(',')[1],
      'base64',
    )
  if (preview) {
    const views = [
      ['sapa', 1],
      ['tegak', 1],
      ['takbir', 0.41],
      ['sedekap', 1],
      ['ruku', 1],
      ['ruku', 1, 'sedekap', { angle: true }],
      ['sujud', 0.58, 'itidal'],
      ['sujud', 1, 'itidal'],
      ['sujud', 1, 'itidal', { angle: true }],
      ['duduk', 1, 'sujud'],
      ['duduk', 1, 'sujud', { angle: true }],
      ['tasyahud', 1, 'sujud'],
      ['akhir', 1, 'sujud'],
      ['akhir', 1, 'sujud', { feet: true }],
      ['salam', 0.36, 'akhir'],
      ['salam', 0.88, 'akhir'],
      ['bangkit', 0.5, 'sujud'],
      ['duduk', 1, 'sujud', { rightHand: true }],
      ['tasyahud', 0.57, 'sujud', { leftHand: true }],
      ['siap', 1],
      ['tangan', 0.18],
      ['wajah', 0.52],
      ['siku', 0.25],
      ['usap', 0.31, 'siku'],
      ['usap', 0.41, 'siku', { angle: true, close: true }],
      ['usap', 0.8, 'siku', { close: true }],
      ['kaki', 0.06],
      ['kaki', 0.18],
      ['tutup', 1],
      ['siku', 0.11, 'wajah', { close: true }],
      ['kaki', 0.36, 'usap', { close: true }],
      ['kaki', 0.71, 'usap', { close: true, angle: true }],
      ['kaki', 0.94, 'usap', { angle: true }],
      ['tangan', 0.5, 'siap', { close: true }],
      ['sujud', 0.36, 'itidal'],
      ['bangkit', 0.78, 'sujud'],
      ['salam', 0.7, 'akhir', { angle: true }],
      ['kaki', 0, 'usap'],
      ['kaki', 0.81, 'usap', { angle: true }],
      ['kaki', 0.62, 'usap'],
      ['kaki', 0.3, 'usap', { close: true }],
      ['wajah', 0.48, 'mulut', { close: true }],
      ['tangan', 0.155, 'siap'],
      ['siap', 0.47],
      ['siap', 1],
      ['tegak', 1, undefined, { angle: true }],
      ['itidal', 1, 'ruku'],
      ['ruku', 1, 'sedekap', { close: true }],
      ['ruku', 1, 'sedekap', { angle: true, close: true }],
      ['tasyahud', 0.78, 'sujud', { rightHand: true, angle: true }],
      ['akhir', 0.68, 'sujud', { rightHand: true }],
      ['akhir', 0.68, 'sujud', { leftHand: true, variant: 'cup' }],
      ['sujud', 1, 'itidal', { feet: true }],
      ['sujud', 1, 'itidal', { feet: true, angle: true }],
      ['duduk', 1, 'sujud', { feet: true }],
      ['duduk', 1, 'sujud', { feet: true, angle: true }],
      ['akhir', 1, 'sujud', { feet: true, angle: true }],
      ['tasyahud', 0.72, 'sujud', { close: true }],
      ['akhir', 1, 'sujud', { angle: true }],
      ['akhir', 1, 'sujud', { variant: 'cup-right-knee' }],
      ['sujud', 0.41, 'itidal', { angle: true }],
      ['sujud', 0.44, 'duduk', { angle: true }],
      ['bangkit', 0.57, 'sujud', { angle: true }],
      ['sedekap', 1, 'takbir', { close: true }],
      ['takbir', 0.41, 'tegak', { close: true, variant: 'ears' }],
      ['tasyahud', 0.65, 'sujud', { angle: true }],
      ['duduk', 1, 'sujud', { variant: 'between-point-ring' }],
      ...[0.12, 0.24, 0.3, 0.41, 0.5, 0.59, 0.71, 0.87].map((p) => ['sujud', p, 'itidal']),
      ...[0.14, 0.32, 0.46, 0.55, 0.64, 0.73, 0.81, 0.86].map((p) => ['bangkit', p, 'sujud']),
      ...[0.07, 0.15, 0.2, 0.32, 0.53, 0.67, 0.87, 0.94].map((p) => ['tasyahud', p, 'sujud']),
      ...[0.08, 0.19, 0.3, 0.41, 0.5, 0.59, 0.71, 0.87].map((p) => [
        'sujud',
        p,
        'itidal',
        { variant: 'knees', angle: true },
      ]),
      ...[0.1, 0.14, 0.16, 0.18, 0.21, 0.24].map((p) => ['sujud', p, 'itidal']),
      ...[0.12, 0.22, 0.42, 0.5, 0.59, 0.64, 0.72, 0.84].map((p) => ['ruku', p, 'sedekap']),
    ]
    for (const [i, [motion, progress, previous, flags]] of views.entries()) {
      if (i === 37) await start('siap')
      if (i === 34 || ['sapa', 'tegak', 'siap'].includes(motion)) await start(motion)
      await writeFile(
        where + '/' + i + '.png',
        await capture({ motion, progress, previous, ...flags }, true),
      )
    }
  }
  async function greeting() {
    for (const e of ['Ikhwan', 'Akhwat']) {
      await start('sapa', 300, 416, e)
      const pages = []
      for (let i = 0; i < 25; i++) {
        const buf = await capture({ motion: 'sapa', time: i * 0.061 }, true)
        pages.push(
          await sharp(buf).extract({ left: 0, top: 6, width: 300, height: 187 }).png().toBuffer(),
        )
      }
      const name = 'public/sapa-' + e.toLowerCase()
      await sharp(pages[0])
        .webp({ quality: 90 })
        .toFile(name + '.webp')
      await sharp(pages, { join: { animated: true } })
        .webp({ quality: 89, loop: 1, delay: 60 })
        .toFile(name + '-gerak.webp')
    }
  }
  async function allFrames() {
    const aliases = await repeatedPoses('public')
    const current = partial ? JSON.parse(await readFile('src/poseAkhwat.json', 'utf8')) : null
    const poses = new Map()
    for (const list of sequences) {
      for (const [j, step] of list.entries()) {
        const previous = list[j - 1]?.motion
        const { motion, variant, close } = step
        const frames = prayerFrames(motion, previous, variant)
        poses.set(frames?.key ?? motion, { motion, previous, frames, variant, close })
        if (['duduk', 'tasyahud', 'akhir'].includes(motion)) {
          for (const [flag, detail] of [
            ['leftHand', leftFrames],
            ['rightHand', rightFrames],
          ]) {
            const shots = detail(motion, variant)
            if (!poses.has(shots.key))
              poses.set(shots.key, { motion, previous, frames: shots, variant, [flag]: true })
          }
        }
      }
    }
    const map = {},
      seen = new Map(),
      assigned = new Set(),
      time = Date.now()
    const groups = [['sapa'], steps('Wudhu').map((s) => s.motion), [...poses.keys()]]
    const jobs = groups.map((group) => {
      const unique = []
      for (const key of group) {
        const {
          motion: m,
          previous,
          frames,
          variant,
          leftHand,
          rightHand,
          close,
        } = poses.get(key) ?? {
          motion: key,
          previous: key === 'usap' ? 'siku' : 'tegak',
          frames: rinseFrames(key),
        }
        const times =
          frames?.times ??
          ({
            sapa: [0],
            siku: [0.05, 0.292, 0.79],
            mulut: [0.034, 0.48, 0.896],
            wajah: [0.05, 0.481, 0.893],
            usap: wipeViews,
          }[m] || [0.075, 0.46, 1])
        const count =
          frames?.views.length ??
          (m === 'usap' ? 4 : close || ['tangan', 'mulut', 'wajah', 'siku', 'kaki'].includes(m) ? 2 : 1)
        map[key] = []
        const add = (id, progress, flags, trail = '') => {
          const path = '/pose/' + key + '-' + id + '.webp'
          // A skirt can still settle while the uncovered feet look identical.
          // Give every wash view its own file, independent of the other model.
          const ref = group === groups[1] ? path : (aliases[path] ?? path) + trail
          if (!seen.has(ref)) {
            const file = current ? current[key]?.[id] : seen.size
            if (!Number.isInteger(file) || assigned.has(file))
              throw new Error('Nomor gambar akhwat bertabrakan di ' + path)
            assigned.add(file)
            seen.set(ref, file)
            unique.push({
              file,
              frame: { motion: m, progress, previous, variant, leftHand, rightHand, ...flags },
            })
          }
          map[key][id] = seen.get(ref)
        }
        for (const [i, t] of times.entries()) {
          const trail = frames ? clothMotion(m, t, previous, variant) : ''
          for (let view = 0; view < count; view++) {
            const flags = frames?.views[view] ?? { close: view === 1 || view === 3, angle: view >= 2 }
            add(i + view * times.length, t, flags, trail)
          }
          if (m === 'siku' && i < 2) {
            add(i + 6, t + 0.5, {})
            add(i + 9, t + 0.5, { close: true })
          }
        }
      }
      return unique
    })
    if (partial) {
      // A partial render is safe only with the exact same still identifiers.
      if (JSON.stringify(current) !== JSON.stringify(map))
        throw new Error('Buat ulang semua pose akhwat terlebih dahulu.')
      for (const [i, group] of jobs.entries()) {
        jobs[i] = group.filter(({ frame: { motion, progress, previous, variant } }) => {
          if (transferOnly) return prayerTransfer(motion, progress, variant, riseOnly)
          if (washOnly) return i === 1
          return i === 2 && seatedLoad(pose(motion, progress, previous, 1.5, variant)) > 0
        })
      }
    }
    // These alternate cameras are specific to the dressed character.
    // Keep the shared pose indices stable, even for a partial export.
    const views = jobs[1].filter(
      ({ frame }) => frame.motion === 'mulut' || frame.motion === 'wajah' || frame.motion === 'siku',
    )
    jobs[1].push(
      ...views.map(({ file, frame }) => ({
        file: 'samping-' + file,
        frame: { ...frame, angle: true },
      })),
    )
    if (!seatedOnly && !transferOnly)
      for (const { frames } of washBridges)
        for (const { file, motion, progress } of frames)
          for (const angle of [false, true])
            jobs[1].push({ file: (angle ? 'samping-' : '') + file, frame: { motion, progress, angle } })
    console.log(
      jobs.map((j) => j.length),
      'gambar unik',
    )
    for (const [j, group] of jobs.entries()) {
      if (!group.length) continue
      if (j === 0) await start('sapa', 500, 692)
      else await start(j === 1 ? 'siap' : 'tegak', 640, 503)
      for (let k = 0; k < group.length; k += 12) {
        const batch = group.slice(k, k + 12)
        const urls = await page.evaluate(
          (batch) => batch.map((f) => window.capture(f.frame, false)),
          batch,
        )
        await Promise.all(
          urls.map((url, i) => {
            const data = Buffer.from(url.split(',')[1], 'base64')
            if (data.length < 800) throw new Error('Gambar kosong ' + batch[i].file)
            return writeFile(where + '/' + batch[i].file + '.webp', data)
          }),
        )
        if (k % 240 === 0)
          console.log('Pose', batch[0].file, Math.round((Date.now() - time) / 1000) + ' s')
      }
    }
    if (!partial) await writeFile('src/poseAkhwat.json', JSON.stringify(map) + '\n')
  }
  if (!preview) {
    if (!partial) await greeting()
    if (!process.argv.includes('--sapa')) await allFrames()
  }
} finally {
  await browser.close()
}
