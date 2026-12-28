import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { Box3, Raycaster, Scene, Triangle } from 'three'
import { prayerSocks } from '../src/mukena.ts'
import { massCenter, toeEdge } from './keseimbangan.mjs'
import { clothFrames } from '../produksi/blender/selang.mjs'
import { surface, crosses, sweep, sweptContact } from './perpotongan.mjs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  footChange,
  footChangeCue,
  toeContacts,
  washBridge,
  washBridges,
  rinseFrames,
} from '../src/sela.ts'
import { footStroke } from '../src/kakiWudhu.ts'
import { coveredWash } from '../src/jilbabWudhu.ts'
import { pose, v, cycle, ukuran, socket } from '../src/gerak.ts'
import { character } from '../src/karakter.ts'
import { steps, sourceUrl } from '../src/materi.ts'
import { withGrip } from '../src/variasi.ts'
import { finger } from '../src/telunjuk.ts'
import { partAt, parts, prayerFrames, prayerTiming, salamTiming, stillnessAt } from '../src/isyarat.ts'

async function model(wet = false, home = false, example = 'Akhwat') {
  const src = await readFile('public/model/ikhwan.glb')
  const gltf = await new GLTFLoader().parseAsync(
    src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength),
    '',
  )
  const scene = new Scene()
  const update = await character(scene, wet, home, gltf.scene, example)
  const find = (n) => scene.getObjectByName(n)
  const draw = (m, p, previous, variant, detail = false) => {
    const c = cycle(m, p)
    const joints = update(pose(m, p, previous, 1.5, variant), m, c.side, c.t, detail)
    scene.updateMatrixWorld(true)
    const visible = []
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        o.skeleton?.update()
        visible.push(o)
      }
    })
    return { joints, visible }
  }
  return { scene, find, draw }
}
const low = (mesh) => {
  const p = v()
  let min = Infinity
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
    min = Math.min(min, mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).y)
  }
  return min
}
test('Tujuh tumpuan sujud kedua karakter telah mantap ketika petunjuk tenang muncul', async () => {
  for (const example of ['Ikhwan', 'Akhwat']) {
    const { draw, find } = await model(false, false, example)
    const paths = new Set()
    for (const opt of [
      {},
      { kneesFirst: true },
      { foldItidal: true },
      { foldItidal: true, kneesFirst: true, betweenIndex: true, betweenRing: true },
    ]) {
      const seq = steps('Isya', undefined, undefined, opt)
      for (const i of [5, 7]) {
        const prev = seq[i - 1].motion,
          variant = seq[i].variant
        const key = [prev, variant].join(' ')
        if (paths.has(key)) continue
        paths.add(key)
        for (const t of [stillnessAt('sujud', prev, variant), 0.952, 1]) {
          const { visible } = draw('sujud', t, prev, variant)
          const b = pose('sujud', t, prev, 1.5, variant)
          const where = [example, key, t].join(' ')
          // Test the actual deformed surface at the forehead and the nose.
          const face = find('Wajah_1')
          const pos = face.geometry.attributes.position
          for (const [lo, hi] of [
            [0.35, 0.495],
            [0.55, 0.644],
          ]) {
            let min = Infinity
            for (let k = 0; k < pos.count; k++)
              if (pos.getY(k) >= lo && pos.getY(k) <= hi)
                min = Math.min(min, face.getVertexPosition(k, v()).applyMatrix4(face.matrixWorld).y)
            assert.ok(min >= -0.0001 && min < 0.006, where)
          }
          for (const [j, side] of ['kanan', 'kiri'].entries()) {
            const palm = find('Telapak_' + side).getObjectByName('Tangan')
            const toes = find('Kaki_' + side).getObjectByName('Jari_kaki')
            for (const mesh of [palm, toes]) {
              const y = low(mesh)
              assert.ok(
                visible.includes(mesh) && y >= -0.0001 && y < 0.006,
                where + ' ' + mesh.name + ' ' + y,
              )
            }
            // The knee is covered. Check its support height and the outer
            // fabric under each joint, not the lowest point of the whole skirt.
            const knee = b.leg[j].knee
            assert.ok(Math.abs(knee.y - 0.158) < 1e-7, where)
            const cloth = find(example === 'Akhwat' ? 'Rok_mukena' : 'Celana_' + side)
            const p = v()
            let floor = Infinity
            for (let k = 0; k < cloth.geometry.attributes.position.count; k++) {
              cloth.getVertexPosition(k, p).applyMatrix4(cloth.matrixWorld)
              if (Math.hypot(p.x - knee.x, p.z - knee.z) < 0.18) floor = Math.min(floor, p.y)
            }
            assert.ok(
              floor >= -0.0001 && floor < (example === 'Akhwat' ? 0.024 : 0.006),
              where + ' ' + side + ' ' + floor,
            )
          }
        }
      }
    }
  }
})

test('Petunjuk menumpu berhenti sebelum kedua telapak lepas, termasuk pada bingkai mode gambar', async () => {
  for (const example of ['Ikhwan', 'Akhwat']) {
    const { draw, find } = await model(false, false, example)
    for (const [i, idx, options] of [
      [6, 0, {}],
      [6, 0, { betweenIndex: true }],
      [6, 0, { betweenIndex: true, moveBetweenIndex: true }],
      [8, 3, {}],
      [16, 2, {}],
      [16, 2, { rightKnee: true, leftKnee: true, clenchHand: true }],
    ]) {
      const seq = steps('Isya', undefined, undefined, options)
      const { motion, variant } = seq[i],
        prev = seq[i - 1].motion
      const stages = parts(motion, prev, variant)
      const change = stages[idx + 1].from
      const contact = (t) => {
        draw(motion, t, prev, variant)
        return ['kanan', 'kiri'].map((side) => low(find('Telapak_' + side).getObjectByName('Tangan')))
      }
      const frames = prayerFrames(motion, prev, variant)
      const where = [example, motion, prev, variant].join(' ')
      assert.match(stages[idx].cue, /menumpu|Bertumpulah/)
      for (const t of [...frames.times, change - 0.0001]) {
        if (partAt(stages, t) === idx)
          assert.ok(
            contact(t).every((y) => y < 0.011),
            where + ' ' + t,
          )
      }
      assert.equal(partAt(stages, change), idx + 1)
      assert.ok(
        contact(change + 0.024).every((y) => y > 0.011),
        where,
      )
    }
  }
})

test('Akhwat tanpa mata atau rambut terbuka di serambi, wudhu dan shalat', async () => {
  for (const [wet, home] of [
    [false, true],
    [false, false],
    [true, false],
  ]) {
    const { scene, find } = await model(wet, home)
    assert.ok(find('Kerudung') && find('Khimar_sulam') && find('Sulam_melati'))
    assert.ok(find(wet ? 'Rok_wudhu' : 'Rok_mukena'))
    assert.equal(!!find('Senyum'), home)
    assert.equal(find('Lengan_gulung_kiri'), undefined)
    assert.equal(find('Lengan_gulung_kanan'), undefined)
    scene.traverse((ob) =>
      assert.doesNotMatch(ob.name, /^(mata|eye)|alis|bulu_mata|rambut|peci|kopiah/i),
    )
    for (const part of ['Kerudung', 'Khimar_sulam', wet ? 'Rok_wudhu' : 'Rok_mukena']) {
      assert.equal(find(part).material.transparent, false)
      assert.equal(find(part).material.opacity, 1)
    }
  }
})
test('Skema kepala dan alat peraga kaki terpisah dari karakter akhwat yang berpakaian lengkap', async () => {
  const { draw, find } = await model(true)
  for (const p of [0, 0.208, 0.305, 0.397, 0.6, 0.79, 0.865, 1]) {
    const { visible } = draw('usap', p, 'siku', undefined, true)
    assert.ok(find('Skema_usap').visible)
    const allowed = ['Telapak_kanan', 'Telapak_kiri', 'Skema_usap'].map(find)
    for (const mesh of visible)
      assert.ok(
        allowed.some((group) => group.getObjectById(mesh.id)),
        mesh.name,
      )
    assert.equal(visible.filter((o) => o.name === 'Telunjuk').length, 2)
    assert.equal(visible.filter((o) => o.name.startsWith('Jejak_air_')).length, 16)
  }
  for (const p of [0, 0.2, 0.24, 0.33, 0.48, 0.5, 0.7, 0.88, 1]) {
    const { visible } = draw('kaki', p, 'usap', undefined, true)
    const side = p < 0.5 ? 'kanan' : 'kiri'
    const allowed = [find('Peraga_' + side), find('Telapak_kanan'), find('Telapak_kiri')]
    assert.ok(find('Skema_kaki').visible)
    assert.equal(find('Skema_usap').visible, false)
    for (const mesh of visible)
      assert.ok(
        allowed.some((o) => o.getObjectById(mesh.id)),
        mesh.name,
      )
    const markers = visible.filter((m) => m.name.startsWith('Peraga_jari_'))
    assert.equal(markers.length, 5)
    for (const mesh of markers) {
      const color = mesh.geometry.attributes.color
      for (let i = 0; i < color.count; i++) assert.ok(color.getX(i) < color.getY(i))
    }
  }
  for (const m of ['tutup', 'kaki', 'siku', 'wajah', 'tangan', 'mulut', 'siap']) {
    const { visible } = draw(m, 0.23)
    assert.equal(find('Skema_usap').visible, false)
    assert.ok(visible.includes(find('Kerudung')))
    assert.equal(find('Skema_kaki').visible, false)
    assert.equal(visible.filter((o) => o.name.startsWith('Jari_kaki_')).length, 0)
    assert.equal(visible.filter((o) => o.name === 'Jari_kaki' && o.isMesh).length, 2)
    assert.equal(visible.filter((o) => o.material.transparent).length, 0)
  }
})
test('Jilbab lebar melewati pinggang dan turun menutupi punggung, termasuk saat rukuk dan sujud', async () => {
  const { find, draw } = await model()
  const cloth = find('Khimar_sulam'),
    p = v()
  for (const m of ['tegak', 'sedekap', 'ruku', 'sujud', 'duduk', 'akhir']) {
    draw(m, 1, m === 'sujud' ? 'itidal' : 'sujud')
    const body = pose(m, 1, m === 'sujud' ? 'itidal' : 'sujud', 1.5)
    let left = Infinity,
      right = -Infinity,
      back = Infinity,
      front = Infinity
    for (let i = 0; i < cloth.geometry.attributes.position.count; i++) {
      cloth.getVertexPosition(i, p).applyMatrix4(cloth.matrixWorld)
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
      back = Math.min(back, p.z - body.hip.z)
      if (Math.abs(p.x) < 0.03 && p.z > body.hip.z + 0.2) front = Math.min(front, p.y - body.hip.y)
    }
    assert.ok(right - left > 1.06, m)
    if (m === 'tegak' || m === 'sedekap') {
      assert.ok(front < -0.29, 'dada dan pinggang')
      assert.ok(low(cloth) < body.hip.y - 0.73, 'punggung')
    }
    if (m === 'ruku' || m === 'sujud') assert.ok(back < -0.27, m + ' ' + back)
  }
})
test('Mukena shalat melewati lutut dan menyisakan ruang di sisi dan belakang panggul', async () => {
  const { draw, find } = await model()
  const cape = find('Khimar_sulam')
  for (const [m, p, prev] of [
    ['tegak', 1],
    ['sedekap', 1, 'takbir'],
    ['ruku', 1, 'sedekap'],
    ['sujud', 0.35, 'itidal'],
    ['sujud', 0.55, 'itidal'],
    ['sujud', 1, 'itidal'],
    ['duduk', 1, 'sujud'],
    ['tasyahud', 0.68, 'sujud'],
    ['akhir', 1, 'sujud'],
    ['salam', 0.36, 'akhir'],
    ['bangkit', 0.48, 'sujud'],
  ]) {
    draw(m, p, prev)
    const b = pose(m, p, prev, 1.5)
    cape.computeBoundingSphere()
    // Measure the nearest actual surface, not the outer limits of a fold.
    const distance = (direction) =>
      new Raycaster(b.hip, direction).intersectObject(cape, false)[0]?.distance
    assert.ok(distance(v(0, 0, -1)) > 0.33, m + ' belakang')
    for (const side of [-1, 1]) assert.ok(distance(v(side)) > 0.39, m + ' sisi ' + side)
    if (m === 'tegak' || m === 'sedekap') {
      const edge = []
      const vertex = v()
      const lowest = Math.min(...b.leg.map((l) => l.knee.y))
      // The first ring is the continuous embroidered hem.
      for (let i = 0; i < cape.geometry.index.getX(1); i++) {
        cape.getVertexPosition(i, vertex).applyMatrix4(cape.matrixWorld)
        assert.ok(vertex.y < lowest, 'seluruh kelim di bawah lutut')
        edge.push(vertex.x)
      }
      assert.ok(Math.max(...edge) - Math.min(...edge) > 1.58)
    }
    if (['duduk', 'tasyahud', 'akhir', 'ruku'].includes(m)) {
      for (const arm of b.arm) {
        const from = arm.wrist.clone().add(v(0, 0, 0.065))
        assert.equal(new Raycaster(from, v(0, 0, 1)).intersectObject(cape, false).length, 0, m)
      }
    }
  }
})

