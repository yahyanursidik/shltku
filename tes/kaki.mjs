// Verify a saved teaching preference across a reload in isolated test contexts.
import assert from 'node:assert/strict'
import { openBrowser, url } from './browser.mjs'
import { steps } from '../src/materi.ts'
import { prayerFrames, rightFrames } from '../src/isyarat.ts'
const browser = await openBrowser()
const widths = [320, 360, 390, 412, 480, 520, 600, 768, 844, 920, 1024, 1100, 1280]
const errors = []
const dev = process.argv.includes('--dev')
try {
  for (const local of dev ? [false] : [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: local })
    page.setDefaultTimeout(16000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (local && r.url().startsWith('http')) errors.push(r.url())
    })
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
      }
      if (!localStorage.getItem('langkah-1-pref'))
        localStorage.setItem(
          'langkah-1-pref',
          JSON.stringify({ level: 'SD 1–3', reduced: true, mode: 'Ikuti', sound: false }),
        )
    })
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const fit = async (tag) => {
      await page.evaluate(() => document.fonts.ready)
      const bad = await page.evaluate(() => {
        const items = [
          document.documentElement,
          ...document.querySelectorAll(
            '.seat-choice,.seat-choice button,.stage-nav,.stage-nav button,.instructions,.cue,.seat-actions,.seat-actions button',
          ),
        ]
        const problems = items
          .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
          .map((el) => [el.className, el.clientWidth, el.scrollWidth])
        const stage = document.querySelector('.stage')?.getBoundingClientRect()
        if (stage)
          for (const x of document.querySelectorAll('.stage-nav button')) {
            const b = x.getBoundingClientRect()
            if (b.width < 43 || b.left < stage.left || b.right > stage.right)
              problems.push([x.outerHTML.slice(0, 70), b.width, b.left, b.right])
          }
        const controls = [...document.querySelectorAll('.seat-actions button')].map((x) =>
          x.getBoundingClientRect(),
        )
        if (controls.length) {
          if (
            controls.length !== 4 ||
            controls[0].top !== controls[1].top ||
            controls[2].top !== controls[3].top ||
            controls.some((x) => x.width < 44 || x.height < 44)
          )
            problems.push(['Tombol tasyahud', controls.map((x) => [x.width, x.height, x.top])])
        }
        return problems
      })
      if (bad.length) errors.push([tag, page.viewportSize().width, bad])
    }
    try {
      await page.goto(
        local
          ? new URL('../Langkah Ibadahku.html', import.meta.url).href
          : dev
            ? url
            : 'http://localhost:4184/',
      )
      await click('Pendamping')
      assert.equal(await btn('Iftirasy').getAttribute('aria-pressed'), 'true')
      await click('Tawarruk')
      await page.reload()
      await btn('Tawarruk').waitFor()
      assert.equal(await btn('Tawarruk').getAttribute('aria-pressed'), 'true')
      await page
        .locator('.seat-choice img')
        .evaluateAll((els) => Promise.all(els.map((el) => el.decode())))
      await fit('pengaturan')
      if (local) await page.locator('.seat-choice').screenshot({ path: 'tes/hasil/duduk-subuh.png' })
      await click('Kembali')
      await click('Belajar Shalat')
      await click(/^Subuh/)
      await click('Mulai latihan')
      await page.locator('.stage .pemain.failed').waitFor()
      await click('Daftar langkah')
      await page.locator('.select-step button').filter({ hasText: 'Tasyahud akhir' }).click()
      await click('Lihat kaki')
      await page.getByText('Duduk tawarruk', { exact: true }).waitFor()
      await page.locator('.stage img').evaluate((el) => el.decode())
      if (!local) {
        const seq = prayerFrames('akhir', 'sujud')
        await page.locator('.stage img[src$="akhir-' + (seq.times.length * 5 - 1) + '.webp"]').waitFor()
        for (const width of widths) {
          await page.setViewportSize({ width, height: width === 844 ? 390 : 800 })
          await fit('kaki')
        }
      }
      await click('Lihat tangan kanan')
      await btn('Putar').waitFor()
      await page.locator('.cue').filter({ hasText: 'di atas paha kanan' }).waitFor()
      const right = rightFrames('akhir')
      if (!local)
        await page
          .locator('.stage img[src$="' + right.key + '-' + (right.times.length - 1) + '.webp"]')
          .waitFor()
      await page.locator('.stage img').evaluate((el) => el.decode())
      if (!local)
        for (const width of widths) {
          await page.setViewportSize({ width, height: width === 844 ? 390 : 800 })
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
              ),
          )
          await fit('tangan kanan')
          if (dev && [320, 390, 844, 1280].includes(width))
            await page.screenshot({ path: '/tmp/kanan-' + width + '.png', fullPage: true })
        }
      await click('Lihat telunjuk')
      assert.equal(await page.locator('.foot-title').count(), 0)
      await click('Lihat utuh')
      await fit('telunjuk')
      await click('Bacaan')
      await click('Tasyahud')
      await click('Ibnu Abbas')
      await page.getByText('Sahih Muslim 403a', { exact: true }).waitFor()
      await click('Tutup')
      await click('Lanjut')
      await page.getByRole('heading', { name: 'Salam', exact: true }).waitFor()
      if (!local) await page.locator('.stage img[src*="salam-akhir-"]').waitFor()
      assert.equal(await btn('Lihat kaki').count(), 0)
      assert.equal(steps('Subuh', undefined, 'Tawarruk').at(-2).motion, 'akhir')
      console.log(local ? 'HTML luring' : 'Web', 'Subuh tawarruk dan salam OK')
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
