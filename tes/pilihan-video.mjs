// Side-by-side teaching clips. Each panel uses the same camera, rig,
// duration and movement variant as the lesson, with extra holds for reading.
import { openBrowser, url } from './browser.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { steps } from '../src/materi.ts'
import { finger, bodyProgress, repeatedDua } from '../src/telunjuk.ts'
const left = process.argv.includes('--kiri')
const right = process.argv.includes('--kanan')
const pulse = process.argv.includes('--gerak-antara')
const betweenRightChoice = process.argv.includes('--kanan-antara')
const betweenLeftChoice = process.argv.includes('--kiri-antara')
const shapeChoice = process.argv.includes('--bentuk-antara')
const duaChoice = pulse || process.argv.includes('--telunjuk-antara')
const between =
  betweenRightChoice ||
  betweenLeftChoice ||
  shapeChoice ||
  duaChoice ||
  process.argv.includes('--antara')
const grip = left || right || process.argv.includes('--genggam')
const index = between || grip || process.argv.includes('--telunjuk')
const hands = process.argv.includes('--tangan')
const wet = process.argv.includes('--sela')
const lesson = wet ? 'Wudhu' : 'Isya'
const base = steps(lesson)
const alt = steps(
  lesson,
  undefined,
  undefined,
  hands ? { earsHigh: true, foldItidal: true } : { kneesFirst: true, skipRest: true },
)
const fps = 24
const file =
  'tes/hasil/' +
  (between
    ? betweenRightChoice
      ? 'Letak-Tangan-Kanan-Antara-Dua-Sujud'
      : betweenLeftChoice
        ? 'Tangan-Kiri-Antara-Dua-Sujud'
        : shapeChoice
          ? 'Bentuk-Tangan-Antara-Dua-Sujud'
          : duaChoice
            ? (pulse ? 'Gerak-' : '') + 'Telunjuk-Antara-Dua-Sujud'
            : 'Tangan-Antara-Dua-Sujud'
    : right
      ? 'Letak-Tangan-Kanan-Tasyahud'
      : left
        ? 'Tangan-Kiri-Tasyahud'
        : grip
          ? 'Tangan-Tasyahud'
          : index
            ? 'Telunjuk-Tasyahud'
            : hands
              ? 'Posisi-Tangan'
              : wet
                ? 'Sela-Jari'
                : 'Pilihan-Gerakan')
