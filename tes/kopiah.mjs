import { openBrowser, url } from './browser.mjs'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const browser = await openBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 640 } })
  await page.routeWebSocket('**/*', () => {})
  page.on('pageerror', console.error)
  await page.goto(new URL('/tes/pose.html', url).href)
  const frames = await page.evaluate(async () => {
    const T = await import('/node_modules/.vite/deps/three.js')
    const { pose, v } = await import('/src/gerak.ts')
    const { character, mesh, mat } = await import('/src/karakter.ts')
    const r = new T.WebGLRenderer({ antialias: true })
    r.setSize(660, 580)
    const camera = new T.OrthographicCamera(-0.65, 0.65, 0.571, -0.571, 0.02, 20)
    const scene = new T.Scene()
    scene.background = new T.Color('#d1ecf6')
    const key = new T.DirectionalLight('#fff2de', 2.32)
    key.position.set(-3.6, 5.2, 3.2)
    const rim = new T.DirectionalLight('#fff4de', 2.02)
    rim.position.set(3, 3, -3)
    scene.add(key, rim, new T.HemisphereLight('#fffaff', '#ffddc5', 1.64))
    mesh(scene, new T.BoxGeometry(10, 0.12, 10), mat('#187e73'), v(0, -0.06, 0))
    const animate = await character(scene, false, false)
    const shots = []
    for (const [m, p, eye] of [
      ['tegak', 1, v(0, 0, 1)],
      ['tegak', 1, v(-1, 0.21, 0.42)],
      ['tegak', 1, v(1, 0, 0)],
      ['salam', 0.4, v(-0.5, 0.28, -1)],
      ['ruku', 1, v(-1, 0.034, 0.26)],
      ['sujud', 1, v(-1, 0.03, 0.11)],
    ]) {
      animate(pose(m, p), m, -1, p)
      scene.updateMatrixWorld(true)
      const center = scene.getObjectByName('Kepala').localToWorld(v(0, 0.467, 0.042))
      if (m === 'sujud') center.y = 0.425
      camera.position.copy(center).addScaledVector(eye.normalize(), 4)
      camera.lookAt(center)
      r.render(scene, camera)
      shots.push(r.domElement.toDataURL())
    }
    r.dispose()
    return shots
  })
  const parts = []
  for (const [i, raw] of frames.entries())
    parts.push({
      input: await sharp(Buffer.from(raw.split(',')[1], 'base64'))
        .resize(396, 348)
        .png()
        .toBuffer(),
      left: (i % 3) * 396,
      top: Math.floor(i / 3) * 348,
    })
  await mkdir('tes/hasil', { recursive: true })
  await sharp({ create: { width: 1188, height: 696, channels: 3, background: '#fff' } })
    .composite(parts)
    .png()
    .toFile('tes/hasil/Kopiah.png')
} finally {
  await browser.close()
}
