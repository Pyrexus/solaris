import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { Vector3 } from 'three'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())

const { bodies, byId, AU } = await server.ssrLoadModule('/src/data/bodies.ts')
const { position, pointOnOrbit } = await server.ssrLoadModule('/src/utils/orbits.ts')
const { axis, radius, clock, locations, mainBodies, updateSystem, change } =
  await server.ssrLoadModule('/src/store/simulation.ts')
const orbiters = bodies.filter(body => body.parent)

beforeEach(() => {
  change({ playing: true, speed: 1, scientific: false })
  clock.days = 0
  updateSystem(0)
})

test('the catalog contains unique IDs and an ordered hierarchy rooted at the Sun', () => {
  assert.deepEqual(mainBodies.map(body => body.id), [
    'sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
  ])
  assert.equal(Object.keys(byId).length, bodies.length)
  assert.ok(bodies.filter(body => body.type === 'Moon').length >= 22)
  assert.ok(bodies.filter(body => body.type === 'Dwarf planet').length >= 5)
  const seen = new Set()
  for (const body of bodies) {
    assert.equal(byId[body.id], body)
    assert.ok(body.diameter > 0 && Math.abs(body.rotation) > 0, body.id)
    assert.ok(body.fact && body.atmosphere && body.temperature, body.id)
    if (body.id !== 'sun') {
      assert.ok(seen.has(body.parent), body.id)
      assert.ok(body.period > 0 && body.distance > 0, body.id)
      assert.ok(body.eccentricity >= 0 && body.eccentricity < 1, body.id)
    }
    seen.add(body.id)
  }
})

test('every ellipse closes and obeys Kepler’s equation at 1,000 sampled phases', () => {
  const turn = 2 * Math.PI
  for (const body of orbiters) {
    const { period, eccentricity, anomaly, id } = body
    for (let sample = -500; sample < 500; sample++) {
      const fraction = sample / 1000
      const mean = turn * fraction - eccentricity * Math.sin(turn * fraction)
      const days = period * (mean / turn - anomaly / 360)
      const expected = pointOnOrbit(body, fraction, 1, new Vector3())
      const actual = position(body, days, 1, new Vector3())
      assert.ok(Math.abs(actual.length() - (1 - eccentricity * Math.cos(turn * fraction))) < 1e-10, id)
      assert.ok(expected.distanceTo(actual) < 1e-10, id)
      assert.ok(actual.distanceTo(position(body, days + period, 1, new Vector3())) < 1e-10, id)
    }
  }
})

test('retrograde satellites travel in the expected direction in the ecliptic frame', () => {
  const retrograde = new Set(['triton', 'charon', 'ariel', 'umbriel', 'oberon', 'miranda', 'titania'])
  for (const body of orbiters) {
    const start = position(body, 0, 1, new Vector3())
    const next = position(body, body.period / 100, 1, new Vector3())
    assert.equal(start.cross(next).y < 0, retrograde.has(body.id), body.id)
  }
})

test('both scales preserve parent-relative positions and scientific scale preserves size ratios', () => {
  for (const scientific of [false, true]) {
    change({ scientific })
    updateSystem(123.5)
    assert.equal(locations.sun.length(), 0)
    for (const body of orbiters) {
      const distance = axis(body, scientific)
      assert.ok(distance > 0 && radius(body, scientific) > 0, body.id)
      const offset = locations[body.id].clone().sub(locations[body.parent])
      const expected = position(body, clock.days, distance, new Vector3())
      assert.ok(offset.distanceTo(expected) < 1e-10, body.id)
      if (scientific) {
        const unitsPerKm = axis(byId.earth, true) / byId.earth.distance
        assert.ok(Math.abs(distance / unitsPerKm / AU - body.distance / AU) < 1e-10, body.id)
        assert.ok(Math.abs(2 * radius(body, true) / unitsPerKm - body.diameter) < 1e-8, body.id)
      }
    }
  }
})

test('pause freezes time and positions, then resume applies the new speed', () => {
  change({ speed: 1 / 24 })
  updateSystem(12)
  assert.equal(clock.days, 0.5)
  const snapshot = structuredClone(locations)
  change({ playing: false, speed: 48 })
  updateSystem(60)
  assert.equal(clock.days, 0.5)
  assert.deepEqual(structuredClone(locations), snapshot)
  change({ playing: true })
  updateSystem(0.25)
  assert.equal(clock.days, 12.5)
})

test('different display frame rates reach the same simulation state', () => {
  change({ speed: 3.25 })
  updateSystem(2)
  const finalPositions = bodies.map(body => locations[body.id].clone())
  for (const fps of [24, 60, 120]) {
    clock.days = 0
    for (let frame = 0; frame < fps * 2; frame++) updateSystem(1 / fps)
    assert.ok(Math.abs(clock.days - 6.5) < 1e-12)
    bodies.forEach((body, index) => {
      assert.ok(locations[body.id].distanceTo(finalPositions[index]) < 1e-10, body.id)
    })
  }
})
