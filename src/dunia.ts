import {
  atEars,
  afterFold,
  onKnees,
  cupsKnee,
  restsOnRightKnee,
  pointsBetween,
  betweenSurface,
  betweenLeftPose,
} from './variasi.ts'
import { wipe } from './usap.ts'
import { finger, bodyProgress } from './telunjuk.ts'
import * as T from 'three'
import { ablution } from './materi'
import { footStroke } from './kakiWudhu'
import { v, pose, cycle, between, faceStroke, type Motion, type Variant, wudu, ukuran } from './gerak'
import { sleeveStroke } from './basuhLengan'
import type { Example } from './state'
import { character } from './karakter'
import { contact, room } from './panggung'
import { prayerSocks } from './mukena'

export interface Frame {
  motion: Motion
  previous?: Motion
  variant?: Variant
  progress: number
  time: number
  close?: boolean
  leftHand?: boolean
  rightHand?: boolean
  feet?: boolean
  gaze?: boolean
  angle?: boolean
}
export async function mount(
  canvas: HTMLCanvasElement,
  first: Motion,
  prayer: string,
  example: Example = 'Ikhwan',
) {
  const home = first === 'sapa',
    wet = wudu.includes(first)
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) throw new Error('WebGL tidak tersedia')
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, home ? 2 : 1.65))
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.05, 30)
  const scene = new T.Scene()
  const main = new T.DirectionalLight('#fff2de', 2.32)
  main.position.set(-3.6, 5.2, 3.2)
  main.castShadow = true
  main.shadow.mapSize.set(1024, 1024)
  Object.assign(main.shadow.camera, {
    near: 0.2,
    far: 14,
    left: -3.8,
    right: 3.8,
    top: 3.8,
    bottom: -3.8,
  })
  main.shadow.normalBias = 0.009
  main.shadow.bias = -0.00048
  main.shadow.radius = 3
  const rim = new T.DirectionalLight('#fff4de', 2.02)
  rim.position.set(3, 3, -3)
  const fill = new T.HemisphereLight('#fffaff', '#ffddc5', home ? 1.54 : 1.61)
  scene.add(fill, main, rim)
  const stream = home ? undefined : room(scene, wet, prayer, example === 'Akhwat')
  const greens = scene.children.filter((item) => item.name === 'Tanaman')
  const soft = contact(scene, home ? 2.21 : 1.85, 1.18, 0.37)
  const feet = [contact(scene, 0.558, 0.854, 0.62), contact(scene, 0.558, 0.854, 0.62)]
  const pads = wet || home ? [] : [contact(scene, 0.37, 0.264, 0.72), contact(scene, 0.37, 0.264, 0.72)]
  const seatedHip = wet || home ? null : contact(scene, 0.86, 0.694, 0.62)
  const contacts = Array.from({ length: 2 }, () => [
    contact(scene, 0.52, 0.58, 0.52),
    contact(scene, 0.4, 0.68, 0.55),
  ])
  const brow = contact(scene, 0.876, 0.8, 0.51)
  const washRoom = wet && example === 'Akhwat' ? new T.Group() : null
  const backdrop = new T.Color('#e1f6ee')
  if (washRoom) {
    washRoom.add(...scene.children.filter((o) => !(o instanceof T.Light)))
    scene.add(washRoom)
  }
  const model = await character(scene, wet, home, undefined, example)
  const head = scene.getObjectByName('Kepala')!
  const socks = !wet && !home && example === 'Akhwat' ? prayerSocks(scene) : null
  let width = 0,
    height = 0
  function render({
    motion: m,
    progress,
    previous,
    variant,
    time,
    close,
    leftHand,
    rightHand,
    angle,
    feet: footView,
    gaze,
  }: Frame) {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height, false)
    }
    const aspect = width / height
    // The lifted sleeve casts a shadow at the front of the right kneecap.
    fill.intensity = home
      ? 1.54
      : rightHand && m === 'duduk'
        ? 2.18
        : socks && close && m === 'ruku'
          ? 2.53
          : 1.61
    const p = bodyProgress(m, progress, variant)
    const c = cycle(m, progress)
    const b = pose(m, progress, previous, time, variant)
    const joints = model(b, m, c.side, c.t, close)
    if (m === 'siku') {
      // Track the actual wrist and elbow after fitting the sleeves.
      const { travel, side, reach } = sleeveStroke(progress)
      const arm = joints[side < 0 ? 0 : 1]
      if (!washRoom) b.splash = (arm.wrist.y + 0.019 * reach - 0.038) / 1.483
      if (reach < 0.54 || !b.mark) b.mark = null
      else {
        const hand = 1 - between(travel, 0, 0.32)
        b.mark.copy(arm.wrist).lerp(arm.elbow, travel)
        b.mark.add(v(-side * 0.034 * hand, 0.064, 0.207 * hand))
      }
    }
    const study = !!(socks && footView)
    socks?.(b, study)
    soft.visible = !study
    if (seatedHip) seatedHip.visible = !study
    feet.forEach((f, i) => {
      const l = b.leg[i],
        a = b.arm[i],
        heel = joints[i].ankle
      f.position.set(heel.x, 0.007, heel.z + 0.112 * Math.cos(l.pitch))
      f.material.opacity = 0.535 - 0.434 * Math.min(1, (heel.y - 0.132) * 3)
      if (pads[i]) {
        const pad = pads[i]
        const toe = v(0, -0.083, ukuran.telapak)
          .applyEuler(new T.Euler(l.pitch, l.yaw, l.roll ?? 0, 'YXZ'))
          .add(heel)
        const press = 1 - between(toe.y, 0.053, 0.16)
        pad.position.set(toe.x + 0.038 * Math.sin(l.yaw), 0.001, toe.z + 0.038 * Math.cos(l.yaw))
        pad.rotation.set(-Math.PI / 2, l.yaw, 0, 'YXZ')
        pad.material.opacity = 0.78 * press
        f.position.set((heel.x + toe.x) * 0.5, 0.002, (heel.z + toe.z) * 0.5)
        f.rotation.set(-Math.PI / 2, l.yaw, 0, 'YXZ')
        f.material.opacity = 0.62 - 0.49 * between(heel.y, 0.134, 0.334)
      }
      const [knee, palm] = contacts[i]
      knee.visible = !study && l.knee.y < 0.47
      knee.position.set(l.knee.x, 0.006, l.knee.z)
      knee.material.opacity = 0.55 * Math.min(1, (0.47 - l.knee.y) * 3.1)
      palm.visible = !study && a.wrist.y < 0.315
      palm.position.set(a.wrist.x, 0.007, a.wrist.z + 0.128)
      palm.material.opacity = 0.64 * Math.min(1, (0.315 - a.wrist.y) * 4)
    })
    if (seatedHip) {
      seatedHip.position.set(b.hip.x + 0.104, 0.002, b.hip.z)
      seatedHip.material.opacity = 0.73 * (1 - between(b.hip.y, 0.302, 0.548))
    }
    brow.visible = !study && b.bend > 1.66
    brow.position.set(0, 0.006, b.hip.z + 1.51)
    brow.material.opacity = 0.51 * Math.min(1, (b.bend - 1.66) * 3.2)
    soft.position.set(0.048, 0.004, wet ? 0.43 : b.hip.z + 0.086)
    let center = v(0, 1.777, 0.23),
      eye = v(-0.62, 0.187, 1),
      size = 4.36,
      span = 3.15
    if (home) {
      center = v(0, 1.836, 0)
      eye = v(0.006, 0.123, 1)
      size = 4.016
      span = 2.53
    } else if (wet) {
      center = v(0, 1.437, 0.649)
      eye = washRoom ? v(-1, 0.263, 0.097) : v(-1, 0.241, 0.282)
      size = 3.639
      span = 3.31
      if (m === 'kaki') {
        center = v(0, 0.675, 0.842)
        eye = v(-c.side, 0.232, 0.24)
        size = 1.77
        span = 2.42
      }
      if (m === 'tangan') {
        center = v(0, 1.44, 0.74)
        eye = v(-1, 0.867, -0.264)
        size = 2.397
        span = 2.35
      }
      if (m === 'siku') {
        center = v(0, 1.529, 0.543)
        eye = v(c.side, 0.637, -0.33)
        size = 2.743
        span = 2.413
      }
      if (m === 'mulut' || m === 'wajah') {
        center = v(0, 2.04, 0.518)
        size = 2.42
        span = 2.32
        eye = v(-1, 0.237, 0.464)
      }
      if (close) {
        size = 1.53
        span = 1.64
        if (m === 'siku') {
          center = v(c.side * 0.255, 1.477, 0.739)
          eye = v(c.side, 0.58, -0.545)
          size = 1.247
        } else if (m === 'kaki') {
          center = v(0, 0.572, 0.941)
          eye = v(-c.side, 0.16, 0.165)
          size = 1.291
        } else if (m === 'tangan') {
          center = v(0, 1.434, 0.965)
          eye = v(-1, 0.603, -0.41)
          size = 0.912
          span = 1.041
        } else {
          center = v(0, 2.064, 0.529)
          eye = v(-1, 0.128, 0.369)
          size = 1.751
        }
      }
    } else if (
      ['ruku', 'itidal', 'sujud', 'bangkit', 'duduk', 'tasyahud', 'akhir', 'salam'].includes(m)
    ) {
      center = v(0, 1.73, 1.173)
      eye = v(-1, 0.168, 0.165)
      span = 3.584
      size = 4.49
      if (m === 'ruku' || m === 'itidal') {
        const low = Math.min(1, b.bend / 1.548)
        center.x = 0
        center.z = 0.41 + 0.256 * low
        center.y = 1.806 - 0.607 * low
        size = 4.485 - 1.556 * low + 0.146 * Math.sin(low * Math.PI)
        span = 3.312 - 0.492 * low
      }
      if (m === 'salam') {
        center = v(b.hip.x, b.hip.y + 0.84, 0.38)
        eye = v(0, 0.152, -1)
        size = 3.34
        span = 2.33
      }
    }
    if (angle)
      eye = m === 'kaki' ? v(c.side, 0.142, 0.197) : wet ? v(1, 0.428, 0.41) : v(-1, 0.186, -0.522)
    if (angle && m === 'salam') eye = v(0, 0.074, 1)
    const sitting = m === 'tasyahud' || m === 'akhir'
    // Look through the circle from the thumb side, then across the curled fingers.
    // Keep the same framing at the start of salam and the rise to rakaat three.
    let handFocus = 0
    const tawarruk = (sitting ? m : previous) === 'akhir'
    const onRightKnee = restsOnRightKnee(variant) || betweenSurface(variant) === 'lutut'
    const handCenter = () =>
      onRightKnee
        ? v(-0.12, tawarruk ? 0.439 : 0.459, 1.002)
        : v(-0.178, tawarruk ? 0.459 : 0.531, 0.781)
    // Look past the cuff from the thumb side. Keep both the fingertip
    // contact and the wrist in frame through the release of the grip.
    const handEye = () => {
      if (m === 'duduk' || m === 'sujud') return angle ? v(1.18, 0.32, 0.98) : v(0.59, 0.87, -0.058)
      return angle ? v(1.03, 0.29, 1.12) : v(1.04, 0.74, 0.22)
    }
    // Track the contact area during each transfer. The trunk angle alone
    // also increases when leaning forward to stand, so it cannot drive zoom.
    if (sitting || m === 'sujud' || m === 'duduk' || m === 'bangkit') {
      const frameTo = (
        t: number,
        target: T.Vector3,
        height: number,
        width: number,
        view?: T.Vector3,
      ) => {
        center.lerp(target, t)
        size += (height - size) * t
        span += (width - span) * t
        if (view) eye.lerp(view, t)
      }
      center = v(0, 0.887, 1.173)
      size = 2.994
      span = 3.31
      const direct = m === 'bangkit' && variant === 'direct' && previous === 'sujud'
      if (direct || (m === 'sujud' && previous !== 'duduk')) {
        const high = direct
          ? between(p, 0.199, 0.807)
          : 1 - between(p, 0.086, onKnees(variant) ? 0.704 : 0.635)
        frameTo(high, v(0, 1.806, 0.41), 4.485, 3.312)
        if (!direct) eye.lerp(angle ? v(-1, 0.184, 0.342) : v(-0.264, 0.115, 1), 1 - between(p, 0, 0.31))
        if (direct)
          frameTo(
            between(p, 0.62, 0.99),
            v(0, 1.777, 0.23),
            4.36,
            3.15,
            angle ? v(-1, 0.192, 0.436) : v(-0.276, 0.111, 1),
          )
      } else {
        const third = m === 'bangkit' && previous === 'tasyahud'
        const up =
          m === 'sujud'
            ? 1 - between(p, 0.072, 0.67)
            : m === 'bangkit'
              ? third
                ? 1
                : between(p, 0.04, 0.275)
              : between(p, 0.085, sitting ? 0.35 : 0.735)
        if (sitting || third) {
          frameTo(
            up,
            v(0.04, m === 'akhir' ? 0.989 : 1.114, 0.54),
            3.527,
            2.724,
            angle ? v(-0.97, 0.24, -0.325) : v(-0.675, 0.314, 1),
          )
        } else {
          frameTo(up, v(0, 1.208, 0.633), 3.336, 2.94)
        }
        if (m === 'bangkit') {
          const lean = between(p, third ? 0.035 : 0.389, third ? 0.252 : 0.55)
          const stand = between(p, third ? 0.355 : 0.613, third ? 0.709 : 0.883)
          const fold = between(p, third ? 0.474 : 0.684, third ? 0.854 : 0.995)
          frameTo(
            lean,
            v(0, 0.963, 0.782),
            2.935,
            2.85,
            angle ? v(-1, 0.186, -0.522) : v(-1, 0.168, 0.165),
          )
          frameTo(stand, v(0, 1.777, 0.23), 4.36, 3.15)
          eye.lerp(angle ? v(-1, 0.192, 0.436) : v(-0.276, 0.111, 1), fold)
        }
      }
    }
    const raised = atEars(variant)
    if (m === 'takbir' || m === 'sedekap') {
      eye = angle ? v(-1, 0.192, 0.436) : v(-0.276, 0.111, 1)
      if (close) {
        const up = m === 'takbir' ? between(p, 0.008, 0.345) : 1
        const cross = m === 'sedekap' ? 1 : between(p, 0.563, 0.86)
        center = v(0, 1.729, 0.276)
          .lerp(v(0, 2.756, 0.281), up)
          .lerp(v(0.026, 2.082, 0.354), cross)
        eye = angle
          ? v(-1, 0.164, 0.582).lerp(v(0.588, 1, 0.776), cross)
          : v(-0.053, 0.071, 1).lerp(v(-0.233, 0.548, 1), cross)
        size = 1.996 - 0.198 * up - 0.949 * cross
        span = 1.894 - 0.279 * up - 0.587 * cross
      }
    }
    if (close && m === 'ruku') {
      const bow = between(p, 0.294, 0.828)
      center = v(0, raised ? 2.663 : 2.418, 0.312).lerp(v(0, 0.878, b.leg[0].knee.z + 0.135), bow)
      center.z += 0.412 * Math.sin(Math.PI * bow)
      if (socks) center.y -= 0.06 * bow
      eye = angle ? v(-1, 0.0856, 0.54) : v(-0.136, 0.11, 1)
      if (socks) eye.lerp(angle ? v(-1, 0.042, 0.77) : v(-0.095, 0.049, 1), bow)
      size = 1.996 - 1.017 * bow + 0.541 * Math.sin(Math.PI * bow)
      span = 1.921 - 0.77 * bow
    }
    if (m === 'itidal') {
      const up = between(p, 0, 0.48)
      const down = between(p, 0.61, 0.94)
      const crossed = afterFold(variant)
      if (!angle) eye.lerp(v(-0.264, 0.115, 1), up)
      else eye.lerp(v(-1, 0.184, 0.342), up)
      if (close) {
        center = v(0, 0.88, b.leg[0].knee.z + 0.155)
          .lerp(v(0, 2.712, 0.305), up)
          .lerp(v(0, 1.979, crossed ? 0.314 : 0.172), down)
        center.z += 0.45 * Math.sin(Math.PI * up)
        eye = angle ? v(-1, 0.115, 0.59) : v(-0.114, 0.098, 1)
        size = 1.08 + 0.754 * up + 0.76 * Math.sin(Math.PI * up) + 0.215 * down
        span = 1.294 + 0.49 * up
      }
    }
    if (close && (m === 'sujud' || m === 'duduk' || sitting)) {
      const down = m === 'sujud'
      const high = down && previous !== 'duduk'
      const floor = down
        ? between(p, high ? 0.071 : 0.024, high ? 0.792 : 0.676)
        : 1 - between(p, 0.085, sitting ? 0.337 : 0.715)
      const point = sitting ? between(p, 0.319, finger.ready) : 0
      handFocus = point
      center = b.arm[0].wrist.clone().lerp(b.arm[1].wrist, 0.5)
      center.y += 0.18 * floor
      center.z += 0.044 * floor
      center.lerp(v(0, 0.423, 0.779), (high ? 0 : 1 - floor) * (1 - floor))
      center.lerp(handCenter(), point)
      eye = angle ? v(-1, 0.426, 0.436) : v(-0.338, 0.714, 1)
      eye.lerp(angle ? v(-1, 0.36, 0.25) : v(-0.223, 0.713, 1), floor)
      eye.lerp(handEye(), point)
      size =
        (high ? 1.997 : 1.26) * (1 - floor) +
        1.437 * floor +
        0.881 * Math.sin(Math.PI * floor) -
        0.926 * point
      span =
        (high ? 1.942 : 1.396) * (1 - floor) +
        1.709 * floor +
        0.471 * Math.sin(Math.PI * floor) -
        0.986 * point
      if (m === 'duduk' || previous === 'duduk') {
        // Hold the same framing for both placements and for the return to sujud.
        const settled = 1 - floor
        center.lerp(v(0.04, 0.455, 0.82), settled)
        // A higher side view keeps the index clear of the other hand.
        eye.lerp(angle ? v(-1, 0.947, 0.12) : v(-0.17, 0.91, 1), settled)
        size -= 0.43 * settled
        span -= 0.265 * settled
        if (!angle && pointsBetween(variant)) {
          const focus = down ? 1 - between(p, 0, 0.38) : between(p, 0.55, 0.805)
          // Look along the thumb side so the meeting of the fingertips is
          // visible. Match this view through the release into the next sujud.
          handFocus = focus
          center.lerp(handCenter(), focus)
          eye.lerp(handEye(), focus)
          size += (0.365 - size) * focus
          span += (0.46 - span) * focus
        }
      }
    }
    if (close && (m === 'salam' || (m === 'bangkit' && previous === 'tasyahud'))) {
      const focus = m === 'salam' ? 1 : 1 - between(p, finger.beforeRise, 0.32)
      handFocus = focus
      const target = handCenter()
      if (m === 'bangkit')
        target.lerp(b.arm[0].wrist.clone().add(v(0, -0.064, 0.115)), between(p, 0.05, 0.12))
      center.lerp(target, focus)
      eye.lerp(handEye(), focus)
      size += (0.334 - size) * focus
      span += (0.41 - span) * focus
    }
    if (footView && (m === 'sujud' || m === 'duduk' || sitting)) {
      // The first view looks along the child's right side. From behind, the
      // two ankles and the path of the left foot remain visible as he sits.
      const down = m === 'sujud'
      const folded =
        down && previous === 'duduk'
          ? 1 - between(p, 0.02, 0.3)
          : down
            ? 0
            : between(p, sitting ? 0.157 : 0.347, sitting ? 0.37 : 0.774)
      const floor = down && previous !== 'duduk' ? between(p, 0.09, 0.56) : 1
      const behind = !!angle === (down || m === 'akhir')
      eye = behind ? v(-0.184, 0.19, -1) : down ? v(-1, 0.272, 0.498) : v(-1, 0.254, -0.58)
      center = v(0.013, 0.278 + 0.045 * folded, 0.135 + 0.267 * floor + 0.091 * folded)
      size = 0.81 + 0.182 * folded + 0.169 * (1 - floor)
      span = 1.21 + 0.261 * folded
      if (study) {
        center = b.leg[0].ankle.clone().lerp(b.leg[1].ankle, 0.5)
        center.y = 0.215
        center.z += 0.094
        size = 0.83
        span = 1.19
        eye = behind ? v(-0.18, 0.514, -1) : v(-1, 0.658, 0.576)
      }
    }
    if (m === 'usap') {
      const focus = between(p, 0.038, wipe.front) - between(p, wipe.release, 1)
      const ear = between(p, wipe.toEars, wipe.ears) - between(p, wipe.release, 1)
      center = v(0, 1.926 + 0.17 * focus, 0.527)
      size = 2.147 - 0.26 * ear
      span = 2.176 - 0.14 * ear
      eye = angle ? v(0.795, 0.7, -0.667) : v(-1, 0.424, 0.427).lerp(v(-0.73, 1.38, 0.17), ear)
      if (washRoom && !close) {
        center = v(0, 1.88 + 0.24 * focus, 0.424)
        size = 2.46 - 0.29 * focus
        span = 2.24
        eye = angle ? v(0.97, 0.56, -0.53) : v(-0.52, 0.32, 1)
        eye.y += 0.19 * ear + 0.15 * focus
      }
      if (close) {
        const side = angle ? 1 : -1
        center = v(0, 1.861, 0.617)
          .lerp(v(0, 2.352, 0.435), focus)
          .lerp(v(side * 0.377, angle ? 2.267 : 2.211, 0.31), ear)
        size = 1.553 - 0.314 * focus - 0.686 * ear
        span = 1.723 - 0.194 * focus - 0.898 * ear
        eye = angle ? v(0.82, 0.863, -0.817) : v(-1, 0.729, 0.462)
        if (washRoom) {
          size += 0.098 * ear
          span += 0.088 * ear
        }
        eye.lerp(angle ? v(0.742, 1.716, 0.266) : v(-0.733, 1.067, -0.84), ear)
      }
    }
    // The stream reaches the floor while the fingers are clear of the spout.
    if (m === 'tangan') b.splash *= between(progress, 0.061, 0.073)
    if (!washRoom && (m === 'mulut' || m === 'wajah' || m === 'usap')) {
      const lift = m === 'usap' ? between(progress, 0.035, 0.121) : faceStroke(c.t).lift
      b.splash = (1.047 + 0.42 * Math.min(lift, 0.1)) * (1 - between(lift, 0.082, 0.169))
    }
    if (washRoom && m === 'tangan') {
      center = close ? v(0, 1.444, 0.872) : v(0, 1.783, 0.545)
      eye = angle ? v(1, 0.4, 0.185) : v(-1, 0.412, 0.215)
      size = close ? 1.14 : 2.444
      span = close ? 1.42 : 2.342
    }
    if (washRoom && m === 'mulut') {
      const { lift, draw } = faceStroke(c.t)
      // The right hand clears the stream early on the curved path.
      b.splash = (1.047 + 0.42 * lift) * (1 - between(lift, 0.082, 0.169))
      center = close
        ? v(-0.065, 1.793 + 0.358 * lift + 0.048 * draw, 0.763 - 0.212 * lift)
        : v(0, 1.881, 0.51)
      eye = close
        ? angle
          ? v(-1, 0.17, 0.34)
          : v(-0.52, 0.12, 1)
        : angle
          ? v(1, 0.21, 0.19)
          : v(-1, 0.18, 0.235)
      size = close ? 1.71 - 0.279 * lift : 2.449
      span = close ? 1.72 - 0.19 * lift : 2.32
    }
    if (washRoom && m === 'wajah') {
      const { lift } = faceStroke(c.t)
      if (angle && b.mark) b.mark.x *= -1
      center = v(0, 1.952, 0.511)
      if (close) {
        center.y += 0.165 * lift
        if (angle) center.z += 0.13 * (1 - lift)
        eye = angle ? v(1, 0.14, 0.54) : v(-0.39, 0.022, 1)
        size = 1.79 - 0.21 * lift
        span = 1.71
      } else {
        eye = angle ? v(1, 0.38, 0.39) : v(-1, 0.18, 0.45)
        size = 2.42
        span = 2.31
      }
    }
    if (m === 'siku') {
      // Pass through the front view while swapping arms so the cuff
      // being followed never jumps from one edge of the frame to the other.
      const side = 2 * between(progress, 0.452, 0.548) - 1
      center = close ? v(side * 0.217, 1.554, 0.718) : v(0, 1.807, 0.455)
      eye = close ? v(side * 0.634, 0.945, 1) : v(side * 0.908, 0.52, 1)
      if (angle) eye = v(side * 1.17, close ? 0.78 : 0.46, 0.83 - 0.8 * side ** 2)
      if (!washRoom && !close) {
        // Swing over the hands to see the opposite elbow, keeping the
        // mounting wall behind the tap throughout the turn.
        const yaw = 1.42 * (2 * between(progress, 0.416, 0.584) - 1)
        const forward = Math.cos(yaw)
        eye = v((angle ? -1 : 1) * Math.sin(yaw), 0.126 + 3.645 * forward, forward)
      }
      size = close ? 1.306 : 2.464
      span = close ? 1.51 : 2.36
    }
    if (!washRoom && m === 'kaki') {
      // Keep both knees in view during the transfer, including the instant
      // with both soles on the floor. Follow the ankle only once it lifts.
      const { side, reach, raise, heel, cleaning } = footStroke(progress)
      const ankle = joints[side < 0 ? 0 : 1].ankle
      center = close ? v(0, 0.592, 0.922) : v(0, 1.334 - 0.288 * reach, 0.583 + 0.16 * reach)
      eye = angle ? v(1, 0.309, -0.113) : v(-1, 0.345, -0.105)
      size = close ? 1.525 - 0.348 * reach : 3.109 - 0.712 * reach
      span = close ? 1.612 : 2.815 - 0.422 * reach
      b.splash = (0.106 + 0.023 * heel + 0.004 * cleaning) * raise
      b.mark =
        reach > 0.79 && cleaning < 0.25 ? ankle.clone().add(v(0, 0.01, 0.267 - 0.24 * heel)) : null
    }
    if (washRoom && m === 'kaki' && !close) {
      // The dressed view follows the hands on both sides without flipping
      // the camera as the child sets one foot down and lifts the other.
      const { reach, side, cleaning, heel, x, z } = footStroke(progress)
      const active = joints[side < 0 ? 0 : 1].ankle
      center = v(
        side * 0.097 * reach,
        1.411 - 0.248 * reach - 0.094 * cleaning,
        0.548 + 0.254 * reach + 0.126 * cleaning,
      )
      eye = angle ? v(1, 0.338, 0.623) : v(-0.878 + 0.31 * cleaning, 0.343, 1)
      size = 3.192 - 0.483 * reach - 0.162 * cleaning
      span = 2.86 - 0.23 * reach - 0.132 * cleaning
      const guide = v(0, 0, 0.263 - 0.265 * heel).lerp(v(x, 0.035, z), cleaning)
      b.mark = reach > 0.87 ? active.clone().add(guide) : null
    }
    if (washRoom && m === 'kaki' && close) {
      const ankle = b.leg[c.side < 0 ? 0 : 1].ankle
      const raised = between(ankle.y, 0.14, 0.58)
      center = ankle.clone().add(v(0, 0.455 - 0.424 * raised, 0.166))
      center.x *= raised
      size = 1.33 - raised * 0.69
      span = 1.42 - raised * 0.59
      eye = angle ? v(-0.57, 0.49, 1) : v(0.43, 0.75, 1)
    }
    if (wet && (m === 'tangan' || (m === 'kaki' && (!washRoom || close)))) {
      const foot = m === 'kaki'
      const t = foot ? p % 0.5 : p
      const macro = foot
        ? between(t, 0.092, 0.179) - between(t, 0.317, 0.396)
        : close
          ? between(t, 0.01, 0.12) - between(t, 0.89, 1)
          : between(t, 0.269, 0.442) - between(t, 0.549, 0.72)
      const pos = foot ? v(0, 0.565, 1.104) : v(0, 1.513, washRoom ? 1.033 : 1.075)
      if (foot && washRoom) pos.set(0.013, 0.61, 1.104)
      center.lerp(pos, macro)
      if (foot && washRoom) {
        // View from the little-finger side so the curled fingers do not
        // hide the space between the toes on the opposite foot.
        size += (0.45 - size) * macro
        span += (0.553 - span) * macro
        eye.lerp(angle ? v(-0.175, 0.32, 1) : v(-0.605, 0.906, 1), macro)
      } else if (foot) {
        size += ((close ? 0.387 : 0.836) - size) * macro
        span += ((close ? 0.495 : 0.96) - span) * macro
        eye.lerp(angle ? v(0.176, 0.42, 1) : v(-0.343, 0.914, 1), between(macro, 0.49, 1))
      } else {
        // The long cuffs stay in the close-up. Keep the tap mounted on
        // the same wall during the automatic zoom on the second wash.
        const height = washRoom ? 0.568 : 0.478
        const width = washRoom ? 0.726 : 0.557
        size += ((close ? height : 1.031) - size) * macro
        span += ((close ? width : 1.278) - span) * macro
        const front = washRoom
          ? v(angle ? 0.51 : -0.86, 0.126, 1)
          : angle
            ? v(0.434, 0.274, 1)
            : v(-0.87, 0.259, 1)
        eye.lerp(washRoom && !close ? v(angle ? 1 : -1, 0.425, 0.07) : front, macro)
      }
    }
    if (gaze) {
      const face = head.localToWorld(v(0, 0.472, 0.09))
      center = face.clone()
      eye = angle ? v(-1, 0.027, 0.096) : v(-0.305, -0.125, 1)
      size = 1.295
      span = 1.46
      if (m === 'ruku' || m === 'itidal') {
        const bow = between(b.bend, 0, 1.54)
        eye = angle ? v(-0.885, -0.443, 0.845) : v(-1, 0.055, 0.062)
        center.z -= (angle ? 0.038 : 0.366) * bow
        center.y -= (angle ? 0.103 : 0.515) * bow
        size += (angle ? 0.273 : 1.482) * bow
        span += (angle ? 0.289 : 1.444) * bow
      }
      if (m === 'sujud' || sitting) {
        const floor = between(b.bend, 0.75, 1.884)
        // Keep the camera on one side of the mat throughout each transition.
        // In the alternative tashahhud view it comes around to the face
        // only once the child starts to sit up.
        eye = angle && !sitting ? v(1, 0.061, 0.714) : v(-1, 0.085, 0.754)
        const contactView = angle && !sitting
        center.lerp(contactView ? v(0, 0.283, 2.146) : v(0, 0.388, 1.984), floor)
        size += (contactView ? -0.397 : 0.106) * floor
        span += (contactView ? -0.368 : 0.333) * floor
        if (sitting) {
          const up = between(p, 0.157, 0.37)
          if (!angle) {
            eye.lerp(v(-1, 0.035, 0.243), up)
            center.lerp(v(b.hip.x * 0.4, b.hip.y + 0.952, 0.596), up)
            size += 1.509 * up
            span += 0.515 * up
          } else {
            eye.lerp(v(-0.389, -0.287, 1), up)
          }
        }
      }
      if (m === 'salam') {
        center = v(b.hip.x, b.hip.y + 1.487, 0.399)
        eye = angle ? v(0, 0.082, -1) : v(0, 0.034, 1)
        size = 1.56
        span = 1.826
      }
    }
    if (rightHand && (sitting || m === 'duduk')) {
      const betweenSujud = m === 'duduk'
      const settling = betweenSujud ? between(p, 0.51, 0.805) : between(p, 0.256, finger.seated)
      const knee = b.leg[0].knee
      center = knee
        .clone()
        .add(v(0.029, betweenSujud ? 0.227 : tawarruk ? 0.229 : 0.274, onRightKnee ? 0.012 : -0.125))
      center.lerp(b.arm[0].wrist.clone().add(v(0, -0.145, 0.05)), 0.48 * (1 - settling))
      // In iftirasy the two knees align. Look slightly higher when the left
      // hand reaches forward so the raised index stays clear of that thumb.
      const forwardLeft = betweenSujud ? betweenLeftPose(variant) !== 'thigh' : cupsKnee(variant)
      if (betweenSujud) {
        eye = angle ? v(0.35, 0.9, 1) : forwardLeft ? v(-1, 0.95, 0.25) : v(-1, 0.685, 0.39)
        size = 0.73 - 0.199 * settling
        span = 0.965 - 0.3 * settling
      } else {
        eye = angle
          ? socks
            ? v(-0.218, 1, 0.69)
            : v(-0.52, 1, -0.48)
          : forwardLeft && !tawarruk
            ? v(-1, 0.95, 0.08)
            : v(-1, 0.596, 0.27)
        size = 0.764 - 0.175 * settling
        span = 0.965 - 0.278 * settling
      }
    }
    if (leftHand && (sitting || m === 'duduk')) {
      // Leave the kneecap in view even when the fingers rest on the thigh.
      const cup = m === 'duduk' ? betweenLeftPose(variant) !== 'thigh' : cupsKnee(variant)
      const settling = m === 'duduk' ? between(p, 0.51, 0.805) : between(p, 0.256, finger.seated)
      const knee = b.leg[1].knee
      center = knee.clone().add(v(0, tawarruk ? 0.175 : 0.218, cup ? 0.01 : -0.124))
      center.lerp(b.arm[1].wrist.clone().add(v(0, -0.165, 0.05)), 0.46 * (1 - settling))
      eye = angle ? v(-0.22, 0.67, 1) : v(1, 0.62, 0.46)
      size = 0.693 - 0.19 * settling
      span = 0.966 - 0.337 * settling
    }
    // Finish and start consecutive steps with the same framing. Preserve
    // a manually selected close-up or reverse angle during review.
    if (washRoom && !close && !angle) {
      const index = wudu.indexOf(m)
      const entering = progress < 0.5
      const next = entering ? m : wudu[index + 1]
      const seconds = (entering ? progress : 1 - progress) * ablution[index].seconds
      const blend = 1 - between(seconds, 0, next === 'kaki' || next === 'tutup' ? 1.45 : 0.94)
      if (blend && next && next !== 'siap') {
        const wide = next === 'tangan' || next === 'tutup'
        const feet = next === 'kaki'
        const hood = next === 'usap'
        const target = wide ? v(0, 1.437, 0.649) : feet ? v(0, 1.411, 0.548) : v(0, 1.84, 0.51)
        const axis = wide
          ? v(-1, 0.263, 0.097)
          : feet
            ? v(-0.878, 0.343, 1)
            : hood
              ? v(0.132, 0.4, 1)
              : v(-1, 0.275, 0.27)
        center.lerp(target, blend)
        eye.lerp(axis, blend)
        size += ((wide ? 3.639 : feet ? 3.192 : 2.48) - size) * blend
        span += ((wide ? 3.31 : feet ? 2.86 : 2.38) - span) * blend
      }
    }
    const h = Math.max(size, span / aspect) / 2
    Object.assign(camera, { left: -h * aspect, right: h * aspect, top: h, bottom: -h })
    camera.position
      .copy(center)
      .addScaledVector(
        eye.normalize(),
        home ? 6 : gaze && angle && m === 'ruku' ? 2.29 : 3.48 - 2.93 * handFocus,
      )
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    if (!home)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        scene.getObjectByName('dinding' + i)!.visible = eye.x * Math.sin(a) + eye.z * Math.cos(a) > -0.34
      }
    for (const plant of greens) plant.visible = plant.position.clone().sub(center).dot(eye) < 1.3
    stream?.(
      b,
      time,
      camera,
      m,
      m === 'tangan' || m === 'kaki' || m === 'siku'
        ? close || eye.z > 0.31
        : !!washRoom && (m === 'mulut' || m === 'wajah') && close,
    )
    if (washRoom) {
      washRoom.visible = !((m === 'usap' || m === 'kaki') && close)
      scene.background = washRoom.visible ? null : backdrop
    }
    renderer.render(scene, camera)
  }
  return {
    render,
    dispose() {
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          if (obj instanceof T.SkinnedMesh) obj.skeleton.dispose()
          obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
        }
      })
      main.shadow.dispose()
      renderer.dispose()
    },
  }
}
