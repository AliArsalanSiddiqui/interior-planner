import { useState } from 'react'

export function HelpDialog({ onClose, onTour }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div className="dialog">
        <h2 id="help-title">Tips and shortcuts</h2>
        <ul className="tips">
          <li><strong>Add furniture:</strong> click a piece in the Furniture list on the left.</li>
          <li><strong>Move it:</strong> drag it across the floor. Doors, windows and wall lights snap to the walls.</li>
          <li><strong>Resize it:</strong> click it, then drag the round handles on its sides (width, depth) and top (height). The bar above it rotates, copies, recolours or deletes it. Click empty space to deselect.</li>
          <li><strong>Stack things:</strong> drag a TV, lamp, laptop, vase or books onto a TV unit, table, desk or shelf.</li>
          <li><strong>Look around:</strong> use <b>3D view</b> (drag to turn the room), <b>Top view</b> or <b>Walk inside</b>. Scroll or use + / − to zoom; keep zooming in to step inside the room.</li>
          <li><strong>Curtains:</strong> select them and press Open / Close in the bar above, or in the Properties panel. Closed curtains block the sunlight.</li>
          <li><strong>AR:</strong> select a piece and press <b>AR</b> (or <b>See it in your room</b>). On a phone it opens your camera so you can place the piece in your real room at its true size. Works in Chrome on Android and Safari on iPhone.</li>
          <li><strong>Colours:</strong> open the Colours tab to recolour walls, floor and furniture together.</li>
          <li><strong>Sunlight &amp; lamps:</strong> shows where the sun shines in through the windows, and turns lamps on.</li>
          <li><strong>Other rooms:</strong> use the room menu at the top (or the [ and ] keys).</li>
          <li><strong>Keyboard:</strong> arrows nudge, R rotates, Delete removes, Ctrl+Z / Ctrl+Y undo and redo, Ctrl+D copies, Esc deselects.</li>
        </ul>
        <div className="row">
          {onTour && <button className="btn" onClick={onTour}>Take the quick tour</button>}
          <button className="btn primary" autoFocus onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

export function ShareDialog({ url, onStop, onClose }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { /* user can copy manually */ }
  }
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div className="dialog">
        <h2 id="share-title">Share this design</h2>
        <p className="muted">Anyone with this link can view (not edit) your design.</p>
        <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Share link" />
        <div className="row">
          <button className="btn primary" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</button>
          <button className="btn danger" onClick={onStop}>Stop sharing</button>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
