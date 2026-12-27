import * as T from 'three'
import { bind, cloth, loft, tone, type Ring } from './bentuk.ts'
import { between, rotX, socket, ukuran, v, type Pose } from './gerak.ts'

const { cos, sin, PI } = Math
const count = 24
const thigh = 0.102
const beltWidth = 0.314
const beltDepth = 0.157
const seamLift = 0.016
const sides = [-1, 1]
const rollAxis = v(0, 0, 1)

// One skinning frame per cross section. All motion stays on bones so the
// exported clips, paused frames and interactive poses use the same pattern.
function sections(parent: T.Group, name: string, rows: number, colour: string, gusset = false) {
  const rings: Ring[] = Array.from({ length: rows }, (_, i) => [
    i,
    1,
    1,
    tone(colour, i === rows - 2 ? 0.89 : 1),
  ])
  const g = loft(rings, count)
  if (gusset) {
    // Join the two leg openings to one waistband without internal caps.
    const p = g.getAttribute('position')
    const coords = Array.from(p.array)
    const colors = Array.from(g.attributes.color.array)
    const outer = Array.from({ length: count }, (_, i) => new T.Vector2(p.getX(i), p.getZ(i)))
    const holes = sides.map((side) =>
      outer.map((q) => {
        const x = (side * ukuran.panggul + thigh * q.x) / beltWidth,
          z = (thigh * q.y) / beltDepth
        coords.push(x, -seamLift, z)
        colors.push(...tone(colour).toArray())
        return new T.Vector2(x, z)
      }),
    )
    // A short centre seam supports each opening independently. Without
    // it the triangulator stretches nearly flat slivers across both legs.
    const quarter = count / 4
    const seam = coords.length / 3
    const middle = [-0.6, 0, 0.6].map((z) => {
      coords.push(0, -seamLift * (0.52 + 0.46 * z * z), z)
      colors.push(...tone(colour).toArray())
      return new T.Vector2(0, z)
    })
    const arc = outer.slice(quarter, 3 * quarter + 1)
    // cos(π/2) is not exactly zero. Snap the ends before triangulation
    // so neither half creates an extra face along the mirror plane.
    arc[0].x = arc[arc.length - 1].x = 0
    const pattern = T.ShapeUtils.triangulateShape([...arc, ...middle], [holes[0]])
    const index = (i: number, mirror: boolean) => {
      if (i < arc.length) return mirror ? (quarter - i + count) % count : quarter + i
      i -= arc.length
      if (i < middle.length) return seam + i
      i -= middle.length
      return rows * count + (mirror ? count + ((count * 1.5 - i) % count) : i)
    }
    const faces = pattern.flatMap(([a, b, c]) => [
      index(a, false),
      index(b, false),
      index(c, false),
      index(c, true),
      index(b, true),
      index(a, true),
    ])
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex([...g.index!.array, ...faces])
    g.computeVertexNormals()
  }
  const m = cloth(name, 0.9)
  m.side = T.DoubleSide
  return bind(
    parent,
    name,
    g,
    m,
    rings.map((r) => r[0]),
    (y) => y,
  )
}

function place(ring: T.Bone, center: T.Vector3, rotation: T.Quaternion, width: number, depth = width) {
  ring.position.copy(center)
  ring.quaternion.copy(rotation)
  ring.scale.set(width, 1, depth)
}

