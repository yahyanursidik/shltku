import { openBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { steps } from '../src/materi.ts'
import { prayerFrames, parts, leftFrames, rightFrames } from '../src/isyarat.ts'
import { betweenLeftCue, betweenRightCue, duaClips, duaTiming, duaClipCue } from '../src/telunjuk.ts'
import { rinseFrames, handRinse, toeRinse } from '../src/sela.ts'
import { readFile } from 'node:fs/promises'
const browser = await openBrowser()
const errors = []
try {
  for (const [width, height, local, webgl, kneesFirst, skipRest, level, reduced] of [
    [390, 844, false, true, true, true, 'PAUD', false],
    [320, 568, true, false, true, false, 'SD 1–3', true],
    [1280, 800, false, false, false, true, 'SD 4–6', false],
    [768, 1024, true, true, false, false, 'SD 4–6', false],
    [844, 390, true, false, true, true, 'PAUD', true],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(width))) continue
    const page = await browser.newPage({ viewport: { width, height }, offline: local })
    page.setDefaultTimeout(16000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    if (local)
      page.on('request', (r) => {
        if (/^http/.test(r.url())) errors.push(r.url())
      })
    await page.addInitScript(
      ({ webgl, level, reduced }) => {
        if (!localStorage.getItem('langkah-1-pref'))
          localStorage.setItem(
            'langkah-1-pref',
            JSON.stringify({ level, mode: 'Ikuti', sound: false, reduced }),
          )
        if (!webgl) {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (k, ...args) {
            return k.startsWith('webgl') ? null : get.call(this, k, ...args)
          }
        }
      },
      { webgl, level, reduced },
    )
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name) => btn(name).click()
    const fit = async () => {
      const bad = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.sheet,.setup,.move-options,.move-options fieldset,.move-options button,.move-options span,.move-setup,.instructions,.stage-nav,.cue,.parts,.index-actions,.index-actions button',
          ),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
      )
      assert.deepEqual(bad, [])
    }
    const shot = async (id) => {
      await page.evaluate(
        () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))),
      )
      await page.screenshot({
        path: 'tes/hasil/pilihan-' + id + '-' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
    }
    const pressed = async (label) =>
      assert.equal(await btn(label).getAttribute('aria-pressed'), 'true', label)
    const earsHigh = [390, 320, 844].includes(width),
      foldItidal = [390, 1280, 844].includes(width)
    const heightLabel = earsHigh ? 'Sejajar telinga' : 'Sejajar bahu'
    const armLabel = foldItidal ? 'Bersedekap' : 'Lurus di samping badan'
    const imageAt = async (frames, p, view) => {
      if (webgl) return
      const file = frames.key + '-' + (frames.times.length * view + frames.times.indexOf(p)) + '.webp'
      const suffix = local
        ? (await readFile('public/pose/' + file)).toString('base64').slice(-168)
        : file
      await page.waitForFunction((s) => document.querySelector('.stage img')?.src.endsWith(s), suffix)
      await page.locator('.stage img').evaluate((img) => img.decode())
    }
    const first = kneesFirst ? 'Lutut dahulu' : 'Tangan dahulu',
      rise = skipRest ? 'Langsung berdiri' : 'Duduk istirahat'
    // Each manual choice changes only one hand relative to this preset.
    const betweenKnees = [390, 768].includes(width)
    const betweenRight = width === 390 || width === 768 ? 'thigh' : 'knee'
    const betweenLeft = width === 768 ? 'follow' : width === 320 ? 'thigh' : 'cup'
    const betweenIndex = [320, 390, 1280].includes(width)
    const moveBetweenIndex = width !== 320
    const betweenRing = width !== 1280
    const fingerChoice = betweenIndex ? 'Diangkat saat berdoa' : 'Tidak diangkat'
    const surface = betweenRight === 'knee' ? 'lutut' : 'paha'
    const rightLabel = 'Telapak di ' + surface + ' kanan'
    try {
      await page.goto(
        local ? new URL('../Langkah Ibadahku.html', import.meta.url).href : 'http://localhost:4184/',
      )
      await click('Pendamping')
      await pressed('Sejajar bahu')
      await pressed('Lurus di samping badan')
      await click('Sejajar telinga')
      await click('Bersedekap')
      await pressed('Tangan dahulu')
      await pressed('Di atas paha')
      await pressed('Telapak di paha kiri')
      await pressed('Telapak di paha kanan')
      await btn('Telapak di lutut kanan').press('Space')
      await pressed('Telapak di lutut kanan')
      await pressed('Telapak di paha kiri')
      await pressed('Di atas paha kanan')
      await btn('Pegang lutut kiri').press('Space')
      await pressed('Pegang lutut kiri')
      await pressed('Di atas paha kiri')
      await pressed('Tidak diangkat')
      assert.equal(await btn('Bentuk lingkaran').count(), 0)
      assert.equal(await btn('Gerakkan saat berdoa').count(), 0)
      await click('Diangkat saat berdoa')
      await pressed('Genggam selain telunjuk')
      await btn('Bentuk lingkaran').press('Space')
      await pressed('Bentuk lingkaran')
      await pressed('Lingkarkan ibu jari dan jari tengah')
      await click('Genggam semua jari kecuali telunjuk')
      await pressed('Bentuk lingkaran')
      await pressed('Tahan tanpa gerakan')
      await btn('Gerakkan saat berdoa').press('Space')
      await pressed('Gerakkan saat berdoa')
      await pressed('Telapak di lutut kanan')
      await pressed('Diangkat saat berdoa')
      await pressed('Tidak digerakkan')
      await pressed('Di atas paha kiri')
      await pressed('Di atas paha kanan')
      await pressed('Duduk istirahat')
      await click('Lutut dahulu')
      await click('Langsung berdiri')
      await page.reload()
      await pressed('Pegang lutut kiri')
      await pressed('Di atas paha kiri')
      await pressed('Bentuk lingkaran')
      await pressed('Genggam semua jari kecuali telunjuk')
      await pressed('Diangkat saat berdoa')
      await pressed('Gerakkan saat berdoa')
      await pressed('Telapak di lutut kanan')
      await pressed('Sejajar telinga')
      await pressed('Bersedekap')
      await pressed('Lutut dahulu')
      await pressed('Langsung berdiri')
      await fit()
      await click('Kembali')
      await click('Belajar Shalat')
      await click(/^Isya/)
      await page.locator('.move-setup summary').click()
      await pressed('Telapak di lutut kanan')
      await pressed('Pegang lutut kiri')
      await click('Samakan kedua tangan')
      assert.equal(await btn('Samakan kedua tangan').count(), 0)
      assert.equal(await btn('Pegang lutut kiri').getAttribute('aria-pressed'), 'false')
      await pressed('Di atas lutut')
      await click(betweenKnees ? 'Di atas lutut' : 'Di atas paha')
      await click(rightLabel)
      await pressed(rightLabel)
      await pressed('Di atas paha kanan')
      await btn(rightLabel).evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await shot('letak-kanan-antara')
      if (betweenLeft !== 'follow') {
        const label = betweenLeft === 'cup' ? 'Pegang lutut kiri' : 'Telapak di paha kiri'
        await click(label)
        await pressed(label)
        await btn(label).evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await shot('pilihan-kiri-antara')
      }
      await pressed(rightLabel)
      await pressed('Diangkat saat berdoa')
      const previews = async (name) =>
        btn(name)
          .locator('img')
          .evaluate((el) => el.src)
      assert.notEqual(await previews('Telapak di paha kiri'), await previews('Pegang lutut kiri'))
      assert.notEqual(await previews('Telapak di paha kanan'), await previews('Telapak di lutut kanan'))
      const before = await previews(rightLabel)
      await click('Tidak diangkat')
      assert.equal(await btn('Bentuk lingkaran').count(), 0)
      assert.equal(await btn('Genggam selain telunjuk').count(), 0)
      assert.equal(await btn('Tahan tanpa gerakan').count(), 0)
      assert.equal(before, await previews(rightLabel))
      assert.notEqual(await previews('Tidak diangkat'), await previews('Diangkat saat berdoa'))
      await click(fingerChoice)
      await pressed(fingerChoice)
      if (betweenIndex) {
        await pressed('Bentuk lingkaran')
        assert.notEqual(await previews('Bentuk lingkaran'), await previews('Genggam selain telunjuk'))
        const ringPreview = await previews('Gerakkan saat berdoa')
        await click('Genggam selain telunjuk')
        assert.notEqual(await previews('Gerakkan saat berdoa'), ringPreview)
        const shape = betweenRing ? 'Bentuk lingkaran' : 'Genggam selain telunjuk'
        await click(shape)
        await pressed(shape)
        await btn(shape).evaluate((e) => e.scrollIntoView({ block: 'center' }))
        await shot('bentuk-antara')
        await pressed('Gerakkan saat berdoa')
        assert.notEqual(await previews('Tahan tanpa gerakan'), await previews('Gerakkan saat berdoa'))
        if (!moveBetweenIndex) await click('Tahan tanpa gerakan')
        const selection = moveBetweenIndex ? 'Gerakkan saat berdoa' : 'Tahan tanpa gerakan'
        await pressed(selection)
        await btn(selection).evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await shot('gerak-antara')
      }
      await pressed(rightLabel)
      await pressed('Tidak digerakkan')
      const summary =
        'Di antara dua sujud · ' +
        'Kanan di ' +
        surface +
        (betweenLeft === 'follow'
          ? ' · Kiri di lutut'
          : betweenLeft === 'cup'
            ? ' · Pegang lutut kiri'
            : ' · Kiri di paha') +
        ' · Telunjuk ' +
        (betweenIndex
          ? moveBetweenIndex
            ? 'diangkat dan digerakkan'
            : 'diangkat dan ditahan'
          : 'tidak diangkat') +
        (betweenIndex ? (betweenRing ? ' · Lingkaran' : ' · Genggaman') : '')
      await page.getByText(summary, { exact: true }).waitFor()
      await btn(fingerChoice).evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await shot('telunjuk-antara')
      if ([320, 390, 1280].includes(width)) {
        await btn('Di atas lutut').evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await shot('antara')
      }
      await pressed('Lutut dahulu')
      await pressed('Langsung berdiri')
      await pressed('Sejajar telinga')
      await pressed('Bersedekap')
      await click(heightLabel)
      await click(armLabel)
      await pressed(heightLabel)
      await pressed(armLabel)
      await click(first)
      await click(rise)
      await pressed(first)
      await pressed(rise)
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('langkah-1-pref')))
      assert.equal(saved.earsHigh, earsHigh)
      assert.equal(saved.foldItidal, foldItidal)
      assert.equal(saved.kneesFirst, kneesFirst)
      assert.equal(saved.betweenKnees, betweenKnees)
      assert.equal(saved.betweenLeft, betweenLeft)
      assert.equal(saved.betweenRight, betweenRight)
      assert.equal(saved.rightKnee, false)
      assert.equal(saved.leftKnee, false)
      assert.equal(saved.betweenIndex, betweenIndex)
      assert.equal(saved.betweenRing, betweenRing)
      assert.equal(saved.clenchHand, true)
      assert.equal(saved.moveBetweenIndex, moveBetweenIndex)
      assert.equal(saved.skipRest, skipRest)
      await page
        .locator('.move-options img')
        .evaluateAll((els) => Promise.all(els.map((el) => el.decode())))
      await fit()
      await page.locator('.move-setup summary').evaluate((s) => s.scrollIntoView({ block: 'start' }))
      await fit()
      if ([320, 390, 1280].includes(width)) await shot('tangan')
      await page.locator('.move-options fieldset').last().scrollIntoViewIfNeeded()
      if ([390, 1280, 320].includes(width)) await shot('menu')
      await click('Mulai latihan')
      await page.locator('.stage .pemain.' + (webgl ? 'ready' : 'failed')).waitFor()
      const list = steps('Isya', undefined, undefined, {
        clenchHand: true,
        kneesFirst,
        skipRest,
        earsHigh,
        foldItidal,
        betweenKnees,
        betweenRight,
        betweenLeft,
        betweenIndex,
        betweenRing,
        moveBetweenIndex,
      })
      for (const [id, button, p] of [
        ['S01-1', 'Lihat takbir', 0.428],
        ['S04-1', 'Lihat tangan', 0.96],
        ['S06-1', 'Lihat tangan', 0.916],
        ['S06-4', 'Lihat tangan', 0.916],
      ]) {
        const i = list.findIndex((s) => s.id === id)
        const current = list[i]
        await click('Daftar langkah')
        await page.locator('.select-step button').nth(i).click()
        await click(button)
        await btn('Putar').waitFor()
        const cue = await page.locator('.cue').innerText()
        if (id === 'S01-1') assert.ok(cue.includes(earsHigh ? 'telinga' : 'bahu'), cue)
        else if (id.startsWith('S06')) {
          assert.equal(cue, current.focus)
          assert.equal(cue.includes('Angkat telunjuk kanan'), betweenIndex)
          assert.equal(cue.includes('Lingkarkan ibu jari'), betweenIndex && betweenRing)
          assert.equal(cue.includes('Genggam jari kanan'), betweenIndex && !betweenRing)
          assert.equal(await btn('Lihat telunjuk').count(), 0)
          assert.equal(await btn('Lihat tangan kanan').count(), 1)
        } else assert.match(cue, foldItidal ? /bersedekap|pergelangan/i : /samping badan/)
        const frames = prayerFrames(current.motion, list[i - 1].motion, current.variant)
        await imageAt(frames, p, 1)
        await fit()
        if ([320, 390, 1280].includes(width))
          await shot(betweenIndex && id.startsWith('S06') ? 'telunjuk-' + id : id)
        if (level !== 'PAUD') {
          await click('Ganti sudut pandang')
          await imageAt(frames, p, 3)
        }
        if (id === 'S04-1') {
          await click('Bacaan')
          await btn('Tahmid').waitFor()
          assert.equal(await btn('Tahmid').getAttribute('aria-pressed'), 'true')
          await click('Tutup')
        }
        if (id === 'S06-1') {
          await click('Bacaan')
          await pressed('Mohon ampun')
          assert.ok((await page.locator('.when-read').innerText()).includes('di atas ' + surface))
          assert.equal(
            (await page.locator('.when-read').innerText()).includes('Lingkarkan ibu jari'),
            betweenIndex && betweenRing,
          )
          assert.equal(
            (await page.locator('.when-read').innerText()).includes('Angkat telunjuk kanan'),
            betweenIndex,
          )
          await click('Takbir')
          await pressed('Takbir')
          await click('Tutup')
          assert.equal(await page.locator('.index-actions button').count(), betweenIndex ? 4 : 0)
          if (betweenIndex) {
            const clips = duaClips(current.variant)
            for (const [j, clip] of clips.entries()) {
              await click(clip.label)
              await btn('Putar').waitFor()
              const view = level === 'PAUD' ? 1 : 3
              await imageAt(
                clip.nextStep ? prayerFrames('sujud', 'duduk', list[i + 1].variant) : frames,
                clip.end,
                view,
              )
              assert.equal(
                await page.locator('.cue').innerText(),
                duaClipCue(j, current.variant, level === 'PAUD'),
              )
              await pressed(clip.label)
              await fit()
              if (j === 0) await shot('doa-Bentuk')
              if (j === 2 || j === 3) await shot('doa-' + clip.label)
            }
            await click('Bacaan')
            await pressed('Mohon ampun')
            await click('Tutup')
            await click('Ulangi')
            await btn('Putar').waitFor()
            await imageAt(frames, duaTiming(current.variant).held, level === 'PAUD' ? 1 : 3)
          }
        }
        await click('Lihat utuh')
        if (id === 'S06-1')
          for (const right of [true, false]) {
            const detail = (right ? rightFrames : leftFrames)(current.motion, current.variant)
            await click(right ? 'Lihat tangan kanan' : 'Lihat tangan kiri')
            await btn('Putar').waitFor()
            assert.equal(
              await page.locator('.cue').innerText(),
              (right ? betweenRightCue : betweenLeftCue)(current.variant, level === 'PAUD'),
            )
            await imageAt(detail, detail.times.at(-1), 0)
            await fit()
            await shot(right ? 'kanan-antara' : 'kiri-antara')
            await click('Bacaan')
            await pressed('Mohon ampun')
            await click('Tutup')
            if (level !== 'PAUD') {
              await click('Ganti sudut pandang')
              await imageAt(detail, detail.times.at(-1), 1)
            }
            await click('Ulangi')
            await btn('Putar').waitFor()
            await imageAt(detail, detail.times.at(-1), level === 'PAUD' ? 0 : 1)
            await click('Lihat utuh')
          }
      }
      for (const id of ['S05-1', 'S06-1', 'S07-1', 'S08-1', 'S08-2', 'S08-3']) {
        const i = list.findIndex((s) => s.id === id)
        const { motion, variant } = list[i],
          previous = list[i - 1].motion
        const phases = parts(motion, previous, variant),
          frames = prayerFrames(motion, previous, variant)
        await click('Daftar langkah')
        await page.locator('.select-step button').nth(i).click()
        await page.locator('.part-pause').click()
        while (await btn('Tahap sebelumnya').isEnabled()) await click('Tahap sebelumnya')
        for (const [n, part] of phases.entries()) {
          if (n) await click('Tahap berikutnya')
          assert.equal(
            await page.locator('.part-pause').innerText(),
            'Tahap ' + (n + 1) + ' dari ' + phases.length,
          )
          assert.equal(await page.locator('.cue').innerText(), level === 'PAUD' ? part.short : part.cue)
          if (!webgl) {
            const file = frames.key + '-' + frames.times.indexOf(part.at) + '.webp'
            const match = local
              ? (await readFile(new URL('../public/pose/' + file, import.meta.url)))
                  .toString('base64')
                  .slice(-190)
              : file
            await page.waitForFunction(
              (s) => document.querySelector('.stage img')?.src.endsWith(s),
              match,
            )
            await page.locator('.stage img').evaluate((el) => el.decode())
          }
          await fit()
          if (id === 'S06-1' && betweenIndex && (n === 0 || n === 3)) {
            await click('Bacaan')
            await pressed(n === 0 ? 'Takbir' : 'Mohon ampun')
            await click('Tutup')
          }
          if (id === 'S07-1' && n === 0 && betweenIndex) {
            assert.match(await page.locator('.cue').innerText(), /Turunkan telunjuk/)
            await shot('buka-tangan')
          }
          if (((id === 'S05-1' && n === 1) || (id === 'S08-1' && n === 2)) && width === 390)
            await shot(id)
        }
        if (id === 'S05-1') {
          await click('Lihat kepala')
          await click('Lihat utuh')
          await click('Ulangi')
          await btn('Lihat tahap 1 dari 4').waitFor()
        }
      }
      await click('Kembali')
      await click('Belajar Wudhu')
      await click('Mulai latihan')
      await page.locator('.stage .pemain.' + (webgl ? 'ready' : 'failed')).waitFor()
      for (const [index, motion] of [
        [1, 'tangan'],
        [6, 'kaki'],
      ]) {
        await click('Daftar langkah')
        await page.locator('.select-step button').nth(index).click()
        await click('Lihat sela jari')
        const frames = rinseFrames(motion)
        for (const side of motion === 'tangan' ? ['tangan'] : ['kanan', 'kiri']) {
          if (side === 'kiri') await click('Sela jari kiri')
          await btn('Putar').waitFor()
          const cue = await page.locator('.cue').innerText()
          if (motion === 'kaki') assert.ok(cue.includes(side) && cue.includes('kelingking'), cue)
          else assert.match(cue, /selipkan/i)
          const p = motion === 'tangan' ? handRinse.stop : toeRinse(side === 'kiri').stop
          await imageAt(frames, p, 1)
          await fit()
          if ([390, 320, 1280].includes(width)) await shot('sela-' + side)
          if (level !== 'PAUD') {
            await click('Ganti sudut pandang')
            await imageAt(frames, p, 3)
            await click('Ganti sudut pandang')
          }
        }
        await click('Lihat utuh')
      }
      console.log(
        width,
        level,
        heightLabel,
        armLabel,
        first,
        rise,
        webgl ? '3D' : 'gambar',
        local ? 'HTML' : 'web',
        'W02 W07 OK',
      )
    } catch (error) {
      console.log(
        width,
        await page
          .locator('body')
          .innerText()
          .then((t) => t.slice(-420)),
        errors,
      )
      await shot('eror')
      throw error
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
