import type { Example } from './state'
import { asset } from './aset'
import frameTable from './poseAkhwat.json'

// The keys are shared by live playback, the movement picker and offline mode.
const frames: Record<string, (number | null)[]> = frameTable
export function poseImage(example: Example, file: string, angle = false) {
  if (file.startsWith('alih-')) {
    const folder = example === 'Akhwat' ? '/akhwat/' : '/pose/'
    return asset(folder + (angle ? 'samping-' : '') + file + '.webp')
  }
  if (example !== 'Akhwat') return asset('/pose/' + file + '.webp')
  const end = file.lastIndexOf('-')
  const key = file.slice(0, end)
  const id = frames[key]?.[Number(file.slice(end + 1))]
  const side = angle && (key === 'mulut' || key === 'wajah' || key === 'siku') && id != null
  return asset('/akhwat/' + (side ? 'samping-' : '') + (id ?? 0) + '.webp')
}
