import { ROOM_BY_TYPE } from './rooms'
import { makeItem } from './furniture'
import { paletteById } from './palettes'
import { buildOpenings } from './templates'

// Furnished example of each room type. Drawn in 3D (see thumbs.js) and used as the room pictures,
// so no stock photos or emojis are needed. Positions are in metres from the room centre.
const win = (wall, at, extra = {}) => ({ type: 'window', wall, at, ...extra })
const P = (type, x, z, rot = 0, extra = {}) => ({ type, x, z, rot, ...extra })

const SCENES = {
  bedroom: { palette: 'sage-cream', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0, -0.1), P('bed-double', 0, -L / 2 + 1.0),
    P('nightstand', -1.05, -L / 2 + 0.2), P('table-lamp', -1.05, -L / 2 + 0.2, 0, { elev: 0.5 }),
    P('nightstand', 1.05, -L / 2 + 0.2), P('wardrobe', -W / 2 + 0.3, 0.9, Math.PI / 2),
    P('armchair', W / 2 - 0.5, 0.35, -Math.PI / 2), P('plant', W / 2 - 0.3, -L / 2 + 0.35), P('floor-lamp', -W / 2 + 0.3, -L / 2 + 0.3),
  ] },
  living: { palette: 'warm-neutrals', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0, -0.4), P('sofa-3', 0, -L / 2 + 0.45), P('coffee-table', 0, -0.5),
    P('tv-unit', -W / 2 + 0.2, -0.3, Math.PI / 2), P('tv', -W / 2 + 0.2, -0.3, Math.PI / 2, { elev: 0.5 }),
    P('armchair', W / 2 - 0.6, 0.7, -Math.PI / 2), P('plant', W / 2 - 0.3, -L / 2 + 0.3), P('floor-lamp', -W / 2 + 0.3, -L / 2 + 0.3),
    P('vase', 0, -0.5, 0, { elev: 0.42 }),
  ] },
  drawing: { palette: 'navy-terracotta', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0, 0.1), P('sofa-3', 0, -L / 2 + 0.45), P('armchair', -1.3, 0.3, Math.PI / 2), P('armchair', 1.3, 0.3, -Math.PI / 2),
    P('coffee-table', 0, 0.2), P('side-table', -W / 2 + 0.4, -L / 2 + 0.35), P('plant', W / 2 - 0.3, -L / 2 + 0.3),
    P('floor-lamp', -W / 2 + 0.3, 1.5), P('books', 0, 0.2, 0, { elev: 0.42 }),
  ] },
  kitchen: { palette: 'scandi-minimal', openings: [win('N', 0)], items: (W, L) => [
    P('fridge', -W / 2 + 0.4, -L / 2 + 0.4), P('counter', -0.15, -L / 2 + 0.35), P('stove', 0.7, -L / 2 + 0.35),
    P('counter', 1.2, -L / 2 + 0.35), P('counter', -W / 2 + 0.35, -0.2, Math.PI / 2), P('counter', -W / 2 + 0.35, 1.0, Math.PI / 2),
    P('plant', 1.2, -L / 2 + 0.35, 0, { elev: 0.92 }),
  ] },
  bathroom: { palette: 'coastal-blue', openings: [win('N', 0, { w: 0.6, h: 0.6, elev: 1.5 })], items: (W, L) => [
    P('bathtub', 0, -L / 2 + 0.4), P('toilet', -W / 2 + 0.35, 0.1, Math.PI / 2), P('vanity', -W / 2 + 0.28, 0.95, Math.PI / 2),
    P('mirror', -W / 2 + 0.03, 0.95, Math.PI / 2, { elev: 1.1, h: 0.9 }),
  ] },
  dining: { palette: 'sage-terracotta', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0, 0.1), P('dining-table', 0, 0.1), P('chair', -0.45, -0.65), P('chair', 0.45, -0.65),
    P('chair', -0.45, 0.85, Math.PI), P('chair', 0.45, 0.85, Math.PI), P('sideboard', 0, -L / 2 + 0.25),
    P('vase', -0.5, -L / 2 + 0.25, 0, { elev: 0.85 }), P('pendant', 0, 0.1), P('plant', W / 2 - 0.3, -L / 2 + 0.3),
  ] },
  study: { palette: 'olive-oatmeal', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0, 0.5), P('desk', 0, -L / 2 + 0.4), P('office-chair', 0, -L / 2 + 1.1, Math.PI),
    P('laptop', -0.2, -L / 2 + 0.4, 0, { elev: 0.75 }), P('desk-lamp', 0.5, -L / 2 + 0.4, 0, { elev: 0.75 }),
    P('bookshelf', -W / 2 + 0.2, 0.3, Math.PI / 2), P('plant', W / 2 - 0.3, -L / 2 + 0.3),
  ] },
  kids: { palette: 'blush-navy', openings: [win('N', 0)], items: (W, L) => [
    P('rug', 0.3, 0.4), P('bed-single', -W / 2 + 0.6, -L / 2 + 1.0), P('nightstand', -0.5, -L / 2 + 0.2),
    P('table-lamp', -0.5, -L / 2 + 0.2, 0, { elev: 0.5 }), P('bookshelf', -W / 2 + 0.2, 1.0, Math.PI / 2),
    P('pouf', 0.6, 0.5), P('plant', W / 2 - 0.3, -L / 2 + 0.3),
  ] },
}

export function buildRoomScene(type) {
  const base = ROOM_BY_TYPE[type]
  const spec = SCENES[type]
  const palette = paletteById(spec.palette)
  const room = { type, width: base.width, length: base.length, height: base.height, items: [] }
  room.items = buildOpenings(room, { id: 'scene', openings: spec.openings }, palette)
  for (const o of spec.items(room.width, room.length)) {
    const it = makeItem(o.type, palette)
    Object.assign(it, { x: o.x, z: o.z, rot: o.rot, ...(o.elev !== undefined ? { elev: o.elev } : {}), ...(o.h ? { h: o.h } : {}) })
    room.items.push(it)
  }
  return { room, palette }
}
