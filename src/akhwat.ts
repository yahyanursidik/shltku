import * as T from 'three'
import { prayerCape, trailingPose } from './mukena.ts'
import { v, between, clamp, mix, rotX, socket, type Pose } from './gerak.ts'
import { loft, cloth, tone, type Ring } from './bentuk.ts'

const { cos, sin, PI, abs } = Math
const cream = '#fff1ca',
  gold = '#f5b44d',
  berry = '#8e356a',
  rose = '#e277a6'
function fabric(parent: T.Group, name: string, geo: T.BufferGeometry) {
  const m = cloth(name, 0.86)
  m.side = T.DoubleSide
  const ob = new T.Mesh(geo, m)
  ob.name = name
  ob.castShadow = ob.receiveShadow = true
  parent.add(ob)
  return ob
}
function rings(n: number): Ring[] {
  return Array.from({ length: n }, (_, i) => [i, 1, 1, tone('#ffffff')])
}

// Fit the binding to the cheeks of the original eyeless face mesh.
function hood(parent: T.Group, cheeks: T.Mesh, wet: boolean) {
  const n = 112
  const ray = new T.Raycaster()
  const points = Array.from({ length: n }, (_, i) => {
    const a = (2 * PI * i) / n,
      h = sin(a)
    const x = -0.004 + cos(a) * (0.306 + 0.025 * h + (wet ? 0.018 : 0))
    const y = 0.388 + (0.324 + (wet ? 0.018 : 0)) * h
    ray.set(v(x, y, 1), v(0, 0, -1))
    return v(x, y, ray.intersectObject(cheeks, false)[0]?.point.z ?? 0.235)
  })
  const trim = [
    [-0.009, -0.014],
    [0.0, 0.009],
    [0.009, 0.02],
    [0.022, 0.024],
    [0.029, 0.023],
    [0.034, 0.018],
    [0.041, 0.028],
    [0.048, 0.031],
    [0.062, 0.026],
  ]
  const outer = wet ? '#be588a' : rose
  const shell = loft(rings(43), n, (p, c, a, i) => {
    const u = cos(a),
      w = sin(a),
      j = Math.round((a * n) / (2 * PI)) % n
    const rim = points[j]
    const weave = sin(9 * a + 0.6) + 0.5 * sin(17 * a)
    if (i < trim.length) {
      const [r, d] = trim[i]
      p.copy(rim).add(v(u * r, w * r, d - r * 0.63))
      c.copy(tone(i === 0 ? berry : i < 4 ? cream : i === 4 ? gold : i === 5 ? berry : outer))
    } else {
      const f = (i - 8) / 34
      // Rotate the ring around the face towards the back of the skull.
      const theta = 0.865 + f * (PI - 0.865)
      const r = sin(theta) * (1 + 0.009 * weave + 0.012 * sin(5 * a + f * 4))
      p.set(-0.011 + 0.516 * u * r, 0.411 + 0.533 * w * r, 0.031 + 0.459 * cos(theta))
      const k = between(f, 0, 0.24)
      const edge = rim.clone().add(v(u * 0.062, w * 0.062, -0.013))
      p.lerp(edge, 1 - k)
      c.copy(tone(outer, (0.99 + 0.043 * weave + 0.055 * w) * (0.91 + 0.09 * between(f, 0, 0.15))))
    }
  })
  // Keep the opening above the brow clear of the prayer mat in full sujud.
  const pos = shell.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const depth = (0.467 / 0.831 - 0.262 * pos.getY(i)) / 0.966
    pos.setZ(i, Math.min(pos.getZ(i), depth))
  }
  shell.computeVertexNormals()
  fabric(parent, 'Kerudung', shell)
  // Embroidered five-petalled flower and two leaves on the temporal seam.
  const pin = new T.Group()
  parent.add(pin)
  pin.name = 'Sulam_melati'
  pin.position.set(-0.357, 0.591, 0.279)
  pin.rotation.set(-0.34, -0.72, 0.16, 'YXZ')
  const bead = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    angle: number,
    color: string,
  ) => {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 16, 10),
      new T.MeshStandardMaterial({ color, roughness: 0.63 }),
    )
    m.name = 'Kelopak'
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.rotation.z = angle
    m.receiveShadow = m.castShadow = true
    pin.add(m)
  }
  bead(-0.034, -0.059, 0.006, 0.017, 0.05, 0.011, -0.58, '#83c1ac')
  bead(0.002, -0.068, 0.002, 0.014, 0.041, 0.012, 0.28, '#55a383')
  for (let i = 0; i < 5; i++) {
    const a = (PI * 2 * i) / 5
    bead(-0.036 * sin(a), 0.036 * cos(a), 0.019, 0.024, 0.037, 0.016, a, cream)
  }
  bead(0, 0, 0.037, 0.027, 0.027, 0.015, 0, gold)
}