const sleevePaths = [
  ['takbir', 'tegak'],
  ['takbir', 'tegak', 'ears'],
  ['sedekap', 'takbir'],
  ['ruku', 'sedekap'],
  ['ruku', 'sedekap', 'ears'],
  ['itidal', 'ruku'],
  ['itidal', 'ruku', 'ears'],
  ['itidal', 'ruku', 'fold'],
  ['itidal', 'ruku', 'ears-fold'],
]
const sides = ['kanan', 'kiri']

test('Jahitan kedua lengan tetap rapat dan manset mengikuti pergelangan pada 24 bingkai per detik', async () => {
  const { draw, find } = await model()
  const cape = find('Khimar_sulam')
  const ids = cape.geometry.attributes.skinIndex
  const arms = sides.map((side) => {
    const sleeve = find('Lengan_' + side)
    const anchor = cape.skeleton.bones.indexOf(find('Sambungan_' + sleeve.name))
    assert.ok(anchor >= 0)
    const seam = []
    for (let i = 0; i < ids.count; i++) if (ids.getX(i) === anchor) seam.push(i)
    assert.equal(seam.length, 80)
    return { sleeve, seam, last: seam.map(() => v()) }
  })
  const head = v(),
    edge = v()
  for (const [m, prev, variant] of sleevePaths) {
    const frames = 24 * (m === 'sedekap' ? 7 : 5)
    for (let frame = 0; frame <= frames; frame++) {
      const t = frame / frames
      draw(m, t, prev, variant)
      const b = pose(m, t, prev, 1.5, variant)
      for (const [i, { sleeve, seam, last }] of arms.entries()) {
        const description = [m, variant, frame, sleeve.name].join(' ')
        for (const [k, id] of seam.entries()) {
          cape.getVertexPosition(id, head).applyMatrix4(cape.matrixWorld)
          sleeve.getVertexPosition(k, edge).applyMatrix4(sleeve.matrixWorld)
          assert.ok(head.distanceTo(edge) < 1e-5, description + ' jahitan ' + k)
          if (frame) assert.ok(last[k].distanceTo(edge) < 0.104, description + ' loncatan ' + k)
          last[k].copy(edge)
        }
        // The last vertex closes the cuff in the middle of the wrist.
        const tip = sleeve.geometry.attributes.position.count - 1
        sleeve.getVertexPosition(tip, edge).applyMatrix4(sleeve.matrixWorld)
        assert.ok(edge.distanceTo(b.arm[i].wrist) < 0.023, description + ' manset')
      }
    }
  }
})

// A sewn edge appears in two meshes. Only the actual shared vertices
// are exempt from intersection checks, including along the first fold.
const neighbors = (a, b) => {
  for (const u of [a.a, a.b, a.c])
    for (const w of [b.a, b.b, b.c]) if (u.distanceToSquared(w) < 1e-10) return true
  return false
}
test('Di antara dua sujud, manset mengikuti lengan dan jari saat telapak turun ke paha dan terangkat lagi', async () => {
  const { draw, find } = await model()
  const sleeves = sides.map((side) => find('Lengan_' + side).skeleton.bones)
  const cape = surface(find('Khimar_sulam'))
  for (const [m, prev, start, end] of [
    ['duduk', 'sujud', 56, 100],
    ['sujud', 'duduk', 0, 24],
  ]) {
    for (let frame = start; frame <= end; frame++) {
      const time = frame / 100
      draw(m, time, prev)
      const b = pose(m, time, prev, 1.5)
      for (const [i, a] of b.arm.entries()) {
        const context = [m, frame, sides[i]].join(' ')
        const forearm = a.wrist.clone().sub(a.elbow)
        const palm = v(1).applyQuaternion(a.q)
        const cuff = v(0, 0, 1).applyQuaternion(sleeves[i].at(-1).quaternion)
        assert.ok(cuff.z > 0 && cuff.angleTo(forearm) < 0.3, context + ' lengan')
        assert.ok(cuff.angleTo(palm) < (a.nearKnee === 1 ? 0.27 : 0.48), context + ' telapak')
        if (a.nearKnee === 1) {
          // Check the visible fabric above the embroidered band as well
          // as its axis. Rotating the cuff alone can leave a sharp kink.
          const fold = a.wrist.clone().sub(sleeves[i].at(-5).position)
          assert.ok(fold.angleTo(palm) < 0.56, context + ' lipatan di atas manset')
          const tip = find('Telapak_' + sides[i])
            .getObjectByName('Tengah_sendi_2')
            .localToWorld(v(0, 0.161 * 0.303))
          const gap = b.leg[i].knee.z - tip.z
          assert.ok(gap > 0 && gap < 0.025, context + ' ujung jari')
        }
      }
      if (b.arm.every((a) => a.nearKnee === 1)) {
        const fabric = cape()
        assert.ok(!crosses(fabric, neighbors)(fabric), m + ' sambungan lengan ' + frame)
      }
    }
  }
})

test('Kedua manset mengarah dari siku ke telapak saat tasyahud awal dan akhir', async () => {
  const { draw, find } = await model()
  for (const m of ['tasyahud', 'akhir'])
    for (const knee of [false, true])
      for (const cup of [false, true]) {
        const variant = withGrip(false, 'move', cup, knee)
        for (const t of [finger.seated, 0.42, finger.ready, finger.firstDip, 1]) {
          draw(m, t, 'sujud', variant)
          const b = pose(m, t, 'sujud', 1.5, variant)
          for (const [i, hand] of b.arm.entries()) {
            const label = [m, t, variant, sides[i]].join(' ')
            const bones = find('Lengan_' + sides[i]).skeleton.bones
            const forearm = hand.wrist.clone().sub(hand.elbow)
            const palm = v(1).applyQuaternion(hand.q)
            const cuff = v(0, 0, 1).applyQuaternion(bones.at(-1).quaternion)
            const seam = hand.wrist.clone().sub(bones.at(-4).position)
            assert.ok(cuff.z > 0 && cuff.angleTo(forearm) < 0.39, label + ' manset')
            assert.ok(cuff.angleTo(palm) < 0.91, label + ' telapak')
            assert.ok(seam.angleTo(palm) < 1.18, label + ' lipatan')
          }
        }
      }
})

test('Ibu jari tidak menembus jari tengah ketika isyarat tasyahud terbentuk dan dilepas', async () => {
  for (const example of ['Ikhwan', 'Akhwat']) {
    const { draw, find } = await model(false, false, example)
    const palm = find('Telapak_kanan')
    const thumb = surface(palm.getObjectByName('Ibu_jari'))
    const middle = surface(palm.getObjectByName('Tengah'))
    for (const [m, prev, start, end] of [
      ['tasyahud', 'sujud', finger.seated, finger.ready],
      ['akhir', 'sujud', finger.seated, finger.ready],
      ['salam', 'akhir', 0, finger.beforeSalam],
      ['bangkit', 'tasyahud', 0, finger.beforeRise],
    ]) {
      for (const variant of [undefined, 'cup-right-knee-fist'])
        for (let j = 0; j <= 24; j++) {
          draw(m, start + (j / 24) * (end - start), prev, variant)
          assert.ok(!crosses(thumb())(middle()), [example, m, variant, j].join(' '))
        }
    }
  }
})

async function checkSleeves(paths, checkLap = false) {
  const { draw, find } = await model()
  const mesh = find('Khimar_sulam')
  const outer = surface(mesh)
  // Follow the stitched panels, independent of triangle order. The sleeve
  // itself is a different mesh and cannot detect a fold through this seam.
  const { index, attributes } = mesh.geometry
  const joins = sides.map((s) => mesh.skeleton.bones.indexOf(find('Sambungan_Lengan_' + s)))
  const seams = outer().filter((_, i) =>
    [0, 1, 2].some((k) => joins.includes(attributes.skinIndex.getX(index.getX(i * 3 + k)))),
  )
  assert.equal(seams.length, 2 * 80 * 2)
  const body = ['Baju_2', 'Pinggang', 'Rok_mukena', 'Kerudung'].map((name) => surface(find(name)))
  const lining = sides.map((side) => surface(find('Celana_' + side)))
  const arms = sides.map((side) => surface(find('Lengan_' + side)))
  const partsOf = (name) => {
    const parts = []
    find(name).traverse((mesh) => {
      if (mesh.isMesh) parts.push(surface(mesh))
    })
    assert.ok(parts.length > 1)
    return () => parts.flatMap((sample) => sample())
  }
  const hands = sides.map((side) => partsOf('Telapak_' + side))
  const socks = sides.map((side) => partsOf('Kaki_' + side))
  for (const [m, prev, variant, n] of paths) {
    const times = Array.isArray(n) ? n : Array.from({ length: n + 1 }, (_, k) => k / n)
    for (const time of times) {
      draw(m, time, prev, variant)
      const label = [prev, m, variant, time].join(' ')
      const b = body.map((sample) => sample())
      const cape = outer()
      const check = crosses(cape, neighbors)
      // The trim can double back across a neighbouring row even if the
      // sleeves and skirt are clear. Include the entire cape on every path.
      if (check(cape)) assert.fail(label + (check(seams) ? ' jahitan ketiak' : ' lipatan luar'))
      const panels = arms.map((sample) => sample())
      const palms = hands.map((sample) => sample())
      const skirt = checkLap ? crosses(b[2], neighbors) : null
      if (skirt || m === 'ruku' || m === 'itidal')
        for (const cloth of b.slice(0, 3)) assert.ok(!check(cloth), label + ' badan dan rok')
      if (skirt) {
        // Include the very first lift off the mat. Both routes used to
        // fold the inside of the skirt back through the calves here.
        assert.ok(!skirt(b[2]), label + ' lipatan rok')
        assert.ok(!skirt(b[1]), label + ' rok dan panggul')
        for (const [i, sample] of lining.entries()) {
          const leg = sample()
          const foot = socks[i]()
          assert.ok(!check(leg), label + ' kain luar dan tungkai')
          assert.ok(!skirt(leg), label + ' rok dan tungkai ' + sides[i])
          assert.ok(!skirt(foot) && !check(foot), label + ' kaus kaki ' + sides[i])
          b.push(leg)
        }
      }
      for (const [i, panel] of panels.entries()) {
        const context = label + ' ' + sides[i]
        const palm = palms[i]
        if (skirt) assert.ok(!skirt(palm), context + ' jari dan rok')
        assert.ok(!check(panel), context + ' lengan dan mukena')
        assert.ok(!check(palm), context + ' tangan dan mukena')
        const part = crosses(panel, neighbors)
        if (i === 0) assert.ok(!part(panels[1]), context + ' dua lengan')
        assert.ok(!part(palms[1 - i]), context + ' tangan lain')
        for (const cloth of b) assert.ok(!part(cloth), context + ' pakaian')
        assert.ok(!part(panel), context + ' lipatan')
      }
    }
  }
}

