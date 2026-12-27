import * as T from 'three'
import { limitWrist, place } from './basuhLengan.ts'
import { basis, between, mix, rotX, socket, solve, toeStroke, ukuran, v, type Pose } from './gerak.ts'

const { sin, PI } = Math

// Set the toes down with zero speed and acceleration. Both soles stay
// planted for just under half a second while the child changes sides.
function ease(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u ** 3 * (10 + u * (6 * u - 15))
}

const footLift = (t: number) => ease(t, 0.018, 0.158) - ease(t, 0.843, 0.982)

// Times are local to one foot. The hand clears the lap before descending
// and releases the foot before it returns to the floor.
export function footStroke(p: number) {
  const stroke = toeStroke(p)
  const { local, press } = stroke
  const raise = footLift(local)
  const reach = between(local, 0.023, 0.183) - between(local, 0.82, 0.976)
  const trail = footLift(local - 0.015)
  // The head turns toward the next foot while the hands are free.
  const shift = between(p, 0.438, 0.508) - between(p, 0.508, 0.583)
  // Leave time to lower the foot after the final pass over the ankle.
  const heel =
    between(local, 0.155, 0.224) -
    between(local, 0.247, 0.31) +
    between(local, 0.733, 0.804) -
    between(local, 0.834, 0.927)
  const bow = reach * (1 - 0.079 * heel + 0.014 * press)
  return { ...stroke, raise, reach, trail, heel, bow, shift }
}

// Each hand arrives just before its fingers relax onto the fabric.
// The same load drives wrist height and the pleats beneath that hand.
function restOnKnee(p: number, s: number) {
  const offset = s * 0.002
  const settle = ease(p, 0.46 + offset, 0.492 + offset) - ease(p, 0.508 - offset, 0.54 - offset)
  return { settle, pressure: between(settle, 0.62, 1) }
}

function supportHand(s: number, heel: number, cleaning: number) {
  const wrist = v(s * (0.168 - 0.008 * heel), 0.158, mix(0.245, 0.052, heel))
  if (s < 0) wrist.lerp(v(-0.15, 0.156, 0.126), cleaning)
  return { wrist, q: basis(v(-s * 0.041, -1, -0.123), v(0, 0.05, 1)) }
}

// Both the teaching foot and the connected model put the same fingertip
// in the gap. Coordinates here are relative to the ankle, before pitching it.
function bareHand(
  s: number,
  heel: number,
  { cleaning, press, x, z }: Pick<ReturnType<typeof toeStroke>, 'cleaning' | 'press' | 'x' | 'z'>,
) {
  const { wrist, q } = supportHand(s, heel, cleaning)
  if (s > 0) {
    const finger = basis(v(-0.17, -1, -0.41), v(0.94, -0.18, 0.4))
    const tip = v(x, 0.012 - 0.122 * between(press, 0.347, 0.932), z)
    wrist.lerp(tip.sub(v(0.26, -0.069, 0.024).applyQuaternion(finger)), cleaning)
    wrist.y += 0.15 * sin(PI * cleaning)
    wrist.x += 0.134 * sin(PI * cleaning)
    q.slerp(finger, cleaning)
  }
  return { wrist, q }
}

// The detached teaching hands move with the ankle, independent of the
// hidden elbows. Open the toes first and withdraw before closing the gap.
export function guideFoot(b: Pose): Pose {
  const { side, local, t, cleaning, press, fan, x, z } = toeStroke(b.progress, 0.009)
  const reach = between(local, 0, 0.143) - between(local, 0.883, 1)
  const heel = (between(t, 0.057, 0.675) - between(t, 0.746, 0.998)) * (1 - cleaning)
  const leg = b.leg.map((l, i) =>
    i === (side < 0 ? 0 : 1) ? { ...l, fan: fan.map((angle) => angle * 1.51) } : l,
  )
  const foot = leg[side < 0 ? 0 : 1]
  const pitch = new T.Quaternion().setFromEuler(new T.Euler(foot.pitch, foot.yaw, 0, 'YXZ'))
  const arm = b.arm.map((a, i) => {
    const s = i ? 1 : -1
    const { wrist, q } = bareHand(s, heel, { cleaning, press, x, z })
    // Return both hands to the same place before the active foot switches.
    wrist.applyQuaternion(pitch).add(foot.ankle)
    wrist.lerp(v(s * 0.345, 1.19, 0.742), 1 - reach)
    wrist.y += 0.155 * sin(PI * reach)
    q.premultiply(pitch).slerp(a.q, 1 - reach)
    return { ...a, wrist, q, curl: 0.139 + 0.033 * heel, spread: 0.131, pinky: i * cleaning }
  })
  return { ...b, arm, leg }
}

