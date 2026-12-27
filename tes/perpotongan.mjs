import { Box3, Ray, Triangle, Vector3 } from 'three'

// Sample the deformed triangles used by the renderer, including embroidery.
// Reuse topology and vertex storage across all frames of a test.
export function surface(mesh) {
  const { index, attributes } = mesh.geometry
  const points = Array.from({ length: attributes.position.count }, () => new Vector3())
  const vertex = (i) => points[index ? index.getX(i) : i]
  const faces = []
  for (let i = 0; i < (index?.count ?? points.length); i += 3) {
    const tri = new Triangle(vertex(i), vertex(i + 1), vertex(i + 2))
    faces.push({ tri, bounds: new Box3() })
  }
  return () => {
    for (const [i, p] of points.entries()) mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
    for (const { tri, bounds } of faces)
      bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    return faces
  }
}

// Only compare triangles in a shared cell. Each test frame has its own grid.
function visit({ min, max }, fn) {
  const cell = (n) => Math.floor(n * 13)
  for (let x = cell(min.x); x <= cell(max.x); x++)
    for (let y = cell(min.y); y <= cell(max.y); y++)
      for (let z = cell(min.z); z <= cell(max.z); z++) if (fn(x + 128 * (y + 128 * z))) return true
  return false
}
function gridFor(faces) {
  const grid = new Map()
  for (const face of faces) {
    visit(face.bounds, (id) => {
      if (!grid.has(id)) grid.set(id, [])
      grid.get(id).push(face)
    })
  }
  return grid
}

export function crosses(faces, adjacent) {
  const grid = gridFor(faces)
  const ray = new Ray(),
    hit = new Vector3()
  const crossesFace = (a, b, t) => {
    ray.origin.copy(a)
    ray.direction.subVectors(b, a).normalize()
    return (
      ray.intersectTriangle(t.a, t.b, t.c, false, hit) !== null &&
      a.distanceToSquared(hit) <= a.distanceToSquared(b)
    )
  }
  const pierced = ({ a, b, c }, tri) =>
    crossesFace(a, b, tri) || crossesFace(b, c, tri) || crossesFace(c, a, tri)
  return (other) =>
    other.some(({ tri, bounds }) =>
      visit(bounds, (id) =>
        grid
          .get(id)
          ?.some(
            (face) =>
              face.bounds.intersectsBox(bounds) &&
              (!adjacent || !adjacent(tri, face.tri)) &&
              (pierced(tri, face.tri) || pierced(face.tri, tri)),
          ),
      ),
    )
}

// Alternate two vertex buffers so a test can examine the path between
// poses. The bounds of both ends contain the entire linear sweep.
export function sweep(mesh) {
  const poses = [surface(mesh), surface(mesh)]
  let last, interval
  let next = 0
  return () => {
    const end = poses[next]()
    next = 1 - next
    const start = last ?? end
    last = end
    interval ??= end.map((_, index) => ({ index, bounds: new Box3() }))
    for (let i = 0; i < end.length; i++) {
      const face = interval[i]
      face.start = start[i].tri
      face.end = end[i].tri
      face.bounds.copy(start[i].bounds).union(end[i].bounds)
    }
    return interval
  }
}

const middle = (a, b) =>
  new Triangle(a.a.clone().lerp(b.a, 0.5), a.b.clone().lerp(b.b, 0.5), a.c.clone().lerp(b.c, 0.5))
const edges = (t) => [t.a.clone().sub(t.b), t.b.clone().sub(t.c), t.c.clone().sub(t.a)]
function before(a, b, axis, padding) {
  const max = Math.max(a.a.dot(axis), a.b.dot(axis), a.c.dot(axis))
  const min = Math.min(b.a.dot(axis), b.b.dot(axis), b.c.dot(axis))
  return max + padding < min
}

// A separating direction must put the two triangles in the same order at
// BOTH ends. Every relative vertex projection is linear between the ends.
// If the separating direction changes, try two shorter intervals. Treat
// unresolved close approaches as a failure, even for glancing contact.
function mayCross(a, b, c, d, gap, depth) {
  const axis = new Vector3()
  const clear = (u, w) => {
    axis.crossVectors(u, w)
    const padding = gap * axis.length()
    return (
      (before(a, c, axis, padding) && before(b, d, axis, padding)) ||
      (before(c, a, axis, padding) && before(d, b, axis, padding))
    )
  }
  const x = middle(a, b),
    y = middle(c, d)
  const p = edges(x),
    q = edges(y)
  if (clear(p[0], p[1]) || clear(q[0], q[1])) return false
  for (const u of p) for (const w of q) if (clear(u, w)) return false
  // Also test directions in the plane for parallel or coplanar folds.
  const nx = x.getNormal(new Vector3()),
    ny = y.getNormal(new Vector3())
  for (const e of p) if (clear(nx, e)) return false
  for (const e of q) if (clear(ny, e)) return false
  return depth === 0 || mayCross(a, x, c, y, gap, depth - 1) || mayCross(x, b, y, d, gap, depth - 1)
}

// An optional adjacency test can exempt a stitch by triangle index.
// Nearby faces in the same row still need the full interval check.
export function sweptContact(layer, other, gap = 0, adjacent) {
  const grid = gridFor(layer)
  const box = new Box3()
  return other.some((target) => {
    const { start, end, bounds } = target
    box.copy(bounds).expandByScalar(gap)
    return visit(box, (id) =>
      grid
        .get(id)
        ?.some(
          (face) =>
            face.bounds.intersectsBox(box) &&
            !adjacent?.(face.index, target.index) &&
            mayCross(face.start, face.end, start, end, gap, 10),
        ),
    )
  })
}
