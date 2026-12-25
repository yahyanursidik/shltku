import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const browser = await openBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 780 } })
  await page.routeWebSocket('**/*', () => {})
  page.on('pageerror', console.error)
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 300))
  })
  await page.goto(new URL('/tes/pose.html', url).href)
  const frames = process.argv.slice(2)
  const list = frames.length
    ? frames
    : [
        'sapa',
        'tegak',
        'takbir.41',
        'sedekap',
        'ruku',
        'sujud',
        'duduk',
        'akhir',
        'siap',
        'wajah.16',
        'usap.42',
        'siku.11',
      ]
  const parts = []
  const width = Number(process.env.W || 364),
    cols = Number(process.env.C || 4),
    height = Math.round(width * 0.84)
  await mkdir('tes/hasil', { recursive: true })
  let group
  for (const key of list) {
    const [motion, t, flags = '', previous = 'tegak'] = key.split('.')
    const g = ['siap', 'tangan', 'mulut', 'wajah', 'siku', 'usap', 'kaki', 'tutup'].includes(motion)
      ? 'siap'
      : motion === 'sapa'
        ? 'sapa'
        : 'tegak'
    const raw = await page.evaluate(
      async ([m, progress, close, angle, previous, setup, w, h]) => {
        if (setup) {
          window.rig?.dispose()
          document.body.innerHTML = '<canvas style="width:' + w + 'px;height:' + h + 'px;"></canvas>'
          const { mount } = await import('/src/dunia.ts')
          window.rig = await mount(document.querySelector('canvas'), setup, 'Subuh')
        }
        window.rig.render({ motion: m, progress, close, angle, previous, time: 1.5 })
        return document.querySelector('canvas').toDataURL()
      },
      [
        motion,
        t ? Number('0.' + t) : 1,
        flags.includes('c'),
        flags.includes('a'),
        previous,
        group === g ? false : g,
        width * 1.3,
        height * 1.3,
      ],
    )
    group = g
    const input = await sharp(Buffer.from(raw.split(',')[1], 'base64'))
      .resize(width, height)
      .flatten({ background: '#cdf1ff' })
      .png()
      .toBuffer()
    parts.push({
      input,
      left: (parts.length % cols) * width,
      top: Math.floor(parts.length / cols) * height,
    })
  }
  const path = 'tes/hasil/' + (process.env.NAMA || 'anatomi') + '.png'
  await sharp({
    create: {
      width: width * cols,
      height: height * Math.ceil(parts.length / cols),
      channels: 3,
      background: '#fff',
    },
  })
    .composite(parts)
    .png()
    .toFile(path)
  console.log(path)
} finally {
  await browser.close()
}
