import { Quaternion, Vector3 } from 'three'
import type { Body } from '../../data/bodies'
import { byId } from '../../data/bodies'
import { position } from '../../utils/orbits'

const radians = Math.PI / 180
const axisX = new Vector3(1, 0, 0)
const axisZ = new Vector3(0, 0, 1)
const eclipticPole = new Vector3(0, 1, 0)
const poleCache = new WeakMap<Body, Quaternion>()
const aim = new Vector3()
const inverse = new Quaternion()

/** Maps an object's local equator and north pole into the simulation's ecliptic frame. */
export function poleOrientation(body: Body): Quaternion {
  const cached = poleCache.get(body)
  if (cached) return cached

  const quaternion = new Quaternion()
  if (body.id === 'moon') {
    // The Moon's orbital reference plane is the ecliptic in this model.
    quaternion.identity()
  } else if (body.type === 'Moon' && body.parent) {
    quaternion.copy(poleOrientation(byId[body.parent]))
  } else {
    // The ecliptic's north pole is +Y. Earth's north pole tilts toward -Z.
    // Only Earth has enough pole-direction data in the catalog to set this
    // seasonal phase. Other poles use the legacy illustrative orientation.
    const direction = body.id === 'earth' ? -1 : 1
    quaternion.setFromAxisAngle(body.id === 'earth' ? axisX : axisZ, direction * body.tilt * radians)
  }

  poleCache.set(body, quaternion)
  return quaternion
}

/** Local +X direction about which to rotate an ideal synchronously locked body. */
export function synchronousSpin(body: Body, days: number): number | null {
  const orbiter = body.type === 'Moon' ? body : body.id === 'pluto' ? byId.charon : null
  if (!orbiter?.period) return null

  position(orbiter, days, 1, aim)
  if (body.type === 'Moon') aim.negate()
  aim.applyQuaternion(inverse.copy(poleOrientation(body)).invert())
  return Math.atan2(-aim.z, aim.x)
}

/** Rotate the globe and transform sunlight into its rotating surface and fixed ring frames. */
export function orientBody(body: Body, days: number, heliocentric: Vector3, sunlight: Vector3, ringLight?: Vector3) {
  const angle = synchronousSpin(body, days)
    ?? days * 24 / body.rotation * Math.PI * 2 % (Math.PI * 2)
  sunlight.copy(heliocentric).negate().normalize()
    .applyQuaternion(inverse.copy(poleOrientation(body)).invert())
  ringLight?.copy(sunlight)
  sunlight.applyAxisAngle(eclipticPole, -angle)
  return angle
}
