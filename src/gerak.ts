import { prayerTiming, salamTiming } from './isyarat.ts'
import { finger, liftStart, dua, duaTiming, repeatedDua, bodyProgress } from './telunjuk.ts'
import { toeContacts } from './sela.ts'
import { wipe } from './usap.ts'
// Y up, +Z forward. Right and left are the child's, independent of the camera.
import { Vector3, Matrix4, Quaternion } from 'three'

import {
  atEars,
  afterFold,
  betweenSurface,
  betweenLeftPose,
  pointsBetween,
  ringBetween,
  movesBetween,
  onKnees,
  movingIndex,
  laterIndex,
  delayedSalam,
  hasFist,
  cupsKnee,
  restsOnRightKnee,
  type Variant,
} from './variasi.ts'
export type { Variant } from './variasi.ts'
export type Motion =
  | 'sapa'
  | 'siap'
  | 'tangan'
  | 'mulut'
  | 'wajah'
  | 'siku'
  | 'usap'
  | 'kaki'
  | 'tutup'
  | 'tegak'
  | 'takbir'
  | 'sedekap'
  | 'ruku'
  | 'itidal'
  | 'sujud'
  | 'duduk'
  | 'bangkit'
  | 'tasyahud'
  | 'akhir'
  | 'salam'
export const wudu: Motion[] = ['siap', 'tangan', 'mulut', 'wajah', 'siku', 'usap', 'kaki', 'tutup']
export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const between = (x: number, a: number, b: number) => smooth((x - a) / (b - a))
export function cycle(m: Motion, p: number) {
  const sided = m === 'siku' || m === 'kaki'
  const times = sided ? 6 : ['wajah', 'mulut', 'tangan'].includes(m) ? 3 : 1
  const pos = clamp(p) * times,
    idx = Math.min(times - 1, Math.floor(pos))
  return { idx, times, t: pos - idx, side: idx < 3 ? -1 : 1, sided }
}

// Measurements in the same space as the original Blender asset. Every pose is
// solved afresh so a scrub, a replay and a dropped frame all agree.
export const ukuran = {
  lengan: 0.576,
  hasta: 0.515,
  paha: 0.733,
  betis: 0.705,
  panggul: 0.167,
  leher: 1.18,
  telapak: 0.27,
}
const { lengan, hasta, paha, betis, panggul, telapak } = ukuran
const sides = [-1, 1]
const X = v(1),
  Y = v(0, 1),
  Z = v(0, 0, 1)
const { sin, cos, sqrt, PI } = Math
export const rotX = (a: number) => new Quaternion().setFromAxisAngle(X, a)
export function basis(x: Vector3, y: Vector3) {
  const u = x.clone().normalize(),
    n = v().crossVectors(u, y).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(u, v().crossVectors(n, u), n))
}
function arm(
  wrist: Vector3,
  direction: Vector3,
  thumb: Vector3,
  pole: Vector3,
  curl = 0.16,
  spread = 0.18,
) {
  return {
    wrist,
    q: basis(direction, thumb),
    pole,
    curl,
    spread,
    scalp: 0,
    ear: 0,
    paired: 0,
    weave: 0,
    pinky: 0,
    open: 0,
    cover: 0,
    knee: 0,
    flat: 0,
    lap: 0,
    thigh: 0,
    cup: 0,
    reachKnee: 0,
    nearKnee: 0,
    point: 0,
    indexBend: 0,
  }
}
type Target = ReturnType<typeof arm>
type Arm = Target & { shoulder: Vector3; elbow: Vector3; clench?: boolean; tasyahud?: boolean }
type Leg = {
  knee: Vector3
  ankle: Vector3
  pitch: number
  yaw: number
  roll?: number
  toes: number
  fan?: number[]
}
// Yaw and pitch here and below are rig settings, not ritual measurements.
const standingNod = 0.345
const sittingNod = 0.278
function salamSweep(p: number) {
  const { start, right, release, left } = salamTiming
  return 1.235 * (2 * between(p, release, left) - between(p, start, right))
}
type Body = {
  hip: Vector3
  pelvisRoll: number
  bend: number
  lean: number
  breath: number
  look: number
  turn: number
  tilt: number
  watchFinger: number
  greeting: number
  leg: Leg[]
  water: number
  mark: Vector3 | null
  splash: number
}
type Plan = Body & { arm: Target[] }
export type Pose = Body & {
  arm: Arm[]
  motion: Motion
  progress: number
  previous: Motion
  variant?: Variant
}
// Hip sockets follow the pelvis independently of the upright trunk.
export function socket(b: Pick<Body, 'hip' | 'pelvisRoll'>, s: number) {
  return v(s * panggul)
    .applyAxisAngle(Z, b.pelvisRoll)
    .add(b.hip)
}
const body = (hip: Vector3, leg: Leg[], bend = 0): Plan => ({
  hip,
  pelvisRoll: 0,
  leg,
  bend,
  lean: 0,
  breath: 0,
  look: 0.098,
  turn: 0,
  tilt: 0,
  watchFinger: 0,
  greeting: 0,
  water: 0,
  mark: null,
  splash: 0,
  arm: [],
})
function tween(a: Target, b: Target, t: number) {
  return {
    wrist: a.wrist.clone().lerp(b.wrist, t),
    q: a.q.clone().slerp(b.q, t),
    pole: a.pole.clone().lerp(b.pole, t),
    curl: mix(a.curl, b.curl, t),
    spread: mix(a.spread, b.spread, t),
    scalp: mix(a.scalp, b.scalp, t),
    ear: mix(a.ear, b.ear, t),
    paired: mix(a.paired, b.paired, t),
    weave: mix(a.weave, b.weave, t),
    pinky: mix(a.pinky, b.pinky, t),
    open: mix(a.open, b.open, t),
    cover: mix(a.cover, b.cover, t),
    knee: mix(a.knee, b.knee, t),
    flat: mix(a.flat, b.flat, t),
    lap: mix(a.lap, b.lap, t),
    thigh: mix(a.thigh, b.thigh, t),
    cup: mix(a.cup, b.cup, t),
    reachKnee: mix(a.reachKnee, b.reachKnee, t),
    nearKnee: mix(a.nearKnee, b.nearKnee, t),
    point: mix(a.point, b.point, t),
    indexBend: mix(a.indexBend, b.indexBend, t),
  }
}
function path(t: number, ...keys: [number, Target][]) {
  for (let i = 1; i < keys.length; i++)
    if (t <= keys[i][0]) {
      const a = tween(keys[i - 1][1], keys[i][1], between(t, keys[i - 1][0], keys[i][0]))
      if (keys.length > 2)
        for (const k of ['x', 'y', 'z'] as const) {
          a.wrist[k] = curve(t, ...keys.map(([u, goal]): [number, number] => [u, goal.wrist[k]]))
        }
      return a
    }
  return keys.at(-1)![1]
}
// Shape-preserving Hermite interpolation. Non-extreme waypoints keep moving.
export function curve(t: number, ...keys: [number, number][]) {
  const i = keys.findIndex(([k]) => k >= t)
  if (i < 1) return keys[i === 0 ? 0 : keys.length - 1][1]
  const slope = (j: number) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0])
  const tangent = (j: number) => {
    if (j === 0 || j === keys.length - 1) return 0
    const a = slope(j - 1),
      b = slope(j)
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }
  const [a, u] = keys[i - 1],
    [b, w] = keys[i],
    f = (t - a) / (b - a)
  return mix(u, w, smooth(f)) + (b - a) * f * (1 - f) * ((1 - f) * tangent(i - 1) - f * tangent(i))
}
// Two-link IK. Keep a small bend near extension and soften the last bit of
// reach instead of allowing the elbow to snap straight or the arm to grow.
export function solve(a: Vector3, goal: Vector3, pole: Vector3, l1: number, l2: number, ease = 0.003) {
  const axis = goal.clone().sub(a),
    d = axis.length()
  axis.normalize()
  const start = l1 + l2 - ease - 0.0002
  const length = Math.max(
    Math.abs(l1 - l2) + 0.001,
    d < start ? d : start + ease * (1 - Math.exp((start - d) / ease)),
  )
  const x = (length * length + l1 * l1 - l2 * l2) / (2 * length)
  const dir = pole.clone().addScaledVector(axis, -pole.dot(axis))
  if (dir.lengthSq() < 1e-10) dir.crossVectors(axis, X)
  const mid = a
    .clone()
    .addScaledVector(axis, x)
    .addScaledVector(dir.normalize(), sqrt(Math.max(0, l1 * l1 - x * x)))
  return { mid, end: a.clone().addScaledVector(axis, length) }
}
function reach(b: Plan, s: number, a: Target): Arm {
  // Lead the left wrist in, then settle the right hand across it. A
  // shallow outer arc keeps the two cuffs clear during the crossover.
  if (a.cover > 0 && a.cover < 1 && s < 0) {
    a.wrist.z += 0.083 * sin(PI * a.cover)
    a.wrist.y += 0.036 * sin(PI * a.cover)
  }
  const shoulder = b.hip.clone().add(
    v(0.327 * s, 1.003 + b.breath, 0)
      .applyAxisAngle(X, b.bend)
      .applyAxisAngle(Z, b.lean),
  )
  // The shoulder girdle follows the reaching hand, slightly up and forward.
  const delta = a.wrist.clone().sub(shoulder).applyAxisAngle(Z, -b.lean).applyAxisAngle(X, -b.bend)
  const move = v(
    0.022 * s * between(delta.x * s, 0.06, 0.5),
    0.055 * between(delta.y, -0.45, 0.36) + a.scalp * 0.038 * between(delta.y, 0.22, 0.615),
    0.079 * between(delta.z, 0.04, 0.81),
  )
  shoulder.add(move.applyAxisAngle(X, b.bend).applyAxisAngle(Z, b.lean))
  // Protract the shoulder slightly to reach the knee without straightening
  // the elbow to its limit or letting the hand rise with each breath.
  if (a.cup && s > 0) shoulder.addScaledVector(v(-0.01, -0.038, 0.061), a.cup)
  if (a.reachKnee)
    shoulder.addScaledVector(s < 0 ? v(0.019, -0.057, 0.084) : v(-0.01, -0.038, 0.061), a.reachKnee)
  if (a.nearKnee) shoulder.addScaledVector(v(-s * 0.012, -0.039, 0.042), a.nearKnee)
  if (s < 0 && a.point) shoulder.y -= 0.039 * a.point
  const { mid: elbow, end: wrist } = solve(shoulder, a.wrist, a.pole, lengan, hasta, 0.032)
  // Ease into the wrist limit instead of folding the hand back on itself.
  const finger = X.clone().applyQuaternion(a.q),
    forearm = wrist.clone().sub(elbow).normalize()
  const angle = finger.angleTo(forearm)
  if (angle > 1.106) {
    const q = new Quaternion().setFromUnitVectors(finger, forearm)
    const keep = 1.106 + 0.154 * (1 - Math.exp(-(angle - 1.106) / 0.154))
    return { ...a, wrist, shoulder, elbow, q: new Quaternion().slerp(q, 1 - keep / angle).multiply(a.q) }
  }
  return { ...a, wrist, shoulder, elbow }
}
function relaxed(s: number, b: Plan) {
  return arm(
    b.hip.clone().add(v(s * 0.458, -0.069, 0.117)),
    v(-s * 0.045, -1, 0.17),
    v(-s * 0.17, 0.14, 1),
    v(0.46 * s, -0.15, -1),
    0.38,
    0.22,
  )
}
// Use the centre of the palm. In the higher pose the elbows move outward
// and the forearms pivot back, keeping the thumbs clear of the ears.
function lift(s: number, variant?: Variant) {
  const high = atEars(variant)
  const a = arm(
    // The two ear rims have slightly different heights in the source mesh.
    // Use their common band so the hands stay level with one another.
    high ? v(s * 0.576, 2.94, 0.34) : v(s * 0.526, 2.514, 0.37),
    v(s * 0.047, 1, 0.062),
    v(-s, 0, -0.068),
    high ? v(s * 0.46, -1, 0.22) : v(s * 0.39, -1, -0.24),
    0.054,
    0.38,
  )
  a.open = 1
  return a
}
function fold(s: number) {
  // The left hand rests against the shirt. The right bridges the back
  // of the left hand and its cuff, with the thumb just above the wrist.
  const right = s < 0
  const a = arm(
    right ? v(-0.026, 2.201, 0.514) : v(0.066, 2.112, 0.359),
    right ? v(1, -0.347, -0.253) : v(-1, 0.048, -0.443),
    v(0, 1, right ? -0.208 : 0.008),
    v(s * 0.63, -1, right ? 0.209 : 0.243),
    right ? 0.104 : 0.056,
    0.114,
  )
  a.cover = 1
  return a
}
const halfway = (s: number) =>
  arm(
    v(0.497 * s, 2.067, 0.618),
    v(-0.057 * s, 0.41, 1),
    v(-0.172 * s, 1, -0.41),
    v(s * 0.62, -1, -0.53),
    0.19,
    0.34,
  )
