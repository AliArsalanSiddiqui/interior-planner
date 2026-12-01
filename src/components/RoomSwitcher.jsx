import { useEffect, useRef, useState } from 'react'
import { formatSize } from '../lib/units'
import Icon from './Icon'
import RoomImage, { useRoomImages } from './RoomImage'

// Always-visible room switcher in the toolbar: previous / next arrows plus a menu of all rooms.
export default function RoomSwitcher({ rooms, activeId, units, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const images = useRoomImages()
  const idx = rooms.findIndex((r) => r.id === activeId)
  const room = rooms[idx]

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])

  if (!room) return null
  return (
    <div className="room-switcher" data-tour="rooms" ref={ref}>
      <button className="btn small icon-only" onClick={() => onChange(rooms[idx - 1].id)} disabled={idx <= 0} aria-label="Previous room" title="Previous room ( [ )"><Icon name="chevron-left" size={16} /></button>
      <button className="rs-current" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <RoomImage className="rs-img" type={room.type} label={room.name} src={images[room.type]} />
        <span className="rs-name">{room.name}</span>
        <span className="rs-count">{idx + 1} / {rooms.length}</span>
        <Icon name="chevron-down" size={15} />
      </button>
      <button className="btn small icon-only" onClick={() => onChange(rooms[idx + 1].id)} disabled={idx >= rooms.length - 1} aria-label="Next room" title="Next room ( ] )"><Icon name="chevron-right" size={16} /></button>
      {open && (
        <ul className="rs-menu" role="listbox" aria-label="Rooms">
          {rooms.map((r) => (
            <li key={r.id}>
              <button role="option" aria-selected={r.id === activeId} className={r.id === activeId ? 'on' : ''} onClick={() => { onChange(r.id); setOpen(false) }}>
                <RoomImage className="rs-img" type={r.type} label={r.name} src={images[r.type]} />
                <span className="rs-info"><strong>{r.name}</strong><small>{formatSize(r.width, r.length, units)} · {r.items.length} items</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
