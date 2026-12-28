import { chromium } from 'playwright'
export const url = process.env.URL || 'http://localhost:5184'
export const openBrowser = () =>
  chromium.launch({
    args:
      process.env.METAL === '1'
        ? ['--use-angle=metal', '--enable-webgl']
        : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-webgl'],
  })

// Every test runs in its own empty browser context and configures its own lock.
const testPin = String(100000 + Math.floor(Math.random() * 899999))
export async function openSettings(page) {
  const field = (name) => page.getByLabel(name, { exact: true })
  const create = field('PIN baru')
  await create.or(field('PIN pendamping')).first().waitFor()
  const first = await create.isVisible()
  if (first) {
    await create.fill(testPin)
    await field('Ulangi PIN baru').fill(testPin)
  } else await field('PIN pendamping').fill(testPin)
  await page.getByRole('button', { name: first ? 'Simpan PIN' : 'Buka pendamping', exact: true }).click()
  await page.getByRole('heading', { name: 'Pengaturan belajar' }).waitFor()
}
export async function useOption(page, name) {
  await page.getByRole('button', { name: 'Lainnya', exact: true }).click()
  await page.getByRole('button', { name, exact: typeof name === 'string' }).click()
}