test('Kain lengan tidak menembus mukena, tangan yang menyilang atau lipatan lain saat takbir, sedekap, rukuk dan i’tidal', () =>
  checkSleeves(sleevePaths.map(([m, prev, variant]) => [m, prev, variant, m === 'sedekap' ? 4 : 100])))

const transfers = [
  ['sujud', 'itidal', undefined, 5.8],
  ['sujud', 'itidal', 'knees', 5.8],
  ['duduk', 'sujud', undefined, 4.6],
  ['sujud', 'duduk', undefined, 5],
  ['bangkit', 'sujud', undefined, 7.8],
  ['bangkit', 'sujud', 'direct', 5.8],
  ['tasyahud', 'sujud', undefined, 10.5],
  ['bangkit', 'tasyahud', undefined, 5.7],
  ['akhir', 'sujud', undefined, 10.5],
]

const bows = sleevePaths
  .filter(([m]) => m === 'ruku' || m === 'itidal')
  .map(([m, prev, variant]) => [m, prev, variant, 5])

test('Sapuan mendeteksi perpotongan singkat meskipun kedua ujung dan titik tengah terpisah', () => {
  const at = (x) => new Triangle(v(x, 0, 0), v(x, 0.06, 0), v(x, 0, 0.06))
  const path = (x, y) => {
    const start = at(x),
      end = at(y)
    const bounds = new Box3().setFromPoints([start.a, start.b, start.c, end.a, end.b, end.c])
    return [{ start, end, bounds }]
  }
  assert.ok(sweptContact(path(0, 0), path(-0.017, 0.08)))
  assert.ok(!sweptContact(path(0, 0.1), path(0.02, 0.12)))
})

test('Jari kiri melewati lipatan depan saat lepas sedekap, termasuk di sela kunci Blender', async () => {
  const { scene, draw, find } = await model()
  const nodes = []
  scene.traverse((o) => nodes.push(o))
  const frames = Math.round(5.8 * 24)
  for (const variant of ['fold', 'fold-knees']) {
    const apply = (frame) => {
      const t = frame / frames
      draw('sujud', t, 'itidal', variant)
      return pose('sujud', t, 'itidal', 1.5, variant)
    }
    const keys = clothFrames(nodes, frames, apply)
    assert.equal(keys[0], 0)
    assert.equal(keys.at(-1), frames)
    assert.ok(keys.every((x, i) => !i || x > keys[i - 1]))
    assert.equal(keys.filter(Number.isInteger).length, frames + 1)
    assert.ok(keys.some((k) => k > 7 && k < 8))
    // Check both the straight sweep between ordinary samples and the
    // curved motion sampled more often during the fast wrist rotation.
    for (const times of [
      keys.filter(Number.isInteger),
      keys,
      Array.from({ length: 161 }, (_, i) => i / 8),
    ]) {
      const cape = sweep(find('Khimar_sulam'))
      const finger = sweep(find('Telapak_kiri').getObjectByName('Kelingking'))
      for (const k of times) {
        if (k > 20) break
        apply(k)
        assert.ok(!sweptContact(cape(), finger(), 0.002), variant + ' kelingking ' + k)
      }
    }
  }
})

test('Sapuan kain melewati pinggang, lutut dan kaki sepanjang perpindahan', async () => {
  const { draw, find } = await model()
  const skirt = find('Rok_mukena')
  const cape = find('Khimar_sulam')
  const thumb = find('Telapak_kanan').getObjectByName('Ibu_jari')
  const foot = find('Kaki_kiri').getObjectByName('Jari_kaki')
  const left = find('Telapak_kiri').getObjectByName('Tangan')
  // Windows around the closest approaches, measured in whole 24 fps frames.
  const paths = [
    ['ruku', 'sedekap', undefined, 120, 82, 120, thumb],
    ['itidal', 'ruku', undefined, 120, 0, 22, thumb],
    ...[undefined, 'knees', 'fold', 'fold-knees'].map((variant) => [
      'sujud',
      'itidal',
      variant,
      139,
      13,
      26,
      cape,
    ]),
    ['duduk', 'sujud', undefined, 110, 71, 94, left],
    ['sujud', 'duduk', undefined, 120, 8, 31, left],
    ['bangkit', 'sujud', 'direct', 139, 0, 34, cape],
    ['bangkit', 'sujud', undefined, 187, 66, 104, cape],
    ['bangkit', 'tasyahud', undefined, 137, 8, 36, cape],
    ['tasyahud', 'sujud', 'cup', 252, 78, 98, find('Lengan_kiri')],
    ['akhir', 'sujud', undefined, 252, 6, 25, foot],
  ]
  for (const [m, prev, variant, n, lo, hi, mesh] of paths) {
    const panel = sweep(skirt),
      adjacent = sweep(mesh)
    for (let i = lo * 2; i <= hi * 2; i++) {
      draw(m, i / (2 * n), prev, variant)
      assert.ok(
        !sweptContact(panel(), adjacent(), 0.001),
        [prev, m, variant, mesh.name, i / 2].join(' '),
      )
    }
  }
})

test('Baju dalam, pinggang, celana dan rajutan kaus kaki mengikuti tekukan tanpa saling menembus', async () => {
  const { draw, find } = await model()
  const shirt = find('Baju_2'),
    waist = find('Pinggang')
  const legs = sides.map((side) => find('Celana_' + side))
  const lining = [shirt, waist, ...legs]
  const n = 24
  // Shared corners are skipped in a collision test. Check the sheet itself
  // first so a mirrored duplicate or a hole along a seam cannot slip by.
  for (const mesh of lining) {
    const ids = mesh.geometry.index.array
    const edges = new Map()
    const triangles = new Set()
    for (let i = 0; i < ids.length; i += 3) {
      const triangle = [ids[i], ids[i + 1], ids[i + 2]]
      for (const [j, a] of triangle.entries()) {
        const b = triangle[(j + 1) % 3]
        const edge = [Math.min(a, b), Math.max(a, b)].join('/')
        edges.set(edge, (edges.get(edge) ?? 0) + 1)
      }
      const key = triangle.sort((a, b) => a - b).join('/')
      assert.ok(!triangles.has(key), mesh.name + ' bidang ganda ' + key)
      triangles.add(key)
    }
    const counts = [...edges.values()]
    assert.ok(
      counts.every((c) => c <= 2),
      mesh.name + ' lebih dari dua bidang bertemu di satu sisi',
    )
    assert.equal(
      counts.filter((c) => c === 1).length,
      (mesh === waist ? 3 : 2) * n,
      mesh.name + ' tepi jahitan',
    )
  }
  const sample = lining.map(surface)
  const skirt = surface(find('Rok_mukena'))
  const socks = sides.map((side) => {
    const root = find('Kaki_' + side)
    const heel = root.getObjectByName('Tumit_dan_mata_kaki')
    const toes = root.getObjectByName('Jari_kaki')
    return { heel, knit: surface(heel), front: surface(toes) }
  })
  const paths = [
    ...bows,
    ...transfers,
    ['sujud', 'itidal', 'fold', 5.8],
    ['sujud', 'itidal', 'fold-knees', 5.8],
  ]
  const point = (mesh, i) => mesh.getVertexPosition(i, v()).applyMatrix4(mesh.matrixWorld)
  for (const [m, prev, variant, seconds] of paths) {
    const frames = Math.round(seconds * 24)
    for (let k = 0; k <= frames; k++) {
      draw(m, k / frames, prev, variant)
      const label = [prev, m, variant, k].join(' ')
      // Each edge of the waistband must meet the next panel, even when
      // the hip tilts. The trouser rings run in the opposite direction.
      for (let j = 0; j < n; j++) {
        assert.ok(point(waist, 2 * n + j).distanceTo(point(shirt, j)) < 1e-6, label + ' pinggang')
        for (const [i, leg] of legs.entries()) {
          const seam = point(waist, (3 + i) * n + ((n - j) % n))
          assert.ok(seam.distanceTo(point(leg, j)) < 1e-6, label + ' pangkal ' + sides[i])
        }
      }
      const panels = sample.map((fn) => fn())
      const outside = skirt()
      const feet = socks.map(({ heel, knit, front }, i) => {
        const sock = knit()
        assert.ok(!crosses(sock, neighbors)(sock), label + ' rajutan ' + sides[i])
        // The sock must extend into the cuff, not stop before the hem.
        const end = legs[i].skeleton.bones.at(-1)
        const direction = v(0, 1, 0).applyQuaternion(end.quaternion)
        for (let j = 0; j < n; j++) {
          const offset = point(heel, heel.geometry.attributes.position.count - n + j).sub(end.position)
          const depth = -offset.dot(direction)
          assert.ok(
            depth > 0.01 &&
              offset.addScaledVector(direction, depth).length() < Math.min(end.scale.x, end.scale.z),
            label + ' pergelangan ' + sides[i],
          )
        }
        return sock.concat(front())
      })
      assert.ok(!crosses(feet[0])(feet[1]), label + ' kedua kaus kaki')
      for (const [i, panel] of panels.entries()) {
        const check = crosses(panel, neighbors)
        const name = label + ' ' + lining[i].name
        assert.ok(
          panel.every((f) => f.bounds.min.y > 0),
          name + ' sajadah',
        )
        for (let j = i; j < panels.length; j++) assert.ok(!check(panels[j]), name + ' ' + lining[j].name)
        assert.ok(!check(outside), name + ' rok')
        for (const [j, foot] of feet.entries()) assert.ok(!check(foot), name + ' kaus kaki ' + sides[j])
      }
    }
  }
})

