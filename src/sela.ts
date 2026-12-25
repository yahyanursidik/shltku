import type { Motion } from './gerak.ts'

// Times are fractions of a complete W02 or W07 demonstration. The middle
// rinse on each foot gives the little finger time to visit all four gaps.
export const toeContacts = [0.2, 1.4 / 6, 1.6 / 6, 0.3]
export const fingerContact = 0.5
export const handRinse = { start: 0.388, stop: 0.532 }
export function toeRinse(left: boolean) {
  const offset = left ? 0.5 : 0
  return { start: 0.174 + offset, stop: 0.303 + offset }
}
const handTimes = [
  0,
  0.106,
  0.16,
  0.216,
  0.306,
  handRinse.start,
  0.442,
  0.477,
  fingerContact,
  handRinse.stop,
  0.585,
  0.64,
  0.714,
  0.812,
  0.892,
  1,
]
const footTimes = [
  0,
  0.065,
  0.116,
  toeRinse(false).start,
  ...toeContacts.flatMap((p, i) => (i < 3 ? [p, p + 1 / 60] : [p])),
  toeRinse(false).stop,
  0.354,
  0.41,
  0.474,
]
const bothFeet = [...footTimes, ...footTimes.map((t) => t + 0.5), 1]
const views: { close?: boolean; angle?: boolean; feet?: boolean; gaze?: boolean }[] = [
  {},
  { close: true },
  { angle: true },
  { close: true, angle: true },
]
export function rinseFrames(m: Motion) {
  if (m === 'tangan' || m === 'kaki')
    return { key: m, times: m === 'tangan' ? handTimes : bothFeet, views }
}
export function rinseCue(m: Motion, p: number, paud: boolean) {
  if (m === 'tangan') {
    const t = (p * 3) % 1
    if (p > 0.09 && p < 0.916 && t > 0.316 && t < 0.73)
      return paud
        ? 'Selipkan jari. Gosok pelan-pelan.'
        : 'Selipkan jari kedua tangan. Gosok perlahan agar air masuk ke sela jari.'
    return paud ? 'Basuh tangan sampai pergelangan.' : 'Basuh telapak, punggung tangan dan pergelangan.'
  }
  if (m === 'kaki') {
    const t = p % 0.5,
      side = p < 0.5 ? 'kanan' : 'kiri'
    if (t >= 0.163 && t <= 0.332)
      return paud
        ? 'Bersihkan sela jari kaki ' + side + ' dengan kelingking.'
        : 'Gunakan kelingking untuk membasuh tiap sela jari kaki ' + side + '.'
    return 'Basuh kaki ' + side + ' sampai mata kaki. Basuh juga tumit.'
  }
}
