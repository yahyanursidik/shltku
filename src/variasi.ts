// Only retain a preference in a clip if it changes that clip's pose or entry.
type HandVariant = 'move' | 'illallah' | 'illallah-move' | 'ears' | 'after-salam'
type Grip = HandVariant | 'fist' | `fist-${HandVariant}`
type RightHand = Grip | 'right-knee' | `right-knee-${Grip}`
export type BetweenLeft = 'follow' | 'thigh' | 'cup'
export type BetweenRight = 'follow' | 'thigh' | 'knee'
type BetweenSupport =
  'both-knees' | 'between-cup' | 'between-open' | 'both-knees-cup' | 'both-knees-thigh'
type BetweenPoint = `${'between' | BetweenSupport}-point${'' | '-ring'}${'' | '-pulse'}`
export type Variant =
  | 'knees'
  | BetweenSupport
  | BetweenPoint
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
// Columns are the two placements of the right hand, thigh then knee.
const betweenSupports = {
  thigh: [undefined, 'both-knees-thigh'],
  open: ['between-open', 'both-knees'],
  cup: ['between-cup', 'both-knees-cup'],
} as const satisfies Record<string, readonly [BetweenSupport | undefined, BetweenSupport]>

// This sitting has its own hand shape, independent of the tasyahud settings.
export function betweenVariant(
  knees: boolean,
  point: boolean,
  move = false,
  ring = false,
  left: BetweenLeft = 'follow',
  right: BetweenRight = 'follow',
): Variant | undefined {
  // Each override follows the original paired setting independently. In
  // particular, an open left hand on the knee must not become a cupped hand.
  const rightKnee = right === 'follow' ? knees : right === 'knee'
  const leftPose = left === 'follow' ? (knees ? 'open' : 'thigh') : left
  const support = betweenSupports[leftPose][rightKnee ? 1 : 0]
  if (!point) return support
  return `${support ?? 'between'}-point${ring ? '-ring' : ''}${move ? '-pulse' : ''}`
}
export function betweenSelection(settings: Partial<MovementPreferences>) {
  return betweenVariant(
    !!settings.betweenKnees,
    !!settings.betweenIndex,
    settings.moveBetweenIndex,
    settings.betweenRing,
    settings.betweenLeft,
    settings.betweenRight,
  )
}
export const movesBetween = (v?: Variant) => !!v?.endsWith('-pulse')
export const pointsBetween = (v?: Variant) => !!v?.includes('-point')
export const ringBetween = (v?: Variant) => !!v?.includes('-ring')
export const betweenSurface = (v?: Variant) => (v?.startsWith('both-knees') ? 'lutut' : 'paha')
export const betweenLeftPose = (v?: Variant) =>
  v?.includes('-cup')
    ? 'cup'
    : v?.startsWith('between-open') || (betweenSurface(v) === 'lutut' && !v?.includes('-thigh'))
      ? 'open'
      : 'thigh'
export const betweenLeftKey = (v?: Variant) =>
  betweenLeftPose(v) === 'cup'
    ? '-pegang-kiri'
    : v?.includes('-thigh')
      ? '-paha-kiri'
      : v?.startsWith('between-open')
        ? '-terbuka-kiri'
        : ''
export type MovementPreferences = {
  earsHigh: boolean
  foldItidal: boolean
  kneesFirst: boolean
  betweenKnees: boolean
  betweenLeft: BetweenLeft
  betweenRight: BetweenRight
  betweenIndex: boolean
  betweenRing: boolean
  moveBetweenIndex: boolean
  skipRest: boolean
  clenchHand: boolean
  leftKnee: boolean
  rightKnee: boolean
  moveIndex: boolean
  indexAtIllallah: boolean
  indexAfterSalam: boolean
}
