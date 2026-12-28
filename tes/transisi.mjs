import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { steps } from '../src/materi.ts'
import { parts, prayerFrames } from '../src/isyarat.ts'
import { readings } from '../src/bacaan.ts'
import { readFile } from 'node:fs/promises'
import akhwatFrames from '../src/poseAkhwat.json' with { type: 'json' }
const akhwat = process.argv.includes('--akhwat')
const example = akhwat ? 'Akhwat' : 'Ikhwan'
const widths = process.argv.slice(2).filter((arg) => /^\d+$/.test(arg))
const browser = await openBrowser()
const errors = []
try {
  for (const [width, height, level, webgl, local, reduced] of [
    [320, 568, 'SD 1–3', false, false, false],
    [390, 844, 'PAUD', true, true, false],
    [1280, 800, 'SD 4–6', true, false, false],
    [844, 390, 'SD 4–6', false, true, true],
  ]) {
    if (widths.length && !widths.includes('' + width)) continue
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(16500)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    if (local)
      page.on('request', (r) => {
        if (/^http/.test(r.url())) errors.push(r.url())
      })
    await page.addInitScript(
      ({ webgl, level, reduced, example }) => {
        localStorage.setItem(
          'langkah-1-pref',
          JSON.stringify({ level, mode: 'Ikuti', sound: false, reduced, example }),
        )
        if (!webgl) {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (k, ...args) {
            return k.startsWith('webgl') ? null : get.call(this, k, ...args)
          }
        }
      },
      { webgl, level, reduced, example },
    )
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const wait = async () =>
      page.evaluate(
        () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))),
      )
    const capture = async (name) => {
      await wait()
      await page.screenshot({
        path: 'tes/hasil/transisi-' + (akhwat ? 'akhwat-' : '') + name + '-' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
    }
    try {
      await page.goto(
        local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : 'http://localhost:4184/',
      )
      await click('Belajar Shalat')
      await click(/^Isya/)
      await click('Mulai latihan')
      const state = webgl ? 'ready' : 'failed'
      await page.locator(`.stage .pemain.${state}[aria-label^="${example}."]`).waitFor()
      const list = steps('Isya')
      const paud = level === 'PAUD'
      const next = 'Tahap berikutnya',
        back = 'Tahap sebelumnya'
      for (const id of ['S05-1', 'S06-1', 'S07-1', 'S08-1', 'S08-2', 'S08-3']) {
        const i = list.findIndex((s) => s.id === id)
        const s = list[i],
          prev = list[i - 1].motion
        const phases = parts(s.motion, prev),
          frames = prayerFrames(s.motion, prev)
        await click('Daftar langkah')
        await page.locator('.select-step button').nth(i).click()
        await page.locator('.part-pause').click()
        await btn('Putar').waitFor()
        while (await btn(back).isEnabled()) await click(back)
        const check = async (j, angle = false) => {
          const part = phases[j]
          assert.equal(await page.locator('.cue').innerText(), paud ? part.short : part.cue)
          assert.equal(
            await page.locator('.part-pause').innerText(),
            'Tahap ' + (j + 1) + ' dari ' + phases.length,
          )
          assert.equal(await btn(back).isDisabled(), j === 0)
          assert.equal(await btn(next).isDisabled(), j === phases.length - 1)
          if (!webgl) {
            const view = frames.views.findIndex(
              (v) => !!v.angle === angle && !v.close && !v.gaze && !v.feet,
            )
            const index = frames.times.indexOf(part.at) + view * frames.times.length
            const file = akhwat
              ? 'akhwat/' + akhwatFrames[frames.key][index] + '.webp'
              : 'pose/' + frames.key + '-' + index + '.webp'
            const expected = local
              ? (await readFile(new URL('../public/' + file, import.meta.url)))
                  .toString('base64')
                  .slice(-160)
              : file
            await page.waitForFunction(
              (x) => document.querySelector('.stage img')?.src.endsWith(x),
              expected,
            )
            await page.locator('.stage img').evaluate((el) => el.decode())
          }
          const issues = await page.evaluate(() =>
            [
              document.documentElement,
              ...document.querySelectorAll(
                '.parts,.parts button,.stage-nav,.stage-nav button,.instructions,.cue,.controls',
              ),
            ]
              .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
              .map((el) => el.className),
          )
          assert.deepEqual(issues, [], id + ' ' + width)
        }
        for (const j of phases.keys()) {
          if (j) await click(next)
          await check(j)
          if ((id === 'S05-1' && j === 1) || (id === 'S08-1' && j === 3) || (id === 'S08-2' && j === 4))
            await capture(id)
          if (id === 'S08-1' && j === 2 && !paud) {
            await click('Ganti sudut pandang')
            await check(j, true)
            await click('Ganti sudut pandang')
          }
          if (j === 0 && id === 'S05-1') {
            await click('Bacaan')
            assert.equal(await page.locator('.arab').textContent(), readings.takbir.arab)
            await click('Tutup')
          }
        }
        if (id === 'S05-1') {
          await click('Bacaan')
          assert.equal(await btn('Dzikir sujud').getAttribute('aria-pressed'), 'true')
          await click('Tutup')
          await click('Lihat kaki')
          assert.equal(await page.locator('.parts').count(), 0)
          await click('Lihat utuh')
        }
        await click(back)
        await check(phases.length - 2)
        if (id === 'S08-1') {
          await click('Putar')
          await btn('Putar').waitFor()
          assert.equal(await btn(next).isDisabled(), true)
          await page.locator('.part-pause').click()
          await click('Putar')
          await btn('Jeda').waitFor()
          await btn('Lihat tahap 1 dari 6').waitFor()
          await click('Ulangi')
          await btn('Jeda').waitFor()
          await btn('Lihat tahap 1 dari 6').waitFor()
        }
      }
      await click('Lanjut')
      await page.locator('.stage[data-motion=sedekap]').waitFor()
      assert.equal(await page.locator('.parts').count(), 0)
      assert.deepEqual(errors, [])
      console.log(
        example,
        width,
        level,
        webgl ? '3D' : 'gambar',
        local ? 'file' : 'web',
        '6 jalur Isya OK',
      )
    } catch (e) {
      console.error(
        width,
        await page
          .locator('body')
          .innerText()
          .then((s) => s.slice(0, 340)),
        errors,
      )
      await capture('eror')
      throw e
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}
