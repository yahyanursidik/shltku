import { Vector3 } from 'three'

// Positions of the panel centres and cuff supports, in character space.
// Bones use their bind offsets, so a world-space constant cancels in the
// midpoint difference. A point on each hand also catches wrist rotation.
export function clothFrames(nodes, frames, applyPose) {
  const panels = nodes.filter(
    (node) =>
      node.isBone &&
      /Mukena_panel_|Rok_lipat_|Lengan_(kanan|kiri)_lipit_|Jilbab_(lipatan|usap)_/.test(node.name),
  )
  // Use the rendered wrists. The dressed character adjusts both wrists
  // after the base pose has been solved, including the turn between arms.
  const palms = ['kanan', 'kiri'].map((side) =>
    nodes.find((node) => node.isGroup && node.name.includes('Telapak_' + side)),
  )
  // A turning cuff or hem can swing past the lining while its centre
  // hardly moves. Sample the deformed surface in the wudhu rig too.
  const wash = nodes.some((o) => o.isSkinnedMesh && o.material.name === 'Rok_wudhu')
  const cloth = wash
    ? nodes.filter(
        (o) =>
          o.isSkinnedMesh && /^(Khimar_sulam|Rok_wudhu|Lengan_kanan|Lengan_kiri)$/.test(o.material.name),
      )
    : []
  // Seven is coprime with both ring sizes (44 and 96), so neighbouring
  // rows sample different folds all the way around the sleeve or skirt.
  const stride = 7
  const count = cloth.reduce((n, o) => n + Math.ceil(o.geometry.attributes.position.count / stride), 0)
  const tolerance = wash ? 0.00075 : 0.0015
  const probe = new Vector3()
  const sample = (frame) => {
    const pose = applyPose(frame)
    const positions = new Float64Array(3 * (panels.length + 2 + count))
    for (const [i, panel] of panels.entries()) panel.position.toArray(positions, 3 * i)
    for (const [i, arm] of pose.arm.entries())
      probe
        .set(0.25, -0.064, i === 0 ? -0.018 : 0.018)
        .applyQuaternion(palms[i]?.quaternion ?? arm.q)
        .add(palms[i]?.position ?? arm.wrist)
        .toArray(positions, 3 * (panels.length + i))
    let cursor = panels.length + 2
    for (const mesh of cloth) {
      mesh.updateWorldMatrix(true, true)
      for (let i = 0; i < mesh.geometry.attributes.position.count; i += stride) {
        mesh.getVertexPosition(i, probe)
        probe.toArray(positions, 3 * cursor++)
      }
    }
    return positions
  }
  const keys = [0]
  // Subdivide curved arcs only. Always preserve both ends and every whole
  // frame, including the boundaries between Blender's action strips.
  function refine(frame, step, start, end) {
    const half = step / 2
    const middle = sample(frame + half)
    for (let j = 0; j < middle.length; j += 3) {
      const x = middle[j] - (start[j] + end[j]) / 2
      const y = middle[j + 1] - (start[j + 1] + end[j + 1]) / 2
      const z = middle[j + 2] - (start[j + 2] + end[j + 2]) / 2
      if (x * x + y * y + z * z <= tolerance ** 2) continue
      if (half > 0.25) refine(frame, half, start, middle)
      keys.push(frame + half)
      if (half > 0.25) refine(frame + half, half, middle, end)
      break
    }
  }
  let previous = sample(0)
  for (let i = 1; i <= frames; i++) {
    const current = sample(i)
    refine(i - 1, 1, previous, current)
    keys.push(i)
    previous = current
  }
  return keys
}
