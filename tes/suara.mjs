import { openBrowser, useOption } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await openBrowser()
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
page.setDefaultTimeout(22000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.addInitScript(() => {
  localStorage.setItem('langkah-1-pref', JSON.stringify({ level: 'SD 1–3' }))
  window.tracks = []
  const original = window.Audio
  window.Audio = function (url) {
    const player = new original(url)
    window.tracks.push(player)
    return player
  }
  const old = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
    return type.startsWith('webgl') ? null : old.call(this, type, ...opts)
  }
})
const click = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).click()
const scene = async (playing) =>
  page.waitForFunction(
    (expected) =>
      window.tracks
        .filter((t) => !t.paused && t.loop)
        .map((t) => t.src.split('/').at(-1))
        .join('') === expected,
    playing,
  )
try {
  await page.goto('http://localhost:4184')
  await click('Belajar Wudhu')
  await scene('serambi.mp3')
  await click(/^Lihat/)
  await click('Mulai latihan')
  await scene('')
  await page.getByRole('heading', { name: 'Kedua tangan' }).waitFor()
  await scene('air.mp3')
  await click('Jeda')
  await scene('')
  await click('Putar')
  await scene('air.mp3')
  await useOption(page, 'Matikan suara')
  await scene('')
  await useOption(page, 'Nyalakan suara')
  await scene('air.mp3')
  await click('Daftar langkah')
  await scene('')
  await page.locator('.select-step button').nth(4).click()
  await useOption(page, 'Lihat dekat')
  await page.waitForFunction(() => document.querySelector('.stage img').src.endsWith('siku-4.webp'))
  await click('Kembali')
  await scene('serambi.mp3')
  await click('Bacaan Ibadah')
  await scene('')
  await click('Setelah wudhu')
  assert.ok(
    await page.evaluate(
      () =>
        window.tracks.length === 5 && window.tracks.every((t) => t.paused && !t.error && t.duration > 0),
    ),
  )
  assert.deepEqual(errors, [])
  console.log('Suara, mode otomatis, gambar dekat tanpa WebGL dan hening saat bacaan OK')
} finally {
  await browser.close()
}
