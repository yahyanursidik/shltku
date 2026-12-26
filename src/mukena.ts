import * as T from 'three'
import { foot } from './telapak.ts'
import { between, clamp, mix, pose, v, type Pose } from './gerak.ts'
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
    case 'sujud':
      lag = previous === 'duduk' ? 0.035 * (pointsBetween(variant) ? 1 - dua.open : 1) : 0.03
      break
    case 'bangkit':
      lag = previous === 'sujud' && variant !== 'direct' ? 0.022 : 0.03
      break
    case 'duduk':
      lag = 0.038 * (pointsBetween(variant) ? duaTiming(variant).seated / 0.805 : 1)
      break
    case 'tasyahud':
    case 'akhir':
      lag = 0.017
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

export function prayerCape(parent: T.Group) {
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
    const flare = 1 + (0.031 - 0.021 * h) * wave
    p.set(
      val(1) * w * flare,
      val(0) + (0.096 * f + 0.012 * cos(20 * a)) * (1 - h) ** 3,
      val(f < 0 ? 3 : 2) * f * flare,
    )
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
  const controls = cut.flatMap(([h, width, front, back], j) =>
    Array.from({ length: panels }, (_, n) => {
      const angle = (n * 2 * PI) / panels,
        x = cos(angle),
        f = sin(angle)
      const base = v(width * x, h + 0.096 * f * (j / hem) ** 3, (f < 0 ? back : front) * f)
      const bone = new T.Bone()
      bone.name = 'Mukena_panel_' + j + '_' + n
      bone.position.copy(base)
      cape.add(bone)
      return { bone, j, base, x, f, target: v() }
    }),
  )
  cape.updateMatrixWorld(true)
  cape.bind(new T.Skeleton(controls.map((c) => c.bone)))
  return (b: Pose, past: Pose) => {
    const { hip, bend, lean } = b
    const lapCentre = b.leg[0].knee.clone().lerp(b.leg[1].knee, 0.5)
    const project = supports(b, lapCentre)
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
    for (let i = panels * 3; i < controls.length; i++) {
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
    for (const { bone, j, target, f } of controls) {
      if (j < 3) continue
      project(target, f, j)
      target.y = 0.027 + excess(target.y - 0.027, 0.05)
      bone.position.copy(target)
    }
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
