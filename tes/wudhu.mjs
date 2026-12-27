import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { afterWudu, readings } from '../src/bacaan.ts'

const browser = await openBrowser()
const issues = []
try {
  for (const [local, graphics, reduced, level, width, height] of [
    [false, true, false, 'SD 4–6', 1280, 800],
    [true, true, false, 'PAUD', 390, 844],
    [false, false, false, 'SD 1–3', 320, 568],
    [true, false, true, 'SD 4–6', 844, 390],
    [false, true, true, 'SD 4–6', 768, 1024],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) issues.push([r.url(), r.status()])
    })
    if (local)
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) issues.push(r.url())
      })
    if (!graphics)
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
        }
      })
    await page.addInitScript(
      ({ reduced, level }) =>
        localStorage.setItem('langkah-1-pref', JSON.stringify({ level, reduced, sound: false })),
      { reduced, level },
    )
    const by = (name) => page.getByRole('button', { name, exact: true })
    const click = (name) => by(name).click()
    const pick = async (n) => {
      await click('Daftar langkah')
      await page
        .locator('.select-step button')
        .nth(n - 1)
        .click()
    }
    const checkTransfer = async (motion) => {
      if (graphics || local) return
      await page.waitForFunction((key) => {
        const image = document.querySelector('.stage-img img')
        return (
          image?.complete &&
          image.naturalWidth > 0 &&
          image.currentSrc.includes('/pose/alih-' + key + '-')
        )
      }, motion)
    }
    const shot = async (tag) => {
      if (!graphics && (await page.locator('.stage img').count()))
        await page.locator('.stage img').evaluate((el) => el.decode())
      await page.evaluate(() => document.fonts.ready)
      const wide = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll('.sheet,.read-card,.instructions,.lesson-grid,.stage-nav'),
        ]
          .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
      assert.deepEqual(wide, [], tag + ' ' + width + 'px')
      if ([390, 1280, 320].includes(width))
        await page.screenshot({
          path: 'tes/hasil/' + tag + '-' + width + '.png',
          fullPage: true,
          animations: 'disabled',
        })
    }
    await page.goto(
      local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : 'http://localhost:4184/',
    )
    await click('Belajar Wudhu')
    await click('Mulai latihan')
    await page.locator('.stage .pemain.' + (graphics ? 'ready' : 'failed')).waitFor()
    await checkTransfer('siap')
    await click('Bacaan')
    await page.getByText('An-Nasa’i 78', { exact: true }).waitFor()
    assert.equal(await page.locator('.arab').textContent(), readings.basmalah.arab)
    await click('Tutup')
    await pick(6)
    await checkTransfer('usap')
    await page.getByRole('heading', { name: 'Kepala dan telinga' }).waitFor()
    assert.equal(await by('Bacaan').count(), 0)
    await click('Lihat telinga')
    await by('Putar').waitFor()
    await page
      .locator('.cue')
      .filter({ hasText: /elunjuk/ })
      .waitFor()
    if (!graphics) await page.waitForFunction(() => document.querySelector('.stage img')?.complete)
    await shot('telinga')
    if (level !== 'PAUD') {
      await click('Ganti sudut pandang')
      await page.waitForTimeout(380)
      await shot('telunjuk')
    }
    await click('Lihat utuh')
    await click('Ulangi')
    await page
      .locator('.cue')
      .filter({ hasText: /Basahi/ })
      .waitFor()
    if (width === 1280) {
      await page
        .locator('.cue')
        .filter({ hasText: /sampai ke belakang/ })
        .waitFor()
      await page
        .locator('.cue')
        .filter({ hasText: /Kembalikan/ })
        .waitFor()
      await page
        .locator('.cue')
        .filter({ hasText: /elunjuk/ })
        .waitFor()
    }
    await pick(7)
    await click('Ulangi ganti kaki')
    // The both-feet hold lasts under one second at half speed. Observe
    // the same animation clock as the player, including in image mode.
    const cue = (text) =>
      page.waitForFunction((label) => document.querySelector('.cue')?.innerText.includes(label), text)
    console.log('Peralihan kaki', width)
    await cue('Turunkan kaki kanan perlahan.')
    assert.equal(await page.locator('.counter').innerText(), 'Ganti kaki')
    await cue('Kedua kaki menapak.')
    if (!graphics) await page.locator('.stage img').evaluate((img) => img.decode())
    assert.ok(
      await page.locator('.stage-img').evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return rect.top >= -1 && rect.bottom <= innerHeight + 1
      }),
      'Kedua kaki terlihat saat diulang',
    )
    await cue('Angkat kaki kiri perlahan.')
    await by('Putar').waitFor()
    assert.equal(await page.locator('.counter').innerText(), 'Kiri · 1 dari 3')
    assert.doesNotMatch(await page.locator('.cue').innerText(), /kaus kaki/i)
    await shot('ganti-kaki-ikhwan')
    await click('Lihat sela jari')
    await by('Sela jari kiri').waitFor()
    assert.equal(await by('Ulangi ganti kaki').count(), 0)
    await pick(8)
    await checkTransfer('tutup')
    await click('Bacaan')
    const choices = async () => {
      for (const [id, label] of afterWudu) {
        await click(label)
        const card = readings[id]
        assert.equal(await by(label).getAttribute('aria-pressed'), 'true')
        assert.equal(await page.locator('.arab').textContent(), card.arab)
        assert.equal(await page.locator('.latin').textContent(), card.latin)
        assert.equal(await page.locator('.read-card article .source').textContent(), 'Sahih ' + card.ref)
        assert.ok((await page.locator('.read-card article').textContent()).includes(card.arti))
      }
    }
    await choices()
    await shot('dzikir-wudhu')
    await click('Latin')
    assert.equal(await page.locator('.latin').count(), 0)
    await click('Latin')
    await click('Arti')
    assert.ok(
      !(await page.locator('.read-card article').textContent()).includes(readings.syahadatPanjang.arti),
    )
    await click('Arti')
    await page.keyboard.press('Escape')
    await click('Selesai')
    await click('Dzikir setelah wudhu')
    await choices()
    await click('Tutup')
    await click('Kembali ke serambi')
    await click('Bacaan Ibadah')
    await click('Setelah wudhu')
    await choices()
    await click('Bacaan sebelumnya')
    assert.equal(await page.locator('.arab').textContent(), readings.basmalah.arab)
    console.log(
      local ? 'HTML' : 'Web',
      graphics ? '3D' : 'Gambar',
      reduced ? 'Ringkas' : 'Biasa',
      level,
      width,
      'OK',
    )
    await page.close()
  }
  assert.deepEqual(issues, [])
} finally {
  console.log('Kesalahan', issues)
  await browser.close()
}
