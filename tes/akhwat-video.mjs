// Short, silent selection of the actual 3D player views, at 24 frames per second.
import { openBrowser, url } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { ablution } from '../src/materi.ts'
import { lessonPause, stillnessAt, stillnessCue } from '../src/isyarat.ts'
import { caption as promptAt } from './petunjuk.mjs'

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
    'Letakkan kedua tangan di atas paha, dekat lutut.',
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
// Both cameras sample exactly the same body and cloth state. Play each
// route at half speed to make the first folds above the heels visible.
const rises = transfers.filter(([m, prev]) => m === 'bangkit' && prev === 'sujud')
const stills = [
  [
    [0, 'Sujud'],
    [0.145, 'Mulai duduk'],
    [0.32, 'Duduk istirahat'],
    [0.545, 'Bertumpu untuk berdiri'],
  ],
  [
    [0.09, 'Bangkit langsung'],
    [0.32, 'Tangan terangkat'],
    [0.51, 'Lutut terangkat'],
    [0.85, 'Kembali berdiri'],
  ],
]
// Use the same instant for the full posture and an enlarged view of
// the hem. Durations are the corresponding fractions of the lesson.
const hemShots = [
  ['ruku', 'sedekap', 5 * 0.6, 0.4, 1, {}, 'Rukuk'],
  ['itidal', 'ruku', 5 * 0.42, 0, 0.42, {}, 'Bangkit dari rukuk'],
  ['sujud', 'itidal', 5.8 * 0.76, 0.24, 1, {}, 'Sujud dengan tangan dahulu'],
  ['duduk', 'sujud', 4.6 * 0.62, 0, 0.62, {}, 'Duduk di antara dua sujud'],
  ['sujud', 'itidal', 5.8 * 0.76, 0.24, 1, { variant: 'knees' }, 'Sujud dengan lutut dahulu'],
  ['bangkit', 'sujud', 5.8 * 0.65, 0, 0.65, { variant: 'direct' }, 'Bangkit langsung'],
]
const hemStills = [
  [
    [0.64, 'Menuju rukuk'],
    [1, 'Rukuk'],
  ],
  [[0.14, 'Bangkit dari rukuk']],
  [
    [0.385, 'Tangan dahulu'],
    [1, 'Sujud'],
  ],
  [[0.3, 'Menuju duduk']],
  [[0.48, 'Lutut dahulu']],
  [[0.17, 'Bangkit langsung']],
]
// Run the renderer again at fractional positions rather than repeating
// stills. Keep the hand pass aligned with the 139 intervals of the export.
const intervals = [
  ['ruku', 'sedekap', 5 * 0.28, 0.61, 0.89, {}, 'Tangan mendekati lutut'],
  ['sujud', 'itidal', 22 / fps, 0, 22 / 139, { variant: 'fold' }, 'Lepas sedekap · tangan dahulu'],
  ['sujud', 'itidal', 22 / fps, 0, 22 / 139, { variant: 'fold-knees' }, 'Lepas sedekap · lutut dahulu'],
  ['bangkit', 'sujud', 7.8 * 0.21, 0.35, 0.56, {}, 'Bangkit setelah duduk istirahat'],
]
const intervalStills = [
  [
    [0.68, 'Menuju rukuk'],
    [0.84, 'Tumpuan tangan'],
  ],
  [
    [0.018, 'Lepas sedekap'],
    [7.5 / 139, 'Jari melewati kain'],
  ],
  [
    [0.114, 'Mulai menunduk'],
    [0.134, 'Lipatan samping'],
  ],
  [
    [0.38, 'Duduk istirahat'],
    [0.51, 'Bertumpu untuk berdiri'],
  ],
]
const sitting = [
  ['tasyahud', 'sujud', 6.5, 0, 0.62, {}, 'Tasyahud awal', 'Duduklah dengan tenang.', 0.53],
  [
    'tasyahud',
    'sujud',
    3,
    0.25,
    0.54,
    { rightHand: true },
    'Tangan di paha',
    'Perhatikan letak pergelangan tangan kanan.',
    0.38,
  ],
  [
    'tasyahud',
    'sujud',
    2.7,
    0.38,
    0.64,
    { close: true },
    'Bentuk lingkaran',
    'Pertemukan ujung ibu jari dan jari tengah.',
    0.62,
  ],
  [
    'tasyahud',
    'sujud',
    2.7,
    0.38,
    0.64,
    { variant: 'fist', close: true, angle: true },
    'Pilihan genggaman',
    'Genggam jari lain. Angkat telunjuk kanan.',
    0.62,
  ],
  [
    'tasyahud',
    'sujud',
    3.5,
    0.08,
    0.42,
    { feet: true, angle: true },
    'Kaki saat iftirasy',
    'Peraga kaus kaki menunjukkan posisi kaki kiri.',
    0.418,
  ],
  [
    'akhir',
    'sujud',
    5,
    0,
    0.48,
    { angle: true },
    'Menuju duduk akhir',
    'Perhatikan perpindahan berat badan.',
    0.287,
  ],
  [
    'akhir',
    'sujud',
    4,
    0.265,
    0.65,
    { variant: 'cup-right-knee' },
    'Tasyahud akhir',
    'Kedua tangan bertumpu di lutut.',
    0.59,
  ],
  [
    'akhir',
    'sujud',
    2.7,
    0.32,
    0.58,
    { leftHand: true },
    'Tangan kiri',
    'Letakkan tangan kiri di paha dengan rileks.',
    0.56,
  ],
  [
    'akhir',
    'sujud',
    2.7,
    0.38,
    0.64,
    { variant: 'cup-right-knee', close: true, angle: true },
    'Telunjuk kanan',
    'Tangan tetap bertumpu saat telunjuk naik.',
    0.62,
  ],
  [
    'akhir',
    'sujud',
    3.5,
    0.08,
    0.42,
    { feet: true, angle: true },
    'Kaki saat tawarruk',
    'Perhatikan arah kaki kiri pada peraga.',
    0.417,
  ],
  [
    'salam',
    'akhir',
    3,
    0,
    0.48,
    { angle: true, variant: 'cup-right-knee' },
    'Salam ke kanan',
    'Kedua tangan tetap di lutut.',
    0.412,
  ],
  [
    'salam',
    'akhir',
    3.25,
    0.48,
    1,
    { variant: 'cup-right-knee' },
    'Salam ke kiri',
    'Menolehlah dengan tenang.',
    0.91,
  ],
]
const shots = [
  ['siap', undefined, 2, 0, 1, {}, 'Bersiap', 'Simulasi wudhu. Pilih tempat tertutup.', 1],
  ['tangan', 'siap', 2.4, 0.055, 0.537, {}, 'Kedua tangan', 'Basuh tangan dan bersihkan sela jari.'],
  ['mulut', 'tangan', 3.33, 0, 1 / 3, {}, 'Mulut dan hidung', 'Berkumur pelan, lalu bersihkan hidung.'],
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
  ['kaki', 'usap', 2.5, 0.085, 0.355, {}, 'Kaki kanan', 'Kaus kaki hanya untuk simulasi.', 0.2],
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
const wash = [
  ['usap', 'siku', 2.5, 0, 0.208, {}, 'Basahi kedua telapak', 'Jilbab dipakai untuk simulasi.', 0.127],
  ['usap', 'siku', 1.28, 0.208, 0.31, {}, 'Dari depan', 'Saat praktik, usap langsung kepala.', 0.21],
  [
    'usap',
    'siku',
    1.32,
    0.31,
    0.427,
    { angle: true },
    'Ke belakang',
    'Kedua tangan bergerak bersama.',
    0.397,
  ],
  [
    'usap',
    'siku',
    2.24,
    0.427,
    0.614,
    {},
    'Kembali ke depan',
    'Kembalikan kedua telapak ke depan.',
    0.553,
  ],
  ['usap', 'siku', 1.5, 0.614, 0.738, {}, 'Menuju telinga', 'Dekatkan tangan ke telinga.', 0.706],
  [
    'usap',
    'siku',
    1.87,
    0.738,
    0.894,
    { angle: true },
    'Kedua telinga',
    'Lihat posisi jari pada alat peraga.',
    0.818,
  ],
  [
    'usap',
    'siku',
    2.7,
    0.738,
    0.875,
    { close: true },
    'Alat peraga',
    'Telunjuk di lekuk telinga, ibu jari di belakang.',
    0.817,
  ],
  ['usap', 'siku', 1.34, 0.894, 1, {}, 'Turunkan tangan', 'Kedua tangan kembali ke pangkuan.', 0.965],
]
// Alternate the clothed view and the teaching foot without skipping
// the hand release or the weight transfer at the middle of the clip.
const feetWash = [
  ['kaki', 'usap', 4.59, 0, 0.17, {}, 'Kaki kanan', 'Kaus kaki hanya untuk simulasi.', 0.109],
  ['kaki', 'usap', 1.35, 0.17, 0.22, {}, 'Kelingking kiri', 'Ikuti gerakan kelingking kiri.', 0.2],
  [
    'kaki',
    'usap',
    2.7,
    0.22,
    0.32,
    { close: true },
    'Sela jari kanan',
    'Bersihkan setiap sela jari kaki kanan.',
    1.6 / 6,
  ],
  [
    'kaki',
    'usap',
    4.86,
    0.32,
    0.5,
    { angle: true },
    'Ganti kaki',
    'Turunkan kaki kanan perlahan.',
    0.46,
  ],
  [
    'kaki',
    'usap',
    4.59,
    0.5,
    0.67,
    { angle: true },
    'Kaki kiri',
    'Basuh kulit kaki sampai mata kaki.',
    0.614,
  ],
  ['kaki', 'usap', 1.35, 0.67, 0.72, {}, 'Punggung kaki', 'Perhatikan arah tangan kiri.', 0.7],
  [
    'kaki',
    'usap',
    2.7,
    0.72,
    0.82,
    { close: true },
    'Sela jari kiri',
    'Bersihkan setiap sela jari kaki kiri.',
    0.5 + 1.6 / 6,
  ],
  ['kaki', 'usap', 4.86, 0.82, 1, {}, 'Tumit dan mata kaki', 'Basuh juga tumit dan mata kaki.', 0.9],
]
const palmsAndRinse = [
  ['tangan', 'siap', 4, 0, 1 / 3, {}, 'Kedua tangan', 'Basuh sampai pergelangan.', 0.084],
  [
    'tangan',
    'siap',
    1.5,
    1 / 3,
    0.458,
    { close: true, angle: true },
    'Buka jari',
    'Beri ruang di antara jari.',
    0.448,
  ],
  [
    'tangan',
    'siap',
    2.5,
    0.458,
    2 / 3,
    { close: true },
    'Sela jari',
    'Selipkan jari dan gosok perlahan.',
    0.503,
  ],
  [
    'tangan',
    'siap',
    4,
    2 / 3,
    1,
    { angle: true },
    'Putar telapak',
    'Ratakan air di kedua tangan.',
    0.926,
  ],
  ['mulut', 'tangan', 4, 0, 1 / 3, {}, 'Menadah air', 'Tadah sedikit air dengan tangan kanan.', 0.035],
  ['mulut', 'tangan', 2.1, 1 / 3, 0.508, { close: true }, 'Berkumur', 'Berkumurlah pelan.', 0.481],
  [
    'mulut',
    'tangan',
    1.9,
    0.508,
    2 / 3,
    { close: true, angle: true },
    'Hidung',
    'Hirup sedikit air, lalu keluarkan.',
    0.56,
  ],
  [
    'mulut',
    'tangan',
    4,
    2 / 3,
    1,
    { angle: true },
    'Kembali menadah',
    'Berlatihlah bersama pendamping.',
    0.962,
  ],
]
const faceAndArms = [
  ['wajah', 'mulut', 1.57, 0, 0.15, {}, 'Mulai dari dahi', 'Basuh wajah dengan kedua tangan.', 0.145],
  [
    'wajah',
    'mulut',
    2.44,
    0.15,
    1 / 3,
    { close: true },
    'Pipi dan dagu',
    'Ratakan air hingga ke dagu.',
    0.21,
  ],
  ['siku', 'wajah', 1.65, 0, 0.064, {}, 'Tangan kanan', 'Baju tetap dipakai untuk simulasi.', 0.043],
  [
    'siku',
    'wajah',
    1.94,
    0.064,
    0.14,
    { close: true },
    'Siku kanan',
    'Air harus mengenai kulit hingga siku.',
    0.121,
  ],
  [
    'siku',
    'wajah',
    2.38,
    0.408,
    0.5,
    {},
    'Berganti tangan',
    'Setelah tangan kanan, basuh tangan kiri.',
    0.489,
  ],
  ['siku', 'wajah', 1.56, 0.5, 0.562, {}, 'Tangan kiri', 'Mulai dari ujung jari.', 0.546],
  [
    'siku',
    'wajah',
    1.76,
    0.562,
    0.625,
    { close: true },
    'Lengan kiri',
    'Ratakan air sampai siku.',
    0.575,
  ],
  ['siku', 'wajah', 2.56, 0.9, 1, {}, 'Siku kiri', 'Basuh juga bagian belakang siku.', 0.951],
]
// Preserve the timing on both sides of each cut. Show the transfer of
// support once at lesson speed, then from the side at half speed.
const washTransfers = []
const labels = [
  ['Telapak tangan', 'Buka keran, lalu dekatkan kedua tangan.'],
  ['Berkumur', 'Tadah air dengan tangan kanan.'],
  ['Membasuh wajah', 'Angkat kedua tangan ke wajah.'],
  ['Hingga siku', 'Mulai dari lengan kanan.'],
  ['Mengusap kepala', 'Angkat tangan perlahan ke kepala.'],
  ['Kaki kanan', 'Turunkan tangan, lalu angkat kaki kanan.'],
  ['Tutup keran', 'Turunkan kaki kiri sebelum menutup keran.'],
]
for (const [i, [title, cue]] of labels.entries()) {
  const current = ablution[i],
    next = ablution[i + 1]
  const from = next.motion === 'tutup' ? 2.5 : 1.5
  const to = next.motion === 'kaki' ? 2.5 : 1.5
  washTransfers.push([
    current.motion,
    ablution[i - 1]?.motion,
    from,
    1 - from / current.seconds,
    1,
    {},
    title,
    cue,
  ])
  const still = i < 6 ? (to - 0.16) / next.seconds : undefined
  washTransfers.push([next.motion, current.motion, to, 0, to / next.seconds, {}, title, cue, still])
  if (next.motion === 'kaki') {
    const span = 3 / next.seconds
    washTransfers.push(
      [
        'kaki',
        'usap',
        3,
        0.5 - span,
        0.5,
        {},
        'Kedua kaki menapak',
        'Letakkan kaki kanan dengan pelan.',
        0.5,
      ],
      ['kaki', 'usap', 3, 0.5, 0.5 + span, {}, 'Kaki kiri', 'Sekarang angkat kaki kiri.', 0.564],
      [
        'kaki',
        'usap',
        10,
        0.5 - 2.5 / next.seconds,
        0.5 + 2.5 / next.seconds,
        { angle: true },
        'Dari samping',
        'Gerak lambat  ·  Perhatikan kaki yang menapak.',
      ],
    )
  }
}

const boyWash = [
  ['siku', 'wajah', 1.5, 0, 0.071, {}, 'Tangan kanan', 'Basahi jari-jari tangan kanan.', 0.048],
  ['siku', 'wajah', 2, 0.071, 0.166, { close: true }, 'Siku kanan', 'Usap lengan sampai siku.', 0.12],
  ['siku', 'wajah', 4.2, 0.4, 0.6, {}, 'Ganti tangan', 'Angkat telapak, lalu ganti tangan.', 0.5],
  [
    'siku',
    'wajah',
    2.34,
    0.6,
    0.711,
    { close: true },
    'Siku kiri',
    'Ratakan air sampai siku kiri.',
    0.621,
  ],
  ['kaki', 'usap', 4.59, 0, 0.17, {}, 'Kaki kanan', 'Basuh sampai mata kaki.', 0.107],
  [
    'kaki',
    'usap',
    4.59,
    0.17,
    0.34,
    { close: true },
    'Sela kaki kanan',
    'Bersihkan setiap sela dengan kelingking.',
    0.232,
  ],
  [
    'kaki',
    'usap',
    5.4,
    0.4,
    0.6,
    {},
    'Kedua kaki menapak',
    'Turunkan kaki kanan, lalu angkat kaki kiri.',
    0.5,
  ],
  [
    'kaki',
    'usap',
    4.59,
    0.67,
    0.84,
    { close: true },
    'Sela kaki kiri',
    'Bersihkan juga sela jari kaki kiri.',
    0.733,
  ],
]
const upperWash = [
  ['siap', undefined, 3, 0, 0.75, {}, 'Buka keran', 'Putar gagang keran perlahan.', 0.45],
  [
    'tangan',
    'siap',
    3.12,
    0.37,
    0.63,
    { close: true },
    'Sela jari tangan',
    'Selipkan jari kedua tangan. Gosok perlahan.',
    0.5,
  ],
  ['mulut', 'tangan', 1.8, 0.03, 0.18, {}, 'Berkumur', 'Ambil air dengan tangan kanan.', 0.157],
  ['mulut', 'tangan', 1.68, 0.18, 0.32, { close: true }, 'Hidung', 'Bersihkan hidung perlahan.', 0.23],
  ['wajah', 'mulut', 3.84, 0.01, 0.33, { close: true }, 'Wajah', 'Ratakan air ke seluruh wajah.', 0.184],
  ['usap', 'siku', 7.37, 0, 0.614, {}, 'Usap kepala', 'Usap ke belakang, lalu kembali ke depan.', 0.312],
  [
    'usap',
    'siku',
    3.43,
    0.614,
    0.9,
    { close: true },
    'Kedua telinga',
    'Usap dengan telunjuk dan ibu jari.',
    0.8,
  ],
  ['tutup', 'kaki', 4, 0, 1, {}, 'Tutup keran', 'Putar kembali gagang keran.', 0.478],
]
// Compare the same instant in both rigs, including the alternative ways
// of lowering and rising. Each row of the contact sheet has two pairs.
const comparison = [
  ['ruku', 'sedekap', 5, 0, 1, {}, 'Menuju rukuk', 'Pegang kedua lutut. Tenang sejenak.', 0.74],
  [
    'itidal',
    'ruku',
    5,
    0,
    1,
    { variant: 'fold' },
    'I’tidal',
    'Berdiri tegak dan tenang. Contoh bersedekap.',
    0.56,
  ],
  [
    'sujud',
    'itidal',
    5.8,
    0,
    1,
    { variant: 'fold-knees' },
    'Lutut dahulu',
    'Lepaskan sedekap, lalu turunkan kedua lutut.',
    0.49,
  ],
  [
    'duduk',
    'sujud',
    4.6,
    0,
    1,
    {},
    'Di antara dua sujud',
    'Angkat kepala dan dada, lalu duduk tenang.',
    0.84,
  ],
  [
    'sujud',
    'itidal',
    5.8,
    0,
    1,
    { angle: true },
    'Tangan dahulu',
    'Letakkan telapak tangan, lalu kedua lutut.',
    0.58,
  ],
  [
    'bangkit',
    'sujud',
    7.8,
    0,
    1,
    {},
    'Duduk istirahat',
    'Duduk sejenak, lalu bertumpu untuk berdiri.',
    0.355,
  ],
  [
    'bangkit',
    'sujud',
    5.8,
    0,
    1,
    { variant: 'direct', angle: true },
    'Bangkit langsung',
    'Berdiri dari sujud tanpa duduk istirahat.',
    0.71,
  ],
  [
    'bangkit',
    'tasyahud',
    5.7,
    0,
    1,
    {},
    'Rakaat ketiga',
    'Bangkit dari tasyahud awal. Angkat kedua tangan.',
    0.72,
  ],
]
const clips = {
  '--banding-shalat': ['Peralihan-Shalat', 'Cuplikan perpindahan shalat', comparison],
  '--ikhwan-tangan': ['Wudhu-Tangan-dan-Kepala-Ikhwan', 'Gerakan tangan saat wudhu', upperWash],
  '--ikhwan-wudhu': ['Perpindahan-Wudhu-Ikhwan', 'Membasuh lengan dan kaki', boyWash],
  '--alih-wudhu': ['Perpindahan-Wudhu', 'Perpindahan gerakan wudhu', washTransfers],
  '--kaki': ['Kaki-dan-Sela-Jari', 'Kaki hingga mata kaki', feetWash],
  '--kumur': ['Telapak-dan-Kumur', 'Kedua tangan, mulut dan hidung', palmsAndRinse],
  '--basuh': ['Wajah-dan-Siku', 'Simulasi membasuh wajah dan lengan', faceAndArms],
  '--wudhu': ['Jilbab-Wudhu', 'Simulasi usapan kepala dan telinga', wash],
  '--selang': ['Lipatan-Mukena', 'Lipatan kain saat berpindah gerakan', intervals, intervalStills],
  '--kelim': ['Kelim-Mukena', 'Tepi mukena saat rukuk dan sujud', hemShots, hemStills],
  '--bangkit': ['Bangkit-Mukena', 'Bangkit dari sujud', rises, stills],
  '--tasyahud': ['Tasyahud-Mukena', 'Tasyahud dan salam', sitting],
  '--lengan': ['Lengan-Mukena', 'Takbir, sedekap, dan rukuk', sleeves],
  '--perpindahan': ['Perpindahan-Mukena', 'Sujud, duduk, dan bangkit', transfers],
}
const option = Object.keys(clips).find((flag) => process.argv.includes(flag))
const [clip, label, sequence, pairedStills] = clips[option] ?? [
  'Akhwat-Wudhu-Shalat',
  'Simulasi wudhu dan shalat',
  shots,
]
const name = 'tes/hasil/' + clip
const example = sequence === boyWash || sequence === upperWash ? 'Ikhwan' : 'Akhwat'
const together = sequence === comparison
const heading = (together ? 'Ikhwan dan akhwat' : example) + '  ·  ' + label
const pair = Boolean(pairedStills)
const hem = sequence === hemShots
const slow = sequence === intervals
const seated = sequence === sitting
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
  await page.evaluate(
    async ({ heading, pair, seated, hem, slow, example, together }) => {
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
      sheet.height = together ? 2060 : seated ? 1585 : 1110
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
      card.width = pair || together ? 1600 : 1000
      card.height = pair || together ? 736 : 902
      const ctx = card.getContext('2d')
      let world, player, mode, boy, other
      window.renderShot = async (m, previous, progress, time, flags, title, cue, section, index) => {
        if (mode !== section) {
          world?.dispose()
          boy?.dispose()
          mode = section
          player = document.createElement('canvas')
          player.style.cssText =
            hem || slow
              ? 'width:1250px;height:983px;display:block'
              : 'width:1000px;height:786px;display:block'
          document.body.replaceChildren(player)
          world = await mount(player, m, 'Subuh', example)
          if (together) {
            other = player.cloneNode()
            document.body.append(other)
            boy = await mount(other, m, 'Subuh', 'Ikhwan')
          }
        }
        const frame = { motion: m, previous, progress, time, ...flags }
        world.render(frame)
        if (together) {
          boy.render(frame)
          if (index !== null) {
            const x = 48 + (index % 2) * 1008
            const y = 143 + Math.floor(index / 2) * 475
            paper.save()
            paper.beginPath()
            paper.roundRect(x, y, 984, 444, 28)
            paper.clip()
            paper.fillStyle = '#fff'
            paper.fillRect(x, y, 984, 444)
            paper.drawImage(other, x, y, 490, 385)
            paper.drawImage(player, x + 494, y, 490, 385)
            paper.textAlign = 'center'
            paper.fillStyle = '#075653'
            paper.font = '800 34px Baloo'
            paper.fillText(title, x + 492, y + 425)
            paper.restore()
            return
          }
          ctx.drawImage(other, 0, 0, 800, 628)
          ctx.drawImage(player, 800, 0, 800, 628)
          ctx.fillStyle = '#fff9ef'
          ctx.fillRect(798, 0, 4, 628)
          ctx.fillRect(0, 628, 1600, 108)
          ctx.drawImage(logo, 37, 663, 242, 41)
          ctx.textAlign = 'left'
          ctx.fillStyle = '#075653'
          ctx.font = '800 38px Baloo'
          ctx.fillText(title, 333, 695, 375)
          ctx.fillStyle = '#17394e'
          ctx.font = '750 30px Nunito'
          ctx.fillText(cue, 763, 693, 798)
          return card.toDataURL('image/jpeg', 0.955)
        }
        const detail = (context, x, y, width, height) => {
          const close = slow && m !== 'bangkit'
          world.render({ motion: m, previous, progress, time, ...flags, angle: !close, close })
          const { width: w, height: h } = player
          if (slow && m === 'sujud')
            context.drawImage(player, w * 0.224, h * 0.224, w * 0.552, h * 0.552, x, y, width, height)
          else if (hem)
            context.drawImage(player, w * 0.06, h * 0.316, w * 0.64, h * 0.64, x, y, width, height)
          else context.drawImage(player, x, y, width, height)
        }
        if (index !== null) {
          const x = 48 + (index % 4) * 504,
            y = 143 + Math.floor(index / 4) * 475
          paper.save()
          paper.beginPath()
          paper.roundRect(x, y, 480, 444, 28)
          paper.clip()
          paper.fillStyle = '#fff'
          paper.fillRect(x, y, 480, 444)
          if ((hem || slow) && index % 2) {
            detail(paper, x, y, 480, 378)
          } else paper.drawImage(player, x, y, 480, 378)
          paper.fillStyle = '#104c4b'
          paper.font = '750 33px Baloo'
          paper.textAlign = 'left'
          paper.fillText(title, x + 23, y + 422)
          paper.restore()
          return
        }
        if (pair) {
          ctx.drawImage(player, 0, 0, 800, 628)
          detail(ctx, 800, 0, 800, 628)
          ctx.fillStyle = '#fff9ef'
          ctx.fillRect(0, 628, 1600, 108)
          ctx.fillRect(798, 0, 4, 628)
          ctx.drawImage(logo, 37, 663, 242, 41)
          ctx.textAlign = 'center'
          ctx.font = '800 40px Baloo'
          ctx.fillStyle = '#075653'
          ctx.fillText(
            slow || hem || flags.variant === 'direct' ? title : 'Bangkit dengan duduk istirahat',
            800,
            696,
          )
          ctx.font = '800 28px Nunito'
          ctx.fillStyle = '#17394e'
          ctx.fillText(slow ? 'Gerak lambat  ·  0,25×' : 'Gerak lambat  ·  0,5×', 1418, 692)
          return card.toDataURL('image/jpeg', 0.955)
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
    },
    { heading, pair, seated, hem, slow, example, together },
  )
  let index = 0
  let section = [
    shots,
    wash,
    feetWash,
    palmsAndRinse,
    faceAndArms,
    washTransfers,
    boyWash,
    upperWash,
  ].includes(sequence)
    ? 'Wudhu'
    : 'Shalat'
  for (const [step, [m, prev, dur, a, b, flags, title, cue, still]] of sequence.entries()) {
    if (m === 'takbir') section = 'Shalat'
    const speed = slow ? 0.25 : pair ? 0.5 : 1
    const n = Math.round((fps * dur) / speed) + (slow ? 1 : 0)
    const render = (
      p,
      t,
      id = null,
      caption = title,
      text = together ? promptAt(m, prev, p, flags.variant, true) : cue,
    ) =>
      page.evaluate(
        (args) => window.renderShot(...args),
        [m, prev, p, t, flags, caption, text, section, id],
      )
    if (pair) {
      for (const [at, label] of pairedStills[step]) await render(at, 1.5, index++, label)
    } else if (still !== undefined) await render(still, 1.5, index++)
    for (let i = 0; i < n; i++) {
      const data = await render(a + ((b - a) * i) / (n - 1), (i * speed) / fps)
      const buf = Buffer.from(data.split(',')[1], 'base64')
      if (!encoder.stdin.write(buf)) await once(encoder.stdin, 'drain')
    }
    const hold =
      together && stillnessAt(m, prev, flags.variant) !== undefined
        ? Math.round((fps * lessonPause(m, true)) / 1000)
        : 0
    if (hold) {
      const data = await render(b, dur, null, 'Tumakninah', stillnessCue(m, true))
      const buf = Buffer.from(data.split(',')[1], 'base64')
      for (let i = 0; i < hold; i++) if (!encoder.stdin.write(buf)) await once(encoder.stdin, 'drain')
    }
    console.log(m, n + hold)
  }
  await writeFile(
    name + '.png',
    Buffer.from((await page.evaluate(() => window.sheet())).split(',')[1], 'base64'),
  )
  if (sequence === shots) {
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
