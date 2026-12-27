import * as T from 'three'
import { cloth, loft, tone, type Ring } from './bentuk.ts'
import {
  basis,
  between,
  cycle,
  curve,
  faceStroke,
  headStroke,
  mix,
  pose,
  rotX,
  solve,
  ukuran,
  v,
  type Pose,
} from './gerak.ts'
import { boundary, strip } from './lenganMukena.ts'
import { footStroke, washFeet } from './kakiWudhu.ts'
import { ablution } from './materi.ts'
import { wipe } from './usap.ts'

const { sin, cos, PI, tan, min, max } = Math
const forward = v(0, 0, 1)
const berry = '#9f4071',
  cream = '#ffedc7',
  gold = '#efb349',
  plum = '#805988'
type Arm = Pose['arm'][number]

function place(a: Arm) {
  const { mid, end } = solve(a.shoulder, a.wrist, a.pole, ukuran.lengan, ukuran.hasta, 0.032)
  a.elbow = mid
  a.wrist = end
  return a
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

function armWash(arms: Arm[], p: number) {
  const { side, reach, travel, release } = sleeveStroke(p)
  const [held, free] = side < 0 ? arms : [arms[1], arms[0]]
  const transition = sin(PI * reach)
  for (const [i, a] of arms.entries()) {
    const s = i ? 1 : -1
    a.wrist.set(0.115 * s, 1.512, 0.856)
    a.q.copy(basis(v(-s * 0.138, 0.049, 1), v(s, 0, 0.14)))
    a.pole.set(s * 1.106, -1, -0.19)
  }
  held.wrist.lerp(v(side * 0.177, 1.431 + 0.144 * travel, 0.845 - 0.028 * travel), reach)
  held.wrist.x += side * 0.051 * transition
  held.q.slerp(basis(v(-side * 0.17, 0.023, 1), v(side, 0.41, 0.136)), reach)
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
    0.028 * release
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
  const flow = free.wrist.clone().sub(free.elbow).normalize()
  const fingers = v(1).applyQuaternion(free.q)
  const bend = flow.angleTo(fingers)
  if (bend > 1.028) {
    const limit = 1.028 + 0.116 * (1 - Math.exp(-(bend - 1.028) / 0.116))
    const ease = new T.Quaternion().setFromUnitVectors(fingers, flow)
    free.q.premultiply(new T.Quaternion().slerp(ease, 1 - limit / bend))
  }
}

// Keep the original contact points for the separate teaching model. On the
// dressed child the heel of the hand has to clear the extra layer and binding.
export function coveredWash(b: Pose): Pose {
  if (b.motion === 'kaki') return washFeet(b, coverArms(pose('kaki', 0)))
  return coverArms(b)
}

const durations = new Map(ablution.map((step) => [step.motion, step.seconds]))

// Sample the same path a fraction of a second earlier. No state is
// carried between renders, so a seek, pause or slow replay reproduces
// the same fold. Finish the response before the end of every step.
export function trailingWash(b: Pose): Pose {
  const seconds = durations.get(b.motion)
  if (!seconds) return b
  const time = seconds * b.progress
  const feet = b.motion === 'kaki'
  const change = feet || b.motion === 'siku'
  const edge = min(time, seconds - time, change ? Math.abs(time - seconds / 2) : Infinity)
  const range = feet ? 2.92 : 1.36
  const weight = 1 - between(edge, range * 0.65, range)
  const lag = (feet ? 0.295 : 0.157) * weight * between(seconds - time, 0, 0.54)
  if (!lag || time <= 0) return b
  return coveredWash(pose(b.motion, max(0, (time - lag) / seconds), b.previous))
}

function coverArms(b: Pose): Pose {
  const p = b.progress
  const arms = b.arm.map((arm, i) => {
    const side = i ? 1 : -1
    const a = {
      ...arm,
      q: arm.q.clone(),
      wrist: arm.wrist.clone(),
      shoulder: arm.shoulder.clone(),
      pole: arm.pole.clone(),
    }
    const lift = between(arm.wrist.y, 1.55, 2.25)
    // A paired palm can be just as low as the start of the lift. Do not
    // offset one wrist while the fingers of both hands are interlaced.
    const rest = (1 - between(arm.wrist.y, 1.16, 1.47)) * (1 - arm.paired)
    a.shoulder.x += side * (0.063 + 0.009 * lift)
    a.shoulder.y -= 0.049 * lift
    a.wrist.z += 0.217 * rest
    a.wrist.y += 0.003 * rest
    a.wrist.x += side * 0.038 * rest
    a.pole.z += 0.44 * rest
    a.pole.x += side * (0.54 + 0.07 * lift)
    if (b.motion === 'tangan') {
      // Open the cuffs in an arc before bringing the palms together.
      // Offset the fingertips by half a space, reversing on the second pass.
      const { idx } = cycle('tangan', p)
      const roll = (idx === 1 ? 1 : -1) * side
      const opening = sin(PI * arm.paired)
      a.q.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), 0.0245 * roll * arm.weave))
      // Slightly open the plane of the palms as they slide past each other.
      const release = arm.paired * (1 - arm.weave)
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
    if (b.motion === 'usap') {
      const { travel: sweep, theta } = headStroke(p)
      const pitch = rotX(b.look + b.bend)
      const normal = v(side * (0.35 + 0.24 * sweep), sin(theta), cos(theta))
        .normalize()
        .applyQuaternion(pitch)
      const crown = a.scalp
      const high = between(sweep, 0.08, 0.41)
      const back = between(sweep, 0.57, 1)
      const tilt = (0.089 + 0.126 * high - 0.152 * back) * crown
      a.q.multiply(new T.Quaternion().setFromAxisAngle(v(0, 1), -side * tilt))
      // Follow the raised embroidery at the brow, the crown, then the
      // lower folds near the nape. The model's skull is slightly asymmetric.
      const gap = curve(
        sweep,
        [0, 0.003 + 0.011 * i],
        [0.075, 0.02 + 0.014 * i],
        [0.142, 0.027 + 0.017 * i],
        [0.27, 0.052 + 0.026 * i],
        [0.36, 0.075 + 0.026 * i],
        [0.5, 0.095 + 0.021 * i],
        [0.63, 0.105 + 0.014 * i],
        [0.78, 0.096 + 0.009 * i],
        [0.91, 0.082 + 0.006 * i],
        [1, 0.09 + 0.004 * i],
      )
      a.wrist.addScaledVector(normal, gap * crown)
      a.wrist.x += side * ((0.007 + 0.029 * high) * crown + (0.092 + i * 0.005) * a.ear)
      a.ear *= 0.78
      a.pole.x += side * ((0.64 + 0.69 * high) * crown - 0.44 * a.ear)
      a.pole.z += 0.38 * sin(PI * between(p, 0.945, 1))
    }
    return b.motion === 'siku' ? a : place(a)
  })
  if (b.motion === 'siku') armWash(arms, p)
  return { ...b, arm: arms }
}

