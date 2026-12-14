import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, RepeatWrapping, SRGBColorSpace, SphereGeometry, Texture, TextureLoader, Vector3 } from 'three'
import type { Body } from '../../data/bodies'
import { change, clock, locations, mainBodies, radius, select, useSim } from '../../store/simulation'
import { ringFragment, vertex, surface } from '../../shaders/surface'
import { corona } from '../../shaders/corona'
import { poleOrientation, orientBody } from './orientation'

const kinds: Record<string, number> = {sun:1, earth:2, jupiter:3, saturn:4}
const atmosphere: Record<string,string> = {earth:'#459bff', venus:'#ffba67', mars:'#c4774b', jupiter:'#a19b93', saturn:'#dac599', uranus:'#73e0fc', neptune:'#517cff', titan:'#e29043'}
const colors: Record<string,string> = {venus:'#edbc75',earth:'#4676c4',mars:'#c7623d',jupiter:'#d5ae8d',saturn:'#dcc295',uranus:'#6cc5dd',neptune:'#366ad2'}
const mapped = new Set('moon io europa ganymede callisto titan triton rhea enceladus'.split(' '))
const fourK = new Set(['earth','moon','mercury','mars'])
const loader = new TextureLoader()
const detail = new SphereGeometry(1,112,64)
const standard = new SphereGeometry(1,40,24)
const primaryIds = new Set(mainBodies.map(body=>body.id))
const initialFinished = new Set<string>()
const initialCount = primaryIds.size + 3

function mapSlot(){
  return {value:null as Texture|null, preview:null as Texture|null, full:null as Texture|null, ready:{value:0}}
}
type Asset = { name:string; slot:ReturnType<typeof mapSlot>; linear?:boolean }

// Keep the preview bound until the full image is decoded, even if network
// responses arrive out of order. On release, fall back to the other layer.
function loadMaps(assets:Asset[], layer:'preview'|'full', anisotropy:number, invalidate:()=>void, initial=false){
  let active=true
  const release=assets.map(({name,slot,linear})=>{
    function bind(texture:Texture|null){
      slot[layer]=texture
      slot.value=slot.full ?? slot.preview
      slot.ready.value=Number(Boolean(slot.value))
    }
    function finish(){
      if(!active)return
      if(initial && !initialFinished.has(name)){
        initialFinished.add(name)
        change({progress:Math.round(initialFinished.size*100/initialCount)})
      }
      invalidate()
    }
    const texture=loader.load('/textures/'+name,loaded=>{
      if(!active)return
      if(name!=='rings.png')loaded.wrapS=RepeatWrapping
      if(!linear)loaded.colorSpace=SRGBColorSpace
      loaded.anisotropy=anisotropy
      bind(loaded)
      finish()
    },undefined,finish)
    return ()=>{bind(null);texture.dispose()}
  })
  return ()=>{
    active=false
    release.forEach(dispose=>dispose())
    if(release.length)invalidate()
  }
}

