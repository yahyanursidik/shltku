import * as T from 'three'
import { v, clamp, mix, rotX, ukuran, between } from './gerak.ts'
type V = T.Vector3
const { sin, cos, abs, PI } = Math
export const dy = v(0, 1),
  dx = v(1),
  dz = v(0, 0, 1)
export const tone = (color: string, light = 1) => new T.Color(color).multiplyScalar(light)
export const cloth = (name: string, roughness = 0.78) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness })
  m.name = name
  return m
}
// Section along +Y, two radii, pigment, optional offsets of the centre.
export type Ring = [number, number, number, T.Color, number?, number?]
export function loft(rows: Ring[], n = 28, shape?: (p: V, c: T.Color, a: number, i: number) => void) {
  const points: number[] = [],
    colors: number[] = [],
    tri: number[] = []
  rows.forEach(([y, rx, rz, ink, x = 0, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      const p = v(x + rx * cos(a), y, z + rz * sin(a)),
        c = ink.clone()
      shape?.(p, c, a, i)
      points.push(...p.toArray())
      colors.push(...c.toArray())
      if (i > 0) {
        const k = (i - 1) * n + j,
          r = (i - 1) * n + ((j + 1) % n)
        tri.push(k, k + n, r, r, k + n, r + n)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
export function shade(g: T.BufferGeometry, paint: (p: V) => T.Color) {
  const attr = g.getAttribute('position'),
    colors: number[] = []
  for (let i = 0; i < attr.count; i++) {
    const p = v().fromBufferAttribute(attr, i)
    colors.push(...paint(p).toArray())
    attr.setXYZ(i, p.x, p.y, p.z)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.computeBoundingBox()
  return g
}
// All control frames share one character space. Intermediate frames at the
// hinge retain the volume of the cloth when the elbow or knee closes.
export function bind(
  root: T.Group,
  name: string,
  g: T.BufferGeometry,
  m: T.Material,
  heights: number[],
  index: (y: number, z: number) => number,
) {
  const ids: number[] = [],
    weights: number[] = [],
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const f = Math.min(heights.length - 1, Math.max(0, index(p.getY(i), p.getZ(i))))
    const j = Math.floor(f),
      w = f - j
    ids.push(j, Math.min(j + 1, heights.length - 1), 0, 0)
    weights.push(1 - w, w, 0, 0)
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const ob = new T.SkinnedMesh(g, m)
  ob.name = name
  ob.castShadow = ob.receiveShadow = true
  ob.frustumCulled = false
  root.add(ob)
  const bones = heights.map((h, i) => {
    const b = new T.Bone()
    b.name = name + '_sendi_' + i
    b.position.y = h
    ob.add(b)
    return b
  })
  ob.updateMatrixWorld(true)
  ob.bind(new T.Skeleton(bones))
  return bones
}
const kain = '#ffbe2d',
  sulam = '#ffedaa',
  garis = '#d98210',
  lipat = '#ee9a0d'
const pipa = '#51303b',
  pelipit = '#774739'
export const sawo = '#ffb07f'
function trousers(): Ring[] {
  const a = ukuran.paha,
    h = a + ukuran.betis
  const row = (t: number, w: number, d: number, light = 1, center = 0): Ring => [
    t,
    w,
    d,
    tone(pipa, light),
    0,
    center,
  ]
  const rows = [
    row(-0.199, 0.003, 0.003, 0.7),
    row(-0.178, 0.083, 0.084, 0.77),
    row(-0.134, 0.136, 0.149, 0.81),
    row(-0.061, 0.186, 0.201, 0.88),
    row(0.041, 0.196, 0.21, 0.93),
    row(0.15, 0.189, 0.204, 0.98),
    row(0.275, 0.18, 0.184),
    row(0.36, 0.176, 0.18),
    row(0.48, 0.165, 0.17),
    row(0.527, 0.17, 0.173, 1.04),
    row(0.558, 0.156, 0.156, 0.82),
    row(0.59, 0.163, 0.169, 1.03),
    row(0.642, 0.157, 0.161),
    row(0.678, 0.154, 0.158),
    row(a - 0.029, 0.153, 0.156),
    row(a, 0.152, 0.157),
    row(a + 0.035, 0.15, 0.155),
    row(a + 0.065, 0.15, 0.153),
    row(a + 0.104, 0.154, 0.16),
    row(a + 0.148, 0.147, 0.154),
    row(a + 0.184, 0.143, 0.147, 0.85),
    row(a + 0.219, 0.154, 0.161, 1.04),
    row(a + 0.272, 0.145, 0.154, 1, -0.008),
    row(a + 0.355, 0.142, 0.149, 1, -0.011),
    row(a + 0.423, 0.135, 0.137, 1, -0.008),
    row(a + 0.465, 0.137, 0.142),
    row(a + 0.502, 0.136, 0.135, 0.94),
    row(h - 0.188, 0.133, 0.131),
    row(h - 0.178, 0.134, 0.134, 1.08),
  ]
  return [
    ...rows,
    [h - 0.176, 0.135, 0.135, tone(pelipit, 0.96)],
    [h - 0.169, 0.135, 0.135, tone(pelipit, 1.12)],
    [h - 0.166, 0.135, 0.135, tone(pipa, 0.72)],
    row(h - 0.14, 0.135, 0.134),
    row(h - 0.132, 0.134, 0.132, 0.84),
    row(h - 0.128, 0.067, 0.056, 0.45),
    [h - 0.127, 0.083, 0.081, tone(sawo, 0.52)],
    [h - 0.096, 0.077, 0.073, tone(sawo, 0.87)],
    [h - 0.045, 0.072, 0.07, tone(sawo)],
    [h - 0.006, 0.078, 0.077, tone(sawo)],
    [h + 0.042, 0.072, 0.073, tone(sawo, 0.92)],
    [h + 0.072, 0.004, 0.002, tone(sawo, 0.74)],
  ]
}
function sleeve(wet: boolean): Ring[] {
  const a = ukuran.lengan,
    h = a + ukuran.hasta
  const row = (t: number, w: number, l = 1, d = w): Ring => [t, w, d, tone(kain, l)]
  const rows = [
    row(-0.135, 0.001),
    row(-0.127, 0.059),
    row(-0.103, 0.097),
    row(-0.063, 0.126),
    row(-0.016, 0.14),
    row(0.043, 0.145),
    row(0.11, 0.141),
    row(0.151, 0.134, 0.95),
    row(0.2, 0.139),
    row(0.232, 0.143, 1.04),
    row(0.258, 0.13, 0.91),
    row(0.284, 0.132, 1.03),
    row(0.31, 0.129),
  ]
  if (wet)
    return [
      ...rows,
      row(0.332, 0.132, 0.75),
      row(0.337, 0.144),
      row(0.347, 0.154, 1.12),
      row(0.364, 0.158),
      [0.378, 0.156, 0.156, tone(lipat, 0.94)],
      [0.388, 0.157, 0.157, tone(sulam)],
      [0.399, 0.158, 0.158, tone(sulam)],
      row(0.406, 0.157, 0.85),
      row(0.431, 0.154),
      row(0.439, 0.143, 0.97),
      row(0.444, 0.089, 0.56),
      [0.445, 0.088, 0.088, tone(sawo, 0.54)],
      [0.49, 0.089, 0.092, tone(sawo, 0.9)],
      [0.524, 0.085, 0.088, tone(sawo)],
      [a - 0.022, 0.083, 0.084, tone(sawo)],
      [a, 0.082, 0.084, tone(sawo, 0.96)],
      [a + 0.027, 0.085, 0.086, tone(sawo)],
      [a + 0.055, 0.09, 0.092, tone(sawo)],
      [a + 0.088, 0.094, 0.096, tone(sawo)],
      [a + 0.15, 0.092, 0.094, tone(sawo)],
      [a + 0.216, 0.084, 0.085, tone(sawo)],
      [a + 0.323, 0.071, 0.073, tone(sawo)],
      [h - 0.081, 0.061, 0.063, tone(sawo)],
      [h - 0.048, 0.062, 0.062, tone(sawo)],
      [h - 0.029, 0.06, 0.058, tone(sawo, 0.92)],
      [h, 0.062, 0.057, tone(sawo)],
      [h + 0.022, 0.053, 0.052, tone(sawo)],
      [h + 0.048, 0.005, 0.005, tone(sawo, 0.9)],
    ]
  return [
    ...rows,
    row(0.39, 0.125),
    row(0.438, 0.129, 1.04),
    row(0.459, 0.119, 0.84),
    row(0.484, 0.126),
    row(0.52, 0.121),
    row(0.546, 0.118),
    row(a, 0.119),
    row(a + 0.037, 0.119),
    row(a + 0.064, 0.122),
    row(a + 0.094, 0.124),
    row(a + 0.121, 0.115, 0.86),
    row(a + 0.154, 0.123, 1.03),
    row(a + 0.219, 0.118),
    row(a + 0.27, 0.116),
    row(a + 0.343, 0.111),
    row(a + 0.37, 0.113, 1.08),
    row(a + 0.395, 0.099, 0.86),
    row(h - 0.092, 0.092, 0.85),
    [h - 0.087, 0.1, 0.1, tone(garis)],
    [h - 0.079, 0.102, 0.102, tone(sulam)],
    [h - 0.07, 0.102, 0.102, tone(sulam)],
    [h - 0.063, 0.102, 0.102, tone(lipat)],
    [h - 0.036, 0.102, 0.102, tone(lipat)],
    [h - 0.032, 0.103, 0.103, tone(sulam)],
    [h - 0.018, 0.103, 0.103, tone(sulam)],
    [h - 0.014, 0.102, 0.102, tone(garis)],
    [h - 0.007, 0.099, 0.1, tone(lipat)],
    [h - 0.003, 0.053, 0.048, tone(garis, 0.59)],
    [h - 0.002, 0.061, 0.061, tone(sawo, 0.68)],
    [h + 0.019, 0.057, 0.057, tone(sawo)],
    [h + 0.053, 0.005, 0.005, tone(sawo)],
  ]
}
// Predict the height of the skinned cloth from the vertical row of each
// joint matrix. A fold resting on the mat can flatten radially without
// shortening the skeleton or moving the planted knee. These transforms
// are also recorded in the Blender animation.
function clothSupport(g: T.BufferGeometry, bones: T.Bone[], heights: number[]) {
  const { position: p, skinIndex: ids, skinWeight: w } = g.attributes
  const up = bones.map(() => v()),
    fit = new Float64Array(bones.length)
  return () => {
    fit.fill(1)
    for (let j = 0; j < bones.length; j++) {
      const b = bones[j]
      up[j].copy(dy).applyQuaternion(b.quaternion.clone().invert()).multiply(b.scale)
    }
    for (let i = 0; i < p.count; i++) {
      const j = ids.getX(i),
        k = ids.getY(i),
        a = w.getX(i),
        b = w.getY(i)
      const y = p.getY(i)
      const center =
        a * (bones[j].position.y + (y - heights[j]) * up[j].y) +
        b * (bones[k].position.y + (y - heights[k]) * up[k].y)
      if (center > 0.227) continue
      const x = p.getX(i),
        z = p.getZ(i)
      const r = a * (x * up[j].x + z * up[j].z),
        s = b * (x * up[k].x + z * up[k].z)
      if (center + r + s >= 0.0004) continue
      const ratio = clamp((center - 0.0004) / (-Math.min(r, 0) - Math.min(s, 0)))
      if (r < 0) fit[j] = Math.min(fit[j], ratio)
      if (s < 0) fit[k] = Math.min(fit[k], ratio)
    }
    for (let j = 0; j < bones.length; j++) {
      bones[j].scale.x *= fit[j]
      bones[j].scale.z *= fit[j]
    }
  }
}

export function limb(
  root: T.Group,
  s: number,
  leg: boolean,
  wet: boolean,
  akhwat = false,
  prayerDress = false,
) {
  const a = leg ? ukuran.paha : ukuran.lengan,
    h = a + (leg ? ukuran.betis : ukuran.hasta)
  // The girl's sleeves stay fastened at the wrists, even in the
  // private wudhu room. Match the cuff width to the palm contact path.
  const rolled = wet && !akhwat
  const profile = leg ? trousers() : sleeve(rolled)
  if (akhwat) {
    for (const ring of profile) {
      const [y] = ring
      if (leg) {
        // Tuck the lining inside the outer folds but retain ankle volume.
        if (y < h - 0.127) {
          ring[1] *= prayerDress ? 0.595 : 0.733
          ring[2] *= prayerDress ? 0.577 : 0.731
        }
        if (y >= h - 0.127) {
          ring[3] = tone('#f7deef', 0.91)
        } else {
          ring[3] = tone(wet ? '#5d597e' : '#784a86', y < h - 0.166 ? 1 : 0.95)
        }
      } else if (y < h - 0.002) {
        const trim = y >= h - 0.087
        const edge = (y >= h - 0.079 && y <= h - 0.07) || (y >= h - 0.032 && y <= h - 0.018)
        if (wet) {
          const fit = 1 - 0.186 * between(y, a - 0.22, a + 0.08)
          ring[1] *= fit
          ring[2] *= fit
        }
        ring[3] = tone(
          trim ? (edge ? '#ffedbf' : '#a44678') : wet ? '#7e568a' : prayerDress ? '#df77a4' : '#b15389',
        )
        if (!trim && y > 0.135) {
          ring[1] *= 1.038
          ring[2] *= 1.038
        }
      }
    }
  }
  const name = (leg ? 'Celana' : rolled ? 'Lengan_gulung' : 'Lengan') + (s < 0 ? '_kanan' : '_kiri')
  const g = loft(profile, 32, (p, c, b) => {
    const y = p.y,
      end = leg ? h - 0.19 : rolled ? 0.332 : h - 0.099
    const strength = clamp((y + 0.055) / 0.15) * clamp((end - y) / 0.082)
    const phase = 5 * b + 2 * y + s
    const fold =
      (0.017 * sin(phase) + 0.019 * cos(3 * b - y * 4) + 0.009 * sin(9 * b + sin(y * 13))) * strength
    p.x *= 1 + fold
    p.z *= 1 + fold
    p.y += strength * (0.019 * sin(2 * b + y * 6) + 0.018 * sin(b + 13 * y))
    c.multiplyScalar(1 + 1.35 * fold)
    if (y > 0 && y < end && cos(b) * s > 0.996) c.multiplyScalar(0.88)
    if (!leg && y > h - 0.065 && y < h - 0.035 && !rolled && cos(12 * b) > 0.25)
      c.lerp(tone(sulam), 0.62)
  })
  const width = leg ? 0.136 : rolled ? 0.075 : 0.105
  const offset = leg ? 2 : 0
  const heights = leg ? [0, 0, 0, a, a, a, a, a, h] : [0, a, a, a, a]
  const bones = bind(root, name, g, cloth(name), heights, (y) => {
    if (leg && y < a - width)
      return y < 0.29 ? clamp(y / 0.222) : 1 + clamp((y - 0.471) / (a - width - 0.471))
    if (leg && y > a + width)
      return y < h - 0.138
        ? 6 + clamp((y - a - width) / (0.321 - width))
        : 7 + clamp((y - h + 0.138) / 0.046)
    const t = (y - a) / width
    return (
      offset +
      (t < -0.42 ? clamp((t + 1) / 0.58) : t > 0.42 ? 3 + clamp((t - 0.42) / 0.58) : 2 + t / 0.42)
    )
  })
  const support = leg && !wet ? clothSupport(g, bones, heights) : undefined
  return (hip: V, hinge: V, end: V, resting = 0, tucked = 0) => {
    // Compress loose sleeve fabric at the wrist as the hand settles on the thigh.
    if (!leg && !rolled) bones[4].scale.set(1 - 0.199 * resting, 1, 1 - 0.199 * resting)
    const upper = hinge.clone().sub(hip).normalize(),
      lower = end.clone().sub(hinge).normalize()
    const q0 = new T.Quaternion().setFromUnitVectors(v(0, -1), upper).multiply(rotX(PI))
    const q1 = new T.Quaternion().setFromUnitVectors(upper, lower).multiply(q0)
    for (let j = 0; j <= offset; j++) {
      bones[j].position.copy(hip)
      bones[j].quaternion.copy(q0)
    }
    for (let i = 1; i <= 4; i++) {
      bones[i + offset].position.copy(hinge)
      bones[i + offset].quaternion.slerpQuaternions(q0, q1, [0, 0.177, 0.5, 0.823, 1][i])
    }
    if (leg) {
      bones[7].position.copy(hinge)
      bones[8].position.copy(end)
      for (const j of [7, 8]) bones[j].quaternion.copy(q1)
      for (const b of bones) b.scale.set(1, 1, 1)
      if (hinge.y < 0.39 && support) {
        // Preserve a rounded knee through deep flexion, then let the mat
        // support the lowest point of the compressed fabric.
        const kneecap = 1 + 0.078 * clamp((0.25 - hinge.y) / 0.092)
        for (let j = 3; j <= 5; j++) bones[j].scale.set(kneecap, 1, kneecap)
        // In tawarruk the thigh lies across the tucked shin. Move the
        // compressed underside of the trousers up and leave the top in place.
        if (s < 0) {
          bones[1].position.y += 0.065 * resting
          bones[1].scale.set(1 - 0.309 * resting, 1, 1 - 0.309 * resting)
          // The rolled ankle lifts the fabric from below the right calf.
          bones[7].scale.set(1 - 0.329 * tucked, 1, 1 - 0.329 * tucked)
          bones[7].position.y += 0.046 * tucked
        }
        support()
      }
    }
  }
}