function fabric(root: T.Group, name: string, g: T.BufferGeometry, bones: T.Bone[]) {
  const m = cloth(name, 0.9)
  m.side = T.DoubleSide
  const ob = new T.SkinnedMesh(g, m)
  ob.name = name
  ob.castShadow = ob.receiveShadow = true
  ob.frustumCulled = false
  root.add(ob)
  ob.add(...bones)
  ob.updateMatrixWorld(true)
  ob.bind(new T.Skeleton(bones))
}

// The seam ring has the same coordinates and transform in both meshes.
function section(a: number, radius: number, side: number, ripple: number) {
  const fold = sin(7 * a + side * 0.71) + 0.45 * cos(4 * a + 0.3 * side)
  const r = radius * (1 + ripple * fold)
  return v(cos(a) * r, sin(a) * r, 0)
}
const sleeveRadius = 0.14
// Reconstruct the pull and the delayed return from clip time. The cloth
// has the same shape during playback, pause, reverse seek and export.
function tension(b: Pose) {
  let raise = 0,
    fall = 0,
    chin = 0,
    wrap = 0,
    press = 0,
    contact = 0,
    side = 0,
    roll = 0,
    slide = 0,
    gather = 0,
    scoop = 0,
    trail = 0,
    nose = 0
  if (b.motion === 'tangan') {
    const { t } = cycle('tangan', b.progress)
    const a = b.arm[0]
    // Both palms rotate together. The shoulders move in opposition and
    // the loose cloth follows the change of direction a little later.
    roll = -v(0, 1).applyQuaternion(a.q).x * a.paired
    slide = a.paired * cos(2 * PI * (t - 0.042)) * (1 - a.weave)
    gather = 0.46 * a.paired + 0.54 * a.weave
  } else if (b.motion === 'mulut') {
    const { t } = cycle('mulut', b.progress)
    const { lift, draw } = faceStroke(t)
    scoop = lift
    nose = draw
    trail = between(t, 0.147, 0.46) - between(t, 0.8, 1)
  } else if (b.motion === 'wajah') {
    const t = cycle('wajah', b.progress).t
    const { lift, wipe } = faceStroke(t)
    raise = lift
    chin = lift * wipe
    fall = between(t, 0.17, 0.48) - between(t, 0.803, 1)
  } else if (b.motion === 'siku') {
    const stroke = sleeveStroke(b.progress)
    side = stroke.side
    wrap = stroke.reach * stroke.travel
    contact = stroke.travel
    press = stroke.reach * between(contact, 0.1, 0.33) * (1 - 0.92 * stroke.release)
  }
  const feet = b.motion === 'kaki' ? footStroke(b.progress) : null
  return { raise, fall, chin, wrap, press, contact, side, roll, slide, gather, scoop, trail, nose, feet }
}
type Pull = ReturnType<typeof tension>