function trousers(parent: T.Group, side: number) {
  const rings = sections(parent, side < 0 ? 'Celana_kanan' : 'Celana_kiri', 21, '#784a86')
  return (b: Pose, seam: T.Bone) => {
    const { knee, ankle } = b.leg[side < 0 ? 0 : 1]
    const top = v(side * ukuran.panggul, -seamLift)
      .applyQuaternion(seam.quaternion)
      .add(seam.position)
    const start = seam.quaternion.clone().multiply(rotX(PI))
    place(rings[0], top, start, thigh)
    const upper = knee.clone().sub(socket(b, side)).normalize()
    const lower = ankle.clone().sub(knee).normalize()
    const axis = upper.clone().cross(lower)
    if (axis.lengthSq() < 1e-12)
      axis.crossVectors(upper, Math.abs(upper.z) < 0.95 ? v(0, 0, -1) : v(0, 1, 0))
    axis.normalize()
    const turn = upper.angleTo(lower)
    const orientation = (dir: T.Vector3) =>
      new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(axis, dir, axis.clone().cross(dir)),
      )
    const begin = orientation(upper)
    const finish = orientation(lower)
    // A circular bend tangent to both leg segments. Keep the inside of
    // the fold short when the shin comes to rest against the thigh.
    const half = turn / 2,
      span = 0.132
    const radius = span / Math.max(1e-6, Math.tan(half))
    const entry = knee.clone().addScaledVector(upper, -span)
    const exit = knee.clone().addScaledVector(lower, span)
    const center = entry.clone().addScaledVector(axis.clone().cross(upper), radius)
    const compress = (
      i: number,
      offset: T.Vector3,
      q: T.Quaternion,
      w: number,
      r: number,
      inside: number,
    ) => {
      const depth = (r + inside) / 2
      const p = offset.clone().add(v(0, 0, depth - r).applyQuaternion(q))
      place(rings[i], p, q, w, depth)
    }
    const roll = between(-b.pelvisRoll, 0.26, 0.49)
    const crossing = side < 0 ? between(b.leg[1].roll ?? 0, 0.46, 1.22) : 0
    for (let j = 1; j <= 5; j++) {
      const t = j / 6
      const q = start.clone().slerp(begin, between(t, 0, 0.69))
      const p = top.clone().lerp(entry, t)
      if (side > 0) p.y -= 0.059 * roll * between(j, 0, 2) * (1 - between(j, 2, 4))
      else p.y += 0.012 * roll * between(j, 1, 3) * (1 - between(j, 3, 5))
      const r =
        0.108 - 0.021 * t - (side < 0 ? 0.019 * roll * between(j, 0, 2) * (1 - between(j, 3, 5)) : 0)
      const inside = Math.min(r, (0.75 * (span + (ukuran.paha - span) * (1 - t))) / Math.tan(half))
      compress(j, p, q, r, r, inside)
    }
    for (let j = 0; j <= 8; j++) {
      const t = j / 8
      const q = begin.clone().slerp(finish, t)
      const p =
        half < 1e-6
          ? entry.clone().lerp(exit, t)
          : center.clone().add(v(0, 0, -radius).applyQuaternion(q))
      const cap = span * Math.tan(half / 2) * sin(PI * t)
      compress(j + 6, p, q, 0.087, 0.086 + cap, Math.min(0.086, radius * 0.74))
    }
    for (let j = 1; j <= 6; j++) {
      const t = [0, 0.18, 0.4, 0.6, 0.82, 0.95, 1][j]
      const p = exit.clone().lerp(ankle.clone().addScaledVector(lower, -0.132), t)
      const load = crossing * between(t, 0.05, 0.53) * (1 - between(t, 0.68, 1))
      p.y += 0.046 * load
      const r = (0.081 + 0.005 * sin(PI * t) - 0.008 * t) * (1 - 0.19 * load)
      const inside = Math.min(r, (0.75 * (span + (ukuran.betis - 0.132 - span) * t)) / Math.tan(half))
      compress(14 + j, p, finish, r, r, inside)
    }
  }
}

// The inner shirt turns over the waistband. The front and back paths
// are separate so the abdomen can fold while the back keeps its length.
export function lining(parent: T.Group) {
  const belt = sections(parent, 'Pinggang', 3, '#784a86', true)
  const shirt = sections(parent, 'Baju_2', 11, '#af5188')
  const legs = sides.map((side) => trousers(parent, side))
  return (b: Pose) => {
    const { hip, bend, pelvisRoll } = b
    const tilt = (t: number) => new T.Quaternion().setFromAxisAngle(rollAxis, t * pelvisRoll)
    place(belt[0], hip.clone().add(v(0, 0.022 + seamLift)), tilt(0.57), beltWidth, beltDepth)
    place(belt[1], hip.clone().add(v(0, 0.081)), tilt(0.38), 0.298, 0.141)
    place(belt[2], hip.clone().add(v(0, 0.135)), tilt(0.19), 0.274, 0.116)
    place(shirt[0], belt[2].position, belt[2].quaternion, 0.274, 0.116)
    const fold = between(bend, 0.15, 1.56)
    const chest = new T.Quaternion().setFromEuler(new T.Euler(bend, 0, b.lean, 'ZXY'))
    const row = (j: number, w: number, front: T.Vector3, rear: T.Vector3) => {
      const across = front.clone().sub(rear)
      const angle = Math.atan2(-across.y, across.z)
      place(shirt[j], front.lerp(rear, 0.5).add(hip), rotX(angle), w, across.length() / 2)
    }
    const deep = between(bend, 1.36, 1.86)
    // Turn from a horizontal waistband into the inclined chest. The
    // inside of the bend takes a shorter arc than the back panel.
    for (let i = 1; i <= 4; i++) {
      const a = (i * PI) / 8
      const y = 0.135 + 0.082 * i
      const front = v(0, 0.135 + 0.089 * sin(a), 0.289 - 0.173 * cos(a))
      const back = v(0, 0.135 + (0.204 - 0.091 * deep) * sin(a), 0.289 - 0.405 * cos(a))
      row(
        i,
        0.274,
        v(0, y, 0.123 + i * 0.005).lerp(front, fold),
        v(0, y, -0.124 - i * 0.005).lerp(back, fold),
      )
    }
    row(
      5,
      0.27,
      v(0, 0.514, 0.146).lerp(v(0, 0.102 - 0.109 * deep, 0.411), fold),
      v(0, 0.514, -0.146).lerp(v(0, 0.29 - 0.128 * deep, 0.45), fold),
    )
    for (const [j, height, width, depth] of [
      [6, 0.632, 0.28, 0.146],
      [7, 0.73, 0.298, 0.155],
      [8, 0.84, 0.333, 0.162],
      [9, 0.944, 0.314, 0.143],
      [10, 1.025, 0.152, 0.122],
    ]) {
      place(
        shirt[j],
        v(0, height + b.breath * height, 0)
          .applyQuaternion(chest)
          .add(hip),
        chest,
        width,
        depth,
      )
    }
    for (const leg of legs) leg(b, belt[0])
  }
}
