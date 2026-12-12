import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { getApi, sharedApi } from '../lib/api'
import { findOverlaps } from '../lib/layout'
import { formatSize } from '../lib/units'
import { useDesign } from '../store/useDesign'
import Scene from '../components/Scene'
import Catalog from '../components/Catalog'
import StylePanel from '../components/StylePanel'
import Inspector from '../components/Inspector'
import RoomSwitcher from '../components/RoomSwitcher'
import UnitToggle from '../components/UnitToggle'
import { SunPanel, ViewBar, ZoomControls } from '../components/StageControls'
import { HelpDialog, ShareDialog } from '../components/Dialogs'
import Icon from '../components/Icon'
import Tour from '../components/Tour'
import MoreMenu from '../components/MoreMenu'
import ArDialog from '../components/ArDialog'
import { useMediaQuery } from '../hooks'
import { CATALOG_BY_TYPE } from '../lib/furniture'

async function makeThumbnail(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = 360
      c.height = Math.round((360 * img.height) / img.width) || 220
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.7))
    }
    img.onerror = () => resolve(null)
    img.src = dataUrl
  })
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

const TOUR = [
  { selector: '[data-tour="panel"]', place: 'right', title: 'Add furniture', text: 'Browse furniture here and click a piece to put it in the room. Use the search box or the category buttons to find things quickly.' },
  { selector: '[data-tour="stage"]', place: 'inside', title: 'Arrange it', text: 'Drag a piece to move it. Click it to select: round handles let you stretch it, and a small bar above it rotates, copies, recolours or deletes it. Click empty space to deselect.' },
  { selector: '[data-tour="rooms"]', place: 'below', title: 'Switch rooms', text: 'Your house has several rooms. Use the arrows or the menu to move between them.' },
  { selector: '[data-tour="colours-tab"]', place: 'below', title: 'Colour themes', text: 'Pick a theme and the walls, floor and furniture are all recoloured to match. You can apply it to one room or the whole house.' },
  { selector: '[data-tour="views"]', place: 'above', title: 'Change your view', text: '3D view: look at the room from outside. Top view: a floor plan. Walk inside: stand in the room. Scroll or press + to zoom, and keep zooming to step inside.' },
  { selector: '[data-tour="sun"]', place: 'below', title: 'Sunlight and lamps', text: 'See how daylight comes in through the windows at different times of day, and switch the lamps on to see your lighting at night.' },
  { selector: '[data-tour="save"]', place: 'below', title: 'Save and share', text: 'Your changes save automatically. Use Share to get a link for someone else, or Export to download a picture of the room.' },
  { selector: '[data-tour="help"]', place: 'below', title: 'Need this again?', text: 'Click the ? button any time for tips and keyboard shortcuts, or to take this tour again.' },
]

