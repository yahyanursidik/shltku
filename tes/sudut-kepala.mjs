// Orthographic inspection of gaze and head, sides and transitions.
import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
const browser = await openBrowser()
const [target = 'tes/hasil/kepala-uji.png', transition] = process.argv.slice(2)
try {
  const page = await browser.newPage({ viewport: { width: 620, height: 480 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    const { mount } = await import('/src/dunia.ts')
    document.body.innerHTML = '<canvas style="width:608px;height:428px;display:block"></canvas>'
    const canvas = document.querySelector('canvas')
    const world = await mount(canvas, 'tegak', 'Subuh')
    window.shot = (motion, progress, angle, gaze, previous) => {
      world.render({ motion, progress, time: 1.5, angle, gaze, previous })
      return canvas.toDataURL()
    }
  })
  const images = []
  const jobs = transition
    ? ['ruku', 'sujud', 'akhir', 'salam'].flatMap((m) =>
        Array.from({ length: 8 }, (_, i) => [
          m,
          (i + 1) / 9,
          m === 'akhir',
          true,
          m === 'salam' ? 'akhir' : 'tegak',
        ]),
      )
    : [
        ['sedekap', 1, false, true],
        ['salam', 0.431, false, true],
        ['salam', 0.673, false, true],
        ['ruku', 1, false, true],
        ['sujud', 1, false, true],
        ['sujud', 1, true, true],
        ['akhir', 1, true, true],
        ['akhir', 1, false, true],
        ['salam', 1, true, true],
        ['ruku', 1, true, true],
        ['tasyahud', 1, false, true],
        ['salam', 0.446, true, true],
      ]
  const w = transition ? 338 : 478,
    h = Math.round((w * 428) / 608),
    cols = transition ? 4 : 3
  for (const job of jobs) {
    const d = await page.evaluate((args) => window.shot(...args), job)
    const input = await sharp(Buffer.from(d.split(',')[1], 'base64'))
      .resize(w, h)
      .png()
      .toBuffer()
    images.push({
      input,
      left: (images.length % cols) * (w + 2),
      top: Math.floor(images.length / cols) * (h + 2),
    })
  }
  await sharp({
    create: {
      width: (w + 2) * cols - 2,
      height: (h + 2) * Math.ceil(images.length / cols) - 2,
      channels: 3,
      background: '#ffffff',
    },
  })
    .composite(images)
    .png()
    .toFile(target)
} finally {
  await browser.close()
}
