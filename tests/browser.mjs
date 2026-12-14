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
    if (response.url().includes('/textures/')) maps.add(response.url().split('/').at(-1))
  })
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
    for (const texture of ['earth.jpg', 'night.jpg', 'clouds.jpg', 'rings.png', 'sun.jpg', 'dust.webp']) {
      assert.ok(maps.has(texture), texture)
    }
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
    const earth = page.locator('.dock').getByText('Earth', { exact: true })
    if (mobile) await earth.tap()
    else await earth.click()
    assert.equal(await page.locator('aside h1').textContent(), 'Earth')
    await capture(mobile ? 'earth-phone' : 'earth')
    assert.ok(maps.has('moon.jpg'))
    await button('Zoom in').click()
    await button('Zoom out').click()
    await button('Reset camera').click()
    await page.locator('aside').getByText('Moon', { exact: true }).click()
    assert.equal(await page.locator('aside h1').textContent(), 'Moon')
    await button('System overview').click()
    await button('Resume').click()
    await button('Fast forward').click()
    await page.waitForFunction(previous => document.querySelector('time').textContent !== previous, paused)
    await button('Simulation speed').click()
    await page.getByLabel('Custom speed multiplier').fill('90')
    await button('Set').click()
    assert.match(await button('Simulation speed').textContent(), /90×/)
    await button('Orbit paths').click()
    await button('Object labels').click()
    await button('Scale mode').click()
    await page.locator('.scale .pop button').last().click()
    assert.match(await button('Scale mode').textContent(), /Scientific/)
    await button('Explore').click()
    await page.getByLabel('Find a world').fill('Saturn')
    await page.locator('.catalog button').first().click()
    assert.equal(await page.locator('aside h1').textContent(), 'Saturn')
    await capture(mobile ? 'saturn-phone' : 'saturn')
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
