import { useEffect, useRef, useState } from 'react'
import { CATALOG_BY_TYPE } from '../lib/furniture'
import { arPlacement, exportItemGLB } from '../lib/ar'
import { formatLength } from '../lib/units'
import Icon from './Icon'

// "See it in your room": the selected piece at real size, which you can turn around here and place in your own
// room through your phone camera (Chrome on Android, Safari on iPhone).
export default function ArDialog({ item, units, onClose }) {
  const def = CATALOG_BY_TYPE[item.type]
  const [state, setState] = useState({ status: 'loading', url: null, message: '' })
  const [canAr, setCanAr] = useState(null)
  const viewer = useRef(null)
  const placement = arPlacement(item)

  useEffect(() => {
    let alive = true
    let url = null
    Promise.all([import('@google/model-viewer'), exportItemGLB(item)])
      .then(([, blob]) => {
        if (!alive) return
        url = URL.createObjectURL(blob)
        setState({ status: 'ready', url, message: '' })
      })
      .catch((e) => alive && setState({ status: 'error', url: null, message: e.message || 'Could not build the 3D model.' }))
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, []) // eslint-disable-line

  useEffect(() => {
    const el = viewer.current
    if (!el) return
    const check = () => setCanAr(Boolean(el.canActivateAR))
    el.addEventListener('load', check)
    el.addEventListener('ar-status', check)
    return () => { el.removeEventListener('load', check); el.removeEventListener('ar-status', check) }
  }, [state.status])

  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [onClose])

  const sizeText = `${formatLength(item.w, units)} wide × ${formatLength(item.d, units)} deep × ${formatLength(item.h, units)} high`
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ar-title" onClick={onClose}>
      <div className="dialog ar-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="row spread nogap">
          <div><h2 id="ar-title">See it in your room</h2><p className="muted small">{item.name} · {sizeText}</p></div>
          <button className="btn small icon-only" onClick={onClose} aria-label="Close" autoFocus><Icon name="x" size={17} /></button>
        </div>

        <div className="ar-stage">
          {state.status === 'loading' && <p className="muted ar-wait" role="status"><span className="ci-loading" aria-hidden="true" /> Building the 3D model…</p>}
          {state.status === 'error' && <p className="error" role="alert">{state.message}</p>}
          {state.status === 'ready' && (
            <model-viewer
              ref={viewer}
              src={state.url}
              alt={`3D model of ${item.name}`}
              ar=""
              ar-modes="webxr quick-look"
              ar-scale="fixed"
              ar-placement={placement}
              camera-controls=""
              touch-action="pan-y"
              shadow-intensity="1"
              exposure="1"
              environment-image="neutral"
            >
              <button slot="ar-button" className="btn primary ar-start"><Icon name="cube" size={18} />View in your room</button>
            </model-viewer>
          )}
        </div>

        {state.status === 'ready' && canAr === false && (
          <p className="notice" role="note">
            AR is not available on this device or browser. On your phone, open this page in <b>Chrome (Android)</b> or <b>Safari (iPhone)</b> to place the {def?.name.toLowerCase() || 'piece'} in your room. You can still turn the model here to check its shape and colour.
          </p>
        )}
        <ol className="ar-steps">
          <li>Press <b>View in your room</b> on your phone.</li>
          <li>Point the camera at the {placement === 'wall' ? 'wall' : 'floor'} and move the phone slowly until it finds the surface.</li>
          <li>Tap to place it at its real size. Drag to move it, twist with two fingers to turn it.</li>
        </ol>
        {state.url && <a className="muted small" href={state.url} download={`${item.name}.glb`}>Download the 3D model (.glb)</a>}
      </div>
    </div>
  )
}
