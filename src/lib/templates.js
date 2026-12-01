import { ROOM_BY_TYPE } from './rooms'
import { CATALOG_BY_TYPE, makeItem } from './furniture'
import { constrain, resolveStacking } from './layout'

// Starting layouts for a room: a size (relative to the room's usual size) plus where the
// doors and windows are. wall: N top, S bottom, W left, E right (as seen in the plan view).
// at: -1..1 position along the wall.   w/h/elev override the opening size.
const win = (wall, at, extra = {}) => ({ type: 'window', wall, at, ...extra })
const door = (wall, at, extra = {}) => ({ type: 'door', wall, at, ...extra })

const BEDROOM = [
  { id: 'standard', name: 'Neutral standard', kw: 1, kl: 1, openings: [win('N', 0), door('W', 0.6)] },
  { id: 'compact', name: 'Compact', kw: 0.82, kl: 0.8, openings: [win('N', -0.2, { w: 1.0 }), door('W', 0.55)] },
  { id: 'bright', name: 'Bright spacious', kw: 1.2, kl: 1.15, openings: [win('N', -0.5), win('N', 0.5), door('E', 0.6)] },
  { id: 'corner', name: 'Sunny corner', kw: 1.05, kl: 1.02, openings: [win('N', 0.45), win('W', 0), door('S', -0.6)] },
  { id: 'open', name: 'Open spacious', kw: 1.35, kl: 1.4, openings: [win('W', 0, { w: 1.9, h: 1.4, elev: 0.7 }), win('N', 0.3), door('E', 0.65)] },
]
const LIVING = [
  { id: 'standard', name: 'Neutral standard', kw: 1, kl: 1, openings: [win('N', 0), door('W', 0.65)] },
  { id: 'cosy', name: 'Cosy', kw: 0.85, kl: 0.85, openings: [win('N', 0.3), door('E', 0.55)] },
  { id: 'open', name: 'Open spacious', kw: 1.3, kl: 1.3, openings: [win('N', -0.5), win('N', 0.5), door('W', 0.6, { w: 1.6 })] },
  { id: 'bright', name: 'Bright spacious', kw: 1.15, kl: 1.1, openings: [door('N', 0, { w: 1.8 }), win('W', 0, { w: 1.5 }), door('E', 0.6)] },
  { id: 'long', name: 'Long hall', kw: 0.85, kl: 1.4, openings: [win('W', -0.4), win('W', 0.4), door('S', 0)] },
]
const KITCHEN = [
  { id: 'galley', name: 'Galley', kw: 0.8, kl: 1.08, openings: [win('N', 0, { w: 1.0 }), door('S', 0)] },
  { id: 'standard', name: 'Neutral standard', kw: 1, kl: 1, openings: [win('N', 0), door('W', 0.6)] },
  { id: 'open', name: 'Open spacious', kw: 1.33, kl: 1.25, openings: [win('N', -0.4), win('W', 0.2), door('E', 0.6)] },
]
const BATHROOM = [
  { id: 'compact', name: 'Compact', kw: 0.85, kl: 0.85, openings: [win('N', 0, { w: 0.6, h: 0.6, elev: 1.5 }), door('W', 0.5, { w: 0.8 })] },
  { id: 'standard', name: 'Neutral standard', kw: 1, kl: 1, openings: [win('N', 0.3, { w: 0.6, h: 0.6, elev: 1.5 }), door('W', 0.5, { w: 0.8 })] },
  { id: 'spacious', name: 'Spacious', kw: 1.4, kl: 1.25, openings: [win('N', 0, { w: 0.9, h: 0.7, elev: 1.4 }), door('W', 0.55, { w: 0.85 })] },
]

const GROUP = { bedroom: BEDROOM, kids: BEDROOM, study: BEDROOM, living: LIVING, drawing: LIVING, dining: LIVING, kitchen: KITCHEN, bathroom: BATHROOM }

export const templatesFor = (roomType) => GROUP[roomType] || BEDROOM
export const defaultTemplate = (roomType) => templatesFor(roomType).find((t) => t.id === 'standard') || templatesFor(roomType)[0]

const r05 = (v) => Math.round(v * 20) / 20

export function templateSize(roomType, t) {
  const base = ROOM_BY_TYPE[roomType]
  return { width: r05(base.width * t.kw), length: r05(base.length * t.kl), height: base.height }
}

// Doors and windows for a room of the given size (positions are relative, so they follow resizes).
export function buildOpenings(room, template, palette) {
  const items = []
  for (const o of template.openings) {
    const def = CATALOG_BY_TYPE[o.type]
    const item = makeItem(o.type, palette)
    if (o.w) item.w = o.w
    if (o.h) item.h = o.h
    if (o.elev !== undefined) item.elev = o.elev
    const alongX = o.wall === 'N' || o.wall === 'S'
    const span = (alongX ? room.width : room.length) / 2 - item.w / 2 - 0.15
    const u = o.at * Math.max(0, span)
    const x = alongX ? u : o.wall === 'W' ? -room.width / 2 : room.width / 2
    const z = alongX ? (o.wall === 'N' ? -room.length / 2 : room.length / 2) : u
    const placed = constrain(item, x, z, room)
    // keep a custom elevation (e.g. a high bathroom window)
    items.push({ ...item, ...placed, elev: o.elev !== undefined ? o.elev : placed.elev, name: def.name })
  }
  return resolveStacking(items)
}

export function applyTemplate(room, template, palette) {
  const size = templateSize(room.type, template)
  const sized = { ...room, ...size, layoutId: template.id, items: [] }
  return { ...sized, items: buildOpenings(sized, template, palette) }
}
