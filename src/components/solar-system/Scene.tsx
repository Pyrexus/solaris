import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Fragment, useEffect, useRef, useState } from 'react'
import { Vector3 } from 'three'
import { bodies, byId } from '../../data/bodies'
import { change, locations, radius, updateSystem, useSim } from '../../store/simulation'
import { BodyMesh } from '../planets/BodyMesh'
import { Sky } from '../effects/Sky'
import { Flight } from '../camera/Flight'
import { Belts, Orbit } from './Paths'

const mobile=matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency<=4
const point=new Vector3()
const pointToBody=new Vector3()
const pointToParent=new Vector3()
function World(){
  const {selected,scientific,paths,progress,labels}=useSim()
  const [low,setLow]=useState(mobile)
  const meter=useRef({count:0,seconds:0})
  const gl=useThree(state=>state.gl)
  useEffect(()=>{
    const lost=()=>change({fallback:true})
    gl.domElement.addEventListener('webglcontextlost',lost)
    return ()=>gl.domElement.removeEventListener('webglcontextlost',lost)
  },[gl])
  useFrame(({setDpr,viewport},elapsed)=>{
    updateSystem(document.hidden||progress<100?0:elapsed)
    if(progress===100&&!useSim.getState().ready) change({ready:true})
    const frame=meter.current
    frame.seconds+=elapsed
    frame.count++
    if(frame.seconds>3 && frame.count>=10){
      const fps=frame.count/frame.seconds
      if(fps<28){setDpr(Math.max(.75,viewport.dpr*.8)); setLow(true)}
      else if(fps>52&&viewport.dpr<viewport.initialDpr) setDpr(Math.min(viewport.initialDpr,viewport.dpr+.1))
      frame.count=frame.seconds=0
    }
  },-2)
  useFrame(({camera,size})=>{
    if(!labels&&!scientific) return
    const occupied:number[][]=[]
    for(const body of bodies){
      const element=document.getElementById('label-'+body.id)
      if(!element) continue
      const center=locations[body.id]
      point.copy(center).project(camera)
      const distance=camera.position.distanceTo(center)
      const pixels=radius(body,scientific)*size.height*1.24/distance
      const left=(1+point.x)*size.width/2, top=(1-point.y)*size.height/2
      const labelY=top-pixels-17
      const parent=body.parent&&byId[body.parent]
      const behindParent=parent && parent.id!=='sun' && pointToParent.subVectors(locations[parent.id],camera.position).length()<distance && pointToParent.cross(pointToBody.subVectors(center,camera.position).normalize()).length()<radius(parent,scientific)
      const blocked=behindParent||occupied.some(([otherX,otherY])=>Math.abs(left-otherX)<(size.width<600?45:66)&&Math.abs(labelY-otherY)<22)
      const portrait=size.width<720 && size.height>size.width
      const headerHeight=size.height<600?54:size.width<760?68:86
      const footerHeight=size.height<600?66:size.width<760?130:110
      const margin=selected&&left<size.width/2?70:25
      const right=selected&&!portrait?size.width*.97-Math.min(345,size.width*.34)-26:size.width-25
      const bottom=selected&&portrait?size.height*.69-150:size.height-footerHeight
      const visible=point.z<1 && point.z> -1 && left>margin && left<right && labelY>headerHeight && top<bottom && pixels<size.height*.15 && !blocked
      element.style.visibility=visible?'visible':'hidden'
      if(!visible) continue
      occupied.push([left,labelY])
      element.style.transform='translate3d('+left+'px,'+top+'px,0)'
      element.style.setProperty('--rise',(-pixels-19)+'px')
    }
  })
  const family=selected && (byId[selected].type==='Moon'?byId[selected].parent:selected)
  return <>
    <color attach="background" args={['#020307']}/>
    <Sky low={low}/><Flight/>
    <Belts scientific={scientific} low={low}/>
    {bodies.map(body=>{
      const active=selected===body.id
      const satellite=body.type==='Moon'
      const show=active || (paths && (satellite?family===body.parent:body.type!=='Dwarf planet'))
      return <Fragment key={body.id}>
        {body.parent && show && <Orbit body={body} scientific={scientific} active={active}/>}
        <BodyMesh body={body} scientific={scientific} focused={active||family===body.parent || body.id===family}/>
      </Fragment>
    })}
    {!low&&<EffectComposer multisampling={0}><Bloom mipmapBlur luminanceThreshold={.97} intensity={.4} radius={.62}/></EffectComposer>}
  </>
}
export default function Scene(){
  return <Canvas flat dpr={[1,mobile?1.3:1.8]} camera={{position:[0,19,45],fov:44,far:10000,near:.01}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}>
    <World/>
  </Canvas>
}
