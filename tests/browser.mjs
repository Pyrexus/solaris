import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const address = process.env.SOLARIS_URL || 'http://127.0.0.1:4173'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})

async function exercise(width, height, mobile) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
  const errors = []
  const maps = new Set()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
    if (response.url().includes('/textures/')) maps.add(response.url().split('/textures/').at(-1))
  })
  const textureReady = name => maps.has(name) ? Promise.resolve() :
    page.waitForResponse(response => response.url().endsWith('/textures/' + name) && response.ok())
  const button = name => page.getByRole('button', { name, exact: true })
  const capture = async name => {
    await page.waitForTimeout(2100)
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 94 })
  }
  try {
    assert.equal((await page.goto(address)).status(), 200)
    await page.waitForSelector('.intro.done, .fallback', { state: 'attached', timeout: 60000 })
    assert.equal(await page.locator('.fallback').count(), 0)
    await capture(mobile ? 'mobile' : 'overview')
    for (const texture of ['preview/earth.webp', 'preview/night.webp', 'preview/clouds.webp', 'rings.png', 'preview/sun.webp', 'dust.webp']) {
      assert.ok(maps.has(texture), texture)
    }
    assert.ok(![...maps].some(path => path.startsWith('detail/') || path.endsWith('.jpg')), 'overview only loads previews')
    const frames = await page.evaluate(async () => {
      const start = performance.now()
      let count = 0
      do {
        await new Promise(requestAnimationFrame)
        count++
      } while (performance.now() - start < 1500)
      return Math.round(1000 * count / (performance.now() - start))
    })
    console.log(address, width, height, frames, 'fps in headless Chromium')
    await button('Pause').click()
    const time = page.locator('time')
    await page.waitForTimeout(500)
    const paused = await time.textContent()
    await page.waitForTimeout(500)
    assert.equal(await time.textContent(), paused)
    // Once camera motion settles, a paused simulation must stop WebGL draws.
    await page.waitForTimeout(1400)
    const idleDraws = await page.evaluate(async () => {
      const gl = WebGL2RenderingContext.prototype
      const draw = gl.drawElements
      let count = 0
      gl.drawElements = function (...args) { count++; return draw.apply(this, args) }
      await new Promise(resolve => setTimeout(resolve, 700))
      gl.drawElements = draw
      return count
    })
    assert.equal(idleDraws, 0, 'paused scene should not issue indexed WebGL draws')
    const beforeResume = await time.getAttribute('datetime')
    await page.evaluate(() => {
      window.playbackClicks = []
      document.querySelector('.timeline').addEventListener('click', () => window.playbackClicks.push(performance.now()))
    })
    await button('Resume').click()
    await page.waitForTimeout(450)
    await button('Pause').click()
    const resumed = Date.parse(await time.getAttribute('datetime')) - Date.parse(beforeResume)
    const activeMs = await page.evaluate(() => window.playbackClicks[1] - window.playbackClicks[0])
    console.log('Resumed for', Math.round(activeMs), 'ms, model advanced by', Math.round(resumed/3600), 'ms at 1 hr/s')
    assert.ok(resumed/3600 < activeMs + 350, 'resume should not include idle time')
    const earth = page.locator('.dock').getByText('Earth', { exact: true })
    if (mobile) await earth.tap()
    else await earth.click()
    assert.equal(await page.locator('aside h1').textContent(), 'Earth')
    await Promise.all([mobile ? 'earth.jpg' : 'detail/earth.webp', 'night.jpg', 'clouds.jpg', 'earth-normal.webp', 'earth-specular.webp'].map(textureReady))
    await capture(mobile ? 'earth-phone' : 'earth')
    await button('Zoom in').click()
    await button('Zoom out').click()
    await button('Reset camera').click()
    await page.locator('aside').getByText('Moon', { exact: true }).click()
    assert.equal(await page.locator('aside h1').textContent(), 'Moon')
    await textureReady(mobile ? 'moon.jpg' : 'detail/moon.webp')
    await page.keyboard.press('Escape')
    await page.locator('aside').waitFor({ state: 'detached' })
    await button('Resume').click()
    await button('Fast forward').click()
    await page.waitForFunction(previous => document.querySelector('time').textContent !== previous, paused)
    await button('Simulation speed').click()
    await page.getByLabel('Custom speed multiplier').fill('0.01')
    await button('Set').click()
    assert.ok(await button('Slow down').isDisabled())
    await button('Simulation speed').click()
    await page.getByLabel('Custom speed multiplier').fill('90')
    await button('Set').click()
    assert.match(await button('Simulation speed').textContent(), /90×/)
    await button('Orbit paths').click()
    await button('Object labels').click()
    await button('Scale mode').click()
    await page.locator('.scale .pop button').last().click()
    assert.match(await button('Scale mode').textContent(), /Scientific/)
    assert.equal(await page.locator('.marker .label').count(), 0)
    await button('Explore').click()
    await page.getByLabel('Find a world').fill('Moon of Mars')
    assert.equal(await page.locator('.catalog button').count(), 2, 'parent names should be searchable')
    await page.getByLabel('Find a world').press('Escape')
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Explore')
    await button('Explore').click()
    await page.getByLabel('Find a world').fill('Saturn')
    await page.locator('.catalog button').first().click()
    assert.equal(await page.locator('aside h1').textContent(), 'Saturn')
    assert.match(await page.locator('aside').innerText(), /7 shown · 293 known/i)
    await textureReady('saturn.jpg')
    await capture(mobile ? 'saturn-phone' : 'saturn')
    await button('Explore').click()
    await button('Asteroid belt').click()
    await button('Leave asteroid belt').waitFor()
    await capture(mobile ? 'belt-phone' : 'belt')
    await button('Leave asteroid belt').click()
    await button('Explore').click()
    await button('Mars signal time').click()
    await page.getByLabel('Simulation date').fill('2026-12-14')
    assert.match(await page.locator('output').textContent(), /8 min 49 s/)
    await page.getByLabel('Simulation day').press('Home')
    assert.match(await page.locator('output').textContent(), /20 min 03 s/)
    await page.getByLabel('Simulation date').fill('2027-01-30')
    await button('Open in simulation').click()
    assert.equal(await time.getAttribute('datetime'), '2027-01-30T12:00:00.000Z')
    await page.locator('.dock').getByText('Jupiter', {exact:true}).click()
    await page.locator('aside').getByText('Callisto', {exact:true}).click()
    await textureReady('callisto.jpg')
    await capture(mobile ? 'callisto-phone' : 'callisto-focus')
    assert.equal(await page.locator('aside h1').textContent(), 'Callisto')
    assert.equal(await page.locator('.fallback').count(), 0)
    assert.deepEqual(errors, [])
  } catch (error) {
    console.error(errors)
    await page.screenshot({ path: 'test-results/error-' + width + '.jpg' }).catch(() => {})
    throw error
  } finally {
    await page.close()
  }
}

try {
  await exercise(1440, 900, false)
  await exercise(390, 844, true)
} finally {
  await browser.close()
}
