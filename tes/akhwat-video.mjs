// Short, silent selection of the actual 3D player views, at 24 frames per second.
import { openBrowser, url } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const transitions = process.argv.includes('--perpindahan')
const arms = process.argv.includes('--lengan')
const name =
  'tes/hasil/' + (arms ? 'Lengan-Mukena' : transitions ? 'Perpindahan-Mukena' : 'Akhwat-Wudhu-Shalat')
const fps = 24
// Motion, preceding pose, seconds, interval, view, title, prompt, still for the guide.
const sleeves = [
  ['takbir', 'tegak', 2.5, 0, 0.5, {}, 'Sejajar bahu', 'Angkat kedua tangan sejajar bahu.', 0.42],
  [
    'takbir',
    'tegak',
    2.5,
    0.5,
    1,
    { close: true },
    'Bersedekap',
    'Letakkan tangan kanan di atas pergelangan kiri.',
    0.94,
  ],
  [
    'ruku',
    'sedekap',
    2.7,
    0,
    0.54,
    { angle: true, close: true },
    'Menuju rukuk',
    'Angkat tangan, lalu bungkukkan badan.',
    0.48,
  ],
  ['ruku', 'sedekap', 2.3, 0.54, 1, { close: true }, 'Rukuk', 'Pegang kedua lutut dengan nyaman.', 0.96],
  ['itidal', 'ruku', 5, 0, 1, {}, 'I’tidal', 'Berdiri tegak dengan tangan di samping badan.', 0.99],
  [
    'takbir',
    'tegak',
    5,
    0,
    1,
    { variant: 'ears', close: true },
    'Sejajar telinga',
    'Angkat kedua tangan sejajar telinga.',
    0.42,
  ],
  [
    'ruku',
    'sedekap',
    5,
    0,
    1,
    { variant: 'ears' },
    'Rukuk dari samping',
    'Sejajarkan kepala dan punggung.',
    0.92,
  ],
  [
    'itidal',
    'ruku',
    5,
    0,
    1,
    { variant: 'ears-fold' },
    'Kembali bersedekap',
    'Berdiri tegak, lalu bersedekap.',
    0.98,
  ],
]
const transfers = [
  [
    'sujud',
    'itidal',
    5.8,
    0,
    1,
    {},
    'Tangan dahulu',
    'Letakkan telapak tangan, lalu kedua lutut.',
    0.31,
  ],
  [
    'duduk',
    'sujud',
    4.6,
    0,
    1,
    { close: true },
    'Duduk',
    'Duduk tenang, letakkan tangan di paha.',
    0.79,
  ],
  ['sujud', 'duduk', 5, 0, 1, {}, 'Sujud kedua', 'Kembali sujud dengan tenang.', 0.88],
  [
    'bangkit',
    'sujud',
    7.8,
    0,
    1,
    {},
    'Duduk istirahat',
    'Duduk sejenak, lalu bertumpu untuk berdiri.',
    0.495,
  ],
  [
    'sujud',
    'itidal',
    5.8,
    0,
    1,
    { variant: 'knees', close: true },
    'Lutut dahulu',
    'Turunkan lutut, lalu kedua telapak tangan.',
    0.236,
  ],
  [
    'bangkit',
    'sujud',
    5.8,
    0,
    1,
    { variant: 'direct' },
    'Bangkit langsung',
    'Berdiri dari sujud tanpa duduk istirahat.',
    0.683,
  ],
  [
    'tasyahud',
    'sujud',
    7.35,
    0,
    0.7,
    {},
    'Tasyahud awal',
    'Duduk dengan tenang untuk tasyahud awal.',
    0.53,
  ],
  [
    'bangkit',
    'tasyahud',
    5.7,
    0,
    1,
    {},
    'Rakaat ketiga',
    'Bertumpu, lalu berdiri untuk rakaat ketiga.',
    0.526,
  ],
]
const shots = [
  ['siap', undefined, 2, 0, 1, {}, 'Bersiap', 'Simulasi wudhu. Pilih tempat tertutup.', 1],
  ['tangan', 'siap', 2.4, 0.055, 0.537, {}, 'Kedua tangan', 'Basuh tangan dan bersihkan sela jari.'],
  ['wajah', 'mulut', 1.65, 0, 1 / 3, {}, 'Wajah', 'Basuh seluruh wajah dengan lembut.'],
  [
    'siku',
    'wajah',
    2.2,
    0,
    1 / 6,
    {},
    'Hingga siku',
    'Saat wudhu, air harus mengenai kulit hingga siku.',
    0.117,
  ],
  [
    'usap',
    'siku',
    3.4,
    0.032,
    0.609,
    {},
    'Usapan kepala',
    'Usap dari depan ke belakang, lalu kembali.',
    0.292,
  ],
  [
    'usap',
    'siku',
    2.15,
    0.618,
    0.878,
    { close: true, angle: true },
    'Kedua telinga',
    'Telunjuk di lekuk telinga, ibu jari di belakang.',
  ],
  [
    'kaki',
    'usap',
    2.5,
    0.085,
    0.355,
    {},
    'Alat peraga kaki',
    'Basuh juga mata kaki, tumit, dan sela jari.',
    0.228,
  ],
  ['takbir', 'tegak', 2.5, 0, 1, {}, 'Takbir', 'Angkat tangan sambil bertakbir.', 0.42],
  [
    'sedekap',
    'takbir',
    1.3,
    0,
    1,
    { close: true },
    'Bersedekap',
    'Letakkan tangan kanan di atas tangan kiri.',
  ],
  ['ruku', 'sedekap', 2.3, 0, 1, {}, 'Rukuk', 'Sejajarkan kepala dan punggung.', 1],
  ['itidal', 'ruku', 1.85, 0, 1, {}, 'I’tidal', 'Berdirilah dengan tenang.'],
  ['sujud', 'itidal', 3.15, 0, 1, {}, 'Sujud', 'Tempelkan dahi dan hidung di sajadah.', 1],
  ['duduk', 'sujud', 2.05, 0, 1, {}, 'Duduk', 'Duduk tenang di antara dua sujud.'],
  ['sujud', 'duduk', 1.9, 0, 1, {}, 'Sujud kedua', 'Kembali sujud dengan tenang.'],
  ['tasyahud', 'sujud', 2.65, 0, 0.84, {}, 'Tasyahud', 'Duduk dengan tenang dan berdoa.', 0.68],
  ['salam', 'tasyahud', 2.85, 0, 1, { angle: true }, 'Salam', 'Menoleh ke kanan, lalu ke kiri.'],
]
await mkdir('tes/hasil', { recursive: true })
const browser = await openBrowser()
const encoder = spawn(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-vcodec',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '3',
    '-crf',
    '17',
    '-movflags',
    '+faststart',
    name + '.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const finished = once(encoder, 'close')
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 850 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  const heading = arms
    ? 'Akhwat  ·  Takbir, sedekap, dan rukuk'
    : transitions
      ? 'Akhwat  ·  Sujud, duduk, dan bangkit'
      : 'Akhwat  ·  Simulasi wudhu dan shalat'
  await page.evaluate(async (heading) => {
    const { mount } = await import('/src/dunia.ts')
    const addFont = async (family, path, weight) => {
      const f = new FontFace(family, 'url(' + path + ')', { weight })
      await f.load()
      document.fonts.add(f)
    }
    await addFont(
      'Baloo',
      '/node_modules/@fontsource-variable/baloo-2/files/baloo-2-latin-wght-normal.woff2',
      '400 800',
    )
    await addFont(
      'Nunito',
      '/node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2',
      '200 1000',
    )
    const logo = new Image()
    logo.src = '/logo-terang.svg'
    await logo.decode()
    const sheet = document.createElement('canvas')
    sheet.width = 2088
    sheet.height = 1110
    const paper = sheet.getContext('2d')
    window.startSheet = (title) => {
      paper.fillStyle = '#fff9ef'
      paper.fillRect(0, 0, sheet.width, sheet.height)
      paper.drawImage(logo, 53, 40, 388, 65)
      paper.font = '800 53px Baloo'
      paper.fillStyle = '#075653'
      paper.textAlign = 'right'
      paper.fillText(title, sheet.width - 52, 92)
    }
    window.startSheet(heading)
    const card = document.createElement('canvas')
    card.width = 1000
    card.height = 902
    const ctx = card.getContext('2d')
    let world, player, mode
    window.renderShot = async (m, previous, progress, time, flags, title, cue, section, index) => {
      if (mode !== section) {
        world?.dispose()
        mode = section
        player = document.createElement('canvas')
        player.style.cssText = 'width:1000px;height:786px;display:block'
        document.body.replaceChildren(player)
        world = await mount(player, m, 'Subuh', 'Akhwat')
      }
      world.render({ motion: m, previous, progress, time, ...flags })
      if (index !== null) {
        const x = 48 + (index % 4) * 504,
          y = 143 + Math.floor(index / 4) * 475
        paper.save()
        paper.beginPath()
        paper.roundRect(x, y, 480, 444, 28)
        paper.clip()
        paper.fillStyle = '#fff'
        paper.fillRect(x, y, 480, 444)
        paper.drawImage(player, x, y, 480, 378)
        paper.fillStyle = '#104c4b'
        paper.font = '750 33px Baloo'
        paper.textAlign = 'left'
        paper.fillText(title, x + 23, y + 422)
        paper.restore()
        return
      }
      ctx.drawImage(player, 0, 0)
      ctx.fillStyle = '#fff9ef'
      ctx.fillRect(0, 786, 1000, 116)
      ctx.drawImage(logo, 793, 25, 187, 32)
      ctx.fillStyle = '#09625b'
      ctx.font = '800 34px Baloo'
      ctx.fillText(title, 27, 856, 257)
      ctx.fillStyle = '#17394e'
      ctx.font = '750 28px Nunito'
      ctx.fillText(cue, 310, 854, 658)
      return card.toDataURL('image/jpeg', 0.955)
    }
    window.sheet = () => sheet.toDataURL()
  }, heading)
  let index = 0,
    section = arms || transitions ? 'Shalat' : 'Wudhu'
  for (const [m, prev, dur, a, b, flags, title, cue, still] of arms
    ? sleeves
    : transitions
      ? transfers
      : shots) {
    if (m === 'takbir') section = 'Shalat'
    const n = Math.round(fps * dur)
    const render = (p, t, id = null) =>
      page.evaluate(
        (args) => window.renderShot(...args),
        [m, prev, p, t, flags, title, cue, section, id],
      )
    if (still !== undefined) await render(still, 1.5, index++)
    for (let i = 0; i < n; i++) {
      const data = await render(a + ((b - a) * i) / (n - 1), i / fps)
      const buf = Buffer.from(data.split(',')[1], 'base64')
      if (!encoder.stdin.write(buf)) await once(encoder.stdin, 'drain')
    }
    console.log(m, n)
  }
  await writeFile(
    name + '.png',
    Buffer.from((await page.evaluate(() => window.sheet())).split(',')[1], 'base64'),
  )
  if (!transitions && !arms) {
    const preview = await page.evaluate(async () => {
      window.startSheet('Akhwat  ·  Mukena shalat')
      const views = [
        ['tegak', undefined, 1, {}, 'Berdiri'],
        ['takbir', 'tegak', 0.42, {}, 'Takbir'],
        ['sedekap', 'takbir', 1, {}, 'Bersedekap'],
        ['ruku', 'sedekap', 1, {}, 'Rukuk'],
        ['sujud', 'itidal', 1, {}, 'Sujud'],
        ['duduk', 'sujud', 1, {}, 'Duduk di antara dua sujud'],
        ['akhir', 'sujud', 0.79, {}, 'Tasyahud akhir'],
        ['salam', 'akhir', 0.41, {}, 'Salam dari belakang'],
      ]
      for (const [i, [motion, prev, p, flags, label]] of views.entries()) {
        await window.renderShot(motion, prev, p, 1.5, flags, label, '', 'Shalat', i)
      }
      return window.sheet()
    })
    await writeFile('tes/hasil/Mukena-Shalat.png', Buffer.from(preview.split(',')[1], 'base64'))
  }
} finally {
  encoder.stdin.end()
  const [result] = await finished
  await browser.close()
  if (result !== 0) throw Error('Video gagal diekspor.')
}
