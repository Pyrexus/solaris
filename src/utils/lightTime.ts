import { Vector3 } from 'three'
import { byId } from '../data/bodies'
import { position } from './orbits'

const lightSpeedKmPerSecond = 299_792.458

// Use both centers at the same instant, in km, independent of display scale.
export function earthMarsDelay(days: number) {
  const earth = position(byId.earth, days, byId.earth.distance, new Vector3())
  const mars = position(byId.mars, days, byId.mars.distance, new Vector3())
  const km = earth.distanceTo(mars)
  return { earth, mars, km, seconds: km / lightSpeedKmPerSecond }
}