test('Lipatan ketiak memberi ruang saat melepas sedekap dan saat tangan meninggalkan paha atau lutut', () => {
  // The armpit seam used to fold through itself between 15.4% and 16.8% of the descent.
  const around = (p) => Array.from({ length: 17 }, (_, i) => p + (i - 8) / 500)
  return checkSleeves(
    [
      ['sujud', 'itidal', 'fold', around(0.16)],
      ['sujud', 'itidal', 'fold-knees', around(0.16)],
      ['bangkit', 'sujud', undefined, around(0.455)],
      ['bangkit', 'tasyahud', undefined, around(0.13)],
      ['bangkit', 'tasyahud', 'cup-right-knee', around(0.13)],
    ],
    true,
  )
})

test('Kain kedua karakter menyambung dari sujud atau tasyahud hingga kembali bersedekap', async () => {
  for (const example of ['Ikhwan', 'Akhwat']) {
    const { draw, find } = await model(false, false, example)
    const panels =
      example === 'Ikhwan'
        ? ['Baju_2', 'Celana_kanan', 'Celana_kiri']
        : ['Khimar_sulam', 'Kerudung', 'Rok_mukena']
    const meshes = [...panels, 'Lengan_kanan', 'Lengan_kiri'].map(find)
    const last = meshes.map((m) =>
      Array.from({ length: m.geometry.attributes.position.count }, () => v()),
    )
    const p = v()
    for (const [i, options] of [
      [8, {}],
      [8, { skipRest: true }],
      [16, { leftKnee: true, rightKnee: true }],
    ]) {
      const seq = steps('Isya', undefined, undefined, options)
      const n = Math.round(seq[i].seconds * 24)
      // Compare all vertices at both joins, including the shirt and
      // trousers underneath the Ikhwan's moving hands.
      for (let f = -1; f <= n + 1; f++) {
        const step = f < 0 ? i - 1 : f > n ? i + 1 : i
        const { motion, variant } = seq[step]
        draw(motion, f < 0 ? 1 : f > n ? 0 : f / n, seq[step - 1].motion, variant)
        const join = f === 0 || f === n + 1
        for (const [j, mesh] of meshes.entries()) {
          let jump = 0,
            floor = Infinity
          for (let k = 0; k < last[j].length; k++) {
            mesh.getVertexPosition(k, p).applyMatrix4(mesh.matrixWorld)
            if (f >= 0) jump = Math.max(jump, p.distanceTo(last[j][k]))
            floor = Math.min(floor, p.y)
            last[j][k].copy(p)
          }
          const where = [example, seq[i].id, mesh.name, f].join(' ')
          assert.ok(floor >= -0.0001, where + ' tinggi ' + floor)
          assert.ok(jump < (join ? 1e-6 : 0.14), where + ' jarak ' + jump)
        }
      }
    }
  }
})

test('Panggul melewati lipatan rok saat lutut terangkat dan telapak berhenti menumpu', () => {
  // Include the intervals on both sides of the two former dips, as well
  // as the instant when each palm starts leaving the mat.
  const interval = ({ start, end }) =>
    [...Array.from({ length: 49 }, (_, i) => 0.18 + i / 100), 0.438, 0.557]
      .sort((a, b) => a - b)
      .map((t) => start + t * (end - start))
  return checkSleeves(
    [
      ['bangkit', 'sujud', undefined, interval(prayerTiming.rest)],
      ['bangkit', 'tasyahud', 'cup-right-knee', interval(prayerTiming.third)],
    ],
    true,
  )
})

test('Rok, lapisan dalam, tangan dan lengan terpisah saat turun sujud, bertumpu, duduk dan bangkit', () =>
  checkSleeves(
    [
      ...transfers.map(([m, prev, variant]) => [m, prev, variant, 100]),
      // Short moments when the hem is trapped between the wrists and lap.
      ['sujud', 'itidal', undefined, [0.332, 0.365, 0.386, 0.394]],
      ['bangkit', 'sujud', undefined, [0.455, 0.462, 0.476]],
      ['bangkit', 'tasyahud', undefined, [0.132, 0.156, 0.175]],
      ['sujud', 'itidal', 'fold', 100],
      ['sujud', 'itidal', 'fold-knees', 100],
      ['duduk', 'sujud', 'both-knees', 40],
      ['duduk', 'sujud', 'both-knees-cup-point-ring-pulse', 40],
      ['duduk', 'sujud', 'between-open', 40],
      ['duduk', 'sujud', 'between-point-ring-pulse', [0.36, 0.4, 0.43, 0.475, 0.49, 0.53, 0.63, 1]],
      ['sujud', 'duduk', 'between-point-ring', [0, 0.06, 0.112, 0.127, 0.145, 0.18, 0.29]],
      ['sujud', 'duduk', 'both-knees', 40],
      ['sujud', 'duduk', 'between-cup', 40],
      ['tasyahud', 'sujud', 'cup-right-knee', 40],
      ['akhir', 'sujud', 'cup-right-knee', 40],
    ],
    true,
  ))

test('Rok, kedua lengan, telapak dan kaus kaki terpisah pada dua tasyahud dan dua waktu salam', async () => {
  const paths = []
  const { start, right, release, left } = salamTiming
  for (const m of ['tasyahud', 'akhir'])
    for (const cup of [false, true])
      for (const knee of [false, true])
        for (const fist of [false, true]) {
          const grip = (action) => withGrip(fist, action, cup, knee)
          // Include the last part of the hand's return to the thigh, before
          // it opens. The smallest gap falls between 35 and 36 percent.
          paths.push([
            m,
            'sujud',
            grip('move'),
            [0.22, 0.27, 0.309, 0.339, 89 / 252, finger.seated, 0.421, finger.ready, finger.firstDip, 1],
          ])
          for (const late of [false, true]) {
            const open = late ? finger.afterSalam : 0
            const done = late ? 1 : finger.beforeSalam
            paths.push([
              'salam',
              m,
              grip(late ? 'after-salam' : undefined),
              [0, (open + done) / 2, start, 0.231, right, release, 0.678, left, 1],
            ])
          }
        }
  await checkSleeves(paths, true)
})

test('Saat salam, putaran kepala menarik bahu tanpa menggeser kelim rok atau melepas manset', async () => {
  const { draw, find } = await model()
  const skirt = find('Rok_mukena')
  const cloth = find('Khimar_sulam')
  const shoulder = find('Mukena_panel_1_5')
  const point = v()
  const garment = [cloth, skirt, ...sides.map((s) => find('Lengan_' + s))]
  for (const m of ['tasyahud', 'akhir']) {
    for (const variant of [undefined, 'cup-right-knee-fist-after-salam']) {
      draw(m, 1, 'sujud', variant)
      const end = garment.map((mesh) => mesh.skeleton.bones.map((bone) => bone.matrixWorld.clone()))
      const centre = shoulder.position.x
      const edge = Array.from({ length: 96 }, (_, i) => skirt.getVertexPosition(27 * 96 + i, v()))
      const frames = 6 * 24
      for (let k = 0; k <= frames; k++) {
        const time = k / frames
        const { joints } = draw('salam', time, m, variant)
        if (!k) {
          for (const [j, mesh] of garment.entries())
            for (const [i, bone] of mesh.skeleton.bones.entries())
              assert.ok(
                bone.matrixWorld.elements.every((x, l) => Math.abs(x - end[j][i].elements[l]) < 1e-5),
                m + ' sambungan ' + bone.name,
              )
        }
        if (k === Math.round(frames * salamTiming.right)) assert.ok(shoulder.position.x < centre - 0.015)
        if (k === Math.round(frames * salamTiming.left)) assert.ok(shoulder.position.x > centre + 0.015)
        for (const [i, p] of edge.entries()) {
          skirt.getVertexPosition(27 * 96 + i, point)
          assert.ok(point.distanceTo(p) < 1e-5 && point.y > 0 && point.y < 0.03)
        }
        for (const [i, sleeve] of garment.slice(2).entries()) {
          sleeve
            .getVertexPosition(sleeve.geometry.attributes.position.count - 1, point)
            .applyMatrix4(sleeve.matrixWorld)
          assert.ok(point.distanceTo(joints[i].wrist) < 0.023)
        }
      }
    }
  }
})

test('Permukaan mukena tidak memotong baju, panggul, atau rok selama perpindahan', async () => {
  const { draw, find } = await model()
  const outer = find('Khimar_sulam')
  const cape = surface(outer)
  const inner = ['Baju_2', 'Pinggang', 'Rok_mukena'].map((name) => [name, surface(find(name))])
  for (const [m, prev, variant] of transfers) {
    // Include the short forward push after the seated pause and the instant
    // when the back panel passes over the heels in either direction.
    for (let frame = 0; frame <= 100; frame++) {
      draw(m, frame / 100, prev, variant)
      const intersects = crosses(cape())
      for (const [part, sample] of inner) {
        assert.ok(!intersects(sample()), [prev, m, variant, frame, part].join(' '))
      }
      if (frame % 5 === 0) {
        outer.computeBoundingSphere()
        for (const { wrist } of pose(m, frame / 100, prev, 1.5, variant).arm) {
          const outward = new Raycaster(wrist.clone().add(v(0, 0, 0.035)), v(0, 0, 1))
          assert.equal(
            outward.intersectObject(outer, false).length,
            0,
            m + ' ruang pergelangan ' + frame,
          )
        }
      }
    }
  }
})

test('Rok tetap mengelilingi lutut, betis dan tumit sejak awal bangkit dari sujud', async () => {
  const { draw, find } = await model()
  const skirt = find('Rok_mukena')
  const ray = new Raycaster()
  const edge = Array.from({ length: 96 }, (_, i) => 27 * 96 + i)
  const point = v()
  for (const [m, prev, variant, seconds] of transfers) {
    if (prev !== 'sujud') continue
    const frames = Math.round(24 * seconds)
    for (let i = 0; i <= frames; i++) {
      const t = i / frames
      const body = pose(m, t, prev, 1.5, variant)
      if (body.leg[0].knee.y > 0.24 || (m !== 'bangkit' && body.bend < 0.06)) break
      draw(m, t, prev, variant)
      skirt.computeBoundingSphere()
      const label = [m, variant, i].join(' ')
      for (const index of edge) {
        skirt.getVertexPosition(index, point)
        assert.ok(point.y > 0 && point.y < 0.03, label + ' kelim di dekat sajadah')
      }
      // No intersecting triangles alone would also pass for a skirt
      // completely outside both feet. Measure coverage from the inside.
      for (const [j, { knee, ankle }] of body.leg.entries()) {
        const out = v(j ? 1 : -1)
        const shin = knee.clone().lerp(ankle, 0.5)
        for (const [from, direction] of [
          [knee, out],
          [knee, v(0, 0, 1)],
          [shin, out],
          [ankle, out],
          [ankle, v(0, 0, -1)],
        ]) {
          ray.set(from, direction)
          const hit = ray.intersectObject(skirt, false)[0]
          assert.ok(hit?.distance > 0.1, label + ' cakupan ' + sides[j])
        }
      }
    }
  }
})

