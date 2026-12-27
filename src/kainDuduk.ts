import type { Bone, Vector3 } from 'three'
import { between, mix, v, type Pose } from './gerak.ts'

// Keep the same supports across both sorts of tasyahud, the greeting
// and the start of the next rak'ah. Release the sleeves as the hands push off.
export function seatedLoad(b: Pose) {
  if (
    b.motion !== 'tasyahud' &&
    b.motion !== 'akhir' &&
    b.motion !== 'salam' &&
    !(b.motion === 'bangkit' && b.previous === 'tasyahud')
  )
    return 0
  if (b.motion === 'bangkit') return 1 - between(b.progress, 0.058, 0.215)
  return 1 - between(b.bend, 0.77, 1.59)
}

// The heel and knee carry the skirt from the very first frame of sujud,
// before the wrists take any weight. Use joint height on both routes up.
export function skirtLoad(b: Pose) {
  return 1 - between(b.leg[0].knee.y, 0.24, 0.76)
}

// In a deep fold the back of the thigh rests on the shin. A tube bent
// around each knee would double back through the feet. Spread the same
// skirt rings over both knees and let the rear fall behind the heels.
export function prayerSkirt(b: Pose, past: Pose, side: -1 | 1, hip: Vector3) {
  const right = side < 0
  const { knee, ankle } = b.leg[right ? 0 : 1]
  const roll = between(-b.pelvisRoll, 0.025, 0.495)
  const trail = past.hip.clone().sub(b.hip).clampLength(0, 0.09)
  const heel = Math.min(b.leg[0].ankle.z, b.leg[1].ankle.z)
  const pressing = between(b.bend, 0.47, 0.85)
  const width = right ? 0.282 + 0.047 * roll - 0.043 * pressing : 0.236
  const upright = 1 - between(b.leg[1].pitch, 1.285, 2.12)
  // The folded left foot rolls out before the pelvis follows in tawarruk.
  // Give the side of the skirt room for the forefoot throughout that arc.
  const ankleTurn = right
    ? 0
    : between(b.leg[1].roll ?? 0, 0, 0.155) * (1 - between(b.leg[1].pitch, 1.55, 1.94))
  const rear = heel - mix(0.387, 0.28, roll) + 0.18 * upright
  const steep = between(hip.y - knee.y, 0.33, 0.675)
  const arm = b.arm[right ? 0 : 1]
  const palm = 1 - between(arm.wrist.z - hip.z, 0.37, 0.491)
  const slope = right ? 1.07 + palm * (0.147 + (1.17 - 0.53 * arm.point) * roll) : 1.04 + 0.052 * palm
  const offMat = between(knee.y, 0.16, 0.42)
  const standing = between(hip.y, 0.93, 1.52)
  const extended = between(hip.y - knee.y, 0.48, 0.72)
  const bow = between(b.bend, 0.96, 1.45) * between(hip.y, 1.27, 1.49)
  const drawn = between(knee.z - hip.z, 0.07, 0.204) * between(hip.y, 0.6, 0.94)
  const clearance = 0.018 * between(knee.z - hip.z, 0.35, 0.65) * offMat
  const gather = 0.045 * drawn * between(hip.y, 0.92, 1.04)
  const tuck = 0.055 * drawn + 0.029 * standing * (1 - drawn)
  // Rings 0–10 lie on the thighs, 10–19 roll over both knees and the
  // embroidered edge finishes at ring 27. Heights stay in this order.
  return (bone: Bone, i: number, x: number, z: number) => {
    const over = Math.min(1, i / 10)
    const corner = between(i, 9, right ? 14 : 15)
    const below = between(i, 10, 20)
    const edge = between(i, 19, 27)
    const expand = between(i, 0, 10)
    const sway = Math.sin(Math.PI * over) * 0.26
    const radius = (right ? 0.14 : 0.134) - roll * (right ? 0.018 : 0.022)
    const rise = hip.y + 0.175
    const furthest = knee.z + (right ? 0.156 : 0.127) + 0.029 * edge
    const reach = mix(hip.z + 0.084, knee.z + 0.018, over)
    let front = mix(
      reach + steep * (0.108 + 0.014 * over),
      furthest + steep * (right ? 0.019 : 0.048),
      corner,
    )
    let back = mix(hip.z - 0.19, rear, between(i, 0, 7))
    let y = mix(
      mix(knee.y + radius, rise, (1 - over) ** slope) +
        (0.025 - 0.014 * palm) * Math.sin(Math.PI * over),
      0.068 - 0.056 * edge,
      below,
    )
    // An open palm bears down on the fold just above the left kneecap.
    // Release that fold as the hand lifts for the second prostration.
    if (!right) y -= 0.022 * arm.reachKnee * between(i, 3, 7) * (1 - between(i, 7, 10))
    // Support the relaxed fingers on the descending part of each thigh.
    y += (right ? 0.016 : 0.007) * arm.nearKnee * between(i, 2, 5) * (1 - between(i, 8, 11))
    // Leave space for the moving palm and cuff as they settle over the
    // left knee. Release the fold when the pelvis rolls into tawarruk.
    if (!right)
      y -= 0.003 * (arm.nearKnee + arm.cup) * (1 - roll) * between(i, 2, 5) * (1 - between(i, 7, 10))
    const backLift = right ? 0.131 * roll * Math.sin(Math.PI * Math.min(1, i / 12)) : 0
    let center = mix(hip.x, knee.x, between(i, 0, 7))
    let spread = mix(0.223, width, expand) + 0.021 * edge
    spread += 0.009 * ankleTurn * between(i, 13, 17) * (1 - between(i, 19, 23))
    // Lift the same rings as the knees leave the mat. The upper panel
    // clears the knuckles, the lower one hangs freely down to the instep.
    if (offMat) {
      const fall = between(i, 10, 23)
      const length = 0.012 + standing * 0.158
      const cap = mix(knee.z + 0.065, knee.z + 0.155, between(i, 9, 12))
      const toe = mix(Math.min(knee.z + 0.16, ankle.z + 0.65), ankle.z + 0.27, standing)
      const close = between(i, 12, 23)
      const top = mix(hip.z + 0.224, cap + 0.084 * extended, over)
      const pattern =
        mix(top, knee.z + 0.187, between(i, 10, 13)) -
        gather * between(i, 6, 10) -
        0.042 * standing * (1 - between(i, 4, 7))
      // The thumbs slide across the front of the knees in ruku.
      const shallow = mix(hip.z + 0.192, knee.z + 0.114, over)
      front = mix(front, mix(mix(pattern, toe, close), shallow, bow * (1 - between(i, 15, 20))), offMat)
      const rearWaist = hip.z - 0.242
      const upperBack = mix(rearWaist, knee.z - 0.227, extended * over ** 2)
      const overHeel = Math.min(upperBack, ankle.z - 0.285)
      const behind = mix(upperBack, overHeel, between(i, 2, 8))
      back = mix(back, mix(behind, ankle.z - 0.227, between(i, 8, 20)), offMat)
      const above = mix(rise + 0.02, knee.y + 0.148, over)
      y = mix(y, mix(above, length + (1 - edge) * 0.105, fall), offMat)
      const waist = 0.19 - 0.035 * standing
      const space =
        mix(waist, 0.179, expand) + 0.021 * between(i, 9, 13) * (1 - standing) - tuck * between(i, 1, 5)
      spread = mix(spread, mix(space, 0.245 + 0.07 * standing, close), offMat)
      center = mix(center, mix(mix(hip.x, knee.x, over), ankle.x, close), offMat)
    }
    // Reserve the elliptical section of the pelvis, including the fold
    // allowance and the sideways tilt. Check it after applying inertia.
    const high = (y + backLift * 0.5 + trail.y * sway - hip.y) / 0.227
    const section = Math.sqrt(Math.max(0, 1 - high ** 2))
    const waistZ = hip.z - trail.z * sway
    front = Math.max(front, waistZ + 0.236 * section + (right ? 0 : 0.027 * roll))
    back = Math.min(back, waistZ - 0.249 * section)
    spread = Math.max(spread, 0.366 * section - (center - b.hip.x) * side + clearance)
    const span = (front - back) * 0.5
    bone.position.set(center, y + backLift / 2, (front + back) / 2).addScaledVector(trail, sway)
    bone.rotation.set(Math.PI + Math.atan2(backLift / 2, span), 0, 0)
    bone.scale.set(spread / x, 1, Math.hypot(backLift / 2, span) / z)
  }
}