export function BodyMesh({body, scientific, focused, visible=true}: {body:Body, scientific:boolean, focused:boolean, visible?:boolean}) {
  const root = useRef<Group>(null!)
  const mesh = useRef<Mesh>(null!)
  const glow = useRef<Mesh>(null!)
  const detailMode = useRef(false)
  const anisotropy = useThree(state=>Math.min(8,state.gl.capabilities.getMaxAnisotropy()))
  const largeMaps = useThree(state=>state.gl.capabilities.maxTextureSize>=4096 && state.size.width>=960 && !matchMedia('(pointer:coarse)').matches)
  const invalidate = useThree(state=>state.invalidate)
  const [highDetail,setHighDetail] = useState(false)
  const {id,type} = body
  const isMoon = type === 'Moon'
  const ringed = id==='saturn'||id==='uranus'
  const primary = primaryIds.has(id)
  const size = radius(body,scientific)
  const pole = useMemo(()=>poleOrientation(body),[body])
  const inversePole = useMemo(()=>pole.clone().invert(),[pole])
  const uniforms = useMemo(()=>{
    const atlas=mapSlot(), clouds=mapSlot(), night=mapSlot(), rings=mapSlot()
    const normalMap=mapSlot(), specularMap=mapSlot()
    return {
      atlas, clouds, night, rings, normalMap, specularMap,
      loaded:atlas.ready, hasClouds:clouds.ready, hasNight:night.ready,
      hasNormal:normalMap.ready, hasSpecular:specularMap.ready, time:{value:0},
      kind:{value:kinds[id]||0}, lightDir:{value:new Vector3()},
      tint:{value:new Color(colors[id]||'#b6ada4')}, air:{value:new Color(atmosphere[id]||'#000000')},
    }
  },[id])
  const ringUniforms=useMemo(()=>({rings:uniforms.rings, loaded:uniforms.rings.ready, uranus:{value:Number(id==='uranus')}, lightDir:{value:new Vector3()}}),[uniforms,id])

  useEffect(()=>{
    const assets:Asset[]=[]
    if(primary)assets.push({name:'preview/'+id+'.webp',slot:uniforms.atlas})
    if(id==='earth')assets.push(
      {name:'preview/clouds.webp',slot:uniforms.clouds,linear:true},
      {name:'preview/night.webp',slot:uniforms.night},
    )
    if(id==='saturn')assets.push({name:'rings.png',slot:uniforms.rings})
    return loadMaps(assets,'preview',anisotropy,invalidate,true)
  },[primary,id,uniforms,anisotropy,invalidate])

  useEffect(()=>{
    if(primary || (isMoon&&(!focused||!mapped.has(id))))return
    return loadMaps([{name:'preview/'+id+'.webp',slot:uniforms.atlas}],'preview',anisotropy,invalidate)
  },[primary,id,isMoon,focused,uniforms,anisotropy,invalidate])

  useEffect(()=>{
    if(!highDetail || (isMoon&&!mapped.has(id)))return
    const name=largeMaps&&fourK.has(id)?'detail/'+id+'.webp':id+'.jpg'
    const assets:Asset[]=[{name,slot:uniforms.atlas}]
    if(id==='earth')assets.push(
      {name:'clouds.jpg',slot:uniforms.clouds,linear:true},
      {name:'night.jpg',slot:uniforms.night},
      {name:'earth-normal.webp',slot:uniforms.normalMap,linear:true},
      {name:'earth-specular.webp',slot:uniforms.specularMap,linear:true},
    )
    return loadMaps(assets,'full',anisotropy,invalidate)
  },[highDetail,id,isMoon,largeMaps,uniforms,anisotropy,invalidate])

  useFrame(({camera})=>{
    const center=locations[id]
    const {selected,ready}=useSim.getState()
    // Only promote a passing planet in free flight. A selected satellite also
    // needs a detailed parent, while its distant siblings can stay lightweight.
    const near=!selected&&camera.position.distanceToSquared(center)<(size*(detailMode.current?14:10))**2
    const want=visible&&ready&&(selected===id||(focused&&!isMoon)||near)
    if(detailMode.current!==want){
      detailMode.current=want
      setHighDetail(want)
    }
    if(!visible)return
    root.current.position.copy(center)
    mesh.current.rotation.y=orientBody(body,clock.days,center,uniforms.lightDir.value,ringed?ringUniforms.lightDir.value:undefined)
    uniforms.time.value=clock.days*8
    if(glow.current)glow.current.quaternion.copy(camera.quaternion).premultiply(inversePole)
  })
  return <group ref={root} visible={visible} position={locations[id]} scale={size}>
    <group quaternion={pole}>
      <mesh ref={mesh} geometry={focused||highDetail?detail:standard} dispose={null}
        scale={id==='haumea'?[1.45,.72,1]:['phobos','deimos','proteus'].includes(id)?[1.24,.8,1]:1}
        onClick={visible?event=>{if(event.delta<5){event.stopPropagation(); select(id)}}:undefined}
        onPointerOver={visible?()=>{document.body.style.cursor='pointer'}:undefined}
        onPointerOut={visible?()=>{document.body.style.cursor=''}:undefined}>
        <shaderMaterial onUpdate={material=>{material.uniforms=uniforms}} vertexShader={vertex} fragmentShader={surface}/>
      </mesh>
      {ringed&&<mesh>
        <ringGeometry args={id==='saturn'?[1.11,2.33,192]:[1.54,2,144]} onUpdate={geometry=>{if(!geometry.userData.flat){geometry.rotateX(-Math.PI/2); geometry.userData.flat=true}}}/>
        <shaderMaterial onUpdate={material=>{material.uniforms=ringUniforms}} vertexShader={vertex} fragmentShader={ringFragment} side={DoubleSide} transparent depthWrite={false}/>
      </mesh>}
      {id==='sun'&&<mesh ref={glow} raycast={()=>null}>
        <planeGeometry args={[10,10]}/>
        <shaderMaterial onUpdate={material=>{material.uniforms=uniforms}} vertexShader={vertex} fragmentShader={corona} blending={AdditiveBlending} transparent depthWrite={false}/>
      </mesh>}
    </group>
  </group>
}
