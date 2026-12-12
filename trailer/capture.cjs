const { chromium } = require('playwright'),
  fs = require('fs')
;(async () => {
  process.chdir(__dirname)
  const small = process.argv.includes('--preview')
  fs.mkdirSync(small ? 'scout' : 'frames', { recursive: true })
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const page = await b.newPage({ viewport: { width: small ? 640 : 2560, height: small ? 360 : 1440 } })
  page.on('console', (m) => {
    if (['error', 'log'].includes(m.type())) console.log(m.text().slice(0, 500))
  })
  page.on('pageerror', console.error)
  await page.route('**/src/main.js*', async (route) => {
    let r = await route.fetch(),
      s = await r.text()
    s = s
      .replaceAll('requestAnimationFrame(draw)', 'void 0')
      .replace('if (!modal && !tour) movement(dt)', 'direct()')
      .replace('else cameraFollow(dt)', 'else {}')
      .replace('quality = initialPreset()', 'quality = 1')
      .replace(
        'renderer.setDrawingBufferSize(width, height, scale)',
        'renderer.setDrawingBufferSize(width, height, 1)',
      )
      .replace('heroY = onGround ? lerp(heroY, p.y, sat(dt * 32)) : p.y', 'heroY = p.y')
    if (!s.includes('direct()') || s.includes('requestAnimationFrame(draw)'))
      throw new Error('Update the camera hooks to match src/main.js')
    await route.fulfill({
      response: r,
      body: s + '\n' + fs.readFileSync(__dirname + '/direct.js', 'utf8'),
    })
  })
  await page.goto('http://localhost:5173/')
  await page.waitForFunction(() => !!window.recordFrame)
  await page.waitForTimeout(500)
  let times = await page.evaluate(() => window.edits),
    j = 0,
    start = Date.now()
  for (let i = 0; i < 1680; i++) {
    let n = times.findIndex((x) => i < 30 * x),
      a = times[n - 1] * 30
    if (small && ![0.04, 0.5, 0.96].map((f) => a + Math.floor((times[n] * 30 - a) * f)).includes(i))
      continue
    const path = (small ? 'scout/' : 'frames/') + String(small ? j++ : i).padStart(4, '0') + '.jpg'

    let buf = await page.evaluate((i) => recordFrame(i), i)

    fs.writeFileSync(path, Buffer.from(buf, 'base64'))
    if (i % 30 === 0) console.log(i, Date.now() - start)
  }
  await b.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
