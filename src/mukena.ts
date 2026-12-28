import * as T from 'three'
import { sewSleeves } from './lenganMukena.ts'
import { seatedCape } from './kainDuduk.ts'
import { foot } from './telapak.ts'
import { between, clamp, mix, pose, riseSpeed, v, type Pose } from './gerak.ts'
import { dua, duaTiming } from './telunjuk.ts'
import { pointsBetween } from './variasi.ts'
import { cloth, loft, tone } from './bentuk.ts'

const { sin, cos, PI } = Math
// From neckline to hem. These are garment dimensions, in the same units as
// the skeleton. The lower panels have their own width independent of the hips.
const cut = [
  // height, half span, front and back depths
  [1.405, 0.246, 0.251, 0.226],
  [1.247, 0.387, 0.274, 0.274],
  [1.09, 0.514, 0.304, 0.322],
  [0.934, 0.604, 0.314, 0.361],
  [0.746, 0.654, 0.317, 0.396],
  [0.515, 0.682, 0.329, 0.422],
  [0.278, 0.711, 0.379, 0.443],
  [0.024, 0.739, 0.423, 0.465],
  [-0.232, 0.763, 0.461, 0.49],
  [-0.496, 0.788, 0.482, 0.512],
  [-0.738, 0.81, 0.503, 0.532],
  [-0.953, 0.835, 0.518, 0.552],
]
// Turning the back panel over the bend must not pull the hem back to the waist.
// The free part of each panel hangs down under gravity, not along the spine.
// Coordinates are relative to the pelvis: rear Y,Z then front Y,Z.
const bow = [
  [0.226, 1.405, -0.251, 1.405],
  [0.274, 1.247, -0.274, 1.247],
  [0.322, 1.09, -0.304, 1.09],
  [0.361, 0.934, -0.32, 0.935],
  [0.384, 0.716, -0.36, 0.809],
  [0.402, 0.46, -0.418, 0.713],
  [0.404, 0.193, -0.498, 0.638],
  [0.381, -0.064, -0.575, 0.587],
  [0.324, -0.268, -0.653, 0.548],
  [0.158, -0.408, -0.731, 0.514],
  [-0.14, -0.447, -0.825, 0.488],
  [-0.54, -0.461, -0.914, 0.468],
]
// The side and rear fall towards the mat. Bring the opposite edge up
// just behind the wrists, leaving only the hands outside on the thighs.
const lapEdge = [0.32, 0.318, 0.302, 0.313, 0.339, 0.36, 0.364, 0.358, 0.343, 0.308, 0.267, 0.227]
const panels = 20
const hem = cut.length - 1
const pink = '#ed87ae'
const trim = ['#8e356a', '#fff1ca', '#fff1ca', '#edb44e', '#fff1ca', '#a34677', '#a34677', '#fff1ca']
const heights = [0, 0.058, 0.14, 0.224, 0.303, 0.398, 0.505, 0.59, 0.69, 0.84, 1]
for (let i = 1; i < hem; i++) heights.push(i + 0.333, i + 0.667, i + 1)

// Sample the same clip just behind the current frame. This is independent
// of rendering order, even for slow playback, seeking or a Blender export.
// A longer hand demonstration changes the clock, not the speed of the cloth.
export function trailingPose(b: Pose) {
  const { motion, previous, progress, variant } = b
  let lag: number
  switch (motion) {
    case 'takbir':
    case 'itidal':
    case 'ruku':
      lag = 0.025
      break
    case 'sujud':
      lag = previous === 'duduk' ? 0.035 * (pointsBetween(variant) ? 1 - dua.open : 1) : 0.03
      break
    case 'bangkit':
      lag = previous === 'sujud' && variant !== 'direct' ? 0.022 : 0.03
      // As the hands leave the mat, limit the distance the cape trails
      // the accelerating pelvis so the back cannot catch on the skirt.
      if (variant !== 'direct') lag /= Math.max(1, riseSpeed(progress, previous, lag))
      break
    case 'duduk':
      lag = 0.038 * (pointsBetween(variant) ? duaTiming(variant).seated / 0.805 : 1)
      break
    case 'tasyahud':
    case 'akhir':
      lag = 0.017
      break
    case 'salam':
      lag = 0.024
      break
    default:
      return b
  }
  const t = Math.max(0, progress - lag * (1 - between(progress, 0.92, 1)))
  return t === progress ? b : pose(motion, t, previous, 0, variant)
}

