import { steps } from '../src/materi.ts'

// Subuh ends in iftirasy by default. Maghrib contains both kinds of sitting.
// Sample each distinct animation once, including both entries into salam.
export const sequences = [
  steps('Maghrib'),
  steps('Subuh'),
  steps('Isya', undefined, undefined, { betweenKnees: true }),
  steps('Isya', undefined, undefined, { kneesFirst: true, skipRest: true }),
  steps('Isya', undefined, undefined, { earsHigh: true }),
  steps('Isya', undefined, undefined, { foldItidal: true }),
  steps('Isya', undefined, undefined, { earsHigh: true, foldItidal: true, kneesFirst: true }),
]
for (const [betweenKnees, betweenLeft, betweenRight = 'follow'] of [
  [false, 'follow'],
  [true, 'follow'],
  [false, 'cup'],
  [true, 'cup'],
  [true, 'thigh'],
  [true, 'follow', 'thigh'],
]) {
  if (betweenLeft !== 'follow' || betweenRight !== 'follow')
    sequences.push(steps('Isya', undefined, undefined, { betweenKnees, betweenLeft, betweenRight }))
  for (const betweenRing of [false, true])
    for (const moveBetweenIndex of [false, true])
      sequences.push(
        steps('Isya', undefined, undefined, {
          betweenIndex: true,
          betweenRing,
          betweenKnees,
          betweenLeft,
          betweenRight,
          moveBetweenIndex,
        }),
      )
}
for (const rightKnee of [false, true])
  for (const leftKnee of [false, true])
    for (const clenchHand of [false, true])
      for (const moveIndex of [false, true]) {
        for (const indexAtIllallah of [false, true])
          sequences.push(
            steps('Maghrib', undefined, undefined, {
              leftKnee,
              rightKnee,
              clenchHand,
              moveIndex,
              indexAtIllallah,
              indexAfterSalam: moveIndex,
              earsHigh: indexAtIllallah,
            }),
          )
        sequences.push(
          steps('Subuh', undefined, undefined, {
            leftKnee,
            rightKnee,
            clenchHand,
            indexAfterSalam: moveIndex,
          }),
        )
      }
