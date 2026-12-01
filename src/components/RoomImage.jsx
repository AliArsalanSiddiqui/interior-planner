import { useEffect, useRef, useState } from 'react'
import { ROOM_TYPES } from '../lib/rooms'
import { cachedRoomTypeImage, renderRoomTypeImages } from '../lib/thumbs'

// Pictures of each room type, drawn in 3D from the app's own furniture.
export function useRoomImages() {
  const [imgs, setImgs] = useState(() => Object.fromEntries(ROOM_TYPES.map((r) => [r.type, cachedRoomTypeImage(r.type)]).filter(([, v]) => v)))
  const photos = useRef(new Set())
  useEffect(() => {
    let alive = true
    // Optional: put your own pictures in public/rooms/<type>.jpg (bedroom, living, drawing, kitchen,
    // bathroom, dining, study, kids) and they replace the drawn ones. Missing files are simply ignored.
    ROOM_TYPES.forEach((r) => {
      const img = new Image()
      img.onload = () => { if (alive && img.naturalWidth > 0) { photos.current.add(r.type); setImgs((m) => ({ ...m, [r.type]: img.src })) } }
      img.src = `/rooms/${r.type}.jpg`
    })
    renderRoomTypeImages((type, url) => { if (alive && !photos.current.has(type)) setImgs((m) => (m[type] === url ? m : { ...m, [type]: url })) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return imgs
}

export default function RoomImage({ type, label, src, className = '' }) {
  return (
    <span className={'room-img ' + className}>
      {src ? <img src={src} alt={`${label} example`} draggable="false" /> : <span className="ci-loading" aria-hidden="true" />}
    </span>
  )
}
