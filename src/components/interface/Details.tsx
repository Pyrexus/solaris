import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { bodies, byId, type Body } from '../../data/bodies'
import { select } from '../../store/simulation'

const number=(value:number)=>value.toLocaleString('en-US',{maximumFractionDigits:2})
function duration(days:number){
  return days>730?number(days/365.25)+' years':days>=2?number(days)+' days':number(days*24)+' hours'
}
function distance(km:number){
  return km>1e9?number(km/1e9)+' billion km':km>1e7?number(km/1e6)+' million km':number(km)+' km'
}
export function Details({body}:{body:Body}){
  const index=bodies.indexOf(body)
  const moons=bodies.filter(child=>child.parent===body.id&&child.type==='Moon')
  const parent=body.parent&&byId[body.parent]
  return <aside className="panel details" aria-label="Object details">
    <div className="flex items-center justify-between">
      <button onClick={()=>select(null)} className="back"><ArrowLeft/> System overview</button>
      <button aria-label="Close details" onClick={()=>select(null)}><X/></button>
    </div>
    <div className="flex items-center gap-1 mt-3">
      <h1 className="mr-auto">{body.name}</h1>
      <button aria-label="Previous object" onClick={()=>select(bodies[(index+bodies.length-1)%bodies.length].id)}><ChevronLeft/></button>
      <button aria-label="Next object" onClick={()=>select(bodies[(index+1)%bodies.length].id)}><ChevronRight/></button>
    </div>
    <small>{body.type}{body.type==='Moon'&&parent?' of '+parent.name:''}</small>
    <p>{body.fact}</p>
    <dl>
      <dt>Diameter</dt><dd>{number(body.diameter)} km</dd>
      {parent&&<><dt>Mean distance from {parent.name}</dt><dd>{distance(body.distance)}</dd>
        <dt>Orbital period</dt><dd>{duration(body.period)}</dd></>}
      <dt>Rotation period</dt><dd>{duration(Math.abs(body.rotation)/24)}{body.rotation<0?' · retrograde':''}</dd>
      {body.moons!==undefined&&<><dt>Known moons</dt><dd>{body.moons}</dd></>}
      <dt>Temperature</dt><dd>{body.temperature}</dd>
      <dt>Atmosphere</dt><dd>{body.atmosphere}</dd>
    </dl>
    {moons.length>0&&<><div className="flex items-center justify-between"><small>Explore moons</small>{body.moons!==undefined&&<small>{moons.length} shown · {body.moons} known</small>}</div><div className="chips">{moons.map(moon=><button key={moon.id} onClick={()=>select(moon.id)}>{moon.name}</button>)}</div></>}
    {parent&&body.type==='Moon'&&<button className="back" onClick={()=>select(parent.id)}><ArrowLeft/> {parent.name}</button>}
  </aside>
}