test('Kelim bergerak tanpa lompatan pada 24 bingkai per detik dan menyambung antarposisi', async () => {
  const { draw, find } = await model()
  const cape = find('Khimar_sulam')
  const skirt = find('Rok_mukena')
  const rims = [
    [cape, 0, cape.geometry.index.getX(1)],
    [skirt, 27 * 96, 96],
  ].map(([mesh, start, count]) => ({ mesh, start, last: Array.from({ length: count }, () => v()) }))
  const point = v()
  for (const [m, prev, variant, seconds] of [...bows, ...transfers]) {
    const n = Math.round(24 * seconds)
    for (let i = 0; i <= n; i++) {
      draw(m, i / n, prev, variant)
      for (const { mesh, start, last } of rims)
        for (let j = 0; j < last.length; j++) {
          mesh.getVertexPosition(start + j, point).applyMatrix4(mesh.matrixWorld)
          assert.ok(point.y > 0, m + ' kelim di atas sajadah')
          if (i)
            assert.ok(last[j].distanceTo(point) < 0.11, [mesh.name, prev, m, variant, i, j].join(' '))
          last[j].copy(point)
        }
    }
  }
  for (const [m, prev, variant] of transfers) {
    draw(prev, 1, prev === 'itidal' ? 'ruku' : prev === 'sujud' ? 'itidal' : 'sujud')
    const bones = rims.flatMap(({ mesh }) => mesh.skeleton.bones)
    const end = bones.map((b) => b.matrixWorld.clone())
    draw(m, 0, prev, variant)
    for (const [j, bone] of bones.entries())
      assert.ok(
        bone.matrixWorld.elements.every((x, k) => Math.abs(end[j].elements[k] - x) < 0.001),
        [prev, m, variant, bone.name].join(' '),
      )
  }
})

test('Kelim tertinggal sesuai arah gerak dan kembali persis ke lipatan yang sama saat diulang', async () => {
  const { draw, find } = await model()
  const bones = find('Khimar_sulam').skeleton.bones
  const down = () => draw('sujud', 0.33, 'itidal', 'knees')
  down()
  const before = bones.map((b) => b.position.clone())
  const rear = find('Mukena_panel_11_15')
  const y = rear.position.y
  // Direct rise reverses the knees-first path. The underlying joints match.
  const up = 0.906 - 0.33
  draw('bangkit', up, 'sujud', 'direct')
  assert.ok(
    pose('bangkit', up, 'sujud', 1.5, 'direct').hip.distanceTo(
      pose('sujud', 0.33, 'itidal', 1.5, 'knees').hip,
    ) < 1e-6,
  )
  assert.ok(y > rear.position.y + 0.02)
  draw('akhir', 0.21, 'sujud')
  down()
  for (const [i, b] of bones.entries()) assert.ok(before[i].equals(b.position), b.name)
})

test('Lihat kaki mengikuti kedua tumpuan asli dan kembali ke mukena lengkap', async () => {
  const { scene, find, draw } = await model()
  const child = find('Akhwat')
  const study = prayerSocks(scene)
  const pair = find('Peraga_kaus_kaki')
  for (const [m, prev] of [
    ['sujud', 'itidal'],
    ['duduk', 'sujud'],
    ['tasyahud', 'sujud'],
    ['akhir', 'sujud'],
  ]) {
    for (const p of [0, 0.28, 0.6, 1]) {
      draw(m, p, prev)
      const b = pose(m, p, prev, 1.5)
      study(b, true)
      scene.updateMatrixWorld(true)
      assert.ok(pair.visible && !child.visible)
      for (const side of ['kanan', 'kiri']) {
        const name = 'Kaki_' + side
        const foot = pair.getObjectByName(name)
        const real = child.getObjectByName(name)
        assert.ok(real.matrixWorld.equals(foot.matrixWorld))
        const toes = foot.getObjectByName('Jari_kaki')
        assert.ok(toes.matrixWorld.equals(real.getObjectByName('Jari_kaki').matrixWorld))
        assert.equal(toes.children.length, 0)
        if (p === 1 && m === 'sujud') assert.ok(low(toes) < 0.01)
      }
      study(b, false)
      assert.ok(child.visible && !pair.visible && find('Khimar_sulam').visible)
    }
  }
})

test('Peragaan wudhu menutup kedua lengan hingga pergelangan dan kaki hingga ujungnya', async () => {
  const { find, draw } = await model(true)
  for (const m of ['siap', 'tangan', 'mulut', 'wajah', 'siku', 'usap', 'kaki', 'tutup']) {
    for (let j = 0; j <= 8; j++) {
      const { visible } = draw(m, j / 8)
      assert.ok(visible.includes(find('Rok_wudhu')))
      assert.ok(low(find('Khimar_sulam')) > 0)
      assert.ok(low(find('Rok_wudhu')) > 0)
      for (const side of ['kanan', 'kiri']) {
        const sleeve = find('Lengan_' + side)
        assert.ok(visible.includes(sleeve))
        const { position, color } = sleeve.geometry.attributes
        for (let i = 0; i < position.count; i++) {
          if (
            position.getY(i) > ukuran.lengan - 0.26 &&
            position.getY(i) < ukuran.lengan + ukuran.hasta - 0.002 - 1e-6
          ) {
            // Stop at the wrist seam. The innermost 0.002 belongs to
            // the palm joint under the cuff (float32 vertex precision).
            assert.ok(color.getZ(i) > color.getX(i) * 0.33, m + ' ' + side)
          }
        }
        const foot = find('Kaki_' + side).getObjectByName('Jari_kaki')
        assert.ok(foot.isMesh)
        assert.equal(foot.children.length, 0)
        assert.ok(visible.includes(foot))
      }
    }
  }
  assert.equal(sourceUrl('An-Nur 31'), 'https://quran.com/24/31')
})
test('Rok, kerudung dan penutup kaki akhwat tetap di atas sajadah sepanjang perpindahan', async () => {
  const { draw, find } = await model()
  const paths = new Map()
  for (const opts of [{}, { kneesFirst: true, skipRest: true, earsHigh: true, foldItidal: true }]) {
    const seq = steps('Maghrib', undefined, undefined, opts)
    for (const [j, { motion: m, variant }] of seq.entries()) {
      const prev = seq[j - 1]?.motion
      paths.set([prev, m, variant].join(':'), { m, prev, variant })
    }
  }
  const skirt = find('Rok_mukena')
  assert.equal(skirt.skeleton.bones.length, 56)
  for (const { m, prev, variant } of paths.values()) {
    for (let j = 0; j <= 20; j++) {
      const { visible } = draw(m, j / 20, prev, variant)
      const socks = visible.filter((o) => ['Jari_kaki', 'Tumit_dan_mata_kaki'].includes(o.name))
      assert.equal(socks.length, 4)
      for (const mesh of [skirt, find('Khimar_sulam'), find('Kerudung'), ...socks]) {
        const y = low(mesh)
        assert.ok(y > -0.0001, m + ' ' + j + ' ' + mesh.name + ' ' + y)
      }
      if (m === 'sujud' && j === 20) {
        assert.ok(low(find('Wajah_1')) < 0.002)
        assert.ok(low(skirt) < 0.018)
        for (const toe of socks.filter((o) => o.name === 'Jari_kaki')) assert.ok(low(toe) < 0.01)
      }
    }
  }
})
test('Tumit dan ujung kaki kedua karakter tetap menapak saat rukuk dan i’tidal', async () => {
  for (const example of ['Ikhwan', 'Akhwat']) {
    const { draw, find } = await model(false, false, example)
    for (const [motion, prev] of [
      ['ruku', 'sedekap'],
      ['itidal', 'ruku'],
    ]) {
      for (const p of [0, 0.16, 0.34, 0.52, 0.73, 0.87, 1]) {
        draw(motion, p, prev)
        const center = massCenter(pose(motion, p, prev, 1.5))
        for (const side of sides) {
          const contact = new Box3()
          const point = v()
          find('Kaki_' + side).traverseVisible((part) => {
            if (!part.isMesh) return
            for (let i = 0; i < part.geometry.attributes.position.count; i++) {
              part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld)
              if (Math.abs(point.y) <= 0.008) contact.expandByPoint(point)
            }
          })
          const at = [example, motion, p, side].join(' ')
          assert.ok(contact.min.z < -0.03 && Math.abs(contact.max.z - toeEdge) < 0.01, at)
          assert.ok(center.z > contact.min.z && center.z < contact.max.z, at)
          assert.ok(side === 'kanan' ? contact.max.x < center.x : contact.min.x > center.x, at)
        }
      }
    }
  }
})

test('Pergantian karakter mempertahankan tumpuan, arah kepala dan peragaan telinga', async () => {
  for (const wet of [false, true]) {
    const a = await model(wet),
      b = await model(wet, false, 'Ikhwan')
    const seq = steps(wet ? 'Wudhu' : 'Maghrib', undefined, undefined, {
      betweenIndex: true,
      betweenRing: true,
      leftKnee: true,
      rightKnee: true,
      moveIndex: true,
      kneesFirst: true,
    })
    for (const [i, { motion, variant }] of seq.entries()) {
      const visits = motion === 'kaki' ? [...toeContacts, ...toeContacts.map((p) => p + 0.5)] : []
      for (const p of [0.15, 0.41, 0.77, 1, ...visits]) {
        const args = [motion, p, seq[i - 1]?.motion, variant]
        // The detached teaching foot keeps the original ankle path. The
        // seated boy leans around a real tap, with room for the turned knee.
        const base = pose(motion, p, args[2], 1.5, variant)
        const girl = a.draw(...args, motion === 'kaki').joints
        const boy = b.draw(...args).joints
        const independent = motion === 'kaki' && p < 1
        if (!independent) assert.ok(a.find('Kepala').matrixWorld.equals(b.find('Kepala').matrixWorld))
        else {
          const forward = b.find('Kepala').getWorldDirection(v())
          assert.ok(forward.y < -0.7 && forward.z > 0, 'Kepala menunduk ke arah kaki')
        }
        for (const [j, side] of sides.entries()) {
          const name = 'Kaki_' + side
          const free = independent && j === Number(p >= 0.5)
          if (!free || visits.includes(p))
            assert.ok(a.find(name).matrixWorld.equals(b.find(name).matrixWorld), name)
          else assert.ok(girl[j].ankle.distanceTo(boy[j].ankle) < 0.06)
        }
        // The clothed arms need a wider path. The independent W06 teaching
        // model still shows the original contacts with scalp and ears.
        if (wet) {
          for (const [j, side] of sides.entries()) {
            assert.deepEqual(girl[j].ankle, base.leg[j].ankle)
            if (motion === 'kaki')
              assert.ok(a.find('Peraga_' + side).matrixWorld.equals(a.find('Kaki_' + side).matrixWorld))
            const palm = a.find('Telapak_' + side)
            assert.ok(palm.getWorldPosition(v()).distanceTo(girl[j].wrist) < 1e-6)
            if (motion === 'usap' && p === 0.77)
              assert.ok(Math.abs(girl[j].wrist.x) > Math.abs(boy[j].wrist.x))
            if (motion === 'tangan') assert.ok(girl[j].wrist.distanceTo(boy[j].wrist) < 1e-6)
          }
          if (motion !== 'usap') continue
          const guide = a.draw(...args, true).joints
          // After leaving the ears the rolled sleeves settle outside the shirt.
          if (p === 1) {
            for (const [j, { elbow, wrist }] of guide.entries()) {
              assert.deepEqual(elbow, base.arm[j].elbow)
              assert.deepEqual(wrist, base.arm[j].wrist)
              assert.ok(wrist.distanceTo(boy[j].wrist) < 0.007)
              assert.ok(Math.abs(boy[j].elbow.x) > Math.abs(elbow.x))
            }
            continue
          }
          assert.deepEqual(guide, boy)
        } else assert.deepEqual(girl, boy)
        for (const name of ['Telapak_kanan', 'Telapak_kiri', 'Telunjuk', 'Kelingking', 'Ibu_jari']) {
          assert.ok(a.find(name).matrixWorld.equals(b.find(name).matrixWorld), name)
        }
      }
    }
  }
})
test('Mode gambar akhwat tersedia untuk setiap gambar langkah, pilihan, dan sudut ikhwan', async () => {
  const table = JSON.parse(await readFile('src/poseAkhwat.json', 'utf8'))
  const src = (await readdir('public/pose')).filter((n) => n.endsWith('.webp'))
  const files = new Set(await readdir('public/akhwat')),
    used = new Set()
  const transfers = new Set(
    washBridges.flatMap((b) =>
      b.frames.flatMap(({ file }) => [file + '.webp', 'samping-' + file + '.webp']),
    ),
  )
  for (const id of src) {
    if (transfers.delete(id)) {
      assert.ok(files.has(id), id)
      continue
    }
    const [, key, i] = id.match(/^(.+)-(\d+)\.webp$/)
    const file = table[key]?.[Number(i)] + '.webp'
    assert.ok(files.has(file), id + ' → ' + file)
    used.add(file)
    if (key === 'mulut' || key === 'wajah' || key === 'siku') {
      const alternate = 'samping-' + file
      assert.ok(files.has(alternate), alternate)
      assert.ok(
        !(await readFile('public/akhwat/' + file)).equals(await readFile('public/akhwat/' + alternate)),
        alternate,
      )
      used.add(alternate)
    }
  }
  assert.deepEqual([...transfers], [], 'Gambar perpindahan ikhwan lengkap')
  for (const { frames } of washBridges) {
    for (const frame of frames) {
      assert.equal(washBridge(frame.motion, frame.progress), frame)
      for (const prefix of ['', 'samping-']) {
        const file = prefix + frame.file + '.webp'
        assert.ok(files.has(file), file)
        used.add(file)
      }
    }
  }
  for (const motion of ['tangan', 'kaki']) {
    const { times } = rinseFrames(motion, true)
    assert.ok(times.every((p, i) => i === 0 || p > times[i - 1]))
    for (const b of washBridges.filter((b) => b.motion === motion))
      for (const frame of b.frames) assert.ok(times.includes(frame.progress))
    for (const p of rinseFrames(motion).times) if (!washBridge(motion, p)) assert.ok(times.includes(p))
  }
  for (const motion of ['siap', 'tutup']) {
    let prev = -1
    for (let i = 0; i <= 4 * 60; i++) {
      const progress = washBridge(motion, i / 240).progress
      assert.ok(progress >= prev && Math.abs(progress - i / 240) <= 1 / 32)
      prev = progress
    }
  }
  assert.equal(washBridge('kaki', 0.5).progress, 0.5)
  for (const t of toeContacts)
    for (const side of [0, 0.5]) assert.equal(washBridge('kaki', t + side), undefined)
  assert.equal(files.size, used.size)
  assert.equal(new Set(table.usap).size, 28)
  assert.match(sourceUrl('Wudhu perempuan'), /21176/)
  assert.match(sourceUrl('Gerakan shalat perempuan'), /17736/)
})