// Wide khimar. The front falls past the waist, the back towards the knees.
// Each panel folds independently over the lap and around the hips.
// Shorter side openings leave the forearms free to bend and rise.
function yoke(chest: T.Group, wet: boolean) {
  const levels = [
    0, 0.008, 0.019, 0.031, 0.043, 0.053, 0.068, 0.078, 0.09, 0.12, 0.16, 0.23, 0.31, 0.39, 0.47, 0.55,
    0.63, 0.7, 0.76, 0.82, 0.87, 0.915, 0.96, 1,
  ]
  const panels = 24,
    bands = [0, 0.075, 0.16, 0.258, 0.35, 0.53, 0.72, 1]
  const ids: number[] = [],
    weights: number[] = []
  const hemAt = (a: number) =>
    -0.583 + 0.244 * sin(a) + 0.8 * cos(a) ** 2 + 0.19 * cos(a) ** 6 + 0.011 * cos(24 * a)
  const cape = loft(rings(levels.length), 128, (p, c, a, i) => {
    const t = levels[i],
      f = sin(a),
      s = cos(a)
    const pleat = sin(10 * a + 0.48 * t) + 0.42 * sin(21 * a - 0.45 * t)
    const hem = hemAt(a)
    const sector = (a * panels) / (2 * PI),
      k = Math.floor(sector) % panels,
      next = (k + 1) % panels
    const u = sector - Math.floor(sector)
    const row = Math.min(
      bands.length - 2,
      bands.findLastIndex((v) => v <= t),
    )
    const w = (t - bands[row]) / (bands[row + 1] - bands[row])
    ids.push(row * panels + k, row * panels + next, (row + 1) * panels + k, (row + 1) * panels + next)
    weights.push((1 - u) * (1 - w), u * (1 - w), (1 - u) * w, u * w)
    const thin = between(t, 0.535, 0.976)
    const flare = 1 + 0.047 * pleat * (1 - 0.7 * t)
    const width = (0.592 + 0.057 * sin(PI * t) - 0.371 * thin) * flare
    // The back seam tapers in towards the nape. The front hangs just
    // clear of the fastenings when both forearms cross the chest.
    const depth =
      (0.414 - 0.067 * f - 0.072 * between(t, 0, 0.55) - 0.148 * thin * Math.max(-f, 0)) * flare
    p.set(width * s, mix(hem, 1.408, t), f * depth + 0.018 * t)
    const edge =
      i === 0
        ? berry
        : i <= 2
          ? cream
          : i === 3
            ? gold
            : i === 4 || i === 7
              ? cream
              : i === 5 || i === 6
                ? berry
                : null
    const sprig = i === 6 && cos(32 * a) > 0.1
    c.copy(
      tone(
        sprig ? gold : (edge ?? (wet ? '#d7749d' : '#ef89b0')),
        (0.983 + 0.075 * pleat) * (1 - 0.2 * thin),
      ),
    )
  })
  cape.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  cape.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const mat = cloth('Khimar_sulam', 0.91)
  mat.side = T.DoubleSide
  const shawl = new T.SkinnedMesh(cape, mat)
  shawl.name = 'Khimar_sulam'
  shawl.castShadow = shawl.receiveShadow = true
  shawl.frustumCulled = false
  chest.add(shawl)
  const controls = bands.flatMap((t) =>
    Array.from({ length: panels }, (_, k) => {
      const a = (2 * PI * k) / panels,
        front = sin(a),
        side = cos(a)
      const height = mix(hemAt(a), 1.408, t)
      const bone = new T.Bone()
      bone.name = 'Khimar_lipit_' + k + '_' + bands.indexOf(t)
      shawl.add(bone)
      return { bone, height, front, side, t }
    }),
  )
  shawl.updateMatrixWorld(true)
  shawl.bind(new T.Skeleton(controls.map((c) => c.bone)))
  return (b: Pose) => {
    const { hip, bend } = b
    const k = b.leg[0].knee.clone().lerp(b.leg[1].knee, 0.5)
    const angle = Math.atan2(k.z - hip.z, hip.y - k.y)
    const fold = between(angle + bend, 0.18, 1.36)
    const sit = between(angle, 0.39, 1.26)
    const bow = between(bend, 0.32, 1.75)
    const floor = 1 - between(hip.y, 0.41, 0.82)
    for (const { height: h, side: x, front: f, t, bone } of controls) {
      const back = between(-f, 0, 0.8)
      const front = between(f, 0.03, 0.8)
      const weight = 1 - between(t, 0.04, 0.61)
      const lift = between(0.75 - h, 0.12, 0.81)
      const lap = (0.557 * front + 0.19 * x * x) * fold * weight
      // Bend the train around the outer curve of the pelvis, then
      // collect the excess cloth above the seat when sitting.
      const arc = Math.max(0.07 - h, 0) / 0.432
      const deltaY = lap + back * (0.432 * (arc - sin(arc)) * bow + (0.51 * sit + 0.16 * floor) * weight)
      const deltaZ =
        (0.187 * sit - 0.062 * bow) * front * weight +
        back * (0.432 * (1 - cos(arc)) * bow + 0.051 * sit * weight)
      // Let a raised arm lift its own outer fold, keeping the opposite
      // side hanging and the hem clear of fingers on the thigh.
      const arm = b.arm[x < 0 ? 0 : 1]
      const high = between(arm.elbow.y - hip.y, 0.65, 1.125)
      const sideLift = (0.29 * high + 0.065 * fold) * x ** 4 * lift
      bone.position.set(
        -x * (0.039 * fold + 0.006 * high) * lift,
        deltaY + sideLift,
        deltaZ - 0.033 * front * fold * lift,
      )
    }
  }
}

