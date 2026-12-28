import { chromium } from 'playwright'
export const url = process.env.URL || 'http://localhost:5184'
export const openBrowser = () =>
  chromium.launch({
    args:
      process.env.METAL === '1'
        ? ['--use-angle=metal', '--enable-webgl']
        : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-webgl'],
  })

export async function waitForSettings(page) {
  await page.getByRole('heading', { name: 'Pengaturan belajar' }).waitFor()
}
export async function useOption(page, name) {
  await page.getByRole('button', { name: 'Lainnya', exact: true }).click()
  await page.getByRole('button', { name, exact: typeof name === 'string' }).click()
}