const inward = (s: number) =>
  arm(
    v(0.374 * s, 2.35, 0.566),
    v(-0.83 * s, 0.69, 0.09),
    v(0.169 * s, 0.197, -1),
    v(0.77 * s, -1, -0.44),
    0.12,
    0.19,
  )
function bowHand(s: number, b: Plan) {
  const knee = b.leg[s < 0 ? 0 : 1].knee
  const a = arm(
    knee.clone().add(v(0.013 * s, 0.168, 0.1915)),
    v(-s * 0.031, -1, 0.073),
    v(-s, 0.02, 0.071),
    v(s * 0.92, -0.123, -0.407),
    0.129,
    0.89,
  )
  a.knee = 1
  return a
}
function floorHand(s: number) {
  const a = arm(
    v(s * 0.506, 0.0724, 2.094),
    v(-0.012 * s, -0.135, 1),
    v(-s, 0, 0),
    v(s * 0.712, 1.367, -0.73),
    0.018,
    0.062,
  )
  a.flat = 1
  return a
}
function restHand(s: number, b: Plan, final: boolean) {
  const knee = b.leg[s < 0 ? 0 : 1].knee
  // Palm plane follows the slope of each thigh in iftirasy and tawarruk.
  const a = arm(
    knee.clone().add(v(0.009 * s, final ? (s < 0 ? 0.296 : 0.271) : s < 0 ? 0.368 : 0.377, -0.22)),
    v(-s * 0.038, final ? (s < 0 ? -0.315 : -0.253) : s < 0 ? -0.503 : -0.537, 1),
    v(-s, 0.017, 0),
    v(0.62 * s, -0.25, -1),
    final ? 0.231 : 0.152,
    0.126,
  )
  a.lap = 1
  return a
}
// Left wrist follows the left knee as the pelvis settles. The seated thigh
// is steeper in iftirasy than in tawarruk. Keep the elbow free in both.
function leftSeatHand(b: Plan, final: boolean, leftKnee: boolean) {
  const offset = leftKnee
    ? final
      ? [0.016, 0.2495, -0.11, -0.255]
      : [0.016, 0.2925, -0.103, -0.327]
    : final
      ? [0.024, 0.268, -0.36, -0.176]
      : [0.023, 0.424, -0.352, -0.59]
  const [x, y, z, pitch] = offset
  const a = arm(
    b.leg[1].knee.clone().add(v(x, y, z)),
    v(-0.061, pitch, 1),
    v(-1, leftKnee ? (final ? 0.034 : 0.006) : final ? -0.027 : -0.008, 0),
    v(0.41, -0.26, -1),
    leftKnee ? (final ? 0.395 : 0.28) : final ? 0.198 : 0.141,
    leftKnee ? 0.28 : 0.09,
  )
  if (leftKnee) a.cup = 1
  else a.thigh = 1
  return a
}
const handPlacement = (variant?: Variant) => ({
  leftKnee: cupsKnee(variant),
  rightKnee: restsOnRightKnee(variant),
})
type Placement = ReturnType<typeof handPlacement>

