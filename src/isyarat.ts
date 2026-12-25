import type { Motion, Variant } from './gerak.ts'
import {
  atEars,
  afterFold,
  betweenSurface,
  pointsBetween,
  movesBetween,
  onKnees,
  movingIndex,
  laterIndex,
  delayedSalam,
  hasFist,
  cupsKnee,
  restsOnRightKnee,
} from './variasi.ts'
import { finger, liftStart, dua, duaTiming, repeatedDua } from './telunjuk.ts'
export const salamTiming = { start: 0.117, right: 0.371, release: 0.48, left: 0.88 }

// The opposite hand is visible at the edge of some close-ups. Keep its
// placement, but share frames if only the timing of the gesture differs.
export const leftTimes = [0.256, 0.268, 0.28, 0.294, 0.309, 0.322, 0.337, 0.351, finger.seated]
export function leftFrames(m: Motion, variant?: Variant) {
  return {
    key:
      m +
      (cupsKnee(variant) ? '-kiri-lutut' : '-kiri-paha') +
      (restsOnRightKnee(variant) ? '-lutut-kanan' : ''),
    times: leftTimes,
    views: [{ angle: false }, { angle: true }],
  }
}

// Stop at the first lift, before any optional movement. The frames show the
// same positions for both timings, only the wait before lifting changes.
export function rightFrames(m: Motion, variant?: Variant) {
  const start = liftStart(variant)
  return {
    key:
      m +
      (restsOnRightKnee(variant) ? '-kanan-lutut' : '-kanan-paha') +
      (hasFist(variant) ? '-genggam' : '') +
      (cupsKnee(variant) ? '-lutut-kiri' : ''),
    times: [
      ...leftTimes,
      0.402,
      0.421,
      0.443,
      finger.ready,
      start,
      start + finger.lift / 2,
      start + finger.lift,
    ],
    views: [{ angle: false }, { angle: true }],
  }
}

