import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile } from 'node:fs/promises'
import { Scene, Raycaster, Triangle, Box3, OrthographicCamera } from 'three'
import { room } from '../src/panggung.ts'
import { sweep, sweptContact } from './perpotongan.mjs'
import { massCenter, toeEdge } from './keseimbangan.mjs'
import { character, rolledWash } from '../src/karakter.ts'
import { prayers, steps } from '../src/materi.ts'
import { stillnessAt, prayerTiming } from '../src/isyarat.ts'
import { cycle, pose, ukuran, v, socket } from '../src/gerak.ts'
import { finger, liftStart, dua, repeatedDua } from '../src/telunjuk.ts'
import { movingIndex, withGrip, restsOnRightKnee, betweenVariant, onKnees } from '../src/variasi.ts'

const near = (a, b, epsilon = 1e-7) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≈ ' + b)
const routes = new Map()
const lessons = ['Wudhu', 'Subuh', 'Maghrib', 'Isya'].map((lesson) => steps(lesson))
for (let mask = 1; mask < 16; mask++)
  lessons.push(
    steps('Isya', undefined, undefined, {
      kneesFirst: !!(mask & 1),
      skipRest: !!(mask & 2),
      earsHigh: !!(mask & 4),
      foldItidal: !!(mask & 8),
    }),
  )
for (const list of lessons)
  list.forEach(({ motion, seconds, variant }, i) => {
    const prev = list[i - 1]?.motion
    routes.set(prev + '-' + motion + '-' + variant, { prev, motion, seconds, variant })
  })
routes.set('sapa', { motion: 'sapa', seconds: 4.5 })

// Sample the transitions independently of the playback frame rate. These
// distances and timings are regression limits for the rig at normal speed.
function* balanceSamples(route) {
  const { motion, prev, seconds, variant } = route
  const count = Math.round(seconds * 120)
  for (let i = 0; i <= count; i++) {
    const b = pose(motion, i / count, prev, i / 120, variant)
    yield { b, center: massCenter(b), at: [prev, motion, variant, i].join(' ') }
  }
}

test('Panggul naik tanpa turun kembali saat telapak lepas dan kedua lutut terangkat', () => {
  for (const route of routes.values()) {
    if (route.motion !== 'bangkit') continue
    const { prev, variant, seconds } = route
    // A direct rise passes from high prostration through one low crouch.
    // A rested rise starts after the child has settled on the left foot.
    const start = prev === 'tasyahud' || variant === 'direct' ? 0 : prayerTiming.rest.start
    let last,
      rising = false
    const n = Math.ceil(seconds * 240)
    for (let i = Math.ceil(start * n); i <= n; i++) {
      const b = pose('bangkit', i / n, prev, i / 240, variant)
      if (last) {
        const dy = b.hip.y - last.hip.y
        if (dy > 1e-9) rising = true
        if (variant !== 'direct' || rising) assert.ok(dy >= -1e-9, [prev, variant, i, dy].join(' '))
        assert.ok(b.hip.distanceTo(last.hip) * 240 < 1.4)
      }
      last = b
    }
    assert.ok(rising && last.hip.y > 1.55)
  }
})

test('Bahu mengikuti punggung, telapak bertumpu pada pangkal jari saat tumit berputar', () => {
  const x = v(1),
    z = v(0, 0, 1)
  for (const route of routes.values()) {
    if (
      !['takbir', 'ruku', 'itidal', 'sujud', 'duduk', 'tasyahud', 'akhir', 'bangkit'].includes(
        route.motion,
      )
    )
      continue
    let prior
    for (const { b, at } of balanceSamples(route)) {
      // Measure the shoulder girdle relative to the moving torso.
      const local = b.arm.map((a) =>
        a.shoulder.clone().sub(b.hip).applyAxisAngle(z, -b.lean).applyAxisAngle(x, -b.bend),
      )
      if (prior) {
        assert.ok(Math.abs(b.bend - prior.b.bend) * 120 < 1.8, at)
        assert.ok(Math.abs(b.bend + b.look - prior.b.bend - prior.b.look) * 120 < 1.5, at)
      }
      for (const [j, leg] of b.leg.entries()) {
        assert.ok(local[j].distanceTo(v((j ? 1 : -1) * 0.327, 1.003 + b.breath, 0)) < 0.18, at)
        if (prior) {
          assert.ok(local[j].distanceTo(prior.local[j]) * 120 < 0.5, at)
          assert.ok(leg.ankle.distanceTo(prior.b.leg[j].ankle) * 120 < 1.2, at)
          assert.ok(Math.abs(leg.toes - prior.b.leg[j].toes) * 120 < 3.1, at)
        }
        // The left foot is free to fold underneath the sitting child.
        if (j && (leg.pitch > 1.285 || leg.yaw || leg.roll || b.hip.x)) continue
        const pad = v(0, -0.083, ukuran.telapak).applyAxisAngle(x, leg.pitch).add(leg.ankle)
        near(pad.y, 0.052)
        // Tawarruk starts with a small lateral roll of the pelvis.
        near(pad.z, ukuran.telapak, 1e-6)
        near(leg.pitch + leg.toes, 0)
      }
      prior = { b, local }
    }
  }
})

test('Tumakninah dimulai setelah panggul, punggung, lutut dan pergelangan kaki mantap', () => {
  for (const options of [
    {},
    { kneesFirst: true, foldItidal: true },
    { betweenIndex: true },
    { betweenIndex: true, moveBetweenIndex: true },
  ]) {
    const seq = steps('Isya', undefined, undefined, options)
    for (const [i, s] of seq.entries()) {
      if (s.rakaat !== 1) continue
      const prev = seq[i - 1]?.motion
      const from = stillnessAt(s.motion, prev, s.variant)
      if (from === undefined) continue
      const sample = (p) => pose(s.motion, p, prev, s.seconds * p, s.variant)
      const end = sample(1)
      for (let j = 0; j <= 60; j++) {
        const b = sample(from + ((1 - from) * j) / 60)
        near(b.hip.distanceTo(end.hip), 0)
        near(b.bend, end.bend)
        for (const [side, leg] of b.leg.entries()) {
          near(leg.ankle.distanceTo(end.leg[side].ankle), 0)
          near(leg.knee.distanceTo(end.leg[side].knee), 0)
          // A hanging hand follows the tiny breathing motion of the shoulder.
          if (s.motion !== 'duduk' || !options.betweenIndex || side === 1)
            near(
              b.arm[side].wrist.distanceTo(end.arm[side].wrist),
              0,
              s.motion === 'itidal' ? 0.0002 : 1e-7,
            )
        }
      }
    }
  }
})

test('Sambungan setiap langkah dan batas rakaat pada lima shalat mengikuti pilihan yang sama', () => {
  for (const name of Object.keys(prayers))
    for (let mask = 0; mask < 16; mask++) {
      const seq = steps(name, undefined, undefined, {
        earsHigh: !!(mask & 1),
        skipRest: !!(mask & 2),
        kneesFirst: !!(mask & 4),
        foldItidal: !!(mask & 8),
        betweenIndex: !!(mask & 4),
        moveBetweenIndex: !!(mask & 8),
        leftKnee: !!(mask & 1),
        rightKnee: !!(mask & 4),
        clenchHand: !!(mask & 2),
        indexAfterSalam: !!(mask & 4),
      })
      const sample = (i, p) =>
        pose(seq[i].motion, p, seq[i - 1]?.motion, p * seq[i].seconds, seq[i].variant)
      for (let i = 1; i < seq.length; i++) {
        const a = sample(i - 1, 1),
          b = sample(i, 0)
        near(a.hip.distanceTo(b.hip), 0)
        for (const k of ['bend', 'look', 'turn', 'pelvisRoll']) near(a[k] ?? 0, b[k] ?? 0)
        for (const j of [0, 1]) {
          for (const k of ['shoulder', 'elbow', 'wrist']) near(a.arm[j][k].distanceTo(b.arm[j][k]), 0)
          near(a.arm[j].q.angleTo(b.arm[j].q), 0)
          for (const k of ['knee', 'ankle']) near(a.leg[j][k].distanceTo(b.leg[j][k]), 0)
          for (const k of ['pitch', 'roll', 'yaw', 'toes']) near(a.leg[j][k] ?? 0, b.leg[j][k] ?? 0)
        }
      }
    }
})

test('Panggul mengimbangi badan saat rukuk dan i’tidal tanpa meluruskan lutut ke belakang', () => {
  for (const route of routes.values()) {
    if (!['ruku', 'itidal'].includes(route.motion)) continue
    for (const { b, center, at } of balanceSamples(route)) {
      assert.ok(Math.abs(center.x) < 0.02 && center.z > 0 && center.z < 0.3, at)
      // Vary the assumed head mass by ±25%, taking the difference from
      // the torso. The result should hold for both proportions.
      for (const adjustment of [-0.031, 0.031]) {
        const { z } = massCenter(b, adjustment)
        assert.ok(z > 0 && z < toeEdge, at)
      }
      for (const [i, { knee, ankle, pitch }] of b.leg.entries()) {
        const hip = socket(b, i ? 1 : -1)
        const axis = ankle.clone().lerp(hip, (knee.y - ankle.y) / (hip.y - ankle.y))
        assert.ok(knee.z > axis.z && pitch === 0, at)
        if (b.bend > 1.5) assert.ok(hip.z < knee.z && knee.z < ankle.z, at)
      }
    }
  }
})

test('Tumpuan bergeser ke depan sebelum tumit terangkat dan segera kembali saat bangkit', () => {
  for (const route of routes.values()) {
    const { motion, prev, variant } = route
    const down = motion === 'sujud' && prev === 'itidal'
    if (!down && motion !== 'bangkit') continue
    const handsFirst = down && !onKnees(variant)
    const fromSeat = !down && variant !== 'direct'
    // Only count the interval without a hand or knee close enough to
    // support the body. A moving center can briefly pass the front toes.
    let frames = 0
    let excursion = 0
    let last
    for (const { b, center, at } of balanceSamples(route)) {
      if (last) assert.ok(last.distanceTo(center) * 120 < 1.5, at)
      last = center
      if (b.arm.some((a) => a.wrist.y <= 0.084) || b.leg.some((l) => l.knee.y <= 0.166)) continue
      if (b.leg[0].pitch > 0.055) assert.ok(center.z > 0.19, at)
      if (center.z > toeEdge) {
        frames++
        excursion += (center.z - toeEdge) / 120
      }
    }
    const name = [prev, motion, variant].join(' ')
    assert.ok(frames / 120 < (handsFirst ? 0.76 : fromSeat ? 0.46 : 0.6), name)
    assert.ok(excursion < (handsFirst ? 0.22 : fromSeat ? 0.09 : 0.13), name)
  }
})

test('Beban kembali ke lutut sebelum tangan lepas dan panggul memberi ruang bagi kaki kiri', () => {
  for (const route of routes.values()) {
    if (!['sujud', 'duduk', 'tasyahud', 'akhir', 'bangkit'].includes(route.motion)) continue
    for (const { b, center, at } of balanceSamples(route)) {
      const [right, left] = b.leg
      if (right.knee.y > 0.166) continue
      assert.ok(center.x > right.knee.x && center.x < left.knee.x, at)
      if (b.arm.every((a) => a.wrist.y > 0.084)) {
        // The knee pad extends beyond its joint center.
        assert.ok(center.z <= right.knee.z + 0.13, at)
      }
      if (left.pitch > 1.31 && left.ankle.y > 0.23) {
        assert.ok(b.hip.y > 0.6 && Math.abs(center.x) < 0.09, at)
      }
    }
  }
})

