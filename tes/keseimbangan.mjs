import { Euler } from 'three'
import { between, socket, ukuran, v } from '../src/gerak.ts'

// Common front edge of the toe contact patches. Checked against the foot
// and sock vertices in akhwat.test.mjs, in the same units as ukuran.
export const toeEdge = 0.366

// Relative weights for the proportions of this rig. They sum to one across
// the trunk, head and both sides. Use only to compare animation revisions.
// Clothing, water and muscle forces are not part of this estimate.
export function massCenter(b, headAdjustment = 0) {
  const center = v()
  const trunk = new Euler(b.bend, 0, b.lean, 'ZXY')
  const local = (p) => p.applyEuler(trunk).add(b.hip)
  center.addScaledVector(local(v(0, 0.48 + b.breath * 0.45, 0)), 0.438 - headAdjustment)

  // Rotate around the same upper-neck pivot as the rendered head.
  const pivot = 0.183 * (1 - between(b.bend, 0.707, 1.494))
  const head = v(0, 0.345 - pivot, 0).applyEuler(new Euler(b.look, b.turn, b.tilt, 'YXZ'))
  head.y += ukuran.leher + b.breath + pivot
  center.addScaledVector(local(head), 0.124 + headAdjustment)

  for (const [i, leg] of b.leg.entries()) {
    const { knee, ankle, pitch, yaw, roll } = leg
    const { shoulder, elbow, wrist, q } = b.arm[i]
    const foot = v(0, -0.052, 0.124).applyEuler(new Euler(pitch, yaw, roll ?? 0, 'YXZ'))
    center.addScaledVector(socket(b, i ? 1 : -1).lerp(knee, 0.45), 0.104)
    center.addScaledVector(knee.clone().lerp(ankle, 0.43), 0.047)
    center.addScaledVector(foot.add(ankle), 0.016)
    center.addScaledVector(shoulder.clone().lerp(elbow, 0.455), 0.027)
    center.addScaledVector(elbow.clone().lerp(wrist, 0.44), 0.018)
    center.addScaledVector(v(0.14, 0, 0).applyQuaternion(q).add(wrist), 0.007)
  }
  return center
}
