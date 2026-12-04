import { useCallback, useRef, useState } from 'react'
import { useDismiss } from '../hooks'
import Icon from './Icon'
import UnitToggle from './UnitToggle'

// Phone toolbar: everything that does not fit in the top bar lives in this menu.
export default function MoreMenu({ design, readOnly, shared, status, statusText, onName, onUnits, onExport, onShare, onSave, onCopy, onHelp, onTour }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const run = (fn) => () => { close(); fn() }
  return (
    <div className="more-menu" ref={ref}>
      <button className="btn small icon-only" data-tour="save" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label="More: save, share, export, units, help"><Icon name="more" size={20} /></button>
      {open && (
        <div className="more-panel" role="menu">
          {!readOnly && (
            <label className="field stack"><span>Design name</span>
              <input value={design.name} maxLength={60} onChange={(e) => onName(e.target.value)} />
            </label>
          )}
          <div className="field stack"><span>Units</span><UnitToggle units={design.units} onChange={onUnits} /></div>
          <div className="more-list">
            {!readOnly && <button role="menuitem" onClick={run(onSave)}><Icon name="save" size={18} />Save now <small className={'save-status ' + status}>{statusText}</small></button>}
            {!readOnly && <button role="menuitem" onClick={run(onShare)}><Icon name="share" size={18} />Share a link</button>}
            {shared && <button role="menuitem" onClick={run(onCopy)}><Icon name="copy" size={18} />Save a copy to my designs</button>}
            <button role="menuitem" onClick={run(onExport)}><Icon name="download" size={18} />Export a picture</button>
            <button role="menuitem" onClick={run(onHelp)}><Icon name="help" size={18} />Tips and help</button>
            {!readOnly && <button role="menuitem" onClick={run(onTour)}><Icon name="eye" size={18} />Take the quick tour</button>}
          </div>
        </div>
      )}
    </div>
  )
}