// A single continuous skirt. Two independently driven cross sections per
// ring let the cloth span the legs through iftirasy, tawarruk and kneeling.
// The outer panels track the shin. The middle panel blends the two supports.
function skirt(root: T.Group, wet: boolean, prayer: boolean) {
  const rows = [
    [-0.24, 0.125, 0.14],
    [-0.16, 0.177, 0.195],
    [-0.05, 0.167, 0.19],
    [0.1, 0.184, 0.207],
    [0.25, 0.213, 0.224],
    [0.42, 0.222, 0.211],
    [0.61, 0.213, 0.191],
    [0.76, 0.209, 0.175],
    [0.88, 0.2, 0.157],
    [1, 0.193, 0.154],
    [1, 0.193, 0.154],
    [1, 0.193, 0.154],
    [1, 0.193, 0.154],
    [1, 0.194, 0.154],
    [1.12, 0.2, 0.161],
    [1.24, 0.205, 0.161],
    [1.42, 0.212, 0.173],
    [1.59, 0.221, 0.18],
    [1.71, 0.222, 0.188],
    [1.77, 0.228, 0.19],
    [1.82, 0.229, 0.192],
    [1.837, 0.23, 0.194],
    [1.859, 0.231, 0.195],
    [1.88, 0.231, 0.195],
    [1.898, 0.232, 0.196],
    [1.915, 0.233, 0.197],
    [1.93, 0.233, 0.196],
    [1.94, 0.232, 0.193],
  ]
  // Separate the two centres in the bind pose so the broad section
  // between the knees has continuous normals, even in a close view.
  const spacing = prayer ? 0.19 : 0
  const n = 96,
    ids: number[] = [],
    weights: number[] = []
  const g = loft(rings(rows.length), n, (p, c, a, i) => {
    const [t, x, z] = rows[i],
      u = cos(a),
      f = sin(a)
    const w = clamp(0.5 + u * 1.5625),
      wave = sin(14 * a + 0.41 * t) + 0.38 * sin(23 * a - t * 0.52)
    const border = [berry, cream, cream, gold, rose, cream, berry]
    const trim = i >= 21 ? border[i - 21] : wet ? '#645685' : '#784a86'
    c.copy(tone(trim, (0.952 + (prayer ? 0.077 : 0.135) * wave) * (0.82 + 0.18 * clamp(t * 2))))
    const side = clamp((abs(u) - 0.32) / 0.68)
    const fold = 1 + 0.044 * wave
    p.set(
      x * side * Math.sign(u) * fold + spacing * (2 * w - 1),
      0.72 * t + 0.01 * i,
      z * Math.sign(f) * Math.sqrt(1 - side * side) * fold,
    )
    ids.push(i * 2, i * 2 + 1, 0, 0)
    weights.push(1 - w, w, 0, 0)
  })
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const name = wet ? 'Rok_wudhu' : 'Rok_mukena'
  const material = cloth(name, 0.89)
  material.side = T.DoubleSide
  const ob = new T.SkinnedMesh(g, material)
  ob.name = name
  ob.receiveShadow = ob.castShadow = true
  ob.frustumCulled = false
  root.add(ob)
  const bones = Array.from({ length: rows.length * 2 }, (_, i) => {
    const b = new T.Bone()
    b.name = 'Rok_lipat_' + i
    // An unfolded bind pose keeps the surface normals and hem editable in Blender.
    b.position.x = i % 2 ? spacing : -spacing
    b.position.y = g.attributes.position.getY(Math.floor(i / 2) * n)
    ob.add(b)
    return b
  })
  ob.updateMatrixWorld(true)
  ob.bind(new T.Skeleton(bones))
  return (b: Pose, past: Pose) => {
    for (let j = 0; j < 2; j++) {
      const { knee, ankle } = b.leg[j]
      const swing = past.leg[j].knee.clone().sub(knee).clampLength(0, 0.128)
      const hip = socket(b, j === 0 ? -1 : 1)
      const upper = knee.clone().sub(hip).normalize(),
        lower = ankle.clone().sub(knee).normalize()
      // A hem crosses both legs. Keep its transverse axis level while the
      // feet turn outward. Following tibial twist would knot the fabric.
      const pitch = Math.atan2(-upper.z, -upper.y)
      const shin = Math.atan2(-lower.z, -lower.y)
      const delta = shin - pitch
      const arc = delta < -PI ? delta + 2 * PI : delta > PI ? delta - 2 * PI : delta
      const rest = between(-upper.y, -0.06, 0.91)
      const tuck = between(upper.dot(lower), -0.97, -0.11)
      for (let i = 0; i < rows.length; i++) {
        const [t, , z] = rows[i],
          bone = bones[2 * i + j]
        const hinge = t < 1 ? 0 : t > 1 ? 1 : (i - 9) / 4
        bone.position.copy(t <= 1 ? hip : knee).lerp(t <= 1 ? knee : ankle, t <= 1 ? t : t - 1)
        bone.quaternion.copy(rotX(PI + pitch + arc * hinge))
        // Ease fullness away from the hand supports at the knees and the
        // tucked foot. The mat limits the vertical extent of each fold.
        const lowerPanel = between(t, 1, 1.64)
        // Ease the sides of the skirt inward under the resting palms.
        const waist = prayer
          ? between(b.hip.y, 0.97, 1.42) *
            (1 - between(b.bend, 0.55, 0.86)) *
            between(t, -0.18, 0.04) *
            (1 - between(t, 0.64, 0.95))
          : 0
        // Draw the sides in as the fingers pass the knees. The centre
        // section still bridges the gap between the thighs.
        const drawn = prayer
          ? between(knee.z - hip.z, 0.09, 0.25) *
            between(b.hip.y, 0.62, 0.83) *
            (1 - between(b.bend, 0.96, 1.4)) *
            (1 - between(t, 1.18, 1.59)) *
            between(t, -0.29, 0.06)
          : 0
        const wide =
          1 -
          (1 - rest) * 0.104 -
          (1 - tuck) * lowerPanel * 0.16 -
          Math.max(0.355 * waist, 0.414 * drawn)
        const ease = prayer ? between(t, 0.99, 1.91) * rest : 0
        const kneeLoad = prayer
          ? between(b.bend, 1, 1.48) *
            between(b.hip.y, 1.28, 1.53) *
            between(t, 0.38, 0.64) *
            (1 - between(t, 0.87, 1))
          : 0
        // Limit the depth under each palm in the local thigh frame.
        // The tilted hip also compresses the returning layer over the shin.
        const onLap = prayer
          ? (1 - between(b.hip.y, 0.525, 0.74)) * (1 - between(b.bend, 0.21, 0.48))
          : 0
        const load = onLap * between(t, 0.05, 0.3) * (1 - between(t, 1, 1.32))
        const rolled = between(-b.pelvisRoll, 0.09, 0.49)
        const radius =
          0.13 - rolled * (j === 0 ? 0.036 + 0.022 * (1 - between(b.arm[j].point, 0.01, 0.41)) : 0.013)
        const depth =
          1.08 - 0.215 * kneeLoad - (1 - rest) * 0.113 - (1 - tuck) * lowerPanel * 0.13 + 0.186 * ease
        const deep =
          depth -
          load * Math.max(0, depth - radius / z) -
          0.235 * onLap * rolled * between(t, 1.08, 1.29) * (1 - between(t, 1.47, 1.74))
        const height = Math.abs(z * deep * sin(pitch + arc * hinge)) * 1.066
        const fit = height > 0 ? clamp((bone.position.y - 0.002) / height) : 1
        // Below the knee, leave the planted ankle and the contact fold fixed.
        // The free span trails the shin, with room to spare over the lining.
        const loose = between(t, 1, 1.54) * between(bone.position.y - height, 0.015, 0.34)
        bone.position.z += swing.z * loose * 0.28
        bone.scale.set(wide + 0.37 * ease, 1, deep * fit)
      }
    }
  }
}