// Coordinates relative to the right knee. The palm rolls onto its little-finger
// edge as the fingers fold. Support the hand there, leaving the index free.
function rightSeatHand(b: Plan, final: boolean, knee: boolean, pointing: boolean) {
  const open = knee
    ? final
      ? [0.045, 0.278, -0.125, 0.023, -0.252, 0.035]
      : [-0.013, 0.287, -0.125, 0.024, -0.254, 0.262]
    : final
      ? [-0.052, 0.3142, -0.38, -0.139, -0.357, 0.29]
      : [0.033, 0.442, -0.38, 0.025, -0.596, 0.083]
  const held = knee
    ? final
      ? [0.0567, 0.274, -0.109, 0.048, 0.055, 1.112]
      : [0.0559, 0.2978, -0.109, 0.048, -0.058, 1.452]
    : final
      ? [-0.008, 0.2996, -0.327, 0.043, 0.124, 1.573]
      : [-0.0047, 0.3867, -0.329, 0.048, -0.058, 0.912]
  const [x, y, z, yaw, pitch, roll] = pointing ? held : open
  const a = arm(
    b.leg[0].knee.clone().add(v(x, y, z)),
    v(yaw, pitch, 1),
    v(1, roll, 0),
    v(-0.306, -0.735, -1),
    pointing ? 0.89 : knee ? 0.288 : 0.11,
    pointing ? 0.16 : knee ? 0.22 : 0.1,
  )
  a.reachKnee = knee ? 1 : 0
  if (pointing) a.point = 1
  else if (knee) a.cup = 1
  else a.thigh = 1
  return a
}
// An open palm rests on the top of the knee before any optional gesture.
// Each wrist follows its own kneecap, because the seated pelvis shifts left.
function openKneeHand(b: Plan, side: number) {
  const right = side < 0
  const knee = b.leg[right ? 0 : 1].knee
  const a = arm(
    knee.clone().add(right ? v(-0.003, 0.308, -0.151) : v(-0.027, 0.312, -0.151)),
    right ? v(0.046, -0.465, 1) : v(-0.042, -0.462, 1),
    right ? v(1, 0.102, 0) : v(-1, -0.341, 0),
    v(0.43 * side, -0.32, -1),
    right ? 0.198 : 0.238,
    0.105,
  )
  a.lap = 1
  a.reachKnee = 1
  return a
}
// Between prostrations the relaxed palm rests on the distal thigh.
// Support the heel of the hand behind the knee and let the middle
// finger end just short of it. Each thigh slopes differently in iftirasy.
function openThighHand(b: Plan, s: number) {
  const right = s < 0
  const { knee } = b.leg[right ? 0 : 1]
  const a = arm(
    knee.clone().add(right ? v(0.0273, 0.3867, -0.2826) : v(0.0089, 0.3876, -0.2839)),
    right ? v(-0.061, -0.549, 1) : v(-0.068, -0.537, 1),
    v(-s, right ? 0.075 : -0.039, 0),
    v(s * 0.085, -0.32, -1),
    right ? 0.186 : 0.22,
    right ? 0.1 : 0.09,
  )
  a.thigh = 1
  a.nearKnee = 1
  return a
}
// Work from the toe pads up. The shins roll forward around the ankles,
// and the thighs set the position of the pelvis without stretching the legs.
const width = 0.212,
  stance = 0.255
const shinLength = sqrt(betis ** 2 - (stance - width) ** 2)
const thighLength = sqrt(paha ** 2 - (width - panggul) ** 2)
const ankleHeight = (pitch: number) => 0.052 + 0.083 * cos(pitch) + telapak * sin(pitch)
const shinDown = Math.acos((0.158 - ankleHeight(1.285)) / shinLength)
function base(pitch: number, shin: number, thigh: number, bend: number) {
  const ankleY = ankleHeight(pitch)
  const ankleZ = telapak + 0.083 * sin(pitch) - telapak * cos(pitch)
  const ky = Math.max(0.158, ankleY + shinLength * cos(shin))
  // During a hip hinge the shin can pass behind vertical. Taking just
  // the square root loses that sign and pushes the whole body forwards.
  const kz = ankleZ + (shin < 0 ? -1 : 1) * sqrt(shinLength ** 2 - (ky - ankleY) ** 2)
  const hip = v(0, ky + thighLength * cos(thigh), kz - thighLength * sin(thigh))
  return body(
    hip,
    sides.map((s) => ({
      knee: v(s * width, ky, kz),
      ankle: v(s * stance, ankleY, ankleZ),
      pitch,
      yaw: 0,
      toes: -pitch,
    })),
    bend,
  )
}
function standing(bow = 0) {
  // Counterbalance the horizontal trunk and head over the planted feet.
  // The knees remain slightly flexed as the pelvis travels backwards.
  const hinge = sin(1.548 * bow)
  const b = base(0, 0.048 - 0.192 * hinge, 0.046 + 0.228 * hinge, 1.548 * bow)
  b.look = standingNod
  b.arm = sides.map((s) => relaxed(s, b))
  return b
}

