import * as T from 'three'
import {
  basis,
  between,
  curve,
  cycle,
  faceStroke,
  headStroke,
  mix,
  rotX,
  solve,
  ukuran,
  v,
  type Pose,
} from './gerak.ts'

import { wipe } from './usap.ts'
const { sin, PI } = Math
type Arm = Pose['arm'][number]

export function place(a: Arm) {
  const { mid, end } = solve(a.shoulder, a.wrist, a.pole, ukuran.lengan, ukuran.hasta, 0.032)
  a.elbow = mid
  a.wrist = end
  return a
}

// Rotate the hand and the crossbar about the same stem. The fingers
// approach the outer end from the side, away from the metal spout.
export const tapAngle = (water: number) => -0.34 * water
export function turnTap(b: Pose): Pose {
  const p = b.progress
  const take = between(p, 0.041, 0.298) - between(p, 0.581, 0.923)
  const turn = new T.Quaternion().setFromAxisAngle(v(0, 1), tapAngle(b.water))
  const stem = v(0, 2.118, 1.17)
  const goal = v(-0.3895, -0.049, -0.254).applyQuaternion(turn).add(stem)
  const a = b.arm[0]
  const wrist = a.wrist.clone().addScaledVector(goal.sub(v(-0.229, 2.018, 1.004)), take)
  wrist.x -= 0.076 * sin(PI * take)
  const q = basis(v(0.028, -0.345, 1), v(1)).slerp(
    turn.multiply(basis(v(0.43, 0.19, 1), v(0.19, 1, -0.25))),
    take,
  )
  const right = place({ ...a, wrist, q, curl: mix(0.14, 0.33, take), spread: mix(0.1, 0.13, take) })
  return { ...b, arm: [right, b.arm[1]] }
}

// Roll the elbows out beside the shirt as the hands settle on the knees.
export function lapArms(b: Pose): Pose {
  return {
    ...b,
    arm: b.arm.map((a, i) => {
      const rest = (1 - between(a.wrist.y, 1.17, 1.44)) * (1 - a.paired)
      if (!rest) return a
      const s = i ? 1 : -1
      const shoulder = a.shoulder.clone().add(v(s * 0.03 * rest))
      const pole = a.pole.clone().add(v(s * 0.46 * rest))
      const wrist = a.wrist.clone().add(v(0, i * 0.006 * rest))
      return place({ ...a, shoulder, pole, wrist })
    }),
  }
}

// The first stroke leaves time to turn the hand over. Release the last
// stroke before swapping arms. In the middle, glide back over the cuff.
export function sleeveStroke(p: number) {
  const { side, t, idx } = cycle('siku', p)
  const repeat = idx % 3
  const local = repeat + t
  const reach = between(local, 0, 0.218) - between(local, 2.767, 3)
  const travel = between(t, repeat === 0 ? 0.212 : 0.065, 0.708) - between(t, 0.777, 1)
  const release = sin(PI * between(t, 0.777, 1))
  return { side, reach, travel, release }
}

