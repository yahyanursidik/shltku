import test from 'node:test'
import assert from 'node:assert/strict'
import { steps } from '../src/materi.ts'
import { lessonGuide, readingTime } from '../src/tempo.ts'
import { partAt, parts } from '../src/isyarat.ts'

test('Petunjuk lengkap mendapat waktu baca, urutan dan pose yang sama pada tiap jenjang', () => {
  for (const [level, minimum] of [
    ['PAUD', 3200],
    ['SD 1–3', 2700],
    ['SD 4–6', 2200],
  ]) {
    for (const discrete of [true, false])
      for (const akhwat of [true, false])
        for (const lesson of ['Wudhu', 'Isya']) {
          const list = steps(
            lesson,
            undefined,
            undefined,
            akhwat
              ? {
                  betweenIndex: true,
                  moveBetweenIndex: true,
                  kneesFirst: true,
                  skipRest: true,
                  earsHigh: true,
                  indexAfterSalam: true,
                }
              : undefined,
          )
          for (const [i, s] of list.entries()) {
            const prev = list[i - 1]?.motion
            const g = lessonGuide(
              s,
              prev,
              level,
              akhwat,
              list[i + 1]?.motion === 'salam',
              akhwat,
              discrete,
            )
            const phases = parts(s.motion, prev, s.variant)
            const ms = s.seconds * 1000
            const time = Array(g.intervals.length).fill(0)
            let elapsed = 0
            while (elapsed < ms) {
              const index = g.at(elapsed / ms)
              const now = g.advance(elapsed, 16)
              assert.ok(now > elapsed, s.label)
              time[index] += 16
              elapsed = now
            }
            for (const [i, part] of g.intervals.entries()) {
              assert.ok(part.text)
              assert.ok(
                time[i] >= Math.max(minimum, readingTime(level, part.text)),
                s.label + ' ' + part.text,
              )
              if (phases.length) assert.equal(partAt(phases, g.pose((part.start + part.end) / 2)), i)
            }
            if (level === 'PAUD' && ['tasyahud', 'akhir'].includes(s.motion)) {
              assert.match(g.intervals[1].text, /kiri/)
              assert.match(g.intervals[2].text, /kanan/)
            }
          }
        }
  }
})
