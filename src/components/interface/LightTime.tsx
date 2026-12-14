import { useState } from 'react'
import { ArrowUpRight, Check, Link2 } from 'lucide-react'
import { Vector3 } from 'three'
import { AU, byId, type Body } from '../../data/bodies'
import { dayMs, epoch } from '../../store/simulation'
import { earthMarsDelay } from '../../utils/lightTime'
import { pointOnOrbit } from '../../utils/orbits'
import './LightTime.css'

const firstDay = (Date.UTC(2026, 0, 1, 12) - epoch) / dayMs
const lastDay = (Date.UTC(2027, 11, 31, 12) - epoch) / dayMs
const dayLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
const isoDate = (day: number) => new Date(epoch + day * dayMs).toISOString().slice(0, 10)

// Project the same orbits and 3D locations used by the main simulation.
function project({ x, y, z }: Vector3) {
  return { x: 193 + 99 * x / AU, y: 85 + (45 * z - 88 * y) / AU }
}

function orbit(body: Body) {
  const point = new Vector3()
  const path = Array.from({ length: 128 }, (_, i) => {
    const { x, y } = project(pointOnOrbit(body, i / 128, body.distance, point))
    return x.toFixed(2) + ' ' + y.toFixed(2)
  })
  return 'M' + path.join('L') + 'Z'
}
const orbits = [orbit(byId.earth), orbit(byId.mars)]

function Route({ earth, mars }: { earth: Vector3, mars: Vector3 }) {
  const e = project(earth), m = project(mars)
  return <svg className="light-map" viewBox="0 0 360 176" role="img" aria-label="Earth and Mars orbit the Sun. The dashed line shows their separation. Body sizes are enlarged.">
    <defs>
      <radialGradient id="sun-halo">
        <stop stopColor="#ffa452" stopOpacity=".53"/><stop offset="1" stopColor="#ff8119" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="sun-disk">
        <stop stopColor="#fffadd"/><stop offset="1" stopColor="#ffa841"/>
      </radialGradient>
      <radialGradient id="globe-shade" cx="30%" cy="25%" r="78%">
        <stop stopColor="#fff" stopOpacity=".3"/><stop offset=".55" stopOpacity="0"/><stop offset="1" stopOpacity=".75"/>
      </radialGradient>
      <clipPath id="globe-mask"><circle r="9"/></clipPath>
    </defs>
    {orbits.map((path, i) => <path key={i} d={path} stroke="#92a7cf" strokeOpacity=".38" fill="none" strokeWidth="1"/>)}
    <line x1={e.x} y1={e.y} x2={m.x} y2={m.y} stroke="var(--amber)" strokeDasharray="4 3"/>
    <g transform="translate(193 85)">
      <circle r="31" fill="url(#sun-halo)"/><circle r="10" fill="url(#sun-disk)"/>
    </g>
    {[e, m].map(({ x, y }, i) => <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
      <g transform={i ? 'scale(.85)' : undefined} clipPath="url(#globe-mask)">
        <circle r="9" fill={i ? '#e2885f' : '#4c93db'}/>
        <image href={i ? '/textures/dock/mars.webp' : '/textures/dock/earth.webp'} x="-18" y="-9" width="36" height="18"/>
        <circle r="9" fill="url(#globe-shade)"/>
      </g>
      <text textAnchor="middle" dy={y < 85 ? 24 : -16}>{i ? 'Mars' : 'Earth'}</text>
    </g>)}
  </svg>
}

type Props = { onOpen?: (days: number) => void, initialDay?: number }

export function LightTime({ onOpen, initialDay }: Props) {
  const [day, setDay] = useState(() => {
    const today = (Date.now() - epoch) / dayMs
    return Math.min(lastDay, Math.max(firstDay, Math.round(initialDay ?? today)))
  })
  const [draft, setDraft] = useState<string | null>(null)
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState('')
  const { earth, mars, km, seconds } = earthMarsDelay(day)
  const delay = Math.round(seconds)
  const date = isoDate(day)
  const link = new URL('?view=light-time&date=' + date, location.href).href
  function choose(value: number) {
    setDraft(null)
    setDay(value)
    setCopied('')
    setManual('')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(link)
      setManual('')
    } catch {
      setManual(link)
    }
  }
  return <div className="light-time">
    <small>Radio delay</small>
    <h1>Earth to Mars</h1>
    <output aria-live="polite" aria-atomic="true">
      <span><strong>{Math.floor(delay / 60)} min {String(delay % 60).padStart(2, '0')} s</strong> one way</span>
      <span>{(km / 1e6).toFixed(1)} million km</span>
    </output>
    <Route earth={earth} mars={mars}/>
    <div className="light-date">
      <input type="date" aria-label="Simulation date" min={isoDate(firstDay)} max={isoDate(lastDay)}
        required value={draft ?? date} onChange={({ currentTarget }) => {
          if (currentTarget.validity.valid) choose((Date.parse(currentTarget.value + 'T12:00:00Z') - epoch) / dayMs)
          else setDraft(currentTarget.value)
        }}/>
      <span>12:00 UTC</span>
    </div>
    <input type="range" aria-label="Simulation day" aria-valuetext={dayLabel.format(epoch + day * dayMs)}
      min={0} max={lastDay - firstDay} step={1} value={day - firstDay}
      onChange={event => choose(firstDay + event.currentTarget.valueAsNumber)}/>
    <div className="light-endpoints"><span>Jan 2026</span><span>Dec 2027</span></div>
    {draft !== null ? <p role="alert">Choose a date in 2026 or 2027.</p> :
      <p>Radio waves travel at light speed. This estimate uses the distance at noon UTC and ignores motion during transmission.</p>}
    <div className="light-actions">
      {onOpen && <button type="button" disabled={draft !== null} onClick={() => onOpen(day)}>Open in simulation <ArrowUpRight/></button>}
      <button type="button" disabled={draft !== null} aria-live="polite" onClick={copy}>
        {copied === link ? <><Check/> Copied</> : <><Link2/> Copy link</>}
      </button>
    </div>
    {manual === link && <label>Copy this link<input readOnly value={link} onFocus={event => event.target.select()}/></label>}
  </div>
}
