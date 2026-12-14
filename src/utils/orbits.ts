import { Vector3 } from 'three'
import { type Body, byId } from '../data/bodies'

const turn = 2 * Math.PI
const radians = turn / 360
const vertical = new Vector3(0, 1, 0)
const horizontal = new Vector3(1, 0, 0)
const pole = new Vector3(0, 0, 1)
const bases = new WeakMap<Body, { major: Vector3, minor: Vector3 }>()

function orbitBasis(body: Body) {
  const saved = bases.get(body)
  if (saved) return saved

  const parent = body.parent && byId[body.parent]
  const planeTilt = parent && parent.id !== 'sun' && parent.id !== 'earth'
    ? parent.tilt + (parent.rotation < 0 ? 180 : 0)
    : 0
  const orient = (vector: Vector3) => vector
    .applyAxisAngle(vertical, body.argument * radians)
    .applyAxisAngle(horizontal, body.inclination * radians)
    .applyAxisAngle(vertical, body.node * radians)
    .applyAxisAngle(pole, planeTilt * radians)

  const basis = {
    major: orient(new Vector3(1, 0, 0)),
    minor: orient(new Vector3(0, 0, -Math.sqrt(1 - body.eccentricity ** 2))),
  }
  bases.set(body, basis)
  return basis
}

function project(body: Body, eccentricAnomaly: number, axis: number, out: Vector3) {
  const basis = orbitBasis(body)
  return out.copy(basis.major)
    .multiplyScalar(axis * (Math.cos(eccentricAnomaly) - body.eccentricity))
    .addScaledVector(basis.minor, axis * Math.sin(eccentricAnomaly))
}

export function pointOnOrbit(body: Body, fraction: number, axis: number, out: Vector3) {
  if (!body.period) return out.set(0, 0, 0)
  return project(body, fraction * turn, axis, out)
}

export function position(body: Body, days: number, axis: number, out: Vector3) {
  if (!body.period) return out.set(0, 0, 0)
  const mean = body.anomaly * radians + turn * (days % body.period) / body.period
  let eccentric = mean
  for (let iteration = 0; iteration < 8; iteration++) {
    const residual = eccentric - body.eccentricity * Math.sin(eccentric) - mean
    if (Math.abs(residual) < 1e-12) break
    eccentric -= residual / (1 - body.eccentricity * Math.cos(eccentric))
  }
  return project(body, eccentric, axis, out)
}