// The solid sock has no individual toe slots. The demonstration follows
// the knit surface, with the exact insertions on the separate teaching foot.
export function washFeet(source: Pose, rest: Pose, bare = false): Pose {
  const p = source.progress
  const { side, raise, reach, bow, heel, cleaning, press, x, z, shift } = footStroke(p)
  const b = { ...source, arm: rest.arm, leg: rest.leg }
  b.bend = 0.143 + (bare ? 0.54 : 0.698) * bow
  // The tap remains in front of the child in the running-water view.
  // Move to one side of the spout before bending down.
  b.lean = -side * (bare ? 0.513 * between(reach, 0, 0.71) : 0.108 * bow)
  b.look = 0.255 + (bare ? 0.143 : -0.137) * bow + 0.083 * shift
  b.turn = side * 0.127 * bow + 0.108 * shift
  b.tilt = side * 0.068 * bow + 0.022 * shift
  const leg = b.leg[side < 0 ? 0 : 1]
  const hip = socket(b, side)
  const target = bare
    ? v(side * (0.048 - 0.026 * cleaning), 0.616, 0.84 + 0.187 * heel - 0.053 * cleaning)
    : v(
        side * (0.184 - 0.018 * cleaning),
        0.55 + 0.016 * cleaning,
        1.221 + 0.05 * heel - 0.019 * cleaning,
      )
  const goal = leg.ankle.clone().lerp(target, raise)
  // Clear the floor before moving the sock forward. Let the heel drop
  // only after the returning foot is back under the knee.
  goal.z += 0.038 * sin(PI * raise)
  goal.y += 0.044 * sin(PI * raise)
  const { mid, end } = solve(
    hip,
    goal,
    v(side * (0.16 + (bare ? 0.5 * raise : 0)), 0.19, 1),
    ukuran.paha,
    ukuran.betis,
  )
  leg.knee = mid
  leg.ankle = end
  leg.pitch = (-0.158 - 0.062 * cleaning + 0.045 * heel) * raise
  const toes = bare ? toeStroke(p, 0.009) : null
  if (toes) {
    // The longer big toe needs less angular spread to admit the same finger.
    const fan = 1.51 - 0.17 * between(toes.z, 0.333, 0.345) - 0.17 * between(toes.z, 0.345, 0.352)
    leg.fan = toes.fan.map((a) => a * fan)
    leg.pitch = (0.102 - 0.196 * cleaning) * raise
  }
  leg.yaw *= 1 - raise
  const pitch = rotX(leg.pitch)
  const atFoot = (point: T.Vector3) => point.applyQuaternion(pitch).add(end)
  const arch = sin(PI * reach)
  for (const [i, a] of b.arm.entries()) {
    const s = i ? 1 : -1
    a.shoulder
      .sub(b.hip)
      .applyAxisAngle(v(1), b.bend - rest.bend)
      .applyAxisAngle(v(0, 0, 1), b.lean)
      .add(b.hip)
    a.shoulder.add(v(-s * 0.034, -0.035, 0.065).multiplyScalar(reach))
    a.shoulder.y += b.breath
    const { wrist, q } = toes ? bareHand(s, heel, toes) : supportHand(s, heel, cleaning)
    if (bare && s === side) {
      // Approach the ankle from in front of the trouser hem.
      wrist.z += 0.072 * heel
      if (s < 0) {
        wrist.z += 0.082 * cleaning
        wrist.x -= 0.027 * cleaning
      }
    }
    atFoot(wrist)
    q.premultiply(pitch)
    if (i === 1 && !toes) {
      const finger = basis(v(-0.284, -1, -0.104), v(0.919, -0.304, 0.392))
      const tip = atFoot(
        v(x - 0.012, 0.055 - (0.086 + 0.009 * Math.max(x / 0.074, 0) ** 3) * press, z - 0.006),
      )
      const over = tip.sub(v(0.258, -0.084, 0.022).applyQuaternion(finger))
      wrist.lerp(over, cleaning)
      wrist.y += 0.1 * sin(PI * cleaning)
      wrist.x += 0.119 * sin(PI * cleaning)
      q.slerp(finger, cleaning)
    }
    if (i === 1) a.pinky = cleaning
    a.wrist.lerp(wrist, reach)
    a.wrist.add((bare ? v(s * 0.038, 0.36, 0.432) : v(s * 0.079, 0.253, 0.285)).multiplyScalar(arch))
    a.q.slerp(q, reach)
    a.curl = mix(a.curl, 0.139 + 0.033 * heel, reach)
    a.spread = mix(a.spread, 0.131, reach)
    a.pole.lerp(v(s * 0.63, 0.21, 1), between(reach, 0, 0.89))
    // Set the palms down in succession as both feet reach the floor.
    // Free the left hand first so its cuff clears the rising left knee.
    const { settle, pressure } = restOnKnee(p, s)
    if (settle && !bare) {
      a.wrist.addScaledVector(v(s * 0.009, -0.046, -0.011), settle)
      a.wrist.y -= 0.0075 * pressure
      a.q.slerp(basis(v(-s * 0.094, -0.445, 1), v(-s, 0.062, 0)), settle)
      a.open = settle
      a.curl = mix(a.curl, 0.189, settle)
    }
    place(a)
    if (bare) limitWrist(a)
  }
  return b
}

