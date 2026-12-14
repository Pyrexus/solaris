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
const { earthMarsDelay } = await server.ssrLoadModule('/src/utils/lightTime.ts')
const { poleOrientation, synchronousSpin, orientBody } =
  await server.ssrLoadModule('/src/components/planets/orientation.ts')
const { axis, radius, clock, locations, mainBodies, updateSystem, change, displaySystem } =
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

test('Earth obliquity produces the expected seasonal subsolar latitudes', () => {
  const epoch = Date.parse('2000-01-01T12:00:00Z')
  const cases = [
    ['2026-03-20T14:46:00Z', 0],
    ['2026-06-21T08:24:00Z', 23.439],
    ['2026-09-23T00:05:00Z', 0],
    ['2026-12-21T20:50:00Z', -23.439],
  ]
  for (const [date, expected] of cases) {
    const days = (Date.parse(date) - epoch) / 86_400_000
    const positionVector = position(byId.earth, days, 1, new Vector3())
    const sunLocal = new Vector3()
    orientBody(byId.earth, days, positionVector, sunLocal)
    const latitude = Math.asin(sunLocal.y) * 180 / Math.PI
    assert.ok(Math.abs(latitude - expected) < .25, String(date) + ': ' + latitude.toFixed(3) + '°')
  }
  const earthPole = new Vector3(0, 1, 0).applyQuaternion(poleOrientation(byId.earth))
  assert.ok(earthPole.distanceTo(new Vector3(0, Math.cos(23.44 * Math.PI / 180), -Math.sin(23.44 * Math.PI / 180))) < 1e-12)
})

test('the ring shadow uses the Sun direction independently of the spinning texture', () => {
  for (const planet of [byId.saturn, byId.uranus]) {
    const center = position(planet, 4830, 1, new Vector3())
    const surface = new Vector3(), ring = new Vector3()
    const reference = center.clone().negate().normalize().applyQuaternion(poleOrientation(planet).clone().invert())
    for (const days of [0, 4830, 4830.1]) {
      const spin = orientBody(planet, days, center, surface, ring)
      assert.ok(reference.distanceTo(ring) < 1e-12, planet.id)
      assert.ok(surface.applyAxisAngle(new Vector3(0, 1, 0), spin).distanceTo(ring) < 1e-12, planet.id)
    }
  }
})

test('synchronous moons and Pluto keep a fixed hemisphere facing their companion', () => {
  const y = new Vector3(0, 1, 0)
  const localAxis = new Vector3(1, 0, 0)
  const dates = [0, 4830, 9_891, 12_345]
  for (const moon of bodies.filter(body => body.type === 'Moon')) {
    const pole = poleOrientation(moon).clone()
    const orbitPole = position(moon, 0, 1, new Vector3())
      .cross(position(moon, moon.period / 4, 1, new Vector3())).normalize()
    const alignment = Math.abs(orbitPole.dot(y.clone().applyQuaternion(pole)))
    assert.ok(Math.abs(alignment - Math.abs(Math.cos(moon.inclination * Math.PI / 180))) < 1e-12, moon.id)
    for (const days of dates) {
      const target = position(moon, days, 1, new Vector3()).negate().applyQuaternion(pole.clone().invert())
      target.y = 0
      target.normalize()
      const facing = localAxis.clone().applyAxisAngle(y, synchronousSpin(moon, days))
      assert.ok(poleOrientation(moon).equals(pole), moon.id + ' changed its cached pole')
      assert.ok(facing.dot(target) > 1 - 1e-12, moon.id + ', day ' + days)
    }
  }
  const charon = byId.charon
  const pluto = byId.pluto
  for (const days of dates) {
    const plutoToCharon = position(charon, days, 1, new Vector3())
    const plutoLocal = plutoToCharon.clone().applyQuaternion(poleOrientation(pluto).clone().invert())
    plutoLocal.y = 0
    plutoLocal.normalize()
    const plutoFace = localAxis.clone().applyAxisAngle(y, synchronousSpin(pluto, days))
    assert.ok(plutoFace.dot(plutoLocal) > 1 - 1e-12, 'Pluto, day ' + days)
    const charonToPluto = plutoToCharon.negate().applyQuaternion(poleOrientation(charon).clone().invert())
    charonToPluto.y = 0
    charonToPluto.normalize()
    const charonFace = localAxis.clone().applyAxisAngle(y, synchronousSpin(charon, days))
    assert.ok(charonFace.dot(charonToPluto) > 1 - 1e-12, 'Charon, day ' + days)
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

test('Presentation keeps enlarged Callisto clear of Mars on 30 January 2027', () => {
  clock.days = (Date.parse('2027-01-30T12:00:00Z') - Date.parse('2000-01-01T12:00:00Z')) / 86_400_000
  updateSystem(0)
  const separation = locations.mars.distanceTo(locations.callisto)
  for (const target of [null, 'sun', 'mars', 'jupiter', 'callisto']) {
    const { visible } = displaySystem(target, false)
    if (target) assert.ok(visible(byId[target]), target)
    if (target === 'jupiter' || target === 'callisto') {
      assert.ok(visible(byId.jupiter) && visible(byId.callisto) && visible(byId.europa))
      assert.ok(visible(byId.neptune), 'distant planets stay visible')
    } else assert.ok(visible(byId.mars))
    assert.ok(!visible(byId.mars) || !visible(byId.callisto) ||
      separation > radius(byId.mars, false) + radius(byId.callisto, false), String(target))
    assert.ok(bodies.every(displaySystem(target, true).visible), 'all bodies visible in Scientific mode')
  }
})

test('Earth–Mars radio delay uses 3D distances in km, independent of display scale', () => {
  const start = (Date.UTC(2026, 0, 1, 12) - Date.UTC(2000, 0, 1, 12)) / 86_400_000
  for (const [offset, distance, delay] of [[0, 360572474, 1203], [347, 158509077, 529], [414, 101405308, 338], [729, 343374999, 1145]]) {
    for (const scientific of [false, true]) {
      change({ scientific })
      const { km, seconds } = earthMarsDelay(start + offset)
      assert.equal(Math.round(km), distance)
      assert.equal(Math.round(seconds), delay)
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
