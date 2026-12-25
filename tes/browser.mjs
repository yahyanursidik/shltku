import { chromium } from 'playwright'
export const url = process.env.URL || 'http://localhost:5184'
export const openBrowser = () =>
  chromium.launch({
    args:
      process.env.METAL === '1'
        ? ['--use-angle=metal', '--enable-webgl']
        : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-webgl'],
  })