test('Panjang kedua lengan, hasta, paha dan betis tetap saat bergerak', () => {
  for (const { motion, prev, seconds, variant } of routes.values()) {
    for (let i = 0; i <= seconds * 60; i++) {
      const b = pose(motion, i / (seconds * 60), prev, i / 60, variant)
      b.arm.forEach(({ shoulder, elbow, wrist }, j) => {
        near(shoulder.distanceTo(elbow), ukuran.lengan)
        near(elbow.distanceTo(wrist), ukuran.hasta)
        const { knee, ankle } = b.leg[j]
        const joint = socket(b, j ? 1 : -1)
        near(joint.distanceTo(b.hip), ukuran.panggul)
        near(knee.distanceTo(joint), ukuran.paha)
        near(knee.distanceTo(ankle), ukuran.betis)
      })
    }
  }
})
test('Kedua tangan mengikuti lengan tanpa berbalik mendadak', () => {
  for (const { motion, prev, seconds, variant } of routes.values()) {
    let last
    for (let i = 0; i <= seconds * 60; i++) {
      const b = pose(motion, i / (seconds * 60), prev, i / 60, variant)
      b.arm.forEach(({ q, wrist, elbow }, j) => {
        near(q.length(), 1)
        assert.ok(wrist.clone().sub(elbow).angleTo(v(1).applyQuaternion(q)) < 1.261, motion)
        if (!last) return
        assert.ok(q.angleTo(last.arm[j].q) < 0.146, motion + ' ' + i)
        assert.ok(wrist.distanceTo(last.arm[j].wrist) < 0.062, motion)
        assert.ok(elbow.distanceTo(last.arm[j].elbow) < 0.053, motion)
      })
      last = b
    }
  }
})
test('Pose akhir dan awal setiap pasangan langkah menyambung', () => {
  for (const list of lessons) {
    let last
    for (const [i, { motion, variant }] of list.entries()) {
      const prev = list[i - 1]?.motion
      const b = pose(motion, 0, prev, 0, variant)
      if (last) {
        for (const k of ['bend', 'turn', 'look', 'tilt', 'lean']) near(last[k], b[k])
        near(last.hip.distanceTo(b.hip), 0)
        for (const j of [0, 1]) {
          for (const k of ['elbow', 'wrist', 'shoulder']) near(b.arm[j][k].distanceTo(last.arm[j][k]), 0)
          near(b.arm[j].q.angleTo(last.arm[j].q), 0)
          for (const k of ['knee', 'ankle']) near(b.leg[j][k].distanceTo(last.leg[j][k]), 0)
        }
      }
      last = pose(motion, 1, prev, 0, variant)
    }
  }
})
test('Ujung kaki bertumpu selama turun dan naik. Lutut tetap di alas saat duduk', () => {
  for (let i = 0; i <= 260; i++) {
    const t = i / 260
    for (const [m, previous] of [
      ['sujud', 'itidal'],
      ['bangkit', 'sujud'],
      ['bangkit', 'tasyahud'],
    ]) {
      const b = pose(m, t, previous)
      for (const [j, l] of b.leg.entries()) {
        // A seated rest unrolls the left instep. Its knee stays down
        // until the forefoot has returned to the same anchor.
        if (j === 1 && m === 'bangkit' && (previous === 'sujud' ? t > 0 && t < 0.608 : t < 0.334)) {
          near(l.knee.y, 0.158)
          continue
        }
        const base = v(0, -0.083, ukuran.telapak).applyAxisAngle(v(1), l.pitch).add(l.ankle)
        near(base.z, ukuran.telapak)
        near(base.y, 0.052)
        near(l.toes, -l.pitch)
      }
    }
    for (const m of ['akhir', 'duduk']) {
      for (const l of pose(m, t).leg) near(l.knee.y, 0.158)
    }
  }
})
test('Kontak model 3D pada sujud dan posisi telapak saat rukuk', async () => {
  const data = await readFile(new URL('../public/model/ikhwan.glb', import.meta.url))
  const gltf = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    '',
  )
  const scene = new Scene(),
    animate = await character(scene, false, false, gltf.scene)
  function low(o, min = -Infinity, max = Infinity) {
    const p = o.geometry.attributes.position
    let y = Infinity
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) >= min && p.getY(i) <= max)
        y = Math.min(y, o.getVertexPosition(i, v()).applyMatrix4(o.matrixWorld).y)
    return y
  }
  animate(pose('sujud', 1), 'sujud', -1, 1)
  scene.updateMatrixWorld(true)
  const face = scene.getObjectByName('Wajah_1')
  near(low(face, 0.35, 0.495), 0, 0.006)
  near(low(face, 0.55, 0.644), 0, 0.006)
  assert.ok(low(scene.getObjectByName('Peci_1')) > 0.008)
  for (const name of ['Celana_kanan', 'Celana_kiri', 'Tangan', 'Jari_kaki']) {
    const parts = scene.getObjectsByProperty('name', name)
    assert.equal(parts.length, name.startsWith('Celana') ? 1 : 2)
    for (const o of parts) near(low(o), 0, 0.009)
  }
  const bow = pose('ruku', 1)
  animate(bow, 'ruku', -1, 1)
  scene.updateMatrixWorld(true)
  for (const palm of scene.getObjectsByProperty('name', 'Tangan')) {
    let d = Infinity
    for (let i = 0; i < palm.geometry.attributes.position.count; i++) {
      const p = palm.getVertexPosition(i, v()).applyMatrix4(palm.matrixWorld)
      d = Math.min(d, p.distanceTo(bow.leg[p.x > 0 ? 1 : 0].knee))
    }
    near(d, 0.156, 0.012)
  }
})

async function fitTest(home, wet = false) {
  const bytes = await readFile(new URL('../public/model/ikhwan.glb', import.meta.url))
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    '',
  )
  const scene = new Scene()
  const animate = await character(scene, wet, home, gltf.scene)
  return { scene, animate }
}
test('Kopiah tepat di tengah, tetap melekat saat kepala bergerak dan lepas saat wudhu', async () => {
  for (const home of [true, false]) {
    const { scene, animate } = await fitTest(home)
    const cap = scene.getObjectByName('Peci')
    assert.equal(cap.parent, scene.getObjectByName('Kepala'))
    const edge = cap.getObjectByName('Peci_1').geometry.attributes.position
    for (let i = 0; i < edge.count; i += 96) {
      const left = v().fromBufferAttribute(edge, i)
      const right = v().fromBufferAttribute(edge, i + 48)
      near(left.x, -right.x)
      near(left.y, right.y)
      near(left.z, right.z)
    }
    for (const motion of home
      ? ['sapa']
      : ['takbir', 'ruku', 'sujud', 'duduk', 'bangkit', 'akhir', 'salam']) {
      for (let i = 0; i <= 120; i++) {
        const p = i / 120
        animate(pose(motion, p, 'tegak', p * 4.5), motion, -1, p)
        scene.updateMatrixWorld(true)
        const local = cap.parent.matrixWorld.clone().invert().multiply(cap.matrixWorld)
        local.elements.forEach((e, j) => near(e, j % 5 === 0 ? 1 : 0))
      }
    }
  }
  const wet = await fitTest(false, true)
  assert.equal(wet.scene.getObjectByName('Peci'), undefined)
})
test('Seluruh bagian kopiah tetap di atas sajadah selama sujud dan bangkit', async () => {
  const { scene, animate } = await fitTest(false)
  const cap = scene.getObjectByName('Peci')
  for (const [motion, prev, variant] of [
    ['sujud', 'itidal', 'knees'],
    ['bangkit', 'sujud', 'direct'],
    ['sujud', 'itidal'],
    ['sujud', 'duduk'],
    ['bangkit', 'sujud'],
    ['duduk', 'sujud'],
    ['akhir', 'sujud'],
  ]) {
    for (let i = 0; i <= 180; i++) {
      const t = i / 180
      animate(pose(motion, t, prev, 0, variant), motion, -1, t)
      scene.updateMatrixWorld(true)
      for (const part of cap.children) {
        const m = part.matrixWorld.elements,
          a = part.geometry.attributes.position
        let low = Infinity
        for (let j = 0; j < a.count; j++)
          low = Math.min(low, m[1] * a.getX(j) + m[5] * a.getY(j) + m[9] * a.getZ(j) + m[13])
        assert.ok(low > 0.008, motion + ' ' + part.name + ' ' + low)
      }
    }
  }
})

test('Wudhu menjaga dua telapak saling berhadapan saat menggosok tangan', () => {
  for (let i = 10; i <= 91; i++) {
    const [right, left] = pose('tangan', i / 100).arm
    const normal = v(0, 0, -1).applyQuaternion(right.q)
    const other = v(0, 0, 1).applyQuaternion(left.q)
    assert.ok(normal.dot(other) < -0.975)
    const palm = (a) => v(0.095).applyQuaternion(a.q).add(a.wrist)
    const gap = palm(left).sub(palm(right)).dot(normal)
    assert.ok(gap > 0.09 && gap < 0.135)
  }
})

test('W06 mengusap dari depan ke belakang dan kembali, kedua telapak menghadap rambut', async () => {
  const { scene, animate } = await fitTest(false, true)
  const head = scene.getObjectByName('Kepala')
  const hands = ['kanan', 'kiri'].map((side) => scene.getObjectByName('Telapak_' + side))
  const surfaces = ['Rambut_atas', 'Rambut', 'Wajah_1'].map((n) => head.getObjectByName(n))
  const ray = new Raycaster()
  const center = v(-0.031, 0.48, 0.049)
  const first = []
  let last = []
  for (let i = 208; i <= 614; i += 2) {
    const t = i / 1000
    animate(pose('usap', t), 'usap', -1, t)
    scene.updateMatrixWorld(true)
    const inverse = head.matrixWorld.clone().invert()
    const current = []
    for (const [j, hand] of hands.entries()) {
      const s = j === 0 ? -1 : 1
      const m = inverse.clone().multiply(hand.matrixWorld)
      const point = v(0.088).applyMatrix4(m).sub(center)
      const normal = v(0, 0, s).transformDirection(m)
      assert.ok(normal.dot(point.clone().normalize()) < -0.95)
      const r = point
        .clone()
        .divide(v(0.416, 0.457, 0.408))
        .length()
      assert.ok(r > 1.1 && r < 1.2)
      if (i === 208) {
        first.push(point)
        assert.ok(point.z > 0.35)
      }
      if (i === 410) assert.ok(point.z < -0.36)
      if (i === 614) near(point.distanceTo(first[j]), 0)
      // At the nape the palm moves down around the curve. Measure signed
      // travel around the head in the sagittal plane, including past π.
      if (last[j]) {
        const delta = Math.atan2(
          last[j].z * point.y - last[j].y * point.z,
          last[j].y * point.y + last[j].z * point.z,
        )
        assert.ok(delta * (t < 0.41 ? 1 : -1) >= -1e-6, 'Usapan berbalik di ' + t)
      }
      current.push(point)
      if (i % 10 === 0) {
        let contact = Infinity
        for (const part of hand.children) {
          const T = inverse.clone().multiply(part.matrixWorld)
          let inner = Infinity
          let closest
          for (let k = 0; k < part.geometry.attributes.position.count; k += 3) {
            const p = part.getVertexPosition(k, v()).applyMatrix4(T)
            const offset = p.clone().sub(center)
            assert.ok(offset.x * s > 0, 'Tangan bersilangan di ' + t)
            const radius = offset.divide(v(0.416, 0.457, 0.408)).length()
            if (radius < inner) {
              inner = radius
              closest = p
            }
          }
          // Use the actual hair and face surfaces for clearance. The
          // ellipsoid only locates the innermost sample on each digit.
          const surfacePoint = head.localToWorld(closest)
          const towards = head.localToWorld(center.clone()).sub(surfacePoint).normalize()
          ray.set(surfacePoint.clone().addScaledVector(towards, -0.2), towards)
          const hit = ray.intersectObjects(surfaces, false)[0]
          assert.ok(hit, 'Permukaan kepala tidak ditemukan')
          const gap = hit.distance - 0.2
          assert.ok(gap > -0.011, part.name + ' masuk ke kepala di ' + t + ' ' + gap)
          contact = Math.min(contact, gap)
        }
        assert.ok(contact < 0.012, 'Tangan terlalu jauh dari rambut di ' + t + ' ' + contact)
      }
    }
    last = current
  }
})

test('W06 telunjuk berada pada lekuk masing-masing telinga, ibu jari menyapu belakangnya', async () => {
  const { scene, animate } = await fitTest(false, true)
  const head = scene.getObjectByName('Kepala')
  const ears = scene.getObjectByName('Wajah_2')
  const skin = scene.getObjectByName('Wajah_1')
  const prev = [-1, -1]
  for (let i = 738; i <= 890; i += 2) {
    const t = i / 1000
    animate(pose('usap', t), 'usap', -1, t)
    scene.updateMatrixWorld(true)
    for (const [j, side] of ['kanan', 'kiri'].entries()) {
      const hand = scene.getObjectByName('Telapak_' + side)
      const s = j === 0 ? -1 : 1
      const palm = v(0, 0, s).transformDirection(hand.matrixWorld)
      assert.ok(palm.x * s < -0.97)
      const tip = hand.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
      const finger = head.worldToLocal(tip.clone())
      const thumb = head.worldToLocal(hand.getObjectByName('Ibu_jari').localToWorld(v(0, 0.158)))
      near(finger.x * s, 0.43, 0.017)
      near(finger.y, j === 0 ? 0.35 : 0.406, 0.024)
      assert.ok(thumb.z < finger.z - 0.085 && thumb.x * s > 0.421 && thumb.x * s < 0.51)
      assert.ok(thumb.y >= prev[j] - 1e-6)
      prev[j] = thumb.y
      // Check both contact patches, not just the end of the index bone.
      for (const [name, surface] of [
        ['Telunjuk', ears],
        ['Ibu_jari', skin],
      ]) {
        const digit = hand.getObjectByName(name)
        const transform = surface.matrixWorld.clone().invert().multiply(digit.matrixWorld)
        const pad = []
        const positions = digit.geometry.attributes.position
        for (let k = 0; k < positions.count; k++) {
          if (positions.getY(k) > 0.095)
            pad.push(digit.getVertexPosition(k, v()).applyMatrix4(transform))
        }
        let d = Infinity
        const q = v()
        for (let k = 0; k < surface.geometry.attributes.position.count; k++) {
          surface.getVertexPosition(k, q)
          if (q.x * s < 0.34 || q.y > 0.52 || q.y < 0.22) continue
          for (const p of pad) d = Math.min(d, p.distanceToSquared(q))
        }
        assert.ok(Math.sqrt(d) < 0.012, name + ' ' + side + ' terlalu jauh dari telinga ' + Math.sqrt(d))
      }
    }
  }
  assert.ok(prev[0] > 0.37 && prev[1] > 0.427)
})

