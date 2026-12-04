import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'


// A short guided tour: dims the page, highlights one control at a time and explains it in plain words.
export default function Tour({ steps, onClose }) {
  const list = useMemo(() => steps.filter((s) => document.querySelector(s.selector)), [steps])
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const [cardH, setCardH] = useState(200)
  const cardRef = useRef(null)
  const step = list[i]
  // use the card's real height so it never covers the control it explains
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight
    if (h && h !== cardH) setCardH(h)
  })

  useLayoutEffect(() => {
    if (!step) return
    const update = () => {
      const el = document.querySelector(step.selector)
      if (!el) return
      const r = el.getBoundingClientRect()
      setRect({ x: r.left, y: r.top, w: r.width, h: r.height })
    }
    update()
    window.addEventListener('resize', update)
    const t = setInterval(update, 400)
    return () => { window.removeEventListener('resize', update); clearInterval(t) }
  }, [step])

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((n) => Math.min(list.length - 1, n + 1))
      if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [list.length, onClose])

  if (!step || !rect) return null
  const vw = window.innerWidth
  const vh = window.innerHeight
  const CARD_W = Math.min(340, vw - 20)
  const pad = 12
  let left
  let top
  let place = step.place || 'below'
  // on narrow screens or near the edges, pick a side where the card actually fits
  if (place === 'right' && rect.x + rect.w + pad + CARD_W > vw) place = rect.y > vh / 2 ? 'above' : 'below'
  if (place === 'below' && rect.y + rect.h + pad + cardH > vh) place = 'above'
  if (place === 'right') { left = rect.x + rect.w + pad; top = rect.y + 8 }
  else if (place === 'above') { left = rect.x + rect.w / 2 - CARD_W / 2; top = rect.y - cardH - pad }
  else if (place === 'inside') { left = rect.x + rect.w / 2 - CARD_W / 2; top = rect.y + rect.h / 2 - cardH / 2 }
  else { left = rect.x; top = rect.y + rect.h + pad }
  left = Math.min(Math.max(10, left), vw - CARD_W - 10)
  top = Math.min(Math.max(10, top), vh - cardH - 10)
  const last = i === list.length - 1

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-block" />
      <div className="tour-spot" style={{ left: rect.x - 6, top: rect.y - 6, width: rect.w + 12, height: rect.h + 12 }} />
      <div className="tour-card" ref={cardRef} style={{ left, top, width: CARD_W }}>
        <div className="tour-count">Step {i + 1} of {list.length}</div>
        <h2 id="tour-title">{step.title}</h2>
        <p>{step.text}</p>
        <div className="tour-actions">
          <button className="btn small ghost" onClick={onClose}>Skip tour</button>
          <span className="grow" />
          {i > 0 && <button className="btn small" onClick={() => setI(i - 1)}>Back</button>}
          <button className="btn small primary" autoFocus onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Done' : 'Next'}</button>
        </div>
      </div>
    </div>
  )
}
