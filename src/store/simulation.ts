import { create } from 'zustand'
import { Vector3 } from 'three'
import { bodies, byId, AU, type Body } from '../data/bodies'
import { position } from '../utils/orbits'

export const mainBodies = bodies.slice(0, 9)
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
  labels: true, paths: true, reset: 0, zoom: 0, ready: false, progress: 0, fallback: false,
}))
export const change = useSim.setState
export function select(selected: string | null) {
  change(state => ({ selected, reset: state.reset + 1 }))
}
updateSystem(0)
