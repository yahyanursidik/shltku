import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { type Pose, pose, v, ukuran, clamp, socket, between } from './gerak.ts'
import { asset } from './aset.ts'
import { bind, cloth, limb, shade, tone, sawo, loft, type Ring } from './bentuk.ts'
import { hand, foot } from './telapak.ts'
import { outfit, wipeDiagram } from './akhwat.ts'
import { guideFoot, washFeet } from './kakiWudhu.ts'
import { armWash, lapArms, rinseArms, sleeveStroke, turnTap } from './basuhLengan.ts'
import { coveredWash } from './jilbabWudhu.ts'
import { lining } from './lapisanMukena.ts'
import type { Example } from './state.ts'
import { fitCap } from './kopiah.ts'

// Fit the rolled sleeves and articulated feet independently of the
// clothed example. Keep the input pose intact for seeking and replay.
export function rolledWash(b: Pose): Pose {
  if (b.motion === 'siap' || b.motion === 'tutup') return turnTap(lapArms(b))
  if (b.motion === 'kaki') return washFeet(b, lapArms(pose('kaki', 0)), true)
  if (b.motion === 'usap' || b.motion === 'tangan' || b.motion === 'mulut' || b.motion === 'wajah')
    return rinseArms(lapArms(b))
  if (b.motion !== 'siku') return lapArms(b)
  const arm = b.arm.map((a) => ({
    ...a,
    q: a.q.clone(),
    shoulder: a.shoulder.clone(),
    pole: a.pole.clone(),
    wrist: a.wrist.clone(),
  }))
  armWash(arm, b.progress, true)
  return { ...b, arm }
}