// Compare the rendered, skinned surfaces rather than wrist targets alone.
function surface(mesh, from = -Infinity) {
  const p = mesh.geometry.attributes.position,
    vertices = []
  for (let k = 0; k < p.count; k++) {
    if (p.getY(k) < from) continue
    vertices.push(mesh.getVertexPosition(k, v()).applyMatrix4(mesh.matrixWorld))
  }
  return vertices
}
function gap(one, two) {
  let d = Infinity
  for (const a of one) for (const b of two) d = Math.min(d, a.distanceToSquared(b))
  return Math.sqrt(d)
}
const handParts = ['Tangan', 'Ibu_jari', 'Telunjuk', 'Tengah', 'Manis', 'Kelingking']
const sides = ['kanan', 'kiri']
async function prayerRig() {
  const { scene, animate } = await fitTest(false)
  return (motion, t = 1, prev = 'tegak', variant) => {
    const b = pose(motion, t, prev, 0, variant)
    animate(b, motion, -1, t)
    scene.updateMatrixWorld(true)
    return sides.map((side, j) => {
      const palm = scene.getObjectByName('Telapak_' + side)
      const a = b.arm[j]
      return {
        ...a,
        kneePos: b.leg[j].knee,
        palm,
        normal: v(0, 0, j ? 1 : -1).transformDirection(palm.matrixWorld),
        fingers: v(1).transformDirection(palm.matrixWorld),
        part: (n, min) => surface(palm.getObjectByName(n), min),
        trouser: () => surface(scene.getObjectByName('Celana_' + side)),
        clothIndex: scene.getObjectByName('Celana_' + side).geometry.index?.array,
        sleeve: () => surface(scene.getObjectByName('Lengan_' + side)),
      }
    })
  }
}
test('Takbir setinggi bahu dengan telapak ke depan dan ibu jari di sisi dalam', async () => {
  const at = await prayerRig()
  for (const [m, t, prev] of [
    ['takbir', 0.428, 'tegak'],
    ['ruku', 0.25, 'sedekap'],
    ['itidal', 0.53, 'ruku'],
    ['bangkit', 0.761, 'tasyahud'],
  ]) {
    for (const { palm, shoulder, normal, fingers } of at(m, t, prev)) {
      const center = palm.localToWorld(v(0.09))
      near(center.y, shoulder.y, 0.035)
      assert.ok(normal.z > 0.98 && fingers.y > 0.975)
      const thumb = palm.getObjectByName('Ibu_jari').localToWorld(v(0, 0.156))
      assert.ok(Math.abs(thumb.x) < Math.abs(center.x) - 0.09)
    }
  }
})
test('Sedekap mempertemukan telapak dan jari kanan dengan pergelangan kiri', async () => {
  const at = await prayerRig()
  for (const [m, p, prev] of [
    ['takbir', 1, 'tegak'],
    ['sedekap', 0.36, 'takbir'],
    ['bangkit', 1, 'sujud'],
    ['bangkit', 1, 'tasyahud'],
  ]) {
    const [r, l] = at(m, p, prev)
    assert.ok(r.normal.z < -0.91 && l.normal.z < -0.89)
    assert.ok(r.fingers.x > 0.85 && l.fingers.x < -0.86)
    const center = r.palm.localToWorld(v(0.09))
    assert.ok(center.z > l.wrist.z && Math.abs(center.x - l.wrist.x) < 0.03)
    const sleeve = l.sleeve()
    for (const n of ['Tangan', 'Telunjuk', 'Tengah', 'Manis', 'Kelingking'])
      assert.ok(gap(r.part(n), sleeve) < 0.013, m + ' ' + n)
  }
})
test('Saat rukuk kedua tangan mencengkeram lutut masing-masing dengan jemari renggang', async () => {
  const at = await prayerRig()
  for (const a of at('ruku', 0.91, 'sedekap')) {
    const leg = a.trouser()
    assert.ok(a.normal.z < -0.97)
    assert.ok(a.fingers.y < -0.98 && a.wrist.y > a.kneePos.y)
    for (const n of handParts) assert.ok(gap(a.part(n), leg) < 0.02, n)
    const x = (name) => a.palm.getObjectByName(name + '_sendi_2').localToWorld(v(0, 0.035)).x
    assert.ok(Math.abs(x('Kelingking') - x('Telunjuk')) > 0.16)
  }
})
test('Sujud pertama dan kedua menumpu pada dua telapak dan sepuluh jari, siku terangkat', async () => {
  const at = await prayerRig()
  for (const prev of ['itidal', 'duduk']) {
    for (let i = 0; i <= 100; i++) {
      for (const a of at('sujud', i / 100, prev)) {
        if (i < 52) continue
        if (i >= 90) assert.ok(a.normal.y < -0.98 && a.fingers.z > 0.98 && a.elbow.y > 0.32)
        for (const n of handParts) {
          const height = Math.min(...a.part(n).map((pt) => pt.y))
          assert.ok(height >= -0.0015, prev + ' ' + i + ' ' + n + ' ' + height)
          if (i >= 90) assert.ok(height < 0.006)
        }
      }
    }
  }
})
// The trouser has wider triangles than the fingers. Measure the actual
// deformed surface, including contacts between the vertices of the cloth.
function clothDistance(l) {
  const vertices = l.trouser(),
    idx = l.clothIndex ?? vertices.map((_, i) => i)
  const faces = []
  for (let k = 0; k < idx.length; k += 3) {
    const face = new Triangle(vertices[idx[k]], vertices[idx[k + 1]], vertices[idx[k + 2]])
    const bounds = new Box3().setFromPoints([face.a, face.b, face.c]).expandByScalar(0.01)
    faces.push({ face, bounds })
  }
  const q = v(),
    n = v()
  return (ps) =>
    Math.min(
      ...ps.map((p) => {
        let d = 0.01
        for (const { face, bounds } of faces) {
          if (!bounds.containsPoint(p)) continue
          const dist = p.distanceTo(face.closestPointToPoint(p, q))
          if (dist < Math.abs(d)) d = dist * Math.sign(face.getNormal(n).dot(p.clone().sub(q)))
        }
        return d
      }),
    )
}
test('Telapak kiri mengikuti paha atau memegang lutut tanpa menggeser tangan kanan', async () => {
  const at = await prayerRig()
  for (const seat of ['tasyahud', 'akhir']) {
    for (const cup of [false, true]) {
      const variant = withGrip(false, undefined, cup)
      const [r, l] = at(seat, 1, 'sujud', variant)
      const distance = clothDistance(l)
      const hand = handParts.map((n) => l.part(n))
      assert.equal(l.cup, +cup)
      assert.equal(l.thigh, +!cup)
      assert.ok(l.normal.y < -0.8 && l.fingers.z > 0.82)
      assert.ok(l.wrist.z < l.kneePos.z - (cup ? 0.09 : 0.32))
      const tip = l.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303))
      const middle = l.palm.getObjectByName('Tengah_sendi_0').getWorldPosition(v())
      const reach = tip.z - l.kneePos.z
      assert.ok(cup ? reach > 0.08 : reach < -0.02)
      const bend = tip.clone().sub(middle).angleTo(l.fingers)
      assert.ok(cup ? bend > 0.57 : bend < 0.28)
      const gaps = hand.map(distance)
      assert.ok(
        gaps.every((x) => x > -0.0015 && x < 0.007),
        'Jarak kain ' + seat + ' ' + cup + ' ' + gaps,
      )
      assert.ok(gaps[0] < 0.001 && gaps[3] < 0.003)
      const anchored = (next) => {
        for (const [j, name] of handParts.entries()) {
          const vs = next.part(name)
          for (let k = 0; k < vs.length; k += 12) near(vs[k].distanceTo(hand[j][k]), 0, 1e-6)
        }
      }
      for (const clench of [true, false]) {
        for (const p of [finger.seated, finger.ready, 0.738, 0.86, 1]) {
          const opt = 'illallah-move'
          const [right, left] = at(seat, p, 'sujud', withGrip(clench, opt, cup))
          anchored(left)
          const index = right.part('Telunjuk')
          const [other] = at(seat, p, 'sujud', withGrip(clench, opt, !cup))
          other.part('Telunjuk').forEach((v, k) => near(v.distanceTo(index[k]), 0))
        }
        for (const timing of [undefined, 'after-salam'])
          for (const t of [0, 0.423, 0.79, 1])
            anchored(at('salam', t, seat, withGrip(clench, timing, cup))[1])
        if (seat === 'tasyahud')
          for (const height of [undefined, 'ears']) {
            anchored(at('bangkit', 0, seat, withGrip(clench, height, cup))[1])
            const [, push] = at('bangkit', 0.32, seat, withGrip(clench, height, cup))
            near(push.cup + push.thigh, 0)
            assert.ok(Math.min(...push.part('Tangan').map((p) => p.y)) < 0.008)
          }
      }
      near(r.point, 1)
    }
  }
})
test('Kedua lengan menjaga panjang dan batas pergelangan dari sujud hingga bangkit dan salam', () => {
  for (const variant of [
    undefined,
    'cup',
    'right-knee',
    'cup-right-knee-fist',
    'right-knee-after-salam',
  ])
    for (const [motion, prev, finish] of [
      ['tasyahud', 'sujud', 0.49],
      ['akhir', 'sujud', 0.49],
      ['bangkit', 'tasyahud', 0.35],
      ['salam', 'tasyahud', 1],
      ['salam', 'akhir', 1],
    ]) {
      for (const side of [0, 1]) {
        let last
        const n = Math.ceil(finish * 520)
        for (let i = 0; i <= n; i++) {
          const arm = pose(motion, (i / n) * finish, prev, 0, variant).arm[side]
          near(arm.shoulder.distanceTo(arm.elbow), ukuran.lengan)
          near(arm.elbow.distanceTo(arm.wrist), ukuran.hasta)
          assert.ok(v(1).applyQuaternion(arm.q).angleTo(arm.wrist.clone().sub(arm.elbow)) < 1.26)
          if (last) {
            assert.ok(last.wrist.distanceTo(arm.wrist) < 0.045)
            assert.ok(last.q.angleTo(arm.q) < 0.115)
          }
          last = arm
        }
      }
    }
})
test('Tepi tangan kanan menyentuh paha atau lutut, telunjuk bebas dan tangan kiri tidak bergeser', async () => {
  const at = await prayerRig()
  for (const seat of ['tasyahud', 'akhir'])
    for (const knee of [false, true])
      for (const clench of [false, true]) {
        const vr = withGrip(clench, 'move', true, knee)
        const [r, l] = at(seat, 1, 'sujud', vr)
        const dist = clothDistance(r)
        const contact = handParts.map((name) => dist(r.part(name)))
        assert.ok(
          contact.every((d) => d > -0.0015),
          seat + ' ' + vr + ' ' + contact,
        )
        assert.ok(contact[0] < 0.005 && contact[5] < 0.002)
        assert.ok(contact[2] > 0.009)
        const offset = r.wrist.z - r.kneePos.z
        assert.ok(knee ? offset > -0.13 && offset < -0.075 : offset < -0.3 && offset > -0.36)
        const axis = r.wrist.clone().sub(r.elbow)
        assert.ok(axis.angleTo(r.fingers) < 0.74)
        const index = r.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
        assert.ok(knee ? index.z > r.kneePos.z + 0.14 : index.z < r.kneePos.z - 0.025)
        for (const p of [finger.ready, 0.562, 0.86, 1]) {
          const [right, left] = at(seat, p, 'sujud', vr)
          near(right.wrist.distanceTo(r.wrist), 0)
          near(right.q.angleTo(r.q), 0)
          near(left.wrist.distanceTo(l.wrist), 0)
          const [other, opposite] = at(seat, p, 'sujud', withGrip(clench, 'move', true, !knee))
          near(opposite.q.angleTo(left.q), 0)
          near(opposite.wrist.distanceTo(left.wrist), 0)
          assert.ok(Math.abs(right.wrist.z - other.wrist.z) > 0.2)
        }
        for (const p of [finger.seated, 0, 0.35, 0.8, 1]) {
          const [h] = p === finger.seated ? at(seat, p, 'sujud', vr) : at('salam', p, seat, vr)
          const dz = h.wrist.z - h.kneePos.z
          assert.ok(knee ? dz > -0.14 && dz < -0.07 : dz < -0.3 && dz > -0.4)
          assert.ok(Math.abs(clothDistance(h)(h.part('Tangan'))) < 0.005)
        }
      }
})
test('Telunjuk kanan terangkat saat tasyahud, jari tengah dan ibu jari bertemu. Tangan kiri terbuka', async () => {
  const at = await prayerRig()
  for (const m of ['tasyahud', 'akhir']) {
    for (const t of [0.82, 0.89, 0.95, 1]) {
      const [r, l] = at(m, t, 'sujud')
      const tip = r.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.0439))
      assert.ok(tip.z > r.wrist.z + 0.25 && tip.y > r.wrist.y + 0.038)
      assert.ok(gap(r.part('Ibu_jari', 0.12), r.part('Tengah')) < 0.008)
      assert.ok(gap(l.part('Ibu_jari', 0.12), l.part('Tengah')) > 0.025)
      assert.ok(l.fingers.z > 0.8 && l.normal.y < -0.8)
      for (const a of [r, l]) {
        const leg = a.trouser()
        assert.ok(gap(a.part('Tangan'), leg) < 0.025)
        assert.ok(gap(a.part(a === r ? 'Kelingking' : 'Manis'), leg) < 0.018)
      }
    }
  }
})
test('Mengubah letak kanan di antara dua sujud menjaga lengan kiri, tekukan pergelangan dan tumpuan untuk sujud kedua', async () => {
  const at = await prayerRig()
  for (const [knees, left] of [
    [false, 'thigh'],
    [true, 'follow'],
    [true, 'cup'],
  ])
    for (const right of ['thigh', 'knee']) {
      const onKnee = right === 'knee'
      const variant = betweenVariant(knees, false, false, false, left, right)
      const [r] = at('duduk', 0.805, 'sujud', variant)
      const cloth = clothDistance(r)
      const gaps = handParts.map((n) => cloth(r.part(n)))
      assert.ok(
        gaps.every((g) => g > -0.001 && g < 0.007),
        right + ' ' + gaps,
      )
      const ray = r.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303))
      const reach = ray.z - r.kneePos.z
      assert.ok(onKnee ? reach > 0.08 : reach > -0.025 && reach < 0)
      assert.ok(!r.cup && r.fingers.z > 0.82 && r.normal.y < -0.8)
      assert.ok(r.fingers.angleTo(r.wrist.clone().sub(r.elbow)) < 0.5)
      for (const [point, move, ring] of [
        [false, false, false],
        [true, false, false],
        [true, true, true],
      ]) {
        const entry = betweenVariant(knees, point, move, ring, left, right)
        const exit = betweenVariant(knees, point, false, ring, left, right)
        const timing = move ? repeatedDua : dua
        const [opening] = at('sujud', point ? dua.open : 0, 'duduk', exit)
        near(opening.wrist.distanceTo(r.wrist), 0)
        const [support] = at('sujud', point ? 0.647 : 0.569, 'duduk', exit)
        for (const name of handParts)
          assert.ok(Math.min(...support.part(name).map((p) => p.y)) < 0.012, name)
        for (const [m, prev, opt, seconds] of [
          ['duduk', 'sujud', entry, point ? timing.seconds : 4.6],
          ['sujud', 'duduk', exit, point ? 6.1 : 5],
        ]) {
          const opposite = betweenVariant(
            knees,
            point,
            m === 'duduk' && move,
            ring,
            left,
            onKnee ? 'thigh' : 'knee',
          )
          const frames = Math.ceil(seconds * 60)
          for (let j = 0; j <= frames; j++) {
            const [arm, fixed] = pose(m, j / frames, prev, 0, opt).arm
            const other = pose(m, j / frames, prev, 0, opposite).arm[1]
            for (const key of ['wrist', 'elbow', 'shoulder']) near(other[key].distanceTo(fixed[key]), 0)
            near(other.q.angleTo(fixed.q), 0, 1e-6)
            near(arm.elbow.distanceTo(arm.shoulder), ukuran.lengan)
            near(arm.elbow.distanceTo(arm.wrist), ukuran.hasta)
            assert.ok(v(1).applyQuaternion(arm.q).angleTo(arm.wrist.clone().sub(arm.elbow)) < 1.26)
          }
        }
      }
    }
})
test('Tangan kiri mengikuti paha atau melengkung di lutut saat duduk antara dua sujud, terpisah dari isyarat kanan', async () => {
  const at = await prayerRig()
  for (const knee of [false, true])
    for (const left of ['thigh', 'cup']) {
      const cup = left === 'cup'
      const variant = betweenVariant(knee, false, false, false, left)
      const [, rest] = at('duduk', 1, 'sujud', variant)
      const distance = clothDistance(rest)
      const palm = handParts.map((name) => rest.part(name))
      const gaps = palm.map(distance)
      assert.ok(
        gaps.every((d) => d > -0.0015 && d < 0.007),
        'Jarak kain ' + left + ' ' + gaps,
      )
      assert.ok(rest.normal.y < -0.8 && rest.fingers.z > 0.82)
      const tip = rest.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303))
      const joint = rest.palm.getObjectByName('Tengah_sendi_0').getWorldPosition(v())
      const reach = tip.z - rest.kneePos.z
      const bend = tip.clone().sub(joint).angleTo(rest.fingers)
      assert.ok(cup ? reach > 0.08 && bend > 0.57 : reach > -0.025 && reach < 0 && bend < 0.28)
      for (const [point, move, ring] of [
        [false, false, false],
        [true, false, false],
        [true, true, true],
      ]) {
        const sit = betweenVariant(knee, point, move, ring, left)
        const down = betweenVariant(knee, point, false, ring, left)
        for (const [m, p, prev, opt] of [
          ['duduk', point ? (move ? repeatedDua : dua).seated : 0.805, 'sujud', sit],
          ['duduk', point ? repeatedDua.relax : 0.9, 'sujud', sit],
          ['duduk', 1, 'sujud', sit],
          ['sujud', point ? dua.open : 0, 'duduk', down],
        ]) {
          const [, hand] = at(m, p, prev, opt)
          for (const [j, name] of handParts.entries()) {
            const vs = hand.part(name)
            for (let k = 0; k < vs.length; k += 12) near(vs[k].distanceTo(palm[j][k]), 0, 1e-6)
          }
        }
        for (const [m, prev, opt, seconds] of [
          ['duduk', 'sujud', sit, point ? (move ? repeatedDua : dua).seconds : 4.6],
          ['sujud', 'duduk', down, point ? 6.1 : 5],
        ]) {
          const ref = betweenVariant(knee, point, m === 'duduk' && move, ring)
          const n = Math.ceil(seconds * 60)
          for (let i = 0; i <= n; i++) {
            const [r, l] = pose(m, i / n, prev, 0, opt).arm
            const [original] = pose(m, i / n, prev, 0, ref).arm
            near(r.wrist.distanceTo(original.wrist), 0)
            near(r.q.angleTo(original.q), 0, 1e-6)
            near(l.shoulder.distanceTo(l.elbow), ukuran.lengan)
            near(l.elbow.distanceTo(l.wrist), ukuran.hasta)
            assert.ok(v(1).applyQuaternion(l.q).angleTo(l.wrist.clone().sub(l.elbow)) < 1.26)
          }
        }
        const [, support] = at('sujud', point ? 0.647 : 0.569, 'duduk', down)
        assert.ok(!support.cup && !support.thigh)
        for (const name of handParts)
          assert.ok(Math.min(...support.part(name).map((v) => v.y)) < 0.012, name)
      }
    }
})
test('Di antara dua sujud kedua telapak terbuka di kain, ujung jari mengikuti letak paha atau lutut', async () => {
  const at = await prayerRig()
  for (const knee of [false, true]) {
    const variant = knee ? 'both-knees' : undefined
    for (const a of at('duduk', 0.916, 'sujud', variant)) {
      assert.ok(!a.point && !a.cup && !a.clench)
      assert.ok(a.normal.y < -0.8 && a.fingers.z > 0.82)
      const wristAngle = a.fingers.angleTo(a.wrist.clone().sub(a.elbow))
      const elbowAngle = a.elbow.clone().sub(a.shoulder).angleTo(a.wrist.clone().sub(a.elbow))
      assert.ok(wristAngle < 0.5 && elbowAngle > 0.65 && elbowAngle < 1.35)
      const tip = a.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303))
      const start = a.palm.getObjectByName('Tengah_sendi_0').getWorldPosition(v())
      assert.ok(tip.clone().sub(start).angleTo(a.fingers) < 0.43)
      const reach = tip.z - a.kneePos.z
      assert.ok(knee ? reach > 0.08 : reach > -0.025 && reach < 0)
      if (!knee) {
        assert.ok(wristAngle < 0.25)
        const support = a.kneePos.z - a.wrist.z
        assert.ok(support > 0.26 && support < 0.3)
      }
      const distance = clothDistance(a)
      const gaps = handParts.map((name) => distance(a.part(name)))
      assert.ok(
        gaps.every((g) => g > -0.001 && g < 0.007),
        'Jarak tiap bagian tangan ke kain ' + gaps,
      )
      assert.ok(gaps[0] < 0.001 && gaps[3] < 0.003)
    }
    for (const [m, prev, p] of [
      ['duduk', 'sujud', 0.749],
      ['sujud', 'duduk', 0.064],
    ]) {
      for (const a of at(m, p, prev, variant)) {
        const distance = clothDistance(a)
        for (const name of handParts) assert.ok(distance(a.part(name)) > -0.001, name)
      }
    }
  }
})
test('Sujud pertama, dua pilihan duduk dan sujud kedua menyambung tanpa lompatan kedua tangan', () => {
  const joined = (a, b) => {
    for (const [i, arm] of a.arm.entries()) {
      for (const key of ['wrist', 'elbow', 'shoulder']) near(arm[key].distanceTo(b.arm[i][key]), 0, 1e-5)
      near(arm.q.angleTo(b.arm[i].q), 0, 1e-6)
      for (const key of ['point', 'lap', 'cup', 'thigh', 'curl', 'spread', 'flat'])
        near(arm[key], b.arm[i][key])
    }
  }
  for (const variant of [undefined, 'both-knees']) {
    const sit = (t) => pose('duduk', t, 'sujud', 0, variant)
    const down = (t) => pose('sujud', t, 'duduk', 0, variant)
    for (const first of [undefined, 'knees', 'fold', 'fold-knees'])
      joined(pose('sujud', 1, 'itidal', 0, first), sit(0))
    joined(sit(1), down(0))
    joined(down(1), pose('tasyahud', 0, 'sujud'))
    joined(down(1), pose('bangkit', 0, 'sujud'))
    for (let j = 0; j <= 100; j++) {
      const a = sit(j / 100)
      for (const [i, arm] of a.arm.entries()) {
        assert.ok(!arm.point && !arm.cup && !arm.clench)
        if (j <= 25) near(arm.wrist.distanceTo(sit(0).arm[i].wrist), 0)
        if (j >= 81) near(arm.wrist.distanceTo(sit(1).arm[i].wrist), 0)
      }
    }
  }
})
test('Isyarat di antara dua sujud hanya mengangkat telunjuk kanan. Kedua telapak terbuka sebelum kembali menumpu', async () => {
  const at = await prayerRig()
  const tip = (h) => h.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
  const ends = (h) => [
    h.wrist,
    tip(h),
    h.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303)),
  ]
  const same = (a, b) => a.forEach((p, i) => near(p.distanceTo(b[i]), 0, 1e-6))
  for (const variant of ['between-point', 'both-knees-point']) {
    const sit = (t) => at('duduk', t, 'sujud', variant)
    const down = (t) => at('sujud', t, 'duduk', variant)
    const open = sit(dua.seated).map(ends)
    const [ready] = sit(dua.ready)
    const low = tip(ready)
    const [r, l] = sit(0.916)
    const raised = ends(r)
    assert.ok(r.point === 1 && r.clench && !l.point && !l.clench)
    assert.ok(
      raised[1].y > low.y + 0.035 && raised[1].y > r.wrist.y + 0.075 && raised[1].z > r.wrist.z + 0.25,
    )
    assert.ok(raised[1].y > raised[2].y + 0.085)
    const gaps = handParts.map((n) => clothDistance(r)(r.part(n)))
    assert.ok(gaps[0] < 0.005 && Math.min(...gaps) > -0.0015, 'Jarak kain ' + gaps)
    for (let j = 0; j <= 20; j++) {
      const t = j / 20
      const [held, other] = sit(dua.ready + (1 - dua.ready) * t)
      same(ends(other), open[1])
      near(held.wrist.distanceTo(r.wrist), 0)
      near(held.q.angleTo(r.q), 0, 1e-6)
      const lifted = tip(held)
      assert.ok(lifted.y >= low.y - 1e-6 && lifted.y <= raised[1].y + 1e-6)
      const [release, left] = down(dua.open * t)
      same(ends(left), open[1])
      if (t === 0) same(ends(release), raised)
      if (t === 1) same(ends(release), open[0])
    }
    near(tip(down(dua.lowered)[0]).distanceTo(low), 0)
    for (const a of down(0.647)) {
      assert.ok(!a.point && !a.clench && a.normal.y < -0.975)
      assert.ok(lowY(a.part('Tangan')) < 0.009)
    }
    for (const [m, prev, seconds] of [
      ['duduk', 'sujud', 6.6],
      ['sujud', 'duduk', 6.1],
    ]) {
      let previous
      for (let j = 0; j <= seconds * 60; j++) {
        const a = pose(m, j / (seconds * 60), prev, 0, variant).arm[0]
        near(a.elbow.distanceTo(a.shoulder), ukuran.lengan)
        near(a.wrist.distanceTo(a.elbow), ukuran.hasta)
        if (previous)
          assert.ok(a.q.angleTo(previous.q) < 0.1 && a.wrist.distanceTo(previous.wrist) < 0.045)
        previous = a
      }
    }
  }
})
test('Gerakan saat mengulang doa hanya menekuk telunjuk kanan, dengan tumpuan stabil hingga kedua telapak dibuka', async () => {
  const at = await prayerRig()
  const { seated, ready, raised, relax, again, seconds, scale } = repeatedDua
  const tip = (h) => h.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
  const anchors = ([r, l]) => [
    r.wrist,
    l.wrist,
    tip(l),
    ...[r, l].flatMap((h) => [
      h.palm.getObjectByName('Ibu_jari_sendi_1').localToWorld(v(0, 0.071)),
      h.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303)),
    ]),
  ]
  for (const knee of [false, true]) {
    const still = betweenVariant(knee, true),
      pulse = betweenVariant(knee, true, true)
    const sit = (t, variant = pulse) => at('duduk', t, 'sujud', variant)
    const down = (t) => at('sujud', t, 'duduk', still)
    const flat = tip(sit(seated)[0])
    const low = tip(sit(ready)[0])
    const high = tip(sit(raised)[0])
    const dip = tip(sit(relax)[0])
    const start = sit(ready)
    const fixed = anchors(start)
    assert.ok(high.y > dip.y + 0.014 && dip.y > low.y + 0.008)
    near(tip(sit(again)[0]).distanceTo(high), 0)
    near(tip(sit(0.88, still)[0]).distanceTo(high), 0)
    near(tip(sit(1)[0]).distanceTo(tip(down(0)[0])), 0)
    near(tip(down(dua.lowered)[0]).distanceTo(low), 0)
    near(tip(down(dua.open)[0]).distanceTo(flat), 0)
    for (const t of [0, seated, ready, raised]) {
      const p = tip(sit(t)[0])
      near(tip(sit(t / scale, still)[0]).distanceTo(p), 0, 1e-6)
    }
    let prev = high
    for (let i = Math.ceil(raised * seconds * 60); i <= seconds * 60; i++) {
      const t = i / (seconds * 60)
      const hands = sit(t)
      anchors(hands).forEach((p, j) => near(p.distanceTo(fixed[j]), 0, 1e-6))
      // Breathing moves the shoulders and the elbows, while the wrists stay anchored.
      hands.forEach((a, j) => {
        near(a.elbow.distanceTo(a.shoulder), ukuran.lengan)
        near(a.wrist.distanceTo(a.elbow), ukuran.hasta)
        const breath = a.shoulder.distanceTo(start[j].shoulder)
        assert.ok(a.elbow.distanceTo(start[j].elbow) <= 1.6 * breath + 1e-6)
      })
      const current = tip(hands[0])
      assert.ok(
        current.distanceTo(prev) < 0.003 && current.y >= dip.y - 1e-6 && current.y <= high.y + 1e-6,
      )
      if (t < relax) assert.ok(current.y <= prev.y + 1e-6)
      else if (t > relax + 1 / (seconds * 60)) assert.ok(current.y >= prev.y - 1e-6)
      prev = current
    }
  }
})
test('Di antara dua sujud, periksa sentuhan ibu jari, lipatan jari tengah, tumpuan, dan sambungan ke sujud kedua', async () => {
  const at = await prayerRig()
  const points = (h) => [
    h.wrist,
    h.palm.getObjectByName('Ibu_jari_sendi_1').localToWorld(v(0, 0.071)),
    h.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303)),
    h.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303)),
  ]
  const same = (a, b) => a.forEach((p, i) => near(p.distanceTo(b[i]), 0, 1e-6))
  for (const knee of [false, true])
    for (const move of [false, true])
      for (const ring of [false, true]) {
        const timing = move ? repeatedDua : dua
        const sit = (t) => at('duduk', t, 'sujud', betweenVariant(knee, true, move, ring))
        const down = (t) => at('sujud', t, 'duduk', betweenVariant(knee, true, false, ring))
        const open = sit(timing.seated).map(points)
        const ready = sit(timing.ready).map(points)
        let last = open[0]
        for (let i = 1; i <= 45; i++) {
          const t = timing.seated + ((timing.ready - timing.seated) * i) / 45
          const next = sit(t).map(points)
          next[0].forEach((p, j) => assert.ok(p.distanceTo(last[j]) < 0.03))
          same(next[1], open[1])
          last = next[0]
        }
        for (const t of [timing.ready, timing.raised, repeatedDua.relax, timing.held, 1]) {
          const [r, l] = sit(t)
          assert.equal(!!r.clench, !ring)
          assert.ok(!l.clench && !l.point)
          same(points(l), open[1])
          const ends = points(r)
          same(ends.slice(0, 3), ready[0])
          const distance = ends[1].distanceTo(ends[2])
          assert.ok(ring ? distance < 0.014 : distance > 0.075)
          const palmGap = gap(r.part('Tengah', 0.125), r.part('Tangan'))
          assert.ok(ring ? palmGap > 0.037 : palmGap < 0.014)
          assert.ok(gap(r.part('Ibu_jari', 0.12), r.part('Tengah', ring ? 0.125 : 0.048)) < 0.007)
          assert.ok(gap(r.part('Telunjuk', 0.08), r.part('Ibu_jari')) > 0.009)
          if (t === 1) {
            const distanceToCloth = clothDistance(r)
            const gaps = handParts.map((n) => distanceToCloth(r.part(n)))
            assert.ok(gaps[0] < 0.005 && Math.min(...gaps) > -0.0015, 'Kain ' + gaps)
            same(points(down(0)[0]), ends)
          }
        }
        same(points(down(dua.lowered)[0]), ready[0])
        for (let i = 0; i <= 45; i++) {
          const [r, l] = down(dua.lowered + ((dua.open - dua.lowered) * i) / 45)
          const next = points(r)
          next.forEach((p, j) => assert.ok(p.distanceTo(last[j]) < 0.03))
          same(points(l), open[1])
          last = next
        }
        same(last, open[0])
        for (const h of down(0.647)) assert.ok(!h.point && !h.clench && h.normal.y < -0.975)
      }
})
test('Lingkaran bertemu di ujung jari, genggaman mendekatkan jari tengah ke telapak. Keduanya menyambung hingga lepas', async () => {
  const at = await prayerRig()
  const ends = (hand) => [
    hand.palm.getObjectByName('Ibu_jari_sendi_1').localToWorld(v(0, 0.071)),
    hand.palm.getObjectByName('Tengah_sendi_2').localToWorld(v(0, 0.161 * 0.303)),
    hand.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303)),
  ]
  const same = (a, b) => a.forEach((pt, i) => near(pt.distanceTo(b[i]), 0, 1e-6))
  for (const seat of ['tasyahud', 'akhir'])
    for (const knee of [false, true]) {
      const open = at(seat, finger.seated, 'sujud', withGrip(false, undefined, false, knee)).map(ends)
      for (const clench of [false, true]) {
        const variant = withGrip(clench, 'illallah-move', false, knee)
        const start = at(seat, finger.seated, 'sujud', variant)
        start.forEach((h, i) => same(ends(h), open[i]))
        let previous = open[0]
        for (let i = 1; i <= 48; i++) {
          const t = finger.seated + ((finger.ready - finger.seated) * i) / 48
          const [r] = at(seat, t, 'sujud', variant)
          const next = ends(r)
          next.forEach((pt, k) => assert.ok(pt.distanceTo(previous[k]) < 0.029))
          previous = next
        }
        for (const t of [finger.ready, 0.738, 0.783, finger.secondDip, 1]) {
          const [r, l] = at(seat, t, 'sujud', variant)
          same(ends(l), open[1])
          same(ends(r).slice(0, 2), previous)
          const [thumb, middle] = ends(r)
          const palmGap = gap(r.part('Tengah', 0.125), r.part('Tangan'))
          assert.ok(clench ? palmGap < 0.014 : palmGap > 0.037)
          assert.ok(clench ? thumb.distanceTo(middle) > 0.075 : thumb.distanceTo(middle) < 0.014)
          assert.ok(gap(r.part('Ibu_jari', 0.12), r.part('Tengah', clench ? 0.048 : 0.125)) < 0.007)
          assert.ok(gap(r.part('Telunjuk', 0.08), r.part('Ibu_jari')) > 0.009)
        }
        const held = ends(at(seat, 1, 'sujud', variant)[0])
        for (const [next, option, from, to] of [
          ['salam', undefined, 0, finger.beforeSalam],
          ['salam', 'after-salam', finger.afterSalam, 1],
          ...(seat === 'tasyahud'
            ? [
                ['bangkit', undefined, 0, finger.beforeRise],
                ['bangkit', 'ears', 0, finger.beforeRise],
              ]
            : []),
        ]) {
          const exit = withGrip(clench, option, false, knee)
          same(ends(at(next, 0, seat, exit)[0]), held)
          same(ends(at(next, from, seat, exit)[0]), held)
          // When rising, the open hand has already moved toward the mat.
          const end = at(next, to, seat, exit)[0]
          near(end.point, 0)
          same(
            ends(end),
            next === 'bangkit'
              ? ends(at(next, to, seat, withGrip(false, option, false, knee))[0])
              : open[0],
          )
        }
      }
    }
})
test('Telunjuk menunggu lafaz pilihan, terangkat melalui tiga ruas, lalu bergerak atau tetap tenang', async () => {
  const at = await prayerRig()
  for (const m of ['tasyahud', 'akhir'])
    for (const variant of [undefined, 'move', 'illallah', 'illallah-move'].flatMap((v) => [
      v,
      withGrip(true, v),
      withGrip(false, v, false, true),
      withGrip(true, v, false, true),
    ])) {
      const start = liftStart(variant)
      const point = (p) => {
        const [r, l] = at(m, p, 'sujud', variant)
        const joints = [0, 1, 2].map((i) =>
          r.palm.getObjectByName('Telunjuk_sendi_' + i).getWorldPosition(v()),
        )
        const tip = r.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
        const left = l.palm.getObjectByName('Telunjuk_sendi_2').localToWorld(v(0, 0.145 * 0.303))
        return { tip, joints, left, r }
      }
      const waiting = point(finger.ready),
        up = point(start + finger.lift)
      assert.ok(up.tip.y - waiting.tip.y > 0.09)
      near(point(start).tip.distanceTo(waiting.tip), 0)
      let last
      for (let i = 0; i <= 140; i++) {
        const p = finger.ready + ((1 - finger.ready) * i) / 140
        const { tip, joints, left, r } = point(p)
        near(left.distanceTo(waiting.left), 0)
        near(r.wrist.distanceTo(up.r.wrist), 0)
        near(r.q.angleTo(up.r.q), 0)
        near(joints[0].distanceTo(up.joints[0]), 0)
        for (let j = 0; j < 3; j++)
          near(joints[j].distanceTo(joints[j + 1] ?? tip), [0.421, 0.276, 0.303][j] * 0.145, 1e-5)
        if (last) assert.ok(tip.distanceTo(last) < 0.029)
        last = tip
        if (p < start) near(tip.distanceTo(waiting.tip), 0)
        if (p >= start + finger.lift) {
          assert.ok(tip.z > r.wrist.z + 0.25)
          assert.equal(tip.z > r.kneePos.z, restsOnRightKnee(variant))
          if (!movingIndex(variant)) near(tip.distanceTo(up.tip), 0)
        }
        if (i % 10 === 0) {
          assert.ok(gap(r.part('Ibu_jari', 0.12), r.part('Tengah')) < 0.008)
          assert.ok(gap(r.part('Telunjuk', 0.08), r.part('Ibu_jari')) > 0.004)
        }
      }
      const excursion = up.tip.y - point(finger.secondDip).tip.y
      if (movingIndex(variant)) assert.ok(excursion > 0.02 && excursion < 0.038)
      else near(excursion, 0)
      near(up.tip.distanceTo(point(1).tip), 0)
    }
})
test('Telunjuk turun saat akan bangkit atau pada sisi salam yang dipilih, tanpa mengubah putaran kepala', () => {
  for (const prev of ['tasyahud', 'akhir']) {
    for (let i = 0; i <= 240; i++) {
      const p = i / 240
      const a = pose('salam', p, prev),
        b = pose('salam', p, prev, 0, 'after-salam')
      for (const k of ['turn', 'look', 'tilt']) near(a[k], b[k])
      if (p >= finger.beforeSalam) near(a.arm[0].point, 0)
      if (p <= finger.afterSalam) near(b.arm[0].point, 1)
      if (p === 1) near(b.arm[0].point, 0)
      if (p === 0) near(a.arm[0].point, 1)
    }
    for (const variant of ['illallah', 'move', 'illallah-move', undefined]) {
      const hand = pose(prev, 1, 'sujud', 0, variant).arm[0]
      for (const [to, v] of [
        ['salam'],
        ['salam', 'after-salam'],
        ...(prev === 'tasyahud' ? [['bangkit'], ['bangkit', 'ears']] : []),
      ]) {
        const next = pose(to, 0, prev, 0, v).arm[0]
        near(hand.point, next.point)
        near(hand.indexBend, next.indexBend)
        near(hand.wrist.distanceTo(next.wrist), 0)
        near(hand.q.angleTo(next.q), 0)
      }
    }
  }
  for (const variant of ['ears', undefined]) {
    const rise = (p) => pose('bangkit', p, 'tasyahud', 0, variant)
    near(rise(finger.beforeRise).arm[0].point, 0)
    near(rise(finger.beforeRise).leg[0].knee.y, rise(0).leg[0].knee.y)
  }
})