// The pauses in the player and the offline stills use the same instants.
// These fractions are animation timings, not prescribed times to recite.
export function handDetail(m?: Motion) {
  switch (m) {
    case 'takbir':
      return { at: 0.428, label: 'Lihat takbir' }
    case 'sedekap':
      return { at: 0.5, label: 'Lihat tangan' }
    case 'ruku':
      return { at: 0.91, label: 'Lihat tangan' }
    case 'sujud':
      return { at: 0.952, label: 'Lihat tangan' }
    case 'itidal':
      return { at: 0.96, label: 'Lihat tangan' }
    case 'duduk':
      return { at: 0.916, label: 'Lihat tangan' }
    case 'tasyahud':
    case 'akhir':
      return { at: finger.held, label: 'Lihat telunjuk' }
  }
}
export function footDetail(m?: Motion) {
  if (m === 'sujud')
    return {
      at: 0.952,
      title: 'Kaki saat sujud',
      short: 'Angkat kedua tumit. Arahkan jari kaki ke kiblat.',
      cue: 'Tumpukan ujung jari kedua kaki di sajadah. Angkat tumit dan arahkan jari kaki ke kiblat.',
    }
  if (m === 'duduk' || m === 'tasyahud')
    return {
      at: m === 'duduk' ? 0.916 : finger.held,
      title: 'Duduk iftirasy',
      short: 'Duduk di atas kaki kiri. Kaki kanan tegak.',
      cue: 'Duduk di atas kaki kiri yang dihamparkan. Tegakkan kaki kanan dengan jari mengarah ke kiblat.',
    }
  if (m === 'akhir')
    return {
      at: finger.held,
      title: 'Duduk tawarruk',
      short: 'Geser kaki kiri ke bawah betis kanan. Duduk di sajadah. Kaki kanan tegak.',
      cue: 'Selipkan kaki kiri di bawah betis kanan. Dudukkan panggul kiri di sajadah. Kaki kanan tetap tegak.',
    }
}
export function gazeDetail(m?: Motion) {
  switch (m) {
    case 'sedekap':
      return {
        at: 0.5,
        short: 'Lihat tempat sujud.',
        cue: 'Tenangkan kepala. Arahkan pandangan ke tempat sujud.',
      }
    case 'ruku':
      return {
        at: 0.91,
        short: 'Kepala sejajar dengan punggung. Lihat ke bawah.',
        cue: 'Sejajarkan kepala dengan punggung. Arahkan pandangan ke tempat sujud.',
      }
    case 'sujud':
      return {
        at: 0.952,
        short: 'Tempelkan dahi dan hidung di sajadah.',
        cue: 'Turunkan kepala perlahan. Dahi dan hidung menyentuh sajadah bersama.',
      }
    case 'tasyahud':
    case 'akhir':
      return {
        at: finger.held,
        short: 'Lihat telunjuk kananmu.',
        cue: 'Saat berisyarat, pandang telunjuk kanan atau area di dekatnya.',
      }
    case 'salam':
      return {
        at: 0.423,
        short: 'Toleh ke kanan, lalu ke kiri.',
        cue: 'Ucapkan salam sambil menoleh ke kanan, lalu ke kiri. Pipi terlihat dari belakang.',
      }
  }
}
// Suppress a side label while the head is still centred.
export function salamSide(p: number) {
  const { start, release, left } = salamTiming
  const centre = (release + left) / 2
  return p <= start || Math.abs(p - centre) < 0.013 ? 0 : p < centre ? 1 : 2
}
export function handPhase(m: Motion, p: number) {
  switch (m) {
    case 'takbir':
      return p < 0.538 ? 0 : 1
    case 'ruku':
      return p < 0.307 ? 0 : 1
    case 'itidal':
      return p < 0.617 ? 0 : 1
    default:
      return 0
  }
}
export function handCue(m: Motion, phase: number, paud: boolean, variant?: Variant) {
  const height = atEars(variant) ? 'telinga' : 'bahu'
  if (m === 'itidal') {
    if (!phase) return 'Bangkit dari rukuk. Angkat kedua tangan sejajar ' + height + '.'
    if (afterFold(variant))
      return paud
        ? 'Berdiri tenang dan bersedekap.'
        : 'Berdiri tegak dan tenang. Letakkan tangan kanan di atas pergelangan kiri.'
    return paud
      ? 'Berdiri tenang. Tangan di samping badan.'
      : 'Berdiri tegak dan tenang. Luruskan kedua tangan dengan rileks di samping badan.'
  }
  if (m === 'takbir')
    return phase
      ? 'Letakkan tangan kanan di atas pergelangan tangan kiri.'
      : paud
        ? 'Angkat tangan sejajar ' + height + '. Ucapkan “Allāhu akbar”.'
        : 'Angkat tangan sejajar ' + height + ' sambil bertakbir. Telapak menghadap kiblat.'
  if (m === 'ruku')
    return phase
      ? paud
        ? 'Pegang kedua lutut. Punggung lurus.'
        : 'Pegang kedua lutut dengan jari terbuka. Luruskan punggung dan sejajarkan kepala.'
      : 'Bertakbir. Angkat kedua tangan sejajar ' + height + '.'
}

