import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tapAngle } from './basuhLengan.ts'
import { ball, mat, mesh } from './karakter.ts'
import { v, between, type Pose, type Motion } from './gerak.ts'
export function contact(parent: T.Object3D, w: number, h: number, strength: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(67,25,5,1)')
  g.addColorStop(0.44, 'rgba(67,25,5,0.53)')
  g.addColorStop(1, 'rgba(67,25,5,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const dark = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    opacity: strength,
    depthWrite: false,
  })
  const plane = mesh(parent, new T.PlaneGeometry(w, h), dark)
  plane.rotation.x = -Math.PI / 2
  plane.castShadow = false
  plane.receiveShadow = false
  return plane
}
const pipe = (p: T.Object3D, m: T.Material, a: T.Vector3, b: T.Vector3, r: number) => {
  const rod = mesh(p, new T.CylinderGeometry(r, r, a.distanceTo(b), 24), m, a.clone().lerp(b, 0.5))
  rod.quaternion.setFromUnitVectors(v(0, 1), b.clone().sub(a).normalize())
  return rod
}

export function tapHandle(tap: T.Object3D, gold = mat('#fdb840', 0.32, 0.39)) {
  pipe(tap, gold, v(0, 1.97, 1.17), v(0, 2.118, 1.17), 0.047)
  const lever = new T.Group()
  lever.name = 'Gagang_keran'
  lever.position.set(0, 2.118, 1.17)
  tap.add(lever)
  pipe(lever, gold, v(-0.137), v(0.137), 0.044)
  for (const s of [-1, 1]) ball(lever, gold, 0.137 * s, 0, 0, 0.058)
  return lever
}

