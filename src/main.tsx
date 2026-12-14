import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import Interface from './components/interface/Interface'
import { change, dayMs, epoch, select, showDate, useSim, visitBelt } from './store/simulation'
import { byId } from './data/bodies'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'

const Scene=lazy(()=>import('./components/solar-system/Scene'))
class Boundary extends Component<{children:ReactNode}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){change({fallback:true})}
  render(){return this.state.failed?null:this.props.children}
}
function App(){
  const {fallback,ready,progress}=useSim()
  return <main>
    {!fallback&&<Boundary><Suspense fallback={null}><Scene/></Suspense></Boundary>}
    <Interface/>
    {!fallback&&<div className={'intro '+(ready?'done':'')}>
      <img src="/mark.svg" width="66" alt=""/>SOLARIS
      <progress value={progress} max="100"/>
      <small>Loading solar system · {progress}%</small>
    </div>}
  </main>
}
function supportsWebGL(){
  if(!window.WebGL2RenderingContext) return false
  const context=document.createElement('canvas').getContext('webgl2')
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return Boolean(context)
}
const query=new URLSearchParams(location.search)
const body=query.get('body')
const date=query.get('date')
const noon=Date.parse(date+'T12:00:00Z')
if (!supportsWebGL()) change({fallback:true})
else if(query.get('view')==='belt')visitBelt()
else if(body&&Object.hasOwn(byId,body)){
  if(date&&Number.isFinite(noon)&&new Date(noon).toISOString().slice(0,10)===date)showDate((noon-epoch)/dayMs,body)
  else select(body)
}
createRoot(document.getElementById('root')!).render(<App/>)
