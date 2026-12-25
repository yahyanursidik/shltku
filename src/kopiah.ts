// The brim is built in the child's head coordinates. All panels share the
// same elliptical seam. +Z is the forehead and +Y is the crown.
import * as T from 'three'
import { clamp, v } from './gerak.ts'
import { loft, cloth, tone, type Ring } from './bentuk.ts'

const base = 0.605,
  height = 0.303,
  rise = 0.037
const rx = 0.408,
  rz = 0.377,
  cz = 0.02
function ellipse(t: number) {
  return {
    x: rx - 0.033 * t,
    z: rz - 0.046 * t,
    center: cz - 0.038 * t,
  }
}
function boundary(y: number, z: number) {
  return (y - base - (rise * (z - cz)) / rz) / height
}
// A narrow transition below the cloth compresses the hair at the hairline.
// Retain the face, ears and all geometry below the seam.
function tuck(o: T.Mesh) {
  const g = o.geometry
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const a = v().fromBufferAttribute(p, i)
    const t = boundary(a.y, a.z)
    if (t < -0.18) continue
    const e = ellipse(clamp(t))
    const f = clamp((t + 0.18) / 0.18)
    const r = Math.hypot(a.x / e.x, (a.z - e.center) / e.z)
    const scale = 1 - (1 - Math.min(1, 0.964 / r)) * f * f * (3 - 2 * f)
    p.setXYZ(i, a.x * scale, a.y, e.center + (a.z - e.center) * scale)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.computeBoundingBox()
}
export function fitCap(head: T.Group, face: T.Mesh, hair: T.Mesh) {
  tuck(face)
  tuck(hair)
  const cap = new T.Group()
  cap.name = 'Peci'
  head.add(cap)
  // The crown recedes just above the brow to keep the forehead uncovered
  // at full prostration. The cap never slides independently of the head.
  const velvet = '#262434',
    edge = '#392d32',
    thread = '#765237'
  type Line = [number, number, string]
  const panel = (name: string, lines: Line[], detail = false) => {
    const rows: Ring[] = lines.map(([t, r, ink]) => {
      const e = ellipse(t)
      return [base + height * t, e.x * r, e.z * r, tone(ink), 0, e.center]
    })
    const g = loft(rows, detail ? 240 : 96, (p, c, a, i) => {
      const [t, r] = lines[i]
      const front = Math.sin(a)
      p.y += rise * front * r
      if (detail && i === 5 && Math.cos(48 * a) > 0.875) c.copy(tone('#d4a467'))
      if (!detail) c.multiplyScalar(0.981 + 0.037 * Math.cos(4 * a) + 0.011 * Math.sin(32 * a))
    })
    const o = new T.Mesh(g, cloth(name, 0.79))
    o.name = name
    o.castShadow = o.receiveShadow = true
    cap.add(o)
  }
  panel('Peci_1', [
    [0.051, 0.864, edge],
    [0.009, 0.908, '#1c151a'],
    [0.001, 0.968, '#221b22'],
    [0.004, 0.986, edge],
    [0.016, 0.997, edge],
    [0.029, 1, '#503536'],
    [0.043, 1, velvet],
    [0.067, 1, velvet],
  ])
  panel('Peci_2', [
    [0.067, 1, velvet],
    [0.105, 1, velvet],
    [0.358, 1, velvet],
    [0.6, 1, velvet],
    [0.868, 1, velvet],
    [0.936, 1, velvet],
    [0.968, 0.997, edge],
    [0.986, 0.99, edge],
    [1, 0.975, edge],
  ])
  panel(
    'Bis_tenun',
    [
      [0.106, 1.001, edge],
      [0.113, 1.004, thread],
      [0.132, 1.004, thread],
      [0.144, 1.004, edge],
      [0.162, 1.004, edge],
      [0.196, 1.005, edge],
      [0.23, 1.004, edge],
      [0.245, 1.004, edge],
      [0.256, 1.004, thread],
      [0.271, 1.004, thread],
      [0.277, 1.001, edge],
    ],
    true,
  )
  panel('Peci_3', [
    [1, 0.975, edge],
    [1, 0.959, edge],
    [0.988, 0.944, '#191824'],
    [0.977, 0.931, '#211e29'],
    [0.974, 0.864, '#2e2c37'],
    [0.963, 0.529, '#312e3b'],
    [0.958, 0, '#292633'],
  ])
  return cap
}