export const mesh = (parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at = v()) => {
  const ob = new T.Mesh(geometry, material)
  ob.position.copy(at)
  ob.castShadow = true
  ob.receiveShadow = true
  parent.add(ob)
  return ob
}
export const mat = (color: string, roughness = 0.77, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export function ball(
  parent: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry = rx,
  rz = rx,
) {
  const ob = mesh(parent, new T.SphereGeometry(1, 24, 16), m, v(x, y, z))
  ob.scale.set(rx, ry, rz)
  return ob
}
const { sin, cos, abs, PI, exp } = Math
// Sculpt a continuous crown over the nape from the original child.
function hair(parent: T.Group) {
  const rows: Ring[] = Array.from({ length: 24 }, (_, i) => [i, 1, 1, tone('#392326')])
  const g = loft(rows, 116, (p, c, a, i) => {
    const f = i / 23,
      front = sin(a)
    const wave = sin(8 * a + f * 3.9) + 0.32 * sin(19 * a + f * 4)
    const edge = 1.66 - 0.561 * front + 0.043 * wave
    const t = (1 - f) * edge
    const rise = clamp(f * 9)
    const r = (0.94 + 0.06 * rise + 0.016 * wave + 0.009 * cos(29 * a + 9 * f)) * sin(t)
    p.x = -0.021 + 0.416 * r * cos(a) - 0.024 * f
    p.z = 0.049 + 0.408 * r * front
    p.y = 0.455 + 0.457 * cos(t) + 0.025 * f + 0.01 * front
    c.multiplyScalar((0.72 + 0.28 * rise) * (1 + 0.079 * wave + 0.094 * cos(29 * a + 9 * f)))
  })
  const crown = mesh(parent, g, cloth('Rambut', 0.716))
  crown.name = 'Rambut_atas'
}
export async function character(
  scene: T.Scene,
  wet: boolean,
  home: boolean,
  assets?: T.Group,
  example: Example = 'Ikhwan',
) {
  const girl = example === 'Akhwat'
  const prayerDress = girl && !wet && !home
  const source = assets ?? (await new GLTFLoader().loadAsync(asset('/model/ikhwan.glb'))).scene
  const root = new T.Group(),
    chest = new T.Group(),
    head = new T.Group()
  root.name = example
  chest.name = 'Dada'
  head.name = 'Kepala'
  scene.add(root)
  root.add(chest)
  chest.add(head)
  const part = (name: string, parent: T.Group) => {
    const g = source.getObjectByName(name)!
    g.position.set(0, 0, 0)
    g.quaternion.identity()
    g.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
    })
    parent.add(g)
    return g
  }
  const face = part('Wajah', head)
  const skin = mat(sawo, 0.655)
  skin.name = 'Kulit'
  const cheeks = face.getObjectByName('Wajah_1') as T.Mesh
  cheeks.material = cloth('Rona_wajah', 0.71)
  shade(cheeks.geometry, (p) => {
    const x = p.x - 0.015
    const blush = exp(-(((abs(x) - 0.213) / 0.122) ** 2 + ((p.y - 0.344) / 0.104) ** 2)) * clamp(p.z * 3)
    const nose = exp(-((x / 0.063) ** 2 + ((p.y - 0.414) / 0.067) ** 2)) * clamp((p.z - 0.317) * 15)
    const brow =
      exp(-((x / 0.255) ** 2 + ((p.y - 0.581) / 0.105) ** 2)) *
      clamp((p.z - 0.27) * 12) *
      clamp((p.y - 0.437) / 0.061)
    p.z += 0.036 * nose + 0.032 * brow
    p.x *= 0.97 + 0.03 * clamp((p.y - 0.078) * 4)
    const ao = 0.885 + 0.115 * clamp(p.y * 4) - 0.137 * clamp((p.y - 0.46) * 6)
    return tone('#ffb582')
      .lerp(tone('#fc8075'), 0.43 * blush)
      .multiplyScalar(ao)
  })
  const drape = girl ? outfit(root, chest, head, cheeks, wet, home) : null
  if (!girl) {
    const nape = part('Rambut', head) as T.Mesh
    nape.material = mat('#392326')
    if (wet) hair(head)
    else fitCap(head, cheeks, nape)
  }
  if (home) part('Senyum', head)
  head.scale.setScalar(home ? 0.914 : 0.831)
  head.position.set(0, ukuran.leher, 0)
  const neck = mesh(
    chest,
    new T.CapsuleGeometry(0.122, 0.159, 8, 24),
    girl ? mat('#a7497a') : skin,
    v(0, 1.178, 0),
  )
  neck.name = 'Leher'
  const inner = prayerDress ? lining(root) : null
  const seat = prayerDress
    ? null
    : ball(root, mat(girl ? (wet ? '#5d597e' : '#784a86') : '#52313b'), 0, 0, 0, 0.343, 0.204, 0.213)
  if (seat) seat.name = 'Pinggang'
  // Retain the source pattern, seams, pocket and buttons, and distribute the
  // hip bend over the lower portion of the fabric.
  const torso: T.Bone[][] = []
  source.getObjectByName('Baju')!.traverse((o) => {
    if (prayerDress || (girl && o.name !== 'Baju_2')) return
    if (!(o instanceof T.Mesh) || o.name === 'Baju_1') return
    const g = o.geometry
    g.rotateY(-0.419)
    const paint = girl
      ? wet
        ? '#7e568a'
        : '#af5188'
      : o.name === 'Baju_2'
        ? '#ffbe2d'
        : o.name === 'Baju_3'
          ? '#d88915'
          : o.name === 'Baju_4'
            ? '#ffebaa'
            : '#ffefd0'
    shade(g, (p) => {
      const h = p.y
      const ripple = sin(7 * Math.atan2(p.x, p.z) + h * 2.5) * 0.013 * clamp(1 - h)
      p.x = (p.x - 0.008) * (0.806 + 0.159 * clamp(0.74 - h) + ripple)
      p.y = h * 0.849 - 0.158 * clamp(1 - h / 1.154)
      p.z *= 0.824 + 0.081 * clamp(0.78 - h) + ripple
      if (girl) {
        const hem = 1 + 0.083 * clamp((0.32 - p.y) / 0.32)
        p.x *= hem
        p.z *= hem
        if (wet) {
          // The seated lining ends at the waistband. The long outer
          // shawl falls over both layers when the child bends forward.
          p.x *= 0.8
          p.y = 0.293 + 0.542 * (p.y + 0.411)
          p.z *= 0.647
        }
      }
      const underArm =
        clamp((Math.abs(p.x) - 0.218) * 8) * clamp((1.24 - h) * 3) * clamp((h - 0.371) * 2)
      return tone(paint, (1 - 0.161 * underArm - 0.116 * clamp((h - 1.25) * 4)) * (1 + 2.4 * ripple))
    })
    const material = cloth(o.name, o.name === 'Baju_5' ? 0.365 : 0.8)
    torso.push(
      bind(root, o.name, g, material, [0, 0, 0, 0, 0], (y, z) =>
        girl && wet
          ? 4 * clamp((1.055 - y) / 0.74)
          : 4 * clamp((0.462 - y) / 0.584) * (0.965 - 0.578 * clamp(z * 4)),
      ),
    )
  })
  const footGuide = girl && wet ? new T.Group() : null
  if (footGuide) {
    footGuide.name = 'Skema_kaki'
    root.add(footGuide)
  }
  const limbs = [-1, 1].map((s, i) => {
    const arm = girl && !home ? null : limb(root, s, false, wet, girl),
      leg = prayerDress ? null : limb(root, s, true, wet, girl)
    const palm = hand(root, s, wet && girl),
      sole = foot(root, s, prayerDress ? 'stocking' : girl ? 'sock' : wet ? 'rinse' : 'bare'),
      guide = footGuide ? foot(footGuide, s, 'guide') : null
    const film =
      wet && !girl
        ? mesh(
            root,
            new T.CylinderGeometry(0.099, 0.069, 1, 22, 1, true),
            new T.MeshPhongMaterial({
              color: 0x66eeff,
              transparent: true,
              opacity: 0.39,
              depthWrite: false,
            }),
          )
        : null
    if (film) film.castShadow = false
    return (b: Pose, motion: string, side: number, phase: number) => {
      const a = b.arm[i],
        l = b.leg[i]
      // A shallow forearm presses the loose cuff against the mat.
      const cuff = a.flat * (1 - between(a.elbow.y - a.wrist.y, 0.224, 0.347))
      arm?.(a.shoulder, a.elbow, a.wrist, a.lap + a.thigh + a.cup + a.point + cuff)
      leg?.(
        socket(b, s),
        l.knee,
        l.ankle,
        clamp(-b.pelvisRoll / 0.495),
        between(b.leg[1].roll ?? 0, 0.451, 1.244),
      )
      palm(a)
      sole(l)
      guide?.(l)
      if (film) {
        const f = motion === 'siku' && side === s ? sleeveStroke(b.progress).travel : 0
        film.visible = f > 0
        if (film.visible) {
          const d = a.elbow.clone().sub(a.wrist)
          film.position.copy(a.wrist).addScaledVector(d, f * 0.52)
          film.scale.y = d.length() * f * 1.04
          film.quaternion.setFromUnitVectors(v(0, 1), d.normalize())
          film.material.opacity = 0.226 * clamp((1 - phase) * 7)
        }
      }
      return { elbow: a.elbow, wrist: a.wrist, ankle: l.ankle }
    }
  })
  const diagram = girl && wet ? wipeDiagram(root, chest, head, face) : null
  return (b: Pose, motion: string, side: number, phase: number, detail = false) => {
    const guide = detail && (motion === 'kaki' || motion === 'usap')
    diagram?.(guide ? motion : '')
    if (wet && !girl) b = rolledWash(b)
    if (diagram && !guide) b = coveredWash(b)
    if (diagram && guide && motion === 'usap') b = rinseArms(b)
    if (diagram && guide && motion === 'kaki') b = guideFoot(b)
    if (footGuide) {
      footGuide.children[0].visible = motion !== 'kaki' || side < 0
      footGuide.children[1].visible = motion !== 'kaki' || side > 0
    }
    chest.position.copy(b.hip)
    chest.rotation.set(b.bend, 0, b.lean, 'ZXY')
    head.position.set(0, ukuran.leher + b.breath, 0)
    const k = b.leg[0].knee
    const hipAngle = Math.atan2(b.hip.z - k.z, b.hip.y - k.y)
    const flex = clamp((b.bend - hipAngle) / 1.6)
    const onFloor = clamp((0.635 - b.hip.y) / 0.172) * clamp((0.54 - k.y) / 0.28)
    torso.forEach((parts) =>
      parts.forEach((bone, i) => {
        const f = i / 4
        bone.position.copy(b.hip)
        if (girl && wet) {
          const fold = between(b.bend, 0.25, 0.829)
          bone.position.y += (0.125 * f + 0.095 * sin(PI * f)) * fold
          bone.scale.set(1 - 0.102 * fold, 1, 1 - 0.147 * fold)
          bone.rotation.set(b.bend * (1 - 0.862 * f * f), 0, b.lean * (1 - f), 'ZXY')
          return
        }
        bone.position.y += 0.126 * onFloor * f
        bone.rotation.set(
          b.bend + (hipAngle - b.bend) * (0.821 - 0.514 * onFloor) * f,
          0,
          b.lean * (1 - f),
          'ZXY',
        )
        bone.scale.set(
          1 + 0.029 * flex * f,
          1 + 0.906 * b.breath * (1 - f),
          1 + 0.006 * flex * sin(f * 2.27) + 0.049 * onFloor * f + 1.67 * b.breath * (1 - f),
        )
      }),
    )
    inner?.(b)
    seat?.position.copy(b.hip)
    seat?.rotation.set(0.48 * b.bend + 0.52 * hipAngle, 0, b.pelvisRoll, 'ZXY')
    head.rotation.set(b.look, b.turn, b.tilt, 'YXZ')
    if (!wet && !home) {
      // At a nod the upper cervical pivot sits just below the ears.
      // The floor pose retains its measured forehead and nose contacts.
      const pivot = v(0, 0.183 * (1 - between(b.bend, 0.707, 1.494)), 0)
      head.position.add(pivot).sub(pivot.applyQuaternion(head.quaternion))
    }
    drape?.(b)
    const joints = limbs.map((fn) => fn(b, motion, side, phase))
    return joints
  }
}
