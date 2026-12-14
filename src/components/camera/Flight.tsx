import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { OrbitControls as Controls } from 'three-stdlib'
import { byId } from '../../data/bodies'
import { clock, locations, radius, useSim } from '../../store/simulation'
import { beltTarget } from '../solar-system/Belts'

export function Flight(){
  const controls=useRef<Controls>(null!)
  const {selected,scientific,reset,zoom,asteroidBelt}=useSim()
  const camera=useThree(state=>state.camera) as PerspectiveCamera
  const invalidate=useThree(state=>state.invalidate)
  const {width,height}=useThree(state=>state.size)
  const body=selected?byId[selected]:null
  const rock=useMemo(()=>new Vector3(),[])
  const center=asteroidBelt?rock:locations[selected||'sun']
  const size=radius(body||byId.sun,scientific)
  const [start,target,offset,last,delta,relative]=useMemo(()=>Array.from({length:6},()=>new Vector3()),[])
  const progress=useRef(0)
  const initial=useRef(true)
  const previousZoom=useRef(zoom)
  const shift=useRef([0,0])
  const startShift=useRef([0,0])
  const portrait=width<720 && height>width
  useEffect(()=>{
    progress.current=0
    start.copy(camera.position)
    target.copy(controls.current.target)
    startShift.current=[...shift.current]
    if(initial.current) {
      initial.current=false
      start.setFromSphericalCoords(overviewDistance(width,height,scientific)*1.12,1.18,3.72)
      camera.position.copy(start)
    }
    last.copy(center)
    invalidate()
  },[reset,scientific,asteroidBelt,width,height,invalidate])
  useEffect(()=>{invalidate()},[zoom,invalidate])
  useFrame((_,elapsed)=>{
    const orbit=controls.current
    if(!orbit) return
    if(asteroidBelt)beltTarget(clock.days,rock)
    if(progress.current<1){
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      // The first frame after a paused camera move includes all the idle time.
      const step=progress.current===0?Math.min(elapsed,1/60):elapsed
      progress.current=Math.min(1,progress.current+(reduced?1:step*.78))
      const amount=MathUtils.smootherstep(progress.current,0,1)
      if(asteroidBelt){
        offset.copy(center).negate().applyAxisAngle(vertical,-1.14)
        offset.y=offset.length()*.07
        offset.setLength(Math.max(.62,.42*height/width))
      } else if(!body){
        const distance=overviewDistance(width,height,scientific)
        offset.setFromSphericalCoords(distance,Math.PI/2-(portrait?.72:.39),3.72)
      } else {
        const ring=selected==='saturn'||selected==='uranus'
        const screenRatio=height/width
        const distance=size*(portrait
          ? Math.max(ring?12:7.8,(ring?7.8:4.25)*screenRatio)
          : ring?Math.max(8,11.4*screenRatio):Math.max(5.05,5.4*screenRatio))
        offset.copy(center).negate()
        if(selected==='sun') offset.set(0,0,1)
        offset.applyAxisAngle(vertical,selected==='earth'?-.87:selected==='saturn'?-.35:.79)
        offset.y=offset.length()*(ring?-.28:.22)
        offset.setLength(distance)
      }
      orbit.target.lerpVectors(target,center,amount)
      camera.position.copy(start).lerp(delta.copy(center).add(offset),amount)
      const horizontal=body&&!portrait?Math.min(190,width*.18):0
      const verticalOffset=body&&portrait?Math.max(height*.165,height*.155+41):0
      shift.current[0]=MathUtils.lerp(startShift.current[0],horizontal,amount)
      shift.current[1]=MathUtils.lerp(startShift.current[1],verticalOffset,amount)
      camera.setViewOffset(width,height,shift.current[0],shift.current[1],width,height)
    } else if(body||asteroidBelt){
      delta.subVectors(center,last)
      camera.position.add(delta)
      orbit.target.add(delta)
    }
    last.copy(center)
    orbit.minDistance=progress.current<1?0:asteroidBelt?.19:body?size*1.19:size*1.25
    if(zoom!==previousZoom.current){
      relative.subVectors(camera.position,orbit.target).multiplyScalar(.75**(zoom-previousZoom.current))
      camera.position.copy(orbit.target).add(relative)
      previousZoom.current=zoom
    }
    const near=Math.max(1e-10,Math.min(.1,camera.position.distanceTo(orbit.target)*.002))
    if(Math.abs(camera.near-near)>near*.05){camera.near=near;camera.updateProjectionMatrix()}
    orbit.update()
    camera.updateMatrixWorld()
    if(progress.current<1)invalidate()
  },-0.5)
  return <OrbitControls ref={controls} makeDefault dampingFactor={.095} maxDistance={3600} onStart={()=>{progress.current=1}}/>
}
const vertical=new Vector3(0,1,0)
function overviewDistance(width:number,height:number,scientific:boolean){
  return scientific?Math.max(515,860*height/width):Math.max(49,87*height/width)
}
