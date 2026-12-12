import { CATALOG_BY_TYPE } from '../lib/furniture'
import { formatLength } from '../lib/units'
import { useDesign } from '../store/useDesign'
import UnitField from './UnitField'
import { canShowAr } from '../lib/ar'
import Icon from './Icon'

function Dim({ id, label, value, def, units, onChange, checkpoint }) {
  const min = Math.max(0.02, def * 0.3)
  const max = Math.max(def * 3, 0.5)
  return (
    <div className="dim">
      <UnitField id={id} label={label} kind="item" units={units} valueM={value} min={0.02} max={6} onChange={onChange} onFocus={checkpoint} />
      <input type="range" aria-label={`${label} slider`} min={min} max={max} step={0.01} value={Math.min(max, Math.max(min, value))}
        onPointerDown={checkpoint} onChange={(e) => onChange(+e.target.value)} />
    </div>
  )
}

export default function Inspector({ room, units }) {
  const selectedId = useDesign((s) => s.selectedId)
  const { updateRoom, updateItem, checkpoint, removeItem, duplicateItem, rotateItem, setOpen } = useDesign.getState()
  const item = room.items.find((i) => i.id === selectedId)
  const def = item && CATALOG_BY_TYPE[item.type]
  const deg = item ? Math.round(((item.rot * 180) / Math.PI) % 360 + 360) % 360 : 0

  return (
    <aside className="panel right" aria-label="Properties">
      {item && def ? (
        <section>
          <h2>{item.name}</h2>
          <p className="muted">{formatLength(item.w, units)} wide · {formatLength(item.d, units)} deep · {formatLength(item.h, units)} high</p>
          {item.type === 'curtains' && (
            <div className="field stack"><span>Curtains</span>
              <div className="segmented full" role="group" aria-label="Open or close the curtains">
                <button className={item.open !== false ? 'on' : ''} aria-pressed={item.open !== false} onClick={() => setOpen(item.id, true)}>Open</button>
                <button className={item.open === false ? 'on' : ''} aria-pressed={item.open === false} onClick={() => setOpen(item.id, false)}>Closed</button>
              </div>
              <small className="muted">Closed curtains also block the sunlight coming through the window.</small>
            </div>
          )}
          {item.onId && <p className="rest-note"><Icon name="layers" size={15} />Resting on {room.items.find((o) => o.id === item.onId)?.name || 'a surface'}</p>}
          {!def.opening && (
            <>
              <Dim id="iw" label="Width" value={item.w} def={def.w} units={units} checkpoint={checkpoint} onChange={(v) => updateItem(item.id, { w: v })} />
              <Dim id="id" label="Depth" value={item.d} def={def.d} units={units} checkpoint={checkpoint} onChange={(v) => updateItem(item.id, { d: v })} />
            </>
          )}
          {def.opening && <Dim id="iw" label="Width" value={item.w} def={def.w} units={units} checkpoint={checkpoint} onChange={(v) => updateItem(item.id, { w: v })} />}
          <Dim id="ih" label="Height" value={item.h} def={def.h} units={units} checkpoint={checkpoint} onChange={(v) => updateItem(item.id, { h: v })} />
          {!def.opening && (
            <label className="field stack"><span>Rotation: {deg}°</span>
              <input type="range" min={0} max={355} step={5} value={deg} onPointerDown={checkpoint} onChange={(e) => updateItem(item.id, { rot: (+e.target.value * Math.PI) / 180 })} />
            </label>
          )}
          <label className="field stack"><span>Colour</span>
            <input type="color" value={item.color} onFocus={checkpoint} onChange={(e) => updateItem(item.id, { color: e.target.value })} />
          </label>
          {canShowAr(item) && (
            <button className="btn wide ar-btn" onClick={() => useDesign.getState().setAr(item.id)} title="Preview this piece at real size in your own room, using your phone camera">
              <Icon name="cube" size={17} />See it in your room (AR)
            </button>
          )}
          <div className="row wrap">
            {!def.opening && <button className="btn small" onClick={() => rotateItem(item.id, Math.PI / 2)}><Icon name="rotate" size={15} />Rotate</button>}
            <button className="btn small" onClick={() => duplicateItem(item.id)}><Icon name="copy" size={15} />Duplicate</button>
            <button className="btn small danger" onClick={() => removeItem(item.id)}><Icon name="trash" size={15} />Delete</button>
          </div>
        </section>
      ) : (
        <p className="hint">Click a piece of furniture to edit its size, rotation and colour.</p>
      )}

      <section>
        <h2>Room</h2>
        <label className="field stack"><span>Name</span>
          <input value={room.name} maxLength={40} onFocus={checkpoint} onChange={(e) => updateRoom({ name: e.target.value })} />
        </label>
        <UnitField id="rw" label="Width" kind="room" units={units} valueM={room.width} min={1} max={30} onChange={(v) => updateRoom({ width: v })} onFocus={checkpoint} />
        <UnitField id="rl" label="Length" kind="room" units={units} valueM={room.length} min={1} max={30} onChange={(v) => updateRoom({ length: v })} onFocus={checkpoint} />
        <UnitField id="rh" label="Height" kind="room" units={units} valueM={room.height} min={2} max={6} onChange={(v) => updateRoom({ height: v })} onFocus={checkpoint} />
        <div className="row">
          <label className="field stack"><span>Floor</span><input type="color" value={room.floorColor} onFocus={checkpoint} onChange={(e) => updateRoom({ floorColor: e.target.value })} /></label>
          <label className="field stack"><span>Walls</span><input type="color" value={room.wallColor} onFocus={checkpoint} onChange={(e) => updateRoom({ wallColor: e.target.value })} /></label>
        </div>
      </section>
    </aside>
  )
}
