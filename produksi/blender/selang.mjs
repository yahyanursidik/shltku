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
  const probe = new Vector3()
  const sample = (frame) => {
    const pose = applyPose(frame)
    const positions = new Float64Array(3 * (panels.length + 2))
    for (const [i, panel] of panels.entries()) panel.position.toArray(positions, 3 * i)
    for (const [i, arm] of pose.arm.entries())
      probe
        .set(0.25, -0.064, i === 0 ? -0.018 : 0.018)
        .applyQuaternion(palms[i]?.quaternion ?? arm.q)
        .add(palms[i]?.position ?? arm.wrist)
        .toArray(positions, 3 * (panels.length + i))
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
      if (x * x + y * y + z * z <= 0.0015 ** 2) continue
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