function sleeve(root: T.Group, side: number, n: number, join: T.Bone) {
  const name = 'Lengan_' + (side < 0 ? 'kanan' : 'kiri')
  // From the shoulder to the inside of the cuff. Each ring follows a
  // circular arc through the elbow instead of twisting around one point.
  const elbowRings = 16
  const lastElbow = 3 + elbowRings
  const cut: [number, number, string?, number?][] = [
    [sleeveRadius, 0.046],
    [0.133, 0.047],
    [0.136, 0.048],
    [0.122, 0.031],
    ...Array.from({ length: elbowRings }, (_, i): [number, number] => [
      0.113 + 0.003 * cos((i * PI) / 4),
      0.022,
    ]),
    [0.118, 0.046],
    [0.111, 0.042],
    [0.117, 0.053],
    [0.106, 0.057],
    [0.112, 0.054],
    [0.089, 0.032],
    [0.087, 0, berry, 0.094],
    [0.09, 0, cream, 0.087],
    [0.09, 0, cream, 0.077],
    [0.088, 0, berry, 0.071],
    [0.089, 0, berry, 0.043],
    [0.09, 0, cream, 0.038],
    [0.09, 0, cream, 0.028],
    [0.087, 0, berry, 0.021],
    [0.081, 0, berry, 0.014],
    [0.051, 0, plum, 0.01],
    [0.001, 0, plum, 0.009],
  ]
  const bones = cut.map((_, i) => {
    const bone = new T.Bone()
    bone.name = name + '_lipit_' + i
    bone.position.z = i * 0.032
    return bone
  })
  const rows: Ring[] = cut.map((r, i) => [i, 1, 1, tone(r[2] ?? plum)])
  const ids: number[] = [],
    weights: number[] = []
  const g = loft(rows, n, (p, c, a, i) => {
    const [r, w] = cut[i]
    p.copy(section(a, r, side, w))
    p.z = bones[i].position.z
    if (i === lastElbow + 11 && cos(12 * a) > 0.36) c.copy(tone(gold))
    c.multiplyScalar(
      (1 + 1.4 * w * sin(a * 7 + 0.71 * side)) *
        (i === 3 || i === lastElbow + 2 || i === lastElbow + 6 ? 0.83 : 1),
    )
    ids.push(i, 0, 0, 0)
    weights.push(1, 0, 0, 0)
  })
  // loft builds around +Y. These sections advance along +Z instead.
  const faces = g.index!.array
  for (let i = 0; i < faces.length; i += 3) {
    const b = faces[i + 1]
    faces[i + 1] = faces[i + 2]
    faces[i + 2] = b
  }
  g.computeVertexNormals()
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  fabric(root, name, g, bones)
  const out = v(0.78 * side, 0, 0.63).normalize()
  const base = new T.Quaternion().setFromUnitVectors(forward, out)
  return (a: Arm, pull: Pull, prior: Arm) => {
    const held = side === pull.side
    const reach = held ? 0 : pull.wrap
    const raisedHand = side < 0 ? pull.trail : 0
    // The right hand steadies the foot while the left hand rolls in
    // and out of the four gaps. Do not transfer that roll to the elbow.
    const foot = pull.feet
    const finger = foot && side > 0 ? foot.cleaning : 0
    const draw = foot ? foot.trail * (0.44 + 0.24 * foot.heel) + 0.27 * finger * foot.press : 0
    const bunch = draw + pull.fall * 0.75 + pull.chin * 0.25 + 0.65 * pull.gather + 0.79 * raisedHand
    const twist =
      (foot ? side * 0.19 * foot.reach * foot.heel - finger * (0.51 + 0.119 * foot.press) : 0) +
      0.52 * pull.roll +
      (side < 0 ? 0.24 * pull.scoop + 0.093 * pull.nose : 0)
    const up = a.elbow.clone().sub(a.shoulder).normalize()
    const low = a.wrist.clone().sub(a.elbow).normalize()
    // The loose sleeve lags transversely. Longitudinal movement gathers
    // fabric along the forearm instead of sliding the cuff off the hand.
    const drag = prior.wrist.clone().sub(a.wrist).lerp(prior.elbow.clone().sub(a.elbow), 0.36)
    const slide = drag.dot(low)
    drag.addScaledVector(low, -slide)
    const angle = up.angleTo(low)
    const radius = min(0.147, 0.34 / tan(angle / 2))
    const cutback = radius * tan(angle / 2)
    const start = a.elbow.clone().addScaledVector(up, -cutback)
    const end = a.elbow.clone().addScaledVector(low, cutback)
    const axis = up.clone().cross(low).normalize()
    const inward = axis.clone().cross(up)
    const upper = new T.Quaternion().setFromUnitVectors(out, up).multiply(base)
    const lower = new T.Quaternion().setFromAxisAngle(axis, angle).multiply(upper)
    const seam = a.shoulder.clone().addScaledVector(up, 0.186)
    const raised = between(a.elbow.y, 1.87, 2.13)
    // Bring the join forward as the opposite hand reaches across the
    // chest. Keep the entire edge in front of the loose shoulder fold.
    if (pull.side) seam.z += 0.094 * between(-side * a.wrist.x, 0.095, 0.368)
    seam.x += side * 0.055 * between(-side * a.wrist.x, 0.04, 0.28)
    seam.x += side * (0.028 * (1 - between(angle, 1.94, 2.24)) + 0.064 * raised)
    const down = 1 - between(a.elbow.y, 1.41, 1.67)
    seam.z += 0.042 * down
    seam.x += 0.046 * side * down
    const flex = between(angle, 1.45, 2.47)
    const gravity = between(low.y, -0.28, 0.98)
    for (const [i, bone] of bones.entries()) {
      if (i < 4) {
        const f = i / 3
        bone.position.copy(seam).lerp(start, f)
        bone.quaternion.copy(base).slerp(upper, mix(0.58, 0.92, flex) * (1 - f) + f)
      } else if (i <= lastElbow) {
        const t = (i - 3) / elbowRings
        // Distribute sections by distance along the bones. A circular centre
        // line alone would cut the corner and leave the elbow outside the
        // sleeve during the deep flexion next to the ears.
        const phi = angle * t
        const turn = new T.Quaternion().setFromAxisAngle(axis, phi)
        const half = angle / 2,
          delta = Math.abs(phi - half)
        const junction = Math.atan2(cutback, radius + 0.106)
        const pivot = Math.hypot(radius, cutback)
        const outside =
          half - delta < junction
            ? (radius + 0.106) / cos(half - delta)
            : pivot * cos(delta) + Math.sqrt(max(0, 0.106 ** 2 - (pivot * sin(delta)) ** 2))
        const support = outside - 0.106
        bone.position
          .copy(start)
          .addScaledVector(inward, radius)
          .addScaledVector(inward.clone().applyQuaternion(turn), -support)
        bone.quaternion.copy(turn).multiply(upper)
        // The outside of a bent elbow stretches taut. Leave the extra
        // material on the inside, where it can form short shallow folds.
        const crease = (bunch + 0.6 * reach) * sin(PI * t) ** 2 * sin(6 * PI * t)
        if (crease && i !== 11)
          bone.position.addScaledVector(inward.clone().applyQuaternion(turn), 0.005 * crease)
        const r = min(1, (0.86 * support) / 0.122) + 0.085 * flex * sin(PI * t) ** 2 + 0.041 * crease
        bone.scale.set(r, r, 1)
      } else {
        bone.quaternion.copy(lower)
        const cuff = cut[i][3]
        if (cuff !== undefined) {
          bone.position.copy(a.wrist).addScaledVector(low, -cuff)
          const fit = 1 - 0.33 * a.paired
          bone.scale.set(fit, fit, 1)
        } else {
          const t = (i - lastElbow) / 7
          const gather = sin(PI * t)
          bone.position
            .copy(end)
            .lerp(
              a.wrist.clone().addScaledVector(low, -0.094),
              t - (0.076 * gravity + 0.032 * bunch - 0.024 * side * pull.slide - 0.051 * draw) * gather,
            )
          bone.position.y -= (0.012 * (1 - flex) + 0.007 * reach + 0.008 * pull.gather) * gather
          const loose = gather ** 2
          bone.position.addScaledVector(drag, 0.061 * loose)
          bone.position.addScaledVector(low, 0.044 * slide * loose)
          const r =
            1 +
            0.105 * slide * loose * cos(PI * i) +
            0.052 * gravity * gather -
            0.088 * flex -
            0.146 * raised -
            0.212 * a.paired * t * t +
            gather *
              (0.045 * bunch * cos(PI * i + 1.5 * pull.chin + side * pull.slide + raisedHand) -
                0.05 * reach)
          bone.scale.set(r, r, 1)
        }
      }
      // Torsion travels through the loose part of the sleeve. Rotate the
      // entire cuff as one piece, without pulling its edge off the wrist.
      if (twist && i > 11) {
        const turn = twist * between(i, 11, lastElbow + 7)
        bone.quaternion.multiply(new T.Quaternion().setFromAxisAngle(forward, turn))
      }
      // Press the upper part of the sleeve and gather a small ridge just
      // ahead of the passing hand. Leave the wristband and elbow centred.
      if (held && pull.press && i > 11 && i < lastElbow + 7) {
        const along = a.wrist.clone().sub(bone.position).dot(low) / ukuran.hasta
        const distance = along - pull.contact
        const contact = pull.press * Math.exp(-((distance / 0.203) ** 2))
        const fold = pull.press * Math.exp(-(((distance - 0.22) / 0.135) ** 2))
        const edge = between(i, 11, lastElbow) * (1 - between(i, lastElbow + 5, lastElbow + 7))
        const r = 1 + (0.039 * fold - 0.043 * contact) * edge
        bone.scale.x *= r
        bone.scale.y *= r
        bone.position.y -= 0.003 * contact * edge
        bone.position.addScaledVector(low, -0.005 * contact * edge)
      }
    }
    join.position.copy(seam)
    join.quaternion.copy(bones[0].quaternion)
  }
}

