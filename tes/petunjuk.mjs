import { handCue, handPhase, parts, partAt } from '../src/isyarat.ts'
import { indexCue, indexPhase } from '../src/telunjuk.ts'

// Captions in the comparison video and the offline sheet follow the player.
export function caption(m, prev, p, variant, paud) {
  const stages = parts(m, prev, variant)
  const stage = stages[partAt(stages, p)]
  if (stage) return paud ? stage.short : stage.cue
  if (m === 'tasyahud' || m === 'akhir') {
    const phase = indexPhase(p, variant)
    if (phase === 4)
      return m === 'akhir'
        ? 'Baca shalawat dan doa. Telunjuk tetap terangkat sampai menjelang salam pertama.'
        : 'Telunjuk tetap terangkat sampai hendak berdiri.'
    return indexCue(phase, paud, variant, m === 'akhir', false)
  }
  return handCue(m, handPhase(m, p), paud, variant)
}