// Contact checks use world-space vertices of the same skinned meshes that
// Blender receives. The mat has its upper surface just below world Y = 0.
const lowY = (points) => Math.min(...points.map((p) => p.y))
async function feetRig() {
  const { scene, animate } = await fitTest(false)
  const parts = sides.map((side) => {
    const root = scene.getObjectByName('Kaki_' + side)
    const toes = root.getObjectByName('Jari_kaki')
    const heel = root.getObjectByName('Tumit_dan_mata_kaki')
    const cloth = scene.getObjectByName('Celana_' + side)
    return { root, toes, heel, cloth }
  })
  return (motion, time, prev, variant) => {
    const b = pose(motion, time, prev, 0, variant)
    animate(b, motion, -1, time)
    scene.updateMatrixWorld(true)
    return { b, parts, seat: scene.getObjectByName('Pinggang') }
  }
}
function planted({ root, toes, heel }) {
  const dir = v(0, 0, 1).transformDirection(toes.matrixWorld)
  assert.ok(dir.z > 0.999 && Math.abs(dir.y) < 0.002)
  assert.ok(root.localToWorld(v(0, 0, -0.07)).y > 0.36)
  assert.ok(lowY(surface(heel)) >= -0.001)
  const ps = surface(toes)
  // Five toe meshes, each followed by its nail.
  for (let t = 0; t < 5; t++) {
    const points = ps.slice((t * ps.length) / 5, ((t + 1) * ps.length) / 5)
    near(lowY(points), 0, 0.002)
    assert.ok(Math.max(...points.map((p) => p.z)) > ukuran.telapak + 0.049)
  }
}
test('Sujud pertama dan kedua menekuk pangkal jari kedua kaki ke arah kiblat. Tumit terangkat', async () => {
  const at = await feetRig()
  for (const prev of ['itidal', 'duduk'])
    for (const t of [0.89, 0.952, 1]) {
      const { parts } = at('sujud', t, prev)
      for (const foot of parts) {
        planted(foot)
        near(lowY(surface(foot.cloth)), 0, 0.003)
      }
    }
})
test('Iftirasy menumpu di tumit kiri dan menjaga kaki kanan tetap tegak', async () => {
  const at = await feetRig()
  for (const motion of ['duduk', 'tasyahud', 'salam']) {
    const {
      parts: [r, l],
      seat,
    } = at(motion, 1, motion === 'salam' ? 'tasyahud' : 'sujud')
    planted(r)
    assert.ok(v(0, 1, 0).transformDirection(l.root.matrixWorld).y < -0.78)
    near(lowY(surface(l.toes)), 0, 0.004)
    assert.ok(lowY(surface(seat)) > 0.21)
    // Cast from the heel toward the underside of the seat. Mesh vertices
    // alone can be far apart even when the actual surfaces touch.
    const ray = new Raycaster(),
      up = v(0, 1, 0)
    let distance = Infinity
    for (const pt of surface(l.heel)) {
      if (pt.y < 0.2) continue
      ray.set(pt.clone().addScaledVector(up, -0.1), up)
      const hit = ray.intersectObject(seat, false)[0]
      if (hit) distance = Math.min(distance, hit.distance - 0.1)
    }
    near(distance, 0, 0.002)
  }
})
test('Tawarruk menurunkan panggul kiri ke sajadah dan melewatkan kaki kiri di bawah betis kanan hingga salam', async () => {
  const at = await feetRig()
  for (const [motion, prev, t] of [
    ['akhir', 'sujud', 0.65],
    ['akhir', 'sujud', 1],
    ['salam', 'akhir', 0],
    ['salam', 'akhir', 0.5],
    ['salam', 'akhir', 1],
  ]) {
    const {
      parts: [r, l],
      b,
    } = at(motion, t, prev)
    planted(r)
    const hips = surface(l.cloth).filter((_, i) => l.cloth.geometry.attributes.position.getY(i) < 0.16)
    assert.ok(socket(b, 1).y < socket(b, -1).y - 0.12)
    near(lowY(hips), 0, 0.003)
    assert.ok(l.root.position.x > r.root.position.x)
    assert.ok(surface(l.toes).some((p) => p.x < r.root.position.x - 0.1))
    const instep = [...surface(l.toes), ...surface(l.heel)].filter(
      (p) => Math.abs(p.x - r.root.position.x) < 0.047,
    )
    // Compare points on the same vertical line. The lowest part of the
    // sloped calf lies farther forward than the highest part of the instep.
    const ray = new Raycaster(),
      up = v(0, 1, 0)
    assert.ok(instep.length > 0)
    for (const p of instep) {
      ray.set(v(p.x, -0.1, p.z), up)
      const hit = ray.intersectObject(r.cloth, false)[0]
      assert.ok(hit && hit.point.y > p.y)
    }
  }
})
test('Peralihan duduk dan bangkit menjaga telapak, lutut, kehalusan putaran pergelangan dan arah tungkai', async () => {
  const at = await feetRig()
  for (const { motion: m, prev, seconds, variant } of routes.values()) {
    if (!['sujud', 'duduk', 'tasyahud', 'akhir', 'bangkit'].includes(m)) continue
    let last, anchor
    for (let j = 0; j <= 60 * seconds; j++) {
      const { b, parts, seat } = at(m, j / (60 * seconds), prev, variant)
      const [r, l] = parts
      const q = l.root.quaternion
      if (last) assert.ok(q.angleTo(last) < 0.065, m + ' ' + j)
      last = q.clone()
      const shin = b.leg[1].knee
        .clone()
        .sub(l.root.position)
        .normalize()
        .applyQuaternion(q.clone().invert())
      assert.ok(Math.abs(shin.x) < 0.44 && shin.y > 0)
      const contact = r.toes.localToWorld(v())
      anchor ??= contact
      near(contact.distanceTo(anchor), 0)
      if (j % 3 !== 0) continue
      if (m === 'bangkit') {
        const local = seat.matrixWorld.clone().invert()
        for (const p of surface(l.heel))
          assert.ok(p.applyMatrix4(local).length() > 0.991, 'tumit kiri masuk panggul')
      }
      for (const [i, foot] of parts.entries()) {
        for (const mesh of [foot.toes, foot.heel, foot.cloth])
          assert.ok(lowY(surface(mesh)) >= -0.001, m + ' ' + j + ' ' + mesh.name)
        if (b.leg[i].knee.y < 0.1581) {
          const fabric = surface(foot.cloth).filter(
            (_, j) => Math.abs(foot.cloth.geometry.attributes.position.getY(j) - ukuran.paha) < 0.139,
          )
          near(lowY(fabric), 0, 0.004)
        }
      }
    }
  }
})