export function outfit(
  root: T.Group,
  chest: T.Group,
  head: T.Group,
  face: T.Mesh,
  wet: boolean,
  home: boolean,
) {
  const scarf = new T.Group()
  scarf.name = 'Jilbab'
  head.add(scarf)
  hood(scarf, face, wet)
  const prayer = !wet && !home
  const khimar = prayer ? prayerCape(root) : yoke(chest, wet)
  const dress = skirt(root, wet, prayer)
  return (b: Pose) => {
    const past = prayer ? trailingPose(b) : b
    khimar(b, past)
    dress(b, past)
  }
}

// In the private wash station the whole view switches to an anatomical
// diagram for W06. Keep only the two articulated hands and the outline of
// the head and ears. Both the wipe and the camera use the same skull frame.
export function wipeDiagram(root: T.Group, chest: T.Group, head: T.Group, face: T.Object3D) {
  const demo = new T.Group()
  demo.name = 'Skema_usap'
  head.add(demo)
  const profile = face.clone(true)
  const mint = new T.MeshStandardMaterial({ color: '#80d9cb', roughness: 0.84 })
  const auricle = new T.MeshStandardMaterial({ color: '#45a798' })
  const ink = new T.MeshBasicMaterial({ color: '#135459', side: T.BackSide })
  profile.traverse((o) => {
    if (o instanceof T.Mesh) o.material = o.name === 'Wajah_1' ? mint : auricle
    o.name = 'Skema_' + o.name
  })
  demo.add(profile)
  const skull = new T.Mesh(new T.SphereGeometry(1, 56, 32), mint)
  skull.name = 'Skema_kepala'
  skull.position.set(-0.031, 0.477, 0.049)
  skull.scale.set(0.418, 0.458, 0.408)
  skull.receiveShadow = true
  demo.add(skull)
  const outline = demo.clone(true)
  outline.name = 'Garis_skema'
  outline.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = ink
      o.name = 'Garis_' + o.name
      o.castShadow = o.receiveShadow = false
    }
  })
  outline.scale.setScalar(1.035)
  outline.position.y = -0.016
  demo.add(outline)
  // A dotted centre line marks the actual route, forehead to nape and back.
  const trail = new T.Group()
  trail.name = 'Lintasan_usap'
  demo.add(trail)
  const mark = new T.MeshBasicMaterial({ color: '#107176' })
  for (let i = 0; i <= 15; i++) {
    const a = 0.52 + (2.693 * i) / 15
    const r = i === 0 || i === 15 ? 0.024 : 0.013
    const dot = new T.Mesh(new T.SphereGeometry(r, 12, 8), mark)
    dot.name = 'Jejak_air_' + i
    dot.position.set(-0.031, 0.477 + 0.46 * sin(a), 0.049 + 0.411 * cos(a))
    trail.add(dot)
  }
  const footGuide = root.getObjectByName('Skema_kaki')!
  const hide = [
    ...root.children.filter((o) => o !== chest && o !== footGuide && !o.name.startsWith('Telapak_')),
    ...chest.children.filter((o) => o !== head),
    ...head.children.filter((o) => o !== demo),
  ]
  demo.visible = false
  footGuide.visible = false
  return (motion: string) => {
    const headView = motion === 'usap',
      footView = motion === 'kaki'
    if (headView === demo.visible && footView === footGuide.visible) return
    demo.visible = headView
    footGuide.visible = footView
    for (const ob of hide) ob.visible = !(headView || footView)
  }
}
