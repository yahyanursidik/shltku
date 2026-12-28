// Sample the same IK and poses as the interactive player for Blender review.
import { readFile, writeFile } from 'node:fs/promises'
import { Scene, AnimationClip, VectorKeyframeTrack, QuaternionKeyframeTrack, Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { tapHandle } from '../../src/panggung.ts'
import { tapAngle } from '../../src/basuhLengan.ts'
import { character } from '../../src/karakter.ts'
import { pose, cycle } from '../../src/gerak.ts'
import { prayerFrames } from '../../src/isyarat.ts'
import { steps } from '../../src/materi.ts'
import { sequences } from '../urutan.mjs'
import { clothFrames } from './selang.mjs'
import { hasFist, delayedSalam, cupsKnee, restsOnRightKnee } from '../../src/variasi.ts'
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = data
      this.onloadend()
    })
  }
}
// Retain the start and end of every clip. Interior samples of the outer
// mukena can be dropped only if glTF interpolation reproduces every original
// sample within 0.00025 model units (translation) or 0.0001 quaternion distance.
function simplifyPanels(track) {
  const { times, values } = track
  const last = times.length - 1
  if (last < 2) return
  const size = track.getValueSize()
  const rotation = size === 4
  const sample = new Float64Array(size)
  const keep = [0]
  const split = (a, b) => {
    let error = (rotation ? 0.0001 : 0.00025) ** 2,
      index = -1
    for (let i = a + 1; i < b; i++) {
      const t = (times[i] - times[a]) / (times[b] - times[a])
      if (rotation) Quaternion.slerpFlat(sample, 0, values, a * size, values, b * size, t)
      let distance = 0
      for (let j = 0; j < size; j++) {
        const at = rotation ? sample[j] : values[a * size + j] * (1 - t) + values[b * size + j] * t
        distance += (at - values[i * size + j]) ** 2
      }
      if (distance > error) {
        index = i
        error = distance
      }
    }
    if (index < 0) return
    split(a, index)
    keep.push(index)
    split(index, b)
  }
  split(0, last)
  keep.push(last)
  if (keep.length === times.length) return
  track.times = Float32Array.from(keep, (i) => times[i])
  track.values = new Float32Array(keep.length * size)
  for (let k = 0; k < keep.length; k++) {
    for (let j = 0; j < size; j++) track.values[k * size + j] = values[keep[k] * size + j]
  }
}

const akhwat = process.argv.includes('--akhwat')
const prefix = akhwat ? 'Akhwat-' : ''
const raw = await readFile('public/model/ikhwan.glb')
const path = new URL('./', import.meta.url)
const seq = sequences.flat()
function clipId(motion, prev, variant) {
  if (motion === 'salam')
    return (
      (prev === 'tasyahud' ? 'salam_subuh' : 'salam') +
      (delayedSalam(variant) ? '_kedua' : '') +
      (hasFist(variant) ? '_genggam' : '') +
      (cupsKnee(variant) ? '_lutut_kiri' : '') +
      (restsOnRightKnee(variant) ? '_lutut_kanan' : '')
    )
  // Keep the combined left placement, grip and movement under the Blender
  // marker name limit when both knees are in view.
  return (
    prayerFrames(motion, prev, variant)
      ?.key.replace('-pegang-kiri', '-pegang')
      .replace('-paha-kiri', '-paha')
      .replace('-terbuka-kiri', '-terbuka')
      .replaceAll('-', '_') ?? motion
  )
}
// The review scene plays the same continuously connected movements as the lesson.
const isya = steps('Isya').map((step, i, list) => ({
  clip: 'Shalat_' + clipId(step.motion, list[i - 1]?.motion),
  label: step.id + ' ' + step.label,
}))
if (!akhwat && !process.argv.includes('--wudhu'))
  await writeFile(new URL('isya.json', path), JSON.stringify(isya, null, 2) + '\n')
