// Orthographic inspection of heel & forefoot, sides and transitions.
import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
const browser = await openBrowser()
const [target = 'tes/hasil/kaki-uji.png', transition] = process.argv.slice(2)
try {
  const page = await browser.newPage({ viewport: { width: 620, height: 480 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    const { mount } = await import('/src/dunia.ts')
    document.body.innerHTML = '<canvas style="width:608px;height:428px;display:block"></canvas>'
    const canvas = document.querySelector('canvas')
    const world = await mount(canvas, 'tegak', 'Subuh')
    window.shot = (motion, progress, angle, feet, previous) => {
      world.render({ motion, progress, time: 1.5, angle, feet, previous })
      return canvas.toDataURL()
    }
  })
  const images = []
  const jobs = transition
    ? ['duduk', 'akhir', 'sujud'].flatMap((m, k) =>
        Array.from({ length: 8 }, (_, i) => [
          m,
          k === 0 ? 0.095 + 0.083 * i : k === 1 ? 0.07 + 0.063 * i : 0.14 + 0.086 * i,
          k === 2,
          true,
          k === 2 ? 'duduk' : 'sujud',
        ]),
      )
    : ['sujud', 'duduk', 'akhir'].flatMap((m) => [
        [m, 1, false, true],
        [m, 1, true, true],
        [m, 1, true, false],
      ])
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