export function armWash(arms: Arm[], p: number, rolled = false) {
  const { side, reach, travel, release } = sleeveStroke(p)
  const [held, free] = side < 0 ? arms : [arms[1], arms[0]]
  const transition = sin(PI * reach)
  for (const [i, a] of arms.entries()) {
    const s = i ? 1 : -1
    a.wrist.set(0.115 * s, 1.512, 0.856)
    a.q.copy(basis(v(-s * 0.138, 0.049, 1), v(s, 0, 0.14)))
    if (rolled) a.shoulder.x += s * 0.063 * reach
    a.pole.set(s * (rolled ? 0.566 + 0.54 * reach : 1.106), -1, -0.19)
  }
  held.wrist.lerp(v(side * 0.177, 1.431 + 0.144 * travel, 0.845 - 0.028 * travel), reach)
  held.wrist.x += side * 0.051 * transition
  // Turn the bare fingertips into the stream at the spout.
  held.q.slerp(basis(v(-side * (rolled ? 0.61 : 0.17), 0.023, 1), v(side, 0.41, 0.136)), reach)
  held.open = 0.8 * reach
  held.curl = mix(0.41, 0.122, reach)
  held.spread = mix(0.035, 0.148, reach)
  place(held)

  // Use the solved forearm rather than an independent wrist path. The
  // fingers pass from the knuckles along the fabric to the elbow.
  const along = held.elbow.clone().sub(held.wrist)
  const target = held.wrist.clone().addScaledVector(along, travel * 0.892)
  target.z += 0.155 * (1 - between(travel, 0, 0.42))
  const direction = v(side, -0.097 - 0.45 * travel, 0.135)
  const turn = basis(direction, v(0, 0, -1))
  target.addScaledVector(direction.normalize(), -0.163)
  target.y +=
    curve(
      travel,
      [0, 0.167],
      [0.14, 0.195],
      [0.22, 0.175],
      [0.31, 0.17],
      [0.52, 0.17],
      [0.81, 0.18],
      [1, 0.19],
    ) +
    0.028 * release +
    0.006 * between(travel, 0.45, 0.84)
  if (rolled) {
    // Follow the narrower forearm, then clear the thick rolled cuff with the thumb.
    target.y += curve(
      travel,
      [0, 0.004],
      [0.136, 0.01],
      [0.23, -0.009],
      [0.33, -0.033],
      [0.57, -0.03],
      [0.74, -0.019],
      [0.85, 0.002],
      [1, 0.011],
    )
    target.z += 0.026 * between(travel, 0.73, 1)
  }
  target.z += 0.142 * travel
  free.wrist.lerp(target, reach)
  free.wrist.x -= side * 0.078 * transition
  free.wrist.y += (0.186 + 0.079 * travel + 0.102 * reach ** 4) * transition
  free.wrist.z -= (0.165 - 0.166 * travel) * transition * (1 - between(reach, 0.86, 1))
  free.pole.lerp(v(-side * 1.04, -0.14 + 1.06 * travel, 1.82 + 1.41 * travel), reach)
  free.q.slerp(turn, reach * (2 - reach))
  free.open = 0.7 * reach
  free.curl = mix(0.41, 0.317 - 0.128 * travel + 0.047 * travel ** 4, reach)
  free.spread = mix(0.035, 0.129, reach)
  place(free)
  limitWrist(free)
}

export function limitWrist(free: Arm) {
  const flow = free.wrist.clone().sub(free.elbow).normalize()
  const fingers = v(1).applyQuaternion(free.q)
  const bend = flow.angleTo(fingers)
  if (bend > 1.028) {
    const limit = 1.028 + 0.116 * (1 - Math.exp(-(bend - 1.028) / 0.116))
    const ease = new T.Quaternion().setFromUnitVectors(fingers, flow)
    free.q.premultiply(new T.Quaternion().slerp(ease, 1 - limit / bend))
  }
}

// The chin recedes from the plane of the cheeks. Turn the fingertips in
// as the wrists lower and keep the cuffs outside the top of the bib.
function faceWash(a: Arm, b: Pose, side: number) {
  const { lift, wipe, cheek } = faceStroke(cycle('wajah', b.progress).t)
  const pitch = rotX(b.bend + b.look)
  const neck = v(0, ukuran.leher + b.breath)
    .applyQuaternion(rotX(b.bend))
    .add(b.hip)
  const depth = curve(wipe, [0, 0.419], [0.22, 0.404], [0.48, 0.384], [0.74, 0.375], [1, 0.364])
  const target = v(side * (0.115 + 0.06 * cheek + 0.015 * wipe), 0.262 - 0.288 * wipe, depth)
    .applyQuaternion(pitch)
    .add(neck)
  a.wrist.set(0.115 * side, 1.512, 0.856).lerp(target, lift)
  a.wrist.z += (0.05 - 0.152 * (1 - wipe) * (1 - lift)) * sin(PI * lift)
  const direction = v((0.09 - 0.201 * wipe) * side, 1, -0.105 + 0.274 * wipe - 0.062 * cheek)
  a.q.slerp(pitch.multiply(basis(direction, v(side, 0, -0.298 - 0.233 * cheek))), lift)
  a.pole.x -= side * (0.28 - 0.51 * wipe) * lift
  a.pole.z += 0.31 * lift * wipe
  a.open = 0.72 * lift
  a.curl -= 0.06 * lift
}

