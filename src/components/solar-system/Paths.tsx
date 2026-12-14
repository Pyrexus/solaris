import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, LineBasicMaterial, LineLoop, OctahedronGeometry, Vector3 } from 'three'
import type { Body } from '../../data/bodies'
import { axis, clock, locations, useSim } from '../../store/simulation'
import { pointOnOrbit } from '../../utils/orbits'

export function Orbit({body, scientific, active}:{body:Body,scientific:boolean,active:boolean}){
  const ref=useRef<Group>(null!)
  const line=useMemo(()=>{
    const distance=axis(body,scientific)
    const points=Array.from({length:512},(_,index)=>pointOnOrbit(body,index/512,distance,new Vector3()))
    return new LineLoop(new BufferGeometry().setFromPoints(points),new LineBasicMaterial({color:active?'#ffb562':'#a0b9d7',transparent:true,opacity:active?.64:body.type==='Moon'?.14:.27,depthWrite:false}))
  },[body,scientific,active])
  useEffect(()=>()=>{line.geometry.dispose();line.material.dispose()},[line])
  useFrame(()=>{
    ref.current.position.copy(locations[body.parent!])
    const selected=useSim.getState().selected
    line.material.opacity=active?.38:body.type==='Moon'?.13:selected?.06:.27
  })
  return <group ref={ref}><primitive object={line} raycast={()=>null}/></group>
}

export function Belts({scientific,low}:{scientific:boolean,low:boolean}){
  const geometry=useMemo(()=>{
    const count=low?3600:9600
    const shape=new OctahedronGeometry(1)
    const geo=new InstancedBufferGeometry()
    geo.setAttribute('position',shape.attributes.position)
    const debris=new Float32Array(count*4)
    let seed=32
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    for(let index=0;index<count;index++){
      const outer=index>count*.68
      const width=(random()+random())*.5
      const distance=outer?31+width*18:2.1+width*1.2
      const scale=scientific?distance*10:outer?37+width*14:15.25+width*3.5
      debris.set([scale,random()*6.283,(random()-random())*scale*(outer?.138:.047),6.283/(365.25*distance**1.5)],index*4)
    }
    geo.setAttribute('orbit',new InstancedBufferAttribute(debris,4))
    geo.instanceCount=count
    return geo
  },[scientific,low])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  const uniforms=useMemo(()=>({days:{value:0},size:{value:scientific?.12:.052}}),[scientific])
  useFrame(()=>{
    uniforms.days.value=clock.days
    uniforms.size.value=(scientific?.12:.052)*(useSim.getState().selected?.25:1)
  })
  return <mesh geometry={geometry} frustumCulled={false} raycast={()=>null}>
    <shaderMaterial onUpdate={material=>{material.uniforms=uniforms}} transparent depthWrite={false} vertexShader={`
      attribute vec4 orbit;
      uniform float days,size;
      varying float light;
      void main(){
        float angle=orbit.y+days*orbit.w;
        vec3 center=vec3(cos(angle)*orbit.x,orbit.z,-sin(angle)*orbit.x);
        light=fract(orbit.y*263.);
        vec3 rock=position*size*(.28+light*.72);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(center+rock,1.);
      }`} fragmentShader={`
      varying float light;
      void main(){gl_FragColor=vec4(.62,.56,.47,.18+light*.45);}
    `}/>
  </mesh>
}
