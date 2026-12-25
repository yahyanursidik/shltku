// Compare the first and second sujud and both paths back to standing.
import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
const browser = await openBrowser()
const alternative = process.argv.includes('variasi')
const [target = 'tes/hasil/perpindahan.png', transition] = process.argv.slice(2)
try {
  const page = await browser.newPage({ viewport: { width: 620, height: 480 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    const { mount } = await import('/src/dunia.ts')
    document.body.innerHTML = '<canvas style="width:608px;height:428px;display:block"></canvas>'
    const canvas = document.querySelector('canvas')
    const world = await mount(canvas, 'tegak', 'Subuh')
    window.shot = (motion, progress, angle, feet, previous, variant) => {
      world.render({ motion, progress, time: 1.5, angle, feet, previous, variant })
      return canvas.toDataURL()
    }
  })
  const images = []
  const routes = alternative
    ? [
        [
          'sujud',
          'itidal',
          [
            0, 0.163, 0.279, 0.351, 0.397, 0.445, 0.492, 0.525, 0.544, 0.595, 0.657, 0.697, 0.721, 0.762,
            0.805, 0.837, 0.88, 0.952,
          ],
          'knees',
        ],
        [
          'bangkit',
          'sujud',
          [
            0, 0.072, 0.133, 0.196, 0.242, 0.314, 0.373, 0.406, 0.481, 0.534, 0.59, 0.645, 0.691, 0.751,
            0.813, 0.865, 0.923, 1,
          ],
          'direct',
        ],
      ]
    : [
        [
          'sujud',
          'itidal',
          [0, 0.165, 0.269, 0.36, 0.423, 0.479, 0.53, 0.565, 0.613, 0.695, 0.795, 0.92],
        ],
        ['sujud', 'duduk', [0, 0.11, 0.19, 0.27, 0.349, 0.422, 0.509, 0.561, 0.617, 0.678, 0.746, 0.89]],
        [
          'bangkit',
          'sujud',
          [
            0, 0.062, 0.115, 0.162, 0.221, 0.278, 0.352, 0.436, 0.486, 0.537, 0.59, 0.621, 0.648, 0.681,
            0.712, 0.759, 0.797, 0.843, 0.886, 0.923, 0.956, 1,
          ],
        ],
        [
          'bangkit',
          'tasyahud',
          [0, 0.088, 0.194, 0.242, 0.325, 0.412, 0.494, 0.558, 0.658, 0.764, 0.888, 1],
        ],
      ]
  const jobs = routes.flatMap(([m, prev, times, variant]) =>
    times.map((t) => [m, t, transition === 'lain', false, prev, variant]),
  )
  const w = 284,
    h = 200,
    cols = 6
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
