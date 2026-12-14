import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChevronDown, ChevronUp, CircleHelp, Ellipsis, FastForward, Focus, Layers, Maximize, Minimize, Minus, Orbit, Pause, Play, Plus, Rewind, Search, Tags, X } from 'lucide-react'
import { bodies, byId } from '../../data/bodies'
import { change, clock, mainBodies, select, useSim } from '../../store/simulation'
import { Details } from './Details'

type Menu='about'|'explore'|'scale'|'time'|null
function Tool({label,children,action,on}:{label:string,children:ReactNode,action:()=>void,on?:boolean}){
  return <button aria-label={label} title={label} aria-pressed={on} onClick={action}>{children}</button>
}
const rates=[1/864000,1/86400,1/1440,1/24,1,7,30,365.25]
const rateNames=['0.1×','1×','1 min/s','1 hr/s','1 day/s','7 days/s','30 days/s','1 yr/s']
function Timeline({open,toggle}:{open:boolean,toggle:()=>void}){
  const {speed,playing}=useSim()
  const display=useRef<HTMLTimeElement>(null!)
  const [custom,setCustom]=useState('')
  useEffect(()=>{
    function tick(){
      const date=new Date(946728000000+clock.days*86400000)
      display.current.textContent=date.toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})+'  ·  '+date.toISOString().slice(11,19)+' UTC'
    }
    tick()
    const timer=setInterval(tick,250)
    return ()=>clearInterval(timer)
  },[])
  function set(speed:number){change({speed,playing:true})}
  return <section className="timeline">
    <time ref={display}/>
    <div className="flex items-center">
      <Tool label="Slow down" action={()=>set(rates.filter(rate=>rate<speed).at(-1)??rates[0])}><Rewind/></Tool>
      <Tool label={playing?'Pause':'Resume'} action={()=>change({playing:!playing})}>{playing?<Pause/>:<Play/>}</Tool>
      <Tool label="Fast forward" action={()=>set(rates.find(rate=>rate>speed)??rates.at(-1)!)}><FastForward/></Tool>
      <button className="rate" aria-label="Simulation speed" onClick={toggle}>{rateNames[rates.indexOf(speed)]??+(speed*86400).toPrecision(4)+'×'}<ChevronUp/></button>
    </div>
    {open&&<div className="panel pop rates">
      <small>Simulation speed</small>
      {rates.map((value,index)=><button key={value} aria-pressed={value===speed} onClick={()=>{set(value);toggle()}}>{['Slow motion','Real time'][index]||''} {rateNames[index]}</button>)}
      <form onSubmit={event=>{event.preventDefault();set(+custom/86400);toggle()}}>
        <input aria-label="Custom speed multiplier" placeholder="Custom ×" required type="number" min="0.01" max="31557600" step="any" value={custom} onChange={event=>setCustom(event.target.value)}/><button>Set</button>
      </form>
    </div>}
  </section>
}
function About(){
  return <><small>About Solaris</small><h1>Our solar system</h1>
    <p>Explore the Sun, eight planets, five dwarf planets and 22 moons. Drag to orbit, pinch or scroll to zoom, and use two fingers or the right mouse button to pan. Select a world to follow it.</p>
    <p>Press Space to pause and Esc to go back. The clock opens in March 2013 for a clear view of the planets. The initial rate advances one simulated hour per second.</p>
    <p>Presentation mode enlarges bodies and compresses orbits individually. Scientific mode uses a common scale for radii and distances. Markers and belt particles stay enlarged for visibility. Both modes use approximate fixed Keplerian orbits.</p>
    <a href="/science.md" target="_blank">Scientific sources and limitations <ArrowUpRight/></a>
    <a href="/attribution.md" target="_blank">Solar System Scope · CC BY 4.0 & NASA <ArrowUpRight/></a>
    <a href="https://github.com/Pyrexus/solaris" target="_blank" rel="noreferrer">Source on GitHub <ArrowUpRight/></a></>
}
function Explore({choose}:{choose:(id:string)=>void}){
  const [query,setQuery]=useState('')
  const matches=bodies.filter(body=>(body.name+' '+body.type).toLowerCase().includes(query.toLowerCase().trim()))
  return <><small>Explore · {bodies.length} objects</small><div className="search"><Search/><input autoFocus placeholder="Find a world" aria-label="Find a world" value={query} onChange={event=>setQuery(event.target.value)}/></div>
    <div className="catalog">{matches.map(body=><button key={body.id} onClick={()=>choose(body.id)}>{body.name}<span>{body.type==='Moon'?'Moon of '+byId[body.parent!].name:body.type}</span></button>)}{!matches.length&&<p>No matching objects</p>}</div></>
}
export default function Interface(){
  const {scientific,selected,labels,paths,fallback}=useSim()
  const [menu,setMenu]=useState<Menu>(null)
  const [full,setFull]=useState(false)
  const toggle=(next:Menu)=>setMenu(menu===next?null:next)
  function choose(id:string|null){select(id);setMenu(null)}
  useEffect(()=>{
    const fullscreen=()=>setFull(Boolean(document.fullscreenElement))
    function key(event:KeyboardEvent){
      if(event.key==='Escape'){if(menu)setMenu(null);else select(null)}
      if(event.code==='Space'&&event.target===document.body){event.preventDefault(); change(state=>({playing:!state.playing}))}
    }
    document.addEventListener('fullscreenchange',fullscreen)
    window.addEventListener('keydown',key)
    return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',fullscreen)}
  },[menu])
  return <div className={'ui '+(selected?'focused ':'')+(fallback?'fallback':'')}>
    {menu&&<button className={'scrim '+(menu==='time'||menu==='scale'?'clear':'')} aria-label="Dismiss" onClick={()=>setMenu(null)}/>}
    <header>
      <button className="brand" onClick={()=>choose(null)}><img width="38" src="/mark.svg" alt=""/>SOLARIS</button>
      <nav>
        <button aria-current={!menu&&!selected} onClick={()=>choose(null)}>Overview</button>
        <button aria-current={menu==='explore'} onClick={()=>toggle('explore')}>Explore <ChevronDown/></button>
        <button aria-label="About" aria-current={menu==='about'} onClick={()=>toggle('about')}><span>About</span><CircleHelp/></button>
      </nav>
      {document.fullscreenEnabled&&<Tool label={full?'Exit fullscreen':'Fullscreen'} action={()=>void (full?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}>{full?<Minimize/>:<Maximize/>}</Tool>}
    </header>
    {fallback?<div className="notice">3D requires WebGL 2. Explore the catalog or <button onClick={()=>location.reload()}>retry</button>.</div>:<>
      {(!selected||byId[selected].type!=='Moon')&&bodies.filter(body=>selected?body.parent===selected&&body.type==='Moon':mainBodies.includes(body)).map(body=>(labels||scientific)&&<div key={body.id} id={'label-'+body.id} className="marker">
        {labels&&<button className="label" onClick={()=>choose(body.id)}>{body.name}</button>}
        {scientific&&<button className="dot" aria-label={'Locate '+body.name} onClick={()=>choose(body.id)}/>}
      </div>)}
      <div className="tools">
        <div><Tool label="Zoom in" action={()=>change(state=>({zoom:state.zoom+1}))}><Plus/></Tool>
        <Tool label="Zoom out" action={()=>change(state=>({zoom:state.zoom-1}))}><Minus/></Tool>
        <Tool label="Reset camera" action={()=>select(selected)}><Focus/></Tool></div>
        <div><Tool label="Orbit paths" on={paths} action={()=>change({paths:!paths})}><Orbit/></Tool>
        <Tool label="Object labels" on={labels} action={()=>change({labels:!labels})}><Tags/></Tool></div>
      </div>
      <Timeline open={menu==='time'} toggle={()=>toggle('time')}/>
      <section className="scale">
        <button aria-label="Scale mode" onClick={()=>toggle('scale')}><Layers/>{scientific?'Scientific':'Presentation'}<ChevronUp/></button>
        {menu==='scale'&&<div className="pop panel"><small>Scale mode</small>
          <button aria-pressed={!scientific} onClick={()=>{change({scientific:false});setMenu(null)}}>Presentation<span>Enlarged worlds and individually compressed orbits.</span></button>
          <button aria-pressed={scientific} onClick={()=>{change({scientific:true});setMenu(null)}}>Scientific<span>True size and distance ratios. Markers help locate tiny worlds.</span></button>
        </div>}
      </section>
    </>}
    {selected&&<Details key={selected} body={byId[selected]}/>}
    <div className="dock">{mainBodies.map(body=><button key={body.id} aria-pressed={selected===body.id} onClick={()=>choose(body.id)}>
      <i className={body.id} style={{backgroundImage:'url(/textures/'+body.id+'.jpg)'}}/>{body.name}</button>)}
      <button onClick={()=>toggle('explore')}><Ellipsis/>More</button>
    </div>
    {(menu==='explore'||menu==='about')&&<section className="modal panel" role="dialog" aria-label={menu}>
      <button className="close" aria-label="Close dialog" onClick={()=>setMenu(null)}><X/></button>
      {menu==='explore'?<Explore choose={choose}/>:<About/>}
    </section>}
  </div>
}