// Each landmark is an actual pose in the continuous animation. Keep the
// slower player, manual review and stills on the same positions.
type Part = { at: number; short: string; cue: string }
const forehead = {
  at: 0.952,
  short: 'Tempelkan dahi dan hidung.',
  cue: 'Tempelkan dahi dan hidung di sajadah. Jaga kedua siku tetap terangkat.',
}
const fold = {
  at: 1,
  short: 'Berdiri tegak lalu bersedekap.',
  cue: 'Berdiri tenang. Letakkan tangan kanan di atas pergelangan tangan kiri.',
}
const lean = {
  short: 'Letakkan tangan di samping lutut.',
  cue: 'Condongkan badan dan tumpukan kedua telapak tangan di dekat lutut.',
}
const kneesUp = {
  short: 'Angkat lutut perlahan.',
  cue: 'Bertumpulah pada tangan dan jari kaki saat mengangkat kedua lutut.',
}
const extend = {
  short: 'Luruskan kaki perlahan.',
  cue: 'Pindahkan tumpuan ke kedua kaki. Lepaskan tangan dan bangkit perlahan.',
}
const down = [
  {
    at: 0.31,
    short: 'Bertakbir. Tekuk lutut pelan-pelan.',
    cue: 'Bertakbir sambil menekuk lutut. Condongkan badan dan ulurkan tangan.',
  },
  {
    at: 0.579,
    short: 'Letakkan kedua tangan di sajadah.',
    cue: 'Letakkan kedua telapak tangan di sajadah. Arahkan jari ke kiblat.',
  },
  {
    at: 0.708,
    short: 'Turunkan kedua lutut.',
    cue: 'Turunkan lutut perlahan. Ujung jari kaki tetap menumpu.',
  },
  forehead,
]
const downKnees = [
  {
    at: 0.307,
    short: 'Bertakbir. Tekuk lutut pelan-pelan.',
    cue: 'Bertakbir dan tekuk kedua lutut. Turunkan badan perlahan.',
  },
  {
    at: 0.544,
    short: 'Letakkan lutut di sajadah.',
    cue: 'Tumpukan kedua lutut di sajadah. Tangan belum menyentuh sajadah.',
  },
  {
    at: 0.724,
    short: 'Sekarang, letakkan kedua tangan.',
    cue: 'Letakkan kedua telapak tangan. Jari kaki tetap menumpu dan siku terangkat.',
  },
  forehead,
]
const direct = [
  {
    at: 0.133,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada dari sujud kedua.',
  },
  {
    at: 0.314,
    short: 'Angkat tangan dari sajadah.',
    cue: 'Pindahkan tumpuan ke lutut dan ujung kaki. Angkat kedua tangan.',
  },
  {
    at: 0.481,
    short: 'Bangkit perlahan.',
    cue: 'Angkat lutut dan bangkit langsung dengan bertumpu pada kedua kaki.',
  },
  {
    at: 0.691,
    short: 'Luruskan kaki dan badan.',
    cue: 'Turunkan kedua tumit. Luruskan kaki dan badan dengan tenang.',
  },
  fold,
]
const again = (surface: string) => [
  {
    at: 0.243,
    short: 'Bertakbir. Condongkan badan.',
    cue: 'Bertakbir sambil mencondongkan badan. Angkat kedua tangan dari ' + surface + '.',
  },
  {
    at: 0.569,
    short: 'Tumpukan tangan di sajadah.',
    cue: 'Letakkan telapak tangan di sajadah. Kedua lutut tetap menumpu.',
  },
  forehead,
]
const sit = (surface: string) => [
  {
    at: 0.196,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada. Tangan masih menumpu.',
  },
  {
    at: 0.504,
    short: 'Hamparkan kaki kiri.',
    cue: 'Tarik badan ke belakang. Hamparkan kaki kiri dan tegakkan kaki kanan.',
  },
  {
    at: 0.916,
    short: 'Duduk tenang. Kedua tangan di atas ' + surface + '.',
    cue:
      'Duduk tenang di atas kaki kiri. Letakkan kedua telapak di atas ' +
      surface +
      ' dengan jari rileks.',
  },
]
const restAndStand = [
  {
    at: 0.085,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada dari sujud kedua.',
  },
  {
    at: 0.35,
    short: 'Duduk sebentar.',
    cue: 'Duduk istirahat sejenak di atas kaki kiri. Kaki kanan tetap tegak.',
  },
  { at: 0.564, ...lean },
  { at: 0.643, ...kneesUp },
  { at: 0.769, ...extend },
  fold,
]
const third = [
  {
    at: finger.beforeRise,
    short: 'Bertakbir. Turunkan telunjuk.',
    cue: 'Usai tasyahud awal, turunkan telunjuk dan bertakbir untuk bangkit.',
  },
  { at: 0.275, ...lean },
  { at: 0.385, ...kneesUp },
  { at: 0.55, ...extend },
  {
    at: 0.761,
    short: 'Angkat tangan setinggi bahu.',
    cue: 'Saat berdiri untuk rakaat ketiga, angkat kedua tangan setinggi bahu.',
  },
  fold,
]
const thirdHigh = third.map((s) => ({
  ...s,
  short: s.short.replace('bahu', 'telinga'),
  cue: s.cue.replace('bahu', 'telinga'),
}))
const none: Part[] = []
const seatedPhases = { paha: sit('paha'), lutut: sit('lutut') }
const secondPhases = { paha: again('paha'), lutut: again('lutut') }
// Keep the timing arrays stable during playback, including the extra time
// spent making and releasing the optional gesture on the right.
function pointingPhases(surface: 'paha' | 'lutut', moving = false) {
  const [head, leg] = seatedPhases[surface]
  const [lean, support] = secondPhases[surface]
  const timing = moving ? repeatedDua : dua
  return {
    sit: [
      { ...head, at: 0.137 * timing.scale },
      { ...leg, at: 0.351 * timing.scale },
      {
        at: timing.seated,
        short: 'Kedua tangan di atas ' + surface + '.',
        cue: 'Duduk tenang. Letakkan kedua tangan di atas ' + surface + '.',
      },
      {
        at: moving ? timing.raised : timing.held,
        short: moving
          ? 'Angkat telunjuk kanan saat berdoa.'
          : 'Angkat telunjuk kanan. Tahan dengan tenang.',
        cue:
          'Lipat jari kanan yang lain. Angkat telunjuk kanan saat mulai berdoa.' +
          (moving ? '' : ' Tahan sampai doa selesai.'),
      },
      ...(moving
        ? [
            {
              at: repeatedDua.relax,
              short: 'Tekuk sedikit telunjuk kanan.',
              cue: 'Tekuk sedikit pangkal telunjuk kanan. Pergelangan tetap tenang.',
            },
            {
              at: timing.held,
              short: 'Angkat lagi saat mengulang doa.',
              cue: 'Angkat lagi saat mengulang “Rabbighfir lī”. Turunkan setelah doa selesai.',
            },
          ]
        : []),
    ],
    down: [
      {
        at: dua.open,
        short: 'Turunkan telunjuk. Buka tangan kanan.',
        cue: 'Turunkan telunjuk kanan setelah doa. Buka telapak sebelum bertumpu di sajadah.',
      },
      { ...lean, at: 0.379 },
      { ...support, at: 0.647 },
      forehead,
    ],
  }
}
const duaPhases = { paha: pointingPhases('paha'), lutut: pointingPhases('lutut') }
const repeatedPhases = { paha: pointingPhases('paha', true), lutut: pointingPhases('lutut', true) }
export function parts(m?: Motion, previous?: Motion, variant?: Variant): Part[] {
  if (pointsBetween(variant)) {
    const phases = (movesBetween(variant) ? repeatedPhases : duaPhases)[betweenSurface(variant)]
    if (m === 'duduk') return phases.sit
    if (m === 'sujud' && previous === 'duduk') return phases.down
  }
  if (m === 'sujud')
    return previous === 'duduk'
      ? secondPhases[betweenSurface(variant)]
      : onKnees(variant)
        ? downKnees
        : down
  if (m === 'duduk') return seatedPhases[betweenSurface(variant)]
  if (m === 'bangkit')
    return previous === 'tasyahud'
      ? atEars(variant)
        ? thirdHigh
        : third
      : variant === 'direct'
        ? direct
        : restAndStand
  return none
}
export function partAt(stages: Part[], p: number) {
  for (let i = 1; i < stages.length; i++) {
    if (p < (stages[i - 1].at + stages[i].at) / 2) return i - 1
  }
  return stages.length - 1
}