// Smooth positive part and soft maximum. The rounding starts just before
// contact to keep changes of support from creasing a single vertical panel.
function excess(x: number, r: number) {
  return x < -r ? 0 : x > r ? x : (x + r) ** 2 / (4 * r)
}

// The skirt spans both thighs. Support even the centre strip between them.
// Rounded slopes above a joint let an edge glide over it, never through it.
// Below a knee the front continues down, instead of curling under the shin.
function supports(b: Pose, knee: T.Vector3) {
  const { hip, leg, bend } = b
  const cb = cos(bend),
    sb = sin(bend)
  const ankle = leg[0].ankle.clone().lerp(leg[1].ankle, 0.5)
  return (p: T.Vector3, f: number, j: number) => {
    if (j < 3 || Math.abs(f) < 0.001) return
    const front = f > 0
    // The rear crosses the spine before dropping behind the pelvis.
    if (!front && j <= 7) return
    const side = front ? 1 : -1
    const onAxis = between(Math.abs(f), 0.21, 0.84)
    const dy = p.y - hip.y
    // Preserve the sleeve openings outside the waist, including when the
    // arms go from hanging down to supporting the weight of the body.
    const outside = Math.abs(p.x - hip.x)
    const waist = front ? 1 - between(outside, 0.301, 0.473) : 1
    const hipLimit =
      side * hip.z +
      0.35 -
      excess(dy - 0.13, 0.16) +
      (front ? 0.075 * between(bend, 1.12, 1.55) * between(hip.y, 1.2, 1.5) : 0)
    p.z += side * waist * onAxis * excess(hipLimit - side * p.z, 0.066)

    const edge = front ? knee : ankle
    const lateral = Math.abs(p.x - edge.x)
    const span = front ? between(lateral, 0.382, 0.556) : between(lateral, 0.515, 0.735)
    const cover = between(Math.abs(f), 0.15, 0.58) * (1 - span)
    const height = p.y - edge.y
    const slope = front ? 1.64 : 1.15
    const radius = (front ? 0.293 : 0.333) - 1.54 * excess(lateral - 0.24, 0.12) ** 2
    const margin = front ? 0.119 : 0.15
    const jointLimit = side * edge.z + radius - slope * excess(height - margin, 0.168)
    const contact = cover * excess(jointLimit - side * p.z, 0.085)
    // On a lap, some of the reaction lifts the fabric above the thigh.
    // On a vertical shin, let it slide forwards over the kneecap instead.
    const lift = front ? (1 - between(bend, 0.24, 1.04)) * between(height, -0.015, 0.253) : 0
    p.y += contact * lift * 0.56
    p.z += side * contact * (1 - lift * 0.9)
    if (front) {
      // The inward curve between chest and lap can otherwise cut straight
      // across the bent trunk. Project out along its sagittal normal.
      const gap = (p.z - hip.z) * cb - (p.y - hip.y) * sb
      const push = onAxis * waist * excess(0.3 - gap, 0.046)
      p.z += Math.max(0, cb) * push
      p.y -= sb * push
    }
  }
}

