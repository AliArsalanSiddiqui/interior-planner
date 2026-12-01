import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { getApi } from '../lib/api'
import { ROOM_TYPES, roomsFromCounts } from '../lib/rooms'
import { PALETTES, applyPaletteToRoom, paletteById } from '../lib/palettes'
import { SUN_DEFAULT } from '../lib/sun'
import { buildOpenings, defaultTemplate, templateSize, templatesFor } from '../lib/templates'
import AppHeader from '../components/AppHeader'
import UnitField from '../components/UnitField'
import UnitToggle from '../components/UnitToggle'
import Icon from '../components/Icon'
import TemplateGallery, { RoomThumb } from '../components/TemplateGallery'
import { PaletteCard } from '../components/StylePanel'
import RoomImage, { useRoomImages } from '../components/RoomImage'

export default function HouseSetup() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [step, setStep] = useState(1)
  const [counts, setCounts] = useState({ bedroom: 1, living: 1, kitchen: 1, bathroom: 1 })
  const [rooms, setRooms] = useState([])
  const [units, setUnits] = useState('metric')
  const [name, setName] = useState('My house')
  const [paletteId, setPaletteId] = useState('warm-neutrals')
  const [galleryId, setGalleryId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const roomImages = useRoomImages()

  const palette = paletteById(paletteId)
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const bump = (type, d) => setCounts((c) => ({ ...c, [type]: Math.max(0, Math.min(8, (c[type] || 0) + d)) }))
  const patch = (id, p) => setRooms((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const templateOf = (r) => templatesFor(r.type).find((t) => t.id === r.layoutId) || defaultTemplate(r.type)

  const next = () => {
    setRooms(roomsFromCounts(counts).map((r) => {
      const t = defaultTemplate(r.type)
      return { ...r, layoutId: t.id, ...templateSize(r.type, t) }
    }))
    setStep(2)
  }
  const pickTemplate = (room, t) => {
    patch(room.id, { layoutId: t.id, ...templateSize(room.type, t) })
    setGalleryId(null)
  }
  const create = async () => {
    setBusy(true); setError('')
    try {
      const finished = rooms.map((r) => {
        const base = { ...r, items: [] }
        return applyPaletteToRoom({ ...base, items: buildOpenings(base, templateOf(r), palette) }, palette)
      })
      const d = await getApi(user).create({ name: name.trim() || 'My house', data: { units, rooms: finished, sun: SUN_DEFAULT } })
      nav(`/design/${d.id}`)
    } catch (e) { setError(e.message); setBusy(false) }
  }
  const galleryRoom = rooms.find((r) => r.id === galleryId)

  return (
    <>
      <AppHeader />
      <main className="page narrow">
        <ol className="steps" aria-label="Progress">
          <li className={step === 1 ? 'on' : 'done'}><b>1</b> Choose rooms</li>
          <li className={step === 2 ? 'on' : ''}><b>2</b> Layout and colours</li>
          <li><b>3</b> Design</li>
        </ol>

        {step === 1 && (
          <>
            <h1>Which rooms does your house have?</h1>
            <p className="muted">Pick each room type and how many of it. You can choose the layouts next.</p>
            <ul className="room-grid">
              {ROOM_TYPES.map((r) => (
                <li key={r.type} className={'room-card' + (counts[r.type] ? ' picked' : '')}>
                  <RoomImage type={r.type} label={r.label} src={roomImages[r.type]} />
                  <strong>{r.label}</strong>
                  <div className="counter" role="group" aria-label={`Number of ${r.label.toLowerCase()}s`}>
                    <button className="btn small" onClick={() => bump(r.type, -1)} aria-label={`Remove one ${r.label}`} disabled={!counts[r.type]}>−</button>
                    <output aria-live="polite">{counts[r.type] || 0}</output>
                    <button className="btn small" onClick={() => bump(r.type, 1)} aria-label={`Add one ${r.label}`}>+</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="bar">
              <span>{total} room{total === 1 ? '' : 's'} selected</span>
              <button className="btn primary" disabled={!total} onClick={next}>Next: layouts and colours</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1>Pick a layout and a colour theme</h1>
            <p className="muted">Choose a starting layout for each room (doors and windows included), and one colour theme for the whole house. You can change both later.</p>

            <section aria-labelledby="theme-h" className="setup-section">
              <h2 id="theme-h">Colour theme</h2>
              <ul className="palette-row">
                {PALETTES.map((p) => <li key={p.id}><PaletteCard p={p} compact active={paletteId === p.id} onPick={(pp) => setPaletteId(pp.id)} /></li>)}
              </ul>
            </section>

            <section aria-labelledby="rooms-h" className="setup-section">
              <div className="row spread nogap"><h2 id="rooms-h">Rooms</h2><UnitToggle units={units} onChange={setUnits} /></div>
              <ul className="setup-list">
                {rooms.map((r) => {
                  const t = templateOf(r)
                  return (
                    <li key={r.id} className="setup-room">
                      <button className="layout-btn" onClick={() => setGalleryId(r.id)} aria-label={`Change layout of ${r.name}. Current: ${t.name}`}>
                        <RoomThumb type={r.type} template={t} width={r.width} length={r.length} height={r.height} palette={palette} />
                        <span><Icon name="layers" size={14} /> {t.name}</span>
                      </button>
                      <div className="setup-fields">
                        <label className="field grow"><span>Room name</span>
                          <input value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} maxLength={40} />
                        </label>
                        <div className="row wrap">
                          <UnitField id={`w-${r.id}`} label="Width" kind="room" units={units} valueM={r.width} min={1} max={30} onChange={(v) => patch(r.id, { width: v })} />
                          <UnitField id={`l-${r.id}`} label="Length" kind="room" units={units} valueM={r.length} min={1} max={30} onChange={(v) => patch(r.id, { length: v })} />
                          <UnitField id={`h-${r.id}`} label="Height" kind="room" units={units} valueM={r.height} min={2} max={6} onChange={(v) => patch(r.id, { height: v })} />
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>

            <label className="field inline"><span>Design name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="bar">
              <button className="btn" onClick={() => setStep(1)}>Back</button>
              <button className="btn primary" onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Start designing'}</button>
            </div>
          </>
        )}
      </main>
      {galleryRoom && <TemplateGallery room={galleryRoom} units={units} palette={palette} onPick={(t) => pickTemplate(galleryRoom, t)} onClose={() => setGalleryId(null)} />}
    </>
  )
}
