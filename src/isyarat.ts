import type { Motion, Variant } from './gerak.ts'
import {
  atEars,
  afterFold,
  betweenSurface,
  betweenLeftPose,
  betweenLeftKey,
  pointsBetween,
  ringBetween,
  movesBetween,
  onKnees,
  movingIndex,
  laterIndex,
  delayedSalam,
  hasFist,
  cupsKnee,
  restsOnRightKnee,
} from './variasi.ts'
import { finger, liftStart, dua, duaTiming, repeatedDua, duaGripCue, betweenCue } from './telunjuk.ts'
export const salamTiming = { start: 0.117, right: 0.371, release: 0.48, left: 0.88 }

// The opposite hand is visible at the edge of some close-ups. Keep its
// placement, but share frames if only the timing of the gesture differs.
export const leftTimes = [0.256, 0.268, 0.28, 0.294, 0.309, 0.322, 0.337, 0.351, finger.seated]
// Both hands settle together. Scale the time axis, keeping the same
// placement frames even when the optional gesture adds time for prayer.
const placementTimes = [
  0.51, 0.54, 0.57, 0.597, 0.62, 0.645, 0.67, 0.695, 0.72, 0.742, 0.757, 0.777, 0.805,
]
function seatedPlacement(side: 'kiri' | 'kanan', v?: Variant) {
  const { seated, ready, raised } = duaTiming(v)
  const end = pointsBetween(v) ? seated : 0.805
  const times = placementTimes.map((t) => (t / 0.805) * end)
  const left = ({ open: 'terbuka', cup: 'pegang', thigh: 'paha' } as const)[betweenLeftPose(v)]
  let key = 'duduk-detail-' + side + '-' + betweenSurface(v) + '-' + left
  if (side === 'kanan' && pointsBetween(v)) {
    key += ringBetween(v) ? '-lingkaran' : '-genggam'
    // End with the first lift, before any repeated movement.
    for (const f of [0.2, 0.4, 0.6, 0.8]) times.push(seated + (ready - seated) * f)
    times.push(ready, (ready + raised) / 2, raised)
  }
  return { key, times, views: [{ angle: false }, { angle: true }] }
}
export function leftFrames(m: Motion, variant?: Variant) {
  if (m === 'duduk') return seatedPlacement('kiri', variant)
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
  if (m === 'duduk') return seatedPlacement('kanan', variant)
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
// Fractions of the movement, shared with the rig. The pauses below are
// playback choices for a lesson, not prescribed durations of worship.
export const prayerTiming = {
  takbir: { lower: 0.502, end: 0.86 },
  ruku: { lower: 0.293, end: 0.836 },
  itidal: { lower: 0.609, end: 0.932 },
  handsFirst: 0.887,
  kneesFirst: 0.906,
  second: 0.812,
  sit: 0.805,
  release: 0.353,
  rest: { start: 0.392, end: 0.886 },
  third: { start: 0.042, end: 0.71 },
}
export function stillnessAt(m: Motion, previous?: Motion, variant?: Variant) {
  if (m === 'ruku' || m === 'itidal') return prayerTiming[m].end
  if (m === 'duduk') return pointsBetween(variant) ? duaTiming(variant).seated : prayerTiming.sit
  if (m === 'sujud') {
    if (previous !== 'duduk') return onKnees(variant) ? prayerTiming.kneesFirst : prayerTiming.handsFirst
    const start = pointsBetween(variant) ? dua.open : 0
    return start + (1 - start) * prayerTiming.second
  }
}
export function lessonPause(m: Motion, paud: boolean) {
  if (stillnessAt(m) === undefined) return 2300
  return paud ? 3500 : 3000
}
export function stillnessCue(m: Motion, paud: boolean) {
  const calm = paud ? 'Tenang sejenak. ' : 'Tenang sejenak (tumakninah). '
  switch (m) {
    case 'ruku':
      return calm + 'Baca doa rukuk.'
    case 'itidal':
      return calm + 'Baca tahmid sambil berdiri tegak.'
    case 'sujud':
      return calm + 'Baca doa sujud.'
    case 'duduk':
      return calm + 'Mohon ampun kepada Allah.'
  }
}
export function handPhase(m: Motion, p: number) {
  if (m !== 'takbir' && m !== 'ruku' && m !== 'itidal') return 0
  const { lower, end } = prayerTiming[m]
  return p <= lower ? 0 : p < end ? 1 : 2
}
export function handCue(m: Motion, phase: number, paud: boolean, variant?: Variant) {
  const height = atEars(variant) ? 'telinga' : 'bahu'
  if (m === 'itidal') {
    if (!phase) return 'Bangkit dari rukuk. Angkat kedua tangan sejajar ' + height + '.'
    if (phase === 1)
      return afterFold(variant)
        ? 'Turunkan tangan perlahan untuk bersedekap.'
        : 'Turunkan kedua tangan perlahan ke samping badan.'
    if (afterFold(variant))
      return paud
        ? 'Berdiri tenang dan bersedekap.'
        : 'Berdiri tegak dan tenang. Letakkan tangan kanan di atas pergelangan kiri.'
    return paud
      ? 'Berdiri tenang. Tangan di samping badan.'
      : 'Berdiri tegak dan tenang. Luruskan kedua tangan dengan rileks di samping badan.'
  }
  if (m === 'takbir') {
    if (phase === 1) return 'Turunkan kedua tangan perlahan untuk bersedekap.'
    if (phase === 2) return 'Letakkan tangan kanan di atas pergelangan tangan kiri.'
    return paud
      ? 'Angkat tangan sejajar ' + height + '. Ucapkan “Allāhu akbar”.'
      : 'Angkat tangan sejajar ' + height + ' sambil bertakbir. Telapak menghadap kiblat.'
  }
  if (m === 'ruku') {
    if (phase === 1) return 'Bungkukkan badan perlahan. Arahkan kedua tangan ke lutut.'
    return phase
      ? paud
        ? 'Pegang lutut. Luruskan punggung. Tenang sejenak.'
        : 'Pegang lutut dengan jari terbuka. Sejajarkan kepala dan punggung. Tenang sejenak.'
      : 'Bertakbir. Angkat kedua tangan sejajar ' + height + '.'
  }
}

// Each landmark is an actual pose in the continuous animation. Keep the
// slower player, manual review and stills on the same positions.
// "at" is the pose selected manually. "from" is the contact or release
// that starts its instruction during playback, which may be much earlier.
type Part = { at: number; from?: number; short: string; cue: string }
const forehead = (prev: Motion, variant?: Variant) => ({
  at: 0.952,
  from: stillnessAt('sujud', prev, variant),
  short: 'Dahi dan hidung di sajadah. Tenang sejenak.',
  cue: 'Dahi dan hidung menyentuh sajadah. Kedua siku terangkat. Tenang sejenak.',
})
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
  short: 'Angkat tangan. Berdiri perlahan.',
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
    short: 'Turunkan lutut, lalu dahi dan hidung.',
    cue: 'Turunkan lutut, lalu dekatkan dahi dan hidung ke sajadah. Jari kaki tetap menumpu.',
  },
  forehead('itidal'),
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
    short: 'Letakkan tangan, lalu turunkan kepala.',
    cue: 'Letakkan kedua telapak tangan, lalu turunkan kepala. Jari kaki tetap menumpu dan siku terangkat.',
  },
  forehead('itidal', 'knees'),
]
const direct = [
  {
    at: 0.133,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada dari sujud kedua.',
  },
  {
    at: 0.314,
    from: 0.201,
    short: 'Angkat tangan dari sajadah.',
    cue: 'Pindahkan tumpuan ke lutut dan ujung kaki. Angkat kedua tangan.',
  },
  {
    at: 0.481,
    from: 0.382,
    short: 'Bangkit perlahan.',
    cue: 'Angkat lutut dan bangkit langsung dengan bertumpu pada kedua kaki.',
  },
  {
    at: 0.691,
    from: 0.65,
    short: 'Luruskan kaki dan badan.',
    cue: 'Turunkan kedua tumit. Luruskan kaki dan badan dengan tenang.',
  },
  { ...fold, from: 0.881 },
]
const again = (v?: Variant) => [
  {
    at: 0.243,
    short: 'Bertakbir. Condongkan badan.',
    cue:
      'Bertakbir sambil mencondongkan badan. ' +
      (betweenLeftPose(v) === 'cup'
        ? 'Lepaskan lutut kiri dan angkat kedua tangan.'
        : betweenLeftKey(v)
          ? betweenSurface(v) === 'paha'
            ? 'Angkat tangan kanan dari paha dan tangan kiri dari lutut.'
            : 'Angkat tangan kiri dari paha dan tangan kanan dari lutut.'
          : 'Angkat kedua tangan dari ' + betweenSurface(v) + '.'),
  },
  {
    at: 0.569,
    short: 'Tumpukan tangan, lalu turunkan kepala.',
    cue: 'Letakkan telapak tangan di sajadah, lalu turunkan kepala. Kedua lutut tetap menumpu.',
  },
  forehead('duduk', v),
]
const sit = (v?: Variant) => [
  {
    at: 0.196,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada. Tangan masih menumpu.',
  },
  {
    at: 0.504,
    from: prayerTiming.sit * prayerTiming.release,
    short: 'Hamparkan kaki kiri.',
    cue: 'Tarik badan ke belakang. Hamparkan kaki kiri dan tegakkan kaki kanan.',
  },
  {
    at: 0.916,
    from: prayerTiming.sit,
    short: 'Duduk tenang. ' + betweenCue(v),
    cue: 'Duduk tenang di atas kaki kiri. ' + betweenCue(v) + ' Rilekskan jari.',
  },
]
// The knees start to lift at 0.438 of the rise. The palms unload at
// 0.558 of the retimed path (just under 0.558 of the original interval).
function riseParts(third: boolean) {
  const { start, end } = third ? prayerTiming.third : prayerTiming.rest
  const atStage = (t: number) => start + (end - start) * t
  return [
    { at: third ? 0.275 : 0.564, from: third ? atStage(0.12) : start, ...lean },
    { at: third ? 0.385 : 0.643, from: atStage(0.438), ...kneesUp },
    { at: third ? 0.55 : 0.769, from: atStage(0.557), ...extend },
  ]
}
const restAndStand = [
  {
    at: 0.085,
    short: 'Bertakbir. Angkat kepala.',
    cue: 'Bertakbir sambil mengangkat kepala dan dada dari sujud kedua.',
  },
  {
    at: 0.35,
    from: 0.316,
    short: 'Duduk sebentar.',
    cue: 'Duduk istirahat sejenak di atas kaki kiri. Kaki kanan tetap tegak.',
  },
  ...riseParts(false),
  { ...fold, from: prayerTiming.rest.end },
]
const third = [
  {
    at: finger.beforeRise,
    short: 'Bertakbir. Turunkan telunjuk.',
    cue: 'Usai tasyahud awal, turunkan telunjuk dan bertakbir untuk bangkit.',
  },
  ...riseParts(true),
  {
    at: 0.761,
    short: 'Angkat tangan setinggi bahu.',
    cue: 'Saat berdiri untuk rakaat ketiga, angkat kedua tangan setinggi bahu.',
  },
  { ...fold, from: 0.79 },
]
const thirdHigh = third.map((s) => ({
  ...s,
  short: s.short.replace('bahu', 'telinga'),
  cue: s.cue.replace('bahu', 'telinga'),
}))
const none: Part[] = []
// Keep the timing arrays stable during playback, including the extra time
// spent making and releasing the optional gesture on the right.
function betweenPhases(v?: Variant) {
  const seated = sit(v)
  const second = again(v)
  if (!pointsBetween(v)) return { sit: seated, down: second }
  const moving = movesBetween(v)
  const ring = ringBetween(v)
  const [head, leg] = seated
  const [lean, support] = second
  const timing = moving ? repeatedDua : dua
  return {
    sit: [
      { ...head, at: 0.137 * timing.scale },
      { ...leg, at: 0.351 * timing.scale, from: timing.seated * prayerTiming.release },
      {
        at: timing.seated,
        from: timing.seated,
        short: betweenCue(v),
        cue: 'Duduk tenang. ' + betweenCue(v),
      },
      {
        at: moving ? timing.raised : timing.held,
        short:
          duaGripCue(ring, true) +
          (moving
            ? ' Angkat telunjuk kanan saat berdoa.'
            : ' Angkat telunjuk kanan. Tahan dengan tenang.'),
        cue:
          duaGripCue(ring, true) +
          ' Angkat telunjuk kanan saat mulai berdoa.' +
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
      forehead('duduk', v),
    ],
  }
}
const duaPhases = new Map<Variant | undefined, ReturnType<typeof betweenPhases>>()
export function parts(m?: Motion, previous?: Motion, variant?: Variant): Part[] {
  if (m === 'duduk' || (m === 'sujud' && previous === 'duduk')) {
    let phases = duaPhases.get(variant)
    if (!phases) {
      phases = betweenPhases(variant)
      duaPhases.set(variant, phases)
    }
    return m === 'duduk' ? phases.sit : phases.down
  }
  if (m === 'sujud') return onKnees(variant) ? downKnees : down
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
    if (p < (stages[i].from ?? (stages[i - 1].at + stages[i].at) / 2)) return i - 1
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
  key += betweenLeftKey(variant)
  if (pointsBetween(variant)) key += '-telunjuk'
  if (ringBetween(variant)) key += '-lingkaran'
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