// A distinct set is needed when the same destination has a different start.
export function prayerFrames(m: Motion, previous?: Motion, variant?: Variant) {
  let key: string = m
  let times: number[]
  switch (m) {
    case 'takbir':
      times = [0, 0.174, 0.428, 0.666, 0.884]
      break
    case 'sedekap':
      times = [0, 0.5, 1]
      break
    case 'ruku':
      times = [0, 0.252, 0.566, 0.734, 0.91]
      break
    case 'itidal':
      times = [0, 0.245, 0.542, 0.754, 0.96, 1]
      break
    case 'sujud':
      if (previous !== 'duduk' && onKnees(variant)) {
        key = 'sujud-lutut'
        times = [0, 0.148, 0.232, 0.392, 0.458, 0.5, 0.617, 0.683, 0.795, 0.855]
        break
      }
      if (previous === 'duduk') key = 'sujud-kedua'
      if (previous === 'duduk' && pointsBetween(variant)) {
        times = [
          0,
          dua.lowered / 2,
          dua.lowered,
          0.103,
          0.141,
          0.285,
          0.467,
          0.55,
          0.605,
          0.718,
          0.797,
          0.85,
        ]
        break
      }
      times =
        previous === 'duduk'
          ? [0, 0.128, 0.35, 0.45, 0.518, 0.656, 0.752]
          : [0, 0.157, 0.4, 0.482, 0.535, 0.64, 0.808]
      break
    case 'duduk':
      times = pointsBetween(variant)
        ? [0, 0.071, 0.195, 0.261, 0.422, 0.494, 0.588, 0.615, 0.641, dua.ready, 0.72, dua.raised].map(
            (t) => t * duaTiming(variant).scale,
          )
        : [0, 0.102, 0.28, 0.375, 0.606, 0.71]
      if (movesBetween(variant)) {
        const { raised, relax, again } = repeatedDua
        times.push((raised + relax) / 2, (relax + again) / 2, again)
      }
      break
    case 'tasyahud':
    case 'akhir': {
      const late = laterIndex(variant)
      const start = liftStart(variant)
      if (late) key += '-illallah'
      times = [
        0,
        0.164,
        0.243,
        0.31,
        finger.seated,
        0.421,
        finger.ready,
        start,
        start + finger.lift / 2,
        start + finger.lift,
        0.783,
        finger.held,
      ]
      if (movingIndex(variant)) {
        key += '-gerak'
        if (!late) times.push(finger.firstDip, 0.69)
        times.push(finger.secondDip)
      }
      break
    }
    case 'bangkit':
      if (previous !== 'tasyahud' && variant === 'direct') {
        key = 'bangkit-langsung'
        times = [0, 0.071, 0.2, 0.257, 0.366, 0.408, 0.55, 0.62, 0.769, 0.852, 0.931]
        break
      }
      if (previous === 'tasyahud') key = 'bangkit-ketiga'
      times =
        previous === 'tasyahud'
          ? [0, 0.053, 0.161, 0.202, 0.334, 0.435, 0.484, 0.642, 0.851, 0.929]
          : [0, 0.049, 0.139, 0.195, 0.263, 0.451, 0.505, 0.608, 0.692, 0.735, 0.831, 0.898, 0.949]
      break
    case 'salam':
      if (previous === 'akhir') key = 'salam-akhir'
      if (delayedSalam(variant)) {
        key += '-kedua'
        times = [0, 0.24, 0.423, 0.57, 0.68, 0.79, finger.afterSalam, 0.946, 1]
      } else times = [0, 0.056, finger.beforeSalam, 0.24, 0.423, 0.57, 0.68, 0.79, 0.925]
      break
    default:
      return
  }
  if (atEars(variant)) key += '-telinga'
  if (betweenSurface(variant) === 'lutut') key += '-tangan-lutut'
  if (pointsBetween(variant)) key += '-telunjuk'
  if (movesBetween(variant)) key += '-gerak-doa'
  if (hasFist(variant)) key += '-genggam'
  if (cupsKnee(variant)) key += '-lutut-kiri'
  if (restsOnRightKnee(variant)) key += '-lutut-kanan'
  if (afterFold(variant)) {
    key += '-sedekap'
    if (m === 'sujud') times.push(0.093)
  }
  times.push(...parts(m, previous, variant).map((s) => s.at))
  times = [...new Set(times)].sort((a, b) => a - b)
  // The same ordered views drive the image generator and the offline player.
  const angles = !!handDetail(m)
  const feet = !!footDetail(m)
  const views: { close?: boolean; angle?: boolean; feet?: boolean; gaze?: boolean }[] = [{}]
  if (angles) views.push({ close: true }, { angle: true }, { angle: true, close: true })
  else if (m === 'salam' || m === 'bangkit') views.push({ angle: true })
  if (feet) views.push({ feet: true }, { feet: true, angle: true })
  if (gazeDetail(m)) views.push({ gaze: true }, { gaze: true, angle: true })
  if (m === 'salam' || (m === 'bangkit' && previous === 'tasyahud'))
    views.push({ close: true }, { close: true, angle: true })
  return { key, times, angles, feet, views }
}
export function nearestFrame(times: number[], t: number) {
  const i = times.findIndex((n, j) => j > 0 && (times[j - 1] + n) / 2 > t)
  return i < 0 ? times.length - 1 : i - 1
}
