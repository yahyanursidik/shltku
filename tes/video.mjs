// Silent motion study using the player's own renderer. Start Vite on 5184.
import { openBrowser, url } from './browser.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { ablution } from '../src/materi.ts'
const fps = 24
const detail = process.argv.includes('--usap')
const prayer = process.argv.includes('--shalat')
const feet = process.argv.includes('--kaki')
const gaze = process.argv.includes('--pandangan')
const transfer = process.argv.includes('--perpindahan')
// Individual pose studies. Each shot has its own title, then a still
// hold at the teaching pose. It is not a full rak'ah sequence.
const clips = transfer
  ? [
      ['sujud', 'itidal', 81, 0, 0.579, 'Turun sujud', 'Tekuk lutut. Letakkan kedua tangan di sajadah.'],
      ['sujud', 'itidal', 19, 0.579, 0.708, 'Lutut menumpu', 'Turunkan kedua lutut dengan tenang.'],
      ['sujud', 'itidal', 39, 0.708, 1, 'Sujud pertama', 'Tempelkan dahi dan hidung di sajadah.'],
      ['duduk', 'sujud', 110, 0, 1, 'Duduk', 'Duduk di atas kaki kiri di antara dua sujud.'],
      ['sujud', 'duduk', 120, 0, 1, 'Sujud kedua', 'Condongkan badan dan sujud kembali.'],
      [
        'bangkit',
        'sujud',
        66,
        0,
        0.35,
        'Duduk istirahat',
        'Duduk sejenak sebelum rakaat kedua atau keempat.',
      ],
      ['bangkit', 'sujud', 55, 0.35, 0.643, 'Bertumpu', 'Tangan menumpu saat kedua lutut terangkat.'],
      ['bangkit', 'sujud', 67, 0.643, 1, 'Berdiri', 'Luruskan kaki dan badan, lalu bersedekap.'],
      [
        'bangkit',
        'tasyahud',
        53,
        0,
        0.385,
        'Rakaat ketiga',
        'Setelah tasyahud awal, bertumpu lalu bangkit.',
      ],
      [
        'bangkit',
        'tasyahud',
        52,
        0.385,
        0.78,
        'Rakaat ketiga',
        'Saat berdiri, angkat kedua tangan setinggi bahu.',
      ],
      ['bangkit', 'tasyahud', 30, 0.78, 1, 'Sedekap', 'Letakkan tangan kanan di atas pergelangan kiri.'],
    ]
  : gaze
    ? [
        ['ruku', 'sedekap', 91, 0.237, 0.91, 'Rukuk', 'Sejajarkan kepala dengan punggung.'],
        ['sujud', 'itidal', 110, 0.102, 0.952, 'Sujud', 'Tempelkan dahi dan hidung di sajadah.', true],
        [
          'tasyahud',
          'sujud',
          131,
          0.148,
          0.923,
          'Tasyahud awal',
          'Pandang telunjuk kanan saat berisyarat.',
        ],
        [
          'akhir',
          'sujud',
          78,
          0.48,
          0.923,
          'Tasyahud akhir',
          'Lihat telunjuk atau area di dekatnya.',
          true,
        ],
        ['salam', 'akhir', 67, 0, 0.441, 'Salam kanan', 'Tolehkan kepala ke kanan.'],
        ['salam', 'akhir', 76, 0.441, 0.93, 'Salam kiri', 'Lalu, tolehkan kepala ke kiri.'],
        [
          'salam',
          'tasyahud',
          146,
          0,
          1,
          'Dari belakang',
          'Pipi terlihat saat menoleh ke kedua sisi.',
          true,
        ],
      ]
    : feet
      ? [
          ['sujud', 'itidal', 105, 0, 0.948, 'Sujud', 'Arahkan jari kedua kaki ke kiblat.'],
          [
            'duduk',
            'sujud',
            99,
            0,
            0.916,
            'Duduk iftirasy',
            'Duduk di atas kaki kiri di antara dua sujud.',
          ],
          [
            'sujud',
            'duduk',
            87,
            0,
            0.952,
            'Sujud kedua',
            'Angkat kedua tumit. Jari kaki menumpu.',
            true,
          ],
          [
            'tasyahud',
            'sujud',
            120,
            0,
            0.923,
            'Tasyahud awal',
            'Iftirasy. Duduk di kaki kiri, kaki kanan tegak.',
          ],
          [
            'akhir',
            'sujud',
            114,
            0.144,
            0.923,
            'Tasyahud akhir',
            'Tawarruk. Kaki kiri di bawah betis kanan.',
          ],
          [
            'akhir',
            'sujud',
            79,
            0.251,
            0.76,
            'Tawarruk',
            'Panggul kiri di sajadah, kaki kanan tegak.',
            true,
          ],
        ]
      : prayer
        ? [
            ['takbir', 'tegak', 53, 0, 0.428, 'Takbir', 'Angkat kedua tangan setinggi bahu.'],
            ['takbir', 'tegak', 57, 0.428, 0.9, 'Sedekap', 'Tangan kanan di atas pergelangan kiri.'],
            ['ruku', 'sedekap', 110, 0, 0.91, 'Rukuk', 'Pegang lutut dengan jari terbuka.'],
            ['sujud', 'itidal', 115, 0, 0.952, 'Sujud', 'Telapak menumpu, siku terangkat.'],
            ['tasyahud', 'sujud', 155, 0, 0.923, 'Tasyahud', 'Angkat telunjuk kanan.'],
            [
              'tasyahud',
              'sujud',
              45,
              0.662,
              0.923,
              'Tasyahud',
              'Lihat ibu jari bertemu jari tengah.',
              true,
            ],
          ]
        : detail
          ? [['usap', 'siku', fps * ablution.find((s) => s.motion === 'usap').seconds]]
          : [
              ['takbir', 'tegak', 72],
              ['ruku', 'sedekap', 74],
              ['itidal', 'ruku', 58],
              ['sujud', 'itidal', 94],
              ['duduk', 'sujud', 60],
              ['wajah', 'mulut', 59, 0, 1 / 3],
              ['usap', 'siku', 84],
              ['siku', 'wajah', 60, 0, 1 / 6],
            ]