// The elbow can move while the palm and all five fingers stay on the rug.
function plantedHand(s: number, depth: number) {
  const a = floorHand(s)
  a.pole.lerp(v(0.84 * s, 0.26, -1.36), 1 - depth)
  return a
}
function reachDown(s: number, x: number, y: number, z: number, dip: number) {
  return arm(
    v(s * x, y, z),
    v(-0.056 * s, -sin(dip), cos(dip)),
    v(-s, 0.11, 0.09),
    v(s * 0.84, 0.05, -1),
    0.09,
    0.21,
  )
}
// As the knees flex the shoulder descends too. Let the wrist follow it
// for the first part of the reach instead of straightening the elbow
// against an unreachable world-space target. Fade out before hand support.
function lowerArms(b: Plan, t: number) {
  const carry = between(t, 0.024, 0.111) * (1 - between(t, 0.194, 0.316))
  if (!carry) return b
  for (const [i, a] of b.arm.entries()) {
    const goal = b.hip
      .clone()
      .add(v(sides[i] * 0.525, 1.003 * cos(b.bend) - 1.021, 1.003 * sin(b.bend) + 0.135))
    a.wrist.lerp(goal, carry)
  }
  return b
}
// Let the child compress over the feet before committing weight to the
// next support. Carry motion through that short interval without freezing
// over the toes. The same curve runs backwards on the direct rise.
function handoff(p: number, start: number, peak: number, end: number) {
  return between(p, start, peak) * (1 - between(p, peak, end))
}
function descend(p: number) {
  const t = p - 0.082 * handoff(p, 0.213, 0.426, 0.565)
  // Shift the seat back as the knees bend, then roll the heels up.
  // The hands take the forward motion before the knees settle.
  const b = base(
    curve(
      t,
      [0.237, 0],
      [0.279, 0.042],
      [0.36, 0.297],
      [0.398, 0.418],
      [0.49, 0.78],
      [0.565, 1.064],
      [0.691, 1.285],
    ),
    curve(
      t,
      [0.028, 0.048],
      [0.212, 0.391],
      [0.349, 0.823],
      [0.475, 1.182],
      [0.565, 1.568],
      [0.691, shinDown],
    ),
    curve(
      t,
      [0.028, 0.046],
      [0.214, 0.749],
      [0.368, 1.254],
      [0.443, 1.213],
      [0.565, 0.928],
      [0.689, 0.491],
      [0.865, 0.229],
    ),
    curve(
      t,
      [0.028, 0],
      [0.2, 0.455],
      [0.269, 0.673],
      [0.348, 0.819],
      [0.452, 1.145],
      [0.565, 1.538],
      [0.69, 1.653],
      [prayerTiming.handsFirst, 1.9174],
    ),
  )
  b.look = curve(
    t,
    [0.036, standingNod],
    [0.269, 0.161],
    [0.463, 0.025],
    [0.648, -0.047],
    [0.887, -0.0824],
  )
  b.arm = sides.map((s) => {
    const anchor = plantedHand(s, between(t, 0.578, 0.826))
    return path(
      t,
      [0.028, relaxed(s, b)],
      [0.215, reachDown(s, 0.514, 1.16, 0.373, 1.252)],
      [0.354, reachDown(s, 0.53, 0.808, 0.846, 0.934)],
      [0.451, reachDown(s, 0.562, 0.5, 1.448, 0.661)],
      [0.515, reachDown(s, 0.527, 0.242, 1.91, 0.387)],
      [0.565, anchor],
    )
  })
  return lowerArms(b, t)
}
// Knees first. Both feet pivot on the toe pads until the knees take the
// load. Only then does the trunk reach over them to put down the hands.
// This supported path also works in reverse for a direct rise. Neither
// ankle unfolds into the seated posture on that route.
function kneel(p: number) {
  const t = p - 0.074 * handoff(p, 0.2, 0.396, 0.524)
  const upright = handoff(t, 0.304, 0.488, 0.662)
  const b = base(
    curve(t, [0.238, 0], [0.274, 0.058], [0.324, 0.29], [0.403, 0.782], [0.487, 1.184], [0.524, 1.285]),
    curve(
      t,
      [0.025, 0.048],
      [0.171, 0.338],
      [0.294, 0.726],
      [0.384, 1.068],
      [0.457, 1.505],
      [0.524, shinDown],
    ),
    curve(
      t,
      [0.025, 0.046],
      [0.181, 0.645],
      [0.31, 1.19],
      [0.376, 1.276],
      [0.46, 1.151],
      [0.524, 0.95],
      [0.655, 0.817],
      [0.755, 0.519],
      [0.899, 0.229],
    ) -
      0.087 * handoff(t, 0.154, 0.26, 0.361),
    curve(
      t,
      [0.025, 0],
      [0.179, 0.381],
      [0.261, 0.573],
      [0.31, 0.595],
      [0.407, 0.603],
      [0.489, 0.616],
      [0.524, 0.667],
      [0.634, 1.121],
      [0.705, 1.46],
      [0.798, 1.723],
      [prayerTiming.kneesFirst, 1.9174],
    ),
  )
  b.look = curve(
    t,
    [0.028, standingNod],
    [0.233, 0.153],
    [0.446, 0.121],
    [0.569, 0.065],
    [0.71, -0.02],
    [0.906, -0.0824],
  )
  b.arm = sides.map((s) =>
    path(
      t,
      [0.025, relaxed(s, b)],
      [0.192, reachDown(s, 0.479, 1.13, 0.329, 1.271)],
      [0.313, reachDown(s, 0.505, 0.805, 0.678, 1.064)],
      [0.413, reachDown(s, 0.522, 0.632, 1.012, 0.966)],
      [0.524, reachDown(s, 0.536, 0.502, 1.281, 0.827)],
      [0.606, reachDown(s, 0.551, 0.377, 1.622, 0.638)],
      [0.667, reachDown(s, 0.522, 0.204, 1.931, 0.326)],
      [0.705, plantedHand(s, between(t, 0.715, 0.883))],
    ),
  )
  for (const a of b.arm) a.wrist.z -= 0.121 * upright
  return lowerArms(b, t)
}
function seated(
  t: number,
  final = false,
  point = 0,
  risingThigh?: number,
  hands?: Placement,
  settleBack = 0,
) {
  const b = base(1.285, shinDown, 0.229, 0.956)
  const f = smooth(t)
  // Keep the right forefoot anchored. Fold the left ankle before transferring
  // the weight, then rotate the pelvis onto the left hip only for tawarruk.
  const settle = between(t, 0.42, 1)
  const right = b.leg[0],
    l = b.leg[1]
  const floor = right.knee.y
  b.pelvisRoll = final ? -0.495 * settle : 0
  b.hip.x = final ? 0.272 * between(t, 0.14, 0.94) : 0.098 * f
  const pivot = socket(b, -1).sub(b.hip)
  const radius = sqrt(paha ** 2 - (right.knee.x - b.hip.x - pivot.x) ** 2)
  const angle = risingThigh ?? mix(0.229, final ? 1.235 : 1.153, f) + settleBack
  b.hip.y = floor + radius * cos(angle) - pivot.y
  b.hip.z = right.knee.z - radius * sin(angle)
  b.bend = mix(0.956, 0.057, f) - 0.088 * sin(PI * f)
  b.watchFinger = point
  b.look = mix(0.002, sittingNod, f) + 0.246 * point
  b.turn = (final ? -0.243 : -0.171) * point
  // The lower leg sweeps around the kneecap, not around the ankle. Solve
  // both sagittal distances from the actual socket to retain segment lengths.
  const hip = socket(b, 1)
  l.knee.x += (final ? 0.232 : 0.079) * between(t, 0.025, final ? 0.63 : 0.78)
  l.knee.z = hip.z + sqrt(paha ** 2 - (l.knee.x - hip.x) ** 2 - (floor - hip.y) ** 2)
  const fold = between(t, 0.015, final ? 0.616 : 0.76)
  l.toes = mix(-1.285, final ? 0.07 : 0.149, fold)
  if (final) {
    // The ankle rolls onto its outer edge before the shin sweeps across.
    l.yaw = curve(t, [0.013, 0], [0.32, 1.113], [0.519, 2.244], [0.705, 2.018], [0.94, 1.55])
    l.roll = curve(t, [0.013, 0], [0.32, 1.028], [0.5, 1.511], [0.695, 1.297], [0.94, 0.95])
    l.pitch = curve(t, [0.015, 1.285], [0.35, 2.253], [0.55, 3.082], [0.682, 3.009], [0.935, 2.851])
    l.ankle.x = curve(t, [0, l.ankle.x], [0.43, 0.259], [0.68, 0.085], [0.936, -0.03])
  } else {
    l.pitch = mix(1.285, 2.6, fold)
    l.yaw = 0.808 * between(t, 0.104, 0.864)
    l.roll = 0.25 * fold
    l.ankle.x = mix(l.ankle.x, 0.12, between(t, 0.206, 0.89))
  }
  l.ankle.y =
    mix(l.ankle.y, final ? 0.112 : 0.106, fold) +
    0.16 * sin(fold * PI) +
    0.018 * sin(fold * 2 * PI) +
    (final ? 0.006 * (between(t, 0.5, 0.61) - between(t, 0.74, 0.933)) : 0)
  l.ankle.z = l.knee.z - sqrt(betis ** 2 - (floor - l.ankle.y) ** 2 - (l.knee.x - l.ankle.x) ** 2)
  b.arm = sides.map((s) => restHand(s, b, final))
  if (hands) {
    b.arm[1] = leftSeatHand(b, final, hands.leftKnee)
    const open = rightSeatHand(b, final, hands.rightKnee, false)
    const held = rightSeatHand(b, final, hands.rightKnee, true)
    b.arm[0] = tween(open, held, point)
    b.arm[0].wrist.y += 0.055 * sin(PI * point)
  }
  return b
}
// The return to the second sujud follows the same supported arc backwards.
// Let the hip settle while the torso is still rising. The hands do not
// release until the load has moved back over the knees.
function floorToSeat(
  t: number,
  final = false,
  point = 0,
  hands?: Placement | { between: Variant | undefined },
) {
  const b = seated(
    curve(t, [0, 0], [0.35, 0.395], [0.67, 0.665], [1, 1]),
    final,
    point,
    undefined,
    hands && 'leftKnee' in hands ? hands : undefined,
    0.113 * handoff(t, 0.132, 0.369, 0.646),
  )
  if (hands && 'between' in hands) {
    const knee = betweenSurface(hands.between) === 'lutut'
    const left = betweenLeftPose(hands.between)
    b.arm[0] = knee ? openKneeHand(b, -1) : openThighHand(b, -1)
    b.arm[1] =
      left === 'open'
        ? openKneeHand(b, 1)
        : left === 'cup'
          ? leftSeatHand(b, false, true)
          : openThighHand(b, 1)
    // Clear the sloping thigh until the pelvis has settled. The cupped
    // palm follows the left kneecap, independent of the right wrist.
    for (const a of b.arm) if (a.thigh) a.wrist.y += 0.002 * (1 - between(t, 0.927, 1))
  }
  b.bend = curve(
    t,
    [0, 1.9174],
    [0.176, 1.663],
    [0.314, 1.453],
    [0.385, 1.326],
    [0.516, 0.882],
    [0.784, 0.247],
    [0.989, 0.057],
  )
  b.look = curve(t, [0, -0.0824], [0.337, -0.008], [0.67, 0.151], [1, sittingNod]) + 0.246 * point
  b.arm = b.arm.map((rest, i) => {
    const s = sides[i]
    return path(
      t,
      [prayerTiming.release, plantedHand(s, 1 - between(t, 0.044, 0.286))],
      [0.441, reachDown(s, 0.51, 0.241, 1.952, 0.374)],
      [0.552, reachDown(s, 0.474, 0.46, 1.592, 0.613)],
      [0.705, reachDown(s, 0.371, 0.614, 1.062, 0.546)],
      [0.931, rest],
    )
  })
  return b
}
function pushHand(s: number) {
  const a = floorHand(s)
  a.wrist.set(s * 0.555, 0.0724, 1.296)
  a.pole.set(s * 0.526, 0.033, -1.264)
  return a
}
// Rise with a separate support closer to the knees. First lean forward,
// then unload the left instep. Keep both palms in place as the knee lifts.
const risesFromSeat = (prev: Motion) => prev === 'tasyahud' || prev === 'duduk'
function riseStage(p: number, prev: Motion) {
  const third = risesFromSeat(prev)
  const { start, end } = third ? prayerTiming.third : prayerTiming.rest
  return (p - start) / (end - start)
}
const riseTravel = (stage: number) => stage + 0.053 * handoff(stage, 0.546, 0.677, 0.914)
// Average speed over the interval used for the fabric's delayed sample.
export function riseSpeed(p: number, prev: Motion, lag: number) {
  const now = riseStage(p, prev)
  const before = riseStage(p - lag, prev)
  return now > before ? (riseTravel(now) - riseTravel(before)) / (now - before) : 1
}
function standFromSeat(stage: number, point: number, hands?: Placement) {
  // Move the hips back as the palms unload, then lower the heels before
  // straightening the knees. Keep the palms anchored during the push.
  const t = riseTravel(stage)
  const thigh = curve(
    t,
    [0.181, 1.153],
    [0.296, 0.877],
    [0.401, 0.713],
    [0.438, 0.697],
    [0.593, 1.232],
    [0.685, 1.309],
    [0.834, 0.879],
    [1, 0.046],
  )
  const b =
    t < 0.438
      ? seated(1 - clamp((t - 0.181) / 0.257), false, point, thigh, hands)
      : base(
          curve(t, [0.438, 1.285], [0.577, 0.815], [0.74, 0.209], [0.824, 0]),
          curve(t, [0.438, shinDown], [0.562, 1.396], [0.67, 0.996], [0.809, 0.524], [1, 0.048]),
          thigh,
          0,
        )
  // As the knees leave the rug, the shins and thighs rotate in opposite
  // directions. Guide the height through the palm release so the pelvis
  // keeps rising. Solve its depth from the knee, preserving both femurs.
  if (t >= 0.438 && t < 0.65) {
    const knee = b.leg[0].knee
    const height = curve(
      t,
      [0.438, 0.158 + thighLength * cos(0.697)],
      [0.51, 0.731],
      [0.566, 0.736],
      [0.61, 0.759],
      [0.67, 0.82],
    )
    b.hip.y = mix(height, b.hip.y, between(t, 0.58, 0.65))
    b.hip.z = knee.z - sqrt(thighLength ** 2 - (b.hip.y - knee.y) ** 2)
  }
  b.bend = curve(
    t,
    [0.008, 0.057],
    [0.129, 0.642],
    [0.228, 1.088],
    [0.4, 1.304],
    [0.563, 1.142],
    [0.698, 0.955],
    [0.856, 0.533],
    [1, 0],
  )
  b.look =
    curve(t, [0, sittingNod], [0.205, 0.075], [0.471, 0.037], [0.712, 0.118], [1, standingNod]) +
    0.246 * point
  b.arm = sides.map((s, i) => {
    const anchor = pushHand(s)
    const hand = t < 0.438 ? b.arm[i] : anchor
    const hang = reachDown(s, 0.499, 1.061, 0.478, 1.248)
    const moving = path(
      t,
      [0.006, hand],
      [0.109, reachDown(s, 0.496, 0.453, 1.013, 0.572)],
      [0.176, reachDown(s, 0.552, 0.197, 1.254, 0.347)],
      [0.226, anchor],
      [0.558, anchor],
      [0.593, reachDown(s, 0.552, 0.155, 1.257, 0.294)],
      [0.637, reachDown(s, 0.541, 0.293, 1.159, 0.621)],
      [0.717, reachDown(s, 0.512, 0.59, 0.843, 0.902)],
      [0.85, hang],
      [1, relaxed(s, b)],
    )
    if (hands && t < 0.109) moving.wrist.y += 0.037 * sin(PI * between(t, 0.006, 0.109))
    // Unroll the wrist once when unloading the palm. Position keys track
    // the retreat of the hand but should not stop its rotation mid-lift.
    if (t > 0.558 && t < 0.85) moving.q.slerpQuaternions(anchor.q, hang.q, between(stage, 0.558, 0.823))
    return moving
  })
  return b
}
function rise(p: number, prev: Motion, variant?: Variant) {
  const third = risesFromSeat(prev)
  const direct = prev === 'sujud' && variant === 'direct'
  if (!direct && !third && p < 0.316) return floorToSeat(p / 0.316)
  const t = clamp(riseStage(p, prev))
  const b = direct
    ? kneel(clamp(prayerTiming.kneesFirst - p))
    : standFromSeat(
        t,
        prev === 'tasyahud' ? 1 - between(p, 0, finger.beforeRise) : 0,
        prev === 'tasyahud' ? handPlacement(variant) : undefined,
      )
  b.arm = b.arm.map((a, i) => {
    const s = sides[i]
    const moving = third
      ? path(
          p,
          [0.509, a],
          [0.675, halfway(s)],
          [0.761, lift(s, variant)],
          [0.79, lift(s, variant)],
          [0.881, inward(s)],
          [0.995, fold(s)],
        )
      : path(
          p,
          [0.739, a],
          [
            0.877,
            arm(v(s * 0.399, 1.917, 0.513), v(-s * 0.547, 0.215, 1), Y, v(s * 0.725, -0.42, -1), 0.27),
          ],
          [0.98, fold(s)],
        )
    // Let the left hand pass inside first, with the right palm clearing
    // the other cuff until the wrists have crossed.
    if (s < 0) {
      const cross = sin(PI * moving.cover) ** 2
      moving.wrist.z += (third ? 0.026 : 0.063) * cross
      moving.wrist.y += 0.032 * cross
    }
    return moving
  })
  return b
}
function pray(m: Motion, p: number, prev: Motion, time: number, variant?: Variant): Plan {
  if (m === 'duduk' || (m === 'sujud' && prev === 'duduk')) {
    const sitting = m === 'duduk'
    const progress = bodyProgress(m, p, variant)
    const t = sitting ? clamp(progress / prayerTiming.sit) : 1 - clamp(progress / prayerTiming.second)
    const knee = betweenSurface(variant) === 'lutut'
    const b = floorToSeat(t, false, 0, { between: variant })
    if (!pointsBetween(variant)) return b
    // Sit first. Turn the right palm onto its edge, then extend just the
    // index. Unroll the hand completely before leaning forward again.
    const timing = duaTiming(variant)
    const grip = sitting
      ? between(p, timing.seated, timing.ready)
      : 1 - between(p, dua.lowered, dua.open)
    if (grip > 0) {
      const lift = sitting ? between(p, timing.ready, timing.raised) : 1 - between(p, 0, dua.lowered)
      const hand = tween(b.arm[0], rightSeatHand(b, false, knee, true), grip)
      hand.wrist.y += 0.055 * sin(PI * grip)
      hand.indexBend = 0.48 * (1 - lift)
      if (sitting && movesBetween(variant)) {
        // Only the index flexes, mostly at its base. Keep the palm supported.
        const { raised, relax, again } = repeatedDua
        hand.indexBend += 0.29 * (between(p, raised, relax) - between(p, relax, again))
      }
      b.arm[0] = hand
    }
    return b
  }
  if (m === 'sujud') {
    const b = onKnees(variant) ? kneel(p) : descend(p)
    if (afterFold(variant) && p < 0.222) {
      // Uncross the right hand just before the left, keeping the cuffs
      // forward of the shirt as the knees and hips start to bend.
      b.arm = b.arm.map((goal, i) => {
        const s = sides[i]
        const out = arm(
          v(s * 0.342, 1.869, s < 0 ? 0.529 : 0.461),
          v(-s * 0.52, -0.923, 0.162),
          v(-s * 0.81, 0.49, 0.84),
          v(s * 0.63, -0.52, -0.594),
          0.18,
          0.17,
        )
        const hand = path(p, [s < 0 ? 0.002 : 0.023, fold(s)], [0.099, out], [0.222, goal])
        // The elbows lead outward as the hands clear the folded cuffs.
        if (onKnees(variant)) hand.wrist.x += s * 0.046 * sin(PI * between(p, 0.093, 0.222))
        return hand
      })
    }
    return b
  }
  if (m === 'akhir' || m === 'tasyahud') {
    // Settle the hand first. Lifting the index must not roll the wrist,
    // break the thumb contact, or bob the head with every small movement.
    const start = liftStart(variant)
    const grip = between(p, finger.seated, finger.ready)
    const up = between(p, start, start + finger.lift)
    const b = floorToSeat(clamp(p / finger.seated), m === 'akhir', grip, handPlacement(variant))
    const dip = (at: number, width: number) => 1 - between(Math.abs(p - at), 0, width)
    const bend = movingIndex(variant)
      ? (laterIndex(variant) ? 0 : 0.22 * dip(finger.firstDip, 0.061)) +
        0.265 * dip(finger.secondDip, 0.074)
      : 0
    // The wrist rolls farther onto its edge on the flatter thigh in tawarruk.
    // Keep the small downward movement visible without rotating the palm.
    const tilt = m === 'akhir' && !restsOnRightKnee(variant) ? 1.24 : 1
    if (grip > 0) b.arm[0].indexBend = 1 - up + bend * tilt
    const nod = between(p, start - 0.065, start + finger.lift)
    b.look += 0.246 * (nod - grip)
    b.turn = (m === 'akhir' ? -0.243 : -0.171) * nod
    b.watchFinger = nod
    return b
  }
  if (m === 'salam') {
    const release = delayedSalam(variant)
      ? between(p, finger.afterSalam, 1)
      : between(p, 0, finger.beforeSalam)
    const b = seated(1, prev === 'akhir', 1 - release, undefined, handPlacement(variant))
    // Head timing is independent of the hand, including the second greeting.
    const nod = 1 - between(p, 0, 0.182)
    b.watchFinger = nod
    b.turn = (prev === 'akhir' ? -0.243 : -0.171) * nod
    b.look = sittingNod + 0.246 * nod
    b.greeting = between(p, 0.034, 0.217)
    const sweep = salamSweep(p)
    b.turn = b.turn * (1 - b.greeting) + sweep
    b.look = mix(b.look, 0.057, between(p, 0.024, 0.242))
    b.tilt = -0.016 * sin(sweep)
    return b
  }
  if (m === 'bangkit') return rise(p, prev, variant)
  if (m === 'ruku' || m === 'itidal') {
    const r = m === 'ruku'
    const { lower, end } = prayerTiming[m]
    const t = r ? clamp((p - lower) / (end - lower)) : 1 - clamp(p / 0.486)
    const f = smooth(t)
    const b = standing(f)
    b.look = standingNod * (1 - between(f, 0, 0.93))
    b.arm = sides.map((s) => {
      if (r && p < lower) return path(p, [0, fold(s)], [0.096, inward(s)], [0.213, lift(s, variant)])
      if (!r && p > 0.486)
        return afterFold(variant)
          ? path(p, [lower, lift(s, variant)], [0.746, inward(s)], [end, fold(s)])
          : path(p, [lower, lift(s, variant)], [0.75, halfway(s)], [end, relaxed(s, b)])
      const mid = arm(
        v(s * 0.44, 1.675, 0.562),
        v(-0.14 * s, -0.94, 0.23),
        v(-s, 0.09, 0.11),
        v(s * 0.78, -0.54, -0.39),
        0.17,
        0.51,
      )
      const ready = arm(
        v(s * 0.308, 1.125, 0.211),
        v(-0.08 * s, -1, 0.027),
        v(-s, 0, 0.13),
        v(s * 0.78, -0.12, -0.37),
        0.23,
        0.78,
      )
      return path(t, [0, lift(s, variant)], [0.49, mid], [0.759, ready], [1, bowHand(s, b)])
    })
    return b
  }
  const b = standing()
  if (m === 'sapa') {
    const wave = sin(time * 4.32),
      sway = sin(time * 2.16)
    b.tilt = 0.014 + 0.013 * sway
    b.turn = -0.068 + 0.029 * sway
    b.look = 0.018 + 0.026 * cos(time * 2.16)
    b.bend = 0.014 * sway
    b.arm[0] = arm(
      v(-0.799 + 0.094 * wave, 2.711 + 0.026 * sway, 0.392),
      v(-0.12 + 0.447 * sin(time * 4.32 - 0.26), 1, 0.083),
      v(1, 0, 0.065),
      v(-1, -0.93, -0.14),
      0.099 + 0.048 * wave,
      0.73,
    )
    b.arm[1] = arm(
      v(0.467, 1.555, 0.21 + 0.03 * sway),
      v(-0.094, -1, 0.179),
      v(0, 0, 1),
      v(0.92, -0.36, -1),
      0.33,
      0.19,
    )
  }
  if (m === 'takbir')
    b.arm = b.arm.map((a, i) => {
      const s = sides[i]
      return path(
        p,
        [0.014, a],
        [0.17, halfway(s)],
        [0.354, lift(s, variant)],
        [prayerTiming.takbir.lower, lift(s, variant)],
        [0.666, inward(s)],
        [prayerTiming.takbir.end, fold(s)],
      )
    })
  if (m === 'sedekap') b.arm = sides.map(fold)
  return b
}
// Face and scalp targets follow the head in model units, even during a nod.
function headFrame(b: Plan, p: number) {
  const neck = b.hip.clone().add(v(0, ukuran.leher + breathing(p, b.bend)).applyAxisAngle(X, b.bend))
  const pitch = rotX(b.bend + b.look)
  return { pitch, onHead: (pt: Vector3) => pt.applyQuaternion(pitch).add(neck) }
}
// Keep the body, fabric and teaching aids on the same part of each stroke.
export function headStroke(t: number) {
  const travel = between(t, wipe.front, wipe.back) - between(t, wipe.return, wipe.frontAgain)
  return { travel, theta: 0.52 + 2.693 * travel }
}
export function faceStroke(t: number) {
  const lift = between(t, 0.103, 0.416) - between(t, 0.765, 1)
  const wipe = between(t, 0.424, 0.782)
  const draw = between(t, 0.476, 0.65) - between(t, 0.712, 0.875)
  return { lift, wipe, cheek: sin(PI * wipe), draw }
}

