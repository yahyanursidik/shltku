import * as T from 'three'
import { between, clamp, mix, v, type Pose } from './gerak.ts'
import { cloth, tone } from './bentuk.ts'
import { seatedLoad } from './kainDuduk.ts'

const { cos, sin, PI } = Math
const forward = v(0, 0, 1)
const pink = '#e980a9'
const cream = '#fff1ca'
const berry = '#a34677'

// Trace the edge of a panel cut-out counterclockwise as seen from the front.
// Both sleeves share the same topology, including the row at the wrist.
export function boundary(start: number, width: number, low: number, high: number, columns: number) {
  const edge: number[] = []
  const mid = (low + high) / 2
  const end = start + width
  for (let y = mid; y < high; y++) edge.push(y * columns + start)
  for (let x = start; x < end; x++) edge.push(high * columns + x)
  for (let y = high; y > low; y--) edge.push(y * columns + end)
  for (let x = end; x > start; x--) edge.push(low * columns + x)
  for (let y = low; y < mid; y++) edge.push(y * columns + start)
  return edge
}

export function strip(index: number[], from: number[], to: number[]) {
  for (let i = 0; i < from.length; i++) {
    const j = (i + 1) % from.length
    index.push(from[i], from[j], to[i], to[i], from[j], to[j])
  }
}