// Match the hand shape and the route around the tap in both examples.
export function rinseHand(a: Arm, b: Pose, side: number) {
  const p = b.progress
  if (b.motion === 'tangan') {
    // Open the cuffs in an arc before bringing the palms together.
    // Offset the fingertips by half a space, reversing on the second pass.
    const { idx } = cycle('tangan', p)
    const roll = (idx === 1 ? 1 : -1) * side
    const opening = sin(PI * a.paired)
    a.q.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), 0.0245 * roll * a.weave))
    // Slightly open the plane of the palms as they slide past each other.
    const release = a.paired * (1 - a.weave)
    a.q.multiply(new T.Quaternion().setFromAxisAngle(v(0, 1), side * 0.006 * release))
    a.wrist.x += side * 0.081 * opening
  }
  if (b.motion === 'wajah') faceWash(a, b, side)
  if (b.motion === 'mulut' && side < 0) {
    // Keep the cupped fingers behind the spout on the way up and down.
    const { lift: scoop } = faceStroke(cycle('mulut', p).t)
    a.wrist.z -= 0.17 * sin(PI * scoop)
    const near = between(a.wrist.y, 1.56, 1.82)
    a.wrist.z += near * (0.017 + 0.115 * (1 - between(a.wrist.z, 0.428, 0.591)))
  }
}

// The crown and the ear rims are asymmetric on the imported head. Keep
// the hands tangent while the elbows open on either side of the temples.
function fitWipe(a: Arm, p: number, s: number) {
  const { travel } = headStroke(p)
  if (a.scalp) {
    const open = between(travel, 0.065, 0.362) * a.scalp
    a.shoulder.x += s * 0.06 * open
    a.pole.x += s * 1.17 * open
    const height =
      s < 0
        ? curve(
            travel,
            [0, 0.0036],
            [0.12, 0.0031],
            [0.195, 0.0048],
            [0.264, 0.0094],
            [0.301, 0.0092],
            [0.39, 0.0021],
            [0.658, 0.004],
            [0.831, 0.0025],
            [1, 0.0048],
          )
        : curve(
            travel,
            [0, 0.0032],
            [0.232, 0.0047],
            [0.48, 0.0036],
            [0.77, 0.0026],
            [0.919, 0.0052],
            [0.978, 0.0063],
            [1, 0.0072],
          )
    a.wrist.addScaledVector(v(0, 0, -s).applyQuaternion(a.q), height * a.scalp)
    if (s > 0)
      a.q.multiply(new T.Quaternion().setFromAxisAngle(v(1), -0.084 * between(travel, 0.905, 1)))
  }
  if (a.ear) {
    const stroke = between(p, 0.746, wipe.finish)
    const rim =
      s < 0
        ? curve(stroke, [0, 0.0081], [0.2, 0.0062], [0.53, 0.0097], [1, 0.0105])
        : curve(stroke, [0, 0.0026], [0.49, 0.0063], [0.75, 0.0049], [1, 0.0106])
    const release = between(p, wipe.release, 0.909) - between(p, 0.909, 0.945)
    a.wrist.x += s * (rim * a.ear + 0.031 * release)
  }
}

export function rinseArms(b: Pose): Pose {
  const { motion, progress } = b
  const arm = b.arm.map((target, i) => {
    const side = i ? 1 : -1
    const a = {
      ...target,
      q: target.q.clone(),
      wrist: target.wrist.clone(),
      shoulder: target.shoulder.clone(),
      pole: target.pole.clone(),
    }
    if (motion === 'usap') {
      fitWipe(a, progress, side)
      return place(a)
    }
    const weight = motion === 'tangan' ? a.paired : faceStroke(cycle(motion, progress).t).lift
    if (motion !== 'mulut' || side < 0) {
      a.shoulder.x += side * 0.063 * weight
      a.pole.x += side * 0.54 * weight
    }
    rinseHand(a, b, side)
    return place(a)
  })
  return { ...b, arm }
}