function wipeHead(b: Plan, t: number, scoop: (s: number) => Target, rest: (s: number) => Target) {
  const lift = between(t, 0.035, wipe.front)
  const { travel, theta } = headStroke(t)
  const ears = between(t, wipe.toEars, wipe.ears)
  const stroke = between(t, 0.746, wipe.finish)
  const lower = between(t, wipe.release, 1)
  const hold = lift * (1 - lower)
  b.bend += (0.039 + 0.024 * travel - 0.053 * ears) * hold
  b.look += (0.152 + 0.273 * travel - 0.234 * ears) * hold
  const { pitch, onHead } = headFrame(b, t)
  b.splash = 1 - lift

  b.arm = sides.map((s) => {
    // Fit a tangent to the hair at the ball of the palm. The fingers
    // follow the curve, and the thumbs stay on the outside of the pair.
    const u = 0.12 + 0.07 * between(travel, 0.05, 0.885)
    const rx = 0.348,
      ry = 0.381,
      rz = 0.339
    const r = sqrt(1 - (u / rx) ** 2)
    const contact = v(-0.026 + s * u, 0.397 + ry * r * sin(theta), 0.041 + rz * r * cos(theta))
    const normal = v((s * u) / rx ** 2, (r * sin(theta)) / ry, (r * cos(theta)) / rz).normalize()
    const tangent = v(0, ry * cos(theta), -rz * sin(theta)).normalize()
    const width = normal.clone().cross(tangent).multiplyScalar(-s)
    const fingers = tangent
      .addScaledVector(
        width,
        -0.193 - 1.092 * between(travel, 0, 0.93) - 0.451 * between(travel, 0.51, 1),
      )
      .normalize()
    const out = normal.clone().cross(fingers).multiplyScalar(-s)
    fingers.addScaledVector(normal, -0.129).normalize()
    const fit = curve(
      travel,
      [0, 0.052],
      [0.23, 0.055],
      [0.39, s === 1 ? 0.049 : 0.055],
      [0.57, s === 1 ? 0.046 : 0.051],
      [0.85, 0.055],
      [1, s === 1 ? 0.06 : 0.056],
    )
    const wrist = onHead(contact.addScaledVector(normal, fit).addScaledVector(fingers, -0.088))
    const scalp = arm(
      wrist,
      fingers.applyQuaternion(pitch),
      out.applyQuaternion(pitch),
      v(
        s * (0.373 + 0.672 * between(travel, 0.11, 0.73) + 0.136 * sin(PI * travel)),
        -0.615 + 1.88 * travel,
        0.933 + 0.675 * travel + 0.441 * sin(PI * travel),
      ),
      curve(
        travel,
        [0, 0.303],
        [0.206, 0.315],
        [0.385, 0.413],
        [0.56, 0.381],
        [0.764, 0.315],
        [1, 0.293],
      ),
      0.046,
    )
    scalp.scalp = 1

    // The two ears on the source mesh are slightly offset. Pivot around
    // the pad of the index finger while the thumb sweeps behind the rim.
    const bowl = v(
      s * 0.35,
      (s < 0 ? 0.277 : 0.325) + 0.03 * stroke,
      (s < 0 ? 0.117 : 0.082) - (s < 0 ? 0.018 : 0.02) * stroke,
    )
    const phi = -0.468 + 0.666 * stroke
    const ear = arm(
      onHead(bowl),
      v(0, cos(phi), sin(phi)).applyQuaternion(pitch),
      v(0.083 * s, sin(phi), -cos(phi)).applyQuaternion(pitch),
      v(s * 0.78, -1.21, 0.368 - 0.331 * stroke),
      0.47,
      0.36,
    )
    ear.wrist.sub(v(0.129, 0.058, 0.113 * s).applyQuaternion(ear.q))
    ear.ear = 1

    const approach = arm(
      v(0.32 * s, 2.025, 0.887),
      v(0.042 * s, 1, 0.283),
      v(s, 0.042, -0.471),
      v(s * 0.392, -1.05, 0.29),
      0.246,
      0.18,
    )
    const around = arm(
      v(0.497 * s, 2.17, 0.728),
      v(-0.08 * s, 0.919, -0.326),
      v(0.42 * s, -0.18, -1),
      v(s * 0.378, -0.924, 0.754),
      0.308,
      0.187,
    )
    const away = arm(
      v(0.541 * s, 1.804, 0.627),
      v(-0.19 * s, 0.436, 0.886),
      v(-s * 0.18, 1, -0.46),
      v(s * 0.887, -0.845, -0.391),
      0.32,
      0.165,
    )
    if (t < wipe.front) return path(t, [0.035, scoop(s)], [0.121, approach], [wipe.front, scalp])
    if (t < wipe.toEars) return scalp
    if (t < wipe.ears) {
      const a = path(t, [wipe.toEars, scalp], [0.676, around], [wipe.ears, ear])
      a.wrist.z += 0.023 * sin(PI * between(t, wipe.toEars, 0.676))
      a.wrist.x += 0.024 * s * sin(PI * between(t, 0.676, wipe.ears))
      return a
    }
    if (t < wipe.release) return ear
    return path(t, [wipe.release, ear], [0.945, away], [1, rest(s)])
  })
}
const breathing = (p: number, bend: number) =>
  0.009 * sin(4 * PI * p) * sin(PI * p) ** 2 * (1 - clamp(bend))