// Rows are measured in the seated wash pose. A longer back panel hangs
// behind the stool. The front spreads over the lap below the arm openings.
export function washShawl(root: T.Group) {
  const trim = [berry, cream, cream, gold, cream, berry, berry, cream]
  const rows = [
    ...[
      0, 0.009, 0.02, 0.032, 0.044, 0.056, 0.07, 0.081, 0.096, 0.124, 0.164, 0.22, 0.285, 0.36, 0.44,
    ].map((h) => [
      0.6 + h,
      0.55 - 0.031 * between(h, 0.1, 0.51),
      0.486 - 0.029 * between(h, 0.11, 0.5),
      0.466,
    ]),
    [1.12, 0.502, 0.446, 0.434],
    [1.22, 0.474, 0.431, 0.4],
    [1.31, 0.452, 0.423, 0.375],
    [1.4, 0.443, 0.42, 0.351],
    [1.46, 0.439, 0.419, 0.332],
    [1.52, 0.44, 0.418, 0.311],
    [1.58, 0.441, 0.42, 0.297],
    [1.64, 0.443, 0.421, 0.28],
    [1.7, 0.444, 0.422, 0.269],
    [1.76, 0.448, 0.422, 0.254],
    [1.816, 0.449, 0.422, 0.237],
    [1.87, 0.435, 0.419, 0.207],
    [1.92, 0.412, 0.415, 0.183],
    [1.963, 0.381, 0.409, 0.163],
    [2.017, 0.339, 0.4, 0.141],
    [2.08, 0.308, 0.38, 0.115],
    [2.155, 0.27, 0.35, 0.089],
    [2.213, 0.217, 0.305, 0.062],
  ]
  const n = 96,
    low = 20,
    high = 28,
    width = 14
  const starts = [n / 2 - width, 0]
  const bones = rows.flatMap((_, i) =>
    [-1, 0, 1].map((s) => {
      const b = new T.Bone()
      b.name = 'Jilbab_lipatan_' + i + '_' + (s + 1)
      return b
    }),
  )
  const ids: number[] = [],
    weights: number[] = []
  const g = loft(
    rows.map(([y, x, d], i): Ring => [y, x, d, tone(trim[i] ?? '#d7749d')]),
    n,
    (p, c, a, i) => {
      const [h, span, front, back] = rows[i]
      // Round the corners of the raglan opening in the flat pattern before
      // sewing the sleeve. Spread the pull into the surrounding rows.
      const u = ((Math.asin(sin(a)) * n) / PI - width) / width
      const w = (2 * i - low - high) / (high - low)
      const radius = max(Math.abs(u), Math.abs(w))
      const round = 0.24 * (1 - between(radius, 1, 1.55))
      const angle = a - (Math.sign(cos(a)) * u * min(1, w * w) * round * width * PI) / n
      const x = cos(angle),
        f = sin(angle)
      const y = h - 0.222 * w * min(1, u * u) * round
      const lower = 1 - mix(min(1, (h - 0.6) / 0.88), between(h, 0.6, 1.48), 0.4)
      const lap = between(f, -0.69, 0.91)
      const pleat = sin(12 * a + 0.7 * h) + 0.5 * sin(21 * a - 0.38 * h)
      const fold = 1 + (0.019 + 0.029 * lower) * pleat
      const center = (front - back) * 0.5
      p.set(
        x * span * fold,
        y + (0.538 * lap + 0.005 * cos(24 * a)) * lower,
        center + f * (front - center) * fold,
      )
      if (i === 6 && cos(32 * a) > 0.1) c.copy(tone(gold))
      c.multiplyScalar((0.987 + 0.07 * pleat) * (1 - 0.19 * between(h, 1.81, 2.21)))
      const weight = between(Math.abs(x), 0, 0.92)
      ids.push(3 * i + (x < 0 ? 0 : 2), 3 * i + 1, 0, 0)
      weights.push(weight, 1 - weight, 0, 0)
    },
  )
  const tri: number[] = [],
    points = Array.from(g.attributes.position.array),
    colors = Array.from(g.attributes.color.array)
  const src = g.index!.array
  for (let k = 0; k < src.length; k += 6) {
    const x = src[k] % n,
      y = Math.floor(src[k] / n)
    if (y >= low && y < high && starts.some((j) => x >= j && x < j + width)) continue
    for (let j = 0; j < 6; j++) tri.push(src[k + j])
  }
  const sleeves = starts.map((start, i) => {
    const side = i ? 1 : -1
    const edge = boundary(start, width, low, high, n)
    const join = new T.Bone()
    join.name = 'Jahitan_wudhu_' + i
    join.position.set(side * 0.52, 1.7, 0.43)
    const id = bones.length
    bones.push(join)
    const seam = edge.map((_, k) => {
      const index = points.length / 3
      const a = (2 * PI * k) / edge.length
      points.push(...section(a, sleeveRadius, side, 0.046).add(join.position).toArray())
      colors.push(...tone('#b15d8b', 0.96 + 0.07 * sin(a * 7 + side * 0.71)).toArray())
      ids.push(id, 0, 0, 0)
      weights.push(1, 0, 0, 0)
      return index
    })
    strip(tri, edge, seam)
    return sleeve(root, side, edge.length, join)
  })
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  g.setIndex(tri)
  g.computeVertexNormals()
  fabric(root, 'Khimar_sulam', g, bones)
  return (b: Pose, past: Pose) => {
    const pull = tension(b)
    const tug = b.arm.map((arm, i) => past.arm[i].elbow.clone().sub(arm.elbow))
    const center = tug[0].clone().lerp(tug[1], 0.5)
    const turn = past.lean - b.lean
    const bendLag = past.bend - b.bend
    const feet = pull.feet
    const delay =
      b.motion === 'usap'
        ? sin(PI * between(b.progress, 0.12, wipe.back)) -
          sin(PI * between(b.progress, wipe.return, 0.68))
        : 0
    for (const [i, [h]] of rows.entries()) {
      const neck = between(h, 1.35, 2.22)
      const mid = sin(PI * between(h, 0.65, 2.15))
      const chest = sin(PI * between(h, 1.03, 2.11))
      const hem = 1 - between(h, 0.72, 1.42)
      for (let j = 0; j < 3; j++) {
        const s = j - 1
        const a = b.arm[j === 0 ? 0 : 1]
        const lift = between(a.elbow.y, 1.32, 2.12) * Math.abs(s)
        const drift = delay * mid
        const rise = 0.061 * lift * mid + 0.012 * drift
        const across = pull.wrap * (1 - s * pull.side) * 0.5
        // The near shoulder lifts first. The front panel carries less
        // tension to the far side, and the hem settles after the hand.
        const right = (1 - s) * 0.5
        const lag = pull.fall - pull.raise + (pull.trail - pull.scoop) * right
        const tuck =
          (pull.raise * 0.021 +
            across * 0.026 +
            (0.028 * pull.scoop + 0.009 * pull.nose) * right +
            0.013 * pull.gather +
            0.012 * s * pull.roll) *
          chest
        const panel = bones[3 * i + j]
        panel.quaternion.identity()
        panel.scale.z = 1
        panel.position.set(
          s * (0.017 * lift * mid + 0.011 * drift + 0.008 * pull.fall * mid) +
            pull.side * (0.018 * across * chest + 0.011 * pull.wrap * hem) -
            0.014 * pull.trail * right * mid +
            0.009 * pull.slide * hem,
          rise + b.breath * neck + tuck + (0.008 * lag + 0.007 * across) * hem,
          (b.bend - 0.143 + 0.074 * (b.look - 0.255)) * neck +
            0.021 * lift * mid -
            0.011 * drift +
            chest *
              (0.013 * pull.fall -
                0.016 * pull.chin +
                0.009 * across +
                0.016 * s * pull.slide +
                0.014 * pull.trail * right -
                0.008 * pull.nose) +
            0.016 * lag * hem,
        )
        if (feet) {
          const { bow, raise, side, trail, press } = feet
          const hinge = between(h, 0.883, 1.82)
          const near = (1 + s * side) * 0.5
          const guard = between(h, 1.14, 2.14)
          const bend = b.bend - 0.143
          const yaw = b.lean * guard
          panel.rotation.set(bend * hinge, 0, yaw, 'ZXY')
          const around = b.hip.clone().negate()
          const motion = around.clone().applyQuaternion(panel.quaternion).sub(around)
          panel.position.y +=
            motion.y + (0.047 + near * 0.126) * raise * (1 - guard) + 0.024 * (trail - raise) * hem
          panel.position.y +=
            bow *
            (0.081 * between(h, 1.27, 1.72) * (1 - between(h, 1.79, 2.16)) -
              0.044 * between(h, 0.61, 1.01) * (1 - between(h, 1.07, 1.285)))
          panel.position.x += motion.x - side * 0.017 * trail * mid
          panel.position.z =
            motion.z +
            0.021 * lift * mid +
            bow * (0.114 + 0.098 * between(h, 0.63, 1.19)) * (1 - between(h, 1.3, 1.827)) +
            (0.029 * (trail - raise) + 0.006 * press) * hem
          // Let the back fall away from the waist without moving the
          // front edge toward the hands.
          const fullness = 0.23 * bow * between(h, 0.85, 1.278) * (1 - between(h, 1.386, 1.84))
          panel.scale.z += fullness
          panel.position.addScaledVector(
            forward.clone().applyQuaternion(panel.quaternion),
            -rows[i][2] * fullness,
          )
        }
        // Let motion travel from the shoulder to the free lower edge,
        // keeping the neckline fixed and the two sleeve seams coincident.
        const force = tug[j === 0 ? 0 : 1]
        panel.position.addScaledVector(center, 0.057 * hem)
        panel.position.addScaledVector(force, 0.033 * mid * Math.abs(s))
        panel.position.x -= 0.31 * turn * hem
        panel.position.z += 0.097 * bendLag * hem
      }
    }
    sleeves.forEach((fn, i) => fn(b.arm[i], pull, past.arm[i]))
  }
}

