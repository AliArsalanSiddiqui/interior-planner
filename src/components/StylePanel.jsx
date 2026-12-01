import { useState } from 'react'
import { PALETTES, PALETTE_TAGS } from '../lib/palettes'
import { useDesign } from '../store/useDesign'

const SWATCH_KEYS = ['wall', 'floor', 'upholstery', 'wood', 'accent']

export function PaletteCard({ p, active, onPick, compact }) {
  return (
    <button className={'palette-card' + (active ? ' on' : '') + (compact ? ' compact' : '')} aria-pressed={active} onClick={() => onPick(p)}>
      <span className="swatches" aria-hidden="true">
        {SWATCH_KEYS.map((k) => <span key={k} style={{ background: p[k] }} />)}
      </span>
      <strong>{p.name}</strong>
      <small>{p.vibe}</small>
    </button>
  )
}

// Colour themes: one click colours the walls, floor and all furniture so everything matches.
export default function StylePanel({ room }) {
  const applyPalette = useDesign((s) => s.applyPalette)
  const [tag, setTag] = useState('All')
  const [scope, setScope] = useState('room')
  const list = PALETTES.filter((p) => tag === 'All' || p.tag === tag)
  return (
    <div className="style-wrap">
      <p className="muted small">Pick a colour theme. It recolours the walls, floor and furniture so the room looks colour-coded. New furniture you add follows the theme.</p>
      <div className="segmented full" role="group" aria-label="Apply theme to">
        <button className={scope === 'room' ? 'on' : ''} aria-pressed={scope === 'room'} onClick={() => setScope('room')}>This room</button>
        <button className={scope === 'house' ? 'on' : ''} aria-pressed={scope === 'house'} onClick={() => setScope('house')}>Whole house</button>
      </div>
      <div className="chips" role="group" aria-label="Theme moods">
        {PALETTE_TAGS.map((t) => <button key={t} className={'chip' + (t === tag ? ' on' : '')} aria-pressed={t === tag} onClick={() => setTag(t)}>{t}</button>)}
      </div>
      <ul className="palettes">
        {list.map((p) => (
          <li key={p.id}><PaletteCard p={p} active={room.paletteId === p.id} onPick={(pp) => applyPalette(pp.id, scope)} /></li>
        ))}
      </ul>
    </div>
  )
}