const cases = [
  ['Salam-serambi', [{ motion: 'sapa', seconds: 4.5, id: 'Salam' }]],
  ['Wudhu', steps('Wudhu')],
  ['Shalat', seq],
]
for (const [name, ss] of cases) {
  if (process.argv.includes('--wudhu') && name !== 'Wudhu') continue
  if (process.argv.includes('--shalat') && name !== 'Shalat') continue
  // Append teaching diagrams after all eight dressed demonstrations.
  const detail =
    akhwat && name === 'Wudhu' ? ss.filter((s) => s.motion === 'usap' || s.motion === 'kaki') : []
  const motions = [...ss, ...detail]
  const scene = new Scene()
  const gltf = await new GLTFLoader().parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    '',
  )
  const rig = await character(
    scene,
    name === 'Wudhu',
    name === 'Salam-serambi',
    gltf.scene,
    akhwat ? 'Akhwat' : 'Ikhwan',
  )
  const lever = name === 'Wudhu' && !akhwat ? tapHandle(scene.children[0]) : null
  const guides = ['Skema_usap', 'Skema_kaki'].map((key) => scene.getObjectByName(key)).filter(Boolean)
  const nodes = []
  scene.children[0].traverse((o) => {
    o.name = (name + '_' + (o.name || o.material?.name || o.type) + '_' + nodes.length).replace(
      /[^A-Za-z0-9_]/g,
      '',
    )
    nodes.push(o)
  })
  const seen = new Set(),
    clips = []
  const fps = 24
  for (let index = 0; index < motions.length; index++) {
    const { motion, seconds, variant } = motions[index]
    const guide = index >= ss.length
    const prev = guide
      ? ss[ss.findIndex((s) => s.motion === motion) - 1].motion
      : motions[index - 1]?.motion
    const id = guide ? motion + '_detail' : clipId(motion, prev, variant)
    if (seen.has(id)) continue
    seen.add(id)
    const values = nodes.map(() => ({ position: [], quaternion: [], scale: [] }))
    // End on a whole frame. A fractional end leaves a blank sample
    // between successive Blender NLA strips with no extrapolation.
    const f = Math.round(seconds * fps)
    const times = []
    const applyPose = (frame) => {
      const p = frame / f
      const c = cycle(motion, p)
      const body = pose(motion, p, prev, (seconds * frame) / f, variant)
      rig(body, motion, c.side, c.t, guide)
      if (lever) lever.rotation.y = tapAngle(body.water)
      return body
    }
    // Match the half-frame contact tests for both teaching models and
    // the fitted arms, including the turn of the tap at either end.
    const rate = name === 'Wudhu' && (guide || !akhwat) ? 2 : 1
    const frames =
      akhwat && (name === 'Shalat' || (name === 'Wudhu' && !guide))
        ? clothFrames(nodes, f, applyPose)
        : Array.from({ length: f * rate + 1 }, (_, i) => i / rate)
    for (const i of frames) {
      applyPose(i)
      times.push(i / fps)
      nodes.forEach((n, k) => {
        for (const field of Object.keys(values[k])) {
          const cur = n[field].toArray(),
            data = values[k][field]
          if (
            field === 'quaternion' &&
            data.length &&
            cur.reduce((d, x, j) => d + x * data[data.length - 4 + j], 0) < 0
          ) {
            for (let j = 0; j < 4; j++) cur[j] = -cur[j]
          }
          data.push(...cur)
        }
      })
    }
    const tracks = []
    for (const [k, fields] of values.entries()) {
      if (nodes[k].material?.transparent || (!akhwat && nodes[k].parent.visible === false)) continue
      for (const [field, data] of Object.entries(fields)) {
        const ctor = field === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack
        const track = new ctor(nodes[k].name + '.' + field, times, data)
        track.optimize()
        if (nodes[k].name.includes('_Mukena_panel_') && field !== 'scale') simplifyPanels(track)
        tracks.push(track)
      }
    }
    clips.push(new AnimationClip(name + '_' + id, f / fps, tracks))
  }
  rig(pose(ss[0].motion, 0), ss[0].motion, -1, 0)
  // Remove a channel only if it is constant across the entire sequence.
  // A static hold still needs its key when another clip changes that joint.
  const initial = new Map(),
    changing = new Set()
  for (const clip of clips)
    for (const track of clip.tracks) {
      const n = track.getValueSize()
      if (!initial.has(track.name)) initial.set(track.name, track.values.slice(0, n))
      const ref = initial.get(track.name)
      if (track.values.some((v, j) => Math.abs(v - ref[j % n]) > 1e-7)) changing.add(track.name)
    }
  for (const clip of clips) clip.tracks = clip.tracks.filter((t) => changing.has(t.name))
  // Separate hands-on teaching aids for W06 and W07 are keyed during Blender import.
  // glTF cannot animate visibility. Export the diagram as a separate branch.
  for (const guide of guides) guide.visible = true
  scene.updateMatrixWorld(true)
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, animations: clips, trs: true })
  await writeFile(new URL(prefix + name + '.glb', path), new Uint8Array(glb))
  console.log(name, clips.length, 'klip', glb.byteLength, 'byte')
}