// The front edge rides up the thighs as the knees advance. Each strip has
// a depth along the thigh and a separate allowance for the loose side panel.
// Use the actual span of the two knees for the return path as well.
function transferFolds(b: Pose, knee: T.Vector3, reach: number) {
  const { hip, bend, previous, motion, variant } = b
  const span = hip.y - knee.y
  const kneeLift = 1 - between(span, 0.19, 0.46)
  const advance = between(reach, 0.17, 0.66)
  // Keep the side pleats outside the waistband as the hips start moving
  // backwards. Let them fall inward again when the knees take the load.
  const hipEase =
    between(hip.y, 1.34, 1.46) *
    (1 - between(hip.y, 1.51, 1.56)) *
    between(bend, 0.1, 0.205) *
    (1 - between(bend, 0.31, 0.49))
  const gather =
    between(reach, 0.021, 0.274) * between(hip.y, 0.595, 0.82) * (1 - between(bend, 0.515, 0.925))
  // Only a rise from sitting has this closer pair of palm supports. During
  // a direct rise the hands follow the knees-first trajectory in reverse.
  const push =
    motion === 'bangkit' && variant !== 'direct' && (previous !== 'sujud' || b.progress > 0.392)
  const forward =
    between(bend, 0.56, 0.89) * (1 - between(bend, 1.05, 1.28)) * between(hip.y, 0.54, 0.86)
  const planted =
    between(bend, 0.83, 1.11) * (1 - between(bend, 1.4, 1.6)) * (1 - between(hip.y, 0.742, 0.96))
  const turnLeft =
    between(-b.pelvisRoll, 0.07, 0.24) * between(bend, 0.245, 0.344) * (1 - between(bend, 0.63, 0.96))

  return (p: T.Vector3, j: number, x: number, f: number) => {
    if (f <= 0) return
    const side = Math.abs(x)
    if (gather > 0 && f > 0.6 && j >= 6) {
      const outer = between(side, 0.38, 0.56)
      const middle = 1 - between(side, 0.06, 0.28)
      const weight = gather * between(j, 5.8, 7) * between(f, 0.6, 0.8)
      const travel = ((j - 7) / (hem - 7)) * mix(1.09, 0.51, advance)
      const room =
        between(knee.z - hip.z, 0.26, 0.419) *
        between(j, 6.6, 8) *
        between(hip.y, 1.05, 1.24) *
        (1 - between(j, 8, 10))
      const width =
        mix(0.18, 0.349 + 0.056 * room, outer) * (1 - middle) + 0.067 * outer * (1 - between(j, 7, 8))
      const front =
        mix(
          0.35 + 0.128 * advance + 0.102 * kneeLift,
          0.046 + 0.155 * between(reach, 0.397, 0.631) + 0.045 * kneeLift,
          outer,
        ) +
        0.049 * middle
      const free = between(j, 6.35, 9)
      const height = hip.y + 0.044 - span * travel + 0.079 * (reach / 0.72) * free + 0.173 * kneeLift
      const depth = hip.z + (knee.z - hip.z) * travel + front * mix(1, span / 0.72, 0.34 * free)
      p.x = mix(p.x, hip.x + Math.sign(x) * width, weight)
      // Let the first fold lead the falling panel over the kneecap.
      // Along the side seam the waist otherwise overtakes the next row.
      const lift = 0.044 * (1 - between(j, 7, 9.4)) * between(kneeLift, 0.31, 0.85)
      p.y = mix(p.y, height + lift, weight)
      p.z = mix(p.z, depth, weight)
    }
    p.x += 0.01 * x * hipEase * between(f, 0.45, 0.77) * between(j, 5, 7) * (1 - between(j, 8, 10))
    if (push) {
      // Allow the centre to pass over the knees. Ease each side behind
      // the sleeve as the hands take weight, then release the material.
      const lift = forward * between(j, 5, 7)
      p.z += 0.058 * lift * between(f, 0.88, 0.94)
      p.z -= 0.149 * lift * between(side, 0.35, 0.55) * between(f, 0.51, 0.76)
      const brace = planted * between(j, 5.45, 7)
      p.z -=
        (0.025 + 0.037 * between(hip.x * x, 0.012, 0.042)) *
        brace *
        between(f, 0.34, 0.67) *
        (1 - between(f, 0.802, 0.968))
      p.x -= 0.018 * x * brace * between(f, 0.31, 0.67) * (1 - between(f, 0.82, 0.95))
      // The left hip starts over the folded foot, slightly off centre.
      p.z -=
        0.048 *
        between(x, 0.3, 0.51) *
        between(f, 0.52, 0.79) *
        between(j, 4, 5.8) *
        (1 - between(j, 8, 10)) *
        between(bend, 0.275, 0.455) *
        (1 - between(bend, 0.55, 0.75))
      p.z -=
        0.144 *
        between(x, 0.4, 0.672) *
        between(f, 0.33, 0.55) *
        between(bend, 0.55, 0.8) *
        (1 - between(hip.y, 0.48, 0.585)) *
        between(j, 7, 9)
    }
    // In tawarruk the pelvis rolls under the left arm first.
    p.z -=
      0.114 *
      turnLeft *
      between(x, 0.21, 0.55) *
      between(f, 0.3, 0.57) *
      between(j, 3.9, 6.2) *
      (1 - between(j, 9.9, 11.9))
  }
}

