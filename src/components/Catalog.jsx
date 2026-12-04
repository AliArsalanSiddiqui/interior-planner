import { useEffect, useMemo, useState } from 'react'
import { CATALOG, CATEGORIES } from '../lib/furniture'
import { formatSize } from '../lib/units'
import { cachedCatalogThumb, renderCatalogThumbs } from '../lib/thumbs'
import { useDesign } from '../store/useDesign'
import Icon from './Icon'

// Real rendered previews of every piece (drawn once from the same 3D models used in the room).
function useCatalogThumbs() {
  const [thumbs, setThumbs] = useState(() => Object.fromEntries(CATALOG.map((c) => [c.type, cachedCatalogThumb(c.type)]).filter(([, v]) => v)))
  useEffect(() => {
    let alive = true
    renderCatalogThumbs((type, url) => { if (alive) setThumbs((m) => (m[type] === url ? m : { ...m, [type]: url })) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return thumbs
}

export default function Catalog({ units, onAdded }) {
  const addItem = useDesign((s) => s.addItem)
  const thumbs = useCatalogThumbs()
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const list = useMemo(
    () => CATALOG.filter((c) => (cat === 'All' || c.cat === cat) && c.name.toLowerCase().includes(q.trim().toLowerCase())),
    [cat, q],
  )
  return (
    <div className="catalog-wrap">
      <label className="searchbox"><Icon name="search" size={16} /><input type="search" placeholder="What are you looking for?" aria-label="Search furniture" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="chips" role="group" aria-label="Categories">
        {CATEGORIES.map((c) => (
          <button key={c} className={'chip' + (c === cat ? ' on' : '')} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <ul className="catalog">
        {list.map((c) => (
          <li key={c.type}>
            <button className="catalog-item" onClick={() => { addItem(c.type); onAdded?.() }}
              title={c.small ? `Add ${c.name} (it rests on tables and units)` : c.ceiling ? `Add ${c.name} (hangs from the ceiling)` : c.opening ? `Add ${c.name} (snaps to a wall)` : `Add ${c.name} to the room`}>
              <span className="ci-thumb">
                {thumbs[c.type] ? <img src={thumbs[c.type]} alt="" draggable="false" /> : <span className="ci-loading" aria-hidden="true" />}
              </span>
              <strong>{c.name}</strong>
              <small>{formatSize(c.w, c.d, units)}</small>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="muted nomatch">Nothing matches your search.</li>}
      </ul>
    </div>
  )
}
