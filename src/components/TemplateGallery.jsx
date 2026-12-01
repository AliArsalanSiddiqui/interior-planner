import { useEffect, useState } from 'react'
import { buildOpenings, templateSize, templatesFor } from '../lib/templates'
import { renderRoomThumb } from '../lib/thumbs'

const areaText = (w, l, units) => (units === 'metric' ? `${(w * l).toFixed(1)} m²` : `${Math.round(w * l * 10.764)} ft²`)

// Preview image of a room layout (walls with doors and windows, floor), rendered in 3D.
export function RoomThumb({ type, template, width, length, height, palette, className = '' }) {
  const [url, setUrl] = useState(null)
  const key = `${type}-${template.id}-${width}-${length}-${palette?.id || 'none'}`
  useEffect(() => {
    let alive = true
    const tmp = { type, width, length, height, items: [] }
    tmp.items = buildOpenings(tmp, template, palette)
    renderRoomThumb(key, tmp, palette).then((u) => alive && setUrl(u)).catch(() => {})
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={'room-thumb ' + className}>{url ? <img src={url} alt={`Layout preview: ${template.name}`} /> : <span className="ci-loading" aria-hidden="true" />}</div>
}

export default function TemplateGallery({ room, units, palette, onPick, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const list = templatesFor(room.type)
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="tg-title" onClick={onClose}>
      <div className="dialog wide" onClick={(e) => e.stopPropagation()}>
        <div className="row spread nogap">
          <div><h2 id="tg-title">Choose a layout for “{room.name}”</h2><p className="muted small">Pick a room shape with doors and windows already placed. You can still change everything later.</p></div>
          <button className="btn small" onClick={onClose} autoFocus>Close</button>
        </div>
        <ul className="template-grid">
          {list.map((t) => {
            const s = templateSize(room.type, t)
            return (
              <li key={t.id}>
                <button className={'template-card' + (room.layoutId === t.id ? ' on' : '')} aria-pressed={room.layoutId === t.id} onClick={() => onPick(t)}>
                  <RoomThumb type={room.type} template={t} {...s} palette={palette} />
                  <strong>{t.name}</strong>
                  <small>{areaText(s.width, s.length, units)}{room.layoutId === t.id ? ' · selected' : ''}</small>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
