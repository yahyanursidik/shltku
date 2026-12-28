import assert from 'node:assert/strict'
import { openBrowser, url, waitForSettings } from './browser.mjs'

const browser = await openBrowser()
const p = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
p.setDefaultTimeout(9500)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' })
const tap = (name) => button(name).tap()
const press = async (name) => {
  await tap('Lainnya')
  await tap(name)
}
const seek = async (i) => {
  await tap('Daftar langkah')
  await p.locator('.select-step button').nth(i).tap()
}
const choose = async (i) => {
  await tap('Lainnya')
  await p.locator('.inspect summary').tap()
  await p.locator('.inspect button:has(b)').nth(i).tap()
}
const demo = async () => {
  await p.waitForFunction(
    () =>
      document.querySelector('.stage .pemain.ready') ||
      document.querySelector('.stage img')?.naturalWidth > 0,
  )
  await p.waitForFunction(() => !document.querySelector('.stage-nav button')?.disabled)
}
const fits = async (selector) =>
  assert.ok(
    await p.locator(selector).evaluate((e) => {
      const b = e.getBoundingClientRect()
      return b.top >= 0 && b.bottom <= innerHeight + 0.1 && b.left >= 0 && b.right <= innerWidth + 0.1
    }),
    selector,
  )
const clamp = async () =>
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
try {
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k.startsWith('webgl') ? null : original.call(this, k, ...args)
    }
  })
  await p.goto(url)
  await tap('Belajar Wudhu')
  await tap('Akhwat')
  await fits('.hint')
  await fits('.start')
  await tap('Info simulasi')
  await p.locator('.wash-sources summary').tap()
  assert.equal(await p.locator('a[href^="http"]').count(), 0)
  await tap('Kembali ke pilihan')
  await tap('Mulai latihan')
  await demo()
  await seek(5)
  await demo()
  await press('Lihat dekat')
  await tap('Lihat utuh')
  await press('Lihat telinga')
  await tap('Lihat utuh')
  await seek(6)
  await press('Lihat sela jari')
  await tap('Lihat utuh')
  await press('Ulangi ganti kaki')
  await tap('Kembali')
  console.log('Pesan wudhu, alat peraga dan tautan anak OK')

  await tap('Belajar Shalat')
  await tap(/^Isya/)
  assert.equal(await p.locator('.setup .move-options, .setup .mode').count(), 0)
  await tap('Mulai latihan')
  await seek(6)
  await demo()
  await choose(2)
  assert.match(await p.locator('.cue').innerText(), /Duduk tenang/)
  await p.waitForTimeout(400)
  await button('Putar').waitFor()
  await fits('.stage-img')
  await fits('.cue')
  await fits('.controls')
  const controls = await p
    .locator('main button')
    .evaluateAll((b) => b.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0))
  assert.equal(controls.length, 7)
  for (const a of controls) {
    assert(a.width >= 56 && a.height >= 56)
    for (const b of controls)
      if (a !== b)
        assert(
          Math.hypot(
            Math.max(0, a.left - b.right, b.left - a.right),
            Math.max(0, a.top - b.bottom, b.top - a.bottom),
          ) >= 11.9,
        )
  }
  await tap('Lainnya')
  await p.locator('.inspect summary').tap()
  await tap('Ulangi tahap ini')
  await button('Jeda').waitFor()
  await button('Putar').waitFor()
  assert.match(await p.locator('.cue').innerText(), /Duduk tenang/)
  assert.equal(await p.locator('progress').getAttribute('value'), '7')
  await p.setViewportSize({ width: 320, height: 410 })
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await tap('Ulangi')
  await demo()
  await p.waitForTimeout(240)
  await fits('.stage-img')
  assert.match(await p.locator('.cue').innerText(), /Angkat kepala/)
  await p.setViewportSize({ width: 390, height: 844 })
  await press('Lihat tangan kiri')
  await tap('Lihat utuh')
  await press('Lihat tangan kanan')
  await tap('Lihat utuh')
  await press('Lihat kaki')
  await tap('Lihat utuh')
  await press('Pelan')
  await tap('Lainnya')
  assert.equal(await button('Pelan').getAttribute('aria-pressed'), 'true')
  await tap('Pelan')
  await seek(15)
  for (const [i, label] of ['duduk', 'tangan kiri', 'tangan kanan'].entries()) {
    await choose(i)
    assert.match(await p.locator('.cue').innerText(), new RegExp(label, 'i'))
  }
  await press('Lihat telunjuk')
  await press('Angkat')
  await tap('Lihat utuh')
  await tap('Bacaan')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => document.activeElement.innerText), 'Bacaan')
  await seek(31)
  await tap('Selesai')
  await tap('Coba tanpa petunjuk')
  await tap('Lihat petunjuk')
  await tap('Lanjut')
  await button('Lihat petunjuk').waitFor()
  await tap('Kembali')
  await tap('Belajar Wudhu')
  await tap('Mulai latihan')
  await demo()
  assert.equal(await p.locator('.guess').count(), 0)
  await tap('Kembali')
  console.log('Urutan, tahap, ulangi, detail, bacaan dan batas sesi OK')

  await tap('Pendamping')
  await waitForSettings(p)
  assert.equal(await p.locator('input[type=password]').count(), 0)
  await p.locator('textarea').fill('Uji lokal')
  await tap('SD 1–3')
  await button('Sejajar telinga').tap()
  const shared = p.getByRole('switch', { name: /Perangkat bersama/ })
  await shared.tap()
  await tap('Kembali')
  // Upgrade a browser with previous settings and a saved exercise.
  const position = await p.evaluate(() => {
    localStorage.setItem('langkah-1-pin', 'legacy')
    return localStorage.getItem('langkah-1-pos')
  })
  assert.ok(position)
  await p.goto(new URL('/pendamping', url).href)
  await waitForSettings(p)
  assert.equal(await p.evaluate(() => localStorage.getItem('langkah-1-pin')), null)
  assert.equal(await p.evaluate(() => localStorage.getItem('langkah-1-pos')), position)
  await p.reload()
  await shared.waitFor()
  assert.equal(await shared.getAttribute('aria-checked'), 'true')
  assert.equal(await p.locator('textarea').count(), 0)
  await shared.tap()
  assert.equal(await p.locator('textarea').inputValue(), 'Uji lokal')
  await tap('Hapus progres dan catatan')
  await tap('Batal')
  await p.reload()
  await waitForSettings(p)
  assert.equal(await p.locator('textarea').inputValue(), 'Uji lokal')
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await waitForSettings(p)
  assert.equal(await p.locator('textarea').inputValue(), 'Uji lokal')
  await tap('Kembali')
  await tap('Belajar Shalat')
  await tap(/^Subuh/)
  await tap('Mulai latihan')
  await seek(1)
  assert.match(await p.locator('.cue').innerText(), /telinga/)
  await press('Ganti sudut pandang')
  console.log('Akses langsung, catatan, progres, mode bersama dan pengaturan SD OK')

  await p.route('**/akhwat/**', (r) => r.abort())
  await seek(3)
  await button('Coba lagi').waitFor()
  assert.equal(await button('Jeda').isDisabled(), true)
  const before = await p.locator('.cue').innerText()
  await p.waitForTimeout(500)
  assert.equal(before, await p.locator('.cue').innerText())
  await p.unroute('**/akhwat/**')
  await tap('Coba lagi')
  await demo()
  assert.equal(await p.locator('progress').getAttribute('value'), '4')
  await p.setViewportSize({ width: 320, height: 568 })
  await p.evaluate(() => (document.documentElement.style.fontSize = '34px'))
  await clamp()
  await tap('Bacaan')
  await clamp()
  await p.keyboard.press('Escape')
  await tap('Kembali')
  await tap('Belajar Shalat')
  await tap(/^Subuh/)
  await clamp()
  assert(
    await p
      .locator('.portraits button,.setup .plain')
      .evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1)),
  )
  console.log('Gambar gagal, pemulihan langkah dan teks dua kali ukuran dasar OK')

  // Keep the exercise selection when visiting settings from the setup screen.
  await p.clock.install()
  await p.goto(new URL('/shalat', url).href)
  await tap(/^Isya/)
  await tap(/Ganti jenjang/)
  await waitForSettings(p)
  await p.clock.fastForward(6 * 60 * 1000)
  assert.equal(await p.locator('textarea').inputValue(), 'Uji lokal')
  await tap('PAUD')
  await tap('Kembali')
  await p.getByRole('heading', { name: 'Shalat Isya', exact: true }).waitFor()
  await button(/PAUD.*Ganti jenjang/).waitFor()
  assert.deepEqual(errors, [])
  console.log('Pendamping tetap bisa digunakan setelah enam menit tanpa aktivitas, kembali ke Isya OK')
} finally {
  await browser.close()
}