// Head motion and the original plain face are independent of the camera.
async function viewRig() {
  const { scene, animate } = await fitTest(false)
  const get = (name) => scene.getObjectByName(name)
  const head = get('Kepala')
  const face = get('Wajah_1')
  const at = (motion, t = 1, prev = 'tegak', variant) => {
    const b = pose(motion, t, prev, 0, variant)
    animate(b, motion, -1, t)
    scene.updateMatrixWorld(true)
    return { b, forward: head.getWorldDirection(v()), origin: head.getWorldPosition(v()) }
  }
  return { head, face, at, get }
}
test('Wajah polos tanpa geometri mata di beranda, wudhu, shalat dan seluruh berkas GLB', async () => {
  const eyes = /(^|_)(Mata_(kanan|kiri)|Kelopak|Pupil|Sklera|Iris|Alis|Arah_|Kilau_mata)/i
  let original
  for (const [home, wet] of [
    [true, false],
    [false, true],
    [false, false],
  ]) {
    const { scene } = await fitTest(home, wet)
    const cheek = scene.getObjectByName('Wajah_1').geometry.attributes.position.array
    original ??= cheek
    // The cap compresses the top of the scalp on the clothed model.
    // Only compare the exposed face below the cap on the wudhu model.
    assert.equal(cheek.length, original.length)
    if (!wet) assert.deepEqual(cheek, original)
    else
      for (let j = 0; j < cheek.length; j += 3)
        if (cheek[j + 1] < 0.562 && cheek[j + 2] > 0.25)
          for (let i = 0; i < 3; i++) near(cheek[j + i], original[j + i])
    scene.traverse((obj) => assert.doesNotMatch(obj.name, eyes))
  }
  for (const path of [
    'public/model/ikhwan.glb',
    'produksi/blender/Shalat.glb',
    'produksi/blender/Wudhu.glb',
    'produksi/blender/Salam-serambi.glb',
  ]) {
    const buffer = await readFile(new URL('../' + path, import.meta.url))
    const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + buffer.readUInt32LE(12)))
    for (const n of gltf.nodes) assert.doesNotMatch(n.name || '', eyes)
  }
})
test('Kepala selaras dengan punggung saat rukuk dan menunduk saat berdiri dan tasyahud', async () => {
  const { at, head, get } = await viewRig()
  for (const [m, p] of [
    ['ruku', 0.91],
    ['itidal', 0],
  ]) {
    at(m, p)
    const spine = v(0, 1).transformDirection(get('Dada').matrixWorld)
    assert.ok(spine.angleTo(v(0, 1).transformDirection(head.matrixWorld)) < 0.001)
    assert.ok(Math.abs(spine.y) < 0.03)
  }
  assert.ok(at('sedekap', 0.5).forward.y < 0)
  for (const m of ['akhir', 'tasyahud']) {
    const { forward } = at(m, 0.923, 'sujud')
    assert.ok(forward.x < -0.1 && forward.y < -0.25)
  }
})
test('Dahi dan hidung menempel, kopiah tetap di atas sajadah di seluruh jalur sujud', async () => {
  const { at, head, face } = await viewRig()
  for (const [prev, variant] of [['itidal'], ['duduk'], ['itidal', 'knees']]) {
    for (const t of [0.91, 0.952, 1]) {
      at('sujud', t, prev, variant)
      const min = (lo, hi) =>
        lowY(
          surface(face).filter((_, i) => {
            const y = face.geometry.attributes.position.getY(i)
            return y > lo && y < hi
          }),
        )
      near(min(0.35, 0.47), 0, 0.003)
      near(min(0.55, 0.644), 0, 0.003)
      head.traverse((o) => {
        if (o.isMesh && /Peci/.test(o.name)) assert.ok(lowY(surface(o)) > 0.008, o.name)
      })
    }
  }
})
test('Pada kedua jenis salam kepala beralih kanan lalu kiri tanpa memutar dada', async () => {
  const { at, get } = await viewRig()
  const { salamSide } = await import('../src/isyarat.ts')
  for (const prev of ['akhir', 'tasyahud']) {
    let last = at(prev)
    for (let i = 0; i <= 144; i++) {
      const p = i / 144,
        cur = at('salam', p, prev)
      near(get('Dada').getWorldDirection(v()).x, 0)
      assert.ok(cur.forward.angleTo(last.forward) < 0.067)
      const side = salamSide(p)
      if (side === 1) assert.ok(cur.forward.x < 0)
      if (side === 2) assert.ok(cur.forward.x > 0)
      if ((p >= 0.38 && p <= 0.46) || p >= 0.89) {
        const sign = p < 0.5 ? -1 : 1
        assert.ok(sign * cur.forward.x > 0.92 && Math.abs(cur.forward.y) < 0.14)
      }
      last = cur
    }
  }
})
test('Perpindahan kepala menyambung sepanjang shalat pada 24 bingkai per detik', async () => {
  const { at } = await viewRig()
  const seen = new Set()
  for (const list of lessons.slice(1)) {
    let prev, last
    for (const { motion, seconds, variant } of list) {
      const key = prev + '-' + motion + '-' + variant
      const frames = seen.has(key) ? 1 : Math.ceil(seconds * 24)
      for (let i = 0; i <= frames; i++) {
        const cur = at(motion, i / frames, prev, variant)
        if (last && (i === 0 || frames > 1)) {
          const max = i === 0 ? 0.0001 : 0.091
          assert.ok(cur.forward.angleTo(last.forward) < max, key + ' kepala ' + i)
          if (!i) near(cur.origin.distanceTo(last.origin), 0, 0.0001)
        }
        last = cur
      }
      seen.add(key)
      prev = motion
    }
  }
})

