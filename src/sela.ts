import type { Motion } from './gerak.ts'

// Times are fractions of a complete W02 or W07 demonstration. The middle
// rinse on each foot gives the little finger time to visit all four gaps.
export const toeContacts = [0.2, 1.4 / 6, 1.6 / 6, 0.3]
export const fingerContact = 0.5
export const handRinse = { start: 0.388, stop: 0.532 }
export const footChange = { start: 0.412, stop: 0.588 }

export function footChangeCue(p: number, paud: boolean, replay: boolean) {
  if (replay && p < footChange.stop) {
    if (p < 0.491) return 'Turunkan kaki kanan perlahan.'
    if (p <= 0.509) return 'Kedua kaki menapak.'
    return 'Angkat kaki kiri perlahan.'
  }
  if (p < 0.445 || p > 0.555) return ''
  return paud
    ? 'Turunkan kaki kanan. Lalu angkat kaki kiri.'
    : 'Tapakkan kaki kanan sebelum mengangkat kaki kiri.'
}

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
// Wide transfer shots have independent names so existing close-ups keep
// their indices. Both examples use the same transfer times.
function bridge(motion: Motion, start: number, end: number, intervals: number) {
  const frames = Array.from({ length: intervals + 1 }, (_, i) => ({
    motion,
    progress: i === intervals ? end : start + ((end - start) * i) / intervals,
    file: 'alih-' + motion + '-' + Math.round(start * 1000) + '-' + i,
  }))
  return { motion, start, end, frames }
}

export const washBridges = [
  bridge('siap', 0, 1, 16),
  bridge('tangan', 0, 0.1, 3),
  bridge('mulut', 0, 0.095, 3),
  bridge('mulut', 0.9, 1, 3),
  bridge('wajah', 0, 0.104, 3),
  bridge('wajah', 0.896, 1, 3),
  bridge('siku', 0, 0.046, 3),
  // Catch the free hand lifting clear of the other sleeve before it
  // crosses the cuff on the way back to the tap.
  bridge('siku', 0.452, 0.548, 20),
  bridge('siku', 0.95, 1, 11),
  bridge('usap', 0, 0.145, 5),
  bridge('usap', 0.894, 1, 4),
  bridge('kaki', 0, 0.079, 6),
  bridge('kaki', footChange.start, footChange.stop, 14),
  bridge('kaki', 0.921, 1, 6),
  bridge('tutup', 0, 1, 16),
]

export function washBridge(motion: Motion, p: number) {
  const bridge = washBridges.find((b) => b.motion === motion && p >= b.start && p <= b.end)
  if (!bridge) return
  const { frames, start, end } = bridge
  return frames[Math.round(((p - start) / (end - start)) * (frames.length - 1))]
}

// Snap against a single sorted timeline. Otherwise the next nearest
// standard image can precede the last pose of a transfer.
function withBridges(m: Motion, times: number[]) {
  const joins = washBridges.filter((b) => b.motion === m).flatMap((b) => b.frames.map((f) => f.progress))
  return [...times.filter((p) => !washBridge(m, p)), ...joins].sort((a, b) => a - b)
}
const fullHands = withBridges('tangan', handTimes)
const fullFeet = withBridges('kaki', bothFeet)

export function rinseFrames(m: Motion, transfers = false) {
  if (m === 'tangan') return { key: m, times: transfers ? fullHands : handTimes, views }
  if (m === 'kaki') return { key: m, times: transfers ? fullFeet : bothFeet, views }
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
