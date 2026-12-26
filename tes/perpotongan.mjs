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
export function crosses(faces, adjacent) {
  const grid = new Map()
  for (const face of faces) {
    visit(face.bounds, (id) => {
      if (!grid.has(id)) grid.set(id, [])
      grid.get(id).push(face)
    })
  }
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
