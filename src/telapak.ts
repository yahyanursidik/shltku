import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { v, clamp, mix, ukuran, type Pose } from './gerak.ts'
import { loft, cloth, tone, sawo, bind, dy, dz, type Ring } from './bentuk.ts'

const { PI } = Math
function shape(parent: T.Group, name: string, parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)
  const m = new T.Mesh(g, cloth(name, 0.665))
  m.name = name
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const row = (height: number, rx: number, rz: number, shade = 1, x = 0, z = 0): Ring => [
  height,
  rx,
  rz,
  tone(sawo, shade),
  x,
  z,
]
function oval(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
  const g = new T.SphereGeometry(1, 12, 8).deleteAttribute('uv')
  const rgb = Array.from({ length: g.attributes.position.count }, () => tone(color).toArray()).flat()
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  return g.scale(w, h, d).translate(x, y, z)
}
const nail = '#ffc29e'
export function hand(parent: T.Group, s: number, longCuffs = false) {
  const root = new T.Group()
  root.name = s < 0 ? 'Telapak_kanan' : 'Telapak_kiri'
  parent.add(root)
  // Hand space +X points towards the fingers, +Y towards the thumb.
  const palm = loft(
    [
      row(-0.043, 0.002, 0.002),
      row(-0.023, 0.052, 0.042, 0.94),
      row(0, 0.064, 0.054),
      row(0.035, 0.069, 0.052),
      row(0.065, 0.079, 0.053, 1, -0.001, 0.005 * s),
      row(0.103, 0.085, 0.049, 1, -0.004, 0.005 * s),
      row(0.135, 0.085, 0.042, 1, -0.005, 0.002 * s),
      row(0.163, 0.084, 0.035, 1, -0.004),
      row(0.18, 0.073, 0.029, 0.99, -0.003),
      row(0.187, 0.056, 0.022, 0.944),
      row(0.198, 0.004, 0.002, 0.93),
    ],
    28,
    (p, c, a) => {
      const bend = clamp((p.y - 0.093) / 0.081)
      p.y -= bend * 0.022 * Math.abs(Math.cos(a) - 0.24) ** 2
      p.z += bend * 0.014 * s * Math.cos(a) ** 2
      if (p.z * s > 0.03) c.multiplyScalar(0.965)
    },
  ).rotateZ(-PI / 2)
  const thumb = loft(
    [
      row(0, 0.003, 0.003, 0.9),
      row(0.019, 0.032, 0.029),
      row(0.042, 0.039, 0.036),
      row(0.073, 0.034, 0.033),
      row(0.092, 0.028, 0.028, 0.91),
      row(0.099, 0.03, 0.029),
      row(0.133, 0.028, 0.027),
      row(0.149, 0.025, 0.025),
      row(0.163, 0.017, 0.018),
      row(0.167, 0.001, 0.001),
    ],
    18,
  )
  const thumbNail = oval(0, 0.139, -s * 0.024, 0.016, 0.018, 0.004, nail)
  // The thumb opposes the fingers at the base and flexes at its own IP joint.
  // Keep the nail attached to the distal phalanx throughout the movement.
  const thumbJoints = bind(
    root,
    'Ibu_jari',
    mergeGeometries([thumb, thumbNail]),
    cloth('Ibu_jari', 0.665),
    [0, 0.096],
    (h) => clamp((h - 0.077) / 0.038),
  )
  const base = thumbJoints[0].parent!
  const thumbRest = v(0.037, 0.033, s * 0.017)
  base.position.copy(thumbRest)
  shape(root, 'Tangan', [palm])
  const fingers = [0.145, 0.161, 0.148, 0.119].map((len, i) => {
    const r = [0.023, 0.024, 0.022, 0.019][i],
      x = [0.157, 0.169, 0.162, 0.142][i],
      y = [0.058, 0.016, -0.026, -0.064][i]
    const line = (a: number, k: number, c = 1) => row(a * len, k * r, k * r * 0.948, c)
    const phalanges = loft(
      [
        line(-0.091, 0.17),
        line(-0.024, 0.94),
        line(0.05, 1.03),
        line(0.19, 1),
        line(0.364, 0.91),
        line(0.407, 0.968, 0.93),
        line(0.445, 0.978),
        line(0.49, 0.91),
        line(0.652, 0.844),
        line(0.684, 0.897, 0.93),
        line(0.72, 0.916),
        line(0.841, 0.861),
        line(0.906, 0.812),
        line(0.96, 0.64),
        line(1, 0.051),
      ],
      14,
    )
    const g = mergeGeometries([
      phalanges,
      oval(0, 0.859 * len, -s * 0.786 * r, r * 0.608, 0.098 * len, 0.0034, nail),
    ])
    const bones = bind(
      root,
      ['Telunjuk', 'Tengah', 'Manis', 'Kelingking'][i],
      g,
      cloth('Jari', 0.62),
      [0, len * 0.421, len * 0.697],
      (h) => clamp((h / len - 0.331) / 0.187) + clamp((h / len - 0.608) / 0.17),
    )
    // Flex each knuckle separately so the index pad can follow the ear
    // while the remaining fingers fold clear of it.
    const earCurve = [
      [1.02, 1.15, 0.55],
      [0.47, 1.59, 0.99],
      [0.57, 1.64, 0.98],
      [0.66, 1.62, 0.91],
    ][i]
    // MCP, PIP and DIP flexion. The free index extends as the middle
    // finger meets the thumb. The shorter outer fingers curl separately.
    const pointing = [
      [-0.505, 0.047, 0.039],
      [0.568, 1.278, 0.92],
      [1.188, 1.597, 0.746],
      [1.344, 1.619, 0.831],
    ][i]
    const grip = [
      [0.306, 0.281, 0.076],
      [0.328, 0.065, 0.012],
      [0.309, 0.135, 0.056],
      [0.408, 0.291, 0.081],
    ][i]
    return ({
      curl,
      spread,
      ear,
      scalp,
      point,
      tasyahud,
      indexBend,
      clench,
      knee,
      flat,
      lap,
      thigh,
      cup,
      cover,
      paired,
      weave,
      pinky,
    }: Pose['arm'][number]) => {
      const c = curl * (0.823 + i * 0.12)
      const rest = i === 0 ? clamp((indexBend - 0.3) / 0.7) ** 2 : 0
      const relaxed = [0.187, 0.027, -0.103, -0.299][i]
      // Blend into the wider fan as the long cuffs meet. Interlacing
      // is driven mainly by the middle joints once the gaps are open.
      const fan = longCuffs
        ? mix(relaxed, [0.662, 0.213, -0.223, -0.68][i], paired)
        : paired
          ? [0.478, 0.158, -0.162, -0.525][i]
          : relaxed
      const q = new T.Quaternion().setFromAxisAngle(
        dz,
        -PI / 2 +
          mix(
            fan * spread * (i === 0 ? 1 - ear : 1),
            i === 0 ? (tasyahud ? 0.21 - 0.11 * indexBend : 0.246 - 0.146 * indexBend) : 0,
            point,
          ),
      )
      const p = v(x, y, s * (i === 3 ? 0.011 : 0.002))
      // Let the knuckles fan slightly with the web of the hand.
      if (longCuffs && paired) p.y += [0.016, 0.005, -0.007, -0.017][i] * paired * spread
      if (tasyahud && i === 0) p.x -= 0.004 * point
      for (let j = 0; j < 3; j++) {
        // +Y rotates to +Z on a positive X rotation in finger space.
        let angle = mix(c * [0.73, 1.18, 0.71][j], [curl, 0.195, 0.141][j], scalp)
        if (weave)
          angle = mix(
            angle,
            longCuffs
              ? [
                  [0.046, 0.616, 0.259],
                  [0.054, 0.652, 0.256],
                  [0.056, 0.663, 0.259],
                  [0.063, 0.754, 0.289],
                ][i][j]
              : [
                  [0.526, 0.083, 0.039],
                  [0.482, 0.078, 0.035],
                  [0.517, 0.08, 0.042],
                  [0.6, 0.087, 0.055],
                ][i][j],
            weave,
          )
        if (pinky)
          angle = mix(
            angle,
            i === 3 ? [0.048, 0.071, 0.063][j] : [0.717 + 0.057 * i, 1.433, 0.746][j],
            pinky,
          )
        if (point) {
          // Most of the motion comes from the base knuckle. The other
          // joints follow in a relaxed arc, independent of the hand grip.
          const flexion =
            i === 0 ? indexBend * [0.72, 0.185, 0.087][j] + rest * [0.18, 0.84, 0.316][j] : 0
          let joint = pointing[j]
          if (i === 1 && clench) joint = [1.25, 1.57, 0.69][j]
          else if (i === 1 && tasyahud) joint = [0.54, 1.216, 0.907][j]
          else if (i === 0 && tasyahud) joint = mix([-0.359, 0.079, 0.055][j], joint, rest)
          angle = mix(angle, joint + flexion, point)
        }
        if (knee) angle = mix(angle, grip[j], knee)
        if (flat) angle = mix(angle, [[0.098, 0.06, 0.084, 0.11][i], -0.031, -0.042][j], flat)
        if (lap) angle = mix(angle, [curl * 0.52, curl * 1.01, curl * 0.8][j], lap)
        // Slightly more flexion on the outside of the thigh.
        if (thigh)
          angle = mix(
            angle,
            [
              [curl, 0.13, 0.095],
              [0.09, 0.112, 0.084],
              [0.087, 0.103, 0.086],
              [0.289, 0.178, 0.122],
            ][i][j],
            thigh,
          )
        // The pads drape around the front of the seated knee. These
        // knuckle angles are independent of the wider grip used in ruku.
        if (cup)
          angle = mix(
            angle,
            [
              [0.423, 0.482, 0.24],
              [0.396, 0.487, 0.221],
              [0.351, 0.465, 0.256],
              [curl, 0.413, 0.269],
            ][i][j],
            cup,
          )
        if (cover && s < 0) angle = mix(angle, [[0.118, 0.045, 0.135, 0.263][i], 0.039, 0.039][j], cover)
        q.multiply(new T.Quaternion().setFromAxisAngle(v(1), s * mix(angle, earCurve[j], ear)))
        bones[j].position.copy(p)
        bones[j].quaternion.copy(q)
        p.addScaledVector(dy.clone().applyQuaternion(q), len * [0.421, 0.276, 0.303][j])
      }
    }
  })
  return (a: Pose['arm'][number]) => {
    root.position.copy(a.wrist)
    root.quaternion.copy(a.q)
    let flex = mix(mix(mix(0.22 + 0.39 * a.curl, 0.103, a.scalp), 0.418, a.ear), -0.017, a.paired)
    if (longCuffs) flex -= 0.246 * a.paired
    let swing = mix(mix(-1.049 + 0.345 * a.spread, -0.872, a.scalp), -0.604, a.ear)
    // Local thumb flexion and abduction are independent of wrist roll.
    for (const [weight, bend, angle] of [
      [a.weave, longCuffs ? -0.12 : 0.119, -0.66],
      [a.pinky, 0.25, -0.92],
      [a.open, 0.062, -0.895],
      [a.cover, s < 0 ? 0.295 : 0.019, s < 0 ? -0.961 : -1.103],
      [a.knee, 0.316, -0.43],
      [a.flat, 0.04, -1.036],
      [a.lap, 0.101, -1.049],
      [a.thigh, 0.105, -1.049],
      [a.cup, 0.324, -1.013],
      [a.point, a.clench ? 0.588 : 0.816, a.clench ? -1.072 : -1.54],
    ]) {
      flex = mix(flex, bend, weight)
      swing = mix(swing, angle, weight)
    }
    // The thumb pad meets the end of the middle finger for a ring.
    // Over a closed fist it rides on the outside of the first knuckle.
    base.position.copy(thumbRest)
    if (a.tasyahud)
      base.position.addScaledVector(
        a.clench
          ? v(-0.004, 0.014 * (1 - a.point), s * (0.009 + 0.025 * (1 - a.point)))
          : v(0.0048, 0.001, -s * 0.005),
        a.point,
      )
    base.rotation.set(s * flex, -s * mix(0.115, a.clench ? -1.92 : -2.55, a.point), swing, 'ZXY')
    thumbJoints[1].rotation.x = s * (a.clench ? 0.74 : 0.535) * a.point
    fingers.forEach((fn) => fn(a))
  }
}
// Join the knit to the opening over the instep. The first ring eases the
// turn at the heel, the two higher rings follow the shin inside the trouser.
function stocking(heel: T.BufferGeometry) {
  const cuff = loft(
    [
      [0.08, 0.052, 0.054, tone('#f7deef')],
      [0.119, 0.055, 0.055, tone('#f7deef')],
      [0.163, 0.057, 0.057, tone('#edd3e3')],
    ],
    24,
  )
  const indices = heel.index!.array,
    kept: number[] = []
  for (let k = 0; k < indices.length; k += 6) {
    const row = Math.floor(indices[k] / 28),
      col = indices[k] % 28
    if (row >= 2 && row < 6 && col >= 17 && col < 25) continue
    for (let i = 0; i < 6; i++) kept.push(indices[k + i])
  }
  const rim: number[] = []
  for (let i = 4; i < 6; i++) rim.push(i * 28 + 25)
  for (let i = 25; i > 17; i--) rim.push(6 * 28 + i)
  for (let i = 6; i > 2; i--) rim.push(i * 28 + 17)
  for (let i = 17; i < 25; i++) rim.push(2 * 28 + i)
  for (let i = 2; i < 4; i++) rim.push(i * 28 + 25)
  const start = heel.attributes.position.count
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length
    kept.push(rim[i], start + i, rim[j], rim[j], start + i, start + j)
  }
  heel.setIndex(kept)
  const knit = mergeGeometries([heel, cuff])
  knit.computeVertexNormals()
  return knit
}