export function room(scene: T.Scene, wet: boolean, prayer: string, privateWash = false) {
  const wood = mat('#b57342'),
    tan = mat('#e3ac6a'),
    gold = mat('#fdb840', 0.32, 0.39),
    paint = mat('#fff1d1')
  const deep = mat('#187e73'),
    green = mat('#42b1a3'),
    tile = mat('#73cfc9'),
    yellow = mat('#ffe49e')
  const box = (
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.024,
  ) => mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, v(x, y, z))
  const sky: Record<string, string> = {
    Subuh: '#a7d4ee',
    Zuhur: '#97ddfa',
    Asar: '#ffe2a1',
    Maghrib: '#ffb083',
    Isya: '#454e80',
  }
  scene.background = new T.Color(sky[prayer] || '#d1f6ff')
  scene.fog = new T.FogExp2(wet ? '#c5fbff' : '#ffefdf', 0.029)
  const floor = wet ? -0.01 : -0.064
  const boards = (wet ? ['#bce5da', '#cbece0', '#b7e0d4'] : ['#e3b17e', '#eabc85', '#e9b982']).map((c) =>
    mat(c),
  )
  const tiles = wet ? 10 : 1
  for (let j = 0; j < (wet ? 12 : 24); j++)
    for (let i = 0; i < tiles; i++) {
      const m = boards[(j * 5 + i * 2) % 3]
      const plank = box(
        scene,
        m,
        wet ? i * 0.85 - 3.825 : 0,
        floor - 0.06,
        wet ? j * 0.85 - 4.675 : j * 0.43 - 4.945,
        wet ? 0.85 : 11,
        0.12,
        wet ? 0.85 : 0.43,
        0.01,
      )
      plank.castShadow = false
    }
  for (let i = 0; i < 4; i++) {
    const wall = new T.Group()
    wall.name = 'dinding' + i
    scene.add(wall)
    wall.rotation.y = (Math.PI / 2) * i
    if (wet && privateWash) {
      // Opaque mint panels behind the arches screen the wash area from outside.
      const panel = box(wall, mat('#c3e5da'), 0, 2.76, -3.93, 7.95, 5.64, 0.14, 0)
      panel.name = 'Sekat_privat'
      panel.castShadow = false
    }
    box(wall, wet ? green : tan, 0, 0.334, -3.8, 7.62, 0.86, 0.23)
    box(wall, wood, 0, 0.764, -3.8, 7.62, 0.087, 0.32)
    for (let j = -1; j <= 1; j++) {
      const x = 2.52 * j
      box(wall, paint, x + 1.19, 2.88, -3.8, 0.48, 4.44, 0.32)
      box(wall, wood, x + 1.19, 2.88, -3.59, 0.25, 4.44, 0.185)
      box(wall, tan, x + 1.19, 0.578, -3.59, 0.36, 1.22, 0.27)
      box(wall, paint, x, 4.71, -3.8, 2.52, 1.91, 0.33)
      const arch = mesh(
        wall,
        new T.TorusGeometry(1.091, 0.106, 9, 36, Math.PI),
        tan,
        v(x - 0.07, 2.75, -3.674),
      )
      arch.castShadow = false
      for (let k = -2; k <= 2; k++) {
        const h = 1.916 + Math.sqrt(1.17 - k * k * 0.216)
        const bar = box(
          wall,
          k === -2 || k === 2 ? wood : tan,
          x - 0.07 + k * 0.47,
          0.76 + h * 0.5,
          -3.69,
          k % 2 === 0 ? 0.081 : 0.048,
          h,
          0.106,
          0,
        )
        bar.castShadow = false
      }
      box(wall, tan, x, 1.257, -3.7, 2.16, 0.071, 0.13)
      box(wall, tan, x, 2.73, -3.7, 2.16, 0.071, 0.13)
      const bush = ball(
        wall,
        mat(j === 0 ? '#98c870' : '#6cb787'),
        x,
        0.37,
        -6.1,
        2.88,
        1.4 + j * 0.37,
        1.45,
      )
      bush.castShadow = false
      ball(wall, mat('#91c6c5'), x, 0, -10, 5, 2.62 + j * 0.48, 2).castShadow = false
    }
  }
  function fern(x: number, z: number) {
    const p = new T.Group()
    scene.add(p)
    p.position.set(x, floor, z)
    p.name = 'Tanaman'
    mesh(p, new T.CylinderGeometry(0.344, 0.224, 0.573, 28), paint, v(0, 0.286, 0))
    mesh(p, new T.TorusGeometry(0.338, 0.04, 8, 36), tan, v(0, 0.546, 0)).rotation.x = Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = 0.228 + (i % 3) * 0.047
      const leaf = ball(
        p,
        mat(['#468955', '#85b947', '#2e9865'][i % 3]),
        Math.sin(a) * r,
        0.89 + (i % 4) * 0.1,
        Math.cos(a) * r,
        0.153,
        0.54,
        0.056,
      )
      leaf.rotation.set(0.42 + (i % 3) * 0.225, a, 0, 'YXZ')
    }
  }
  fern(2.27, -1.73)
  fern(2.7, 2.64)
  fern(-2.78, -2.68)
  if (!wet) {
    box(scene, deep, 0, -0.035, 1.014, 1.844, 0.068, 3.9, 0.025)
    for (const [inset, thick] of [
      [0.1, 0.039],
      [0.173, 0.014],
    ]) {
      for (const s of [-1, 1]) {
        box(scene, yellow, (0.92 - inset) * s, -0.0005, 1.014, thick, 0.004, 3.9 - 2 * inset, 0.001)
        box(scene, yellow, 0, -0.0005, 1.014 + (1.95 - inset) * s, 1.84 - 2 * inset, 0.004, thick, 0.001)
      }
    }
    for (let j = 0; j < 42; j++)
      for (const s of [-1, 1])
        box(scene, yellow, -0.852 + j * 0.0415, -0.048, 1.014 + 2.016 * s, 0.027, 0.018, 0.186, 0)
    return
  }
  box(scene, tan, 0, 0.572, -0.046, 1.04, 0.126, 0.81, 0.049)
  for (const s of [-1, 1])
    for (const c of [-1, 1]) box(scene, wood, 0.393 * s, 0.26, 0.271 * c - 0.05, 0.129, 0.53, 0.125)
  const sink = new T.Group()
  scene.add(sink)
  const backsplash = new T.Group()
  sink.add(backsplash)
  box(backsplash, green, 0, 1, 1.625, 1.47, 2.1, 0.24, 0.09)
  mesh(backsplash, new T.CylinderGeometry(0.735, 0.735, 0.241, 48), green, v(0, 2, 1.625)).rotation.x =
    Math.PI / 2
  box(backsplash, tile, 0, 1, 1.506, 1.32, 1.936, 0.06, 0.028)
  mesh(backsplash, new T.CylinderGeometry(0.66, 0.66, 0.058, 48), tile, v(0, 1.962, 1.506)).rotation.x =
    Math.PI / 2
  for (let i = -2; i < 3; i++) box(backsplash, green, i * 0.248, 1.184, 1.477, 0.008, 2.29, 0.01, 0)
  for (let i = 0; i < 9; i++) box(backsplash, green, 0, 0.326 + i * 0.246, 1.477, 1.29, 0.008, 0.01, 0)
  const tap = new T.Group()
  tap.name = 'Keran'
  sink.add(tap)
  pipe(tap, gold, v(0, 1.955, 1.51), v(0, 1.955, 1.396), 0.158)
  pipe(tap, gold, v(0, 1.955, 1.43), v(0, 1.955, 1.05), 0.066)
  pipe(tap, gold, v(0, 1.95, 1.05), v(0, 1.826, 1.05), 0.068)
  ball(tap, gold, 0, 1.955, 1.05, 0.07)
  const lever = tapHandle(tap, gold)
  box(sink, green, 0, -0.038, 1.087, 1.526, 0.073, 1.145)
  box(sink, deep, 0, 0.001, 1.058, 0.41, 0.01, 0.235)
  for (let j = -3; j <= 3; j++) box(sink, paint, j * 0.048, 0.007, 1.058, 0.019, 0.006, 0.201, 0)
  // The sink shares colours with the room. Give it separate materials
  // so it can fade out of the cutaway without dimming the room itself.
  const finishes = new Map<T.Material, T.Material>()
  if (privateWash)
    sink.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (!finishes.has(o.material)) finishes.set(o.material, o.material.clone())
      o.material = finishes.get(o.material)
    })
  const water = new T.MeshPhongMaterial({
    color: '#64deff',
    shininess: 90,
    transparent: true,
    opacity: 0.76,
  })
  const shine = new T.MeshBasicMaterial({ color: 0xc3fbff })
  const stream = pipe(sink, water, v(0, 1.824, 1.05), v(0, 0.1, 1.05), 0.031)
  const drops = Array.from({ length: 30 }, (_, i) =>
    ball(sink, i % 3 ? water : shine, 0, 0, 0, 0.014, 0.029, 0.014),
  )
  const ring = mesh(
    scene,
    new T.TorusGeometry(0.165, 0.013, 8, 48),
    new T.MeshBasicMaterial({ color: 0xffed86, depthTest: false }),
  )
  ring.renderOrder = 99
  return (b: Pose, t: number, camera: T.Camera, m: Motion, detailView = false) => {
    if (!privateWash) lever.rotation.y = tapAngle(b.water)
    // Keep the yellow guide visible when looking back from the tap.
    const fade = !privateWash
      ? 1
      : m === 'wajah'
        ? 1 - between(b.progress, 0.95, 1)
        : m === 'kaki'
          ? between(b.progress, 0.978, 1)
          : 1
    for (const material of finishes.values()) {
      material.transparent = fade < 1
      material.opacity = fade
    }
    sink.visible =
      fade > 0 &&
      !(
        privateWash &&
        (m === 'siku' ||
          ((m === 'wajah' || m === 'mulut') && detailView) ||
          (m === 'usap' && camera.position.z > 1.5))
      )
    backsplash.visible = !detailView
    const limit = m === 'kaki' ? 0.038 + b.splash * 4.72 : 0.038 + 1.483 * b.splash
    // The yellow guide tracks the area to wash. In a dry, clothed
    // demonstration never show water being poured over a sleeve.
    const running = b.water > 0 && (!privateWash || m === 'tangan' || m === 'mulut' || m === 'wajah')
    stream.visible = running
    const detail = m === 'kaki' ? b.arm[1].pinky : m === 'tangan' ? 0.72 : 0
    const width = b.water * (1 - 0.438 * detail)
    water.opacity = fade * (0.76 - 0.312 * detail)
    shine.transparent = fade < 1
    shine.opacity = fade
    // Looking back through the tap, keep only the falling water in frame.
    tap.visible = !(detailView && (privateWash ? m === 'tangan' : m === 'siku' || m === 'kaki'))
    const source = tap.visible ? 1.824 : 3.2
    stream.scale.set(width, (source - limit) / 1.724, width)
    stream.position.y = (source + limit) / 2
    ring.visible = !!b.mark
    if (b.mark) {
      ring.position.copy(b.mark)
      ring.quaternion.copy(camera.quaternion)
    }
    const falling = !privateWash && m !== 'kaki' && b.splash > 0.035 && b.splash < 0.96
    drops.forEach((d, i) => {
      d.visible = running && i < 30 - 17 * detail && (!falling || i % 3 === 0)
      d.scale.set(0.014, 0.029, 0.014).multiplyScalar(1 - 0.56 * detail)
      const f = (i * 0.236 + t * (1.3 + (i % 3) * 0.387)) % 1
      const high = i % 3 === 0
      const rad = high ? 0.034 : 0.185 * f
      d.position.set(
        Math.sin(i * 2.4) * rad,
        high ? 1.826 - f * f * (1.826 - limit) : limit + 0.153 * Math.sin(f * Math.PI),
        1.05 + Math.cos(i * 2.4) * rad,
      )
    })
  }
}