export function betweenProstrations(b: Pose) {
  return b.motion === 'duduk' || (b.motion === 'sujud' && b.previous === 'duduk')
}

// Bring the front hem behind the forearms. In tawarruk the inner shirt
// shifts left with the pelvis, while the knee and wrist stay further out.
export function seatedCape(b: Pose) {
  const betweenSujud = betweenProstrations(b)
  const pause =
    b.motion === 'bangkit' && b.previous === 'sujud' && b.variant !== 'direct' && b.progress < 0.5
  const resting = betweenSujud || pause ? 1 - between(b.bend, 0.36, 0.75) : seatedLoad(b)
  const floor = skirtLoad(b)
  if (!resting && !floor) return null
  const { hip, bend } = b
  const sb = Math.sin(bend)
  const unwind = resting * (1 - between(bend, 0.127, 0.391))
  const left = (0.104 + 0.046 * between(bend, 0.08, 0.211)) * between(-b.pelvisRoll, 0.071, 0.408)
  const lifting =
    b.motion === 'bangkit' ? 0 : between(bend, 0.16, 0.28) * (1 - between(bend, 0.59, 0.865))
  return (target: Vector3, j: number, x: number, f: number) => {
    const rear = between(-f, 0.11, 0.76) * between(j, 4.5, 8)
    const lifted = floor * (1 - resting) * between(j, 6, 10)
    target.z -= rear * (resting * (0.093 + 0.158 * between(bend, 0.076, 0.4)) + 0.195 * lifted)
    target.x += x * (resting + lifted) * between(j, 4, 8) * (1 - between(f, -0.39, 0.11)) * 0.191
    target.y -= rear * resting * between(j, 9.6, 11) * 0.117
    if (!resting) return
    // Open the upper corners of each armhole in the shoulder plane.
    if (j <= 5 && f >= -0.001 && f < 0.94) {
      const across = Math.asin(f) / (0.3 * Math.PI)
      const yoke =
        mix(0.36, 0.589, across) + (0.035 * (7 - j)) / 5 + Math.max(0, sb - 0.057) * (target.y - hip.y)
      const shoulder = resting * (1 - between(bend, 0.37, 0.73)) * (1 - between(j, 4, 6))
      target.z = mix(target.z, yoke, 0.89 * shoulder)
      target.x += 0.023 * Math.sign(x) * shoulder * between(f, 0.5, 0.8)
    }
    if (j >= 5 && f >= -0.001) {
      // Keep an open fold under each forearm. Spread the lowest
      // panels behind the wrists and fan out towards the mat.
      const s = between(j, 4, 7)
      const fall = (j - 7) / 4
      const centre = between(f, 0.181, 0.844)
      const height = mix(0.687 - 0.632 * fall, hip.y * 0.38 + 0.694 - 0.13 * fall, centre)
      const lateral = mix(hip.x * 0.405, 0.1, between(-b.pelvisRoll, 0.08, 0.4))
      const w = mix(0.764 + 0.057 * fall, 0.583 + 0.019 * fall, between(f, 0.56, 0.91))
      const depth =
        0.282 + 0.22 * f + 0.106 * between(f, 0.85, 1) + 0.031 * fall * (1 - between(f, 0.44, 0.77))
      const press = between(f, 0.14, 0.67) * (0.025 + left * between(x, -0.05, 0.3))
      const pocket = between(f, -0.15, 0.51) * (1 - between(f, 0.59, 0.82)) * (1 - between(j, 7, 10))
      target.lerp(
        v(
          lateral + x * w - 0.078 * pocket * Math.sign(x),
          height - 0.063 * pocket,
          depth + press - 0.026 * pocket,
        ),
        s * unwind,
      )
      // Ease the sleeve's lateral pull over several rows. On the right,
      // the weight shift in tawarruk already opens the side of the cape.
      const side = unwind * (1 - between(f, 0.28, 0.59))
      const pull = side * between(j, 4, 7) * (1 - between(j, 7, 10.6))
      const width = x < 0 ? 0.066 - 0.021 * between(-b.pelvisRoll, 0.1, 0.495) : 0.066
      target.x += Math.sign(x) * width * pull
      const bell = side * between(j, 5, 7) * (1 - between(j, 7, 8.5))
      target.y += 0.023 * bell
      target.z += 0.137 * bell
    }

    // Draw the underarm towards the chest as the elbows clear the lap.
    const tuck =
      lifting *
      between(f, 0.52, 0.8) *
      (1 - between(f, 0.82, 0.94)) *
      between(j, 2, 4) *
      (1 - between(j, 5, 7))
    target.x -= Math.sign(x) * 0.093 * tuck
    target.z -= 0.085 * tuck
    // A flat hand pulls the sleeve back farther than a closed hand.
    const arm = b.arm[x < 0 ? 0 : 1]
    const open = betweenSujud
      ? arm.nearKnee
      : arm.thigh * (1 - between(-b.pelvisRoll, 0.03, 0.25)) * (1 - between(bend, 0.135, 0.339))
    const sweep = open * between(j, 2, 4.5)
    if (!betweenSujud) {
      const inset = sweep * between(j, 4, 7) * between(f, 0.5, 0.8) * (1 - between(f, 0.94, 1))
      target.z -= inset * (x < 0 ? 0.048 : 0.008)
    }
    target.z -= sweep * (0.067 * between(f, -0.3, 0.56) * (1 - between(f, 0.84, 1)))
    // Round the shoulder above the opening, then fold the lower
    // panel back under the forearm to leave space for the cuff.
    target.x +=
      (x > 0 ? 0.031 : 0) *
      sweep *
      between(f, -0.14, 0.32) *
      (1 - between(f, 0.81, 0.95)) *
      between(j, 4, 7)
    target.z +=
      0.029 *
      open *
      between(f, 0.33, 0.57) *
      (1 - between(f, 0.81, 0.95)) *
      between(j, 5, 7) *
      (1 - between(j, 7, 8))
    const inner = between(f, 0.59, 0.8) * (1 - between(f, 0.82, 0.95))
    const side = between(f, 0.34, 0.57) * (1 - between(f, 0.61, 0.81))
    target.z += 0.055 * inner * resting * between(j, 1, 2) * (1 - between(j, 2, 3.6))
    target.z -=
      0.025 *
      side *
      unwind *
      between(j, 7, 8) *
      (1 + (x < 0 ? 1.03 : 2.08) * open * (1 - between(j, 8, 9)))
    target.y -= 0.023 * side * resting * between(j, 5, 7) * (1 - between(j, 7, 9))
    target.z -= 0.028 * resting * between(j, 7, 10) * between(f, 0.77, 0.91) * (1 - between(f, 0.97, 1))
    // Ease the extra fabric below the right armhole into the next row.
    // Its inner edge would otherwise double back when the wrist settles.
    if (x < 0 && j === 8) {
      const weight = side * unwind
      target.x -= 0.012 * weight
      target.y += 0.021 * weight
    }
    // As the hips move left into tawarruk the upper row travels first.
    // Loosen the panel above the hem instead of pinching it at the wrist.
    if (x < 0 && j === 7) target.x -= 0.09 * side * left * (1 - unwind)
    target.z += 0.015 * side * unwind * between(j, 5, 7) * (1 - between(j, 7, 8))
  }
}
