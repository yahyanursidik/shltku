import {
  betweenLeftPose,
  betweenLeftKey,
  betweenSurface,
  cupsKnee,
  restsOnRightKnee,
  hasFist,
  laterIndex,
  movingIndex,
  movesBetween,
  pointsBetween,
  ringBetween,
  type Variant,
} from './variasi.ts'

// Extra time for the optional gesture, separate from tasyahud. The camera and
// body keep the original speed on the way up and on the way back down.
export const dua = {
  seconds: 6.6,
  scale: 1,
  seated: 0.56,
  ready: 0.67,
  raised: 0.77,
  held: 0.916,
  lowered: 0.067,
  open: 0.18,
}
// Keep the first lift at the same elapsed time. Allow a pause and a gentle
// second indication for the repeated supplication in the teaching example.
const longer = 8.6
const scale = dua.seconds / longer
export const repeatedDua = {
  ...dua,
  seconds: longer,
  scale,
  seated: dua.seated * scale,
  ready: dua.ready * scale,
  raised: dua.raised * scale,
  relax: 0.74,
  again: 0.831,
}
export const duaTiming = (v?: Variant) => (movesBetween(v) ? repeatedDua : dua)
export function bodyProgress(m: string, p: number, v?: Variant) {
  if (!pointsBetween(v)) return p
  if (m === 'duduk') return Math.min(1, (p * 0.805) / duaTiming(v).seated)
  if (m === 'sujud') return Math.max(0, (p - dua.open) / (1 - dua.open))
  return p
}

// Relative times for the teaching clip. Recitation speed is up to the learner.
export const finger = {
  seated: 0.38,
  ready: 0.465,
  first: 0.48,
  late: 0.7,
  lift: 0.076,
  firstDip: 0.622,
  secondDip: 0.86,
  held: 0.94,
  beforeRise: 0.105,
  beforeSalam: 0.112,
  afterSalam: 0.892,
}
export const liftStart = (v?: Variant) => (laterIndex(v) ? finger.late : finger.first)
export const liftPhrase = (late: boolean) => (late ? 'illallāh' : 'At-taḥiyyātu')
export const leftCue = (knee: boolean, short = false) =>
  knee
    ? 'Pegang lutut kiri dengan lembut.' + (short ? '' : ' Biarkan jari mengikuti lengkung lutut.')
    : 'Letakkan tangan kiri di atas paha kiri.' + (short ? '' : ' Buka telapak dan rilekskan jari.')
export function betweenLeftCue(v?: Variant, short = false) {
  const pose = betweenLeftPose(v)
  if (pose === 'thigh')
    return (
      'Letakkan tangan kiri di atas paha kiri, dekat lutut.' +
      (short ? '' : ' Buka telapak dan rilekskan jari.')
    )
  return pose === 'open'
    ? 'Letakkan telapak kiri di atas lutut kiri.' + (short ? '' : ' Rilekskan jari.')
    : leftCue(true, short)
}
export function betweenRightCue(v?: Variant, short = false) {
  const placement =
    betweenSurface(v) === 'lutut'
      ? rightCue(true)
      : 'Letakkan tangan kanan di atas paha kanan, dekat lutut.'
  if (short) return placement
  return (
    placement +
    ' ' +
    (pointsBetween(v)
      ? duaGripCue(ringBetween(v), true) + ' Angkat telunjuk saat berdoa.'
      : 'Buka telapak dan rilekskan jari.')
  )
}
export function betweenCue(v?: Variant) {
  const surface = betweenSurface(v)
  if (betweenLeftKey(v)) return betweenRightCue(v, true) + ' ' + betweenLeftCue(v, true)
  return surface === 'paha' ? 'Kedua tangan di atas paha, dekat lutut.' : 'Kedua tangan di atas lutut.'
}
export const rightCue = (knee: boolean) =>
  knee ? 'Letakkan tangan kanan di atas lutut kanan.' : 'Letakkan tangan kanan di atas paha kanan.'
export const gripCue = (clench: boolean) =>
  clench
    ? 'Genggam semua jari kanan kecuali telunjuk.'
    : 'Buat lingkaran dengan ibu jari dan jari tengah kanan.'