test('Peralihan sujud dan bangkit menekuk siku bertahap tanpa mengunci lengan', () => {
  // These bounds are regression limits for this rig at normal playback speed.
  // They are independent of the timing of the child's own prayer.
  const hz = 120
  for (const { motion, prev, variant, seconds } of routes.values()) {
    const down = motion === 'sujud' && prev === 'itidal'
    if (!down && motion !== 'bangkit') continue
    const third = prev === 'tasyahud'
    const n = Math.round(hz * seconds)
    let last
    for (let i = 0; i <= n; i++) {
      const p = i / n
      const b = pose(motion, p, prev, i / hz, variant)
      const label = [motion, prev, variant, i].join(' ')
      const angles = b.arm.map(({ shoulder, elbow, wrist, q }, j) => {
        const angle = elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow))
        assert.ok(angle > 0.27, label + ' siku terlalu lurus')
        if (last) {
          const speed = Math.abs(angle - last.angles[j]) * hz
          if (down || variant === 'direct') assert.ok(speed < 2.6, label + ' siku menyentak')
          if (third && p <= 0.18)
            assert.ok(wrist.distanceTo(last.b.arm[j].wrist) * hz < 2.12, label + ' lepas paha')
          // In the middle of lifting off the mat, the wrist should turn
          // continuously even as it passes intermediate position keys.
          const release = third ? p > 0.432 && p < 0.49 : p > 0.685 && p < 0.725
          if (!down && variant !== 'direct' && release) {
            const turn = q.angleTo(last.b.arm[j].q) * hz
            assert.ok(turn > 0.5 && turn < 2.2, label + ' putaran pergelangan saat lepas tumpuan')
          }
        }
        return angle
      })
      last = { b, angles }
    }
  }
})

