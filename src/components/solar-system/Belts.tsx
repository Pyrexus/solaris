import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Data3DTexture, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, RedFormat, RepeatWrapping, Vector3, Vector4 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { byId } from '../../data/bodies'
import { clock, locations, radius, useSim } from '../../store/simulation'

const turn = Math.PI * 2
const innerNeighbors = ['mars', 'ceres', 'jupiter']
const outerNeighbors = ['neptune', 'pluto', 'haumea', 'makemake', 'eris']
const worldSlots = Math.max(innerNeighbors.length, outerNeighbors.length) + 1

// The belt tour follows one illustrative asteroid on a circular orbit. Share
// its position with the camera so zoom and drag stay centered at every speed.
const tourAU = 2.57
const tourPeriod = 365.25 * tourAU ** 1.5
export function beltTarget(days: number, out: Vector3) {
  const angle = turn * ((days - 4830) % tourPeriod) / tourPeriod
  return out.set(Math.cos(angle), 0, -Math.sin(angle)).multiplyScalar(15.25 + (tourAU - 2.1) * 2.8)
}

// A 32 KiB repeating volume gives the rock a seamless surface in local space.
// Hardware interpolation keeps the ridges continuous as an asteroid tumbles.
function rockNoise() {
  let seed = 8645
  const data = Uint8Array.from({ length: 32 ** 3 }, () => (seed = seed * 16807 % 2147483647) % 256)
  const texture = new Data3DTexture(data, 32, 32, 32)
  texture.format = RedFormat
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function beltGeometry(count: number, outer: boolean, featured: boolean, scientific: boolean) {
  // Only the rock tracked by the camera gets a fine mesh. All the other
  // instances share 42 vertices, with a seamless 3D texture in local space.
  const sphere = new IcosahedronGeometry(1, featured ? 18 : 1)
  sphere.deleteAttribute('normal')
  sphere.deleteAttribute('uv')
  const shape = mergeVertices(sphere)
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(shape.index)
  geometry.setAttribute('position', shape.getAttribute('position'))

  const orbit = new Float32Array(count * 4)
  const plane = new Float32Array(count * 4)
  const rock = new Float32Array(count * 4)
  let seed = outer ? 7247 : 13789
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647

  for (let index = 0; index < count; index++) {
    // Sample fewer orbits near the main belt's strongest Kirkwood gaps.
    let au = outer ? 30 + random() * 20 : 2.1 + random() * 1.25
    if (!outer && [2.50, 2.82, 3.27].some(gap => Math.abs(au - gap) < .035) && random() < .85) {
      au = 2.1 + random() * 1.25
    }
    const displayRadius = outer ? 37 + (au - 30) * .7 : 15.25 + (au - 2.1) * 2.8
    const inclination = (random() - random()) * (outer ? .17 : .065)
    const node = turn * random()
    // Keep the radial excursion inside the compressed lanes in Presentation.
    const eccentricity = (.01 + random() * (outer ? .21 : .16)) * (scientific ? 1 : .28)
    const size = .38 + random() ** 3 * (outer ? 1.35 : 1.18)
    orbit.set([scientific ? au * 10 : displayRadius, random() * turn, turn / (365.25 * au ** 1.5), eccentricity], index * 4)
    plane.set([Math.sin(inclination), Math.cos(inclination), Math.sin(node), Math.cos(node)], index * 4)
    rock.set([random(), size, (random() - .5) * 12, random()], index * 4)
  }
  if (featured) rock.set([.31, 1.47, 4.58, .58], 0)
  geometry.setAttribute('orbit', new InstancedBufferAttribute(orbit, 4))
  geometry.setAttribute('plane', new InstancedBufferAttribute(plane, 4))
  geometry.setAttribute('rock', new InstancedBufferAttribute(rock, 4))
  geometry.instanceCount = count
  return geometry
}

const vertexShader = `
  attribute vec4 orbit, plane, rock;
  uniform float days, size, icy;
  uniform vec3 tourCenter;
  uniform bool featured, touring;
  uniform vec4 worlds[${worldSlots}];
  uniform int worldCount;
  varying vec3 rockNormal, rockColor, lightDirection, stone, surface;

  void main() {
    float mean = orbit.y + days * orbit.z;
    float e = orbit.w;
    float E = mean + e * sin(mean);
    for(int i = 0; i < 2; i++) E -= (E - e * sin(E) - mean) / (1. - e * cos(E));
    float x = orbit.x * (cos(E) - e);
    float z = -orbit.x * sqrt(1. - e*e) * sin(E);
    vec3 center = vec3(x * plane.w + z * plane.y * plane.z, -z * plane.x, z * plane.y * plane.w - x * plane.z);
    if (featured) center = tourCenter;

    // Deform the surface before spinning it so crags and grain follow each rock.
    vec3 seed = fract(rock.x * vec3(123.4, 79.8, 53.1));
    vec3 stretch = vec3(1.15, .67, .78) + seed * vec3(.43, .3, .35);
    float chip = fract(dot(position, seed * 37.));
    if (featured) {
      // Intersecting ridges, a shallow impact basin and its raised rim.
      float d = length(position - normalize(vec3(.46, .65, .72)));
      chip = .48 + .18 * sin(position.x * 13. + position.y * 9.) * cos(position.z * 11.)
             + .12 * cos(dot(position, vec3(-19., 7., 13.)))
             - .68 * (1. - smoothstep(.12, .34, d)) + .22 * exp(-500. * (d-.34)*(d-.34));
    }
    float relief = .95 + .14 * chip + .16 * sin(dot(position, seed * 4.))
                   + .085 * cos(dot(position, seed.zxy * 6.));
    vec3 local = position * stretch * relief;
    vec3 n = position / stretch;
    vec2 angle = vec2(days * rock.z + rock.x * 6.2832, rock.w * 6.2832);
    vec2 c = cos(angle), s = sin(angle);
    mat2 spin = mat2(c.x, s.x, -s.x, c.x);
    mat2 tilt = mat2(c.y, s.y, -s.y, c.y);
    local.xz = spin * local.xz;
    local.xy = tilt * local.xy;
    n.xz = spin * n.xz;
    n.xy = tilt * n.xy;
    rockNormal = n;
    surface = local;
    stone = position * stretch + seed * 6.;
    vec3 basalt = mix(vec3(.15, .14, .13), vec3(.52, .39, .3), seed.y);
    rockColor = mix(basalt, vec3(.33, .37, .43), icy) * (.51 + rock.w) * (.74 + .36 * chip);
    lightDirection = normalize(-center);
    // Shrink enlarged particles before they meet a planet or cross the camera.
    float clearance = distance(center, cameraPosition);
    for (int i = 0; i < worldCount; i++) {
      clearance = min(clearance, distance(center, worlds[i].xyz) - worlds[i].w);
    }
    // Keep the nearby line of sight clear when orbiting the featured rock.
    if (touring) {
      vec3 view = cameraPosition - tourCenter;
      float t = clamp(dot(center - tourCenter, view) / max(dot(view, view), .0001), 0., 1.);
      clearance = min(clearance, distance(center, tourCenter + view * t) - .18);
    }
    float radius = size * rock.y * smoothstep(size * 2., size * 10., clearance);
    if (featured) radius = size * rock.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(center + local * radius, 1.);
  }
`

const fragmentShader = `
  uniform highp sampler3D geology;
  varying vec3 rockNormal, rockColor, lightDirection, stone, surface;

  void main() {
    vec3 n = normalize(rockNormal);
    float footprint = length(fwidth(stone));
    float detail = 1. - smoothstep(.04, .24, footprint);
    float ridge = .18 - abs(texture(geology, stone * .095).r - .49);
    float pit = texture(geology, stone * .28 + ridge * .035).r - .5;
    float grit = (texture(geology, stone * .95).r - .5) * (1. - smoothstep(.025, .1, footprint));
    float dust = (texture(geology, stone * 2.7).r - .5) * (1. - smoothstep(.012, .05, footprint));
    float height = ridge * .2 + pit * .057 + grit * .013 + dust * .004;
    // Convert gradients of the stone height into a world-space bump normal.
    vec3 dx = dFdx(surface), dy = dFdy(surface);
    vec3 face = cross(dx, dy);
    n = normalize(mix(n, face * inversesqrt(max(1e-20, dot(face, face))), .62 * detail));
    vec3 tx = cross(dy, n), ty = cross(n, dx);
    vec3 slope = (tx * dFdx(height) + ty * dFdy(height)) / max(1e-7, dot(dx, tx));
    n = normalize(n - detail * slope * inversesqrt(1. + dot(slope, slope)));
    float diffuse = max(0., dot(n, lightDirection));
    float albedo = 1. + detail * (ridge * .74 + pit * .57 + grit * .3 + dust * .18);
    gl_FragColor = vec4(rockColor * (.078 + 1.5 * diffuse) * albedo, 1.);
    #include <colorspace_fragment>
  }
`

function BeltField({ outer, count, scientific, noise, featured=false }: { outer: boolean, count: number, scientific: boolean, noise: Data3DTexture, featured?: boolean }) {
  const neighbors = outer ? outerNeighbors : innerNeighbors
  const geometry = useMemo(() => beltGeometry(count, outer, featured, scientific), [count, outer, featured, scientific])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(() => ({
    days: { value: 0 },
    size: { value: 0 },
    tourCenter: { value: new Vector3() },
    featured: { value: featured },
    touring: { value: false },
    worlds: { value: Array.from({ length: worldSlots }, () => new Vector4()) },
    worldCount: { value: 0 },
    icy: { value: Number(outer) },
    geology: { value: noise },
  }), [outer, noise, featured])
  useFrame(() => {
    const { selected, asteroidBelt } = useSim.getState()
    uniforms.touring.value = !outer && asteroidBelt
    if (uniforms.touring.value) beltTarget(clock.days, uniforms.tourCenter.value)
    const extra = selected && !neighbors.includes(selected)
    uniforms.worldCount.value = neighbors.length + (extra ? 1 : 0)
    for (let i = 0; i < uniforms.worldCount.value; i++) {
      const id = neighbors[i] ?? selected!
      const { x, y, z } = locations[id]
      uniforms.worlds.value[i].set(x, y, z, radius(byId[id], scientific) * (id === 'haumea' ? 1.45 : 1))
    }
    uniforms.days.value = clock.days
    uniforms.size.value = (scientific ? .13 : .055) * (selected ? .25 : 1)
  })
  return <mesh geometry={geometry} frustumCulled={false} raycast={() => null}>
    <shaderMaterial onUpdate={material => { material.uniforms = uniforms }} vertexShader={vertexShader} fragmentShader={fragmentShader}/>
  </mesh>
}

export function Belts({ scientific, low }: { scientific: boolean, low: boolean }) {
  const touring = useSim(state=>state.asteroidBelt)
  const noise = useMemo(rockNoise, [])
  useEffect(() => () => noise.dispose(), [noise])
  return <>
    <BeltField outer={false} count={low ? 2100 : 6000} scientific={scientific} noise={noise}/>
    <BeltField outer count={low ? 800 : 2200} scientific={scientific} noise={noise}/>
    {touring && <BeltField outer={false} featured count={1} scientific={false} noise={noise}/>}
  </>
}