export function prayerCape(parent: T.Group) {
  const controls = cut.flatMap(([h, width, front, back], j) =>
    Array.from({ length: panels }, (_, n) => {
      const angle = (n * 2 * PI) / panels,
        x = cos(angle),
        f = sin(angle)
      const base = v(width * x, h + 0.096 * f * (j / hem) ** 3, (f < 0 ? back : front) * f)
      const bone = new T.Bone()
      bone.name = 'Mukena_panel_' + j + '_' + n
      bone.position.copy(base)
      return { bone, j, base, x, f, target: v() }
    }),
  )
  const rows = heights.map((_, i): [number, number, number, T.Color] => [i, 1, 1, tone(pink)])
  const ids: number[] = [],
    weights: number[] = []
  const geometry = loft(rows, panels * 8, (p, c, a, i) => {
    const dist = heights[i]
    const lower = hem - Math.min(hem - 1, Math.floor(dist))
    const t = dist - (hem - lower)
    const section = (a * panels) / (2 * PI)
    const first = Math.floor(section) % panels,
      next = (first + 1) % panels,
      u = section - Math.floor(section)
    const bottom = lower * panels,
      top = bottom - panels
    ids.push(bottom + first, bottom + next, top + first, top + next)
    weights.push((1 - u) * (1 - t), u * (1 - t), (1 - u) * t, u * t)
    const val = (j: number) => mix(cut[lower][j], cut[lower - 1][j], t)
    const f = sin(a),
      w = cos(a),
      h = dist / hem
    const wave = sin(12 * a + 1.03 * h) + 0.37 * sin(19 * a - 0.63 * h) + 0.12 * cos(30 * a + h)
    // The sewn edge bends as one band. Ease the larger pleats into the
    // embroidery and the sleeve opening before the front folds against itself.
    const binding = 0.91 * (1 - between(dist, 1.8, 3.1))
    const armhole =
      (1 - between(f, 0.76, 0.958)) * between(dist, 0, 1.41) * (1 - between(dist, 8.9, 10.2))
    const smooth = between(f, -0.36, 0.02) * Math.max(binding, armhole)
    const flare = 1 + (0.031 - 0.021 * h) * wave * (1 - smooth)
    p.set(
      val(1) * w * flare,
      val(0) + (0.096 * f + 0.012 * cos(20 * a)) * (1 - h) ** 3,
      val(f < 0 ? 3 : 2) * f * flare,
    )
    // Match the rest shape to the same four support points used by
    // skinning. This prevents a fixed bulge from turning inside out.
    if (smooth) {
      const edge = (offset: number) =>
        controls[offset + first].base.clone().lerp(controls[offset + next].base, u)
      p.lerp(edge(bottom).lerp(edge(top), t), smooth)
    }
    const sprig = i === 6 && cos(40 * a) > 0.3
    c.copy(tone(sprig ? '#ffd775' : (trim[i] ?? pink), (0.973 + 0.066 * wave) * (1 - 0.114 * h ** 3)))
  })
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const mat = cloth('Khimar_sulam', 0.94)
  mat.side = T.DoubleSide
  const cape = new T.SkinnedMesh(geometry, mat)
  cape.name = 'Khimar_sulam'
  cape.castShadow = cape.receiveShadow = true
  cape.frustumCulled = false
  parent.add(cape)
  cape.add(...controls.map(({ bone }) => bone))
  const sleeves = sewSleeves(parent, cape, panels * 8, heights.length)
  cape.updateMatrixWorld(true)
  cape.bind(new T.Skeleton([...controls.map((c) => c.bone), ...sleeves.extra]))
  return (b: Pose, past: Pose) => {
    const { hip, bend, lean } = b
    const lapCentre = b.leg[0].knee.clone().lerp(b.leg[1].knee, 0.5)
    const project = supports(b, lapCentre)
    const normal = v(0, -sin(bend), cos(bend))
    const covered = between(Math.max(b.arm[0].cover, b.arm[1].cover), 0.1, 0.74)
    // The left little finger trails the wrist when the hands uncross.
    // Keep a shallow indentation along its path until the palm clears.
    // Read both poses from the clip, never from the last rendered frame.
    const uncross =
      b.motion === 'sujud' && b.previous === 'itidal'
        ? between(past.arm[1].cover - b.arm[1].cover, 0.01, 0.2) * between(b.arm[1].cover, 0.13, 0.46)
        : 0
    // The shoulders lead the turn. The free panels carry on in the direction
    // of the previous support until the weight of the cloth catches up.
    const lag = past.hip.clone().sub(hip)
    lag.y += 0.38 * (cos(past.bend) - cos(bend))
    lag.z += 0.38 * (sin(past.bend) - sin(bend))
    lag.clampLength(0, 0.19)
    const fold = between(bend, 0.26, 1.565)
    const low = 1 - between(hip.y, 0.86, 1.46)
    const trailingBend = mix(bend, past.bend, 0.38)
    const seated = low * (1 - between(trailingBend, 0.155, 1.36))
    const lapTurn = clamp((trailingBend - 0.06) / 1.085)
    const lapHeight = lapCentre.y + 0.517 - 0.6 * lapTurn ** 1.55
    const lapDepth = lapCentre.z + 0.285 - 0.663 * (1 - lapTurn) ** 1.68
    const hips = between(hip.y, 0.29, 0.45)
    const reach = Math.max(0, lapCentre.z - hip.z - 0.035)
    const guide = transferFolds(b, lapCentre, reach)
    const settle = seatedCape(b)
    // Use the hip height to distinguish a standing bow from the same
    // torso angle on the way down. The lower knee takes up an extra fold.
    const bowing = between(hip.y, 1.25, 1.5) * between(bend, 0.74, 1.3)
    const onMat = between(bend, 1.48, 1.8) * (1 - between(hip.y, 0.96, 1.2))
    const overLap =
      (1 - between(hip.y, 1.01, 1.28)) * between(bend, 0.51, 0.71) * (1 - between(bend, 1.04, 1.28))
    const lapRow = 8 - between(hip.y, 0.52, 0.78)
    // The turn travels down from the hood, fading before the hands. The
    // mat and both knees remain fixed when the head changes direction.
    const greeting = 0.126 * mix(b.greeting * b.turn, past.greeting * past.turn, 0.43)
    const overKnees = between(bend, 0.28, 0.98) * (1 - between(bend, 1.04, 1.54)) * low
    const cb = cos(bend),
      sb = sin(bend),
      cl = cos(lean),
      sl = sin(lean)
    for (const { bone, j, base, x, f } of controls) {
      const drape = between(j, 2, hem)
      const top = 1 - between(j, 2, 7)
      const back = (1 - f) * 0.5
      const [rearY, rearZ, frontY, frontZ] = bow[j]
      const hanging = between(j, 2, 8)
      const turn = fold * hanging
      const side = x * x
      const width = 1 - 0.088 * turn - 0.08 * seated * drape
      // Only the yoke rotates fully. Let the train hang vertically as
      // the knees go forwards on the way down and up.
      const free = between(j, 6, 10)
      const dy = mix(base.y * cb - base.z * sb, base.y, free)
      const dz = mix(base.y * sb + base.z * cb, base.z, free)
      // Upper cloth follows the shoulder slope, lower cloth spreads out
      // over the knees. Keep the front of the lap below the hand supports.
      const slope = cb * Math.max(0, mix(frontZ, rearZ, back))
      let y = mix(dy, mix(frontY, rearY, back) + slope - 0.096 * side * drape, turn)
      let z = mix(dz, mix(frontZ, rearZ, back), turn)
      const backLift = between(j, 8, hem)
      const apron = between(f, -0.32, 0.86)
      // Ease over the lower back and drop the train behind the heels.
      z -= 0.11 * sb * between(-f, 0.4, 0.95) * between(j, 4, 7) * (1 - between(j, 7, 9))
      y -= turn * backLift * (0.416 - 0.374 * low) * back
      // Keep the front seam above and behind both wrists in ruku.
      const tuck = turn * apron * (1 - low) * between(j, 3, 9)
      y = mix(y, -0.312 - 0.057 * between(j, 3, hem), tuck)
      z += turn * backLift * (0.113 * low * back - (0.333 - 0.27 * low) * apron)
      z += overKnees * free * apron * 0.284
      const lap = seated * between(j, 3, 6)
      const knee = between(f, 0.21, 0.91)
      const fall = mix(0.066 - hip.y, 0.17 + 0.036 * (1 - hips), knee) + 0.094 * between(-f, 0.56, 1)
      const level = mix(0.746, fall, between(j, 3, hem))
      y = mix(y, level, lap)
      z = mix(z, f < 0 ? base.z * 1.056 : lapEdge[j] * f + 0.039 * between(f, 0.96, 1) * drape, lap)
      const offsetX = base.x * width
      const swing = top * (1 - drape)
      const arm = b.arm[x < 0 ? 0 : 1]
      const shift = arm.elbow.y - hip.y
      // Broad side pleats open under the cuffs as each hand comes to rest.
      const cuff = (1 - between(arm.wrist.z - hip.z, 0.16, 0.53)) * (1 - low) * (1 - fold)
      const seam = between(Math.abs(x), 0.29, 0.576) * between(f, -0.53, 0.64)
      z -= 0.41 * cuff * seam * between(j, 4, 6.8) * (1 - between(j, 8.28, 10.34))
      z += reach * between(j, 6.28, 9.73) * apron * (1 - turn) * (1 - low)
      y += 0.135 * between(shift, 0.42, 0.84) * side * hanging * (1 - turn) * (1 - seated)
      // Roll the front edge around the knee as the hands leave the lap.
      // A curved path keeps the fabric from snapping across the kneecap
      // during the very short forward lean after the seated pause.
      const roll =
        between(j, 6, hem) *
        between(f, 0.32, 0.85) *
        (1 - between(hip.y, 0.51, 0.89)) *
        (1 - between(trailingBend, 1.1, 1.52))
      y = mix(y, lapHeight + 0.075 * (hem - j) - hip.y, roll)
      z = mix(z, lapDepth - hip.z, roll)
      // The bias-cut sides and longer train respond later than the yoke.
      const follow = drape * (0.38 + 0.47 * back + 0.14 * side)
      y += lag.y * follow * 0.64
      z += lag.z * follow
      // Gather surplus length in low, outward folds on contact with the mat.
      const slack = excess(0.047 - hip.y - y, 0.086)
      const pool = (1 - Math.exp(-slack * 5)) * free * (1 - 0.75 * apron)
      const ripple = cos(j * PI + 0.8 * f + 1.7 * x + 5 * lag.z)
      y += slack + pool * (0.044 * ripple - 0.016)
      z += f * pool * (0.136 + 0.026 * ripple)
      bone.position.set(
        hip.x +
          offsetX * cl -
          y * sl * swing -
          0.63 * hip.x * lap * drape +
          lag.x * follow +
          x * pool * (0.146 + 0.031 * ripple),
        hip.y + y + offsetX * sl * swing,
        hip.z + z,
      )
      bone.rotation.set(bend * (1 - between(j, 5, 10)), 0, lean * swing, 'ZXY')
      project(bone.position, f, j)
    }
    // Relax across neighbouring folds then enforce the supports again.
    // Keep the neck fixed and the full length of the embroidered edge.
    for (let i = panels * 2; i < controls.length; i++) {
      const { bone, target, j } = controls[i]
      const row = j * panels
      const left = row + ((i + panels - 1) % panels)
      const right = row + ((i + 1) % panels)
      target
        .copy(bone.position)
        .multiplyScalar(0.72)
        .addScaledVector(controls[left].bone.position, 0.14)
        .addScaledVector(controls[right].bone.position, 0.14)
      if (j < hem) {
        target
          .lerp(controls[i - panels].bone.position, 0.14)
          .lerp(controls[i + panels].bone.position, 0.14 / 1.14)
      }
    }
    for (const { bone, j, target, f, x } of controls) {
      if (j < 2) continue
      project(target, f, j)
      const arm = b.arm[x < 0 ? 0 : 1]
      const chest = target.clone().sub(hip).dot(normal)
      const across = Math.abs(target.x - hip.x)
      const front = between(f, 0.32, 0.77)
      // Reserve space behind the forearms while the hands overlap.
      // The cloth follows the chest normal as the spine inclines.
      const pressure = covered * between(j, 2.8, 4) * (1 - between(j, 5.36, 6.88))
      const relax =
        (1 - between(arm.wrist.z - hip.z, 0.425, 0.75)) *
        (1 - between(arm.wrist.y - hip.y, 0.25, 0.538)) *
        (1 - between(bend, 0.35, 0.67))
      const incline = between(bend, 0.05, 0.4)
      const turn = between(hip.y, 1.48, 1.55) * front
      const against = mix(0.248, 0.224, pressure) - 0.96 * Math.min(across, 0.308) ** 2
      const clearance = 0.112 * between(across, 0.276, 0.423) * (1 - between(j, 3, 4.7))
      const crease = mix(
        against - clearance,
        0.317 - 0.24 * Math.min(across, 0.47) ** 2,
        between(bend, 0.52, 0.89),
      )
      const press = Math.max(pressure, incline * between(j, 2.4, 4.1))
      const area = (1 - between(j, 5, 7)) * press
      const armhole =
        between(across, 0.211, 0.38) *
        between(j, 1, 2.6) *
        (1 - between(j, 4.7, 6)) *
        (1 - between(bend, 0.51, 0.89)) *
        between(f, 0.19, 0.51)
      target.addScaledVector(
        normal,
        -between(hip.y, 1.48, 1.55) * Math.max(armhole, area * front) * excess(chest - crease, 0.019),
      )
      // During the hinge, draw the underarm fold behind the elbow.
      const underarm =
        between(across, 0.35, 0.48) *
        between(f, 0.32, 0.74) *
        between(j, 4.8, 6.6) *
        (1 - between(j, 7, 8.5))
      target.addScaledVector(
        normal,
        -0.17 * underarm * turn * between(bend, 0.25, 0.49) * (1 - between(bend, 0.92, 1.23)),
      )
      // The sleeve pulls the side pleat up and out as the elbow rises.
      const pull =
        between(arm.elbow.y - hip.y, 0.42, 0.87) *
        between(hip.y, 1.3, 1.55) *
        (1 - between(Math.abs(f), 0.08, 0.6)) *
        between(j, 1, 3.6) *
        (1 - between(j, 5, 8))
      target.x += x * pull * 0.091
      target.z += pull * 0.047
      target.y += pull * 0.038
      const onLap =
        seated * between(j, 5.7, 9) * between(f, 0.28, 0.66) * (1 - between(bend, 0.29, 0.65))
      target.z -= 0.093 * onLap * (1 - 0.5 * between(f, 0.87, 0.99))
      target.y += 0.064 * onLap
      target.z -= 0.059 * onLap * between(trailingBend, 0.094, 0.217) * (1 - 0.54 * between(f, 0.84, 1))
      const hemLift = between(bend, 0.72, 1.03) * between(j, 4, 6)
      target.y += turn * hemLift * excess(chest - crease, 0.023)
      // As the hands return to the sides, ease the material behind
      // the palms while keeping the skirt inside the outer folds.
      const pocket =
        relax * between(hip.y, 1.15, 1.4) * between(j, 4.7, 6.45) * (1 - between(j, 9.1, 10.6))
      if (pocket > 0 && f <= 0.2 && f > -0.59) {
        const back = f < -0.1 ? 0.312 : 0.235
        target.z -= pocket * excess(target.z - hip.z + back, 0.019)
      }
      if (pocket > 0 && f > 0.2) {
        const side = Math.sign(x)
        const fold = between(Math.abs(x), 0.33, 0.58)
        const forward = between(arm.wrist.z - hip.z, 0.132, 0.49)
        const width =
          0.368 +
          0.067 * (1 - between(j, 7, 8)) +
          0.052 * between(j, 7.9, 9) +
          (0.111 + 0.14 * between(j, 8, 9)) * forward
        target.x = mix(
          target.x,
          hip.x + side * width,
          pocket * fold * (1 - between(Math.abs(x), 0.59, 0.8)),
        )
        target.z = mix(
          target.z,
          hip.z - 0.041 + 0.129 * forward - 0.145 * between(Math.abs(x), 0.595, 0.792),
          pocket * fold,
        )
      }
      guide(target, j, x, f)
      settle?.(target, j, x, f)
      // Release the chest fold as the hands separate after i'tidal.
      if (b.motion === 'sujud' && b.previous === 'itidal') {
        const path = (1 - between(across, 0.13, 0.35)) * between(j, 3.5, 5) * (1 - between(j, 6, 8))
        target.addScaledVector(normal, -0.009 * uncross * front * path)
        const dy = arm.wrist.y - hip.y,
          dz = arm.wrist.z - hip.z
        const releasing =
          between(dy, 0.118, 0.27) *
          (1 - between(dy, 0.44, 0.52)) *
          between(dz, 0.37, 0.44) *
          (1 - between(dz, 0.57, 0.67))
        target.z -=
          0.059 *
          releasing *
          front *
          between(across, 0.11, 0.22) *
          (1 - between(j, 6, 7)) *
          between(j, 3.6, 5.1) *
          (1 - covered)
      }
      if (f > 0.31 && j > 4) {
        // Hang below the last fold in ruku. In sujud arch the row just
        // above the trim so the edge can settle flat without rolling under.
        target.y -= 0.096 * bowing * between(f, 0.47, 0.85) * between(j, 8, hem)
        target.y += 0.036 * onMat * between(f, 0.31, 0.76) * between(j, 7, 9) * (1 - between(j, 9, hem))
        // Preserve a downward slope from chest to lap as the knees advance.
        target.y +=
          0.031 * overLap * between(f, 0.61, 0.885) * Math.max(0, lapRow - j) * between(j, 4, 6)
      }
      target.y = 0.027 + excess(target.y - 0.027, 0.05)
      bone.position.copy(target)
    }
    if (greeting) {
      const pivot = v(hip.x, hip.y, hip.z + 0.06)
      const axis = v(0, 1)
      for (const { bone, j } of controls) {
        if (j > 4) break
        const angle = greeting * (1 - between(j, 0, 5))
        bone.position.sub(pivot).applyAxisAngle(axis, angle).add(pivot)
        bone.rotateOnWorldAxis(axis, angle)
      }
    }
    sleeves.fit(b, past)
  }
}

