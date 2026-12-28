import assert from 'node:assert/strict'
import { openBrowser, url } from './browser.mjs'

const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [412, 915],
  [768, 1024],
  [844, 390],
  [1280, 800],
  [1920, 1080],
]
const failures = []
let screens = 0,
  lessons = 0

async function measure({ level, lesson }) {
  window.scrollTo(0, 0)
  const scope = document.querySelector('dialog[open]') || document.querySelector('main')
  for (const el of document.querySelectorAll('dialog,.sheet')) el.scrollTop = 0
  await document.fonts.ready
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const problems = []
  const paud = level === 'PAUD'
  const min = paud ? 56 : 44
  if (document.documentElement.scrollWidth > innerWidth) problems.push('Lebar halaman')
  if (lesson) {
    for (const selector of ['.stage-img', '.cue', '.controls']) {
      const r = scope.querySelector(selector)?.getBoundingClientRect()
      if (!r?.height || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth)
        problems.push(selector)
    }
  }
  const buttons = [...scope.querySelectorAll('button:enabled, summary, a[href]')].filter(
    (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width,
  )
  const boxes = buttons.map((el) => el.getBoundingClientRect())
  for (const [i, a] of boxes.entries()) {
    // A rendered 56px box can measure 55.99997 during fractional translation.
    if (Math.min(a.width, a.height) < min - 0.001)
      problems.push([buttons[i].ariaLabel || buttons[i].innerText, a.width, a.height])
    if (!paud) continue
    for (const b of boxes.slice(i + 1)) {
      const x = Math.max(0, a.left - b.right, b.left - a.right)
      const y = Math.max(0, a.top - b.bottom, b.top - a.bottom)
      if (Math.hypot(x, y) < 11.9) problems.push('Jarak ' + buttons[i].innerText)
    }
  }
  return problems
}

const browser = await openBrowser()
try {
  for (const level of ['PAUD', 'SD 1–3', 'SD 4–6']) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    p.on('pageerror', (e) => failures.push(e.message))
    await p.addInitScript((level) => {
      const example = level === 'SD 1–3' ? 'Ikhwan' : 'Akhwat'
      localStorage.setItem(
        'langkah-1-pref',
        JSON.stringify({ level, example, mode: 'Ikuti', sound: false }),
      )
      // Use the same still frames for each viewport.
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith('webgl') ? null : get.call(this, type, ...args)
      }
    }, level)
    const press = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).click()
    async function check(name, lesson = false) {
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height })
        const problems = await p.evaluate(measure, { level, lesson })
        if (problems.length) failures.push({ name, level, width, height, problems })
        screens++
        if (lesson) lessons++
      }
      await p.setViewportSize({ width: 390, height: 844 })
    }
    async function move(index) {
      await press('Daftar langkah')
      await p.locator('.select-step button').nth(index).click()
      await press('Jeda')
    }
    await p.goto(url)
    await p.locator('.home').waitFor()
    await check('Serambi')
    await press('Belajar Shalat')
    await check('Pilih shalat')
    await press(/^Isya/)
    await check('Persiapan Isya')
    await press('Mulai latihan')
    await press('Jeda')
    await check('S00', true)
    for (const [index, id] of [
      [3, 'S03'],
      [5, 'S05'],
      [6, 'S06'],
      [15, 'S09'],
      [16, 'S08'],
    ]) {
      await move(index)
      if (index === 6) {
        await press('Lainnya')
        await p.locator('.inspect summary').click()
        await p.locator('.inspect button:has(b)').nth(2).click()
      }
      await check(id, true)
      if (index === 15) {
        await press('Bacaan')
        await check('Bacaan')
        await press('Tutup')
      }
    }
    await press('Daftar langkah')
    await check('Daftar')
    await press('Tutup')
    await move(31)
    await press('Selesai')
    await check('Selesai')
    await press('Coba tanpa petunjuk')
    await check('Coba sendiri')
    await p.goto(new URL('/wudhu', url).href)
    await p.locator('.start').waitFor()
    await check('Persiapan wudhu')
    await press('Mulai latihan')
    for (const [index, id] of [
      [1, 'W02'],
      [5, 'W06'],
      [6, 'W07'],
    ]) {
      await move(index)
      await check(id, true)
    }
    await p.goto(new URL('/bacaan', url).href)
    await p.locator('.read-row').first().waitFor()
    await check('Bacaan Ibadah')
    await p.close()
    console.log(level, screens, 'tampilan kumulatif')
  }
  assert.equal(screens, 432)
  assert.equal(lessons, 216)
  assert.deepEqual(failures, [])
  console.log('Ukuran tombol, jarak PAUD, petunjuk dan peragaan OK')
} finally {
  await browser.close()
}
