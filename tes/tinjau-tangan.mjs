import sharp from 'sharp'
import { openBrowser, url } from './browser.mjs'
import { steps } from '../src/materi.ts'
const browser = await openBrowser()
const wet = process.argv.includes('--wudhu')
const items = []
const rows = []
const add = (motion, times, prev, variant, close = true, angle = false) =>
  rows.push(times.map((progress) => ({ motion, progress, previous: prev, variant, close, angle })))
if (process.argv.includes('--kedua')) {
  for (const m of ['tasyahud', 'akhir'])
    for (const variant of ['cup', 'cup-right-knee']) {
      const held = { motion: m, previous: 'sujud', variant, rightHand: true }
      rows.push([
        ...[0.29, 0.38, 0.465, 0.518, 0.556].map((progress) => ({ ...held, progress })),
        { ...held, variant: variant + '-fist', progress: 0.556 },
      ])
    }
} else if (process.argv.includes('--kanan')) {
  for (const m of ['tasyahud', 'akhir'])
    for (const angle of [false, true])
      for (const variant of [undefined, 'right-knee']) {
        const held = { motion: m, previous: 'sujud', variant, angle, progress: 0.94 }
        const fist = variant ? 'right-knee-fist' : 'fist'
        rows.push([
          ...[0.38, 0.465, 0.94].map((progress) => ({ ...held, progress, rightHand: true })),
          { ...held, variant: fist, rightHand: true },
          { ...held, close: true },
          { ...held, variant: fist, close: true },
        ])
      }
} else if (process.argv.includes('--kiri')) {
  for (const m of ['tasyahud', 'akhir'])
    for (const angle of [false, true])
      for (const variant of [undefined, 'cup'])
        rows.push(
          [0.256, 0.275, 0.296, 0.314, 0.335, 0.38].map((progress) => ({
            motion: m,
            previous: 'sujud',
            leftHand: true,
            variant,
            angle,
            progress,
          })),
        )
} else if (process.argv.includes('--genggam')) {
  for (const angle of [false, true])
    for (const variant of ['illallah-move', 'fist-illallah-move'])
      add('tasyahud', [0.38, 0.421, 0.465, 0.738, 0.94, 0.86], 'sujud', variant, true, angle)
  for (const variant of ['illallah-move', 'fist-illallah-move'])
    add('akhir', [0.38, 0.421, 0.465, 0.738, 0.94, 0.86], 'sujud', variant, true)
} else if (process.argv.includes('--lepas')) {
  for (const angle of [false, true]) {
    add('akhir', [0.401, 0.42, 0.425, 0.43, 0.435, 0.44], 'sujud', 'fist', true, angle)
    add('salam', [0, 0.03, 0.051, 0.059, 0.075, 0.111], 'akhir', 'fist', true, angle)
    add('bangkit', [0, 0.033, 0.071, 0.088, 0.105, 0.175], 'tasyahud', undefined, true, angle)
  }
} else if (process.argv.includes('--telunjuk')) {
  for (const m of ['tasyahud', 'akhir']) {
    for (const angle of [false, true])
      add(m, [0.46, 0.61, 0.738, 0.783, 0.86, 0.94], 'sujud', 'illallah-move', true, angle)
  }
  add('bangkit', [0, 0.024, 0.044, 0.06, 0.085, 0.105], 'tasyahud', undefined, true)
  add('salam', [0.423, 0.89, 0.914, 0.946, 0.975, 1], 'akhir', 'after-salam', true)
} else if (wet) {
  for (const angle of [false, true])
    add('tangan', [0.372, 0.429, 0.469, 0.5, 0.533, 0.593], 'siap', undefined, true, angle)
  for (const side of [0, 0.5])
    for (const angle of [false, true])
      add(
        'kaki',
        [0.15, 0.2, 0.233333, 0.266667, 0.3, 0.38].map((p) => p + side),
        'usap',
        undefined,
        true,
        angle,
      )
} else {
  for (const v of [undefined, 'ears']) add('takbir', [0.09, 0.21, 0.3, 0.428, 0.62, 0.83], 'tegak', v)
  for (const v of ['ears', 'ears-fold']) add('itidal', [0, 0.23, 0.35, 0.542, 0.73, 0.96], 'ruku', v)
  for (const v of ['fold', 'fold-knees'])
    add('sujud', [0, 0.048, 0.091, 0.132, 0.178, 0.245], 'itidal', v, true)
}
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 728 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async (wet) => {
    const { mount } = await import('/src/dunia.ts')
    document.body.innerHTML = '<canvas style="width:700px;height:530px"></canvas>'
    window.world = await mount(
      document.querySelector('canvas'),
      wet ? 'tangan' : 'takbir',
      wet ? 'Wudhu' : 'Subuh',
    )
  }, wet)
  const w = 352,
    h = 267
  for (const frame of rows.flat()) {
    const b = await page.evaluate(
      (f) => {
        window.world.render(f)
        return document.querySelector('canvas').toDataURL()
      },
      {
        ...frame,
        time:
          frame.progress * steps(wet ? 'Wudhu' : 'Isya').find((s) => s.motion === frame.motion).seconds,
      },
    )
    const input = await sharp(Buffer.from(b.split(',')[1], 'base64'))
      .resize(w, h)
      .png()
      .toBuffer()
    items.push({
      input,
      left: (items.length % 6) * (w + 2),
      top: Math.floor(items.length / 6) * (h + 2),
    })
  }
  await sharp({
    create: { width: (w + 2) * 6, height: (h + 2) * rows.length, channels: 3, background: '#fff' },
  })
    .composite(items)
    .png()
    .toFile(process.argv[2] || 'tes/hasil/cek-tangan.png')
} finally {
  await browser.close()
}