test('Jilbab wudhu tetap menutup kepala dan jahitan lengan tidak membuka saat bergerak', async () => {
  const { draw, find } = await model(true)
  const cape = find('Khimar_sulam')
  const ids = cape.geometry.attributes.skinIndex
  const hood = find('Kerudung')
  const ear = surface(find('Wajah_2'))
  const shell = surface(hood)
  const top = surface(cape)
  const body = ['Baju_2', 'Rok_wudhu', 'Pinggang'].map((n) => surface(find(n)))
  const sleeves = sides.map((side, i) => {
    const ob = find('Lengan_' + side)
    const join = cape.skeleton.bones.indexOf(find('Jahitan_wudhu_' + i))
    const seam = []
    for (let j = 0; j < ids.count; j++) if (ids.getX(j) === join) seam.push(j)
    assert.equal(seam.length, 44)
    const hands = []
    find('Telapak_' + side).traverse((o) => {
      if (o.isMesh) hands.push(surface(o))
    })
    return { ob, seam, cloth: surface(ob), hand: () => hands.flatMap((f) => f()) }
  })
  const a = v(),
    b = v()
  for (const { motion, seconds } of steps('Wudhu')) {
    const n = seconds * (['usap', 'tangan', 'mulut', 'kaki'].includes(motion) ? 24 : 6)
    for (let j = 0; j <= n; j++) {
      const label = motion + ' ' + j + '/' + n
      const { joints, visible } = draw(motion, j / n)
      assert.ok(visible.includes(hood) && visible.includes(cape))
      assert.ok(!find('Skema_usap').visible)
      const shawl = top(),
        kerchief = shell()
      assert.ok(!crosses(kerchief)(ear()), label + ' telinga')
      const cloth = crosses(shawl, neighbors)
      const triangles = sleeves.reduce((sum, { seam }) => sum + 2 * seam.length, 0)
      assert.ok(!cloth(shawl.slice(-triangles)), label + ' sambungan bahu')
      const layers = body.map((f) => f())
      const inner = layers.flat()
      assert.ok(!cloth(inner), label + ' kain dalam')
      if (motion === 'kaki') {
        const skirt = layers[1]
        assert.ok(!crosses(skirt, neighbors)(skirt), label + ' lipatan rok')
        assert.ok(!cloth(shawl), label + ' lipatan jilbab')
      }
      const panels = sleeves.map((s) => s.cloth()),
        hands = sleeves.map((s) => s.hand())
      for (const [i, { ob, seam }] of sleeves.entries()) {
        const where = label + ' ' + ob.name
        const arm = panels[i]
        const check = crosses(arm, neighbors)
        assert.ok(!check(arm), where + ' lipatan siku')
        // The middle section must follow the anatomical elbow even when
        // a tight bend would pull a simple circular fillet away from it.
        const elbow = ob.skeleton.bones[11].position
        assert.ok(elbow.distanceTo(joints[i].elbow) < 1e-5, where + ' pusat siku')
        assert.ok(!check(inner), where + ' tubuh')
        assert.ok(!cloth(arm), where + ' jilbab')
        assert.ok(!check(hands[1 - i]), where + ' tangan lain')
        if (!i) assert.ok(!check(panels[1]), where + ' lengan lain')
        assert.ok(!cloth(hands[i]), where + ' telapak')
        for (const [k, id] of seam.entries()) {
          cape.getVertexPosition(id, a).applyMatrix4(cape.matrixWorld)
          ob.getVertexPosition(k, b).applyMatrix4(ob.matrixWorld)
          assert.ok(a.distanceTo(b) < 1e-5, where + ' jahitan ' + k)
        }
        ob.getVertexPosition(ob.geometry.attributes.position.count - 1, a).applyMatrix4(ob.matrixWorld)
        assert.ok(a.distanceTo(joints[i].wrist) < 0.011, where + ' manset')
        assert.ok(
          Math.abs(joints[i].wrist.distanceTo(joints[i].elbow) - ukuran.hasta) < 1e-6,
          where + ' hasta',
        )
      }
    }
  }
})
function sweepGroup(find, names) {
  const meshes = []
  for (const name of names)
    find(name).traverse((o) => {
      if (o.isMesh) meshes.push(sweep(o))
    })
  return () => meshes.flatMap((g) => g())
}
test('Skema kepala W06 memberi ruang untuk kelingking dan telunjuk selama usapan', async () => {
  const { draw, find } = await model(true)
  const profile = sweepGroup(find, ['Skema_kepala', 'Skema_Wajah'])
  const hands = sides.map((side) => sweepGroup(find, ['Telapak_' + side]))
  const n = steps('Wudhu').find((s) => s.motion === 'usap').seconds * 48
  for (let i = 0; i <= n; i++) {
    draw('usap', i / n, 'siku', undefined, true)
    const head = profile()
    for (const [j, take] of hands.entries()) {
      const hand = take()
      assert.ok(!sweptContact(hand, head, 0.0003), i + ' ' + sides[j])
      if ((i / n >= 0.21 && i / n <= 0.6) || (i / n >= 0.75 && i / n <= 0.87))
        assert.ok(sweptContact(hand, head, 0.023), 'Jarak usapan ' + i + ' ' + sides[j])
    }
  }
})
test('Sapuan jilbab wudhu di antara bingkai menjaga jarak dari kedua lengan dan jari', async () => {
  const { draw, find } = await model(true)
  const upper = sweepGroup(find, ['Kerudung', 'Sulam_melati', 'Wajah'])
  const arm = sweepGroup(
    find,
    sides.flatMap((s) => ['Telapak_' + s, 'Lengan_' + s]),
  )
  const hood = find('Kerudung')
  const offsets = () => hood.skeleton.bones.map((b) => b.position.length())
  const n = steps('Wudhu').find((s) => s.motion === 'usap').seconds * 48
  for (let i = 0; i <= n; i++) {
    draw('usap', i / n, 'siku')
    assert.ok(!sweptContact(arm(), upper(), 0.0005), 'W06 ' + i + '/' + n)
    if (!i || i === n) assert.equal(Math.max(...offsets()), 0)
    if (i === 180 || i === 475) assert.ok(Math.max(...offsets()) > 0.003)
  }
  draw('usap', 0.81, 'siku')
  const before = offsets()
  draw('usap', 0.81, 'siku', undefined, true)
  draw('usap', 0.28, 'siku')
  draw('usap', 0.81, 'siku')
  assert.deepEqual(offsets(), before)
})
test('W02 akhwat menyelipkan delapan jari berselang-seling dalam tiga basuhan', async () => {
  const { draw, find } = await model(true)
  const palms = sides.map((side) => find('Telapak_' + side))
  for (let pass = 0; pass < 3; pass++) {
    const { joints } = draw('tangan', (pass + 0.5) / 3)
    const center = joints[0].wrist.clone().lerp(joints[1].wrist, 0.5)
    const local = palms[0].quaternion.clone().slerp(palms[1].quaternion, 0.5).invert()
    const tips = []
    for (const [hand, palm] of palms.entries()) {
      const connected = crosses(surface(palm.getObjectByName('Tangan'))())
      for (const name of ['Telunjuk', 'Tengah', 'Manis', 'Kelingking']) {
        const mesh = palm.getObjectByName(name)
        assert.ok(connected(surface(mesh)()), name + ' bertemu telapak')
        // Centre of the fourteen vertices around the distal pad.
        const tip = v()
        for (let j = 196; j < 210; j++) tip.add(mesh.getVertexPosition(j, v()))
        tip.divideScalar(14).applyMatrix4(mesh.matrixWorld).sub(center).applyQuaternion(local)
        assert.ok((hand ? 1 : -1) * tip.z > 0.018, name)
        tips.push({ hand, y: tip.y })
      }
    }
    tips.sort((a, b) => a.y - b.y)
    for (let i = 1; i < tips.length; i++) {
      assert.notEqual(tips[i].hand, tips[i - 1].hand)
      assert.ok(tips[i].y - tips[i - 1].y > 0.024)
    }
  }
})

