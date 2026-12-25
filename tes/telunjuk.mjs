import { openBrowser } from './browser.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { steps } from '../src/materi.ts'
import { readings } from '../src/bacaan.ts'
import { fingerClips, finger, liftStart } from '../src/telunjuk.ts'
import { nearestFrame, prayerFrames, leftFrames, rightFrames } from '../src/isyarat.ts'

const browser = await openBrowser()
const problems = []
try {
  for (const [
    width,
    height,
    level,
    webgl,
    local,
    lesson,
    moveIndex,
    indexAtIllallah,
    indexAfterSalam,
  ] of [
    [390, 844, 'PAUD', true, false, 'Maghrib', true, true, true],
    [320, 568, 'SD 1–3', false, true, 'Isya', false, false, false],
    [1280, 800, 'SD 4–6', false, false, 'Subuh', true, false, true],
    [844, 390, 'SD 4–6', true, true, 'Subuh', false, true, false],
    [768, 1024, 'SD 1–3', true, false, 'Zuhur', true, false, false],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(width))) continue
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) problems.push(r.url())
    })
    page.on('request', (r) => {
      if (local && /^http/.test(r.url())) problems.push(r.url())
    })
    await page.addInitScript(
      ({ level, webgl }) => {
        if (!localStorage.getItem('langkah-1-pref'))
          localStorage.setItem(
            'langkah-1-pref',
            JSON.stringify({ level, sound: false, reduced: !webgl, mode: 'Ikuti' }),
          )
        if (!webgl) {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
          }
        }
      },
      { level, webgl },
    )
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const selected = async (name) =>
      assert.equal(await btn(name).getAttribute('aria-pressed'), 'true', name)
    const shot = async (name) => {
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
      })
      const issues = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.sheet,.move-options,.move-setup,.left-gesture,.right-gesture,.seat-actions,.seat-actions button,.index-time,.index-actions,.index-actions button,.instructions,.stage-nav,.move-options button,.cue,.arab,.latin,.read-card',
          ),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
      assert.deepEqual(issues, [], name)
      if ([320, 390, 1280].includes(width) || /kiri|kanan/.test(name))
        await page.screenshot({
          path: 'tes/hasil/telunjuk-' + name + '-' + width + '.png',
          fullPage: true,
          animations: 'disabled',
        })
    }
    const clenchHand = [390, 320, 844].includes(width)
    const leftKnee = [390, 844, 1280].includes(width)
    const rightKnee = [390, 320, 1280].includes(width)
    const settings = { leftKnee, rightKnee, clenchHand, moveIndex, indexAtIllallah, indexAfterSalam }
    const list = steps(lesson, undefined, 'Iftirasy', settings)
    const verifyStill = async (i, p, angle, side) => {
      if (webgl) return
      const step = list[i]
      const { times, key, views } = side
        ? (side === 'right' ? rightFrames : leftFrames)(step.motion, step.variant)
        : prayerFrames(step.motion, list[i - 1].motion, step.variant)
      const view = views.findIndex((v) => (side || v.close) && !!v.angle === angle)
      assert.ok(view >= 0)
      const path = key + '-' + (view * times.length + nearestFrame(times, p)) + '.webp'
      const suffix = local
        ? (await readFile('public/pose/' + path)).toString('base64').slice(-184)
        : path
      await page.waitForFunction((s) => document.querySelector('.stage img')?.src.endsWith(s), suffix)
      await page.locator('.stage img').evaluate((im) => im.decode())
    }
    try {
      await page.goto(
        local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : 'http://localhost:4184/',
      )
      await click('Pendamping')
      const options = [
        ['Di atas paha kiri', 'Memegang lutut kiri'],
        ['Di atas paha kanan', 'Di atas lutut kanan'],
        ['Lingkarkan ibu jari dan jari tengah', 'Genggam semua jari kecuali telunjuk'],
        ['Tidak digerakkan', 'Digerakkan saat berdoa'],
        ['Sejak awal tasyahud', 'Saat “illallāh”'],
        ['Sebelum salam pertama', 'Setelah salam kedua'],
      ]
      for (const [base, alt] of options) {
        await selected(base)
        await click(alt)
      }
      await page.reload()
      for (const [, alt] of options) await selected(alt)
      await page.locator('summary').filter({ hasText: 'Tangan kiri saat tasyahud' }).click()
      await page.getByText(/telapak menutupi lutut/).waitFor()
      await page.locator('summary').filter({ hasText: 'Letak tangan kanan saat tasyahud' }).click()
      await page.getByText(/lutut kanan saat tasyahud dan telunjuk/).waitFor()
      await page.getByText('Telunjuk saat tasyahud', { exact: true }).click()
      await page.getByText(/Darussalam menilainya/).waitFor()
      await page.getByText(/Ibnu Umar \(Muslim 580c\)/).waitFor()
      await click('Kembali')
      await click('Belajar Shalat')
      await click(new RegExp('^' + lesson))
      await page.locator('.move-setup summary').click()
      for (const [i, pair] of options.entries()) {
        const name = pair[+Object.values(settings)[i]]
        await selected(pair[1])
        await btn(name).focus()
        await page.keyboard.press('Enter')
        await selected(name)
      }
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('langkah-1-pref')).clenchHand),
        clenchHand,
      )
      const previews = page.locator('.index-gesture img')
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('langkah-1-pref')).leftKnee),
        leftKnee,
      )
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('langkah-1-pref')).rightKnee),
        rightKnee,
      )
      const rightPreview = await page.locator('.right-gesture img').evaluateAll(async (images) => {
        await Promise.all(images.map((im) => im.decode()))
        return images.map((im) => im.src)
      })
      assert.equal(new Set(rightPreview).size, 2)
      const leftPreview = await page.locator('.left-gesture img').evaluateAll(async (images) => {
        await Promise.all(images.map((im) => im.decode()))
        return images.map((im) => im.src)
      })
      assert.equal(new Set(leftPreview).size, 2)
      await previews.evaluateAll((images) => Promise.all(images.map((im) => im.decode())))
      const src = await previews.evaluateAll((images) => images.map((im) => im.src))
      assert.notEqual(src[0], src[1])
      assert.equal(src[+clenchHand], src[2])
      const reveal = async (selector) =>
        page
          .locator(selector)
          .first()
          .evaluate(
            (el) =>
              (el.closest('.sheet').scrollTop +=
                el.getBoundingClientRect().top -
                el.closest('.sheet').querySelector('.sheet-head').getBoundingClientRect().bottom -
                8),
          )
      await reveal('.left-gesture')
      await shot('pilihan-kiri')
      await reveal('.right-gesture')
      await shot('pilihan-kanan')
      await reveal('.index-gesture')
      await shot('pilihan')
      await click('Mulai latihan')
      await page.locator('.stage .pemain.' + (webgl ? 'ready' : 'failed')).waitFor()
      for (const [i, step] of list.entries()) {
        if (!step.id.startsWith('S09')) continue
        const final = list[i + 1].motion === 'salam'
        await click('Daftar langkah')
        await page.locator('.select-step button').nth(i).click()
        await click('Lihat tangan kiri')
        await click('Jeda')
        await click('Putar')
        await btn('Putar').waitFor()
        assert.match(
          await page.locator('.cue').innerText(),
          leftKnee ? /Pegang lutut kiri/ : /di atas paha kiri/,
        )
        await verifyStill(i, 0.38, false, 'left')
        await shot(final ? 'kiri-akhir' : 'kiri-awal')
        if (level !== 'PAUD') {
          await click('Ganti sudut pandang')
          await verifyStill(i, 0.38, true, 'left')
        }
        await click('Ulangi')
        await btn('Jeda').waitFor()
        await click('Lihat tangan kanan')
        await click('Jeda')
        await click('Putar')
        await btn('Putar').waitFor()
        const end = liftStart(step.variant) + finger.lift
        assert.match(
          await page.locator('.cue').innerText(),
          rightKnee ? /di atas lutut kanan/ : /di atas paha kanan/,
        )
        await verifyStill(i, end, false, 'right')
        await shot(final ? 'kanan-akhir' : 'kanan-awal')
        if (level !== 'PAUD') {
          await click('Ganti sudut pandang')
          await verifyStill(i, end, true, 'right')
          await shot('kanan-atas')
        }
        await click('Ulangi')
        await btn('Jeda').waitFor()
        await click('Lihat telunjuk')
        await click('Jeda')
        await btn('Putar').waitFor()
        await click('Putar')
        const clips = fingerClips(step.variant, final, indexAfterSalam)
        for (const [j, clip] of clips.entries()) {
          await click(clip.label)
          await selected(clip.label)
          await btn('Putar').waitFor()
          assert.ok(
            (await page.locator('.cue').innerText())
              .toLowerCase()
              .includes(
                [
                  clenchHand ? 'genggam' : 'lingkaran',
                  indexAtIllallah ? 'illallāh' : 'at-taḥiyyātu',
                  moveIndex ? 'gerakkan' : 'tahan',
                  final ? (indexAfterSalam ? 'salam kedua' : 'salam pertama') : 'rakaat ketiga',
                ][j],
              ),
          )
          await verifyStill(clip.nextStep ? i + 1 : i, clip.end, false)
          assert.equal(await page.locator('.instructions h2').innerText(), step.label)
          if (final || clip.nextStep)
            await shot((final ? 'akhir' : 'awal') + '-' + (j === 0 ? 'bentuk' : j - 1))
          if ((j === 1 || clip.nextStep) && level !== 'PAUD') {
            await click('Ganti sudut pandang')
            await verifyStill(clip.nextStep ? i + 1 : i, clip.end, true)
            await click('Ganti sudut pandang')
          }
        }
        await click('Bacaan')
        await selected('Tasyahud')
        assert.match(
          await page.locator('.when-read').innerText(),
          leftKnee ? /Pegang lutut kiri/ : /di atas paha kiri/,
        )
        assert.match(
          await page.locator('.when-read').innerText(),
          rightKnee ? /di atas lutut kanan/ : /di atas paha kanan/,
        )
        assert.match(await page.locator('.when-read').innerText(), clenchHand ? /Genggam/ : /lingkaran/)
        for (const [name, id] of [
          ['Ibnu Mas‘ud', 'tasyahud'],
          ['Ibnu Abbas', 'tasyahudAbbas'],
        ]) {
          await click(name)
          for (const type of ['arab', 'latin'])
            assert.equal(await page.locator('.' + type).textContent(), readings[id][type])
          assert.equal(
            await page.locator('.arab mark').textContent(),
            indexAtIllallah ? 'إِلَّا اللَّهُ' : 'التَّحِيَّاتُ',
          )
          assert.equal(
            await page.locator('.latin mark').textContent(),
            indexAtIllallah ? 'illallāh' : 'At-taḥiyyātu',
          )
        }
        await shot('bacaan')
        await click('Tutup')
        await click('Lihat utuh')
        await click('Lihat kaki')
        await click('Lihat telunjuk')
        await click('Turunkan')
        await click('Lihat tangan kanan')
        await btn('Jeda').waitFor()
        assert.equal(await page.locator('.instructions h2').innerText(), step.label)
        await click('Lihat tangan kiri')
        await btn('Putar').waitFor()
        await verifyStill(i, 0.38, false, 'left')
        await click('Lihat kepala')
        await click('Lihat utuh')
        await click('Lanjut')
        assert.equal(await page.locator('.instructions h2').innerText(), list[i + 1].label)
      }
      console.log(
        width,
        lesson,
        level,
        webgl ? '3D' : 'gambar',
        local ? 'HTML' : 'web',
        JSON.stringify(settings),
        'OK',
      )
    } catch (e) {
      await page.screenshot({ path: '/tmp/telunjuk-gagal-' + width + '.png', fullPage: true })
      throw e
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
}
