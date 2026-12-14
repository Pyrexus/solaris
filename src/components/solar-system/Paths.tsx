import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Group, LineBasicMaterial, LineLoop, Vector3 } from 'three'
import type { Body } from '../../data/bodies'
import { axis, locations, useSim } from '../../store/simulation'
import { pointOnOrbit } from '../../utils/orbits'
export { Belts } from './Belts'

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
