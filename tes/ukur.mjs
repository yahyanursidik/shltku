import { pose, cycle } from '../src/gerak.ts'
import { character } from '../src/karakter.ts'
import { Scene, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile } from 'node:fs/promises'
const raw = await readFile('public/model/ikhwan.glb')
const gltf = await new GLTFLoader().parseAsync(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
  '',
)
const s = new Scene(),
  run = await character(s, false, false, gltf.scene)
const flat = (v) =>
  v
    .toArray()
    .map((n) => +n.toFixed(3))
    .join(' ')
for (const m of ['tegak', 'ruku', 'sujud', 'duduk', 'akhir']) {
  let p = pose(m, 1)
  run(p, m, -1, 1)
  s.updateMatrixWorld(true)
  console.log(m)
  s.traverse((o) => {
    if (
      !o.isMesh ||
      ![
        'Wajah_1',
        'Peci_1',
        'Kepala',
        'Baju_2',
        'Tangan',
        'Kaki_kanan',
        'Jari_kaki',
        'Celana_kanan',
        'Lengan_kanan',
        'Tumit_dan_mata_kaki',
        'Tengah',
        'Telunjuk',
        'Kelingking',
      ].includes(o.name)
    )
      return
    let g = o.geometry
    let low = new Vector3(0, 1000, 0),
      near = 100,
      touch = 0
    for (let i = 0; i < g.attributes.position.count; i++) {
      const v = o.getVertexPosition(i, new Vector3()).applyMatrix4(o.matrixWorld)
      if (v.y < low.y) low.copy(v)
      if (m === 'ruku' && ['Tangan', 'Telunjuk', 'Kelingking', 'Tengah'].includes(o.name)) {
        let d = v.distanceTo(p.leg[v.x > 0 ? 1 : 0].knee)
        near = Math.min(d, near)
        if (d < 0.155) touch++
      }
    }
    console.log(
      o.name,
      flat(low),
      near < 100 ? [near.toFixed(2), Math.round((100 * touch) / g.attributes.position.count)] : '',
    )
  })
}