export function foot(
  parent: T.Group,
  s: number,
  mode: 'bare' | 'rinse' | 'sock' | 'stocking' | 'sock-detail' | 'guide' = 'bare',
) {
  const guide = mode === 'guide',
    long = mode === 'stocking',
    covered = long || mode === 'sock' || mode === 'sock-detail',
    articulated = mode === 'rinse' || guide
  const root = new T.Group()
  parent.add(root)
  root.name = (guide ? 'Peraga_' : 'Kaki_') + (s < 0 ? 'kanan' : 'kiri')
  const line = (z: number, w: number, bottom: number, top: number, light = 1, x = 0): Ring =>
    row(z, w, (top - bottom) / 2, light, x * s, -(bottom + top) / 2)
  const heel = loft(
    [
      // The teaching model is viewed directly along the heel seam.
      mode === 'sock-detail' ? line(-0.1, 0, -0.06, -0.06) : line(-0.099, 0.005, -0.064, -0.057),
      line(-0.092, 0.039, -0.101, -0.024),
      line(-0.072, 0.065, -0.122, 0.017),
      line(-0.049, 0.072, -0.135, 0.045),
      line(-0.008, 0.077, -0.135, 0.063),
      line(0.028, 0.081, -0.135, 0.062),
      line(0.06, 0.08, -0.127, 0.04, 1, 0.003),
      line(0.101, 0.082, -0.112, 0.012, 1, 0.006),
      line(0.152, 0.092, -0.109, -0.012, 1, 0.009),
      line(0.183, 0.101, -0.119, -0.022, 1, 0.006),
      line(0.219, 0.108, -0.134, -0.034),
      line(0.232, 0.11, -0.135, -0.039, 1, -0.001),
      line(0.248, 0.113, -0.135, -0.045, 1, -0.003),
      line(0.26, 0.113, -0.135, -0.05, 1, -0.004),
      line(0.27, 0.111, -0.134, -0.055, 1, -0.006),
      line(0.279, 0.104, -0.132, -0.061, 0.97, -0.009),
      line(0.288, 0.085, -0.124, -0.067, 0.94, -0.017),
      line(0.296, 0.061, -0.112, -0.074, 0.92, -0.029),
      line(0.302, 0.001, -0.093, -0.092, 0.91, -0.059),
    ],
    28,
    (p, c, a) => {
      if (p.z > 0.118) p.z = 0.118 + (p.z - 0.118) * 0.69
      p.z += clamp(1 - Math.abs(p.y - 0.13) / 0.086) * Math.cos(a) * s * 0.015
      // The inside edge of the arch rises between the heel and forefoot.
      const arch = Math.sin(PI * clamp((p.y - 0.018) / 0.2))
      if (p.z > 0.048) {
        const inside = clamp(0.45 - p.x * s * 5)
        p.z -= 0.019 * inside * arch * clamp((p.z - 0.048) * 14)
        c.lerp(tone('#ffbd91'), 0.42 * clamp((p.z - 0.05) * 24))
        c.multiplyScalar(0.974 - 0.094 * arch * inside)
      }
    },
  ).rotateX(PI / 2)
  const ankles = [-1, 1].map((i) =>
    oval(s * i * 0.06, -0.008 - i * 0.015, 0.001, 0.021, 0.03, 0.031, sawo),
  )
  if (guide) {
    // An independent classroom model in the same mint palette as the
    // head diagram. No exposed foot, skin shading or nails on the child.
    const top = loft(
      [
        [-0.031, 0.079, 0.075, tone('#58bdb5')],
        [0.018, 0.078, 0.073, tone('#83dace')],
        [0.052, 0.074, 0.07, tone('#7dd6c9')],
        [0.058, 0.075, 0.071, tone('#187b78')],
        [0.068, 0.075, 0.071, tone('#187b78')],
        [0.069, 0.072, 0.068, tone('#a1e9dd')],
        [0.071, 0, 0, tone('#a1e9dd')],
      ],
      32,
    )
    shape(root, 'Batas_mata_kaki', [top])
  }
  if (covered || guide) {
    for (const g of [heel, ...ankles]) {
      const ink = g.getAttribute('color')
      for (let i = 0; i < ink.count; i++) {
        const c = guide
          ? tone(g === heel ? '#75d7ca' : '#ffbd51')
          : tone('#f7deef', 0.87 + 0.11 * ink.getX(i))
        ink.setXYZ(i, c.r, c.g, c.b)
      }
    }
  }
  // Bend a continuous forefoot around the ball. Intermediate rings distribute
  // the rotation from the metatarsals to the toes and keep the pad rounded.
  const pad = bind(
    root,
    'Tumit_dan_mata_kaki',
    long ? stocking(heel) : mergeGeometries([heel, ...ankles]),
    cloth(guide ? (s < 0 ? 'Peraga_kanan' : 'Peraga_kiri') : 'Telapak_kaki', 0.665),
    Array(long ? 7 : 5).fill(0),
    (y, z) => (long && y > 0.07 ? (y < 0.1 ? 5 : 6) : 4 * clamp((z - 0.194) / 0.078)),
  )
  const toes: T.BufferGeometry[] = []
  const centers: number[] = []
  let offset = -0.115
  if (covered) {
    const knit = loft(
      [
        [-0.039, 0.105, 0.042, tone('#f7deef')],
        [-0.007, 0.117, 0.044, tone('#f7deef')],
        [0.022, 0.118, 0.044, tone('#f7deef')],
        [0.058, 0.113, 0.042, tone('#f7deef'), -0.008 * s],
        [0.076, 0.103, 0.041, tone('#dfb5d2'), -0.016 * s],
        [0.082, 0.097, 0.04, tone('#edcee1'), -0.021 * s],
        [0.101, 0.076, 0.037, tone('#f7deef'), -0.037 * s],
        [0.113, 0.047, 0.024, tone('#f7deef'), -0.06 * s],
        [0.118, 0.001, 0.001, tone('#f7deef'), -0.067 * s],
      ],
      32,
    )
      .rotateX(PI / 2)
      .translate(0, -0.008, 0)
    toes.push(knit)
  }
  for (let i = 0; i < (covered ? 0 : 5); i++) {
    const r = [0.032, 0.024, 0.021, 0.019, 0.016][i],
      len = [0.114, 0.105, 0.092, 0.074, 0.058][i]
    const x = (offset + r) * s
    centers.push(x)
    const y = -0.052 + r * 1.052
    const g = loft(
      [
        row(-0.028, 0, 0),
        row(-0.015, r * 0.866, r * 0.923, 0.957),
        row(0.002, r, r * 1.05),
        row(0.255 * len, 0.92 * r, 0.98 * r),
        row(0.419 * len, 0.856 * r, 0.934 * r, 0.94),
        row(0.493 * len, 0.921 * r, 1.02 * r),
        row(0.682 * len, 0.949 * r, r),
        row(0.838 * len, 0.83 * r, 0.934 * r),
        row(0.956 * len, 0.54 * r, 0.61 * r),
        row(len, 0.002, 0.002),
        row(len + 0.00035, 0, 0),
      ],
      16,
    )
      .rotateX(PI / 2)
      .translate(x, y, 0)
    if (guide) {
      const ink = g.getAttribute('color')
      const c = tone(i % 2 === 0 ? '#51bdb7' : '#89ded0')
      for (let j = 0; j < ink.count; j++) ink.setXYZ(j, c.r, c.g, c.b)
      toes.push(g)
    } else toes.push(g, oval(x, y + r * 0.95, len * 0.732, r * 0.619, 0.004, r * 0.672, nail))
    offset += 2 * r - 0.001
  }
  // Each toe pivots at its base during wudhu. The stationary prayer
  // foot keeps its original single mesh and metatarsal bend.
  const front = articulated ? new T.Group() : shape(root, 'Jari_kaki', toes)
  const digits: T.Mesh[] = []
  if (articulated) {
    front.name = 'Jari_kaki'
    root.add(front)
    for (const [i, x] of centers.entries()) {
      const digit = shape(
        front as T.Group,
        (guide ? 'Peraga_jari_' : 'Jari_kaki_') + (i + 1),
        (guide ? [toes[i]] : toes.slice(2 * i, 2 * i + 2)).map((g) => g.translate(-x, 0, 0)),
      )
      digit.position.x = x
      digits.push(digit)
    }
  }
  const base = v(0, -0.083, ukuran.telapak)
  const toeSurface = covered ? (front as T.Mesh).geometry.attributes.position : null
  front.position.copy(base)
  return (a: Pose['leg'][number]) => {
    root.position.copy(a.ankle)
    root.rotation.set(a.pitch, a.yaw, a.roll ?? 0, 'YXZ')
    front.rotation.x = a.toes
    digits.forEach((toe, i) => (toe.rotation.y = s * (a.fan?.[i] ?? 0)))
    if (long) {
      const shin = a.knee
        .clone()
        .sub(a.ankle)
        .normalize()
        .applyQuaternion(root.quaternion.clone().invert())
      pad[6].quaternion.setFromUnitVectors(dy, shin)
      pad[5].quaternion.identity().slerp(pad[6].quaternion, 0.77)
    }
    for (let i = 1; i <= 4; i++) {
      const bone = pad[i]
      bone.rotation.x = (a.toes * i) / 4
      bone.position.copy(base).negate().applyQuaternion(bone.quaternion).add(base)
    }
    if (toeSurface) {
      // The extra knit over the little toe flattens against the mat when
      // the foot rolls under the hip. Leave the metatarsal pivot in place.
      const up = v(0, 1, 0).applyQuaternion(root.quaternion.clone().invert())
      const normal = up.clone().applyQuaternion(front.quaternion.clone().invert())
      const p = v(),
        height = root.position.y + base.dot(up)
      let low = 0
      for (let i = 0; i < toeSurface.count; i++) {
        low = Math.min(low, height + p.fromBufferAttribute(toeSurface, i).dot(normal))
      }
      front.position.copy(base).addScaledVector(up, -low)
    }
  }
}