export const lowerWhen = (last: boolean, after: boolean) =>
  !last
    ? 'saat hendak berdiri untuk rakaat ketiga'
    : after
      ? 'setelah salam kedua'
      : 'sebelum salam pertama'

export function indexPhase(p: number, v?: Variant) {
  const start = liftStart(v)
  if (p < finger.seated) return 0
  if (p < start) return 1
  if (p < start + finger.lift) return 2
  if (p < finger.held) return 3
  return 4
}
export function indexCue(
  phase: number,
  paud: boolean,
  v: Variant | undefined,
  last: boolean,
  after: boolean,
) {
  const phrase = '“' + liftPhrase(laterIndex(v)) + '”'
  if (!phase)
    return 'Bertakbir lalu duduk. ' + leftCue(cupsKnee(v), true) + ' ' + rightCue(restsOnRightKnee(v))
  if (phase === 1) return gripCue(hasFist(v)) + (laterIndex(v) ? ' Tunggu sampai “illallāh”.' : '')
  if (phase <= 2) return 'Angkat telunjuk kanan saat membaca ' + phrase + '.'
  if (phase === 3) {
    if (movingIndex(v))
      return paud
        ? 'Gerakkan telunjuk pelan saat berdoa.'
        : 'Saat berdoa, gerakkan telunjuk kanan perlahan. Pergelangan tetap tenang.'
    return paud
      ? 'Tahan telunjuk kanan dengan tenang.'
      : 'Tahan telunjuk kanan mengarah ke kiblat. Pergelangan tetap tenang.'
  }
  return 'Turunkan telunjuk ' + lowerWhen(last, after) + '.'
}

// Each action can be replayed from the close view without advancing the lesson.
export function duaClips(variant?: Variant) {
  const { seated, ready, raised, held } = duaTiming(variant)
  return [
    { label: 'Bentuk', start: seated, end: ready },
    { label: 'Angkat', start: ready, end: raised },
    { label: movesBetween(variant) ? 'Gerakkan' : 'Tahan', start: raised, end: held },
    { label: 'Turunkan', nextStep: true, start: 0, end: dua.open },
  ]
}
export function duaGripCue(ring: boolean, short = false) {
  if (ring)
    return short
      ? 'Lingkarkan ibu jari dan jari tengah kanan.'
      : 'Lipat jari manis dan kelingking. Pertemukan ujung ibu jari dan jari tengah kanan membentuk lingkaran.'
  return short
    ? 'Genggam jari kanan selain telunjuk.'
    : 'Genggam semua jari kanan kecuali telunjuk. Letakkan ibu jari pada jari tengah.'
}
export function duaClipCue(part: number, v: Variant | undefined, paud: boolean) {
  if (part === 0) return duaGripCue(ringBetween(v), paud)
  if (part === 1) return 'Angkat telunjuk kanan saat mulai membaca “Rabbighfir lī”.'
  if (part === 2)
    return movesBetween(v)
      ? paud
        ? 'Gerakkan telunjuk pelan saat mengulang doa.'
        : 'Tekuk sedikit lalu angkat lagi saat mengulang doa. Pergelangan tetap tenang.'
      : 'Tahan telunjuk kanan dengan tenang sampai doa selesai.'
  return paud
    ? 'Selesai berdoa, turunkan telunjuk. Buka tangan kanan.'
    : 'Turunkan telunjuk kanan setelah doa. Buka telapak sebelum bertumpu untuk sujud kedua.'
}
export function fingerClips(variant: Variant | undefined, last: boolean, after: boolean) {
  const start = liftStart(variant)
  return [
    { label: 'Bentuk', start: finger.seated, end: finger.ready },
    { label: 'Angkat', start: start - 0.032, end: start + finger.lift },
    { label: movingIndex(variant) ? 'Gerakkan' : 'Tahan', start: 0.783, end: finger.held },
    {
      label: 'Turunkan',
      nextStep: true,
      start: last && after ? 0.805 : 0,
      end: last ? (after ? 1 : finger.beforeSalam) : finger.beforeRise,
    },
  ]
}
