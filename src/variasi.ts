// Only retain a preference in a clip if it changes that clip's pose or entry.
type HandVariant = 'move' | 'illallah' | 'illallah-move' | 'ears' | 'after-salam'
type Grip = HandVariant | 'fist' | `fist-${HandVariant}`
type RightHand = Grip | 'right-knee' | `right-knee-${Grip}`
export type Variant =
  | 'knees'
  | 'both-knees'
  | 'between-point'
  | 'both-knees-point'
  | 'between-point-pulse'
  | 'both-knees-point-pulse'
  | 'direct'
  | 'fold'
  | 'ears-fold'
  | 'fold-knees'
  | RightHand
  | 'cup'
  | `cup-${RightHand}`

// The same grip stays on the hand until it opens to stand or finish the prayer.
export function withGrip(
  clench: boolean,
  v?: HandVariant,
  leftKnee = false,
  rightKnee = false,
): Variant | undefined {
  const grip: Grip | undefined = clench ? (v ? `fist-${v}` : 'fist') : v
  const right: RightHand | undefined = rightKnee ? (grip ? `right-knee-${grip}` : 'right-knee') : grip
  return leftKnee ? (right ? `cup-${right}` : 'cup') : right
}
export const cupsKnee = (v?: Variant) => v === 'cup' || !!v?.startsWith('cup-')
export const restsOnRightKnee = (v?: Variant) => !!v?.includes('right-knee')
export const hasFist = (v?: Variant) => !!v?.includes('fist')
export const movingIndex = (v?: Variant) => !!v?.endsWith('move')
export const laterIndex = (v?: Variant) => !!v?.includes('illallah')
export const delayedSalam = (v?: Variant) => !!v?.endsWith('after-salam')
export const atEars = (v?: Variant) => !!v?.endsWith('ears') || v === 'ears-fold'
export const afterFold = (v?: Variant) => v === 'fold' || v === 'ears-fold' || v === 'fold-knees'
export const onKnees = (v?: Variant) => v === 'knees' || v === 'fold-knees'
// This sitting has its own hand shape, independent of the tasyahud settings.
export function betweenVariant(knees: boolean, point: boolean, move = false) {
  if (point && move) return knees ? 'both-knees-point-pulse' : 'between-point-pulse'
  if (point) return knees ? 'both-knees-point' : 'between-point'
  return knees ? 'both-knees' : undefined
}
export const movesBetween = (v?: Variant) => !!v?.endsWith('-pulse')
export const pointsBetween = (v?: Variant) =>
  v === 'between-point' || v === 'both-knees-point' || movesBetween(v)
export const betweenSurface = (v?: Variant) => (v?.startsWith('both-knees') ? 'lutut' : 'paha')
export type MovementPreferences = {
  earsHigh: boolean
  foldItidal: boolean
  kneesFirst: boolean
  betweenKnees: boolean
  betweenIndex: boolean
  moveBetweenIndex: boolean
  skipRest: boolean
  clenchHand: boolean
  leftKnee: boolean
  rightKnee: boolean
  moveIndex: boolean
  indexAtIllallah: boolean
  indexAfterSalam: boolean
}
