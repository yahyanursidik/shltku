import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { steps } from '../src/materi.ts'
import { alternatives, readings } from '../src/bacaan.ts'
import { gazeDetail, handDetail, footDetail, prayerFrames, nearestFrame } from '../src/isyarat.ts'
const browser = await openBrowser()
const errors = []
try {
  for (const [width, height, level, local, webgl, reduced, prayer] of [
    [1280, 800, 'SD 4–6', false, true, false, 'Maghrib'],
    [390, 844, 'PAUD', true, true, false, 'Subuh'],
    [320, 568, 'SD 1–3', false, false, false, 'Maghrib'],
    [844, 390, 'SD 4–6', true, false, true, 'Subuh'],
    [768, 1024, 'SD 4–6', false, true, true, 'Zuhur'],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(width))) continue
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(18000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()])
    })
    if (local)
      page.on('request', (r) => {
        if (/^http/.test(r.url())) errors.push(r.url())
      })
    await page.addInitScript(
      ({ webgl, level, reduced }) => {
        localStorage.setItem(
          'langkah-1-pref',
          JSON.stringify({ level, mode: 'Ikuti', sound: false, reduced, variations: false }),
        )
        if (!webgl) {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
          }
        }
      },
      { webgl, level, reduced },
    )
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const list = steps(prayer)
    const pick = async (id) => {
      const n = list.findIndex((s) => s.id === id)
      assert.ok(n >= 0, id)
      await click('Daftar langkah')
      await page.locator('.select-step button').nth(n).click()
      await page.getByRole('heading', { name: list[n].label, exact: true }).waitFor()
      return n
    }
    const fit = async (tag, save = false) => {
      await page.evaluate(() => document.fonts.ready)
      const issues = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.sheet,.read-card,.reading-parts,.reading-parts button,.reading-variants,.reading-variants button,.lesson-grid,.instructions,.stage-nav,.stage-nav button,.read-row,.arab,.latin,.bacaan-btn',
          ),
        ]
          .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
      assert.deepEqual(issues, [], tag + ' ' + width + 'px ' + JSON.stringify(issues))
      if (save && [1280, 320, 390].includes(width))
        await page.screenshot({
          path: 'tes/hasil/shalat-' + tag + '-' + width + '.png',
          animations: 'disabled',
          fullPage: true,
        })
    }
    const headShot = async (i) => {
      const motion = list[i].motion,
        detail = gazeDetail(motion)
      if (!detail) return
      const seq = prayerFrames(motion, list[i - 1].motion)
      const view = async (angle = false, t = detail.at) => {
        if (!webgl) {
          const n = seq.views.findIndex((v) => v.gaze && !!v.angle === angle)
          const file = seq.key + '-' + (n * seq.times.length + nearestFrame(seq.times, t)) + '.webp'
          if (!local) await page.locator('.stage img[src$="' + file + '"]').waitFor()
          await page.locator('.stage img').evaluate((el) => el.decode())
        }
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        )
        await fit(
          'pandangan-' + seq.key + (angle ? '-kedua' : '') + (t === 1 ? '-kiri' : ''),
          !angle || motion === 'akhir' || motion === 'salam',
        )
      }
      await click('Lihat kepala')
      await btn('Putar').waitFor()
      assert.equal(await page.locator('.cue').innerText(), level === 'PAUD' ? detail.short : detail.cue)
      assert.equal(await btn('Lihat utuh').getAttribute('aria-pressed'), 'true')
      await view()
      if (motion === 'salam') assert.equal(await page.locator('.counter').textContent(), 'Kanan anak')
      if (level !== 'PAUD') {
        await click('Ganti sudut pandang')
        await view(true)
      }
      if (motion === 'salam') {
        await click('Putar')
        await page.locator('.counter').filter({ hasText: 'Kiri' }).waitFor()
        await btn('Putar').waitFor()
        await view(level !== 'PAUD', 1)
        await click('Ulangi')
        await btn('Jeda').waitFor()
        await btn('Lihat utuh').waitFor()
        await click('Lihat utuh')
        await btn('Lihat kepala').waitFor()
      }
    }
    const shot = async (id) => {
      const i = await pick(id)
      const { motion } = list[i]
      const prev = list[i - 1]?.motion
      const { at, label } = handDetail(motion)
      await fit(id + '-awal')
      const frames = prayerFrames(motion, prev)
      const verify = async (n) => {
        if (!webgl) {
          const file =
            frames.key + '-' + (n * frames.times.length + nearestFrame(frames.times, at)) + '.webp'
          await page.waitForFunction(
            (file) =>
              document.querySelector('.stage img')?.src.endsWith(file) || location.protocol === 'file:',
            file,
          )
          await page.locator('.stage img').evaluate((el) => el.decode())
        }
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        )
      }
      await headShot(i)
      const feet = footDetail(motion)
      if (feet) {
        await click('Lihat kaki')
        await btn('Putar').waitFor()
        await btn('Lihat utuh').waitFor()
        assert.equal(await page.locator('.foot-title').innerText(), feet.title)
        assert.equal(await page.locator('.cue').innerText(), level === 'PAUD' ? feet.short : feet.cue)
        await verify(4)
        await fit('kaki-' + frames.key, true)
        if (level !== 'PAUD') {
          await click('Ganti sudut pandang')
          await verify(5)
          await fit('kaki-belakang-' + frames.key, motion === 'akhir')
        }
        if (id === 'S06-1') {
          await click('Ulangi')
          await btn('Jeda').waitFor()
          await btn('Lihat utuh').waitFor()
          await click('Lihat utuh')
          await btn('Lihat kaki').waitFor()
        }
      }
      await click(label)
      await btn('Putar').waitFor()
      await btn('Lihat utuh').waitFor()
      assert.equal(await page.locator('.foot-title').count(), 0)
      await verify(1)
      await fit(motion, true)
      if (level !== 'PAUD') {
        await click('Ganti sudut pandang')
        await verify(3)
        await fit(motion + '-samping', motion === 'tasyahud' || motion === 'akhir')
      }
      if (id === 'S01-1') {
        await click('Lihat utuh')
        await click('Ulangi')
        await btn('Jeda').waitFor()
      }
    }
    const verifyChoices = async (key) => {
      const opts = alternatives[key]
      assert.equal(await page.locator('.reading-variants button').count(), opts.length)
      for (const [id, label] of opts) {
        await click(label)
        assert.equal(await btn(label).getAttribute('aria-pressed'), 'true')
        assert.equal(await page.locator('.arab').textContent(), readings[id].arab)
        assert.equal(await page.locator('.latin').textContent(), readings[id].latin)
        assert.equal(await page.locator('.read-card .source').textContent(), 'Sahih ' + readings[id].ref)
        assert.ok((await page.locator('.read-card article').textContent()).includes(readings[id].arti))
        await fit('bacaan-' + key, id === opts.at(-1)[0])
      }
    }
    try {
      await page.goto(
        local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : 'http://localhost:4184/',
      )
      await click('Belajar Shalat')
      await click(new RegExp('^' + prayer))
      await click('Mulai latihan')
      await page.locator('.stage .pemain.' + (webgl ? 'ready' : 'failed')).waitFor()
      await shot('S01-1')
      await click('Bacaan')
      assert.equal(await page.locator('.arab').textContent(), readings.takbir.arab)
      await click('Tutup')
      await shot('S02-1')
      await click('Bacaan')
      await verifyChoices('istiftah')
      await click('Tutup')
      await shot('S03-1')
      await click('Bacaan')
      assert.equal(await btn('Dzikir ruku’').getAttribute('aria-pressed'), 'true')
      await click('Takbir')
      assert.equal(await page.locator('.arab').textContent(), readings.takbir.arab)
      await click('Dzikir ruku’')
      await verifyChoices('ruku')
      await click('Tutup')
      await pick('S04-1')
      await click('Bacaan')
      await click('Tahmid')
      await verifyChoices('tahmid')
      await click('Tutup')
      await shot('S05-1')
      await click('Bacaan')
      assert.equal(await btn('Dzikir sujud').getAttribute('aria-pressed'), 'true')
      await verifyChoices('sujud')
      await click('Tutup')
      await shot('S06-1')
      assert.equal(await btn('Lihat telunjuk').count(), 0)
      await shot('S07-1')
      await pick('S03-2')
      await click('Bacaan')
      await click('Dzikir ruku’')
      assert.equal(await page.locator('.arab').textContent(), readings.lain2.arab)
      await click('Tutup')
      await shot('S09-2')
      await click('Bacaan')
      assert.equal(await btn('Tasyahud').getAttribute('aria-pressed'), 'true')
      await verifyChoices('tasyahud')
      if (prayer !== 'Subuh') {
        assert.equal(await btn('Shalawat').count(), 0)
        await click('Tutup')
        await shot(list.at(-2).id)
        await click('Bacaan')
        assert.equal(await btn('Tasyahud').getAttribute('aria-pressed'), 'true')
        assert.equal(await btn('Ibnu Abbas').getAttribute('aria-pressed'), 'true')
        await fit('tasyahud-akhir', true)
      }
      await click('Shalawat')
      await verifyChoices('shalawat')
      await click('Doa')
      await verifyChoices('doa')
      await click('Latin')
      assert.equal(await page.locator('.latin').count(), 0)
      await click('Latin')
      await click('Tutup')
      await headShot(await pick(list.at(-1).id))
      await click('Kembali')
      await click('Bacaan Ibadah')
      await click('Tasyahud dan salam')
      await fit('pustaka', true)
      await click('Tasyahud')
      await click('Ibnu Abbas')
      assert.equal(await page.locator('.arab').textContent(), readings.tasyahudAbbas.arab)
      console.log(width, prayer, level, webgl ? '3D' : 'Gambar', local ? 'HTML' : 'Web', 'OK')
    } catch (err) {
      console.log(width, (await page.locator('body').innerText()).slice(0, 470))
      await page.screenshot({ path: 'tes/hasil/shalat-cek.png', fullPage: true })
      throw err
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  console.log('Kesalahan', errors)
  await browser.close()
}
