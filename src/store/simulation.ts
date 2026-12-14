import { create } from 'zustand'
import { Vector3 } from 'three'
import { bodies, byId, AU, type Body } from '../data/bodies'
import { position } from '../utils/orbits'

export const mainBodies = bodies.slice(0, 9)
export const epoch = Date.UTC(2000, 0, 1, 12)
export const dayMs = 86_400_000
export const clock = { days: 4830 }
export const locations: Record<string, Vector3> = Object.fromEntries(bodies.map(body => [body.id, new Vector3()]))
const axes: Record<string, number> = { mercury: 6, venus: 8.6, earth: 11.4, mars: 14.2, ceres: 16.9, jupiter: 20, saturn: 26, uranus: 31, neptune: 36, pluto: 42, makemake: 47, haumea: 45, eris: 58 }
const radii: Record<string, number> = { sun: 3.12, mercury: .39, venus: .73, earth: .82, mars: .55, jupiter: 1.98, saturn: 1.64, uranus: 1.12, neptune: 1.08, pluto: .32, ceres: .21 }
export function radius(body: Body, scientific: boolean): number {
  if (scientific) return body.diameter / (2 * AU) * 10
  return radii[body.id] ?? (body.type === 'Moon' ? .045 + .15 * body.diameter / 5268 : .24)
}
export function axis(body: Body, scientific: boolean) {
  if (scientific) return body.distance / AU * 10
  if (!body.parent) return 0
  if (body.parent === 'sun') return axes[body.id]
  const parent = byId[body.parent]
  const order = bodies.filter(other => other.parent === body.parent && other.distance < body.distance).length
  return radius(parent, false) * (parent.id === 'saturn' ? 2.55 : parent.id === 'uranus' ? 2.15 : 1.55) + .34 + order * .57
}
const scales = [false,true].map(mode => bodies.map(body => axis(body, mode)))

// Maximum extent of the mesh, including rings and elongated bodies.
const extentFactors: Record<string, number> = {
  saturn: 2.33, uranus: 2, haumea: 1.45, phobos: 1.24, deimos: 1.24, proteus: 1.24,
}
function extent(body: Body) {
  return radius(body, false) * (extentFactors[body.id] ?? 1)
}

// Enlarged moons can intersect other planets in Presentation. Show moons with
// their parent and reserve the entire family's radial range so that neighbors
// and their paths never blink in and out as the clock advances.
export function displaySystem(selected: string | null, scientific: boolean) {
  const family = selected && byId[selected].type === 'Moon' ? byId[selected].parent : selected
  const planet = !scientific && family && family !== 'sun' ? byId[family] : null
  let reach = 0
  if (planet) {
    reach = extent(planet)
    for (const moon of bodies) {
      if (moon.parent !== planet.id) continue
      reach = Math.max(reach, axis(moon, false) * (1 + moon.eccentricity) + extent(moon))
    }
  }
  function visible(body: Body) {
    if (scientific || body.id === 'sun' || body.id === family) return true
    if (body.type === 'Moon') return body.parent === family
    if (!planet) return true
    const a = axis(planet, false), b = axis(body, false)
    const gap = Math.abs(a - b) - a * planet.eccentricity - b * body.eccentricity
    return gap > reach + extent(body)
  }
  return { family, visible }
}

export function updateSystem(elapsed: number) {
  const { playing, speed, scientific } = useSim.getState()
  if (playing) clock.days += elapsed * speed
  bodies.forEach((body, index) => {
    const center = position(body, clock.days, scales[Number(scientific)][index], locations[body.id])
    if (body.parent) center.add(locations[body.parent])
  })
}
export const useSim = create(() => ({
  selected: null as string | null, playing: true, speed: 1/24, scientific: false,
  asteroidBelt: false,
  labels: true, paths: true, reset: 0, zoom: 0, ready: false, progress: 0, fallback: false,
}))
export const change = useSim.setState
export function select(selected: string | null) {
  change(state => ({ selected, asteroidBelt: false, reset: state.reset + 1 }))
}
export function visitBelt() {
  change(state => ({ asteroidBelt: true, scientific: false, selected: null, reset: state.reset + 1 }))
}
export function showDate(days: number, selected: string | null = null) {
  clock.days = days
  change(state => ({ selected, asteroidBelt: false, scientific: false, playing: false, reset: state.reset + 1 }))
  updateSystem(0)
}
updateSystem(0)
