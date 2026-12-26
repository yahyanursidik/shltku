import { openBrowser } from './browser.mjs'
import { repeatedPoses } from '../produksi/gambar.mjs'
import assert from 'node:assert/strict'
const browser = await openBrowser()
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const url = 'http://localhost:4184/'
  const page = await ctx.newPage()
  page.setDefaultTimeout(13000)
  const monitor = (p) => {
    p.on('console', (m) => console.log(m.type(), m.text().slice(0, 100)))
    p.on('pageerror', (e) => console.log(e.message))
    p.on('requestfailed', (r) => console.log('fail', r.url(), r.failure()))
    p.on('response', (r) => {
      if (!r.ok() || p !== page)
        console.log(r.url(), r.fromServiceWorker(), r.status(), r.headers()['content-type'])
    })
  }
  monitor(page)
  await page.goto(url + 'pendamping')
  const start = Date.now()
  await page.getByRole('button', { name: /Unduh paket/ }).click()
  const packageStatus = page.getByText(/Paket tersedia di perangkat|Paket belum tersimpan/)
  try {
    await packageStatus.waitFor({ timeout: 480000 })
  } finally {
    console.log(
      'Waktu unduh (ms)',
      Date.now() - start,
      await page.evaluate(async () => {
        const { paths, version } = await (await fetch('/paket.json')).json()
        const cache = (await caches.has(version)) ? await caches.open(version) : null
        return { ready: cache ? (await cache.keys()).length : 0, total: paths.length }
      }),
    )
  }
  assert.match(await packageStatus.innerText(), /Paket tersedia di perangkat/)
  console.log(
    await page.evaluate(async () => [
      navigator.serviceWorker.controller?.state,
      await caches.keys(),
      (await caches.match('/index.html'))?.status,
    ]),
  )
  await ctx.setOffline(true)
  const second = await ctx.newPage()
  second.setDefaultTimeout(10000)
  monitor(second)
  await page.close()
  await second.goto(url + 'wudhu')
  await second.waitForTimeout(1300)
  console.log((await second.locator('body').innerText()).slice(0, 500))
  await second.getByRole('button', { name: 'Akhwat', exact: true }).click()
  await second.getByRole('button', { name: 'Mulai latihan' }).click()
  await second.locator('.stage [aria-label^="Akhwat."]').waitFor()
  await second.locator('.stage .pemain.ready').waitFor()
  await second.getByRole('button', { name: 'Lanjut' }).click()
  await second.getByRole('heading', { name: 'Kedua tangan' }).waitFor()
  await second.getByRole('button', { name: 'Lihat sela jari' }).click()
  await second.getByText('Selipkan jari. Gosok pelan-pelan.', { exact: true }).waitFor()
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  for (const [label, guide] of [
    ['Tangan hingga siku', 'Membasahi lengan baju saja tidak cukup'],
    ['Kepala dan telinga', 'Usap kepala langsung'],
    ['Kedua kaki', 'kulit kaki hingga kedua mata kaki'],
  ]) {
    await second.getByRole('button', { name: 'Daftar langkah' }).click()
    await second.locator('.select-step button').filter({ hasText: label }).click()
    await second.locator('.stage .pemain.ready').waitFor()
    await second.getByRole('button', { name: 'Info simulasi' }).click()
    await second.getByRole('heading', { name: 'Info simulasi wudhu' }).waitFor()
    await second.locator('li[data-current]').filter({ hasText: guide }).waitFor()
    await second.getByRole('button', { name: 'Kembali ke latihan' }).click()
  }
  console.log('Wudhu akhwat luring OK')
  await second.goto(url + 'shalat')
  const click = (name) => second.getByRole('button', { name, exact: typeof name === 'string' }).click()
  await click(/^Subuh/)
  assert.equal(await second.getByRole('button', { name: 'Akhwat' }).getAttribute('aria-pressed'), 'true')
  await click('Mulai latihan')
  await second.locator('.stage .pemain.ready').waitFor()
  await click('Daftar langkah')
  await second.locator('.select-step button').filter({ hasText: 'Tasyahud akhir' }).click()
  await click('Lihat tangan kanan')
  await second.locator('.cue').filter({ hasText: 'di atas paha kanan' }).waitFor()
  await click('Lihat kaki')
  await second.getByText('Duduk iftirasy', { exact: true }).waitFor()
  await click('Lihat kepala')
  await second.getByText('Lihat telunjuk kananmu.', { exact: true }).waitFor()
  await click('Lihat telunjuk')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await click('Bacaan')
  await click('Ibnu Abbas')
  await second.getByText('Sahih Muslim 403a', { exact: true }).waitFor()
  await second.locator('.arab').waitFor()
  await second.evaluate(() => document.fonts.ready)
  await click('Tutup')
  await click('Daftar langkah')
  await second.locator('.select-step button').filter({ hasText: 'Bangkit berdiri' }).first().click()
  await second.locator('.part-pause').click()
  while (await second.getByRole('button', { name: 'Tahap sebelumnya' }).isEnabled())
    await click('Tahap sebelumnya')
  await click('Tahap berikutnya')
  await second.getByText('Duduk sebentar.', { exact: true }).waitFor()
  await click('Tahap berikutnya')
  await click('Tahap berikutnya')
  await second.getByText('Angkat lutut perlahan.', { exact: true }).waitFor()
  console.log('Shalat luring, detail kaki, pandangan, telunjuk, tasyahud dan bangkit bertahap OK')

  // Change movement settings after disconnecting, then start a new lesson from the installed package.
  await second.goto(url + 'pendamping')
  await click('Ikhwan')
  await click('Sejajar telinga')
  await click('Bersedekap')
  await click('Lutut dahulu')
  await click('Di atas paha')
  await click('Pegang lutut kiri')
  await click('Telapak di lutut kanan')
  await click('Diangkat saat berdoa')
  await click('Bentuk lingkaran')
  await click('Gerakkan saat berdoa')
  await click('Langsung berdiri')
  await click('Genggam semua jari kecuali telunjuk')
  await click('Memegang lutut kiri')
  await click('Di atas lutut kanan')
  await click('Digerakkan saat berdoa')
  await click('Saat “illallāh”')
  await click('Setelah salam kedua')
  await second.goto(url + 'shalat')
  await click(/^Isya/)
  await second.locator('.move-setup summary').click()
  await second.getByText('Lutut dahulu · Langsung berdiri', { exact: true }).waitFor()
  await second
    .getByText(
      'Di antara dua sujud · Kanan di lutut · Pegang lutut kiri · Telunjuk diangkat dan digerakkan · Lingkaran',
      {
        exact: true,
      },
    )
    .waitFor()
  await second
    .locator('.move-options img')
    .evaluateAll((els) => Promise.all(els.map((im) => im.decode())))
  await click('Mulai latihan')
  await second.locator('.stage .pemain.ready').waitFor()
  for (const [step, button, cue] of [
    ['Takbiratul ihram', 'Lihat takbir', /sejajar telinga/],
    ['I’tidal', 'Lihat tangan', /bersedekap/],
    [
      'Duduk di antara dua sujud',
      'Lihat tangan',
      /di atas lutut kanan. Pegang lutut kiri dengan lembut. Lingkarkan ibu jari dan jari tengah kanan. Angkat telunjuk kanan saat mulai berdoa. Gerakkan/,
    ],
  ]) {
    await click('Daftar langkah')
    await second.locator('.select-step button').filter({ hasText: step }).first().click()
    await click(button)
    await second.locator('.cue').filter({ hasText: cue }).waitFor()
  }
  for (const action of ['Bentuk', 'Angkat', 'Gerakkan', 'Turunkan']) {
    await click(action)
    if (action === 'Bentuk')
      await second
        .locator('.cue')
        .filter({ hasText: 'Lingkarkan ibu jari dan jari tengah kanan.' })
        .waitFor()
    await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  }
  await click('Bacaan')
  assert.equal(
    await second.getByRole('button', { name: 'Mohon ampun', exact: true }).getAttribute('aria-pressed'),
    'true',
  )
  await click('Tutup')
  await click('Lihat utuh')
  await click('Lihat tangan kiri')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await second.locator('.cue').filter({ hasText: 'Pegang lutut kiri dengan lembut.' }).waitFor()
  await click('Lihat tangan kanan')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await second
    .locator('.cue')
    .filter({ hasText: 'Letakkan tangan kanan di atas lutut kanan.' })
    .waitFor()
  await click('Bacaan')
  assert.equal(
    await second.getByRole('button', { name: 'Mohon ampun', exact: true }).getAttribute('aria-pressed'),
    'true',
  )
  await click('Tutup')
  await click('Lihat utuh')
  for (const [step, count, cue] of [
    ['Sujud pertama', 1, 'Letakkan lutut di sajadah.'],
    ['Sujud kedua', 0, 'Turunkan telunjuk. Buka tangan kanan.'],
    ['Bangkit berdiri', 2, 'Bangkit perlahan.'],
  ]) {
    await click('Daftar langkah')
    await second.locator('.select-step button').filter({ hasText: step }).first().click()
    await second.locator('.part-pause').click()
    while (await second.getByRole('button', { name: 'Tahap sebelumnya' }).isEnabled())
      await click('Tahap sebelumnya')
    for (let i = 0; i < count; ++i) await click('Tahap berikutnya')
    await second.getByText(cue, { exact: true }).waitFor()
  }
  console.log(
    'PWA luring, kanan di lutut dan kiri memegang lutut, angkat dan turunkan telunjuk, lutut dahulu dan bangkit langsung OK',
  )
  await click('Daftar langkah')
  await second.locator('.select-step button').filter({ hasText: 'Tasyahud akhir' }).click()
  await click('Lihat tangan kanan')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await second.locator('.cue').filter({ hasText: 'di atas lutut kanan' }).waitFor()
  await click('Lihat tangan kiri')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await second.locator('.cue').filter({ hasText: 'Pegang lutut kiri' }).waitFor()
  await click('Lihat telunjuk')
  await click('Bentuk')
  await second.locator('.cue').filter({ hasText: 'Genggam semua jari kanan kecuali telunjuk' }).waitFor()
  await click('Gerakkan')
  await second.getByRole('button', { name: 'Putar', exact: true }).waitFor()
  await click('Turunkan')
  await second.locator('.cue').filter({ hasText: 'setelah salam kedua' }).waitFor()
  await click('Bacaan')
  assert.equal(await second.locator('.latin mark').textContent(), 'illallāh')
  const aliases = await repeatedPoses('dist')
  const checks = Object.entries(aliases).filter(([p]) =>
    /tasyahud|akhir|salam|bangkit-ketiga|duduk|sujud-kedua/.test(p),
  )
  const examples = [...new Set(checks.map(([p]) => p.replace(/-\d+\.webp$/, '')))].map((key) =>
    checks.find(([p]) => p.replace(/-\d+\.webp$/, '') === key),
  )
  for (const [url, source] of examples) {
    assert.ok(
      await second.evaluate(
        async ([url, source]) => {
          const load = async (path) => new Uint8Array(await (await fetch(path)).arrayBuffer())
          const [a, b] = await Promise.all([load(url), load(source)])
          return a.length > 0 && a.length === b.length && a.every((n, i) => n === b[i])
        },
        [url, source],
      ),
      url,
    )
  }
  assert.ok(examples.length > 0)
  console.log(
    'Telunjuk dan bacaan luring OK. Gambar terpakai ulang',
    Object.keys(aliases).length,
    'rangkaian diuji',
    examples.length,
  )
} finally {
  await browser.close()
}
