import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await openBrowser()
const ctx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } })
const page = await ctx.newPage()
const problems = []
page.setDefaultTimeout(22000)
page.on('pageerror', (e) => problems.push(e.message))
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) problems.push(r.url())
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 140))
})
const button = (name) => page.getByRole('button', { name, exact: true })
const shot = async (name) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'tes/hasil/' + name + '.png' })
}
try {
  await page.goto(new URL('../Langkah Ibadahku.html', import.meta.url).href)
  await page.waitForSelector('.pemain.ready')
  await shot('portabel')
  await button('Belajar Shalat').click()
  await button('Subuh 2 rakaat').click()
  await button('Mulai latihan').click()
  await page.waitForSelector('.stage .pemain.ready')
  await button('Lanjut').click()
  await page.getByRole('heading', { name: 'Takbiratul ihram' }).waitFor()
  await button('Bacaan').click()
  await page.locator('[lang="ar"]').waitFor()
  await shot('portabel-takbir')
  await page.keyboard.press('Escape')
  await button('Kembali').click()
  await button('Pendamping').click()
  await page.getByText(/Semua gerakan, suara/).waitFor()
  await button('Kembali').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await button('Belajar Wudhu').click()
  await button('Mulai latihan').click()
  await page.waitForSelector('.stage .pemain.ready')
  await button('Daftar langkah').click()
  await page.locator('.select-step button').nth(4).click()
  await button('Lihat dekat').click()
  await shot('portabel-siku')
  await button('Kembali').click()
  await page.reload()
  await page.getByRole('button', { name: /Lanjut Wudhu/ }).waitFor()
  console.log('File lokal tanpa jaringan, GLB, layar kecil, bacaan, dan pemulihan posisi OK')
  assert.deepEqual(problems, [])
} finally {
  console.log(
    'Masalah terdeteksi',
    problems.map((s) => s.slice(0, 140)),
  )
  await browser.close()
}
