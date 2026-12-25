// Pose, camera, captions, and still images share the same W06 landmarks.
export const wipe = {
  front: 0.208,
  back: 0.397,
  return: 0.427,
  frontAgain: 0.602,
  toEars: 0.614,
  ears: 0.738,
  finish: 0.875,
  release: 0.894,
} as const

export const wipeViews = [0, wipe.front, 0.305, 0.412, 0.747, 0.819, wipe.finish]
const wipeSequence = [
  [0, 0],
  [0.128, 1],
  [0.268, 2],
  [0.343, 3],
  [0.476, 2],
  [0.555, 1],
  [0.675, 4],
  [0.787, 5],
  [0.851, 6],
]
export function wipeView(p: number) {
  return wipeSequence.findLast(([start]) => p >= start)?.[1] ?? 0
}
export function wipePhase(p: number) {
  return p < 0.149 ? 0 : p < wipe.back ? 1 : p < wipe.toEars ? 2 : 3
}
export function wipeCue(phase: number, paud: boolean) {
  return [
    'Basahi kedua telapak tangan.',
    paud
      ? 'Usap kepala dari depan ke belakang.'
      : 'Tempelkan kedua telapak di depan kepala. Usap sampai ke belakang.',
    'Kembalikan kedua tangan ke depan.',
    paud
      ? 'Telunjuk di lekuk telinga. Ibu jari di belakangnya.'
      : 'Usap lekuk daun telinga dengan telunjuk. Ibu jari mengusap bagian belakang telinga.',
  ][phase]
}