test('Lipatan jilbab dan manset wudhu kembali ke bentuk yang sama setelah gerakan diulang', async () => {
  const { draw, find } = await model(true)
  const scarf = find('Kerudung').skeleton.bones
  function folds(motion, p) {
    draw(motion, p)
    for (const bone of scarf.slice(0, 16)) assert.equal(bone.position.length(), 0)
    return ['Kerudung', 'Khimar_sulam', 'Lengan_kanan', 'Lengan_kiri'].map((name) =>
      find(name).skeleton.bones.map((b) => b.matrix.toArray()),
    )
  }
  for (const [motion, p] of [
    ['tangan', 0.5],
    ['mulut', 0.225],
    ['kaki', 0.2],
    ['kaki', 0.8],
  ]) {
    const target = folds(motion, p)
    assert.ok(scarf.some((b) => b.position.length() > 0.003))
    folds('usap', 0.8)
    assert.deepEqual(folds(motion, p), target)
    folds(motion, 1)
    assert.ok(scarf.every((b) => b.position.length() === 0))
  }
})

for (const motion of ['tangan', 'mulut', 'wajah', 'siku']) {
  test('Wudhu akhwat tanpa perpotongan di sela bingkai saat membasuh ' + motion, async () => {
    const { draw, find } = await model(true)
    const upper = sweepGroup(find, ['Kerudung', 'Sulam_melati', 'Wajah', 'Baju_2', 'Rok_wudhu'])
    const cheek = surface(find('Wajah_1'))
    const cape = sweep(find('Khimar_sulam'))
    const checkSleeves = motion === 'tangan' || motion === 'mulut'
    const covered = checkSleeves ? sweepGroup(find, ['Baju_2', 'Rok_wudhu', 'Pinggang']) : null
    const arms = sides.map((side) => ({
      hand: sweepGroup(find, ['Telapak_' + side]),
      cloth: sweep(find('Lengan_' + side)),
      root: find('Telapak_' + side),
    }))
    const frames = steps('Wudhu').find((s) => s.motion === motion).seconds * 48
    for (let i = 0; i <= frames; i++) {
      const label = motion + ' ' + i + '/' + frames
      const { joints } = draw(motion, i / frames)
      const layers = arms.map(({ hand, cloth, root }, k) => {
        const { wrist, elbow } = joints[k]
        const axis = v(1).applyQuaternion(root.quaternion)
        assert.ok(axis.angleTo(wrist.clone().sub(elbow)) < 1.21, label + ' tekukan pergelangan')
        return { hand: hand(), cloth: cloth() }
      })
      const [right, left] = layers.map(({ hand, cloth }) => hand.concat(cloth))
      // The tap outlet is a vertical cylinder at z = 1.05. Keep the
      // fingertips clear while the two cupped hands rise and rotate.
      for (const { hand } of layers) {
        for (const {
          end: { a },
        } of hand) {
          if (a.y > 1.816 && a.z > 0.97 && Math.abs(a.x) < 0.08)
            assert.ok(a.x ** 2 + (a.z - 1.05) ** 2 > 0.071 ** 2, label + ' keran')
        }
      }
      assert.ok(!sweptContact(right, left, 0.0005), label + ' tangan bersilang')
      assert.ok(!sweptContact(right.concat(left), upper(), 0.0005), label + ' kepala dan tubuh')
      // The first row is the shared shoulder seam. The full seam, including
      // the triangles next to each shared vertex, is tested separately.
      const loose = layers.flatMap(({ hand, cloth }) => hand.concat(cloth.slice(2 * 44)))
      const panel = cape()
      assert.ok(!sweptContact(loose, panel, 0.0005), label + ' jilbab')
      if (covered) {
        assert.ok(!sweptContact(panel, covered(), 0.0001), label + ' lapisan dalam')
        // The hand is joined at the cuff. Its heel may touch the band,
        // but it must stay outside all 26 sections above that band.
        for (const { hand, cloth } of layers)
          assert.ok(
            !sweptContact(cloth.slice(0, 26 * 2 * 44), hand, 0.0001),
            label + ' kain di atas manset',
          )
      }
      // Separation alone can pass with a hand floating far away. Check
      // both hands on the forehead, cheek and chin, then all six rubs.
      if (motion === 'mulut' && [85, 131].includes(i % 192)) {
        const skin = cheek().map(({ tri, bounds }) => ({ start: tri, end: tri, bounds }))
        assert.ok(sweptContact(layers[0].hand, skin, 0.024), label + ' jarak ke mulut dan hidung')
      }
      if (motion === 'wajah' && [69, 94, 121].includes(i % 160)) {
        const skin = cheek().map(({ tri, bounds }) => ({ start: tri, end: tri, bounds }))
        for (const { hand } of layers)
          assert.ok(sweptContact(hand, skin, 0.023), label + ' jarak ke wajah')
      }
      if (motion === 'siku' && i % 168 === 124) {
        const held = i < frames / 2 ? 0 : 1
        assert.ok(
          sweptContact(layers[1 - held].hand, layers[held].cloth, 0.023),
          label + ' jarak ke siku',
        )
      }
    }
  })
}
function tipCenter(left) {
  const tip = v()
  for (let i = 196; i < 210; i++) tip.add(left.getVertexPosition(i, v()))
  return tip.divideScalar(14).applyMatrix4(left.matrixWorld)
}

test('W07 alat peraga memisahkan jari kaki sebelum kelingking masuk ke delapan sela', async () => {
  const { find, draw } = await model(true)
  const left = find('Telapak_kiri').getObjectByName('Kelingking')
  const detail = (p) => draw('kaki', p, 'usap', undefined, true)
  const hands = sides.map((s) => sweepGroup(find, ['Telapak_' + s]))
  const frames = steps('Wudhu').find((s) => s.motion === 'kaki').seconds * 48
  for (const [i, side] of sides.entries()) {
    const foot = find('Peraga_' + side)
    for (const [j, t] of toeContacts.entries()) {
      const p = i / 2 + t
      detail(p)
      const tip = tipCenter(left)
      const gap = i ? j : 3 - j
      const label = side + ' sela ' + j
      // Only the two adjacent toes should be close to the inserted tip.
      for (let k = 0; k < 5; k++) {
        const toe = foot.getObjectByName('Peraga_jari_' + (k + 1))
        let d = Infinity
        for (let l = 0; l < toe.geometry.attributes.position.count; l++)
          d = Math.min(d, toe.getVertexPosition(l, v()).applyMatrix4(toe.matrixWorld).distanceTo(tip))
        assert.equal(d < 0.036, k === gap || k === gap + 1, label)
      }
      assert.ok(foot.worldToLocal(tip).y < -0.097, label)
      if (j < 3) {
        detail(p + 1 / 60)
        assert.ok(foot.worldToLocal(tipCenter(left)).y > 0, label + ' lepas')
      }
    }
  }
  const feet = sides.map((s) => sweepGroup(find, ['Peraga_' + s]))
  for (let i = 0; i <= frames; i++) {
    const p = i / frames
    const { visible } = detail(p)
    assert.ok(visible.includes(left))
    const [rightHand, leftHand] = hands.map((read) => read())
    const current = feet[p < 0.5 ? 0 : 1]()
    assert.ok(!sweptContact(rightHand, leftHand, 0.0005), 'tangan ' + i)
    assert.ok(!sweptContact(rightHand.concat(leftHand), current, 0.0005), 'alat peraga ' + i)
  }
})

// Identify sewn neighbours in the bind mesh. A transient contact must
// never count as a shared vertex just because positions happen to agree.
function washStitches(cape, sleeve, join) {
  const ring = new Map()
  const bones = cape.geometry.attributes.skinIndex
  for (let i = 0; i < bones.count; i++) if (bones.getX(i) === join) ring.set(i, ring.size)
  assert.equal(ring.size, 44)
  const sewn = new Map()
  const indices = cape.geometry.index
  for (let i = 0; i < indices.count; i++) {
    const id = ring.get(indices.getX(i))
    if (id === undefined) continue
    const face = Math.floor(i / 3)
    if (!sewn.has(face)) sewn.set(face, [])
    sewn.get(face).push(id)
  }
  const arm = sleeve.geometry.index
  return (a, b) =>
    sewn
      .get(a)
      ?.some((id) => arm.getX(3 * b) === id || arm.getX(3 * b + 1) === id || arm.getX(3 * b + 2) === id)
}

test('Jalur kain wudhu tetap terpisah di antara gambar peralihan dan saat bingkai terlewat', async () => {
  const { draw, find } = await model(true)
  const cape = find('Khimar_sulam')
  const upper = sweep(cape)
  const lower = sweep(find('Rok_wudhu'))
  const inside = sweepGroup(find, ['Baju_2', 'Pinggang', 'Celana_kanan', 'Celana_kiri'])
  const feet = sweepGroup(find, ['Kaki_kanan', 'Kaki_kiri'])
  const arms = sides.map((side, i) => {
    const sleeve = find('Lengan_' + side)
    const join = cape.skeleton.bones.indexOf(find('Jahitan_wudhu_' + i))
    return {
      sewn: washStitches(cape, sleeve, join),
      cloth: sweep(sleeve),
      hand: sweepGroup(find, ['Telapak_' + side]),
    }
  })
  function check(motion, times) {
    // Reset both buffers before each independent window. There is no
    // physical movement between a replay seek and its destination.
    for (const [j, p] of [times[0], ...times].entries()) {
      draw(motion, p)
      const shawl = upper(),
        skirt = lower(),
        body = inside(),
        socks = feet()
      const sleeves = arms.map((arm) => arm.cloth())
      const hands = arms.map((arm) => arm.hand())
      if (!j) continue
      const tag = motion + ' ' + p.toFixed(5)
      assert.ok(!sweptContact(shawl, skirt, 0.006), tag + ' tepi jilbab')
      assert.ok(!sweptContact(shawl, body, 0.001), tag + ' jilbab dan baju dalam')
      assert.ok(!sweptContact(skirt, body.concat(socks), 0.004), tag + ' lapisan rok')
      assert.ok(!sweptContact(sleeves[0], sleeves[1], 0.004), tag + ' lengan bersilang')
      for (const [i, sleeve] of sleeves.entries()) {
        const label = tag + ' ' + sides[i]
        assert.ok(!sweptContact(shawl, sleeve, 0.003, arms[i].sewn), label + ' bahu dan jilbab')
        assert.ok(!sweptContact(sleeve, skirt, 0.004), label + ' lengan dan rok')
        assert.ok(!sweptContact(sleeve, body, 0.001), label + ' lengan dan tubuh')
        assert.ok(!sweptContact(hands[i], sleeves[1 - i], 0.002), label + ' melepas siku')
        assert.ok(!sweptContact(hands[i], skirt, 0.002), label + ' tangan dan rok')
      }
    }
  }
  // Test the longest jumps between consecutive fallback images as well
  // as shorter curved arcs within them. Playback caps a single step at 120 ms.
  for (const { motion, frames } of washBridges)
    check(
      motion,
      frames.map((f) => f.progress),
    )
  const order = steps('Wudhu')
  const windows = [
    ['wajah', 0.26],
    ['siku', 0.46],
    ['siku', 0.96],
    ['usap', 0.965],
    ['kaki', 0.197],
    ['kaki', 0.5],
    ['kaki', 0.92],
  ]
  for (const [motion, p] of windows) {
    const { seconds } = order.find((s) => s.motion === motion)
    for (const interval of [0.12, 1 / 96]) {
      const n = Math.ceil(0.36 / interval)
      check(
        motion,
        Array.from({ length: 2 * n + 1 }, (_, i) => p + ((i - n) * interval) / seconds),
      )
    }
  }
})

