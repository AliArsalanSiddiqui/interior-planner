import { uid } from './id'

// Default sizes in meters (typical Pakistani / British home rooms).
export const ROOM_TYPES = [
  { type: 'bedroom', label: 'Bedroom', width: 3.7, length: 4.3, height: 3.0 },
  { type: 'living', label: 'Living room', width: 4.3, length: 5.5, height: 3.0 },
  { type: 'drawing', label: 'Drawing room', width: 4.3, length: 4.9, height: 3.0 },
  { type: 'kitchen', label: 'Kitchen', width: 3.0, length: 3.7, height: 3.0 },
  { type: 'bathroom', label: 'Bathroom', width: 1.8, length: 2.4, height: 3.0 },
  { type: 'dining', label: 'Dining room', width: 3.4, length: 4.0, height: 3.0 },
  { type: 'study', label: 'Study', width: 3.0, length: 3.4, height: 3.0 },
  { type: 'kids', label: 'Kids room', width: 3.4, length: 3.7, height: 3.0 },
]

export const ROOM_BY_TYPE = Object.fromEntries(ROOM_TYPES.map((r) => [r.type, r]))

export function makeRoom(type, number) {
  const t = ROOM_BY_TYPE[type]
  return {
    id: uid(),
    type,
    name: number > 1 || number === 0 ? `${t.label} ${number || ''}`.trim() : t.label,
    width: t.width,
    length: t.length,
    height: t.height,
    floorColor: '#c9a67f',
    wallColor: '#f3ebe0',
    paletteId: null,
    layoutId: null,
    items: [],
  }
}

// counts: { bedroom: 2, kitchen: 1 }  ->  rooms array (numbered when more than one of a type)
export function roomsFromCounts(counts) {
  const rooms = []
  for (const t of ROOM_TYPES) {
    const n = counts[t.type] || 0
    for (let i = 1; i <= n; i++) rooms.push(makeRoom(t.type, n > 1 ? i : 1))
  }
  return rooms
}
