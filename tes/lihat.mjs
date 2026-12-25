import { openBrowser, url } from './browser.mjs'
const browser = await openBrowser()
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text())
})
page.on('pageerror', (e) => console.log('error', e.message))
try {
  await page.goto(url)
  await page.waitForSelector('.pemain.ready,.pemain.failed', { timeout: 11000 })
  await page.evaluate(() => document.fonts.ready)
  console.log(await page.locator('.pemain').getAttribute('class'))
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [1024, 768],
    [320, 630],
    [768, 1024],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tes/hasil/beranda-' + width + '.png' })
  }
} finally {
  await browser.close()
}