const browser = await openBrowser()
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
    '-crf',
    '16',
    '-threads',
    '3',
    '-movflags',
    '+faststart',
    file + '.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const finished = once(encoder, 'close')
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(new URL('/tes/pose.html', url).href)
  const fonts = await Promise.all(
    ['baloo-2', 'nunito-sans'].map(async (name) =>
      (
        await readFile(
          'node_modules/@fontsource-variable/' + name + '/files/' + name + '-latin-wght-normal.woff2',
        )
      ).toString('base64'),
    ),
  )
  await page.evaluate(
    async ({
      fonts,
      hands,
      wet,
      index,
      grip,
      left,
      right,
      between,
      duaChoice,
      pulse,
      shapeChoice,
      betweenRightChoice,
      betweenLeftChoice,
    }) => {
      for (const [i, data] of fonts.entries()) {
        const f = new FontFace(i ? 'Nunito' : 'Baloo', 'url(data:font/woff2;base64,' + data + ')', {
          weight: '400 800',
        })
        await f.load()
        document.fonts.add(f)
      }
      const logo = new Image()
      logo.src = '/logo-terang.svg'
      await logo.decode()
      const { mount } = await import('/src/dunia.ts')
      const view = document.createElement('canvas')
      view.style.cssText = 'width:678px;height:504px;display:block'
      document.body.append(view)
      const world = await mount(view, wet ? 'tangan' : 'tegak', wet ? 'Wudhu' : 'Subuh')
      const card = document.createElement('canvas'),
        poster = document.createElement('canvas')
      card.width = poster.width = 1440
      card.height = 828
      poster.height = grip || between ? 1568 : index ? 2264 : 1496
      const ctx = card.getContext('2d'),
        photo = poster.getContext('2d')
      function header(g, title) {
        g.fillStyle = '#fffaf0'
        g.fillRect(0, 0, g.canvas.width, g.canvas.height)
        g.drawImage(logo, 34, 26, 320, 54)
        g.textAlign = 'right'
        g.fillStyle = '#104c48'
        g.font = '800 47px Baloo'
        g.fillText(title, 1402, 69)
      }
      header(
        photo,
        between
          ? betweenRightChoice
            ? 'Tangan kanan di antara dua sujud'
            : betweenLeftChoice
              ? 'Tangan kiri di antara dua sujud'
              : shapeChoice
                ? 'Tangan kanan di antara dua sujud'
                : duaChoice
                  ? pulse
                    ? 'Gerak telunjuk di antara dua sujud'
                    : 'Telunjuk kanan di antara dua sujud'
                  : 'Kedua tangan di antara dua sujud'
          : right
            ? 'Letak tangan kanan saat tasyahud'
            : left
              ? 'Tangan kiri saat tasyahud'
              : grip
                ? 'Tangan kanan saat tasyahud'
                : index
                  ? 'Telunjuk saat tasyahud'
                  : hands
                    ? 'Pilihan gerakan tangan'
                    : wet
                      ? 'Sela jari saat wudhu'
                      : 'Pilihan gerakan shalat',
      )
      if (between) {
        photo.font = '800 32px Nunito'
        photo.textAlign = 'center'
        photo.fillStyle = '#184844'
        if (betweenRightChoice) {
          photo.fillText(
            'Pilih salah satu bersama guru. Rilekskan jari dan pergelangan.',
            720,
            1517,
            1374,
          )
        } else if (betweenLeftChoice) {
          photo.fillText('Biarkan jari rileks. Ikuti lengkung lutut tanpa meremasnya.', 720, 1517, 1374)
        } else if (shapeChoice) {
          photo.fillText(
            'Dua contoh bagi yang memilih isyarat, menurut Syekh Ibnu Utsaimin.',
            720,
            1517,
            1374,
          )
        } else if (pulse) {
          photo.fillText(
            'Contoh latihan bagi yang memilih isyarat. Turunkan setelah doa, sebelum sujud kedua.',
            720,
            1517,
            1374,
          )
        } else if (duaChoice) {
          photo.fillText('Pendapat mayoritas ulama', 369, 1517)
          photo.fillText('Pendapat Syekh Ibnu Utsaimin', 1071, 1517)
        } else photo.fillText('Letak telapak tangan  •  Fatwa Syekh Ibnu Baz no. 23669', 720, 1517)
      } else if (grip) {
        photo.font = '800 32px Nunito'
        photo.textAlign = 'center'
        photo.fillStyle = '#0b584b'
        photo.fillText(left || right ? 'Sahih Muslim 580c' : 'An-Nasa’i 1265', 369, 1517)
        photo.fillStyle = '#124f7c'
        photo.fillText(
          right ? 'Sahih Muslim 580b' : left ? 'Sahih Muslim 579b' : 'Sahih Muslim 580c',
          1071,
          1517,
        )
      }
      window.paint = (up, pair, time, snapshot, segment) => {
        const title =
          segment?.title ??
          (wet
            ? up
              ? 'Bersihkan setiap sela jari kaki'
              : 'Selipkan jari kedua tangan'
            : hands
              ? up
                ? 'Saat berdiri setelah rukuk'
                : 'Saat takbiratul ihram'
              : up
                ? 'Bangkit ke rakaat kedua atau keempat'
                : 'Turun ke sujud pertama')
        header(ctx, title)
        ctx.textAlign = 'center'
        for (const [i, step] of pair.entries()) {
          const x = i ? 732 : 30
          const progress =
            duaChoice && i === 0
              ? segment.leftTime
              : index
                ? time
                : wet
                  ? time + (up && i === 1 ? 0.5 : 0)
                  : Math.min(1, time / step.seconds)
          const frame = {
            motion: step.motion,
            previous: segment?.previous ?? (hands ? (up ? 'ruku' : 'tegak') : up ? 'sujud' : 'itidal'),
            close: index
              ? !segment.leftDetail &&
                !segment.rightDetail &&
                !left &&
                !right &&
                !(segment.full && i === 0)
              : wet || hands,
            leftHand: left || !!segment.leftDetail,
            rightHand: right || !!segment.rightDetail,
            angle: index ? !!segment.angle : wet && !up && i === 1,
            progress,
            time: progress * step.seconds,
            variant: step.variant,
          }
          world.render(frame)
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(x, 106, 678, 592, 26)
          ctx.clip()
          ctx.drawImage(view, x, 106, 678, 504)
          if (index && step.motion === 'salam') {
            world.render({ ...frame, close: false, gaze: true })
            ctx.save()
            ctx.beginPath()
            ctx.roundRect(x + 18, 124, 191, 142, 18)
            ctx.clip()
            ctx.drawImage(view, x + 18, 124, 191, 142)
            ctx.restore()
          }
          ctx.fillStyle = i ? '#e5f4ff' : '#dbf5e9'
          ctx.fillRect(x, 610, 678, 88)
          ctx.fillStyle = i ? '#124f7c' : '#0b584b'
          ctx.font = grip ? '800 38px Baloo' : '800 42px Baloo'
          ctx.fillText(
            segment?.labels[i] ??
              (wet
                ? up
                  ? ['Kaki kanan', 'Kaki kiri']
                  : ['Dari samping', 'Dari depan']
                : hands
                  ? up
                    ? ['Lurus di samping badan', 'Bersedekap']
                    : ['Sejajar bahu', 'Sejajar telinga']
                  : up
                    ? ['Duduk istirahat', 'Langsung berdiri']
                    : ['Tangan dahulu', 'Lutut dahulu'])[i],
            x + 339,
            669,
            636,
          )
          ctx.restore()
        }
        const cue =
          segment?.cue ??
          (wet
            ? up
              ? 'Gunakan kelingking. Basuh kaki kanan dahulu, lalu kaki kiri.'
              : 'Gosok perlahan agar air sampai ke sela jari.'
            : hands
              ? up
                ? time < 2.98
                  ? 'Bangkit dari rukuk sambil mengangkat kedua tangan.'
                  : 'Berdiri tegak dan tenang. Ikuti salah satu contoh bersama guru.'
                : time < 2.72
                  ? 'Angkat kedua tangan sambil bertakbir. Telapak menghadap kiblat.'
                  : 'Letakkan tangan kanan di atas pergelangan kiri.'
              : up
                ? time < 1.48
                  ? 'Bertakbir sambil mengangkat kepala dan dada dari sujud kedua.'
                  : time < 3.44
                    ? 'Perhatikan kaki kiri. Saat duduk istirahat, kaki kiri dihamparkan.'
                    : time < 5.92
                      ? 'Perhatikan tumpuan tangan dan kaki saat lutut terangkat.'
                      : 'Berdiri tegak dan tenang, lalu bersedekap.'
                : time < 2.82
                  ? 'Bertakbir sambil menekuk lutut.'
                  : time < 4.01
                    ? 'Perhatikan bagian tubuh yang menyentuh sajadah lebih dahulu.'
                    : 'Tempelkan dahi dan hidung. Kedua siku tetap terangkat.')
        ctx.font = '800 33px Nunito'
        ctx.fillStyle = '#26414b'
        ctx.fillText(cue, 720, 781, 1375)
        if (!grip && !between && index && segment.row === undefined && time === 0) {
          photo.fillStyle = '#184844'
          photo.textAlign = 'center'
          photo.font = '800 34px Nunito'
          photo.fillText(
            'Tasyahud awal • Turunkan telunjuk saat hendak berdiri untuk rakaat ketiga.',
            720,
            2210,
            1360,
          )
        }
        if (snapshot) {
          const y = segment ? 136 + 695 * segment.row : up ? 831 : 136
          photo.fillStyle = '#184844'
          photo.font = '800 36px Baloo'
          photo.textAlign = 'left'
          photo.fillText(segment?.stillTitle ?? title, 32, y + 1)
          photo.drawImage(card, 0, 102, 1440, 602, 0, y + 19, 1440, 602)
          if (segment?.stillLabels)
            for (const [i, label] of segment.stillLabels.entries()) {
              const x = i ? 732 : 30
              photo.fillStyle = i ? '#e5f4ff' : '#dbf5e9'
              photo.fillRect(x + 12, y + 535, 654, 67)
              photo.fillStyle = i ? '#124f7c' : '#0b584b'
              photo.font = '800 38px Baloo'
              photo.textAlign = 'center'
              photo.fillText(label, x + 339, y + 586, 636)
            }
        }
        return card.toDataURL('image/jpeg', 0.963).split(',')[1]
      }
      window.poster = () => poster.toDataURL().split(',')[1]
    },
    {
      fonts,
      hands,
      wet,
      index,
      grip,
      left,
      right,
      between,
      duaChoice,
      pulse,
      shapeChoice,
      betweenRightChoice,
      betweenLeftChoice,
    },
  )
  const writeFrame = async (args, repeat) => {
    const raw = await page.evaluate((a) => window.paint(...a), args)
    const data = Buffer.from(raw, 'base64')
    for (let k = 0; k < repeat; k++) if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
  }
  if (index) {
    const compare = {
      labels: ['Ibu jari dan jari tengah melingkar', 'Genggam semua jari kecuali telunjuk'],
      previous: 'sujud',
      prefs: { clenchHand: true },
    }
    const compareLeft = {
      labels: ['Di atas paha kiri', 'Memegang lutut kiri'],
      previous: 'sujud',
      prefs: { leftKnee: true },
      from: 0.256,
      to: finger.seated,
    }
    const compareRight = {
      labels: ['Di atas paha kanan', 'Di atas lutut kanan'],
      previous: 'sujud',
      prefs: { rightKnee: true },
      from: 0.256,
      to: 0.61,
    }
    const compareBetween = {
      labels: ['Di atas paha', 'Di atas lutut'],
      previous: 'sujud',
      prefs: { betweenKnees: true },
      id: 'S06-1',
      from: 0,
      to: 1,
    }
    const compareDua = {
      ...compareBetween,
      labels: ['Tidak diangkat', 'Diangkat saat berdoa'],
      angle: true,
      prefs: { betweenIndex: true },
    }
    const compareShape = {
      ...compareBetween,
      labels: ['Genggam selain telunjuk', 'Bentuk lingkaran'],
    }
    const compareBetweenLeft = {
      ...compareBetween,
      labels: ['Telapak di paha kiri', 'Pegang lutut kiri'],
      prefs: { betweenLeft: 'cup' },
    }
    const compareBetweenRight = {
      ...compareBetween,
      labels: ['Telapak di paha kanan', 'Telapak di lutut kanan'],
      prefs: { betweenRight: 'knee' },
    }
    const rightDuaChapters = [
      {
        ...compareBetweenRight,
        row: 0,
        rightDetail: true,
        title: 'Letakkan tangan kanan',
        stillTitle: 'Letak telapak kanan',
        from: 0.51,
        to: 0.87,
        frames: 100,
        hold: 90,
        text: (p) =>
          p < 0.7
            ? 'Turunkan tangan kanan perlahan saat duduk.'
            : 'Telapak kanan bertumpu di paha dekat lutut atau di atas lutut.',
      },
      {
        ...compareBetweenRight,
        row: 1,
        rightDetail: true,
        angle: true,
        title: 'Perhatikan ujung jari',
        stillTitle: 'Ujung jari dilihat dari depan',
        from: 0.6,
        to: 1,
        frames: 106,
        hold: 80,
        text: (p) =>
          p < 0.75
            ? 'Rilekskan pergelangan tangan.'
            : 'Dalam contoh ini, jari-jari terbuka dan rileks saat berdoa.',
      },
      {
        ...compareBetweenRight,
        id: 'S07-1',
        previous: 'duduk',
        labels: ['Dari paha kanan', 'Dari lutut kanan'],
        title: 'Bersiap untuk sujud kedua',
        frames: 120,
        hold: 24,
        text: (p) =>
          p < 0.26
            ? 'Bertakbir. Angkat tangan dari paha atau lutut.'
            : p < 0.55
              ? 'Arahkan kedua telapak ke sajadah.'
              : 'Tumpukan kedua telapak. Angkat siku saat sujud.',
      },
    ]
    const leftDuaChapters = [
      {
        ...compareBetweenLeft,
        row: 0,
        leftDetail: true,
        title: 'Letakkan tangan kiri',
        stillTitle: 'Letak telapak kiri',
        from: 0.51,
        to: 0.87,
        frames: 100,
        hold: 90,
        text: (p) =>
          p < 0.7
            ? 'Saat duduk, turunkan tangan kiri perlahan.'
            : 'Letakkan tangan kiri di paha dekat lutut atau pegang lutut dengan lembut.',
      },
      {
        ...compareBetweenLeft,
        row: 1,
        angle: true,
        leftDetail: true,
        title: 'Perhatikan ujung jari',
        stillTitle: 'Lengkung jari dari sisi lain',
        from: 0.6,
        to: 1,
        frames: 106,
        hold: 80,
        text: (p) =>
          p < 0.75
            ? 'Rilekskan pergelangan dan jari.'
            : 'Saat memegang lutut, biarkan jari mengikuti lengkungnya. Tidak perlu meremas.',
      },
      {
        ...compareBetweenLeft,
        labels: ['Dari paha kiri', 'Dari lutut kiri'],
        id: 'S07-1',
        previous: 'duduk',
        title: 'Bersiap untuk sujud kedua',
        frames: 120,
        hold: 24,
        text: (p) =>
          p < 0.26
            ? 'Bertakbir. Lepaskan tangan dari paha atau lutut.'
            : p < 0.55
              ? 'Arahkan kedua telapak ke sajadah.'
              : 'Tumpukan kedua telapak. Angkat siku saat sujud.',
      },
    ]
    const shapeChapters = [
      {
        ...compareShape,
        row: 0,
        title: 'Tangan kanan di atas paha',
        stillTitle: 'Kedua tangan di atas paha',
        prefs: { betweenIndex: true, betweenRing: true },
        from: 0.49,
        to: 1,
        frames: 122,
        hold: 101,
        text: (p) =>
          p < 0.56
            ? 'Duduk tenang. Jika memilih isyarat, biarkan tangan kiri terbuka.'
            : p < 0.77
              ? 'Di kiri, genggam semua jari kanan kecuali telunjuk.'
              : 'Di kanan, pertemukan ujung ibu jari dan jari tengah. Lipat jari manis dan kelingking.',
      },
      {
        ...compareShape,
        row: 1,
        title: 'Tangan kanan di atas lutut',
        stillTitle: 'Kedua tangan di atas lutut',
        prefs: { betweenIndex: true, betweenRing: true, betweenKnees: true, moveBetweenIndex: true },
        from: 0.4,
        to: 1,
        frames: 135,
        hold: 105,
        text: (p) =>
          p < repeatedDua.ready
            ? 'Letakkan kedua tangan di atas lutut. Pilih bentuk tangan kanan bersama guru.'
            : p < repeatedDua.relax
              ? 'Angkat telunjuk saat berdoa. Pergelangan tetap tenang.'
              : 'Saat telunjuk bergerak, pertahankan bentuk jari lainnya.',
      },
      {
        ...compareShape,
        id: 'S07-1',
        previous: 'duduk',
        title: 'Bersiap untuk sujud kedua',
        prefs: { betweenIndex: true, betweenRing: true, betweenKnees: true },
        frames: 150,
        hold: 19,
        text: (p) =>
          p < 0.1
            ? 'Setelah berdoa, turunkan telunjuk kanan.'
            : p < 0.44
              ? 'Buka tangan kanan sebelum bertumpu di sajadah.'
              : 'Bertakbir dan kembali sujud. Angkat kedua siku.',
      },
    ]
    const chapters = pulse
      ? [
          ...[false, true].map((betweenKnees, row) => ({
            ...compareBetween,
            labels: ['Tahan tanpa gerakan', 'Gerakkan saat berdoa'],
            prefs: { betweenIndex: true, moveBetweenIndex: true, betweenKnees },
            row,
            from: 0.36,
            frames: 128,
            hold: 76,
            title: 'Telunjuk kanan di antara dua sujud',
            stillTitle: row ? 'Kedua tangan di atas lutut' : 'Kedua tangan di atas paha',
            text: (p) =>
              p < repeatedDua.ready
                ? row
                  ? 'Letakkan kedua tangan di atas lutut. Biarkan tangan kiri terbuka.'
                  : 'Jika memilih isyarat, duduk tenang. Lipat jari kanan selain telunjuk.'
                : p < repeatedDua.raised
                  ? 'Angkat telunjuk kanan saat mulai membaca “Rabbighfir lī”.'
                  : p < repeatedDua.relax
                    ? 'Di kanan, tekuk sedikit pangkal telunjuk. Pergelangan tetap tenang.'
                    : p < repeatedDua.held
                      ? 'Angkat lagi saat mengulang doa. Di kiri, telunjuk tetap tenang.'
                      : 'Waktu gerak ini hanya contoh latihan. Pilih bersama guru.',
          })),
          {
            ...compareBetween,
            id: 'S07-1',
            previous: 'duduk',
            frames: 138,
            hold: 22,
            title: 'Bersiap untuk sujud kedua',
            prefs: { betweenIndex: true, betweenKnees: true },
            labels: ['Tangan dari paha', 'Tangan dari lutut'],
            text: (p) =>
              p < 0.2
                ? 'Setelah doa, turunkan telunjuk dan buka telapak kanan.'
                : p < 0.55
                  ? 'Bertakbir saat kembali sujud.'
                  : 'Tumpukan kedua telapak di sajadah. Angkat siku.',
          },
        ]
      : duaChoice
        ? [
            {
              ...compareDua,
              row: 0,
              from: 0.33,
              frames: 116,
              hold: 102,
              title: 'Duduk di antara dua sujud',
              stillTitle: 'Kedua tangan di atas paha',
              text: (p) =>
                p < 0.56
                  ? 'Duduk tenang. Letakkan kedua tangan di atas paha, dekat lutut.'
                  : 'Pada contoh kiri, biarkan kedua tangan terbuka saat berdoa.',
            },
            {
              ...compareDua,
              row: 1,
              from: 0.48,
              frames: 106,
              hold: 89,
              title: 'Kedua tangan di atas lutut',
              stillTitle: 'Kedua tangan di atas lutut',
              prefs: { betweenIndex: true, betweenKnees: true },
              text: (p) =>
                p < 0.67
                  ? 'Pada contoh kanan, lipat jari selain telunjuk kanan.'
                  : 'Angkat telunjuk saat membaca “Rabbighfir lī”. Tangan kiri tetap terbuka.',
            },
            {
              ...compareDua,
              id: 'S07-1',
              previous: 'duduk',
              frames: 150,
              hold: 27,
              title: 'Bersiap untuk sujud kedua',
              prefs: { betweenIndex: true, betweenKnees: true },
              labels: ['Telapak tetap terbuka', 'Turunkan telunjuk, buka tangan'],
              text: (p) =>
                p < 0.23
                  ? 'Pada contoh kanan, turunkan telunjuk dan buka tangan.'
                  : p < 0.57
                    ? 'Bertakbir dan condongkan badan.'
                    : 'Tumpukan kedua telapak di sajadah. Angkat siku.',
            },
          ]
        : between
          ? [
              {
                ...compareBetween,
                row: 0,
                title: 'Duduk di antara dua sujud',
                stillTitle: 'Dari depan',
                frames: 112,
                hold: 103,
                text: (p) =>
                  p < 0.5
                    ? 'Bertakbir sambil mengangkat kepala dan dada.'
                    : 'Duduk tenang. Letakkan kedua telapak di atas paha atau lutut.',
              },
              {
                ...compareBetween,
                row: 1,
                angle: true,
                from: 0.55,
                title: 'Perhatikan kedua tangan',
                stillTitle: 'Dari samping',
                frames: 82,
                hold: 72,
                text: (p) =>
                  p < 0.765
                    ? 'Pilih satu contoh bersama guru.'
                    : 'Di kiri, telapak bertumpu di paha dekat lutut. Rilekskan jari.',
              },
              {
                ...compareBetween,
                id: 'S07-1',
                previous: 'duduk',
                angle: true,
                title: 'Bersiap sujud kedua',
                labels: ['Dari paha', 'Dari lutut'],
                frames: 120,
                hold: 75,
                text: (p) =>
                  p < 0.5
                    ? 'Bertakbir. Angkat kedua tangan sambil mencondongkan badan.'
                    : 'Tumpukan telapak di sajadah. Jaga kedua siku tetap terangkat.',
              },
            ]
          : right
            ? [
                {
                  ...compareRight,
                  row: 0,
                  id: 'S09-2',
                  title: 'Tangan kanan saat tasyahud awal',
                  stillTitle: 'Duduk iftirasy • Dilihat dari samping',
                  frames: 117,
                  hold: 108,
                  text: (p) =>
                    p < 0.38
                      ? 'Perhatikan tangan kanan saat duduk setelah sujud.'
                      : 'Pada gambar kiri, tangan kanan bertumpu di paha kanan.',
                },
                {
                  ...compareRight,
                  id: 'S09-4',
                  title: 'Tangan kanan saat tasyahud akhir',
                  frames: 109,
                  hold: 100,
                  text: (p) =>
                    p < 0.38
                      ? 'Sekarang, perhatikan gambar kanan.'
                      : 'Tangan kanan berada di atas lutut kanan. Biarkan siku tetap rileks.',
                },
                {
                  ...compareRight,
                  row: 1,
                  id: 'S09-4',
                  angle: true,
                  title: 'Coba lihat dari atas',
                  stillTitle: 'Duduk tawarruk • Dilihat dari atas',
                  frames: 96,
                  hold: 88,
                  text: () =>
                    'Amati letak tangan saat telunjuk terangkat. Pilih satu contoh bersama guru.',
                },
              ]
            : left
              ? [
                  {
                    ...compareLeft,
                    row: 0,
                    id: 'S09-2',
                    title: 'Tangan kiri saat tasyahud awal',
                    stillTitle: 'Duduk iftirasy • Dilihat dari samping',
                    frames: 91,
                    hold: 82,
                    text: (p) =>
                      p < 0.31
                        ? 'Amati tangan kiri saat duduk setelah sujud.'
                        : 'Pada gambar kiri, letakkan telapak di paha. Jari mengarah ke lutut.',
                  },
                  {
                    ...compareLeft,
                    id: 'S09-4',
                    title: 'Tangan kiri saat tasyahud akhir',
                    frames: 84,
                    hold: 76,
                    text: (p) =>
                      p < 0.31
                        ? 'Sekarang, perhatikan gambar kanan.'
                        : 'Telapak menutupi lutut kiri. Jari menekuk lembut mengikuti bentuk lutut.',
                  },
                  {
                    ...compareLeft,
                    row: 1,
                    id: 'S09-4',
                    angle: true,
                    title: 'Coba lihat dari depan',
                    stillTitle: 'Duduk tawarruk • Dilihat dari depan',
                    frames: 70,
                    hold: 64,
                    text: () => 'Pilih satu contoh bersama guru. Biarkan bahu dan siku tetap rileks.',
                  },
                ]
              : grip
                ? [
                    {
                      ...compare,
                      row: 0,
                      id: 'S09-2',
                      title: 'Tangan kanan saat tasyahud awal',
                      stillTitle: 'Tasyahud awal • Perhatikan ibu jari',
                      from: finger.seated,
                      to: 0.585,
                      frames: 104,
                      hold: 94,
                      text: (p) =>
                        p < finger.ready
                          ? 'Letakkan tangan di paha. Tekuk jari manis dan kelingking.'
                          : 'Lihat posisi ibu jari. Telunjuk kanan memberi isyarat.',
                    },
                    {
                      ...compare,
                      row: 1,
                      id: 'S09-4',
                      angle: true,
                      title: 'Tangan kanan saat tasyahud akhir',
                      stillTitle: 'Tasyahud akhir • Perhatikan jari tengah dari depan',
                      from: finger.seated,
                      to: 0.603,
                      frames: 113,
                      hold: 99,
                      text: (p) =>
                        p < finger.ready
                          ? 'Pilih satu bentuk tangan bersama guru.'
                          : 'Di kiri, ujung jari tengah bertemu ibu jari. Di kanan, jari tengah menekuk ke telapak.',
                    },
                    {
                      ...compare,
                      id: 'S10-4',
                      title: 'Melepas isyarat telunjuk',
                      previous: 'akhir',
                      from: 0,
                      to: finger.beforeSalam,
                      frames: 57,
                      hold: 31,
                      text: () => 'Dalam contoh ini, turunkan telunjuk sebelum salam pertama.',
                    },
                  ]
                : [
                    {
                      row: 0,
                      id: 'S09-2',
                      title: 'Kapan mulai mengangkat?',
                      stillTitle: 'Saat mulai membaca tasyahud',
                      stillLabels: ['Angkat sejak awal', 'Tunggu sampai “illallāh”'],
                      labels: ['Sejak awal tasyahud', 'Saat “illallāh”'],
                      previous: 'sujud',
                      prefs: { indexAtIllallah: true },
                      from: finger.ready,
                      to: 0.79,
                      frames: 112,
                      hold: 58,
                      text: (p) =>
                        p < finger.late
                          ? 'Pada gambar kiri, angkat saat mulai membaca “At-taḥiyyātu”.'
                          : 'Pada gambar kanan, angkat saat membaca “illallāh” dalam syahadat.',
                    },
                    {
                      row: 1,
                      id: 'S09-4',
                      title: 'Telunjuk kanan saat berdoa',
                      labels: ['Tidak digerakkan', 'Digerakkan perlahan'],
                      previous: 'sujud',
                      prefs: { moveIndex: true },
                      from: 0.56,
                      to: finger.held,
                      frames: 130,
                      hold: 103,
                      text: () => 'Pergelangan tetap tenang. Gerakan dan temponya hanya contoh.',
                    },
                    {
                      id: 'S08-2',
                      title: 'Sesudah tasyahud awal',
                      labels: ['Bersiap untuk berdiri', 'Telunjuk kanan turun'],
                      previous: 'tasyahud',
                      full: true,
                      prefs: {},
                      from: 0,
                      to: finger.beforeRise,
                      frames: 52,
                      hold: 51,
                      text: () => 'Turunkan telunjuk saat hendak bangkit untuk rakaat ketiga.',
                    },
                    {
                      row: 2,
                      id: 'S10-4',
                      title: 'Sesudah tasyahud akhir',
                      stillTitle: 'Posisi telunjuk saat salam pertama',
                      stillLabels: [
                        'Turunkan sebelum salam pertama',
                        'Tahan hingga salam kedua selesai',
                      ],
                      labels: ['Sebelum salam pertama', 'Setelah salam kedua'],
                      previous: 'akhir',
                      prefs: { indexAfterSalam: true },
                      from: 0,
                      to: 1,
                      frames: 174,
                      hold: 74,
                      text: (p) =>
                        p < 0.21
                          ? 'Pada gambar kiri, turunkan telunjuk sebelum salam pertama.'
                          : p < 0.884
                            ? 'Pada gambar kanan, telunjuk tetap terangkat selama salam.'
                            : 'Turunkan setelah salam kedua. Pilih satu contoh bersama guru.',
                    },
                  ]
    for (const { id, prefs, from, to, frames, hold, text, ...segment } of betweenRightChoice
      ? rightDuaChapters
      : betweenLeftChoice
        ? leftDuaChapters
        : shapeChoice
          ? shapeChapters
          : chapters) {
      const first = shapeChoice
        ? steps('Isya', undefined, undefined, { ...prefs, betweenRing: false })
        : pulse
          ? steps('Isya', undefined, undefined, {
              betweenIndex: true,
              betweenKnees: id === 'S06-1' && prefs.betweenKnees,
            })
          : duaChoice
            ? steps('Isya', undefined, undefined, { betweenKnees: prefs.betweenKnees })
            : base
      const pair = [first, steps('Isya', undefined, undefined, prefs)].map((ss) =>
        ss.find((s) => s.id === id),
      )
      for (let j = 0; j <= frames; j++) {
        const p = from + ((to - from) * j) / frames
        if (duaChoice)
          segment.leftTime = pulse
            ? id === 'S06-1'
              ? Math.min(1, p / repeatedDua.scale)
              : p
            : bodyProgress(pair[1].motion, p, pair[1].variant)
        await writeFrame(
          [false, pair, p, j === hold && segment.row !== undefined, { ...segment, cue: text(p) }],
          j === hold ? 29 : j === 0 ? 21 : j === frames ? 32 : 1,
        )
      }
      console.log(id, 'OK')
    }
  } else
    for (const [id, hold, second] of wet
      ? [
          ['W02', 60, 77],
          ['W07', 65, 98],
        ]
      : hands
        ? [
            ['S01-1', 51, 103],
            ['S04-1', 115, 65],
          ]
        : [
            ['S05-1', 81, 107],
            ['S08-1', 65, 120],
          ]) {
      const pair = [base, alt].map((list) => list.find((s) => s.id === id))
      const up = ['S08-1', 'S04-1', 'W07'].includes(id)
      const n = wet ? 120 : Math.round(pair[0].seconds * fps)
      for (let j = 0; j <= n; j++) {
        const repeat = j === hold ? 44 : j === second ? 22 : j === n ? 30 : j === 0 ? 17 : 1
        await writeFrame(
          [
            up,
            pair,
            wet ? (up ? 0.1625 + (j / n) * 0.175 : 0.343 + (j / n) * 0.314) : (j / n) * pair[0].seconds,
            j === hold,
          ],
          repeat,
        )
      }
      console.log(id, 'OK')
    }
  await writeFile(file + '.png', Buffer.from(await page.evaluate(() => window.poster()), 'base64'))
} finally {
  encoder.stdin.end()
  await browser.close()
  const [code] = await finished
  if (code) throw Error('ffmpeg ' + code)
}
