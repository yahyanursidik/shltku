import test from 'node:test'
import assert from 'node:assert/strict'
import { prayers, steps, dhikr, sourceUrl, paudCue } from '../src/materi.ts'
import { readings } from '../src/bacaan.ts'
import { pose, cycle } from '../src/gerak.ts'
import {
  movingIndex,
  laterIndex,
  hasFist,
  delayedSalam,
  atEars,
  cupsKnee,
  restsOnRightKnee,
  pointsBetween,
  ringBetween,
  movesBetween,
  betweenSurface,
  betweenLeftPose,
} from '../src/variasi.ts'
import { fingerClips, liftPhrase, lowerWhen, duaClips, duaTiming, repeatedDua } from '../src/telunjuk.ts'

test('Petunjuk membedakan mengangkat, menurunkan dan menahan tangan sampai posisi mantap', async () => {
  const { handPhase, handCue, lessonPause, stillnessAt, stillnessCue, partAt, parts, prayerFrames } =
    await import('../src/isyarat.ts')
  for (const paud of [false, true])
    for (const alt of [false, true]) {
      const seq = steps('Isya', undefined, undefined, {
        earsHigh: alt,
        foldItidal: alt,
        betweenIndex: alt,
        moveBetweenIndex: alt,
        kneesFirst: alt,
      })
      for (const [i, raised, moving, settled] of [
        [1, 0.428, 0.666, 0.884],
        [3, 0.252, 0.566, 0.91],
        [4, 0.542, 0.754, 0.96],
      ]) {
        const { motion: m, variant } = seq[i]
        const cue = (p) => handCue(m, handPhase(m, p), paud, variant)
        assert.match(cue(raised), alt ? /telinga/ : /bahu/)
        assert.match(cue(moving), i === 3 ? /Bungkukkan/ : /Turunkan/)
        assert.doesNotMatch(cue(moving), /tenang|Pegang/i)
        assert.match(
          cue(settled),
          i === 1 ? /pergelangan/ : i === 3 ? /Pegang/ : alt ? /bersedekap|pergelangan/ : /samping/,
        )
      }
      for (const [i, s] of seq.entries()) {
        const prev = seq[i - 1]?.motion
        const steady = stillnessAt(s.motion, prev, s.variant)
        const pause = ['ruku', 'itidal', 'sujud', 'duduk'].includes(s.motion)
        assert.equal(steady !== undefined, pause)
        assert.equal(lessonPause(s.motion, paud), pause ? (paud ? 3500 : 3000) : 2300)
        assert.equal(!!stillnessCue(s.motion, paud), pause)
        if (!pause) continue
        assert.ok(s.refs.includes('Al-Bukhari 757'))
        const phases = parts(s.motion, prev, s.variant)
        const ready = (p) =>
          phases.length
            ? partAt(phases, p) >= 2 && (s.motion === 'duduk' || partAt(phases, p) === phases.length - 1)
            : handPhase(s.motion, p) === 2
        for (const t of [steady - 1e-6, steady, ...prayerFrames(s.motion, prev, s.variant).times]) {
          assert.equal(ready(t), t >= steady, s.id + ' ' + t)
        }
      }
    }
})
test('Pilihan kedua tangan di antara dua sujud terpisah dari tasyahud pada 147.456 kombinasi', async () => {
  const { access } = await import('node:fs/promises')
  const { prayerFrames, leftFrames, rightFrames } = await import('../src/isyarat.ts')
  const checked = new Set()
  const left = new Set()
  const right = new Set()
  for (const name of Object.keys(prayers))
    for (const seat of name === 'Subuh' ? ['Iftirasy', 'Tawarruk'] : ['Iftirasy']) {
      const base = steps(name, undefined, seat)
      for (const betweenRight of ['follow', 'thigh', 'knee'])
        for (const betweenLeft of ['follow', 'thigh', 'cup'])
          for (let mask = 0; mask < 16384; mask++) {
            const betweenRing = !!(mask & 8192)
            const moveBetweenIndex = !!(mask & 4096)
            const betweenIndex = !!(mask & 2048)
            const betweenKnees = !!(mask & 1024)
            const kneeRight = betweenRight === 'follow' ? betweenKnees : betweenRight === 'knee'
            const rightKnee = !!(mask & 512)
            const leftKnee = !!(mask & 256)
            const clenchHand = !!(mask & 128)
            const moveIndex = !!(mask & 1),
              indexAtIllallah = !!(mask & 2),
              indexAfterSalam = !!(mask & 4)
            const list = steps(name, undefined, seat, {
              betweenRight,
              betweenLeft,
              betweenRing,
              moveBetweenIndex,
              betweenIndex,
              betweenKnees,
              leftKnee,
              rightKnee,
              clenchHand,
              moveIndex,
              indexAtIllallah,
              indexAfterSalam,
              earsHigh: !!(mask & 8),
              foldItidal: !!(mask & 16),
              kneesFirst: !!(mask & 32),
              skipRest: !!(mask & 64),
            })
            for (const [i, s] of list.entries()) {
              assert.deepEqual(s.texts, base[i].texts)
              assert.equal(s.motion, base[i].motion)
              const between = s.id.startsWith('S06') || s.id.startsWith('S07')
              assert.equal(betweenSurface(s.variant) === 'lutut', between && kneeRight)
              assert.equal(pointsBetween(s.variant), between && betweenIndex)
              assert.equal(ringBetween(s.variant), between && betweenIndex && betweenRing)
              assert.equal(
                movesBetween(s.variant),
                s.motion === 'duduk' && betweenIndex && moveBetweenIndex,
              )
              if (between) {
                assert.equal(
                  betweenLeftPose(s.variant),
                  betweenLeft === 'follow' ? (betweenKnees ? 'open' : 'thigh') : betweenLeft,
                )
                if (!kneeRight && !betweenIndex && betweenLeftPose(s.variant) === 'thigh')
                  assert.equal(s.variant, undefined)
              }
              if (s.motion === 'salam') assert.equal(delayedSalam(s.variant), indexAfterSalam)
              if (s.id === 'S08-2') assert.equal(atEars(s.variant), !!(mask & 8))
              assert.equal(
                cupsKnee(s.variant),
                leftKnee && (s.id.startsWith('S09') || s.id === 'S08-2' || s.motion === 'salam'),
              )
              assert.equal(
                restsOnRightKnee(s.variant),
                rightKnee && (s.id.startsWith('S09') || s.id === 'S08-2' || s.motion === 'salam'),
              )
              assert.equal(
                hasFist(s.variant),
                clenchHand && (s.id.startsWith('S09') || s.id === 'S08-2' || s.motion === 'salam'),
              )
              if (!s.id.startsWith('S09')) continue
              const last = list[i + 1].motion === 'salam'
              assert.equal(laterIndex(s.variant), indexAtIllallah)
              assert.equal(movingIndex(s.variant), moveIndex)
              assert.equal(s.refs.includes('An-Nasa’i 1268'), moveIndex)
              assert.equal(s.refs.includes('An-Nasa’i 1265'), !clenchHand)
              assert.equal(s.refs.includes('Muslim 580c'), clenchHand || !leftKnee || !rightKnee)
              assert.equal(s.refs.includes('Muslim 580b'), rightKnee)
              assert.ok(s.focus.includes(rightKnee ? 'di atas lutut kanan' : 'di atas paha kanan'))
              assert.equal(s.refs.includes('Muslim 579b'), leftKnee)
              assert.equal(s.refs.length, new Set(s.refs).size)
              assert.ok(s.focus.includes(leftKnee ? 'Pegang lutut kiri' : 'di atas paha kiri'))
              for (const [gather, frames] of [
                [left, leftFrames],
                [right, rightFrames],
              ]) {
                const detail = frames(s.motion, s.variant)
                if (gather.has(detail.key)) continue
                gather.add(detail.key)
                assert.equal(detail.views.length, 2)
                assert.deepEqual(
                  [...detail.times].sort((a, b) => a - b),
                  detail.times,
                )
                for (let j = 0; j < detail.views.length * detail.times.length; j++)
                  await access('public/pose/' + detail.key + '-' + j + '.webp')
              }
              assert.ok(s.focus.includes(clenchHand ? 'Genggam' : 'lingkaran'))
              assert.ok(
                s.focus.includes(liftPhrase(indexAtIllallah)) &&
                  s.focus.includes(lowerWhen(last, indexAfterSalam)),
              )
              for (const clip of fingerClips(s.variant, last, indexAfterSalam)) {
                const source = clip.nextStep ? i + 1 : i
                const f = prayerFrames(
                  list[source].motion,
                  list[source - 1].motion,
                  list[source].variant,
                )
                assert.equal(f.key.includes('-genggam'), clenchHand)
                assert.equal(f.key.includes('-lutut-kiri'), leftKnee)
                assert.equal(f.key.endsWith('-lutut-kanan'), rightKnee)
                assert.ok(f.times.includes(clip.end) && clip.start < clip.end)
                if (checked.has(f.key)) continue
                checked.add(f.key)
                assert.deepEqual(
                  f.views.filter((v) => v.close).map((v) => !!v.angle),
                  [false, true],
                )
                for (let n = 0; n < f.views.length * f.times.length; n++)
                  await access('public/pose/' + f.key + '-' + n + '.webp')
              }
            }
          }
    }
  assert.equal(checked.size, 112)
  assert.equal(left.size, 8)
  assert.equal(right.size, 16)
  assert.equal(sourceUrl('Muslim 580b'), 'https://sunnah.com/muslim:580b')
  assert.equal(sourceUrl('Muslim 579b'), 'https://sunnah.com/muslim:579b')
  assert.equal(sourceUrl('Muslim 580c'), 'https://sunnah.com/muslim:580c')
  assert.equal(sourceUrl('An-Nasa’i 1265'), 'https://sunnah.com/nasai:1265')
})
test('Letak kedua tangan di antara dua sujud sesuai petunjuk, sumber dan gambar dua sudut hingga kedua telapak kembali menumpu', async () => {
  const { parts, prayerFrames, leftFrames, rightFrames } = await import('../src/isyarat.ts')
  const { betweenLeftCue, betweenRightCue } = await import('../src/telunjuk.ts')
  const { access } = await import('node:fs/promises')
  const source = 'Letak kedua tangan di antara dua sujud'
  assert.equal(sourceUrl(source), 'https://qurangallery.com/maktabah/book/21816')
  const details = new Set(),
    rightDetails = new Set(),
    clips = new Set()
  const verify = async (set, frames) => {
    if (set.has(frames.key)) return
    set.add(frames.key)
    for (let i = 0; i < frames.views.length * frames.times.length; i++)
      await access('public/pose/' + frames.key + '-' + i + '.webp')
  }
  for (const betweenKnees of [false, true])
    for (const betweenRight of ['follow', 'thigh', 'knee'])
      for (const betweenLeft of ['follow', 'thigh', 'cup'])
        for (const betweenIndex of [false, true])
          for (const betweenRing of [false, true])
            for (const moveBetweenIndex of [false, true]) {
              const list = steps('Isya', undefined, undefined, {
                betweenKnees,
                betweenRight,
                betweenLeft,
                betweenIndex,
                betweenRing,
                moveBetweenIndex,
              })
              const i = list.findIndex((s) => s.id === 'S06-1')
              const seat = list[i],
                next = list[i + 1]
              const v = seat.variant
              const detail = leftFrames('duduk', v)
              assert.equal(detail.views.length, 2)
              assert.equal(detail.times.at(-1), betweenIndex ? duaTiming(v).seated : 0.805)
              assert.ok(detail.times.every((p, i) => !i || p > detail.times[i - 1]))
              assert.ok(seat.refs.includes(source))
              assert.ok(!seat.refs.some((ref) => ref.startsWith('Muslim 58')))
              const rightKnee = betweenRight === 'follow' ? betweenKnees : betweenRight === 'knee'
              const right = rightFrames('duduk', v)
              assert.equal(right.views.length, 2)
              assert.deepEqual(right.times.slice(0, detail.times.length), detail.times)
              assert.equal(right.times.at(-1), betweenIndex ? duaTiming(v).raised : 0.805)
              assert.ok(right.times.every((t, i) => !i || t > right.times[i - 1]))
              assert.ok(
                right.key.startsWith('duduk-detail-kanan-' + (rightKnee ? 'lutut' : 'paha') + '-'),
              )
              assert.equal(right.key.endsWith('-lingkaran'), betweenIndex && betweenRing)
              assert.equal(right.key.endsWith('-genggam'), betweenIndex && !betweenRing)
              assert.equal(
                betweenRightCue(v, true),
                'Letakkan tangan kanan di atas ' +
                  (rightKnee ? 'lutut kanan.' : 'paha kanan, dekat lutut.'),
              )
              const left = betweenLeftCue(v, true)
              assert.ok(
                left.includes(
                  betweenLeft === 'cup'
                    ? 'Pegang lutut kiri'
                    : betweenKnees && betweenLeft === 'follow'
                      ? 'atas lutut kiri'
                      : 'atas paha kiri',
                ),
              )
              const phase = parts('duduk', 'sujud', v)[2]
              for (const cue of [seat.cue, seat.focus, paudCue(seat), phase.cue, phase.short]) {
                assert.ok(cue.includes(rightKnee ? 'di atas lutut' : 'di atas paha'), cue)
                if (betweenLeftPose(v) !== (rightKnee ? 'open' : 'thigh'))
                  assert.ok(cue.includes(left), cue)
              }
              const release = parts('sujud', 'duduk', next.variant)[+betweenIndex]
              assert.equal(release.cue.includes('Lepaskan lutut kiri'), betweenLeft === 'cup')
              if (!rightKnee && betweenLeftPose(v) === 'open')
                assert.match(release.cue, /kanan dari paha dan tangan kiri dari lutut/)
              await verify(rightDetails, right)
              await verify(details, detail)
              await verify(clips, prayerFrames('duduk', 'sujud', v))
              await verify(clips, prayerFrames('sujud', 'duduk', next.variant))
            }
  assert.equal(details.size, 6)
  assert.equal(rightDetails.size, 18)
  assert.equal(clips.size, 48)
})
test('Kedua tangan di antara dua sujud mengikuti pilihan hingga dilepas. Rujukan, petunjuk dan gambar luring selaras', async () => {
  const { parts, prayerFrames, handDetail } = await import('../src/isyarat.ts')
  const { access, readFile } = await import('node:fs/promises')
  const surfaceImages = []
  for (const betweenKnees of [false, true]) {
    const list = steps('Isya', undefined, undefined, { betweenKnees })
    const i = list.findIndex((s) => s.motion === 'duduk')
    const seat = list[i],
      next = list[i + 1]
    const surface = betweenKnees ? 'lutut' : 'paha'
    for (const s of [
      paudCue(seat),
      seat.focus,
      seat.cue,
      ...['short', 'cue'].map((k) => parts('duduk', 'sujud', seat.variant).at(-1)[k]),
    ])
      assert.ok(s.includes(betweenKnees ? 'di atas lutut' : 'di atas paha, dekat lutut'), s)
    assert.ok(parts('sujud', 'duduk', next.variant)[0].cue.includes('dari ' + surface))
    assert.ok(seat.refs.includes('Al-Bukhari 757') && seat.refs.includes('Ibnu Baz 23669'))
    assert.ok(!seat.refs.some((ref) => ref.startsWith('Muslim 58')))
    assert.equal(new URL(sourceUrl('Ibnu Baz 23669')).hostname, 'binbaz.org.sa')
    assert.ok(sourceUrl('Ibnu Baz 23669').includes('/fatwas/23669/'))
    for (const [item, prev] of [
      [seat, 'sujud'],
      [next, 'duduk'],
    ]) {
      const frames = prayerFrames(item.motion, prev, item.variant)
      assert.equal(frames.key.endsWith('-tangan-lutut'), betweenKnees)
      for (let j = 0; j < frames.times.length * frames.views.length; j++)
        await access('public/pose/' + frames.key + '-' + j + '.webp')
      if (item === seat) {
        const frame = frames.times.indexOf(handDetail(item.motion).at)
        assert.ok(frame >= 0)
        for (const [k, view] of frames.views.entries())
          if (view.close)
            surfaceImages.push(
              await readFile(
                'public/pose/' + frames.key + '-' + (k * frames.times.length + frame) + '.webp',
              ),
            )
      }
    }
  }
  assert.equal(surfaceImages.length, 4)
  for (let i = 0; i < 2; i++) assert.ok(!surfaceImages[i].equals(surfaceImages[i + 2]))
})
test('Isyarat saat berdoa memiliki rujukan fikih, tahap angkat dan lepas serta gambar tersendiri', async () => {
  const { parts, prayerFrames } = await import('../src/isyarat.ts')
  const { access, readFile } = await import('node:fs/promises')
  for (const betweenKnees of [false, true]) {
    const flat = steps('Isya', undefined, undefined, { betweenKnees })
    const raised = steps('Isya', undefined, undefined, { betweenKnees, betweenIndex: true })
    for (const [i, s] of raised.entries()) {
      if (!pointsBetween(s.variant)) {
        assert.deepEqual(s, flat[i])
        continue
      }
      const prev = raised[i - 1].motion
      const phases = parts(s.motion, prev, s.variant)
      const frames = prayerFrames(s.motion, prev, s.variant)
      assert.equal(phases.length, 4)
      assert.ok(frames.key.endsWith('-telunjuk'))
      assert.ok(phases.every((phase) => frames.times.includes(phase.at)))
      assert.deepEqual(
        [...new Set(frames.times)].sort((a, b) => a - b),
        frames.times,
      )
      if (s.motion === 'duduk') {
        for (const cue of [s.cue, s.focus, paudCue(s), phases.at(-1).cue, phases.at(-1).short])
          assert.match(cue, /angkat telunjuk kanan/i)
        assert.ok(s.refs.includes('Penjelasan Ibnu Utsaimin') && !s.refs.includes('Ibnu Baz 20925'))
        assert.ok(flat[i].refs.includes('Ibnu Baz 20925'))
        assert.ok(!s.refs.some((ref) => ref.startsWith('Muslim 58')))
        assert.deepEqual(s.texts, ['takbir', 'ampun'])
      } else {
        assert.equal(prev, 'duduk')
        assert.match(phases[0].cue, /turunkan telunjuk kanan/i)
        assert.match(phases[2].cue, /di sajadah/)
      }
      if (s.rakaat !== 1) continue
      for (let j = 0; j < frames.times.length * frames.views.length; j++)
        await access('public/pose/' + frames.key + '-' + j + '.webp')
      const still = (p) =>
        readFile(
          'public/pose/' +
            frames.key +
            '-' +
            (3 * frames.times.length + frames.times.indexOf(p)) +
            '.webp',
        )
      assert.ok(!(await still(phases[0].at)).equals(await still(phases.at(-1).at)))
    }
  }
  assert.ok(sourceUrl('Ibnu Baz 20925').includes('/fatwas/20925/'))
  assert.ok(sourceUrl('Penjelasan Ibnu Utsaimin').includes('/fatwa/35385/'))
  assert.equal(
    sourceUrl('Perbedaan pendapat tentang telunjuk'),
    'https://islamqa.info/ar/answers/279700',
  )
})
test('Gerak saat doa hanya mengubah S06. Empat cuplikan dan setiap tahap bisa dilihat luring di paha dan lutut', async () => {
  const { access, readFile } = await import('node:fs/promises')
  const { parts, prayerFrames, partAt } = await import('../src/isyarat.ts')
  for (const betweenKnees of [false, true]) {
    const list = (betweenIndex, moveBetweenIndex) =>
      steps('Isya', undefined, undefined, { betweenKnees, betweenIndex, moveBetweenIndex })
    assert.deepEqual(list(false, true), list(false, false))
    const still = list(true, false),
      pulse = list(true, true)
    for (const [n, step] of pulse.entries()) {
      if (step.motion !== 'duduk') {
        assert.deepEqual(step, still[n])
        continue
      }
      assert.deepEqual(step.texts, ['takbir', 'ampun'])
      assert.match(paudCue(step), /Gerakkan pelan/)
      assert.match(paudCue(still[n]), /Tahan/)
      assert.match(step.focus, /Turunkan setelah doa/)
      assert.ok(
        step.refs.includes('Isyarat saat berdoa') && !still[n].refs.includes('Isyarat saat berdoa'),
      )
      assert.equal(sourceUrl('Isyarat saat berdoa'), 'https://islamqa.info/ar/answers/121658')
      if (step.rakaat !== 1) continue
      const stages = parts('duduk', 'sujud', step.variant)
      const frames = prayerFrames('duduk', 'sujud', step.variant)
      assert.equal(stages.length, 6)
      assert.equal(stages[4].at, repeatedDua.relax)
      assert.equal(step.seconds, repeatedDua.seconds)
      assert.deepEqual(
        [...new Set(frames.times)].sort((a, b) => a - b),
        frames.times,
      )
      for (const [i, s] of stages.entries()) {
        assert.equal(partAt(stages, s.at), i)
        assert.ok(frames.times.includes(s.at))
      }
      const file = (i) => 'public/pose/' + frames.key + '-' + i + '.webp'
      for (let i = 0; i < frames.views.length * frames.times.length; i++) await access(file(i))
      const close = (t) => readFile(file(frames.times.length + frames.times.indexOf(t)))
      assert.ok(!(await close(repeatedDua.raised)).equals(await close(repeatedDua.relax)))
      for (const seat of [step, still[n]]) {
        const timing = duaTiming(seat.variant)
        const clips = duaClips(seat.variant)
        assert.deepEqual(
          clips.map((c) => c.label),
          ['Bentuk', 'Angkat', seat === step ? 'Gerakkan' : 'Tahan', 'Turunkan'],
        )
        assert.equal(clips[0].start, timing.seated)
        for (const c of clips) {
          const src = c.nextStep ? pulse[n + 1] : seat
          const f = prayerFrames(src.motion, c.nextStep ? 'duduk' : 'sujud', src.variant)
          assert.ok(c.start < c.end && f.times.includes(c.start) && f.times.includes(c.end))
        }
      }
    }
  }
})
test('Pilihan lingkaran mengikuti tumpuan, isyarat, petunjuk, dan gambar hingga telapak terbuka kembali', async () => {
  const { access, readFile } = await import('node:fs/promises')
  const { parts, prayerFrames } = await import('../src/isyarat.ts')
  const checked = new Set()
  for (const betweenKnees of [false, true])
    for (const moveBetweenIndex of [false, true]) {
      const list = (betweenIndex, betweenRing) =>
        steps('Isya', undefined, undefined, {
          betweenIndex,
          betweenRing,
          betweenKnees,
          moveBetweenIndex,
          clenchHand: true,
        })
      assert.deepEqual(list(false, true), list(false, false))
      const ring = list(true, true),
        closed = list(true, false)
      for (const [i, s] of ring.entries()) {
        const base = closed[i]
        if (!pointsBetween(s.variant)) {
          assert.deepEqual(s, base)
          continue
        }
        assert.ok(ringBetween(s.variant) && !ringBetween(base.variant))
        assert.deepEqual(s.texts, base.texts)
        assert.equal(s.seconds, base.seconds)
        const prev = ring[i - 1].motion
        const phases = parts(s.motion, prev, s.variant)
        if (s.motion === 'duduk') {
          for (const cue of [s.cue, s.focus, paudCue(s), phases[3].cue, phases[3].short])
            assert.match(cue, /Lingkarkan ibu jari dan jari tengah kanan/)
          assert.match(base.focus, /Genggam jari kanan selain telunjuk/)
          assert.ok(s.refs.includes('Bentuk tangan di antara dua sujud'))
          assert.match(sourceUrl('Bentuk tangan di antara dua sujud'), /fatwa\/41746\//)
        } else assert.match(phases[0].cue, /Buka telapak/)
        const f = prayerFrames(s.motion, prev, s.variant)
        if (checked.has(f.key)) continue
        checked.add(f.key)
        const other = prayerFrames(s.motion, prev, base.variant)
        assert.deepEqual(f.times, other.times)
        assert.deepEqual(f.views, other.views)
        for (let n = 0; n < f.times.length * f.views.length; n++)
          await access('public/pose/' + f.key + '-' + n + '.webp')
        const at = s.motion === 'duduk' ? f.times.indexOf(0.916) : 0
        const image = (k) => readFile('public/pose/' + k + '-' + (f.times.length + at) + '.webp')
        assert.ok(!(await image(f.key)).equals(await image(other.key)))
      }
    }
  assert.equal(checked.size, 6)
})
for (const [salat, count] of Object.entries(prayers)) {
  test(salat + ' memiliki urutan per rakaat yang utuh', () => {
    const list = steps(salat)
    const num = (id) => list.filter((s) => s.id.startsWith(id)).length
    for (const k of ['S01', 'S10', 'S00']) assert.equal(num(k), 1)
    assert.equal(num('S09'), count === 2 ? 1 : 2)
    assert.equal(num('S08'), count - 1)
    assert.equal(list.filter((s) => s.texts.includes('istiftah')).length, 1)
    assert.equal(list.filter((s) => s.motion === 'sujud').length, count * 2)
    for (const s of list) {
      if (!['ruku', 'itidal', 'sujud', 'duduk'].includes(s.motion)) continue
      assert.ok(
        s.refs.some((ref) => sourceUrl(ref) === 'https://sunnah.com/bukhari:757'),
        s.id,
      )
    }
    assert.equal(list.filter((s) => s.texts.includes('pembuka')).length, 2)
    assert.equal(list.at(-2).label, 'Tasyahud akhir')
    assert.equal(list.at(-1).label, 'Salam')
    for (let i = 1; i <= count; i++) {
      const sequence = list.filter((s) => s.rakaat === i).map((s) => s.id.slice(0, 3))
      assert.deepEqual(sequence, [
        ...(i === 1 ? ['S01'] : []),
        'S02',
        'S03',
        'S04',
        'S05',
        'S06',
        'S07',
        ...(i === count || i === 2 ? ['S09'] : []),
        i === count ? 'S10' : 'S08',
      ])
      assert.equal(
        list.find((s) => s.id === 'S02-' + i).voice,
        i < 3 && ['Subuh', 'Maghrib', 'Isya'].includes(salat) ? 'Jahr' : 'Sirr',
      )
    }
  })
}
test('Wudhu, hitungan contoh dan sisi tubuh', () => {
  const ws = steps('Wudhu')
  assert.equal(ws.length, 8)
  assert.deepEqual(
    ws.map((s) => cycle(s.motion, 0).times),
    [1, 3, 3, 3, 6, 1, 6, 1],
  )
  for (const m of ['siku', 'kaki']) {
    assert.equal(cycle(m, 0.499).side, -1)
    assert.equal(cycle(m, 0.5).side, 1)
    assert.equal(cycle(m, 1).idx, 5)
  }
})
test('Dua rangkaian dzikir tetap terpisah', () => {
  for (const d of Object.values(dhikr))
    assert.equal(
      d.reduce((s, item) => s + item[1], 0),
      100,
    )
  assert.equal(dhikr.A.at(-1)[0], 'tahlil')
  assert.deepEqual(dhikr.B.at(-1), ['takbir', 34])
})
test('Semua langkah punya teks terhubung, referensi, dan koordinat valid', () => {
  for (const r of Object.values(readings)) {
    assert.ok(r.arab && r.latin && r.arti && r.ref)
    assert.doesNotMatch(sourceUrl(r.ref), /undefined/)
  }
  for (const lesson of ['Wudhu', ...Object.keys(prayers)]) {
    const ss = steps(lesson, ['Nas', 'Ikhlas'])
    for (const [i, s] of ss.entries()) {
      for (const key of s.texts) assert.ok(readings[key], key)
      assert.ok(s.refs.length)
      for (const ref of s.refs) assert.doesNotMatch(sourceUrl(ref), /undefined/)
      for (let t = 0; t <= 100; t++) {
        const model = pose(s.motion, t / 100, ss[i - 1]?.motion)
        assert.ok(!JSON.stringify(model).includes('NaN'))
        for (const limb of model.arm) assert.ok(limb.wrist.toArray().every(Number.isFinite))
      }
    }
  }
})

test('Pilihan dzikir setelah wudhu berdiri sendiri dan tidak menjadi langkah tambahan', async () => {
  const { afterWudu, groups } = await import('../src/bacaan.ts')
  const stepsW = steps('Wudhu')
  assert.deepEqual(groups.Wudhu, ['basmalah', 'syahadat'])
  assert.deepEqual(
    stepsW.flatMap((s) => s.texts),
    groups.Wudhu,
  )
  assert.equal(readings.basmalah.ref, 'An-Nasa’i 78')
  assert.deepEqual(
    afterWudu.map(([key]) => readings[key].ref),
    ['Muslim 234a', 'Muslim 234b'],
  )
  assert.deepEqual(
    stepsW.at(-1).refs,
    afterWudu.map(([key]) => readings[key].ref),
  )
  assert.equal(sourceUrl('Ibnu Majah 439'), 'https://sunnah.com/ibnmajah:439')
  assert.notEqual(...afterWudu.map(([key]) => readings[key].arab))
})
test('Mode gambar tetap memperlihatkan usapan kembali dan kedua tahap gerak jari', async () => {
  const { wipeView, wipeViews } = await import('../src/usap.ts')
  const indices = Array.from({ length: 1001 }, (_, j) => wipeView(j / 1000))
  assert.deepEqual(
    indices.filter((n, i) => n !== indices[i - 1]),
    [0, 1, 2, 3, 2, 1, 4, 5, 6],
  )
  assert.deepEqual(wipeViews.map(wipeView), [0, 1, 2, 3, 4, 5, 6])
})

test('Pilihan bacaan shalat memakai riwayat tersendiri dan tidak mengganti takbir atau menambah langkah', async () => {
  const { alternatives, groups, readingGuide } = await import('../src/bacaan.ts')
  const refs = {
    istiftah: ['Al-Bukhari 744', 'Muslim 601'],
    ruku: ['Muslim 772', 'Al-Bukhari 794', 'Muslim 487a'],
    tahmid: ['Al-Bukhari 789', 'Al-Bukhari 735', 'Al-Bukhari 799'],
    sujud: ['Muslim 772', 'Al-Bukhari 794', 'Muslim 487a', 'Muslim 483'],
    tasyahud: ['Muslim 402a', 'Muslim 403a'],
    shalawat: ['Al-Bukhari 6357', 'Al-Bukhari 3370'],
    doa: ['Muslim 588a', 'Al-Bukhari 834'],
  }
  assert.equal(alternatives.takbir, undefined)
  for (const [key, expected] of Object.entries(refs)) {
    assert.ok(readingGuide[key] && Object.values(groups).flat().includes(key))
    assert.equal(alternatives[key][0][0], key)
    assert.deepEqual(
      alternatives[key].map(([id]) => readings[id].ref),
      expected,
    )
    assert.equal(new Set(alternatives[key].map(([id]) => readings[id].arab)).size, expected.length)
  }
  for (const lesson of Object.keys(prayers)) {
    const ss = steps(lesson)
    for (const s of ss.filter((s) => s.id.startsWith('S09'))) {
      const final = s.rakaat === prayers[lesson]
      assert.equal(s.motion, final && s.rakaat > 2 ? 'akhir' : 'tasyahud')
      assert.deepEqual(
        s.texts,
        final ? ['takbir', 'tasyahud', 'shalawat', 'doa'] : ['takbir', 'tasyahud'],
      )
    }
    assert.ok(ss.filter((s) => s.id.startsWith('S06')).every((s) => s.motion === 'duduk'))
  }
})
test('Setiap sudut pandang dan pose tangan shalat tersedia di mode gambar', async () => {
  const { prayerFrames, handDetail, nearestFrame } = await import('../src/isyarat.ts')
  const { access } = await import('node:fs/promises')
  const names = new Set()
  for (const lesson of Object.keys(prayers)) {
    const list = steps(lesson)
    for (const [i, s] of list.entries()) {
      const frames = prayerFrames(s.motion, list[i - 1]?.motion)
      if (!frames) continue
      const { times, key, angles } = frames
      const focus = handDetail(s.motion)
      if (focus) assert.ok(s.close && times.includes(focus.at))
      const views = angles ? 4 : s.close ? 2 : 1
      times.forEach((t, j) => assert.equal(nearestFrame(times, t), j))
      for (let n = 0; n < times.length * views; n++) names.add(key + '-' + n)
    }
  }
  for (const name of names) await access(new URL('../public/pose/' + name + '.webp', import.meta.url))
})

test('Pilihan tawarruk hanya mengganti duduk terakhir Subuh dan mempertahankan bacaan serta salam', () => {
  for (const lesson of Object.keys(prayers)) {
    const defaults = steps(lesson),
      alt = steps(lesson, undefined, 'Tawarruk')
    if (lesson !== 'Subuh') {
      assert.deepEqual(defaults, alt)
      continue
    }
    assert.equal(defaults.at(-2).motion, 'tasyahud')
    assert.equal(alt.at(-2).motion, 'akhir')
    assert.deepEqual(defaults.at(-2).texts, alt.at(-2).texts)
    assert.deepEqual(defaults.slice(0, -2), alt.slice(0, -2))
    assert.deepEqual(defaults.at(-1), alt.at(-1))
  }
})
test('Setiap detail kaki memiliki dua sudut gambar untuk sujud, duduk dan kedua bentuk tasyahud', async () => {
  const { prayerFrames, footDetail } = await import('../src/isyarat.ts')
  const { access } = await import('node:fs/promises')
  for (const [m, prev] of [
    ['sujud', 'itidal'],
    ['sujud', 'duduk'],
    ['duduk', 'sujud'],
    ['tasyahud', 'sujud'],
    ['akhir', 'sujud'],
  ]) {
    const detail = footDetail(m),
      seq = prayerFrames(m, prev)
    assert.ok(seq.feet && seq.angles && seq.times.includes(detail.at))
    for (let i = seq.times.length * 4; i < seq.times.length * 6; i++)
      await access(new URL('../public/pose/' + seq.key + '-' + i + '.webp', import.meta.url))
  }
})

test('Rujukan kepala dan arah pandangan serta kedua sudut panduan tersedia untuk semua rakaat', async () => {
  const { prayerFrames, gazeDetail, salamSide } = await import('../src/isyarat.ts')
  const { access } = await import('node:fs/promises')
  const checked = new Set()
  const refs = {
    sedekap: 'Al-Bukhari 750',
    ruku: 'Muslim 498',
    sujud: 'Al-Bukhari 812',
    tasyahud: 'An-Nasa’i 1160',
    akhir: 'An-Nasa’i 1160',
    salam: 'Muslim 582',
  }
  for (const prayer of Object.keys(prayers)) {
    const list = steps(prayer)
    for (const [i, step] of list.entries()) {
      const m = step.motion
      if (!refs[m]) continue
      const detail = gazeDetail(m)
      assert.ok(step.refs.includes(refs[m]))
      const { views, key, times } = prayerFrames(m, list[i - 1]?.motion)
      if (checked.has(key)) continue
      assert.ok(times.includes(detail.at))
      assert.deepEqual(
        views.filter((v) => v.gaze).map((v) => !!v.angle),
        [false, true],
      )
      for (let j = 0; j < views.length * times.length; j++)
        await access(new URL('../public/pose/' + key + '-' + j + '.webp', import.meta.url))
      if (m === 'salam') assert.deepEqual(times.map(salamSide), [0, 0, 0, 1, 1, 1, 0, 2, 2])
      checked.add(key)
    }
  }
  assert.equal(checked.size, 8)
})

test('Setiap tahap turun, duduk dan bangkit punya dua gambar luring dan satu takbir perpindahan', async () => {
  const { parts, partAt, prayerFrames } = await import('../src/isyarat.ts')
  const { access } = await import('node:fs/promises')
  for (const name of Object.keys(prayers)) {
    const list = steps(name)
    for (const [i, s] of list.entries()) {
      const prev = list[i - 1]?.motion
      const phases = parts(s.motion, prev)
      if (!['sujud', 'duduk', 'bangkit'].includes(s.motion)) {
        assert.equal(phases.length, 0)
        continue
      }
      const { times, key, views } = prayerFrames(s.motion, prev)
      assert.equal(s.texts.filter((id) => id === 'takbir').length, 1)
      if (s.motion === 'bangkit') {
        assert.deepEqual(s.texts, ['takbir'])
        assert.ok(s.refs.includes(s.rakaat === 2 ? 'Al-Bukhari 739' : 'Al-Bukhari 824'))
        assert.equal(s.refs.includes('Al-Bukhari 823'), s.rakaat !== 2)
      }
      if (s.motion === 'sujud') assert.equal(s.refs.includes('Abu Dawud 840'), prev === 'itidal')
      assert.ok(phases.length >= 3)
      assert.ok(times.every((t, i) => t >= 0 && t <= 1 && (!i || times[i - 1] < t)))
      for (const [j, part] of phases.entries()) {
        assert.equal(partAt(phases, part.at), j)
        assert.ok(part.short && part.cue)
        const index = times.indexOf(part.at)
        assert.ok(index >= 0)
        for (const angle of [false, true]) {
          const v = views.findIndex((v) => !!v.angle === angle && !v.gaze && !v.close && !v.feet)
          assert.ok(v >= 0)
          await access(
            new URL(
              '../public/pose/' + key + '-' + (v * times.length + index) + '.webp',
              import.meta.url,
            ),
          )
        }
      }
    }
  }
})

test('Kedua pilihan shalat berdiri sendiri pada kelima shalat, tanpa mengubah tasyahud, sujud kedua dan bacaan', async () => {
  const { parts, partAt, prayerFrames } = await import('../src/isyarat.ts')
  const { access } = await import('node:fs/promises')
  const checked = new Set()
  for (const name of Object.keys(prayers))
    for (const subuh of ['Iftirasy', 'Tawarruk']) {
      const base = steps(name, undefined, subuh)
      for (const kneesFirst of [true, false])
        for (const skipRest of [true, false]) {
          const list = steps(name, undefined, subuh, { kneesFirst, skipRest })
          assert.equal(list.length, base.length)
          for (const [i, s] of list.entries()) {
            const prev = list[i - 1]?.motion
            const knees = kneesFirst && s.id.startsWith('S05')
            const direct = skipRest && s.id.startsWith('S08') && s.rakaat !== 2
            assert.deepEqual(s.texts, base[i].texts)
            assert.equal(s.variant, knees ? 'knees' : direct ? 'direct' : undefined)
            if (!s.variant) {
              assert.deepEqual(s, base[i])
              continue
            }
            if (knees) {
              assert.ok(s.refs.includes('Atsar Umar') && !s.refs.includes('Abu Dawud 840'))
            }
            if (direct) {
              assert.ok(s.refs.includes('Fikih duduk istirahat') && !s.refs.includes('Al-Bukhari 823'))
            }
            if (checked.has(s.variant)) continue
            checked.add(s.variant)
            const { times, key, views } = prayerFrames(s.motion, prev, s.variant)
            const cues = parts(s.motion, prev, s.variant)
            assert.equal(key, knees ? 'sujud-lutut' : 'bangkit-langsung')
            assert.equal(cues.length, knees ? 4 : 5)
            assert.ok(times.every((p, j) => p >= 0 && p <= 1 && (!j || p > times[j - 1])))
            for (const [j, c] of cues.entries()) {
              assert.equal(partAt(cues, c.at), j)
              assert.ok(times.includes(c.at))
            }
            for (let j = 0; j < times.length * views.length; j++)
              await access(new URL('../public/pose/' + key + '-' + j + '.webp', import.meta.url))
          }
        }
    }
  assert.equal(checked.size, 2)
})

test('Pilihan tangan berlaku pada setiap rakaat tanpa mengubah bacaan dan duduk', async () => {
  const { prayerFrames, parts } = await import('../src/isyarat.ts')
  const { access, readFile } = await import('node:fs/promises')
  const checked = new Set()
  for (const name of Object.keys(prayers)) {
    const basic = steps(name)
    for (let mask = 0; mask < 16; mask++) {
      const earsHigh = !!(mask & 1),
        foldItidal = !!(mask & 2),
        kneesFirst = !!(mask & 4),
        skipRest = !!(mask & 8)
      const list = steps(name, undefined, undefined, { earsHigh, foldItidal, kneesFirst, skipRest })
      for (const [i, s] of list.entries()) {
        const prev = list[i - 1]?.motion,
          key = s.id.slice(0, 3)
        assert.equal(s.id, basic[i].id)
        assert.deepEqual(s.texts, basic[i].texts)
        if (['S06', 'S07', 'S09', 'S10'].includes(key)) assert.deepEqual(s, basic[i])
        if (['S01', 'S03', 'S04'].includes(key))
          assert.ok(s.refs.includes(earsHigh ? 'Muslim 391b' : 'Al-Bukhari 735'))
        if (key === 'S04') {
          assert.ok(s.refs.includes('Fikih i’tidal'))
          assert.match(s.cue, foldItidal ? /Bersedekap/ : /samping badan/)
        }
        if (key === 'S08' && s.rakaat === 2) {
          assert.equal(s.variant, earsHigh ? 'ears' : undefined)
          assert.ok(parts(s.motion, prev, s.variant)[4].cue.includes(earsHigh ? 'telinga' : 'bahu'))
        }
        const frames = prayerFrames(s.motion, prev, s.variant)
        if (!frames || checked.has(frames.key)) continue
        checked.add(frames.key)
        for (let n = 0; n < frames.views.length * frames.times.length; n++)
          await access('public/pose/' + frames.key + '-' + n + '.webp')
      }
    }
  }
  assert.equal(checked.size, 23)
  for (const [a, b] of [
    ['takbir-7', 'takbir-telinga-7'],
    ['itidal-10', 'itidal-sedekap-10'],
    ['sujud-0', 'sujud-sedekap-0'],
    ['sujud-lutut-0', 'sujud-lutut-sedekap-0'],
  ]) {
    const image = (key) => readFile('public/pose/' + key + '.webp')
    assert.ok(!(await image(a)).equals(await image(b)), a + ' / ' + b)
  }
})
test('Gambar sela jari mencakup semua kontak, sudut dan jeda di kedua kaki', async () => {
  const { rinseFrames, toeContacts, handRinse, toeRinse } = await import('../src/sela.ts')
  const { access } = await import('node:fs/promises')
  const w = steps('Wudhu')
  assert.ok(w[1].refs.includes('At-Tirmidzi 38') && w[6].refs.includes('Abu Dawud 148'))
  for (const m of ['tangan', 'kaki']) {
    const { key, times, views } = rinseFrames(m)
    assert.equal(views.length, 4)
    assert.ok(times.every((t, i) => t >= 0 && t <= 1 && (i === 0 || times[i - 1] < t)))
    for (const side of [0, 1]) {
      const range = m === 'tangan' ? handRinse : toeRinse(!!side)
      for (const p of [
        range.start,
        range.stop,
        ...(m === 'tangan' ? [0.5] : toeContacts.map((t) => t + 0.5 * side)),
      ])
        assert.ok(times.includes(p))
    }
    for (let j = 0; j < times.length * views.length; j++)
      await access('public/pose/' + key + '-' + j + '.webp')
  }
})