test('Duduk istirahat tidak memasukkan jari ke paha, kedua tangan bebas saat kembali bersedekap', async () => {
  const { scene, animate } = await fitTest(false)
  const capture = (name) => {
    const parts = []
    scene.getObjectByName(name).traverse((o) => {
      if (o.isMesh) parts.push(sweep(o))
    })
    assert.ok(parts.length, name)
    return () => parts.flatMap((take) => take())
  }
  const hz = 96
  for (const [prev, variant, seconds, from, to, rest] of [
    ['sujud', undefined, 7.8, 0.25, 0.446, true],
    ['sujud', undefined, 7.8, 0.852, 1, false],
    ['sujud', 'direct', 5.8, 0.852, 1, false],
    ['tasyahud', undefined, 5.7, 0.852, 1, false],
    ['tasyahud', 'ears', 5.7, 0.852, 1, false],
  ]) {
    const palms = sides.map((side) => capture('Telapak_' + side))
    const fabric = sides.map((side) => capture((rest ? 'Celana_' : 'Lengan_') + side))
    const n = Math.round(seconds * hz)
    for (let i = Math.floor(from * n); i <= Math.ceil(to * n); i++) {
      const p = i / n
      const b = pose('bangkit', p, prev, i / hz, variant)
      animate(b, 'bangkit', -1, p)
      scene.updateMatrixWorld(true)
      scene.traverse((o) => o.skeleton?.update())
      const label = [prev, variant, i].join(' ')
      const [right, left] = palms.map((f) => f())
      const [a, bCloth] = fabric.map((f) => f())
      if (rest) {
        for (const [hand, thigh] of [
          [right, a],
          [left, bCloth],
        ]) {
          assert.ok(!sweptContact(hand, thigh, 0.0003), label + ' jari dan paha')
          if (p >= 0.316 && p <= 0.392)
            assert.ok(sweptContact(hand, thigh, 0.013), label + ' tangan melayang')
        }
      } else {
        assert.ok(!sweptContact(right, left, 0.0003), label + ' tangan')
        assert.ok(!sweptContact(left, a, 0.0003), label + ' telapak kiri')
        // The right hand rests on the left cuff only at the end of this arc.
        if (p < 0.96) assert.ok(!sweptContact(right, bCloth, 0.0003), label + ' telapak kanan')
      }
    }
  }
})

test('Turun dari i’tidal menumpukan tangan lebih dulu, lalu lutut, baru wajah. Sujud kedua berawal dari duduk', async () => {
  const { at, face } = await viewRig()
  for (const prev of ['itidal', 'duduk']) {
    const hits = {}
    for (let j = 0; j <= 120; j++) {
      const t = j / 120
      const { b } = at('sujud', t, prev)
      if (b.arm.every((a) => a.flat > 0.9999)) hits.palms ??= t
      if (b.leg.every((l) => l.knee.y < 0.15801)) hits.knees ??= t
      if (lowY(surface(face)) < 0.005) hits.face ??= t
      if (prev === 'duduk') b.leg.forEach((l) => near(l.knee.y, 0.158))
    }
    if (prev === 'itidal') {
      assert.ok(hits.palms > 0.5 && hits.palms < hits.knees && hits.knees < hits.face)
    } else {
      assert.equal(hits.knees, 0)
      assert.ok(hits.palms > 0.45 && hits.palms < hits.face)
    }
    assert.ok(hits.face < 0.93)
  }
})

test('Jari dan lengan baju tidak menembus alas. Telapak stabil selama fase tumpuan setiap pilihan', async () => {
  const at = await prayerRig()
  for (const { prev, motion, seconds, variant } of routes.values()) {
    if (!['sujud', 'duduk', 'akhir', 'tasyahud', 'bangkit'].includes(motion)) continue
    const [begin, end] =
      variant === 'direct'
        ? [0, 0.199]
        : variant === 'knees' || variant === 'fold-knees'
          ? [0.706, 1]
          : motion === 'bangkit'
            ? prev === 'sujud'
              ? [0.506, 0.66]
              : [0.195, 0.405]
            : motion === 'sujud'
              ? [prev === 'duduk' ? 0.535 : 0.566, 1]
              : [1, 0]
    const fixed = []
    let down = false,
      up = false
    for (let i = 0; i <= seconds * 30; i++) {
      const t = i / (seconds * 30)
      for (const [j, a] of at(motion, t, prev, variant).entries()) {
        const label = [prev, motion, t, j].join(' ')
        if (a.wrist.y > 0.56 && a.elbow.y > 0.3) continue
        assert.ok(lowY(a.sleeve()) >= -0.001, label)
        const skin = handParts.map((n) => lowY(a.part(n)))
        assert.ok(Math.min(...skin) >= -0.001, label)
        if (t < begin || t > end) continue
        assert.ok(Math.max(...skin) < 0.011, label)
        // Compare actual palm vertices, not the desired wrist target.
        const ps = a.part('Tangan')
        fixed[j] ??= { points: ps, origin: a.wrist }
        near(a.wrist.distanceTo(fixed[j].origin), 0)
        // The wrist stays fixed. The skin rolls slightly as the elbow
        // bends at the end of sujud, unlike the push up from sitting.
        ps.forEach((p, k) =>
          near(
            p.distanceTo(fixed[j].points[k]),
            0,
            motion === 'sujud' || variant === 'direct' ? 0.006 : 0.00001,
          ),
        )
        if (a.kneePos.y < 0.1581) down = true
        if (a.kneePos.y > 0.226) up = true
      }
    }
    if (variant === 'direct') assert.ok(down && !up)
    else if (motion === 'bangkit') assert.ok(up && down)
  }
})

test('Bangkit menuju rakaat kedua dan keempat melewati duduk istirahat. Rakaat ketiga mulai dari tasyahud', () => {
  const rest = pose('duduk', 1, 'sujud')
  for (const lesson of ['Subuh', 'Maghrib', 'Isya']) {
    const list = steps(lesson)
    for (const [i, s] of list.entries()) {
      if (s.motion !== 'bangkit') continue
      const prev = list[i - 1].motion
      const b = (t) => pose('bangkit', t, prev)
      const third = s.rakaat === 2
      assert.equal(prev, third ? 'tasyahud' : 'sujud')
      if (!third) {
        for (const t of [0.317, 0.35, 0.391]) {
          const hold = b(t)
          near(hold.hip.distanceTo(rest.hip), 0)
          near(hold.leg[1].ankle.distanceTo(rest.leg[1].ankle), 0)
          near(hold.bend, rest.bend)
          // The short rest is a separate posture, independent of the S06 hand setting.
          for (const [j, a] of hold.arm.entries()) {
            near(a.wrist.distanceTo(b(0.316).arm[j].wrist), 0)
            near(a.lap, 1)
            near(a.wrist.z, hold.leg[j].knee.z - 0.22)
          }
        }
      } else {
        near(b(0).watchFinger, 1)
        near(b(0.106).watchFinger, 0)
        assert.ok(b(0.35).hip.y > rest.hip.y + 0.18)
      }
      for (let j = 0; j <= 180; j++) {
        const now = b(j / 180)
        if (!third) for (const a of now.arm) assert.ok(a.wrist.y < a.shoulder.y)
        if (now.leg[0].knee.y > 0.159 && j / 180 < 0.66 && !third) {
          near(now.leg[1].yaw, 0)
          assert.ok(now.arm.every((a) => a.flat > 0.999))
        }
      }
      assert.ok(b(0.761).arm.every((a) => (third ? a.wrist.y > 2.4 : a.wrist.y < 1.3)))
      near(b(1).hip.distanceTo(pose('sedekap', 0, 'bangkit').hip), 0)
    }
  }
})

test('Turun dengan lutut lebih dulu menahan telapak di atas alas sampai kedua lutut menyentuhnya', async () => {
  const at = await prayerRig()
  const view = await viewRig()
  let touchKnee, touchHand, touchHead
  for (let j = 0; j <= 210; j++) {
    const p = j / 210
    view.at('sujud', p, 'itidal', 'knees')
    if (lowY(surface(view.face)) < 0.004) touchHead ??= j
    for (const a of at('sujud', p, 'itidal', 'knees')) {
      const hand = lowY(a.part('Tangan'))
      const knee = lowY(a.trouser())
      if (knee < 0.005) touchKnee ??= j
      if (hand < 0.008) touchHand ??= j
      if (p >= 0.53 && p < 0.588) assert.ok(knee < 0.005 && hand > 0.2)
      if (p > 0.714) assert.ok(hand < 0.009 && knee < 0.005)
    }
  }
  assert.ok(
    touchKnee > 95 && touchHand > touchKnee + 20 && touchHead > touchHand + 20 && touchHead < 200,
  )
})

