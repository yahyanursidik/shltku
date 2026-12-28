import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
import { mkdir, copyFile } from 'node:fs/promises'
import { prayerFrames, leftFrames, rightFrames } from '../src/isyarat.ts'
import { pose } from '../src/gerak.ts'
import { finger } from '../src/telunjuk.ts'
import {
  atEars,
  cupsKnee,
  restsOnRightKnee,
  pointsBetween,
  movesBetween,
  betweenLeftKey,
} from '../src/variasi.ts'
import { rinseFrames, fingerContact, toeContacts, washBridges } from '../src/sela.ts'
import { steps } from '../src/materi.ts'
import { prayerTransfer, sequences } from '../produksi/urutan.mjs'
import { wipeViews } from '../src/usap.ts'
const washOnly = process.argv.includes('--wudhu')
const riseOnly = process.argv.includes('--bangkit')
const transferOnly = riseOnly || process.argv.includes('--perpindahan-shalat')
const handOnly = process.argv.includes('--tangan')
const indexOnly = process.argv.includes('--telunjuk')
const leftOnly = process.argv.includes('--tangan-kiri')
const rightOnly = process.argv.includes('--tangan-kanan')
const betweenOnly = process.argv.includes('--antara')
const rightBetweenOnly = process.argv.includes('--kanan-antara')
const leftBetweenOnly = process.argv.includes('--kiri-antara')
const duaOnly = process.argv.includes('--telunjuk-antara')
const pulseOnly = process.argv.includes('--gerak-antara')
const rendered = new Map()
const gazeOnly = process.argv.includes('--pandangan')
const browser = await openBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 720 } })
  await page.routeWebSocket('**/*', () => {})
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.error(msg.text().slice(0, 300))
  })
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    window.show = async (
      m,
      prev,
      p,
      close,
      angle = false,
      feet = false,
      gaze = false,
      variant,
      leftHand,
      rightHand,
    ) => {
      const canvas = document.querySelector('canvas')
      window.world.render({
        motion: m,
        previous: prev,
        variant,
        time: 1.5,
        progress: p,
        close,
        angle,
        feet,
        gaze,
        leftHand,
        rightHand,
      })
      return canvas.toDataURL()
    }
    window.setup = async (m) => {
      window.world?.dispose()
      document.body.innerHTML =
        '<canvas style="width:' + (m === 'sapa' ? 500 : 880) + 'px;height:692px;display:block"></canvas>'
      const { mount } = await import('/src/dunia.ts')
      window.world = await mount(document.querySelector('canvas'), m, 'Subuh')
    }
  })
  const poses = new Map()
  for (const list of sequences) {
    for (const [j, step] of list.entries()) {
      const prev = list[j - 1]?.motion
      const motion = step.motion
      const variant = step.variant
      const frames = prayerFrames(motion, prev, variant)
      poses.set(frames?.key ?? motion, { motion, prev, frames, variant, close: step.close })
      if (motion === 'duduk' || motion === 'tasyahud' || motion === 'akhir') {
        const shots = leftFrames(motion, variant)
        if (!poses.has(shots.key))
          poses.set(shots.key, { motion, prev, frames: shots, variant, leftHand: true })
        const right = rightFrames(motion, variant)
        if (!poses.has(right.key))
          poses.set(right.key, { motion, prev, frames: right, variant, rightHand: true })
      }
    }
  }
  const groups = [['sapa'], steps('Wudhu').map((s) => s.motion), [...poses.keys()]]
  const sheet = []
  for (const group of washOnly ? [groups[1]] : groups) {
    await page.evaluate((m) => window.setup(m), group[0])
    for (const key of group) {
      const {
        motion: m,
        prev,
        frames,
        variant,
        leftHand,
        rightHand,
        close,
      } = poses.get(key) ?? {
        motion: key,
        prev: key === 'usap' ? 'siku' : 'tegak',
        frames: rinseFrames(key),
      }
      if (transferOnly && !prayerTransfer(m, 0, variant, riseOnly)) continue
      if (leftOnly && !leftHand) continue
      if (rightOnly && !rightHand) continue
      if (
        rightBetweenOnly &&
        !(m === 'duduk' && rightHand) &&
        betweenLeftKey(variant) !== '-terbuka-kiri'
      )
        continue
      if (leftBetweenOnly && !(m === 'duduk' && leftHand) && !betweenLeftKey(variant)) continue
      if (betweenOnly && m !== 'duduk' && !(m === 'sujud' && prev === 'duduk')) continue
      if (duaOnly && !pointsBetween(variant)) continue
      if (pulseOnly && !movesBetween(variant)) continue
      if (handOnly && !['takbir', 'itidal', 'ruku'].includes(m) && key !== 'bangkit-ketiga-telinga')
        continue
      if (gazeOnly && !frames?.views.some((v) => v.gaze)) continue
      if (indexOnly && !['akhir', 'tasyahud', 'salam'].includes(m) && !key.startsWith('bangkit-ketiga'))
        continue
      const times =
        frames?.times ??
        ({
          sapa: [0],
          siku: [0.05, 0.292, 0.79],
          mulut: [0.05, 0.179, 0.867],
          wajah: [0.05, 0.481, 0.893],
          usap: wipeViews,
        }[m] || [0.075, 0.46, 1])
      const views =
        frames?.views.length ??
        (m === 'usap' ? 4 : close || ['tangan', 'mulut', 'wajah', 'siku', 'kaki'].includes(m) ? 2 : 1)
      for (const [i, t] of times.entries()) {
        if (transferOnly && !prayerTransfer(m, t, variant, riseOnly)) continue
        // During a hold, different recitation choices can give the very same
        // pose at this instant. Reuse only exact matches with the same cameras.
        if ((indexOnly || transferOnly) && !gazeOnly && !leftHand && !rightHand) {
          const seated = m === 'tasyahud' || m === 'akhir'
          const body = pose(m, t, prev, 1.5, variant)
          const signature = JSON.stringify([
            m,
            prev,
            t,
            frames.views,
            atEars(variant),
            cupsKnee(variant),
            restsOnRightKnee(variant),
            // The name of the later gesture is immaterial on the way down.
            seated && t < finger.seated ? { ...body, variant: undefined } : body,
          ])
          const match = rendered.get(signature)
          const files = frames.views.map(
            (_, j) => 'public/pose/' + key + '-' + (i + j * times.length) + '.webp',
          )
          if (match) {
            await Promise.all(files.map((file, j) => copyFile(match[j], file)))
            continue
          }
          rendered.set(signature, files)
        }
        const take = async (progress, zoom, angle, feet = false, gaze = false) => {
          const d = await page.evaluate(
            (args) => window.show(...args),
            [m, prev, progress, zoom, angle, feet, gaze, variant, leftHand, rightHand],
          )
          return Buffer.from(d.split(',')[1], 'base64')
        }
        const buf = gazeOnly ? null : await take(t, false, false)
        const save = async (data, index, zoom) => {
          const output = sharp(data)
          if (zoom) output.resize(720)
          await output
            .webp({ quality: m === 'sapa' ? 92 : 83 })
            .toFile('public/pose/' + key + '-' + index + '.webp')
        }
        if (buf) await save(buf, i, !!leftHand || !!rightHand)
        for (let view = 1; view < views; view++) {
          const flags = frames?.views[view] ?? { close: view === 1 || view === 3, angle: view >= 2 }
          if (gazeOnly && !flags.gaze) continue
          await save(
            await take(t, flags.close, flags.angle, flags.feet, flags.gaze),
            i + times.length * view,
            true,
          )
        }
        if (gazeOnly) continue
        if (m === 'siku' && i < 2) {
          for (const zoom of [false, true])
            await save(await take(t + 0.5, zoom, false), i + (zoom ? 9 : 6), true)
        }
        if (
          m === 'sapa' ||
          i ===
            (m === 'tangan'
              ? times.indexOf(fingerContact)
              : m === 'kaki'
                ? times.indexOf(toeContacts[1])
                : variant === 'knees'
                  ? times.indexOf(0.544)
                  : variant === 'direct'
                    ? times.indexOf(0.314)
                    : m === 'takbir'
                      ? 2
                      : frames
                        ? times.length - 1
                        : ['siku', 'mulut', 'wajah', 'usap'].includes(m)
                          ? 1
                          : 2)
        ) {
          const n = sheet.length
          sheet.push({
            input: await sharp(buf)
              .resize(304, 242, { fit: 'contain', background: '#c9efff' })
              .png()
              .toBuffer(),
            left: (n % 4) * 304,
            top: Math.floor(n / 4) * 242,
          })
        }
      }
      if (group === groups[1]) {
        for (const { motion, frames } of washBridges) {
          if (motion !== m) continue
          for (const { progress, file } of frames) {
            for (const angle of [false, true]) {
              const data = await page.evaluate(
                (args) => window.show(...args),
                [m, prev, progress, false, angle],
              )
              await sharp(Buffer.from(data.split(',')[1], 'base64'))
                .resize(720)
                .webp({ quality: 83 })
                .toFile('public/pose/' + (angle ? 'samping-' : '') + file + '.webp')
            }
          }
        }
      }
      console.log(key)
    }
  }
  await mkdir('tes/hasil', { recursive: true })
  if (
    !washOnly &&
    !transferOnly &&
    !gazeOnly &&
    !handOnly &&
    !indexOnly &&
    !leftOnly &&
    !rightOnly &&
    !betweenOnly &&
    !leftBetweenOnly &&
    !duaOnly &&
    !pulseOnly
  )
    await sharp({
      create: {
        width: 1216,
        height: Math.ceil(sheet.length / 4) * 242,
        channels: 3,
        background: '#fff',
      },
    })
      .composite(sheet)
      .png()
      .toFile('tes/hasil/pose.png')
} finally {
  await browser.close()
}
