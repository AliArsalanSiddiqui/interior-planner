import { useCallback, useRef, useState } from 'react'
import { fmtTime, sunState } from '../lib/sun'
import { useDismiss } from '../hooks'
import { useDesign } from '../store/useDesign'
import Icon from './Icon'

// What the user picks: which compass direction the TOP wall of the room faces.
// Stored as sun.north = the angle (clockwise from the top of the plan) at which true north lies.
const TOP_FACES = [['North', 0], ['East', 270], ['South', 180], ['West', 90]]
const PRESETS = [['Morning', 8], ['Midday', 13], ['Afternoon', 16], ['Evening', 19]]
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

// Small plan of the room with a compass and the sun, so the settings make sense at a glance.
function SunDiagram({ sun }) {
  const st = sunState(sun)
  const cx = 70
  const cy = 70
  const R = 56
  const a = (deg, r) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)]
  const len = Math.hypot(st.dir[0], st.dir[2]) || 1
  const sx = cx + (st.dir[0] / len) * R
  const sy = cy + (st.dir[2] / len) * R
  return (
    <svg className="sun-diagram" viewBox="-10 -10 160 160" role="img" aria-label="Plan of the room showing north and where the sun is">
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#d9c9ae" strokeDasharray="3 4" />
      <rect x={cx - 24} y={cy - 30} width="48" height="60" rx="3" fill="#efe4d3" stroke="#a67c52" strokeWidth="2" />
      <line x1={cx - 12} x2={cx + 12} y1={cy - 30} y2={cy - 30} stroke="#6fa8d6" strokeWidth="4" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="9" fill="#7b6a5b">room</text>
      {[['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, off]) => {
        const [x, y] = a(sun.north + off, R + 11)
        return <text key={l} x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight={l === 'N' ? 700 : 500} fill={l === 'N' ? '#b4532f' : '#7b6a5b'}>{l}</text>
      })}
      {sun.on && <line x1={sx} y1={sy} x2={cx} y2={cy} stroke="#f2b705" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.8" />}
      <g opacity={sun.on ? 1 : 0.3}>
        <circle cx={sx} cy={sy} r="7" fill="#f2b705" stroke="#fff" strokeWidth="1.5" />
      </g>
    </svg>
  )
}

export function SunPanel({ sun, onChange, readOnly }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const st = sunState(sun)
  const az = (90 + (180 * (Math.min(20, Math.max(6, sun.time)) - 6)) / 14) % 360
  const wind = WINDS[Math.round(az / 45) % 8]
  const height = st.elev < 20 ? 'low' : st.elev < 45 ? 'medium height' : 'high'
  const topFaces = (TOP_FACES.find(([, d]) => d === sun.north) || TOP_FACES[2])[0]
  return (
    <div className="sun-ctl" ref={ref}>
      <button className="pill" data-tour="sun" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}
        title="See how sunlight comes through the windows at different times of day, and switch the lamps on">
        <Icon name="sun" size={16} />Sunlight &amp; lamps
      </button>
      {open && (
        <div className="sun-panel" role="dialog" aria-label="Sunlight and lamps">
          <div className="sun-head">
            <div><h2>Sunlight &amp; lamps</h2><p className="muted small">See how daylight comes in through the windows and doors of this room.</p></div>
            <button className="collapse-btn" onClick={close} aria-label="Close">×</button>
          </div>
          <label className="switch-row"><input type="checkbox" checked={sun.on} disabled={readOnly} onChange={(e) => onChange({ on: e.target.checked })} /><span>Show sunlight</span></label>
          <div className="sun-body">
            <SunDiagram sun={sun} />
            <div className="sun-read">
              <b>{fmtTime(sun.time)}</b>
              <span>{sun.on ? `Sun is in the ${wind}, ${height}.` : 'Sunlight is off.'}</span>
            </div>
          </div>
          <div className="field stack"><span>Time of day</span>
            <div className="segmented full" role="group" aria-label="Time of day presets">
              {PRESETS.map(([label, t]) => (
                <button key={label} className={Math.abs(sun.time - t) < 0.01 ? 'on' : ''} disabled={!sun.on || readOnly} onClick={() => onChange({ time: t })}>{label}</button>
              ))}
            </div>
            <input type="range" min={6} max={20} step={0.25} value={sun.time} disabled={!sun.on || readOnly} onChange={(e) => onChange({ time: +e.target.value })} aria-label="Time of day" />
          </div>
          <div className="field stack"><span>The top wall of the room faces</span>
            <div className="segmented full" role="group" aria-label="Direction the top wall faces">
              {TOP_FACES.map(([label, deg]) => (
                <button key={label} className={sun.north === deg ? 'on' : ''} aria-pressed={sun.north === deg} disabled={!sun.on || readOnly} onClick={() => onChange({ north: deg })}>{label}</button>
              ))}
            </div>
            <small className="muted">Currently: {topFaces}. Sunlight only reaches a window on a wall that faces the sun.</small>
          </div>
          <label className="switch-row"><input type="checkbox" checked={sun.lamps} disabled={readOnly} onChange={(e) => onChange({ lamps: e.target.checked })} /><span>Lamps on <small className="muted">(the lamps and ceiling lights you have added)</small></span></label>
        </div>
      )}
    </div>
  )
}

export function ViewBar({ apiRef }) {
  const view = useDesign((s) => s.view)
  const inside = useDesign((s) => s.inside)
  const go = (v) => apiRef.current?.setView(v)
  const items = [
    ['dollhouse', 'cube', '3D view', 'Look at the room from outside. Drag to turn it around.'],
    ['top', 'plan', 'Top view', 'See the room from above, like a floor plan.'],
    ['walk', 'user', 'Walk inside', 'Stand inside the room and look around. Drag to look, W A S D to walk.'],
  ]
  return (
    <div className="view-bar segmented" data-tour="views" role="group" aria-label="Camera view">
      {items.map(([v, icon, label, tip]) => (
        <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} title={tip} onClick={() => go(v)}><Icon name={icon} size={16} />{label}</button>
      ))}
      <span className="sr-only" role="status">{inside ? 'You are inside the room' : ''}</span>
    </div>
  )
}

export function ZoomControls({ apiRef }) {
  return (
    <div className="zoom-ctl" role="group" aria-label="Zoom">
      <button onClick={() => apiRef.current?.zoom(1)} aria-label="Zoom in" title="Zoom in (keep zooming to step inside the room)"><Icon name="plus" size={18} /></button>
      <button onClick={() => apiRef.current?.zoom(-1)} aria-label="Zoom out" title="Zoom out"><Icon name="minus" size={18} /></button>
      <button onClick={() => apiRef.current?.reset()} aria-label="Reset view" title="Reset the view"><Icon name="reset" size={17} /></button>
    </div>
  )
}