// Bilinear skinning keeps the embroidered face opening fixed. The cloth
// indents under each hand and is drawn a little in the direction of travel.
// No frame history is needed when a child pauses or jumps to the ear stroke.
export function washHood(scarf: T.Group, g: T.BufferGeometry, columns: number) {
  const rings = [8, 13, 17, 21, 25, 29, 33, 37, 42]
  const sectors = 16
  const vertices = g.attributes.position
  const ids: number[] = [],
    weights: number[] = []
  const controls = rings.flatMap((row, j) =>
    Array.from({ length: sectors }, (_, k) => {
      const bone = new T.Bone()
      bone.name = 'Jilbab_usap_' + j + '_' + k
      const point = v().fromBufferAttribute(vertices, row * columns + (k * columns) / sectors)
      const normal = point
        .clone()
        .sub(v(-0.011, 0.411, 0.031))
        .normalize()
      const response = between(row, 8, 17) * (1 - between(row, 36, 42))
      return { bone, point, normal, response }
    }),
  )
  for (let i = 0; i < vertices.count; i++) {
    const row = max(8, Math.floor(i / columns))
    const j = min(
      rings.length - 2,
      rings.findLastIndex((r) => r <= row),
    )
    const t = (row - rings[j]) / (rings[j + 1] - rings[j])
    const u = ((i % columns) * sectors) / columns
    const k = Math.floor(u),
      l = (k + 1) % sectors,
      w = u - k
    ids.push(j * sectors + k, j * sectors + l, (j + 1) * sectors + k, (j + 1) * sectors + l)
    weights.push((1 - w) * (1 - t), w * (1 - t), (1 - w) * t, w * t)
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  fabric(
    scarf,
    'Kerudung',
    g,
    controls.map((c) => c.bone),
  )
  return (b: Pose, past: Pose) => {
    const p = b.progress
    const underChin = past.look + past.bend - (b.look + b.bend)
    const yaw = past.turn - b.turn
    const pull = tension(b)
    const { theta } = headStroke(p)
    const drag =
      sin(PI * between(p, wipe.front, wipe.back)) - sin(PI * between(p, wipe.return, wipe.frontAgain))
    const tangent = v(0, cos(theta), -sin(theta)).multiplyScalar(0.018 * drag)
    const ears = between(p, wipe.ears, wipe.finish)
    const onHead = between(p, 0.171, wipe.front) - between(p, wipe.toEars, 0.66)
    const atEar = between(p, 0.697, wipe.ears) - between(p, wipe.release, 0.944)
    for (const { bone, point, normal, response } of controls) {
      bone.position.set(0, 0, 0)
      if (!response) continue
      const looseNeck = response * (1 - between(point.y, 0.025, 0.365))
      bone.position.x += 0.083 * yaw * looseNeck
      bone.position.z += 0.052 * underChin * looseNeck
      if (pull.feet) {
        const { side, trail, bow, heel } = pull.feet
        const lower = response * (1 - between(point.y, 0.04, 0.42))
        bone.position.x += side * 0.013 * lower * trail
        bone.position.y -= lower * (0.014 * bow + 0.01 * (trail - bow))
        bone.position.z += lower * (0.02 * trail + 0.009 * heel * bow)
      }
      if (pull.trail || pull.gather) {
        // Only loose folds below the chin move with the shoulder. Keep
        // the face opening and the fabric over the ears anchored.
        const loose = response * (1 - between(point.y, 0.01, 0.29)) * between(point.z, -0.36, 0.16)
        const right = loose * (0.5 - point.x)
        bone.position.x -= 0.012 * right * pull.trail + 0.006 * loose * pull.roll
        bone.position.y += right * (0.018 * pull.trail + 0.007 * pull.nose) + 0.006 * loose * pull.gather
        bone.position.z += 0.01 * right * (pull.trail - pull.nose) + 0.009 * loose * point.x * pull.slide
      }
      if (pull.fall || pull.wrap) {
        // The binding stays sewn around the face. Only the fabric outside
        // the binding follows the cheeks, jaw and turning shoulder.
        const front = response * between(point.z, -0.16, 0.29)
        const jaw = 1 - between(point.y, 0.16, 0.53)
        const brush = front * pull.fall * Math.exp(-(((point.y - 0.65 + 0.47 * pull.chin) / 0.235) ** 2))
        const turn = pull.wrap * jaw * front * (0.6 - pull.side * point.x)
        bone.position.addScaledVector(normal, -0.01 * brush)
        bone.position.x += pull.side * 0.023 * turn
        bone.position.y += 0.014 * turn - 0.016 * brush
        bone.position.z += 0.014 * jaw * front * pull.raise
      }
      if (b.motion !== 'usap') continue
      const x = Math.abs(point.x)
      const d =
        (x - 0.165) ** 2 +
        (point.y - 0.44 - 0.49 * sin(theta)) ** 2 +
        (point.z - 0.042 - 0.45 * cos(theta)) ** 2
      const e =
        (x - 0.5) ** 2 + (point.y - 0.35 - 0.057 * ears) ** 2 + (point.z - 0.098 + 0.048 * ears) ** 2
      const palm = response * onHead * Math.exp(-d / 0.066)
      const pad = response * atEar * Math.exp(-e / 0.034)
      bone.position.addScaledVector(normal, -0.009 * palm - 0.011 * pad).addScaledVector(tangent, palm)
      bone.position.y += 0.014 * pad * (ears - 0.5)
    }
  }
}