// Both the dressed demonstration and the articulated teaching model use
// the same order, timing and release for the four spaces on each foot.
export function toeStroke(p: number, hold = 0) {
  const { t, side, idx } = cycle('kaki', p)
  const local = ((idx % 3) + t) / 3
  const time = local / 2
  const visits = toeContacts.map((at) => 1 - between(Math.abs(time - at), 0.003, 0.0165))
  const index = (i: number) => (side < 0 ? 3 - i : i)
  const order = (values: number[]) =>
    curve(
      time,
      ...toeContacts.flatMap((at, i): [number, number][] => {
        const value = values[index(i)]
        return hold
          ? [
              [at - hold, value],
              [at + hold, value],
            ]
          : [[at, value]]
      }),
    )
  return {
    side,
    local,
    t,
    cleaning: between(local, 0.241, 0.366) - between(local, 0.631, 0.757),
    press: Math.max(...visits),
    x: side * order([-0.051, -0.004, 0.037, 0.074]),
    z: order([0.352, 0.345, 0.333, 0.319]),
    fan: [0, 1, 2, 3, 4].map((i) =>
      visits.reduce((sum, w, j) => sum + w * (i <= index(j) ? -1 : 1) * 0.237, 0),
    ),
  }
}

function wash(m: Motion, p: number): Plan {
  const { t, side, idx } = cycle(m, p)
  const hip = v(0, 0.848, -0.015)
  const foot = m === 'kaki'
  const local = ((idx % 3) + t) / 3
  const high = foot ? between(local, 0, 0.143) - between(local, 0.883, 1) : 0
  const stroke = foot ? toeStroke(p) : null
  const cleaning = stroke?.cleaning ?? 0
  const heel = between(t, 0.057, 0.675) - between(t, 0.746, 0.998)
  const legs: Leg[] = sides.map((s) => {
    const f = side === s ? high : 0
    const b = solve(
      hip.clone().add(v(panggul * s)),
      v(
        s * mix(0.26, 0.048 - 0.026 * cleaning, f),
        0.135 + 0.481 * f,
        0.704 + mix(0.136 + 0.187 * heel, 0.083, cleaning) * f,
      ),
      v(s * (0.16 + 0.33 * f), 0.19, 1),
      paha,
      betis,
    )
    return {
      knee: b.mid,
      ankle: b.end,
      pitch: (0.102 - 0.196 * cleaning) * f,
      yaw: s * 0.071 * (1 - f),
      toes: 0,
    }
  })
  const b = body(hip, legs, 0.143)
  b.look = 0.255
  const rest = (s: number) => {
    const knee = b.leg[s < 0 ? 0 : 1].knee
    return arm(
      v(knee.x, knee.y + 0.32, knee.z - 0.297),
      v(-s * 0.028, -0.345, 1),
      v(-s, 0, 0),
      v(0.79 * s, -0.25, -1),
      0.14,
      0.1,
    )
  }
  const scoop = (s: number) =>
    arm(
      v(0.115 * s, 1.512, 0.856),
      v(-s * 0.138, 0.049, 1),
      v(s, 0, 0.14),
      v(s * 0.566, -1, -0.19),
      0.41,
      0.035,
    )
  b.water = 1
  b.arm = sides.map(rest)
  if (m === 'siap' || m === 'tutup') {
    const open = m === 'siap',
      f = between(p, 0.3, 0.56)
    const a = arm(
      v(-0.229, 2.018, 1.004),
      v(0.412, 0.382, 1),
      v(0.348, 0.827, -0.4),
      v(-0.66, -1, 0.04),
      0.25 + 0.54 * sin(f * PI),
      0.3,
    )
    a.q.multiply(rotX((open ? 1 : -1) * (0.39 - f * 0.915)))
    b.arm[0] = path(p, [0.041, rest(-1)], [0.298, a], [0.581, a], [0.923, rest(-1)])
    b.water = open ? between(p, 0.385, 0.53) : 1 - between(p, 0.413, 0.562)
  }
  if (m === 'tangan') {
    // Both palms share one contact plane under the tap. Slide them in
    // opposite directions and roll together to wet the backs of the hands.
    const f = sin(t * 2 * PI),
      g = cos(t * 2 * PI)
    // First spread and stagger the fingers, then curl them into the
    // opposite spaces. Release the curl before sliding the palms again.
    const spread = between(t, 0.2, 0.427) - between(t, 0.626, 0.812)
    const lock = between(t, 0.348, 0.492) - between(t, 0.554, 0.693)
    const forward = v(0, 0.13, 1).normalize()
    const normal = X.clone().applyAxisAngle(forward, mix(1.029 * f, 0.332 + 0.42 * f, spread))
    const up = forward.clone().cross(normal)
    const middle = v(0.026 * g, 1.498 + 0.022 * g, 0.905 + 0.036 * sin(4 * PI * t))
    b.arm = sides.map((s) => {
      const wrist = middle
        .clone()
        .addScaledVector(normal, 0.063 * s)
        .addScaledVector(forward, s * mix(0.065 * g, 0.009 * sin(6 * PI * t), spread))
        .addScaledVector(up, s * mix(0.023 * f, (idx === 1 ? 1 : -1) * 0.0192, spread))
      const a = arm(
        wrist,
        forward.clone().addScaledVector(normal, -s * 0.079),
        up,
        v(s * 0.422, -1, -0.36),
        mix(0.102, 0.043, spread),
        mix(0.167, 1, spread),
      )
      a.paired = 1
      a.weave = lock
      return path(p, [0, rest(s)], [0.095, a], [0.917, a], [1, scoop(s)])
    })
    b.splash = 1.041 + 0.015 * g
  }
  if (m === 'wajah' || m === 'mulut') {
    const both = m === 'wajah'
    const { lift, wipe, cheek, draw } = faceStroke(t)
    b.bend += 0.059 * lift
    b.look += both ? 0.059 * lift : 0.087 * lift - 0.162 * draw
    const { pitch, onHead } = headFrame(b, p)
    b.arm = sides.map((s) => {
      const start = scoop(s)
      if (!both && s === 1) return tween(start, rest(s), between(p, 0, 0.124) - between(p, 0.884, 1))
      const a = both
        ? arm(
            onHead(
              v(
                s * (0.114 + 0.083 * cheek),
                0.262 - 0.33 * wipe,
                curve(wipe, [0, 0.41], [0.45, 0.353], [0.75, 0.313], [1, 0.272]),
              ),
            ),
            v(0.111 * s, 1, -0.098 + 0.575 * wipe - 0.108 * cheek).applyQuaternion(pitch),
            v(s, 0, -0.302 - 0.271 * cheek).applyQuaternion(pitch),
            v(s * 0.424, -0.99, 0.227),
            0.218,
            0.087,
          )
        : arm(
            onHead(v(-0.146, 0.175 + 0.091 * draw, 0.395 + 0.018 * draw)),
            v(1, 0.363, 0.196).applyQuaternion(pitch),
            v(-0.367, 0.79, 0.584).applyQuaternion(pitch),
            v(-0.682, -1, 0.103),
            0.255,
            0.108,
          )
      const r = tween(start, a, lift)
      r.wrist.z += 0.044 * sin(PI * lift)
      return r
    })
    b.splash = 1 - lift
    if (lift > 0.737)
      b.mark = onHead(
        both
          ? v(-0.126 - 0.075 * cheek, 0.486 - 0.342 * wipe, 0.33)
          : v(0.016, 0.249 + 0.079 * draw, 0.373),
      )
  }
  if (m === 'siku') {
    const f = between(t, 0.085, 0.713) - between(t, 0.795, 1)
    const move = between(local, 0, 0.063) - between(local, 0.923, 1)
    b.turn = side * 0.163 * move
    const steady = arm(
      v(side * 0.127, 1.496 + 0.088 * f, 0.885 - 0.064 * f),
      v(-side * 0.314, 0.18, 1),
      v(0.13 * side, 1, -0.118),
      v(0.564 * side, -1, -0.19),
      0.176,
      0.245,
    )
    const active = reach(b, side, steady)
    const contact = active.wrist
      .clone()
      .lerp(active.elbow, f)
      .add(v(-side * 0.129, 0.131, 0.131 * (1 - f)))
    const rub = arm(
      contact,
      v(side, -0.157, 0.182),
      v(0, 0, -1),
      v(-side * 0.521, -1, 0.105),
      0.538,
      0.2,
    )
    b.arm = sides.map((s) => tween(scoop(s), s === side ? steady : rub, move))
    b.splash = 1 - 0.3 * f
    if (move > 0.33)
      b.mark = active.wrist
        .clone()
        .lerp(active.elbow, f)
        .add(v(0, 0.045, 0.19 * (1 - f)))
  }
  if (m === 'usap') wipeHead(b, t, scoop, rest)
  if (foot) {
    const leg = legs[side < 0 ? 0 : 1]
    const wipe = heel
    b.lean = -side * 0.56 * high
    b.bend += 0.58 * high
    b.look -= 0.17 * high
    b.turn = -side * 0.231 * high
    b.tilt = side * 0.286 * high
    b.arm = sides.map((s) => {
      const a = arm(
        leg.ankle.clone().add(v(s * (0.137 - 0.014 * wipe), 0.118, 0.295 - 0.274 * wipe)),
        v(-s * 0.18, -1, -0.12),
        v(0, 0.041, 1),
        v(s * 0.95, -0.112, s === side ? 0.514 : 0.851),
        0.273 + 0.18 * wipe,
        0.279,
      )
      return tween(rest(s), a, high)
    })
    if (stroke && cleaning > 0) {
      const { press, x, z, fan } = stroke
      leg.fan = fan
      const tip = v(x, mix(0.001, -0.111, press), z + 0.007 * (1 - press))
        .applyAxisAngle(X, leg.pitch)
        .add(leg.ankle)
      const active = arm(
        tip,
        v(-0.284, -1, -0.104),
        v(0.919, -0.304, 0.392),
        v(0.63, -0.14, 0.77),
        0.44,
        0.56,
      )
      active.pinky = 1
      active.wrist = tip.clone().sub(v(0.258, -0.084, 0.022).applyQuaternion(active.q))
      const hold = arm(
        leg.ankle.clone().add(v(-0.123, 0.08, 0.091)),
        v(0.075, -1, 0.17),
        v(0, 0.18, 1),
        v(-0.67, -0.14, 0.53),
        0.301,
        0.2,
      )
      b.arm[0] = tween(b.arm[0], hold, cleaning)
      b.arm[1] = tween(b.arm[1], active, cleaning)
    }
    b.splash = mix(0.106 + 0.023 * wipe, 0.119, cleaning) * high
    if (high > 0.63 && cleaning < 0.25)
      b.mark = leg.ankle.clone().add(v(0.016, 0.01, 0.287 - 0.285 * wipe))
  }
  return b
}
export function pose(m: Motion, p: number, prev: Motion = 'tegak', time = 0, variant?: Variant): Pose {
  const b = wudu.includes(m) ? wash(m, p) : pray(m, p, prev, time, variant)
  b.breath = m === 'sapa' ? 0.008 * sin(time * 2.16) : breathing(p, b.bend)
  const arm = b.arm.map((a, i) => reach(b, sides[i], a))
  if (
    arm[0].point &&
    (m === 'tasyahud' || m === 'akhir' || m === 'salam' || (prev === 'tasyahud' && m === 'bangkit'))
  )
    arm[0].tasyahud = true
  if (arm[0].point && (hasFist(variant) || (pointsBetween(variant) && !ringBetween(variant))))
    arm[0].clench = true
  return { ...b, arm, motion: m, progress: p, previous: prev, variant }
}
