import type { Example } from './state'
import { asset } from './aset'
import frameTable from './poseAkhwat.json'

// The keys are shared by live playback, the movement picker and offline mode.
const frames: Record<string, (number | null)[]> = frameTable
export function poseImage(example: Example, file: string) {
  if (example !== 'Akhwat') return asset('/pose/' + file + '.webp')
  const end = file.lastIndexOf('-')
  const id = frames[file.slice(0, end)]?.[Number(file.slice(end + 1))]
  return asset('/akhwat/' + (id ?? 0) + '.webp')
}
