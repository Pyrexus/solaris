import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BackSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
} from 'three'

const starVertex = `
  uniform vec2 viewportSize;
  attribute vec3 direction;
  attribute vec4 spectrum;
  varying vec2 offset;
  varying vec4 starlight;
  void main() {
    starlight = spectrum;
    float radius = 2.0 + 6.0 * smoothstep(0.20, 1.0, spectrum.a);
    offset = position.xy * radius;
    vec4 projected = projectionMatrix * vec4(mat3(modelViewMatrix) * direction * 7800.0, 1.0);
    projected.xy += 2.0 * offset * projected.w / viewportSize;
    gl_Position = projected;
  }
`

const starFragment = `
  varying vec2 offset;
  varying vec4 starlight;
  void main() {
    float energy = starlight.a;
    float distance2 = dot(offset, offset);
    float core = exp(-distance2 / (0.21 + 0.54 * energy));
    float halo = 0.038 * energy * exp(-distance2 * 0.29);
    gl_FragColor = vec4(starlight.rgb * energy * (core + halo), 1.0);
    #include <colorspace_fragment>
  }
`

function starGeometry(count: number) {
  let seed = 2947
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const directions = new Float32Array(count * 3)
  const spectra = new Float32Array(count * 4)
  for (let index = 0; index < count; index++) {
    const longitude = random() * Math.PI * 2
    const band = random() < 0.25
    const height = band ? (random() - random()) * 0.28 : random() * 2 - 1
    const radius = Math.sqrt(1 - height * height)
    directions.set([Math.cos(longitude) * radius, height, Math.sin(longitude) * radius], index * 3)

    const warmth = random() ** 2
    const energy = (0.013 + random() ** 5 * 0.18 + random() ** 80) * (band ? 0.36 : 1)
    spectra.set([0.48 + 0.68 * warmth, 0.73 + 0.12 * warmth, 1.08 - 0.60 * warmth, energy], index * 4)
  }
  const geometry = new InstancedBufferGeometry()
  const quad = new PlaneGeometry(2, 2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('direction', new InstancedBufferAttribute(directions, 3))
  geometry.setAttribute('spectrum', new InstancedBufferAttribute(spectra, 4))
  geometry.instanceCount = count
  return geometry
}

export function Sky({ low }: { low: boolean }) {
  const group = useRef<Group>(null)
  const [dust, setDust] = useState<Texture | null>(null)
  const stars = useMemo(() => starGeometry(low ? 18500 : 43000), [low])
  const size = useThree(state => state.size)
  const uniforms = useMemo(() => ({
    viewportSize: { value: new Vector2(size.width, size.height) },
  }), [size])

  useEffect(() => () => stars.dispose(), [stars])
  useEffect(() => {
    let active = true
    const texture = new TextureLoader().load('/textures/dust.webp', map => {
      map.colorSpace = SRGBColorSpace
      map.wrapS = RepeatWrapping
      if (active) setDust(map)
    })
    return () => {
      active = false
      texture.dispose()
    }
  }, [])
  useFrame(({ camera }) => group.current?.position.copy(camera.position))

  return (
    <group ref={group} rotation={[-0.28, 0, 0.42, 'YXZ']}>
      {dust && (
        <mesh renderOrder={-10000}>
          <sphereGeometry args={[8000, 96, 32, 0, Math.PI * 2, Math.PI / 4, Math.PI / 2]} />
          <meshBasicMaterial map={dust} side={BackSide} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh geometry={stars} frustumCulled={false} renderOrder={-9999}>
        <shaderMaterial
          vertexShader={starVertex}
          fragmentShader={starFragment}
          uniforms={uniforms}
          blending={AdditiveBlending}
          depthWrite={false}
          transparent
        />
      </mesh>
    </group>
  )
}
