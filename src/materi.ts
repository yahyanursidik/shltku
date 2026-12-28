import type { Motion, Variant } from './gerak.ts'
import {
  gripCue,
  betweenCue,
  leftCue,
  rightCue,
  liftPhrase,
  lowerWhen,
  duaTiming,
  duaGripCue,
} from './telunjuk.ts'
import {
  atEars,
  afterFold,
  betweenSelection,
  pointsBetween,
  ringBetween,
  movesBetween,
  onKnees,
  withGrip,
  delayedSalam,
  type MovementPreferences,
} from './variasi.ts'
export type Level = 'PAUD' | 'SD 1–3' | 'SD 4–6'
export type Mode = 'Ikuti' | 'Lihat' | 'Coba sendiri'
export const prayers = { Subuh: 2, Zuhur: 4, Asar: 4, Maghrib: 3, Isya: 4 }
export type Prayer = keyof typeof prayers
export type Lesson = 'Wudhu' | Prayer
export const chapters = ['Ikhlas', 'Falaq', 'Nas'] as const
export type Surah = (typeof chapters)[number]
export const titleSurah = { Ikhlas: 'Al-Ikhlas', Falaq: 'Al-Falaq', Nas: 'An-Nas' }
export type Step = {
  id: string
  label: string
  cue: string
  motion: Motion
  variant?: Variant
  seconds: number
  texts: string[]
  refs: string[]
  close?: boolean
  rakaat?: number
  voice?: 'Jahr' | 'Sirr'
  focus?: string
}
// A single cue for the adult to read aloud while the child imitates the motion.
export function paudCue(s: Step) {
  const prompts: Record<string, string> = {
    W01: 'Niatkan wudhu karena Allah. Baca Bismillāh, lalu buka sedikit kerannya.',
    W02: 'Basuh sampai pergelangan dan sela jari tangan.',
    W03: 'Berkumur dan bersihkan hidung perlahan bersama pendamping.',
    W04: 'Basuh wajah dari dahi sampai dagu.',
    W05: 'Basuh sampai siku. Kanan dulu, lalu kiri.',
    W06: 'Usap kepala ke belakang, kembali ke depan, lalu usap telinga.',
    W07: 'Basuh sampai mata kaki, termasuk tumit dan sela jari.',
    W08: 'Tutup keran. Di tempat kering, pilih satu bacaan bersama guru.',
    S00: 'Ayo, bersiap shalat bersama pendamping. Niat di dalam hati.',
    S01:
      'Bertakbir. Angkat tangan sejajar ' +
      (atEars(s.variant) ? 'telinga' : 'bahu') +
      ', lalu bersedekap.',
    S02: 'Berdiri tenang. Baca bersama guru.',
    S03: 'Pegang kedua lutut. Kepala sejajar dengan punggung.',
    S04: afterFold(s.variant)
      ? 'Berdiri tenang dan bersedekap.'
      : 'Berdiri tenang. Tangan di samping badan.',
    S05: onKnees(s.variant)
      ? 'Bertakbir. Turunkan lutut, lalu kedua tangan. Tempelkan dahi dan hidung.'
      : 'Bertakbir. Letakkan tangan, lalu lutut. Tempelkan dahi dan hidung.',
    S06:
      'Duduk tenang. ' +
      betweenCue(s.variant) +
      (pointsBetween(s.variant)
        ? ' ' +
          duaGripCue(ringBetween(s.variant), true) +
          ' Angkat telunjuk kanan. ' +
          (movesBetween(s.variant) ? 'Gerakkan pelan saat berdoa.' : 'Tahan saat berdoa.')
        : ' Jari tetap rileks.'),
    S07: pointsBetween(s.variant)
      ? 'Turunkan telunjuk kanan. Buka tangan, bertakbir dan sujud lagi.'
      : 'Bertakbir dan sujud lagi. Angkat kedua siku.',
    S08:
      s.rakaat === 2
        ? 'Bertakbir dan berdiri. Angkat tangan sejajar ' + (atEars(s.variant) ? 'telinga.' : 'bahu.')
        : s.variant === 'direct'
          ? 'Bertakbir. Bangkit perlahan, lalu bersedekap.'
          : 'Bertakbir. Duduk sebentar, lalu bertumpu pada tangan untuk berdiri.',
    S09: 'Duduk tenang untuk membaca tasyahud.',
    S10: delayedSalam(s.variant)
      ? 'Salam ke kanan dan kiri, lalu turunkan telunjuk.'
      : 'Turunkan telunjuk, lalu salam ke kanan dan kiri.',
  }
  return prompts[s.id.slice(0, 3)] ?? s.cue
}
function step(
  id: string,
  label: string,
  cue: string,
  motion: Motion,
  seconds: number,
  texts: string[],
  refs: string[],
  focus?: string,
  variant?: Variant,
): Step {
  return { id, label, cue, motion, seconds, texts, refs, focus, close: !!focus, variant }
}
const wash = ['Al-Ma’idah 6', 'Al-Bukhari 159']
export const ablution: Step[] = [
  step(
    'W01',
    'Bersiap',
    'Niatkan wudhu dalam hati karena Allah. Baca Bismillāh, lalu buka keran sedikit.',
    'siap',
    4,
    ['basmalah'],
    ['Al-Bukhari 1', 'Al-Ma’idah 6', 'An-Nasa’i 78'],
  ),
  step(
    'W02',
    'Kedua tangan',
    'Basuh kedua tangan sampai pergelangan. Bersihkan juga sela jari.',
    'tangan',
    12,
    [],
    [...wash, 'At-Tirmidzi 38'],
    'Saling selipkan jari tangan. Gosok perlahan agar air masuk ke sela jari.',
  ),
  step(
    'W03',
    'Mulut dan hidung',
    'Kumur pelan. Hirup sedikit air ke hidung, lalu keluarkan.',
    'mulut',
    12,
    [],
    ['Al-Bukhari 185'],
    'Mintalah bantuan Ayah, Ibu, atau Guru.',
  ),
  step(
    'W04',
    'Wajah',
    'Basuh seluruh wajah dari dahi sampai dagu.',
    'wajah',
    10,
    [],
    wash,
    'Basuh dari dekat telinga kanan sampai dekat telinga kiri.',
  ),
  step(
    'W05',
    'Tangan hingga siku',
    'Basuh dari ujung jari sampai siku. Mulai dari kanan, lalu kiri.',
    'siku',
    21,
    [],
    wash,
    'Tunjukkan sikumu. Bagian belakangnya juga terkena air.',
  ),
  step(
    'W06',
    'Kepala dan telinga',
    'Usap kepala dari depan ke belakang, lalu kembali ke depan. Usap lekuk telinga dengan telunjuk dan belakang telinga dengan ibu jari.',
    'usap',
    12,
    [],
    ['Al-Bukhari 185', 'Ibnu Majah 439', 'An-Nasa’i 102'],
    'Telunjuk mengusap lekuk daun telinga. Ibu jari mengusap belakangnya.',
  ),
  step(
    'W07',
    'Kedua kaki',
    'Basuh kaki kanan lalu kiri sampai mata kaki. Basuh juga tumit dan sela jari.',
    'kaki',
    27,
    [],
    [...wash, 'Abu Dawud 148'],
    'Gunakan kelingking untuk membasuh sela jari kaki satu per satu.',
  ),
  step(
    'W08',
    'Selesai wudhu',
    'Tutup keran. Di tempat kering, pilih satu lafaz syahadat setelah wudhu.',
    'tutup',
    4,
    ['syahadat'],
    ['Muslim 234a', 'Muslim 234b'],
  ),
]
export function steps(
  lesson: Lesson,
  surahs: Surah[] = ['Ikhlas', 'Falaq'],
  subuhSeat: 'Iftirasy' | 'Tawarruk' = 'Iftirasy',
  {
    kneesFirst = false,
    betweenKnees = false,
    betweenLeft = 'follow',
    betweenRight = 'follow',
    betweenIndex = false,
    betweenRing = false,
    moveBetweenIndex = false,
    skipRest = false,
    earsHigh = false,
    foldItidal = false,
    clenchHand = false,
    leftKnee = false,
    rightKnee = false,
    moveIndex = false,
    indexAtIllallah = false,
    indexAfterSalam = false,
  }: Partial<MovementPreferences> = {},
) {
  if (lesson === 'Wudhu') return ablution
  const total = prayers[lesson]
  // Keep the selected grip until the right palm opens in S07.
  const placementSettings = { betweenKnees, betweenLeft, betweenRight, betweenIndex, betweenRing }
  const betweenHands = betweenSelection(placementSettings)
  const seatedHands = betweenSelection({ ...placementSettings, moveBetweenIndex })
  const gestureCue = movesBetween(seatedHands)
    ? 'Angkat telunjuk kanan saat mulai berdoa. Gerakkan pelan saat mengulang doa.'
    : 'Angkat telunjuk kanan saat mulai berdoa. Tahan dengan tenang.'
  const placement = betweenCue(betweenHands)
  const level = earsHigh ? 'telinga' : 'bahu'
  const heightRef = earsHigh ? 'Muslim 391b' : 'Al-Bukhari 735'
  const raised = earsHigh ? 'ears' : undefined
  const hold = foldItidal
    ? 'Bersedekap dengan tangan kanan di atas tangan kiri.'
    : 'Luruskan kedua tangan dengan rileks di samping badan.'
  const result: Step[] = [
    step(
      'S00',
      'Bersiap',
      'Pastikan sudah masuk waktu dan kita sudah bersuci. Tutup aurat, hadap kiblat, lalu niatkan dalam hati.',
      'tegak',
      4,
      [],
      ['Al-Bukhari 1', 'Al-Bukhari 757', 'Al-Baqarah 144'],
    ),
  ]
  for (let r = 1; r <= total; r++) {
    const add = (part: Step) => result.push({ ...part, id: part.id + '-' + r, rakaat: r })
    if (r === 1)
      add(
        step(
          'S01',
          'Takbiratul ihram',
          'Bertakbir sambil mengangkat tangan sejajar ' + level + ', lalu bersedekap.',
          'takbir',
          5,
          ['takbir'],
          [heightRef, 'Al-Bukhari 740', 'Abu Dawud 727'],
          'Telapak menghadap kiblat, lalu tangan kanan menutupi pergelangan kiri.',
          raised,
        ),
      )
    const voice = !['Zuhur', 'Asar'].includes(lesson) && r <= 2 ? 'Jahr' : 'Sirr'
    const surah = surahs[r - 1] || 'Ikhlas'
    const read = [
      ...(r === 1 ? ['istiftah', 'taawuz'] : []),
      'fatihah',
      'amin',
      ...(r <= 2 ? ['pembuka', surah] : []),
    ]
    add({
      ...step(
        'S02',
        'Berdiri membaca',
        r <= 2
          ? 'Baca Al-Fatihah, ucapkan amin, lalu baca surah ' + titleSurah[surah] + '.'
          : 'Bacalah Al-Fatihah dengan tenang, lalu ucapkan amin.',
        'sedekap',
        7,
        read,
        ['Al-Bukhari 740', 'Abu Dawud 727', 'Al-Bukhari 776', 'Al-Bukhari 750'],
        'Letakkan tangan kanan di atas punggung tangan dan pergelangan kiri.',
      ),
      voice,
    })
    add(
      step(
        'S03',
        'Ruku’',
        'Bertakbir. Angkat tangan sejajar ' +
          level +
          '. Rukuk dan pegang lutut. Kepala sejajar punggung.',
        'ruku',
        5,
        ['takbir', 'ruku'],
        [heightRef, 'Al-Bukhari 789', 'Al-Bukhari 828', 'Al-Bukhari 757', 'Abu Dawud 734', 'Muslim 498'],
        'Pegang lutut kanan dan kiri. Renggangkan jari dengan nyaman.',
        raised,
      ),
    )
    add(
      step(
        'S04',
        'I’tidal',
        'Bangkit sambil mengangkat tangan sejajar ' + level + '. Berdiri tegak dan tenang. ' + hold,
        'itidal',
        5,
        ['tasmi', 'tahmid'],
        [heightRef, 'Al-Bukhari 789', 'Al-Bukhari 757', 'Fikih i’tidal'],
        hold,
        foldItidal ? (earsHigh ? 'ears-fold' : 'fold') : raised,
      ),
    )
    const prostrate = (second: boolean) =>
      step(
        second ? 'S07' : 'S05',
        second ? 'Sujud kedua' : 'Sujud pertama',
        second
          ? 'Ucapkan takbir. Sujud lagi dengan kedua telapak menumpu dan siku terangkat.'
          : kneesFirst
            ? 'Bertakbir. Turunkan kedua lutut, lalu telapak tangan. Tempelkan dahi dan hidung di sajadah.'
            : 'Bertakbir. Letakkan kedua telapak tangan, lalu lutut. Tempelkan dahi dan hidung di sajadah.',
        'sujud',
        second ? (betweenIndex ? 6.1 : 5) : 5.8,
        ['takbir', 'sujud'],
        [
          'Al-Bukhari 812',
          'Al-Bukhari 828',
          'Al-Bukhari 757',
          'Al-Bukhari 789',
          ...(second ? [] : [kneesFirst ? 'Atsar Umar' : 'Abu Dawud 840']),
        ],
        'Letakkan kedua telapak di sajadah. Arahkan jari ke kiblat dan angkat kedua siku.',
        second
          ? betweenHands
          : foldItidal
            ? kneesFirst
              ? 'fold-knees'
              : 'fold'
            : kneesFirst
              ? 'knees'
              : undefined,
      )
    add(prostrate(false))
    add(
      step(
        'S06',
        'Duduk di antara dua sujud',
        'Bertakbir lalu duduk tenang. ' +
          placement +
          (betweenIndex
            ? ' ' + duaGripCue(betweenRing, true) + ' ' + gestureCue
            : ' Mohon ampun kepada Allah.'),
        'duduk',
        betweenIndex ? duaTiming(seatedHands).seconds : 4.6,
        ['takbir', 'ampun'],
        [
          'Al-Bukhari 757',
          'Abu Dawud 730',
          'Abu Dawud 967',
          'Abu Dawud 874',
          'Letak kedua tangan di antara dua sujud',
          ...(betweenIndex
            ? [
                'Penjelasan Ibnu Utsaimin',
                'Bentuk tangan di antara dua sujud',
                'Perbedaan pendapat tentang telunjuk',
                ...(moveBetweenIndex ? ['Isyarat saat berdoa'] : []),
              ]
            : ['Ibnu Baz 23669', 'Ibnu Baz 20925']),
        ],
        betweenIndex
          ? placement + ' ' + duaGripCue(betweenRing, true) + ' ' + gestureCue + ' Turunkan setelah doa.'
          : placement + ' Rilekskan jari.',
        seatedHands,
      ),
    )
    add(prostrate(true))
    if (r === total || r === 2) {
      const last = r === total
      const tawarruk = last && (total > 2 || subuhSeat === 'Tawarruk')
      add(
        step(
          'S09',
          last ? 'Tasyahud akhir' : 'Tasyahud awal',
          last
            ? 'Duduklah dengan tenang. Baca tasyahud, shalawat, dan doa sebelum salam.'
            : 'Duduk sejenak untuk membaca tasyahud awal.',
          tawarruk ? 'akhir' : 'tasyahud',
          10.5,
          ['takbir', 'tasyahud', ...(last ? ['shalawat', 'doa'] : [])],
          [
            'Al-Bukhari 828',
            tawarruk ? 'Abu Dawud 963' : 'Al-Bukhari 827',
            ...new Set([
              clenchHand ? 'Muslim 580c' : 'An-Nasa’i 1265',
              leftKnee ? 'Muslim 579b' : 'Muslim 580c',
              rightKnee ? 'Muslim 580b' : 'Muslim 580c',
            ]),
            'Muslim 580a',
            ...(moveIndex ? ['An-Nasa’i 1268'] : []),
            'An-Nasa’i 1160',
          ],
          leftCue(leftKnee) +
            ' ' +
            rightCue(rightKnee) +
            ' ' +
            gripCue(clenchHand) +
            ' Angkat telunjuk kanan saat membaca “' +
            liftPhrase(indexAtIllallah) +
            '”. ' +
            (moveIndex ? 'Gerakkan pelan saat berdoa.' : 'Tahan dengan tenang.') +
            ' Turunkan ' +
            lowerWhen(last, indexAfterSalam) +
            '.',
          withGrip(
            clenchHand,
            indexAtIllallah
              ? moveIndex
                ? 'illallah-move'
                : 'illallah'
              : moveIndex
                ? 'move'
                : undefined,
            leftKnee,
            rightKnee,
          ),
        ),
      )
    }
    if (r < total)
      add(
        step(
          'S08',
          'Bangkit berdiri',
          r === 2
            ? 'Bertakbir dan bangkit. Angkat kedua tangan sejajar ' + level + ' saat berdiri.'
            : skipRest
              ? 'Bertakbir dan bangkit langsung dari sujud kedua. Berdiri tenang, lalu bersedekap.'
              : 'Bertakbir dan duduk istirahat sejenak. Bertumpulah pada kedua tangan untuk berdiri.',
          'bangkit',
          r === 2 ? 5.7 : skipRest ? 5.8 : 7.8,
          ['takbir'],
          r === 2
            ? ['Al-Bukhari 789', 'Al-Bukhari 739']
            : skipRest
              ? ['Al-Bukhari 789', 'Fikih duduk istirahat']
              : ['Al-Bukhari 789', 'Al-Bukhari 823', 'Al-Bukhari 824'],
          undefined,
          r === 2 ? withGrip(clenchHand, raised, leftKnee, rightKnee) : skipRest ? 'direct' : undefined,
        ),
      )
    else
      add(
        step(
          'S10',
          'Salam',
          indexAfterSalam
            ? 'Salam ke kanan, lalu ke kiri. Turunkan telunjuk setelah salam kedua.'
            : 'Turunkan telunjuk. Ucapkan salam sambil menoleh ke kanan, lalu ulangi ke kiri.',
          'salam',
          6,
          ['salam'],
          ['Muslim 582', 'Abu Dawud 996'],
          undefined,
          withGrip(clenchHand, indexAfterSalam ? 'after-salam' : undefined, leftKnee, rightKnee),
        ),
      )
  }
  return result
}
export const dhikr = {
  A: [
    ['tasbih', 33],
    ['hamd', 33],
    ['takbir', 33],
    ['tahlil', 1],
  ],
  B: [
    ['tasbih', 33],
    ['hamd', 33],
    ['takbir', 34],
  ],
} as const
export function sourceUrl(ref: string) {
  if (ref === 'Wudhu perempuan')
    return 'https://binbaz.org.sa/fatwas/21176/ما-كيفية-مسح-المراة-راسها-في-الوضوء'
  if (ref === 'Gerakan shalat perempuan')
    return 'https://binbaz.org.sa/fatwas/17736/هل-صلاة-المراة-تختلف-عن-صلاة-الرجل'
  if (ref === 'Letak kedua tangan di antara dua sujud')
    return 'https://qurangallery.com/maktabah/book/21816'
  if (ref === 'Bentuk tangan di antara dua sujud')
    return 'https://al-fatawa.com/fatwa/41746/الكلام-على-الجلسة-بين-السجدتين-وصفته-وما-يقال-فيه-ابن-عثيمين'
  if (ref === 'Ibnu Baz 20925')
    return 'https://binbaz.org.sa/fatwas/20925/هل-تشرع-اشارة-الاصبع-بين-السجدتين'
  if (ref === 'Penjelasan Ibnu Utsaimin')
    return 'https://www.al-fatawa.com/fatwa/35385/الرفع-من-السجود-والجلسة-بين-السجدتين-ابن-عثيمين'
  if (ref === 'Perbedaan pendapat tentang telunjuk') return 'https://islamqa.info/ar/answers/279700'
  if (ref === 'Isyarat saat berdoa') return 'https://islamqa.info/ar/answers/121658'
  if (ref === 'Ibnu Baz 23669')
    return 'https://binbaz.org.sa/fatwas/23669/ما-السنة-في-هيىة-الاصابع-بين-السجدتين'
  if (ref === 'Telunjuk sejak awal')
    return 'https://tarjih.muhammadiyah.or.id/posisi-jari-telunjuk-saat-duduk-tahiyat'
  if (ref === 'Telunjuk saat illallāh')
    return 'https://rumaysho.com/10026-sifat-shalat-nabi-28-kapan-menurunkan-jari-telunjuk-saat-tasyahud.html'
  if (ref === 'Sebelum salam pertama') return 'https://islamqa.org/shafii/qibla-shafii/33938/'
  if (ref === 'Setelah salam kedua') return 'https://islamqa.info/en/answers/165999'
  if (ref === 'Fikih i’tidal')
    return 'https://tarjih.muhammadiyah.or.id/bersedekap-sesudah-itidal-bangun-dari-ruku'
  if (ref === 'Atsar Umar') return 'https://muslim.or.id/44588-tata-cara-sujud-dalam-shalat.html'
  if (ref === 'Fikih duduk istirahat')
    return 'https://rumaysho.com/21772-manhajus-salikin-cara-bangkit-dari-sujud-untuk-berdiri.html'
  const [name, num] = ref.split(' ')
  const books: Record<string, string> = {
    'Al-Bukhari': 'bukhari',
    Muslim: 'muslim',
    'An-Nasa’i': 'nasai',
    'At-Tirmidzi': 'tirmidhi',
  }
  if (name === 'Abu') return 'https://sunnah.com/abudawud:' + ref.split(' ').at(-1)
  if (name === 'Ibnu') return 'https://sunnah.com/ibnmajah:' + ref.split(' ').at(-1)
  if (books[name]) return 'https://sunnah.com/' + books[name] + ':' + num
  const chapters: Record<string, string> = {
    'Al-Baqarah': '2',
    'Al-Ma’idah': '5',
    'An-Nur': '24',
    'An-Nahl': '16',
    'Al-Fatihah': '1',
    'Al-Ikhlas': '112',
    'Al-Falaq': '113',
    'An-Nas': '114',
  }
  return 'https://quran.com/' + chapters[name] + (num ? '/' + num : '')
}