// Sew the bell of each sleeve into the outer cloth. The first ring uses the
// cape's existing vertices. The last has the exact profile and bone transform
// of the forearm seam, also when the animation is baked for Blender.
export function sewSleeves(parent: T.Group, cape: T.SkinnedMesh, columns: number, rows: number) {
  const g = cape.geometry
  const vertices = Array.from(g.attributes.position.array)
  const colors = Array.from(g.attributes.color.array)
  const ids = Array.from(g.attributes.skinIndex.array)
  const weights = Array.from(g.attributes.skinWeight.array)
  const triangles: number[] = []
  const extra: T.Bone[] = []
  // Each opening spans the front quarter of one shoulder. Keep its
  // two sides on the same rows so both cut edges have equal lengths.
  const width = Math.round(columns * 0.1625)
  const high = rows - 8,
    low = high - 14
  const cuts = [columns / 2 - width, 0]
  const src = g.index!.array
  for (let i = 0; i < src.length; i += 6) {
    const k = src[i]
    const y = Math.floor(k / columns),
      x = k % columns
    if (y >= low && y < high && cuts.some((start) => x >= start && x < start + width)) continue
    for (let j = i; j < i + 6; j++) triangles.push(src[j])
  }
  const sleeves = cuts.map((start, i) => {
    const side = i === 0 ? -1 : 1
    const name = i === 0 ? 'Lengan_kanan' : 'Lengan_kiri'
    const edge = boundary(start, width, low, high, columns)
    const n = edge.length
    const wave = (a: number) => sin(8 * a + side * 0.8) + 0.47 * cos(5 * a - 0.1 * side)
    const rim = edge.map((_, k) => {
      const a = (2 * PI * k) / n
      const r = 0.155 * (1 + 0.042 * wave(a))
      return v(cos(a) * r, sin(a) * r * 1.04, 0)
    })
    const anchor = new T.Bone()
    anchor.name = 'Sambungan_' + name
    anchor.position.set(side * 0.54, 0.56, 0.31)
    const index = cape.children.length
    cape.add(anchor)
    extra.push(anchor)
    const seam = rim.map((q, k) => {
      const id = vertices.length / 3
      vertices.push(...q.clone().add(anchor.position).toArray())
      colors.push(...tone(pink, 0.97 + 0.09 * wave((2 * PI * k) / n)).toArray())
      ids.push(index, 0, 0, 0)
      weights.push(1, 0, 0, 0)
      return id
    })
    strip(triangles, edge, seam)

    // Each section has its own transverse scale. Gathering the fabric just
    // above the embroidered cuff leaves the wrist joint and palm unobstructed.
    const position: number[] = [],
      color: number[] = [],
      skin: number[] = [],
      weight: number[] = [],
      faces: number[] = []
    const bones: T.Bone[] = []
    let last: number[] = []
    const section = (
      z: number,
      radius: number,
      amount: number,
      dye = pink,
      brightness = 1,
      fixed = false,
    ) => {
      if (!fixed) {
        const bone = new T.Bone()
        bone.name = name + '_lipit_' + bones.length
        bone.position.z = z
        bones.push(bone)
      }
      const ring = rim.map((p, k) => {
        const a = (2 * PI * k) / n
        const id = position.length / 3
        const r = radius * (1 + amount * wave(a))
        if (!last.length) position.push(...p.toArray())
        else
          position.push(
            r * cos(a),
            r * sin(a),
            z + amount * (z < 0.2 ? 0.095 : 0.044) * sin(a * 3 + z * 17),
          )
        const ink = tone(dye, brightness * (1 + 1.35 * amount * wave(a)))
        if (dye === berry && z > 0.31 && z < 0.34 && cos(16 * a) > 0.35) ink.lerp(tone('#edb44e'), 0.83)
        color.push(...ink.toArray())
        skin.push(bones.length - 1, 0, 0, 0)
        weight.push(1, 0, 0, 0)
        return id
      })
      if (last.length) strip(faces, last, ring)
      last = ring
    }
    section(0, 0.155, 0.042, pink, 0.97)
    section(0.073, 0.151, 0.055)
    section(0.144, 0.142, 0.046)
    section(0.213, 0.134, 0.065)
    section(0.24, 0.118, 0.051, pink, 0.86)
    section(0.26, 0.126, 0.071)
    section(0.282, 0.098, 0.025, pink, 0.86)
    section(0.29, 0.099, 0, berry)
    section(0.298, 0.102, 0, cream, 1, true)
    section(0.307, 0.104, 0, cream, 1, true)
    section(0.313, 0.101, 0, berry, 1, true)
    section(0.339, 0.101, 0, berry, 1, true)
    section(0.346, 0.104, 0, cream, 1, true)
    section(0.359, 0.103, 0, cream, 1, true)
    section(0.363, 0.102, 0, berry, 1, true)
    section(0.371, 0.099, 0, berry, 1, true)
    section(0.376, 0.052, 0, berry, 0.62, true)
    // Close under the heel of the palm, without exposing the lining.
    const tip = position.length / 3
    position.push(0, 0, 0.38)
    color.push(...tone(berry, 0.65).toArray())
    skin.push(bones.length - 1, 0, 0, 0)
    weight.push(1, 0, 0, 0)
    last.forEach((id, k) => faces.push(id, last[(k + 1) % n], tip))
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const material = cloth(name)
    material.side = T.DoubleSide
    const mesh = new T.SkinnedMesh(geo, material)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    mesh.add(...bones)
    mesh.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))

    return (b: Pose, past: Pose) => {
      const a = b.arm[i],
        before = past.arm[i]
      const { wrist, elbow } = a
      const chest = new T.Quaternion().setFromEuler(new T.Euler(b.bend, 0, b.lean, 'ZXY'))
      const normal = forward.clone().applyQuaternion(chest)
      const axis = wrist.clone().sub(elbow).normalize()
      const turn = new T.Quaternion().setFromUnitVectors(normal, axis).multiply(chest)
      const lap = clamp(a.lap + a.thigh + a.cup + a.point)
      const rest = lap + a.flat * (1 - between(elbow.y - wrist.y, 0.224, 0.347))
      // A hand supported on the lap exits the sleeve from below.
      // As the pelvis rolls into tawarruk the two cuffs come down at
      // different angles. A hand on the knee reaches farther forwards.
      const outerHip = between(-b.pelvisRoll, 0.045, 0.29)
      const drape = between(lap, 0, 0.56 + 0.21 * outerHip) * (1 - between(b.bend, 0.25, 0.8))
      const onKnee = between(wrist.z - b.hip.z, 0.366, 0.615)
      // Let the upper sleeve settle into the hollow of the bent elbow
      // while the cuff remains fastened to the hand's support point.
      const support = seatedLoad(b) * drape
      const drag = (past.turn * past.greeting - b.turn * b.greeting) * support
      const raised = support * (0.5 + 0.5 * onKnee)
      // Follow the forearm into the heel of the hand. A cuff directed
      // back towards the hips makes the wrist look reversed in profile.
      const outlet = axis.clone().lerp(v(1).applyQuaternion(a.q), 0.45)
      if (drape) {
        outlet.y -= 0.195 + 0.46 * onKnee + 0.81 * a.point - support * (0.25 * onKnee + 0.48 * a.point)
        outlet.normalize()
      }
      const end = axis.clone().lerp(outlet, drape).normalize()
      const cuff = wrist.clone().addScaledVector(end, -0.087)
      const down = turn.clone().premultiply(new T.Quaternion().setFromUnitVectors(axis, end))
      const loose = 1 - between(wrist.z - b.hip.z, 0.124, 0.414)
      const hanging = loose * (1 - between(b.bend, 0.14, 0.55)) * between(b.hip.y, 1.08, 1.39)
      const seated = (1 - between(b.hip.y, 0.51, 0.9)) * (1 - between(b.bend, 0.25, 1.16))
      // The right palm lies over the left forearm. Flatten only the
      // fabric beneath it, preserving the finger and wrist targets.
      const press = i === 1 ? between(a.cover, 0.46, 0.95) : 0
      const centre = elbow.clone().lerp(wrist, 0.248 + 0.145 * hanging + 0.11 * seated)
      // Leave room for the pleat on the loaded side while both palms
      // support the torso. The planted hands stay on their original path.
      const prop =
        between(b.bend, 0.9, 1.13) *
        (1 - between(b.bend, 1.41, 1.6)) *
        (1 - between(b.hip.y, 0.74, 0.93))
      centre.x +=
        side *
        (0.103 * hanging +
          0.036 * seated +
          0.086 * prop +
          0.044 * prop * between(side * b.hip.x, 0.026, 0.068))
      centre.y += (0.066 + 0.024 * outerHip) * seated
      const showing = between(b.hip.y, 0.85, 1.42)
      const depth = centre.clone().sub(b.hip).dot(normal)
      const elevation = axis.dot(v(0, 1, 0).applyQuaternion(chest))
      const lift = between(elevation, 0, 0.237) * between(Math.abs(centre.x), 0.4, 0.57)
      const bow = between(b.bend, 0.78, 1.38) * between(b.hip.y, 1.35, 1.54)
      const front =
        0.388 +
        0.096 * bow -
        (0.146 - 0.058 * between(axis.y, 0.53, 0.83)) * lift -
        0.097 * between(Math.abs(centre.x - b.hip.x), 0.42, 0.72) -
        0.219 * hanging
      centre.addScaledVector(
        normal,
        Math.max(0, mix(front, 0.318 + (0.126 - 0.034 * outerHip) * drape, seated) - depth) *
          Math.max(showing, seated),
      )
      centre.z -= press * 0.04
      centre.x += side * 0.024 * support + 0.033 * drag
      centre.y += 0.063 * raised + 0.008 * side * drag
      centre.z += 0.044 * raised - 0.041 * side * drag
      // Keep the sewn opening outside the chest as the elbow drops.
      // A reach over the kneecap draws the loose fabric farther forward.
      if (drape) {
        centre.x = mix(centre.x, wrist.x + side * 0.086, drape)
        centre.y = mix(centre.y, wrist.y + 0.272 - 0.027 * a.nearKnee + 0.061 * onKnee, drape)
        centre.z = mix(
          centre.z,
          b.hip.z + 0.401 - 0.072 * a.nearKnee + 0.069 * onKnee + 0.114 * between(b.bend, 0.1, 0.35),
          drape,
        )
      }
      if (support) {
        centre.z = mix(
          centre.z,
          wrist.z +
            0.027 +
            (i === 0 ? 0.043 * a.thigh + 0.066 * a.thigh * a.point : 0) -
            0.135 * onKnee -
            0.059 * outerHip * (1 - onKnee),
          support,
        )
        centre.y += support * (0.016 - 0.072 * onKnee)
        centre.x += side * support * (0.019 + 0.016 * (1 - onKnee))
      }
      // Give the inside seam room as the elbows leave the sides.
      const transfer = b.motion === 'sujud' || b.motion === 'bangkit'
      const sweep = !transfer
        ? 0
        : between(wrist.z - b.hip.z, 0.17, 0.34) *
          between(b.bend, 0.065, 0.176) *
          (1 - between(b.bend, 0.57, 0.86)) *
          between(b.hip.y, 0.86, 1.13) *
          (1 - a.cover)
      const reach =
        (1 - between(b.hip.y, 0.68, 0.84)) *
        between(b.bend, 0.18, 0.33) *
        (1 - between(b.bend, 0.53, 0.72)) *
        (1 - drape)
      // When the wrists uncross above the waist, the forward seam must
      // follow the opening elbows before the cuffs swing past the hips.
      const height = wrist.y - b.hip.y
      const opening =
        b.motion === 'sujud' && b.previous === 'itidal'
          ? sweep * between(height, 0.018, 0.099) * (1 - between(height, 0.17, 0.26))
          : 0
      centre.x +=
        side *
        (0.102 * reach +
          0.014 * sweep +
          0.032 * opening +
          0.084 * bow +
          0.026 * support * outerHip * a.thigh)
      centre.z += 0.045 * reach + 0.146 * sweep + 0.067 * bow
      // The fold rises with the loaded elbow as the palms press on the mat.
      if (b.motion === 'bangkit') centre.y += 0.061 * prop * (1 - between(b.bend, 1.29, 1.46))
      // The outer fold follows the elbow with a little inertia. Let that
      // motion die away at the fixed cuff so the palm never detaches.
      const lag = before.elbow.clone().sub(elbow).clampLength(0, 0.105)
      centre.addScaledVector(lag, 0.21)
      // The free span shortens as the elbow comes forward. Limit the
      // bulge along its axis so the gathered rings never reverse order.
      const length = cuff.clone().sub(centre).dot(axis)
      const axial = (1 - between(elevation, 0.28, 0.71)) * (1 - between(a.cover, 0.32, 0.72))
      const room = mix(1, between(length, 0.145, 0.31), axial)
      centre.addScaledVector(axis, -Math.max(0, 0.162 - length) * showing * axial)
      const swing = before.wrist.clone().sub(wrist).clampLength(0, 0.137)
      const seamTurn = chest
        .clone()
        .slerp(
          turn,
          0.63 + 0.21 * hanging - 0.45 * between(elevation, -0.4, 0.13) * showing * (1 - a.cover),
        )
      // At full prostration the chest has turned past vertical. Hanging
      // the armhole towards the mat keeps its inner lip off the sleeve.
      const prone = between(b.bend, 1.57, 1.87)
      seamTurn.slerp(new T.Quaternion().setFromAxisAngle(v(1), 0.89), 0.76 * prone)
      seamTurn.multiply(new T.Quaternion().setFromAxisAngle(v(0, side), 0.18 * prone))
      if (drape > 0) {
        const tangent = cuff.clone().sub(centre).normalize()
        const opening = new T.Quaternion().setFromUnitVectors(normal, tangent).multiply(chest)
        seamTurn.slerp(opening, (0.66 + 0.18 * outerHip) * drape)
        seamTurn.slerp(
          new T.Quaternion().setFromAxisAngle(v(1), 1.14),
          0.57 * outerHip * drape * (1 - onKnee),
        )
        const slope = mix(1.26, 0.865, onKnee)
        seamTurn.slerp(new T.Quaternion().setFromAxisAngle(v(1), slope), 0.55 * support)
        seamTurn.slerp(new T.Quaternion().setFromAxisAngle(v(1), 1.23), 0.81 * drape)
      }
      for (const [j, t] of [0, 0.25, 0.51, 0.73, 0.83, 0.897, 0.957, 1].entries()) {
        const bone = bones[j]
        const free = sin(PI * t)
        bone.position
          .copy(centre)
          .lerp(cuff, t)
          .addScaledVector(swing, free * 0.105 * room)
        bone.position.y +=
          free * ((0.074 - 0.036 * outerHip * drape) * seated - 0.019 * (1 - rest) - 0.058 * drape)
        bone.position.x += side * (0.039 * free + 0.019 * t) * hanging
        // Allow extra cloth at the outside of the elbow and take in the
        // inside of the fold. Both ends remain exactly on their seams.
        bone.position.x += free * (side * 0.018 * support + drag * 0.021)
        bone.position.y -= free * (0.018 * raised + 0.009 * support - 0.036 * support * outerHip)
        bone.position.addScaledVector(
          normal,
          free *
            (0.054 * showing * room +
              (0.075 - 0.046 * outerHip * drape) * seated -
              (0.032 - 0.024 * between(b.hip.y, 0.31, 0.44)) * drape -
              0.091 * press -
              (0.078 - 0.011 * a.nearKnee) * drape +
              0.062 * support * outerHip +
              0.004 * support) -
            0.017 * t * press,
        )
        // Round the last fold into the cuff without moving the seam.
        const follow = a.nearKnee * free * between(t, 0.14, 0.75)
        bone.position.z -= 0.036 * follow
        bone.position.x -= side * 0.019 * follow
        bone.quaternion.slerpQuaternions(
          seamTurn,
          down,
          mix(t, between(t, 0, 0.79), Math.max(room, outerHip * drape)),
        )
        const tight =
          1 - (0.34 + 0.09 * outerHip) * lap - 0.203 * a.cover - 0.204 * hanging - 0.16 * a.knee
        const size = mix(
          tight,
          1 - 0.22 * rest - 0.22 * hanging - 0.18 * a.cover - 0.3 * a.knee,
          between(t, 0.73, 1),
        )
        // Let the bottom of the cuff yield against the top of the knee
        // as the fingers wrap around it, without lifting the wrist.
        const contact = a.cup * support * between(t, 0.79, 1)
        bone.scale.set(
          size * (1 - 0.167 * hanging - 0.336 * press * between(t, 0, 0.59) + 0.096 * free * support),
          size *
            (1 -
              0.146 * free * support -
              0.023 * contact -
              (0.16 + 0.13 * a.point + 0.048 * a.nearKnee + 0.058 * a.cup) * drape),
          1,
        )
      }
      // Copy the entire frame, including the cross-sectional compression.
      anchor.position.copy(bones[0].position)
      anchor.quaternion.copy(bones[0].quaternion)
      anchor.scale.copy(bones[0].scale)
    }
  })
  g.setIndex(triangles)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  return { extra, fit: (b: Pose, past: Pose) => sleeves.forEach((f) => f(b, past)) }
}