export default function Designer({ shared = false }) {
  const { id, shareId } = useParams()
  const [params] = useSearchParams()
  const readOnly = shared || params.get('view') === '1'
  const { user, authed } = useAuth()
  const nav = useNavigate()
  const captureRef = useRef(null)
  const apiRef = useRef(null)

  const design = useDesign((s) => s.design)
  const activeRoomId = useDesign((s) => s.activeRoomId)
  const dirty = useDesign((s) => s.dirty)
  const view = useDesign((s) => s.view)
  const canUndo = useDesign((s) => s.past.length > 0)
  const canRedo = useDesign((s) => s.future.length > 0)
  const selectedId = useDesign((s) => s.selectedId)
  const arItemId = useDesign((s) => s.arItemId)
  const isMobile = useMediaQuery('(max-width: 900px)')
  const [sheet, setSheet] = useState(null) // phone layout: which bottom sheet is open
  const st = useDesign.getState

  const [error, setError] = useState('')
  const [status, setStatus] = useState('saved')
  const [showHelp, setShowHelp] = useState(false)
  const [showTour, setShowTour] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [toast, setToast] = useState('')
  const [tab, setTab] = useState('furniture')
  const [leftOpen, setLeftOpen] = useState(true)
  const [leftW, setLeftW] = useState(() => clamp(Number(localStorage.getItem('planner:leftW')) || 340, 260, 640))

  useEffect(() => { localStorage.setItem('planner:leftW', String(leftW)) }, [leftW])

  // ----- load -----
  useEffect(() => {
    let cancelled = false
    const run = shared ? sharedApi().getShared(shareId) : getApi(user).get(id)
    run.then((rec) => { if (!cancelled) { st().load(rec); setError('') } }).catch((e) => !cancelled && setError(e.message))
    return () => { cancelled = true; useDesign.setState({ design: null }) }
  }, [id, shareId, shared, user]) // eslint-disable-line

  // first visit: a short guided tour instead of a wall of text
  const ready = Boolean(design)
  useEffect(() => {
    if (!ready || readOnly || localStorage.getItem('planner:tour-seen')) return
    const t = setTimeout(() => setShowTour(true), 700)
    return () => clearTimeout(t)
  }, [ready, readOnly])
  const endTour = () => { localStorage.setItem('planner:tour-seen', '1'); setShowTour(false) }

  // ----- save -----
  const save = useCallback(async (withThumb = true) => {
    if (readOnly || !st().design) return
    setStatus('saving')
    try {
      let thumbnail
      if (withThumb && captureRef.current && st().view !== 'walk') thumbnail = await makeThumbnail(captureRef.current())
      await getApi(user).save(st().design.id, { ...st().toRecord(), thumbnail })
      st().markSaved()
      setStatus('saved')
    } catch (e) {
      setStatus('error')
      setToast('Could not save: ' + e.message)
    }
  }, [readOnly, user]) // eslint-disable-line

  useEffect(() => {
    if (!dirty || readOnly) return
    setStatus('unsaved')
    const t = setTimeout(() => save(true), 1800)
    return () => clearTimeout(t)
  }, [design, dirty, readOnly, save])

  // ----- keyboard shortcuts -----
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const s = st()
      if (!s.design) return
      const key = e.key.toLowerCase()
      if (key === '[' || key === ']') {
        const rooms = s.design.rooms
        const i = rooms.findIndex((r) => r.id === s.activeRoomId)
        const n = rooms[i + (key === ']' ? 1 : -1)]
        if (n) s.setActive(n.id)
        return
      }
      if (key === 'escape') {
        if (s.selectedId) s.select(null)
        else if (s.view === 'walk') apiRef.current?.setView('dollhouse')
        return
      }
      if (readOnly) return
      if ((e.ctrlKey || e.metaKey) && key === 'z') { e.preventDefault(); e.shiftKey ? s.redo() : s.undo(); return }
      if ((e.ctrlKey || e.metaKey) && key === 'y') { e.preventDefault(); s.redo(); return }
      if ((e.ctrlKey || e.metaKey) && key === 'd' && s.selectedId) { e.preventDefault(); s.duplicateItem(s.selectedId); return }
      if (!s.selectedId) return
      const room = s.design.rooms.find((r) => r.id === s.activeRoomId)
      const it = room?.items.find((i) => i.id === s.selectedId)
      if (!it) return
      if (key === 'delete' || key === 'backspace') { e.preventDefault(); s.removeItem(it.id) }
      else if (key === 'r') s.rotateItem(it.id, e.shiftKey ? -Math.PI / 2 : Math.PI / 2)
      else if (key.startsWith('arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 0.25 : 0.05
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0
        const dz = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0
        s.checkpoint()
        s.moveLive(it.id, it.x + dx, it.z + dz)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [readOnly]) // eslint-disable-line

  // ----- actions -----
  const exportPng = () => {
    if (!captureRef.current) return
    const a = document.createElement('a')
    a.href = captureRef.current()
    a.download = `${design.name} - ${room.name}.png`.replace(/[\\/:*?"<>|]/g, '')
    a.click()
  }
  const share = async () => {
    try {
      await save(true)
      const sid = await getApi(user).share(design.id)
      st().setShared(true, sid)
      setShareUrl(`${window.location.origin}/shared/${sid}`)
    } catch (e) { setToast(e.message) }
  }
  const stopSharing = async () => {
    try { await getApi(user).unshare(design.id); st().setShared(false); setShareUrl(''); setToast('Sharing turned off.') } catch (e) { setToast(e.message) }
  }
  const saveCopy = async () => {
    if (!authed) return nav('/login')
    try {
      const rec = st().toRecord()
      const d = await getApi(user).create({ name: `${rec.name} (copy)`, data: rec.data })
      nav(`/design/${d.id}`)
    } catch (e) { setToast(e.message) }
  }

  // drag the divider to resize the furniture panel
  const startResize = (e) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = leftW
    const move = (ev) => setLeftW(clamp(startW + ev.clientX - startX, 260, 640))
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.classList.remove('resizing') }
    document.body.classList.add('resizing')
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const resizeKey = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setLeftW((w) => clamp(w - 24, 260, 640)) }
    if (e.key === 'ArrowRight') { e.preventDefault(); setLeftW((w) => clamp(w + 24, 260, 640)) }
  }

  const room = design?.rooms.find((r) => r.id === activeRoomId)
  const arItem = room?.items.find((i) => i.id === arItemId)
  const furnitureCount = room ? room.items.filter((i) => !CATALOG_BY_TYPE[i.type]?.hole).length : 0
  const overlapCount = useMemo(() => (room ? findOverlaps(room.items).size : 0), [room])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t) }, [toast])

  if (error) return (
    <main className="center-note"><p className="error" role="alert">{error}</p><Link className="btn" to="/">Back to my designs</Link></main>
  )
  if (!design || !room) return <p className="center-note" role="status">Loading design…</p>

  const statusText = { saved: 'All changes saved', saving: 'Saving…', unsaved: 'Unsaved changes', error: 'Save failed' }[status]
  const showLeft = !readOnly && leftOpen

  if (isMobile) {
    const titles = { furniture: 'Furniture', colours: 'Colours', edit: 'Edit' }
    const toggle = (name) => setSheet((cur) => (cur === name ? null : name))
    return (
      <div className="designer mobile">
        <header className="toolbar m-toolbar">
          <Link className="btn ghost small icon-only" to="/" aria-label={shared ? 'Home' : 'Back to my designs'}><Icon name="back" size={18} /></Link>
          <RoomSwitcher rooms={design.rooms} activeId={activeRoomId} units={design.units} onChange={(rid) => st().setActive(rid)} />
          {!readOnly && (
            <div className="btn-group" role="group" aria-label="History">
              <button className="btn small icon-only" onClick={() => st().undo()} disabled={!canUndo} aria-label="Undo"><Icon name="undo" size={17} /></button>
              <button className="btn small icon-only" onClick={() => st().redo()} disabled={!canRedo} aria-label="Redo"><Icon name="redo" size={17} /></button>
            </div>
          )}
          <MoreMenu design={design} readOnly={readOnly} shared={shared} status={status} statusText={statusText}
            onName={(n) => st().setName(n)} onUnits={(u) => st().setUnits(u)} onExport={exportPng} onShare={share}
            onSave={() => save(true)} onCopy={saveCopy} onHelp={() => setShowHelp(true)} onTour={() => setShowTour(true)} />
        </header>

        <section className="stage" data-tour="stage" aria-label="Room view">
          <Scene room={room} readOnly={readOnly} captureRef={captureRef} apiRef={apiRef} sun={design.sun} />
          <div className="stage-tl"><SunPanel sun={design.sun} onChange={(p) => st().setSun(p)} readOnly={readOnly} /></div>
          {!readOnly && furnitureCount === 0 && !sheet && (
            <div className="empty-hint" role="note">
              <strong>This room is empty</strong>
              <p>Tap <b>Furniture</b> at the bottom, then tap a piece to put it in the room.</p>
              <button className="btn small primary" onClick={() => setSheet('furniture')}>Open furniture</button>
            </div>
          )}
          <ZoomControls apiRef={apiRef} />
          <ViewBar apiRef={apiRef} />
          <div className={'stage-info' + (view === 'walk' ? ' walk' : '')} role="status">
            <span>{room.name}: {formatSize(room.width, room.length, design.units)}</span>
            {overlapCount > 0 && <span className="warn"><Icon name="alert" size={15} />{overlapCount} items overlap</span>}
            {view === 'walk' && <span className="muted">Drag to look · + / − to walk</span>}
          </div>
        </section>

        {sheet && !readOnly && (
          <section className="sheet" aria-label={titles[sheet]}>
            <div className="sheet-head">
              <strong>{titles[sheet]}</strong>
              <button className="collapse-btn" onClick={() => setSheet(null)} aria-label="Close panel"><Icon name="x" size={18} /></button>
            </div>
            <div className="sheet-body">
              {sheet === 'furniture' && <Catalog units={design.units} onAdded={() => setSheet(null)} />}
              {sheet === 'colours' && <StylePanel room={room} />}
              {sheet === 'edit' && <Inspector room={room} units={design.units} />}
            </div>
          </section>
        )}

        {!readOnly && (
          <nav className="bottom-bar" aria-label="Tools">
            <button data-tour="panel" className={sheet === 'furniture' ? 'on' : ''} aria-pressed={sheet === 'furniture'} onClick={() => toggle('furniture')}><Icon name="sofa" size={20} /><span>Furniture</span></button>
            <button data-tour="colours-tab" className={sheet === 'colours' ? 'on' : ''} aria-pressed={sheet === 'colours'} onClick={() => toggle('colours')}><Icon name="palette" size={20} /><span>Colours</span></button>
            <button className={sheet === 'edit' ? 'on' : ''} aria-pressed={sheet === 'edit'} onClick={() => toggle('edit')}>
              <Icon name="sliders" size={20} /><span>Edit{selectedId ? ' piece' : ' room'}</span>{selectedId && <i className="dot" aria-hidden="true" />}
            </button>
          </nav>
        )}

        {showHelp && <HelpDialog onClose={() => setShowHelp(false)} onTour={() => { setShowHelp(false); setShowTour(true) }} />}
        {arItem && <ArDialog item={arItem} units={design.units} onClose={() => st().setAr(null)} />}
        {showTour && <Tour steps={TOUR} onClose={endTour} />}
        {shareUrl && <ShareDialog url={shareUrl} onStop={stopSharing} onClose={() => setShareUrl('')} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    )
  }

  return (
    <div className="designer">
      <header className="toolbar">
        <Link className="btn ghost small" to="/"><Icon name="back" size={16} />{shared ? 'Home' : 'My designs'}</Link>
        {readOnly ? <h1 className="design-title">{design.name}</h1> : (
          <input className="design-name" aria-label="Design name" value={design.name} maxLength={60} onChange={(e) => st().setName(e.target.value)} />
        )}
        <RoomSwitcher rooms={design.rooms} activeId={activeRoomId} units={design.units} onChange={(rid) => st().setActive(rid)} />
        <div className="toolbar-group">
          {!readOnly && (
            <div className="btn-group" role="group" aria-label="History">
              <button className="btn small" onClick={() => st().undo()} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo"><Icon name="undo" size={16} /></button>
              <button className="btn small" onClick={() => st().redo()} disabled={!canRedo} title="Redo (Ctrl+Y)" aria-label="Redo"><Icon name="redo" size={16} /></button>
            </div>
          )}
          <UnitToggle units={design.units} onChange={(u) => st().setUnits(u)} />
          <div className="toolbar-actions" data-tour="save">
            <button className="btn small" onClick={exportPng} title="Download a picture of this room"><Icon name="download" size={16} />Export</button>
            {!readOnly && <button className="btn small" onClick={share} title="Get a link you can send to someone"><Icon name="share" size={16} />Share</button>}
            {!readOnly && <button className="btn small primary" onClick={() => save(true)} title="Save now (changes also save automatically)"><Icon name="save" size={16} />Save</button>}
            {!readOnly && <span className={'save-status ' + status} role="status">{statusText}</span>}
          </div>
          {shared && <button className="btn small primary" onClick={saveCopy}><Icon name="copy" size={16} />Save a copy</button>}
          <button className="btn small icon-only" data-tour="help" onClick={() => setShowHelp(true)} aria-label="Help and tips" title="Help, tips and shortcuts"><Icon name="help" size={17} /></button>
        </div>
      </header>

      <div className={'workspace' + (readOnly ? ' no-left' : showLeft ? '' : ' left-closed')} style={{ '--left-w': `${leftW}px` }}>
        {showLeft && (
          <>
            <aside className="panel left" data-tour="panel" aria-label="Furniture and colours">
              <div className="tabs-row" role="tablist" aria-label="Panel">
                <button role="tab" aria-selected={tab === 'furniture'} className={tab === 'furniture' ? 'on' : ''} onClick={() => setTab('furniture')}><Icon name="sofa" size={16} />Furniture</button>
                <button role="tab" data-tour="colours-tab" aria-selected={tab === 'styles'} className={tab === 'styles' ? 'on' : ''} onClick={() => setTab('styles')}><Icon name="palette" size={16} />Colours</button>
                <button className="collapse-btn" onClick={() => setLeftOpen(false)} aria-label="Hide panel" title="Hide panel"><Icon name="chevron-left" size={16} /></button>
              </div>
              {tab === 'furniture' ? <Catalog units={design.units} /> : <StylePanel room={room} />}
            </aside>
            <div className="resizer" role="separator" aria-orientation="vertical" aria-label="Resize furniture panel" aria-valuenow={leftW} aria-valuemin={260} aria-valuemax={640}
              tabIndex={0} onPointerDown={startResize} onKeyDown={resizeKey} />
          </>
        )}
        <section className="stage" data-tour="stage" aria-label="Room view">
          <Scene room={room} readOnly={readOnly} captureRef={captureRef} apiRef={apiRef} sun={design.sun} />
          <div className="stage-tl">
            {!readOnly && !leftOpen && <button className="pill" onClick={() => setLeftOpen(true)}><Icon name="panel" size={16} />Furniture</button>}
            <SunPanel sun={design.sun} onChange={(p) => st().setSun(p)} readOnly={readOnly} />
          </div>
          {!readOnly && furnitureCount === 0 && (
            <div className="empty-hint" role="note">
              <strong>This room is empty</strong>
              <p>{leftOpen ? 'Pick a piece of furniture from the list on the left and it will appear here. Then drag it into place.' : 'Open the furniture list to start adding pieces.'}</p>
              <div className="row wrap">
                {!leftOpen && <button className="btn small primary" onClick={() => setLeftOpen(true)}>Open furniture list</button>}
                <button className="btn small" onClick={() => setShowTour(true)}>Show me around</button>
              </div>
            </div>
          )}
          <ZoomControls apiRef={apiRef} />
          <ViewBar apiRef={apiRef} />
          <div className="stage-info" role="status">
            <span>{room.name}: {formatSize(room.width, room.length, design.units)}</span>
            {overlapCount > 0 && <span className="warn"><Icon name="alert" size={15} />{overlapCount} items overlap. Move one apart.</span>}
            {view === 'walk' && <span className="muted">Drag to look · scroll or W A S D to walk · Esc to leave</span>}
          </div>
        </section>
        {!readOnly ? <Inspector room={room} units={design.units} /> : (
          <aside className="panel right"><h2>{room.name}</h2><p className="muted">View only. Drag to rotate, scroll to zoom.</p></aside>
        )}
      </div>

      {showHelp && <HelpDialog onClose={() => setShowHelp(false)} onTour={() => { setShowHelp(false); setShowTour(true) }} />}
      {arItem && <ArDialog item={arItem} units={design.units} onClose={() => st().setAr(null)} />}
      {showTour && <Tour steps={TOUR} onClose={endTour} />}
      {shareUrl && <ShareDialog url={shareUrl} onStop={stopSharing} onClose={() => setShareUrl('')} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