const browser = await openBrowser()
await mkdir('tes/hasil', { recursive: true })
const encoder = spawn(
  'ffmpeg',
  [
    '-y',
    '-hide_banner',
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
    '16',
    '-movflags',
    '+faststart',
    transfer
      ? 'tes/hasil/Perpindahan-Shalat.mp4'
      : gaze
        ? 'tes/hasil/Pandangan-Shalat.mp4'
        : feet
          ? 'tes/hasil/Kaki-Shalat.mp4'
          : prayer
            ? 'tes/hasil/Tangan-Shalat.mp4'
            : detail
              ? 'tes/hasil/Kepala-dan-Telinga.mp4'
              : 'tes/hasil/Gerak-Ikhwan.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const finished = once(encoder, 'close')
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 760 } })
  await page.routeWebSocket('**/*', () => {})
  page.on('pageerror', console.error)
  await page.goto(new URL('/tes/pose.html', url).href)
  await page.evaluate(async () => {
    const { mount } = await import('/src/dunia.ts')
    const card = document.createElement('canvas')
    card.width = 960
    card.height = 824
    const ctx = card.getContext('2d')
    window.take = async (
      motion,
      previous,
      progress,
      time,
      fresh,
      close,
      title,
      cue,
      angle,
      feet,
      gaze,
      transfer,
    ) => {
      if (fresh) {
        window.world?.dispose()
        document.body.innerHTML = '<canvas style="width:960px;height:720px;display:block"></canvas>'
        window.world = await mount(document.querySelector('canvas'), motion, 'Subuh')
      }
      window.world.render({ motion, previous, progress, time, close, angle, feet, gaze })
      if (title) {
        ctx.drawImage(document.querySelector('canvas'), 0, 0)
        ctx.fillStyle = '#fffaf0'
        ctx.fillRect(0, 720, 960, 104)
        ctx.fillStyle = '#086759'
        ctx.font = feet || gaze || transfer ? 'bold 28px sans-serif' : 'bold 34px sans-serif'
        ctx.fillText(title, 34, 783, feet || gaze || transfer ? 222 : 212)
        ctx.fillStyle = '#183751'
        ctx.font = feet || gaze || transfer ? 'bold 26px sans-serif' : 'bold 28px sans-serif'
        ctx.fillText(
          cue,
          feet || gaze || transfer ? 274 : 253,
          783,
          feet || gaze || transfer ? 661 : 680,
        )
        return card.toDataURL('image/jpeg', 0.96)
      }
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.962)
    }
  })
  const sheet = []
  for (const [m, prev, n, from = 0, to = 1, title, cue, angle] of clips) {
    for (let i = 0; i < n; i++) {
      const raw = await page.evaluate(
        (a) => window.take(...a),
        [
          m,
          prev,
          from + (to - from) * (i / (n - 1)),
          transfer
            ? from *
                (m === 'bangkit'
                  ? prev === 'sujud'
                    ? 7.8
                    : 5.7
                  : m === 'sujud'
                    ? prev === 'duduk'
                      ? 5
                      : 5.8
                    : 4.6) +
              i / fps
            : i / fps,
          i === 0 &&
            ((transfer && m === 'sujud' && prev === 'itidal' && from === 0) ||
              detail ||
              (gaze && m === 'ruku') ||
              (feet && m === 'sujud' && prev === 'itidal') ||
              (m === 'takbir' && from === 0) ||
              m === 'wajah'),
          detail || prayer,
          title,
          cue,
          angle,
          feet,
          gaze,
          transfer,
        ],
      )
      const data = Buffer.from(raw.split(',')[1], 'base64')
      if (
        (prayer ||
          feet ||
          (gaze && sheet.length < 6) ||
          (transfer &&
            ((m === 'sujud' && prev === 'itidal') || (m === 'bangkit' && prev === 'sujud')))) &&
        i === n - 1
      )
        sheet.push(data)
      const repeat =
        i === n - 1 ? (transfer ? (to === 1 ? fps : 13) : prayer || feet || gaze ? 1 + fps : 1) : 1
      for (let j = 0; j < repeat; j++) if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    }
    console.log(m, n, 'bingkai')
  }
  if (prayer || feet || gaze || transfer) {
    const { default: sharp } = await import('sharp')
    const rows = await Promise.all(
      sheet.map(async (buf, i) => ({
        input: await sharp(buf).resize(560, 481).png().toBuffer(),
        left: (i % 3) * 562,
        top: Math.floor(i / 3) * 483,
      })),
    )
    await sharp({ create: { width: 1684, height: 964, channels: 3, background: '#fffaf0' } })
      .composite(rows)
      .png()
      .toFile(
        prayer
          ? 'tes/hasil/Tangan-Shalat.png'
          : transfer
            ? 'tes/hasil/Perpindahan-Shalat.png'
            : gaze
              ? 'tes/hasil/Pandangan-Shalat.png'
              : 'tes/hasil/Kaki-Shalat.png',
      )
  }
} finally {
  encoder.stdin.end()
  await browser.close()
  const [code] = await finished
  if (code) throw Error('ffmpeg ' + code)
}
