import { openBrowser, openSettings, useOption } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await openBrowser()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await ctx.newPage()
const url = 'http://localhost:4184/'
const issues = []
page.on('pageerror', (e) => issues.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') issues.push(m.text().slice(0, 160))
})
page.setDefaultTimeout(14000)
const by = (n) => page.getByRole('button', { name: n, exact: typeof n === 'string' })
const click = async (n) => {
  await by(n).click()
}
const ss = async (file) => {
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'tes/hasil/' + file + '.png', fullPage: true })
}
const move = async (no) => {
  await click('Daftar langkah')
  await page
    .locator('.select-step button')
    .nth(no - 1)
    .click()
}
const show = async (label) => {
  await page.getByRole('heading', { name: label, exact: true }).first().waitFor()
}
const view = async (width, height) => {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(200)
}
const fit = async (tag) =>
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag)
const ready = async () => page.locator('.pemain.ready').waitFor()
try {
  await page.goto(url)
  await ready()
  await click('Matikan suara')
  await click('Nyalakan suara')
  await click('Belajar Wudhu')
  await ss('pilih')
  await click('Mulai latihan')
  await show('Bersiap')
  await ready()
  await click('Lanjut')
  await show('Kedua tangan')
  await move(5)
  await show('Tangan hingga siku')
  await page.waitForTimeout(1850)
  await click('Jeda')
  await ss('siku')
  await useOption(page, 'Lihat dekat')
  await ss('dekat')
  await click('Lihat utuh')
  await click('Ulangi')
  await useOption(page, 'Langkah sebelumnya')
  await show('Wajah')
  await page.keyboard.press('ArrowRight')
  await show('Tangan hingga siku')
  await click('Kembali')
  await by(/Lanjut Wudhu/).waitFor()
  await page.reload()
  await click(/Lanjut Wudhu/)
  await ready()
  await show('Tangan hingga siku')
  await move(8)
  await click('Bacaan')
  await ss('syahadat')
  await page.keyboard.press('Escape')
  await click('Selesai')
  await show('Alhamdulillah!')
  await click('Coba tanpa petunjuk')
  await show('Giliranku')
  await click('Lihat petunjuk')
  await show('Bersiap')
  await click('Kembali')
  console.log('Wudhu, jeda, ulangi, perbesaran, daftar, lanjut sesi, bacaan, latihan mandiri OK')
  await click('Belajar Shalat')
  await ss('shalat')
  await click(/Subuh/)
  await click(/Ganti jenjang/)
  await openSettings(page)
  await click('SD 4–6')
  await click('Kembali')
  await click(/^Ikuti/)
  await click('Mulai latihan')
  await ready()
  await move(4)
  await useOption(page, 'Pelan')
  await useOption(page, 'Ganti sudut pandang')
  await useOption(page, 'Ganti sudut pandang')
  await useOption(page, 'Pelan')
  await page.waitForTimeout(4300)
  await ss('ruku')
  await click('Lanjut')
  await show('I’tidal')
  await click('Lanjut')
  await show('Sujud pertama')
  await view(390, 844)
  await page
    .locator('.cue')
    .filter({ hasText: /Tenang sejenak/ })
    .waitFor({ timeout: 30000 })
  await ss('sujud')
  await click('Bacaan')
  await click(/Dzikir sujud/)
  await ss('dzikir')
  await click('Selesai')
  await move(16)
  await show('Tasyahud akhir')
  await click('Lanjut')
  await show('Salam')
  await click('Selesai')
  await click('Dzikir setelah shalat')
  await click('Rangkaian B')
  await click('Takbir 34×')
  await click('Rangkaian A')
  await click('Tahlil 1×')
  console.log('Subuh, sudut kamera, perlambatan, sujud, salam dan dzikir OK')
  await click('Berdiri')
  await click('Al-Fatihah')
  await ss('fatihah')
  await click('Latin')
  await click('Arti')
  await click('Latin')
  await click('Arti')
  await click('Bacaan sebelumnya')
  await click('Tutup')
  await click('Kembali')
  await click('Kembali ke serambi')
  await click('Pendamping')
  await openSettings(page)
  await page.getByRole('switch', { name: /Bacaan lain/ }).click()
  await page.locator('select').first().selectOption('Nas')
  await page.locator('textarea').fill('Ulangi contoh membasuh siku.')
  await page.locator('select').nth(2).selectOption('Mandiri')
  await page.locator('summary').filter({ hasText: 'Lihat rujukan kerja' }).click()
  for (const ref of [
    'Atsar Umar',
    'Fikih duduk istirahat',
    'Muslim 391b',
    'Fikih i’tidal',
    'At-Tirmidzi 38',
    'Abu Dawud 148',
  ])
    await page.getByRole('link', { name: ref }).waitFor()
  await ss('pendamping')
  await click(/Unduh paket/)
  const status = page.getByText(/Paket tersedia di perangkat|Paket belum tersimpan/)
  const locked = page.getByLabel('PIN pendamping', { exact: true })
  // On slow disks the lock may engage while the worker is still installing.
  await status.or(locked).waitFor({ timeout: 330000 })
  if (await locked.isVisible()) {
    await page.waitForFunction(
      async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated',
      null,
      { polling: 1000, timeout: 300000 },
    )
    await openSettings(page)
  }
  await status.waitFor()
  assert.match(await status.innerText(), /Paket tersedia di perangkat/)
  console.log('Paket luring terpasang')
  await page.reload()
  await openSettings(page)
  assert.equal(await page.locator('textarea').inputValue(), 'Ulangi contoh membasuh siku.')
  await click('Hapus progres dan catatan')
  await click('Batal')
  await click('Hapus progres dan catatan')
  await click('Ya, hapus')
  assert.equal(await page.locator('textarea').inputValue(), '')
  await click('Buka mode kelas')
  await page.keyboard.press('Escape')
  console.log('Bacaan, opsi pendamping, catatan, hapus data, mode kelas OK')
  await ctx.setOffline(true)
  const offline = await ctx.newPage()
  await page.close()
  await offline.goto(url + 'wudhu')
  await offline.getByRole('button', { name: 'Mulai latihan' }).click()
  await offline.locator('.stage .pemain.ready').waitFor()
  await offline.getByRole('button', { name: 'Lanjut' }).click()
  await offline.getByRole('heading', { name: 'Kedua tangan' }).waitFor()
  console.log('Luring pada tab baru + GLB OK')
  assert.deepEqual(issues, [])
} catch (e) {
  console.error(issues)
  if (!page.isClosed()) {
    console.log((await page.locator('body').innerText()).slice(0, 500))
    await ss('gagal')
  }
  throw e
} finally {
  await browser.close()
}
