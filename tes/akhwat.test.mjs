import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { Raycaster, Scene } from 'three'
import { prayerSocks } from '../src/mukena.ts'
import { surface, crosses } from './perpotongan.mjs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pose, v, cycle, ukuran } from '../src/gerak.ts'
import { character } from '../src/karakter.ts'
import { steps, sourceUrl } from '../src/materi.ts'

async function model(wet = false, home = false, example = 'Akhwat') {
  const src = await readFile('public/model/ikhwan.glb')
  const gltf = await new GLTFLoader().parseAsync(
    src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength),
    '',
  )
  const scene = new Scene()
  const update = await character(scene, wet, home, gltf.scene, example)
  const find = (n) => scene.getObjectByName(n)
  const draw = (m, p, previous, variant) => {
    const c = cycle(m, p)
    const joints = update(pose(m, p, previous, 1.5, variant), m, c.side, c.t)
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
    const { visible } = draw('usap', p, 'siku')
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
    const { visible } = draw('kaki', p, 'usap')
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
  for (const m of ['tutup', 'siku', 'wajah', 'tangan', 'mulut', 'siap']) {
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
async function checkSleeves(paths, checkLap = false) {
  const { draw, find } = await model()
  const outer = surface(find('Khimar_sulam'))
  const body = ['Baju_2', 'Pinggang', 'Rok_mukena', 'Kerudung'].map((name) => surface(find(name)))
  const lining = sides.map((side) => surface(find('Celana_' + side)))
  const arms = sides.map((side) => surface(find('Lengan_' + side)))
  const hands = sides.map((side) => {
    const parts = []
    find('Telapak_' + side).traverse((mesh) => {
      if (mesh.isMesh) parts.push(surface(mesh))
    })
    assert.ok(parts.length > 1)
    return () => parts.flatMap((sample) => sample())
  })
  for (const [m, prev, variant, n] of paths) {
    for (let frame = 0; frame <= n; frame++) {
      draw(m, frame / n, prev, variant)
      const b = body.map((sample) => sample())
      const check = crosses(outer(), neighbors)
      const panels = arms.map((sample) => sample())
      const palms = hands.map((sample) => sample())
      const skirt = checkLap ? crosses(b[2]) : null
      if (checkLap)
        for (const sample of lining) {
          const leg = sample()
          assert.ok(!check(leg), [m, variant, frame, 'kain luar dan tungkai'].join(' '))
          b.push(leg)
        }
      for (const [i, panel] of panels.entries()) {
        const context = [prev, m, variant, frame + '/' + n, sides[i]].join(' ')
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

test('Tangan dan lengan bebas dari kelim saat turun sujud, bertumpu, duduk dan bangkit', () =>
  checkSleeves(
    [
      ...transfers.map(([m, prev, variant]) => [m, prev, variant, 100]),
      ['sujud', 'itidal', 'fold', 100],
      ['sujud', 'itidal', 'fold-knees', 100],
      ['duduk', 'sujud', 'both-knees', 40],
      ['duduk', 'sujud', 'both-knees-cup-point-ring-pulse', 40],
      ['sujud', 'duduk', 'between-cup', 40],
      ['tasyahud', 'sujud', 'cup-right-knee', 40],
      ['akhir', 'sujud', 'cup-right-knee', 40],
    ],
    true,
  ))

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

test('Kelim bergerak tanpa lompatan pada 24 bingkai per detik dan menyambung antarposisi', async () => {
  const { draw, find } = await model()
  const cape = find('Khimar_sulam')
  const count = cape.geometry.index.getX(1)
  const last = Array.from({ length: count }, () => v())
  const point = v()
  for (const [m, prev, variant, seconds] of transfers) {
    const n = Math.round(24 * seconds)
    for (let i = 0; i <= n; i++) {
      draw(m, i / n, prev, variant)
      for (let j = 0; j < count; j++) {
        cape.getVertexPosition(j, point).applyMatrix4(cape.matrixWorld)
        assert.ok(point.y > 0, m + ' kelim di atas sajadah')
        // Bound the free edge as well as the faster turn above the knee.
        if (i) assert.ok(last[j].distanceTo(point) < 0.11, [prev, m, variant, i, j].join(' '))
        last[j].copy(point)
      }
    }
  }
  for (const [m, prev, variant] of transfers) {
    draw(prev, 1, prev === 'itidal' ? 'ruku' : prev === 'sujud' ? 'itidal' : 'sujud')
    const end = cape.skeleton.bones.map((b) => b.position.clone())
    draw(m, 0, prev, variant)
    for (const [j, bone] of cape.skeleton.bones.entries())
      assert.ok(end[j].distanceTo(bone.position) < 0.001, [prev, m, variant, j].join(' '))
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
  for (const m of ['siap', 'tangan', 'mulut', 'wajah', 'siku', 'tutup']) {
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
test('Pergantian karakter mempertahankan titik tumpu, jari dan arah kepala pada dua latihan', async () => {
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
      for (const p of [0.15, 0.41, 0.77, 1]) {
        const args = [motion, p, seq[i - 1]?.motion, variant]
        assert.deepEqual(a.draw(...args).joints, b.draw(...args).joints)
        for (const name of [
          'Telapak_kanan',
          'Telapak_kiri',
          'Kepala',
          'Kaki_kanan',
          'Kaki_kiri',
          'Telunjuk',
          'Kelingking',
        ]) {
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
  for (const id of src) {
    const [, key, i] = id.match(/^(.+)-(\d+)\.webp$/)
    const file = table[key]?.[Number(i)] + '.webp'
    assert.ok(files.has(file), id + ' → ' + file)
    used.add(file)
  }
  assert.equal(files.size, used.size)
  assert.equal(new Set(table.usap).size, 28)
  assert.match(sourceUrl('Wudhu perempuan'), /21176/)
  assert.match(sourceUrl('Gerakan shalat perempuan'), /17736/)
})