test('Bangkit langsung tidak duduk atau menghamparkan kaki kiri. Kedua kaki menyangga sampai berdiri', () => {
  let release, lift, flat
  for (let j = 0; j <= 360; j++) {
    const b = pose('bangkit', j / 360, 'sujud', 0, 'direct')
    assert.ok(b.hip.y > 0.55 && !b.pelvisRoll)
    for (const [i, l] of b.leg.entries()) {
      const a = b.arm[i]
      const pad = v(0, -0.083, ukuran.telapak).applyAxisAngle(v(1), l.pitch).add(l.ankle)
      near(pad.z, ukuran.telapak)
      near(pad.y, 0.052)
      near(l.yaw, 0)
      near(l.toes, -l.pitch)
      if (a.wrist.y > 0.19) release ??= j
      if (l.knee.y > 0.17) lift ??= j
      if (l.pitch < 0.001) flat ??= j
      if (j < 289) assert.ok(a.wrist.y < a.shoulder.y)
    }
  }
  assert.ok(release > 70 && lift > release + 20 && flat > lift && flat < 322)
})

test('Angkat tangan sejajar telinga pada empat kesempatan. Ibu jari tetap di luar telinga', async () => {
  const { scene, animate } = await fitTest(false)
  for (const [motion, t, prev] of [
    ['takbir', 0.428, 'tegak'],
    ['ruku', 0.252, 'sedekap'],
    ['itidal', 0.542, 'ruku'],
    ['bangkit', 0.761, 'tasyahud'],
  ]) {
    const b = pose(motion, t, prev, 0, 'ears')
    animate(b, motion, -1, t)
    scene.updateMatrixWorld(true)
    const face = surface(scene.getObjectByName('Wajah_1'))
    const rims = [-1, 1].map((s) => face.filter((p) => s * p.x > 0.35))
    const low = Math.max(...rims.map((r) => Math.min(...r.map((p) => p.y))))
    const high = Math.min(...rims.map((r) => Math.max(...r.map((p) => p.y))))
    const centres = sides.map((side) => scene.getObjectByName('Telapak_' + side).localToWorld(v(0.09)))
    near(centres[0].y, centres[1].y, 0.001)
    for (const [i, side] of sides.entries()) {
      const s = i ? 1 : -1,
        palm = scene.getObjectByName('Telapak_' + side)
      const ear = rims[i]
      const centre = centres[i]
      assert.ok(centre.y > low + 0.025 && centre.y < high - 0.025)
      near(centre.y, (low + high) / 2, 0.014)
      assert.ok(
        v(0, 0, s).transformDirection(palm.matrixWorld).z > 0.975 &&
          v(1).transformDirection(palm.matrixWorld).y > 0.98,
      )
      const thumb = surface(palm.getObjectByName('Ibu_jari'))
      assert.ok(gap(thumb, ear) > 0.064)
      assert.ok(Math.min(...thumb.map((p) => s * p.x)) < Math.abs(centre.x) - 0.09)
      const a = b.arm[i]
      assert.ok(a.elbow.y < a.shoulder.y && a.elbow.y < a.wrist.y && a.elbow.x * s > 0.42)
    }
  }
})

test('I’tidal berakhir pada posisi tangan pilihan. Sedekap dilepas sebelum turun ke dua jenis sujud', async () => {
  const at = await prayerRig()
  for (const level of [false, true])
    for (const folded of [false, true]) {
      const variant = folded ? (level ? 'ears-fold' : 'fold') : level ? 'ears' : undefined
      const hold = at('itidal', 1, 'ruku', variant)
      const reference = pose(folded ? 'sedekap' : 'tegak', 1).arm
      for (const [i, a] of hold.entries()) {
        near(a.wrist.distanceTo(reference[i].wrist), 0)
        near(a.q.angleTo(reference[i].q), 0)
        if (!folded) assert.ok(a.fingers.y < -0.95 && Math.abs(a.wrist.x) > 0.41)
      }
      if (folded) assert.ok(gap(hold[0].part('Tangan'), hold[1].sleeve()) < 0.013)
      for (const knees of [true, false]) {
        const entry = folded ? (knees ? 'fold-knees' : 'fold') : knees ? 'knees' : undefined
        const start = at('sujud', 0, 'itidal', entry)
        start.forEach((a, i) => near(a.wrist.distanceTo(hold[i].wrist), 0))
        for (const a of at('sujud', 0.23, 'itidal', entry)) assert.ok(a.cover === 0 && a.wrist.y > 0.9)
        for (const a of at('sujud', 0.575, 'itidal', entry))
          assert.ok(
            knees
              ? lowY(a.trouser()) < 0.006 && lowY(a.part('Tangan')) > 0.2
              : lowY(a.trouser()) > 0.035 && lowY(a.part('Tangan')) < 0.01,
          )
      }
    }
})

test('W02 memasukkan jari kanan dan kiri berselang-seling dalam tiap basuhan', async () => {
  const { scene, animate } = await fitTest(false, true)
  for (let cycle = 0; cycle < 3; cycle++) {
    const b = pose('tangan', (cycle + 0.5) / 3)
    animate(b, 'tangan', -1, 0.5)
    scene.updateMatrixWorld(true)
    const centre = b.arm[0].wrist.clone().lerp(b.arm[1].wrist, 0.5)
    const local = b.arm[0].q.clone().slerp(b.arm[1].q, 0.5).invert()
    const tips = []
    for (const [i, side] of sides.entries()) {
      const palm = scene.getObjectByName('Telapak_' + side)
      for (const name of handParts.slice(2)) {
        const finger = palm.getObjectByName(name)
        const tip = surface(finger)
          .slice(196, 210)
          .reduce((p, q) => p.add(q), v())
          .divideScalar(14)
          .sub(centre)
          .applyQuaternion(local)
        assert.ok((i ? 1 : -1) * tip.z > 0.022, side + ' ' + name)
        tips.push({ i, y: tip.y })
      }
    }
    tips.sort((a, b) => a.y - b.y)
    for (let n = 1; n < 8; n++) {
      assert.notEqual(tips[n - 1].i, tips[n].i)
      assert.ok(tips[n].y - tips[n - 1].y > 0.024)
    }
  }
})

test('W07 ujung kelingking melewati keempat sela tiap kaki dan terangkat di antara dua sela', async () => {
  const { toeContacts } = await import('../src/sela.ts')
  const { scene, animate } = await fitTest(false, true)
  const pinky = scene.getObjectByName('Telapak_kiri').getObjectByName('Kelingking')
  for (const [i, side] of sides.entries()) {
    const foot = scene.getObjectByName('Kaki_' + side).getObjectByName('Jari_kaki')
    const sample = (p) => {
      const b = pose('kaki', p + i * 0.5)
      animate(b, 'kaki', i ? 1 : -1, p)
      scene.updateMatrixWorld(true)
      return surface(pinky)
        .slice(196, 210)
        .reduce((p, q) => p.add(q), v())
        .divideScalar(14)
    }
    for (const [j, p] of toeContacts.entries()) {
      const tip = sample(p)
      const pairs = foot.children
        .map((toe, k) => ({ k, d: gap([tip], surface(toe)) }))
        .sort((a, b) => a.d - b.d)
      const first = i ? j : 3 - j
      assert.deepEqual(
        pairs
          .slice(0, 2)
          .map((o) => o.k)
          .sort(),
        [first, first + 1],
      )
      assert.ok(pairs[1].d < 0.028 && pairs[2].d > 0.037)
      assert.ok(foot.worldToLocal(tip).y < -0.022)
      if (j < 3) assert.ok(foot.worldToLocal(sample(p + 1 / 60)).y > 0.057)
    }
  }
})

test('Wudhu ikhwan menyambung di tujuh peralihan dan menjaga jangkauan pergelangan', () => {
  let last
  for (const { motion, seconds } of steps('Wudhu')) {
    for (let i = 0; i <= seconds * 60; i++) {
      const b = rolledWash(pose(motion, i / (seconds * 60)))
      b.arm.forEach(({ shoulder, elbow, wrist, q }, j) => {
        near(shoulder.distanceTo(elbow), ukuran.lengan)
        near(elbow.distanceTo(wrist), ukuran.hasta)
        assert.ok(wrist.clone().sub(elbow).angleTo(v(1).applyQuaternion(q)) < 1.261, motion)
        const previous = last?.arm[j]
        if (previous) {
          assert.ok(q.angleTo(previous.q) < (i ? 0.146 : 1e-7), motion)
          assert.ok(wrist.distanceTo(previous.wrist) < (i ? 0.062 : 1e-7), motion)
          assert.ok(elbow.distanceTo(previous.elbow) < (i ? 0.053 : 1e-7), motion)
        }
        const { knee, ankle } = b.leg[j]
        near(knee.distanceTo(socket(b, j ? 1 : -1)), ukuran.paha)
        near(knee.distanceTo(ankle), ukuran.betis)
        if (motion === 'kaki') {
          if (Math.abs(b.progress - 0.5) <= 0.009 || j === Number(b.progress < 0.5)) near(ankle.y, 0.135)
          if (!i || i === seconds * 60) near(ankle.y, 0.135)
        }
      })
      last = b
    }
  }
})

for (const { motion: m, seconds } of steps('Wudhu'))
  test(
    'Wudhu ikhwan menjaga jarak tangan, lengan, kepala dan keran di antara bingkai saat ' + m,
    async () => {
      const { scene, animate } = await fitTest(false, true)
      const water = room(scene, true, 'Subuh')
      const camera = new OrthographicCamera()
      const atHead = ['mulut', 'wajah', 'usap'].includes(m)
      const atTap = m === 'siap' || m === 'tutup'
      const capture = (name) => {
        const items = []
        scene.getObjectByName(name).traverse((o) => {
          if (o.isMesh) items.push(sweep(o))
        })
        assert.ok(items.length, name)
        return () => items.flatMap((take) => take())
      }
      const palms = sides.map((s) => capture('Telapak_' + s))
      const arms = sides.map((s) => capture('Lengan_gulung_' + s))
      const tap = capture('Keran'),
        head = capture('Kepala'),
        lever = capture('Gagang_keran'),
        shirt = capture('Baju_2')
      const legs = sides.flatMap((s) => [capture('Celana_' + s), capture('Kaki_' + s)])
      const n = seconds * 48
      for (let i = 0; i <= n; i++) {
        const p = i / n
        const { side, t } = cycle(m, p)
        const b = pose(m, p)
        animate(b, m, side, t)
        water(b, i / 48, camera, m)
        scene.updateMatrixWorld(true)
        scene.traverse((o) => o.skeleton?.update())
        const hands = palms.map((take) => take()),
          sleeves = arms.map((take) => take())
        const fixture = tap(),
          torso = shirt(),
          face = head(),
          handle = atTap ? lever() : []
        const lower = m === 'kaki' ? legs.flatMap((take) => take()) : []
        const label = m + ' ' + i + '/' + n
        const check = (a, b, part) => assert.equal(sweptContact(a, b, 0.0003), false, label + ' ' + part)
        check(fixture, face, 'keran dan kepala')
        if (atTap && p >= 0.3 && p <= 0.58)
          assert.ok(sweptContact(hands[0], handle, 0.006), label + ' jari mengikuti gagang')
        check(hands[0], hands[1], 'telapak')
        check(sleeves[0], sleeves[1], 'lengan')
        for (const j of [0, 1]) {
          check(hands[j], sleeves[1 - j], 'tangan dan lengan ' + sides[j])
          // Leave the twelve shoulder rings stitched to the shirt in place.
          check(sleeves[j].slice(12 * 64), torso, 'lengan dan baju ' + sides[j])
          const limb = [...hands[j], ...sleeves[j]]
          check(fixture, limb, 'keran dan lengan ' + sides[j])
          if (atHead) {
            check(limb, face, 'kepala dan lengan ' + sides[j])
            if ((m === 'wajah' || (m === 'mulut' && !j)) && t >= 0.44 && t <= 0.71)
              assert.ok(sweptContact(hands[j], face, 0.018), label + ' usapan dekat wajah ' + sides[j])
          }
          if (m === 'kaki') check(limb, lower, 'celana dan kaki ' + sides[j])
          if (m === 'siku' && j === Number(side > 0) && t >= 0.23 && t < 0.77) {
            const inWater = hands[j].some(
              ({ end: { a } }) => Math.hypot(a.x, a.z - 1.05) < 0.031 && a.y < 1.826,
            )
            assert.ok(inWater, label + ' jari berada di bawah aliran air')
            if (t >= 0.71)
              assert.ok(sweptContact(hands[1 - j], sleeves[j], 0.018), label + ' usapan mencapai siku')
          }
        }
      }
    },
  )