// The outside travels around the kneecap while the inside follows a
// shorter, rounded path behind it. Two supports share the same middle
// panel. Turning the foot never winds that panel around the ankle.
export function skirtAtFoot(b: Pose, side: number, hip: T.Vector3, past: Pose) {
  const { knee, ankle } = b.leg[side < 0 ? 0 : 1]
  const stroke = b.motion === 'kaki' ? footStroke(b.progress) : null
  const pressure = stroke ? restOnKnee(b.progress, side).pressure : 0
  const moving = stroke?.side === side
  const raise = moving ? stroke.raise : 0
  const delay = moving ? stroke.trail - raise : 0
  const sweep = moving ? stroke.cleaning * (0.63 + 0.37 * stroke.press) : 0
  // Transfer a small part of the load through the shared front panel.
  // Track each ankle independently even after the active side has changed.
  const index = side < 0 ? 0 : 1
  const drift = past.leg[index].ankle.clone().sub(ankle)
  const across = past.leg[1 - index].ankle.y - b.leg[1 - index].ankle.y
  const tug = past.arm[index].elbow.z - b.arm[index].elbow.z
  const thigh = knee.clone().sub(hip),
    shin = ankle.clone().sub(knee)
  const a = Math.atan2(thigh.y, thigh.z),
    d = Math.atan2(shin.y, shin.z)
  const cut = 0.247 * Math.tan((a - d) / 2)
  const axis = (theta: number) => v(0, Math.sin(theta), Math.cos(theta))
  const normal = (theta: number) => v(0, Math.cos(theta), -Math.sin(theta))
  const throat = knee.clone().addScaledVector(axis(a), -cut).addScaledVector(normal(a), -0.247)
  return (bone: T.Bone, i: number, t: number) => {
    const hinge = between(i, 9, 13)
    const theta = mix(a, d, hinge)
    const up = i < 9 ? 1 - t : 0
    const lower = i > 13 ? (t - 1) / 0.94 : 0
    const outer = knee
      .clone()
      .addScaledVector(normal(theta), 0.17)
      .addScaledVector(axis(theta), 0.064 * (2 * hinge - 1))
    const inner = throat.clone().addScaledVector(normal(theta), 0.07)
    if (up) {
      const depth = 0.161 + 0.084 * between(up, 0.16, 0.91)
      const along = hip.clone().lerp(knee, t)
      outer
        .copy(along)
        .addScaledVector(normal(a), depth)
        .addScaledVector(axis(a), -0.064 * t)
      inner
        .copy(along)
        .addScaledVector(normal(a), -depth)
        .addScaledVector(axis(a), -cut * t)
    }
    if (lower) {
      const wave = sin(PI * lower)
      const hem = ankle.clone().addScaledVector(axis(d), -0.065 - 0.121 * raise - 0.013 * sweep)
      hem.z += 0.042 * delay
      // Leave fabric on the inside of the lifted shin. The lower edge
      // spans both ankles, so a tight fold here cuts across the lining.
      const depth = 0.19 - 0.008 * raise + 0.008 * sweep
      outer.lerp(hem.clone().addScaledVector(normal(d), depth), lower)
      inner.lerp(hem.clone().addScaledVector(normal(d), -depth), lower)
      outer.addScaledVector(normal(d), wave * (0.018 + 0.021 * delay + 0.006 * sweep))
    }
    // Compress the outer face only, leaving the lining and the cloth
    // behind the knee in place. Release the fold toward the shin.
    const load = pressure * between(i, 5, 9) * (1 - between(i, 11, 15))
    outer.addScaledVector(normal(theta), -0.009 * load)
    const width =
      0.003 * load +
      0.194 +
      0.041 * lower +
      0.02 * between(up, 0, 1) -
      0.059 * lower * raise +
      0.017 * delay
    const cross = outer.clone().sub(inner)
    bone.position.copy(outer).lerp(inner, 0.5)
    // Keep the seat fixed. The wide hem swings farther than the knee
    // pleats, while the fabric over the still leg takes up the slack.
    const loose = lower ** 2
    bone.position.z += (0.145 * drift.z + 0.042 * across) * loose
    bone.position.x +=
      side * (0.031 * tug + 0.063 * (drift.y - across)) * (1 - up) * (0.43 + 0.57 * lower)
    bone.position.y += (0.14 * drift.y + 0.048 * across) * loose
    bone.rotation.set(Math.atan2(cross.y, -cross.z), 0, 0)
    return { width, depth: 0.5 * cross.length() }
  }
}
