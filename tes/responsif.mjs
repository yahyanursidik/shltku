import { openBrowser, waitForSettings } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await openBrowser()
const page = await browser.newPage()
await page.addInitScript(() => {
  const old = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
    return type.startsWith('webgl') ? null : old.call(this, type, ...opts)
  }
})
const url = 'http://localhost:4184/'
const issues = []
page.setDefaultTimeout(16000)
page.on('pageerror', (e) => issues.push(e.message))
const button = (name) => page.getByRole('button', { name, exact: true })
const fit = async (tag) => {
  const bad = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'body, .sheet, .arab, .instructions, .mode, .controls, .stage-nav, .brand, .bar, .paper, .choices, .read-card',
      ),
    ]
      .filter((el) => el.scrollWidth > el.clientWidth + 2)
      .map((el) => [el.className, el.scrollWidth - el.clientWidth]),
  )
  if (bad.length) issues.push([tag, ...bad])
}
const snap = async (name) => {
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'tes/hasil/' + name + '.png', fullPage: true })
}
try {
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto(url)
    await page.waitForSelector('.pemain.failed')
    await fit(width + ' beranda')
    await button('Belajar Shalat').click()
    await page.getByRole('button', { name: /^Maghrib/ }).click()
    await page.getByRole('button', { name: /Ganti jenjang/ }).click()
    await waitForSettings(page)
    await button('SD 1–3').click()
    await button('Kembali').click()
    await fit(width + ' awal')
    if (width === 320) await snap('setting320')
    await button('Mulai latihan').click()
    await page.getByText('Mode gambar').waitFor()
    await fit(width + ' siap')
    await button('Daftar langkah').click()
    await page.locator('.select-step button').nth(2).click()
    await fit(width + ' latihan')
    if (width < 361) await snap('latihan' + width)
    await button('Bacaan').click()
    await fit(width + ' istiftah')
    await page.getByRole('button', { name: /Taawuz/ }).click()
    await page.getByRole('button', { name: /Al-Fatihah/ }).click()
    await fit(width + ' fatihah')
    if (width === 320) await snap('arab320')
    await page.keyboard.press('Escape')
    await button('Kembali').click()
    await fit(width + ' kembali')
    if (width === 390 || width === 1024) await snap('lanjut' + width)
    await button('Pendamping').click()
    await waitForSettings(page)
    await fit(width + ' pendamping')
    await button('Kembali').click()
    await button('Bacaan Ibadah').click()
    await fit(width + ' pustaka')
    console.log(width, 'selesai')
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
