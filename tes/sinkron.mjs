// Drive the actual lesson clock. Compare the text with the image delivered
// by the player, not just with elapsed animation time.
import assert from 'node:assert/strict'
import { openBrowser, url, useOption } from './browser.mjs'
import { steps } from '../src/materi.ts'
import { prayerFrames, stillnessCue, lessonPause } from '../src/isyarat.ts'
import akhwatFrames from '../src/poseAkhwat.json' with { type: 'json' }
import { caption } from './petunjuk.mjs'
import { readingTime } from '../src/tempo.ts'
import { readings } from '../src/bacaan.ts'

const browser = await openBrowser()
try {
  for (const [example, level, options] of [
    ['Ikhwan', 'SD 4–6', {}],
    [
      'Akhwat',
      'PAUD',
      { foldItidal: true, earsHigh: true, kneesFirst: true, betweenIndex: true, moveBetweenIndex: true },
    ],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const paud = level === 'PAUD'
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.routeWebSocket('**/*', () => {})
    await page.addInitScript(
      (pref) => {
        localStorage.setItem('langkah-1-pref', JSON.stringify(pref))
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (k, ...args) {
          return k.startsWith('webgl') ? null : get.call(this, k, ...args)
        }
      },
      { example, level, mode: 'Lihat', sound: false, reduced: false, ...options },
    )
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.clock.pauseAt(new Date('2026-01-01T00:05:00Z'))
    await page.goto(url)
    const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => button(name).click()
    await click('Belajar Shalat')
    await click(/^Isya/)
    await click('Mulai latihan')
    await page.locator('.stage .pemain.failed').waitFor()
    const seq = steps('Isya', undefined, undefined, options)
    const text = () => page.locator('.cue').innerText()
    const motion = () => page.locator('.stage').getAttribute('data-motion')
    const seek = async (i) => {
      await click('Daftar langkah')
      await page.locator('.select-step button').nth(i).click()
      assert.equal(await motion(), seq[i].motion)
    }
    let checked = 0
    for (const i of [1, 3, 4, 5, 6, 7, 8, 16]) {
      const { motion: m, seconds, variant } = seq[i],
        prev = seq[i - 1].motion
      const { key, times } = prayerFrames(m, prev, variant)
      const file = (j) =>
        paud ? 'akhwat/' + akhwatFrames[key][j] + '.webp' : 'pose/' + key + '-' + j + '.webp'
      await seek(i)
      // Observe the pose that actually arrives, independent of the reading
      // speed chosen for the level. Keep checking every exported still.
      async function until(check, description) {
        for (let j = 0; j < 890; j++) {
          if (await check()) return
          await page.clock.runFor(48)
        }
        assert.fail([example, key, description, await text()].join(' '))
      }
      for (const [j, p] of times.entries()) {
        await until(
          () =>
            page
              .locator('.stage img')
              .evaluate((img, end) => img.src.endsWith(end) && img.naturalWidth > 0, file(j)),
          file(j),
        )
        let expected = caption(m, prev, p, variant, paud)
        if (paud && m === 'ruku' && p > 0.293)
          expected =
            p < 0.836 ? 'Bungkukkan badan ke arah lutut.' : 'Pegang lutut dengan punggung lurus.'
        assert.equal(await text(), expected, [example, key, j, p].join(' '))
        checked++
      }
      const resting = stillnessCue(m, paud)
      if (!resting) continue
      await until(async () => (await text()) === resting, resting)
      const hold = Math.max(lessonPause(m, paud), readingTime(level, resting))
      if (i === 3) {
        await click('Bacaan')
        assert.equal(await page.locator('.arab').textContent(), readings.ruku.arab)
        await page.clock.runFor(5000)
        assert.equal(await motion(), m)
        await click('Tutup')
        await page.clock.runFor(300)
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { value: true, configurable: true })
          document.dispatchEvent(new Event('visibilitychange'))
        })
        await page.clock.runFor(5000)
        assert.equal(await motion(), m)
        await page.evaluate(() => {
          delete document.hidden
          document.dispatchEvent(new Event('visibilitychange'))
        })
        await page.clock.runFor(hold - 430)
      } else await page.clock.runFor(hold - 160)
      assert.equal(await motion(), m)
      await page.clock.runFor(250)
      assert.equal(await motion(), seq[i + 1].motion)
    }
    await seek(3)
    await useOption(page, 'Ganti ke mode Ikuti')
    for (let i = 0; i < 200; i++) await page.clock.runFor(100)
    assert.equal(await motion(), 'ruku')
    assert.equal(await text(), stillnessCue('ruku', paud))
    await click('Ulangi')
    await page.clock.runFor(180)
    assert.match(await text(), paud ? /telinga/ : /bahu/)
    assert.deepEqual(errors, [])
    console.log(example, level, checked, 'gambar, jeda, tab tersembunyi, bacaan, Ikuti dan ulang OK')
    await page.close()
  }
} finally {
  await browser.close()
}
