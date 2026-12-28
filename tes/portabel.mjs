import { openBrowser, waitForSettings, useOption } from './browser.mjs'
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
const browser = await openBrowser()
const ctx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } })
const page = await ctx.newPage()
const problems = []
page.setDefaultTimeout(22000)
// The browser parses the whole offline bundle again on reload.
page.setDefaultNavigationTimeout(90000)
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
  // Every original filename must resolve, including poses sharing an image.
  const expected = (await readdir('public', { recursive: true }))
    .filter((f) => /\.(webp|glb|mp3)$/.test(f))
    .map((f) => '/' + f)
    .sort()
  const assets = await page.evaluate(() => {
    const files = globalThis.langkahAssets
    return Object.keys(files)
      .filter((k) => /\.(webp|glb|mp3)$/.test(k) && files[k]?.startsWith('data:'))
      .sort()
  })
  assert.deepEqual(assets, expected)
  console.log('Aset gambar, model dan suara luring', assets.length)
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
  await waitForSettings(page)
  await page.getByText(/Semua gerakan, suara/).waitFor()
  await button('Kembali').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await button('Belajar Wudhu').click()
  await button('Mulai latihan').click()
  await page.waitForSelector('.stage .pemain.ready')
  await button('Daftar langkah').click()
  await page.locator('.select-step button').nth(4).click()
  await useOption(page, 'Lihat dekat')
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
