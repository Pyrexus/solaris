import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, RepeatWrapping, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { Body } from '../../data/bodies'
import { change, clock, locations, radius, select } from '../../store/simulation'
import { ringFragment, vertex, surface } from '../../shaders/surface'
import { corona } from '../../shaders/corona'

const kinds: Record<string, number> = {sun:1, earth:2, jupiter:3, saturn:4}
const atmosphere: Record<string,string> = {earth:'#459bff', venus:'#ffba67', mars:'#c4774b', jupiter:'#a19b93', saturn:'#dac599', uranus:'#73e0fc', neptune:'#517cff', titan:'#e29043'}
const colors: Record<string,string> = {venus:'#edbc75',earth:'#4676c4',mars:'#c7623d',jupiter:'#d5ae8d',saturn:'#dcc295',uranus:'#6cc5dd',neptune:'#366ad2'}
const mapped = new Set('moon io europa ganymede callisto titan triton rhea enceladus'.split(' '))
const loader = new TextureLoader()
const detail = new SphereGeometry(1,112,64)
const standard = new SphereGeometry(1,40,24)
let loaded = 0

export function BodyMesh({body, scientific, focused}: {body:Body, scientific:boolean, focused:boolean}) {
  const root = useRef<Group>(null!)
  const mesh = useRef<Mesh>(null!)
  const glow = useRef<Mesh>(null!)
  const {id, type} = body
  const isMoon = type === 'Moon'
  const ringed = id==='saturn'||id==='uranus'
  const size = radius(body,scientific)
  const uniforms = useMemo(()=>({
    atlas:{value:null}, night:{value:null}, clouds:{value:null}, rings:{value:null},
    loaded:{value:0}, hasNight:{value:0}, hasClouds:{value:0}, time:{value:0},
    kind:{value:kinds[id]||0}, lightDir:{value:new Vector3()},
    tint:{value:new Color(colors[id]||'#b6ada4')}, air:{value:new Color(atmosphere[id]||'#000000')},
  }),[id])
  const ringUniforms=useMemo(()=>({rings:uniforms.rings, loaded:{value:0},uranus:{value:Number(id==='uranus')},lightDir:{value:new Vector3()}}),[uniforms,id])
  const primary = !isMoon && type!=='Dwarf planet'
  useEffect(()=>{
    if (!primary && !focused) return
    let active=true
    function load(name:string, target:{value:unknown}, ready:{value:number}, progress=false){
      const finish=()=>{if(active && progress) change({progress:Math.min(100,Math.round(++loaded*100/9))})}
      return loader.load('/textures/'+name+(name==='rings'?'.png':'.jpg'), texture=>{
        if(!active) return
        if(name!=='rings') texture.wrapS=RepeatWrapping
        if(name!=='clouds') texture.colorSpace=SRGBColorSpace
        target.value=texture
        ready.value=1
        finish()
      },undefined,finish)
    }
    const maps: import('three').Texture[]=[]
    if(!isMoon||mapped.has(id)) maps.push(load(id,uniforms.atlas,uniforms.loaded,primary))
    if(id==='earth') maps.push(load('clouds',uniforms.clouds,uniforms.hasClouds),load('night',uniforms.night,uniforms.hasNight))
    if(id==='saturn') maps.push(load('rings',uniforms.rings,ringUniforms.loaded))
    return ()=>{
      active=false
      for(const texture of maps) texture.dispose()
      uniforms.loaded.value=0
      uniforms.atlas.value=null
    }
  },[uniforms,ringUniforms,primary,focused && !primary,isMoon,id])
  useFrame(({camera})=>{
    const center=locations[id]
    root.current.position.copy(center)
    const spin=clock.days*24/body.rotation*Math.PI*2 % (2*Math.PI)
    mesh.current.rotation.y=spin
    uniforms.time.value=clock.days*8
    const light=uniforms.lightDir.value.copy(center).negate().normalize().applyAxisAngle(zAxis,-body.tilt*Math.PI/180)
    if(ringed) ringUniforms.lightDir.value.copy(light)
    light.applyAxisAngle(yAxis,-spin)
    if(glow.current) glow.current.quaternion.copy(camera.quaternion)
  })
  return <group ref={root} scale={size}>
    <group rotation-z={body.tilt*Math.PI/180}>
      <mesh ref={mesh} geometry={focused?detail:standard} dispose={null}
        scale={id==='haumea'?[1.45,.72,1]:['phobos','deimos','proteus'].includes(id)?[1.24,.8,1]:1}
        onClick={event=>{if(event.delta<5){event.stopPropagation(); select(id)}}}
        onPointerOver={()=>document.body.style.cursor='pointer'} onPointerOut={()=>document.body.style.cursor=''}>
        <shaderMaterial onUpdate={material=>{material.uniforms=uniforms}} vertexShader={vertex} fragmentShader={surface}/>
      </mesh>
      {ringed&&<mesh>
        <ringGeometry args={id==='saturn'?[1.11,2.33,192]:[1.54,2,144]} onUpdate={geometry=>{if(!geometry.userData.flat){geometry.rotateX(-Math.PI/2); geometry.userData.flat=true}}}/>
        <shaderMaterial onUpdate={material=>{material.uniforms=ringUniforms}} vertexShader={vertex} fragmentShader={ringFragment} side={DoubleSide} transparent depthWrite={false}/>
      </mesh>}
    </group>
    {id==='sun'&&<mesh ref={glow} raycast={()=>null}>
      <planeGeometry args={[10,10]}/>
      <shaderMaterial onUpdate={material=>{material.uniforms=uniforms}} vertexShader={vertex} fragmentShader={corona} blending={AdditiveBlending} transparent depthWrite={false}/>
    </mesh>}
  </group>
}
const yAxis=new Vector3(0,1,0)
const zAxis=new Vector3(0,0,1)