test('Kunci Blender mengikuti tepi manset wudhu meski pusat lipatan tidak bergeser', async () => {
  const { scene, find, draw } = await model(true)
  draw('siku', 0.45)
  const nodes = []
  scene.traverse((o) => nodes.push(o))
  const bone = find('Lengan_kanan').skeleton.bones.at(-5)
  const fixed = bone.quaternion.clone()
  const arm = pose('siku', 0.45)
  const keys = clothFrames(nodes, 1, (time) => {
    bone.quaternion.copy(fixed)
    bone.rotateZ(0.08 * Math.sin(Math.PI * time))
    return arm
  })
  assert.ok(keys.includes(0.5))
  assert.ok(keys.every((t, i) => i === 0 || t > keys[i - 1]))
})

test('Tujuh perpindahan wudhu akhwat menyambung hingga jahitan dan ujung jari', async () => {
  const { scene, draw, find } = await model(true)
  const order = steps('Wudhu')
  const snapshot = (m, p) => {
    draw(m, p)
    const frames = new Map()
    scene.traverseVisible((o) => {
      if (o.isMesh || o.isBone) frames.set(o, o.matrixWorld.clone())
    })
    return frames
  }
  for (let i = 1; i < order.length; i++) {
    const start = order[i].motion,
      end = order[i - 1].motion
    const before = snapshot(end, 1)
    const after = snapshot(start, 0)
    assert.equal(before.size, after.size)
    for (const [obj, mat] of before) {
      const next = after.get(obj)
      assert.ok(
        next && mat.elements.every((x, k) => Math.abs(x - next.elements[k]) < 1e-6),
        start + ' ' + obj.name,
      )
    }
    // Carry the same swept triangles across the boundary. Sample at a
    // lower display rate so the intervals between updates are longer.
    const skirt = sweep(find('Rok_wudhu'))
    const top = sweep(find('Khimar_sulam'))
    const hands = sweepGroup(find, ['Telapak_kanan', 'Telapak_kiri'])
    const sleeves = sides.map((side) => sweep(find('Lengan_' + side)))
    const body = sweepGroup(find, [
      'Pinggang',
      'Baju_2',
      'Celana_kanan',
      'Celana_kiri',
      'Kaki_kanan',
      'Kaki_kiri',
    ])
    const head = sweepGroup(find, ['Kerudung', 'Wajah', 'Sulam_melati'])
    for (let j = -8; j <= 8; j++) {
      const p = j < 0 ? 1 + j / (16 * order[i - 1].seconds) : j / (16 * order[i].seconds)
      draw(j < 0 ? end : start, p)
      const tag = end + ' ke ' + start + ' ' + j
      const hem = skirt(),
        shawl = top(),
        inner = body(),
        palms = hands()
      const fabric = sleeves.map((read) => read())
      assert.ok(!sweptContact(hem, inner, 0.0001), tag + ' rok')
      assert.ok(!sweptContact(shawl, inner.concat(hem), 0.0001), tag + ' jilbab')
      assert.ok(
        !sweptContact(fabric.flat().concat(palms), inner.concat(hem, head()), 0.0001),
        tag + ' lengan',
      )
      const loose = fabric.flatMap((layer) => layer.slice(2 * 44))
      assert.ok(!sweptContact(shawl, loose.concat(palms), 0.0001), tag + ' bahu')
    }
  }
})

test('Petunjuk ulang ganti kaki mengikuti telapak pada animasi dan mode gambar', () => {
  const { start, stop } = footChange
  const frames = rinseFrames('kaki', true).times.filter((p) => p >= start && p <= stop)
  assert.equal(frames[0], start)
  assert.equal(frames.at(-1), stop)
  assert.ok(frames.includes(0.5))
  for (const p of [
    ...frames,
    ...Array.from({ length: 481 }, (_, i) => start + (i / 480) * (stop - start)),
  ]) {
    const { side, raise } = footStroke(p)
    const cue = footChangeCue(p, true, true)
    if (p >= stop) assert.equal(cue, '')
    else if (raise === 0) assert.match(cue, /menapak/)
    else assert.match(cue, side < 0 ? /kanan/ : /kiri/)
  }
})

test('Ganti kaki wudhu menapak sebelum mengangkat kaki lain dan kelim turun sesudahnya', async () => {
  const { draw, find } = await model(true)
  const duration = steps('Wudhu').find((s) => s.motion === 'kaki').seconds
  const hem = find('Rok_wudhu').skeleton.bones.slice(-2)
  const socks = sides.map((side) => find('Kaki_' + side).getObjectByName('Jari_kaki'))
  const sample = (time) => {
    const { joints } = draw('kaki', 0.5 + time / duration, 'usap')
    return {
      ankles: joints.map((j) => j.ankle.clone()),
      edge: hem.map((b) => b.position.clone()),
      height: socks.map(low),
    }
  }
  const settled = sample(0)
  let old
  for (let i = -144; i <= 144; i++) {
    const time = i / 96
    const { ankles, height, edge } = sample(time)
    const planted = time < 0 ? 1 : 0
    assert.ok(height[planted] < 0.006 && Math.min(...height) > -0.0001, 'lantai ' + time)
    for (let j = 0; j < 2; j++) {
      if (j === planted || Math.abs(time) <= 0.2)
        assert.ok(ankles[j].distanceTo(settled.ankles[j]) < 1e-6, 'menapak ' + time)
      if (old) assert.ok(edge[j].distanceTo(old[j]) < 0.012, 'kelim ' + time)
    }
    old = edge
  }
  const landed = sample(-0.22)
  assert.ok(landed.edge[0].y > settled.edge[0].y + 0.0007)
  assert.ok(sample(-1).height[0] > 0.12 && sample(1).height[1] > 0.12)
  draw('kaki', 0.7, 'usap', undefined, true)
  assert.deepEqual(sample(0), settled)
})

test('W07 akhwat menumpu pada satu kaki dan mengarahkan kelingking ke delapan sela di atas kaus kaki', async () => {
  const { find, draw } = await model(true)
  const left = find('Telapak_kiri').getObjectByName('Kelingking')
  const frame = (p) => {
    draw('kaki', p, 'usap')
    const foot = find(p < 0.5 ? 'Kaki_kanan' : 'Kaki_kiri')
    return foot.worldToLocal(tipCenter(left))
  }
  const geometry = () =>
    ['Rok_wudhu', 'Khimar_sulam', 'Kerudung', 'Lengan_kanan', 'Lengan_kiri'].flatMap((n) =>
      find(n).skeleton.bones.map((b) => b.matrix.clone()),
    )
  for (const [m, t, p] of [
    ['usap', 1, 0],
    ['tutup', 0, 1],
  ]) {
    draw(m, t)
    const before = geometry()
    frame(p)
    for (const [i, b] of geometry().entries())
      assert.ok(
        b.elements.every((x, j) => Math.abs(x - before[i].elements[j]) < 1e-6),
        m + ' jahitan ' + i,
      )
  }
  for (const [i, side] of sides.entries()) {
    const offset = i / 2
    const positions = [-0.051, -0.004, 0.037, 0.074]
    const other = find('Kaki_' + sides[1 - i])
    for (const [j, t] of toeContacts.entries()) {
      const tip = frame(t + offset)
      assert.ok(Math.abs(tip.x - (i ? positions[j] : -positions[3 - j])) < 0.006, side + ' sela ' + j)
      assert.ok(tip.z > 0.31 && tip.z < 0.36 && tip.y < -0.03, side + ' ujung jari')
      assert.ok(low(other.getObjectByName('Jari_kaki')) < 0.006, side + ' tumpuan')
      if (j < 3) assert.ok(frame(t + offset + 1 / 60).y > tip.y + 0.065, side + ' angkat kelingking')
    }
    for (let k = 0; k <= 162; k++) {
      const b = coveredWash(pose('kaki', offset + k / 324, 'usap'))
      for (const [j, leg] of b.leg.entries()) {
        assert.ok(Math.abs(leg.knee.distanceTo(socket(b, j ? 1 : -1)) - ukuran.paha) < 1e-6)
        assert.ok(Math.abs(leg.knee.distanceTo(leg.ankle) - ukuran.betis) < 1e-6)
        const a = b.arm[j]
        assert.ok(Math.abs(a.shoulder.distanceTo(a.elbow) - ukuran.lengan) < 1e-6)
        assert.ok(v(1).applyQuaternion(a.q).angleTo(a.wrist.clone().sub(a.elbow)) < 1.15)
      }
    }
  }
})

test('W07 akhwat menjaga jarak jilbab, rok, manset, kedua tangan dan kaki di antara bingkai', async () => {
  const { find, draw } = await model(true)
  const read = (...names) => sweepGroup(find, names)
  const skirt = read('Rok_wudhu')
  const shawl = read('Khimar_sulam')
  const lining = read('Pinggang', 'Baju_2', 'Celana_kanan', 'Celana_kiri')
  const upper = read('Kerudung', 'Sulam_melati', 'Wajah')
  const legs = read('Kaki_kanan', 'Kaki_kiri')
  const hands = sides.map((n) => read('Telapak_' + n))
  const sleeves = sides.map((n) => read('Lengan_' + n))
  const rests = sides.map((side) => sweep(find('Telapak_' + side).getObjectByName('Tangan')))
  const frames = steps('Wudhu').find((s) => s.motion === 'kaki').seconds * 48
  for (let i = 0; i <= frames; i++) {
    const label = 'W07 ' + i + '/' + frames
    draw('kaki', i / frames, 'usap')
    const panel = skirt(),
      cape = shawl(),
      inside = lining(),
      socks = legs()
    const palms = hands.map((f) => f()),
      arms = sleeves.map((f) => f())
    const all = arms.flat().concat(palms.flat())
    const separate = (a, b, where) => assert.ok(!sweptContact(a, b, 0.0005), label + ' ' + where)
    separate(panel, inside.concat(socks), 'rok dan lapisan dalam')
    separate(cape, inside.concat(panel), 'jilbab dan rok')
    separate(all, upper().concat(socks, panel, inside), 'lengan dan tubuh')
    separate(palms.flat().concat(...arms.map((a) => a.slice(2 * 44))), cape, 'jilbab dan tangan')
    separate(arms[0].concat(palms[0]), arms[1].concat(palms[1]), 'tangan bersilang')
    for (let j = 0; j < 2; j++)
      separate(palms[j], arms[j].slice(0, 26 * 2 * 44), 'lengan di atas manset')
    // A fingertip near the skirt is not enough. Both palms settle over
    // the knees while the soles are down, then leave with the next wash.
    for (const rest of rests) {
      const palm = rest()
      const offset = Math.abs(i - frames / 2)
      if (offset <= 8) assert.ok(sweptContact(palm, panel, 0.012), label + ' telapak di lutut')
      if (offset === 64) assert.ok(!sweptContact(palm, panel, 0.018), label + ' lepas dari lutut')
    }
    if (i % 648 === 149 || i % 648 === 521)
      for (const palm of palms)
        assert.ok(sweptContact(palm, socks, 0.026), label + ' mendekati mata kaki')
  }
})
