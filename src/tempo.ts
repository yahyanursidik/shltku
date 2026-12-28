import type { Motion } from './gerak.ts'
import { type Step, type Level, paudCue } from './materi.ts'
import { handCue, handPhase, partAt, parts, nearestFrame, prayerFrames, salamSide } from './isyarat.ts'
import { indexCue, indexPhase, leftCue, rightCue, finger } from './telunjuk.ts'
import { restsOnRightKnee, cupsKnee, delayedSalam } from './variasi.ts'
import { rinseCue, rinseFrames, footChangeCue, washBridge } from './sela.ts'
import { wipePhase, wipeView, wipeViews, wipeCue } from './usap.ts'

// These are reading times in the player, independent of the duration of worship.
export function readingTime(level: Level, text: string) {
  const words = text.trim().split(/\s+/).length
  const [base, perWord] = level === 'PAUD' ? [3200, 430] : level === 'SD 1–3' ? [2700, 375] : [2200, 310]
  return Math.max(base, words * perWord)
}

export function lessonGuide(
  step: Step,
  previous: Motion | undefined,
  level: Level,
  simulation: boolean,
  finalSeat: boolean,
  afterSalam: boolean,
  discrete: boolean,
) {
  const { motion: m, variant: v } = step
  const paud = level === 'PAUD'
  const stages = parts(m, previous, v)
  const wash = rinseFrames(m, true)
  const frames = discrete ? (wash ?? prayerFrames(m, previous, v)) : undefined
  const samples =
    (m === 'siku' || m === 'kaki' ? 6 : ['tangan', 'mulut', 'wajah'].includes(m) ? 3 : 1) * 3
  function pose(t: number) {
    if (!discrete) return t
    const join = !wash && washBridge(m, t)
    if (join) return join.progress
    if (m === 'usap') return wipeViews[wipeView(t)]
    if (frames) return frames.times[nearestFrame(frames.times, t)]
    return Math.min(1, Math.round(t * samples) / samples)
  }
  const base = paud ? paudCue(step) : step.cue
  function instruction(t: number) {
    const p = pose(t)
    if (stages.length) {
      const stage = stages[partAt(stages, p)]
      return paud ? stage.short : stage.cue
    }
    if (paud && m === 'ruku') {
      const phase = handPhase(m, p)
      if (phase === 1) return 'Bungkukkan badan ke arah lutut.'
      if (phase === 2) return 'Pegang lutut dengan punggung lurus.'
    }
    if (m === 'tasyahud' || m === 'akhir') {
      const phase = indexPhase(p, v)
      if (paud && !phase) {
        if (p < 0.235) return 'Bertakbir sambil duduk.'
        if (p < 0.3) return leftCue(cupsKnee(v), true)
        return rightCue(restsOnRightKnee(v))
      }
      if (phase === 4) {
        if (!finalSeat) return 'Tahan telunjuk sampai hendak berdiri.'
        if (paud)
          return afterSalam
            ? 'Tahan telunjuk sampai selesai salam kedua.'
            : 'Tahan telunjuk hingga menjelang salam pertama.'
        return (
          'Baca shalawat dan doa. ' +
          (afterSalam
            ? 'Telunjuk tetap terangkat sampai salam kedua selesai.'
            : 'Telunjuk tetap terangkat sampai menjelang salam pertama.')
        )
      }
      return indexCue(phase, paud, v, finalSeat, afterSalam)
    }
    if (m === 'salam' && paud) {
      if (delayedSalam(v) && p >= finger.afterSalam) return 'Turunkan telunjuk kanan.'
      if (!delayedSalam(v) && p < finger.beforeSalam) return 'Turunkan telunjuk kanan.'
      return salamSide(p) === 2 ? 'Ucapkan salam ke kiri.' : 'Ucapkan salam ke kanan.'
    }
    if (m === 'tegak') {
      if (paud)
        return t < 0.3
          ? simulation
            ? 'Rapikan mukena.'
            : 'Rapikan pakaian.'
          : t < 0.6
            ? 'Hadap kiblat.'
            : 'Niatkan shalat dalam hati.'
      if (simulation)
        return 'Pastikan sudah masuk waktu dan sudah bersuci. Rapikan mukena hingga kaki tertutup. Hadap kiblat dan niatkan shalat dalam hati.'
    }
    if (m === 'siap') {
      if (paud)
        return simulation && t < 0.2
          ? 'Pilih tempat tertutup.'
          : t < 0.42
            ? 'Niatkan wudhu karena Allah.'
            : t < 0.7
              ? 'Baca Bismillāh.'
              : 'Buka sedikit kerannya.'
      if (simulation)
        return 'Pilih tempat tertutup. Niatkan wudhu karena Allah, baca Bismillāh, lalu buka sedikit kerannya.'
    }
    if (m === 'tutup' && paud)
      return t < 0.52 ? 'Tutup keran.' : 'Baca syahadat bersama guru di tempat kering.'
    if (m === 'mulut' && paud)
      return (t * 3) % 1 < 0.6 && t < 1
        ? 'Berkumurlah pelan bersama pendamping.'
        : 'Bersihkan hidung bersama pendamping.'
    if (m === 'siku' && paud) return 'Basuh tangan ' + (t < 0.5 ? 'kanan' : 'kiri') + ' sampai siku.'
    if (m === 'usap') {
      const part = wipePhase(t)
      if (simulation && part === 1) return 'Usap kepala langsung dari depan ke belakang.'
      return wipeCue(part, paud)
    }
    if (m === 'kaki') {
      const change = footChangeCue(p, paud, false)
      if (change) return change
      if (simulation && Math.min(5, Math.floor(p * 6)) % 3 === 0)
        return 'Basuh kulit kaki ' + (p < 0.5 ? 'kanan' : 'kiri') + ' sampai mata kaki.'
    }
    return rinseCue(m, p, paud) || handCue(m, handPhase(m, p), paud, v) || base
  }
  // Locate changes in the actual captions, including the nearest still frame.
  // Probe at a finer interval than the shortest teaching pose, then bisect the
  // boundary. Each interval has its own speed. No caption runs ahead of the rig.
  const intervals = [{ start: 0, end: 1, text: instruction(0), speed: 1 }]
  const duration = step.seconds * 1000
  const resolution = Math.ceil(duration / 16)
  for (let i = 1; i <= resolution; i++) {
    const prev = intervals[intervals.length - 1]
    const text = instruction(i / resolution)
    if (prev.text === text) continue
    let lo = (i - 1) / resolution,
      hi = i / resolution
    for (let n = 0; n < 20; n++) {
      const mid = (lo + hi) / 2
      if (instruction(mid) === prev.text) lo = mid
      else hi = mid
    }
    prev.end = hi
    intervals.push({ start: hi, end: 1, text, speed: 1 })
  }
  for (const part of intervals) {
    part.speed = Math.min(1, ((part.end - part.start) * duration) / readingTime(level, part.text))
  }
  const at = (p: number) => intervals.findLastIndex((s) => s.start <= p)
  function advance(elapsed: number, delta: number) {
    const p = elapsed / duration
    const part = intervals[at(p)]
    return Math.min(duration, part.end * duration + 1e-7, elapsed + delta * part.speed)
  }
  return { intervals, at, advance, pose }
}
