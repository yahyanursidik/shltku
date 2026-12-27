import { washBridge, washBridges } from '../src/sela.ts'
import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const browser = await openBrowser()
const modes = [
  [390, 844, 'PAUD', true, false],
  [1280, 800, 'SD 4–6', true, false],
  [320, 568, 'SD 1–3', false, false],
  [768, 1024, 'PAUD', false, true],
  [844, 390, 'SD 4–6', true, true],
]
const output = 'tes/hasil/akhwat-'
await mkdir('tes/hasil', { recursive: true })
try {
  for (const [width, height, level, webgl, local] of modes) {
    if (process.argv.length > 2 && !process.argv.includes(String(width))) continue
    const errors = []
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(30000)
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url().slice(0, 155))
    })
    if (local)
      page.on('request', (r) => {
        if (/^http/.test(r.url())) errors.push(r.url())
      })
    await page.addInitScript(
      ({ level, webgl }) => {
        if (!localStorage.getItem('langkah-1-pref'))
          localStorage.setItem(
            'langkah-1-pref',
            JSON.stringify({ level, sound: false, mode: 'Ikuti', reduced: !webgl }),
          )
        if (webgl) {
          // A cleared buffer cannot be read back reliably after WebGL presents a frame.
          const clear = WebGL2RenderingContext.prototype.clear
          WebGL2RenderingContext.prototype.clear = function (...args) {
            this.canvas.frames = (this.canvas.frames ?? 0) + 1
            return clear.apply(this, args)
          }
        } else {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (k, ...args) {
            return k.startsWith('webgl') ? null : get.call(this, k, ...args)
          }
        }
      },
      { level, webgl },
    )
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const checked = async (name) => assert.equal(await btn(name).getAttribute('aria-pressed'), 'true')
    const state = webgl ? '.ready' : '.failed'
    const stage = async (label = 'Akhwat') => {
      await page.locator('.stage .pemain' + state + '[aria-label^="' + label + '."]').waitFor()
      if (!webgl) {
        await page.waitForTimeout(190)
        const src = await page.locator('.stage-img img').evaluate(async (img) => {
          // The player may advance while decode() is pending. Decode the
          // exact frame we saw instead of a changing image element.
          const frame = new Image()
          frame.src = img.src
          await frame.decode()
          return frame.src.slice(0, 75)
        })
        assert.match(src, local ? /^data:image\/webp/ : label === 'Akhwat' ? /\/akhwat\// : /\/pose\//)
      }
    }
    const fit = async () => {
      const bad = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.setup,.sheet,.portraits,.portraits button,.stage-nav,.instructions,.cue,.references,.move-options button,.move-options fieldset',
          ),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
      )
      assert.deepEqual(bad, [])
    }
    const shot = async (name) => {
      await page.waitForTimeout(270)
      await page.screenshot({ path: output + name + '-' + width + '.png', animations: 'disabled' })
      await fit()
    }
    const step = async (i, example = 'Akhwat') => {
      await click('Daftar langkah')
      await page.locator('.select-step button').nth(i).click()
      await stage(example)
    }
    const relaxedHands = async (example) => {
      await click('Mulai latihan')
      await stage(example)
      await step(6, example)
      await click('Lihat tangan')
      await btn('Putar').waitFor()
      await stage(example)
      assert.match(await page.locator('.cue').innerText(), /di atas paha, dekat lutut/)
      await shot('duduk-' + example)
    }
    try {
      await page.goto(
        local
          ? new URL('../Langkah Ibadahku.html', import.meta.url).href
          : process.env.URL || 'http://localhost:4184/',
        { timeout: 90000 },
      )
      await page.locator('.anak .pemain' + state).waitFor()
      await click('Belajar Wudhu')
      await checked('Ikhwan')
      assert.equal(await btn('Info simulasi').count(), 0)
      await btn('Akhwat').press('Space')
      await checked('Akhwat')
      await shot('pilih-wudhu')
      await click('Info simulasi')
      const info = page.getByRole('dialog', { name: 'Info simulasi wudhu', exact: true })
      await info.waitFor()
      await shot('info-awal')
      assert.match(await info.innerText(), /tetap berpakaian lengkap/)
      await info.getByText('Dalil dan penjelasan').click()
      assert.equal(await info.locator('a').count(), 6)
      assert.ok(await info.locator('a[href="https://quran.com/24/31"]').count())
      await click('Kembali ke pilihan')
      await checked('Akhwat')
      await page.reload({ timeout: 90000 })
      await checked('Akhwat')
      await click('Mulai latihan')
      await stage()
      assert.match(await page.locator('.cue').innerText(), /tertutup/)
      await shot('wudhu')
      for (const i of [1, 2, 3, 4, 5, 6, 7]) {
        await step(i)
        await btn('Info simulasi').waitFor()
        assert.ok(
          await page.evaluate(() => {
            const box = (s) => document.querySelector(s)?.getBoundingClientRect()
            const a = box('.simulation-info'),
              b = box('.counter')
            return !!a && (!b || a.right < b.left)
          }),
        )
        if (i === 4 && !webgl && !local) {
          // Still images refresh every 120 ms. Allow any decoded frame in
          // the short lift, crossover and release windows, in that order.
          const frames = washBridges.filter((b) => b.motion === 'siku').flatMap((b) => b.frames)
          for (const [from, to] of [
            [0.47, 0.486],
            [0.495, 0.51],
            [0.52, 0.54],
            [0.965, 0.985],
          ]) {
            const files = frames
              .filter((f) => from <= f.progress && f.progress <= to)
              .map((f) => '/akhwat/' + f.file + '.webp')
            assert.ok(files.length >= 3)
            await page.waitForFunction((paths) => {
              const img = document.querySelector('.stage-img img')
              return (
                img?.complete &&
                img.naturalWidth > 0 &&
                paths.some((path) => img.currentSrc.endsWith(path))
              )
            }, files)
            await page.screenshot({
              path: output + 'alih-siku-' + Math.round(from * 1000) + '-' + width + '.png',
            })
          }
          await click('Ulangi')
        }
        if (i === 6) {
          assert.match(await page.locator('.cue').innerText(), /Kaus kaki hanya untuk simulasi/)
          await shot('rok-kaki')
          if (!webgl && !local) {
            // Follow playback through the two-foot support, rather than
            // loading the intermediate images directly.
            for (const [time, label] of [
              [0.457, 'turun'],
              [0.5, 'menapak'],
              [0.553, 'angkat'],
            ]) {
              const file = washBridge('kaki', time).file
              await page.waitForFunction((name) => {
                const img = document.querySelector('.stage-img img')
                return (
                  img?.currentSrc.endsWith('/akhwat/' + name + '.webp') &&
                  img.complete &&
                  img.naturalWidth > 0
                )
              }, file)
              assert.equal(await page.locator('.counter').innerText(), 'Ganti kaki')
              assert.match(await page.locator('.cue').innerText(), /kaki kanan.*kaki kiri/)
              const mode = await page.locator('.stage-img small').boundingBox()
              assert.ok(mode.x + mode.width < width * 0.45, 'Label tidak boleh menutupi telapak')
              await page.screenshot({ path: output + 'ganti-kaki-' + label + '-' + width + '.png' })
            }
          }
          const replay = btn('Ulangi ganti kaki')
          const inView = () =>
            page.locator('.stage-img').evaluate((e) => {
              const box = e.getBoundingClientRect()
              return box.top >= -1 && box.bottom <= innerHeight + 1
            })
          const cue = (text) => page.locator('.cue').filter({ hasText: text }).waitFor()
          const pair = await page.locator('.gap-actions button').evaluateAll((buttons) =>
            buttons.map((button) => {
              const { top, width, height } = button.getBoundingClientRect()
              return { top, width, height }
            }),
          )
          assert.equal(pair.length, 2)
          assert.equal(pair[0].top, pair[1].top, 'Tombol latihan kaki sejajar')
          assert.ok(pair.every(({ width, height }) => width >= 44 && height >= 44))
          await replay.press('Enter')
          await cue('Turunkan kaki kanan perlahan.')
          assert.ok(await inView(), 'Tampilan utuh harus terlihat ketika mengulang pergantian kaki')
          await click('Jeda')
          await btn('Putar').waitFor()
          assert.equal(await page.locator('.counter').innerText(), 'Ganti kaki')
          await click('Putar')
          await cue('Kedua kaki menapak.')
          assert.ok(
            await page.locator('.stage').evaluate((stage) => {
              const bounds = (selector) => stage.querySelector(selector).getBoundingClientRect()
              return bounds('.stage-img').bottom <= bounds('.stage-nav').top
            }),
            'Tombol pemutar tidak boleh menutupi kaki',
          )
          await page.screenshot({ path: output + 'ulang-ganti-kaki-' + width + '.png' })
          await fit()
          await cue('Angkat kaki kiri perlahan.')
          await btn('Putar').waitFor()
          assert.equal(await page.locator('.counter').innerText(), 'Kiri · 1 dari 3')
          if (level !== 'PAUD') assert.equal(await btn('Pelan').getAttribute('aria-pressed'), 'false')
          await click('Putar')
          await btn('Jeda').waitFor()
        }
        if (i === 1 || i === 6) await click('Lihat sela jari')
        if (i >= 1 && i <= 6) {
          await click('Info simulasi')
          await info.waitFor()
          const focused = info.locator('li[data-current] strong')
          assert.equal(
            await focused.innerText(),
            [
              'Kedua tangan',
              'Mulut dan hidung',
              'Wajah',
              'Tangan sampai siku',
              'Kepala dan telinga',
              'Kaki sampai mata kaki',
            ][i - 1],
          )
          assert.equal(await info.locator('.wash-explanation li').count(), 1)
          assert.ok(
            await focused.evaluate((el) => {
              const card = el.closest('li').getBoundingClientRect()
              const sheet = el.closest('.sheet').getBoundingClientRect()
              return card.top >= sheet.top && card.bottom <= sheet.bottom
            }),
            'Petunjuk aktif perlu terlihat tanpa menggulir',
          )
          const count = await page.locator('.counter').allInnerTexts()
          const stageFrame = () =>
            page
              .locator('.stage .pemain')
              .evaluate((e) => e.querySelector('img')?.currentSrc || e.querySelector('canvas').frames)
          let paused
          if (i === 6) {
            assert.match(await info.innerText(), /Kaus kaki hanya untuk simulasi/)
            await shot('info-kaki')
          }
          if (i === 4) {
            await shot('info-siku')
            paused = await stageFrame()
            assert.ok(paused)
            await page.waitForTimeout(420)
            assert.equal(await stageFrame(), paused)
          }
          assert.deepEqual(await page.locator('.counter').allInnerTexts(), count)
          await click('Kembali ke latihan')
          await info.waitFor({ state: 'detached' })
          await stage()
          if (i === 6) {
            const demo = page.locator('.stage .pemain[aria-label*="Alat peraga kaki"]')
            await demo.waitFor()
            assert.equal(await btn('Ulangi ganti kaki').count(), 0)
            await shot('peraga-kaki')
            await click('Sela jari kiri')
            await stage()
            await shot('peraga-kiri')
            assert.match(await page.locator('.counter').innerText(), /Kiri/)
            await click('Lihat utuh')
            await stage()
            await demo.waitFor({ state: 'detached' })
            await shot('rok-kiri')
            await click('Lihat dekat')
            await demo.waitFor()
            await click('Sela jari kanan')
            await stage()
            assert.match(await page.locator('.counter').innerText(), /Kanan/)
            await click('Lihat utuh')
            await stage()
            await shot('rok-kanan')
          }
          if (i === 4) {
            await shot('baju-siku')
            if (webgl) assert.ok((await stageFrame()) > paused)
          }
          if (i >= 1 && i <= 4) {
            const stepName = ['tangan', 'mulut', 'wajah', 'siku'][i - 1]
            if (i !== 1) await click('Lihat dekat')
            await btn('Lihat utuh').waitFor()
            await stage()
            await shot(stepName + '-dekat')
            if (level !== 'PAUD') {
              const view = 'Ganti sudut pandang'
              await click(view)
              await checked(view)
              await stage()
              if (!webgl && i !== 1) {
                const alternate = await page.locator('.stage-img img').evaluate((el) => {
                  const assets = globalThis.langkahAssets
                  if (!assets) return el.currentSrc.includes('/akhwat/samping-')
                  return Object.keys(assets).some(
                    (key) => key.startsWith('/akhwat/samping-') && assets[key] === el.currentSrc,
                  )
                })
                assert.ok(alternate, 'Tampilan dari samping harus tersedia dalam mode gambar')
              }
              await shot(stepName + '-samping')
              await click(view)
            }
            await click('Lihat utuh')
            await stage()
          }
        }
        if (i === 5) {
          await shot('jilbab-utuh')
          await click('Lihat dekat')
          await btn('Lihat utuh').waitFor()
          await stage()
          await shot('peraga-kepala')
          await click('Lihat utuh')
          await click('Lihat telinga')
          await page.waitForTimeout(390)
          const inFrame = () =>
            page.locator('.stage-img').evaluate((e) => {
              const view = e.getBoundingClientRect()
              return view.top >= -1 && view.bottom <= innerHeight + 1
            })
          assert.ok(await inFrame(), 'Alat peraga telinga harus terlihat setelah menggulir')
          await shot('telinga')
          await click('Lihat utuh')
          await stage()
          assert.ok(await inFrame(), 'Jilbab dan kedua tangan harus terlihat setelah kembali')
          await shot('jilbab-telinga')
        }
        await fit()
      }
      await click('Kembali')
      await page.locator('.anak .pemain' + state + '[aria-label*=mukena]').waitFor()
      await shot('beranda')
      await click('Belajar Shalat')
      await click(/^Subuh/)
      await checked('Akhwat')
      await shot('pilih-shalat')
      await relaxedHands('Akhwat')
      await click('Kembali')
      await click('Belajar Shalat')
      await click(/^Subuh/)
      assert.equal(await btn('Info simulasi').count(), 0)
      await page.locator('.move-setup summary').click()
      await click('Sejajar telinga')
      await click('Lutut dahulu')
      await click('Diangkat saat berdoa')
      await click('Telapak di lutut kanan')
      const pictures = page.locator('.move-setup img')
      assert.ok((await pictures.count()) > 9)
      const matches = await pictures.evaluateAll(async (ims) => {
        await Promise.all(ims.map((im) => im.decode()))
        return ims.every((im) => im.src.startsWith('data:image/webp') || im.src.includes('/akhwat/'))
      })
      assert.ok(matches)
      await fit()
      await page.locator('.move-setup summary').click()
      await click('Mulai latihan')
      await stage()
      assert.match(await page.locator('.cue').innerText(), /mukena/)
      await shot('shalat')
      for (const [i, detail] of [
        [1, 'Lihat takbir'],
        [2, 'Lihat tangan'],
        [3, 'Lihat kepala'],
        [5, 'Lihat kaki'],
        [6, 'Lihat tangan kanan'],
        [8, null],
        [15, 'Lihat telunjuk'],
        [16, 'Lihat kepala'],
      ]) {
        await step(i)
        if (detail) await click(detail)
        await stage()
        if (i === 1 || i === 6 || i === 5) await shot('gerak-' + i)
        if (i === 5) {
          await click('Lihat utuh')
          await btn('Lihat kaki').waitFor()
          await stage()
          await shot('mukena-kembali')
        }
        await fit()
      }
      await click('Kembali')
      await click('Pendamping')
      await checked('Akhwat')
      await page.locator('summary').filter({ hasText: 'Wudhu dan shalat akhwat' }).click()
      assert.equal(await page.locator('details[open] .references a').count(), 9)
      await click('Ikhwan')
      await checked('Ikhwan')
      await checked('Sejajar telinga')
      await click('Kembali')
      await page.locator('.anak .pemain' + state + '[aria-label*=peci]').waitFor()
      await click('Belajar Shalat')
      await click(/^Isya/)
      await checked('Ikhwan')
      await page.locator('.move-setup summary').click()
      await click('Di atas paha')
      await click('Tidak diangkat')
      await page.locator('.move-setup summary').click()
      await relaxedHands('Ikhwan')
      assert.deepEqual(errors, [])
      console.log('OK', width, level, webgl ? '3D' : 'gambar', local ? 'HTML' : 'web')
    } catch (e) {
      console.error(width, errors.slice(0, 4), (await page.locator('body').innerText()).slice(0, 400))
      await page.screenshot({ path: output + 'galat-' + width + '.png' })
      throw e
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}