// An isolated pair on the same mat demonstrates foot placement while the
// full garment stays intact in the ordinary view. Use the exact same ankles,
// toe pivots and ground contacts rather than animating a second sequence.
export function prayerSocks(scene: T.Scene) {
  const child = scene.getObjectByName('Akhwat')!
  const pair = new T.Group()
  pair.name = 'Peraga_kaus_kaki'
  pair.visible = false
  scene.add(pair)
  const axis = v(0, 1, 0)
  const cuffs = [-1, 1].map((s) => {
    const sole = foot(pair, s, 'sock-detail')
    const bands: [number, number, string][] = [
      [-0.041, 0.052, '#d7b4d8'],
      [-0.008, 0.078, '#f5d4e9'],
      [0.05, 0.079, '#fee6f3'],
      [0.132, 0.082, '#f5d4e9'],
      [0.147, 0.087, '#cb6696'],
      [0.153, 0.086, '#fff1d5'],
      [0.164, 0.087, '#ca6194'],
      [0.178, 0.087, '#e67da7'],
      [0.189, 0.082, '#fff1d5'],
      [0.189, 0.069, '#ffdfef'],
      [0.177, 0.062, '#b26694'],
      [0.176, 0.001, '#a15a84'],
    ]
    const sock = new T.Mesh(
      loft(
        bands.map(([h, r, color]) => [h, r, r, tone(color)]),
        40,
      ),
      cloth('Rajut'),
    )
    sock.castShadow = sock.receiveShadow = true
    pair.add(sock)
    return (leg: Pose['leg'][number]) => {
      sole(leg)
      sock.position.copy(leg.ankle)
      sock.quaternion.setFromUnitVectors(axis, leg.knee.clone().sub(leg.ankle).normalize())
    }
  })
  return (b: Pose, active: boolean) => {
    pair.visible = active
    child.visible = !active
    if (active) cuffs.forEach((draw, i) => draw(b.leg[i]))
  }
}
