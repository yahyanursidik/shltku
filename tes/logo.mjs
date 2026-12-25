import { openBrowser } from './browser.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await openBrowser()
const url = process.env.URL || 'http://localhost:4184/'
try {
  for (const local of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: local })
    const name = local ? 'portabel' : 'web'
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    await page.addInitScript(() => {
      localStorage.setItem('langkah-1-pos', JSON.stringify({ lesson: 'Subuh', at: 7 }))
      const context = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type.startsWith('webgl') ? null : context.call(this, type, ...rest)
      }
    })
    await page.goto(local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : url)
    await page.waitForSelector('.resume')
    await page.evaluate(() => document.fonts.ready)
    const icon = await page.locator('link[rel=icon]').getAttribute('href')
    const ico = await readFile('public/favicon.ico')
    if (local) assert.equal(icon, 'data:image/x-icon;base64,' + ico.toString('base64'))
    else assert.deepEqual(await (await page.request.get(new URL(icon, url).href)).body(), ico)
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme })
      const src = colorScheme === 'light' ? 'logo-terang.svg' : 'logo-gelap.svg'
      const asset = local
        ? 'data:image/svg+xml;base64,' + (await readFile('public/' + src)).toString('base64')
        : new URL('/' + src, url).href
      const displayed = page.locator('.brand img:visible')
      await displayed.evaluate((el) => el.decode())
      assert.equal(await displayed.count(), 1)
      const correct = await displayed.evaluate(
        (el, src) => el.currentSrc === src && el.naturalWidth === 760,
        asset,
      )
      assert.ok(correct, name + ' ' + colorScheme)
      for (const [w, h] of [
        [320, 568],
        [360, 740],
        [390, 844],
        [520, 850],
        [521, 760],
        [568, 320],
        [667, 375],
        [768, 1024],
        [769, 681],
        [800, 600],
        [844, 390],
        [932, 430],
        [1024, 768],
        [1180, 685],
        [1366, 768],
        [1620, 900],
      ]) {
        await page.setViewportSize({ width: w, height: h })
        const problems = await page.evaluate(() => {
          const boxes = ['.brand', '.homebar .row', '.resume', '.salam h1 span'].map((tag) =>
            document.querySelector(tag).getBoundingClientRect(),
          )
          const a = boxes.shift()
          const collision = boxes.map(
            (b) =>
              Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top),
          )
          return a.left < 0 || a.right > innerWidth || collision.some(Boolean)
            ? { left: a.left, right: a.right, collision }
            : null
        })
        if (problems) issues.push([w, h, colorScheme, problems])
        if (local && ((w === 390 && colorScheme === 'dark') || (w === 1366 && colorScheme === 'light')))
          await page.screenshot({ path: 'tes/hasil/logo-' + colorScheme + '.png' })
      }
    }
    console.log(name, JSON.stringify(issues))
    assert.deepEqual(issues, [])
    if (local) {
      await page.setViewportSize({ width: 390, height: 844 })
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Belajar Wudhu').click()
      await button('Mulai latihan').click()
      await button('Daftar langkah').click()
      await page.locator('.select-step button').last().click()
      await button('Selesai').click()
      const logo = page.locator('.end img')
      await logo.waitFor()
      await logo.evaluate((img) => img.decode())
      assert.deepEqual(await logo.evaluate((img) => [img.naturalWidth, img.naturalHeight]), [644, 482])
      await page.screenshot({ path: 'tes/hasil/logo-selesai.png', animations: 'disabled' })
    }
    await page.close()
  }
  const manifest = JSON.parse(await readFile('dist/app.webmanifest', 'utf8'))
  for (const icon of manifest.icons) {
    const { width, height } = await sharp('dist' + icon.src).metadata()
    assert.equal(icon.sizes, width + 'x' + height)
  }
  console.log('Logo terang dan gelap, favicon dan ikon terpasang sesuai ukuran.')
} finally {
  await browser.close()
}
