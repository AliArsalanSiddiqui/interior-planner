import { CATALOG_BY_TYPE } from './furniture'

const snap = (v, g = 0.05) => Math.round(v / g) * g
const clamp = (v, lo, hi) => (lo > hi ? 0 : Math.min(hi, Math.max(lo, v)))
const topOf = (it) => (it.elev || 0) + it.h

// Full width/depth taken on the floor once rotated.
export function extents(item) {
  const c = Math.abs(Math.cos(item.rot))
  const s = Math.abs(Math.sin(item.rot))
  return { ex: c * item.w + s * item.d, ez: s * item.w + c * item.d }
}

const insideFootprint = (parent, x, z) => {
  const { ex, ez } = extents(parent)
  return Math.abs(x - parent.x) <= ex / 2 && Math.abs(z - parent.z) <= ez / 2
}

// Small things (TV, lamp, books...) can rest on surfaces (TV unit, tables, desks...).
export function findSupport(item, x, z, items) {
  if (!CATALOG_BY_TYPE[item.type]?.small) return null
  let best = null
  for (const o of items) {
    if (o.id === item.id || !CATALOG_BY_TYPE[o.type]?.surface) continue
    if (insideFootprint(o, x, z) && (!best || topOf(o) > topOf(best))) best = o
  }
  return best
}

// Keep an item inside the room and on the grid, and work out what it rests on.
// Doors/windows snap to the nearest wall.
export function constrain(item, x, z, room) {
  const W = room.width
  const L = room.length
  const def = CATALOG_BY_TYPE[item.type]
  if (def?.opening) {
    const dN = Math.abs(z + L / 2)
    const dS = Math.abs(z - L / 2)
    const dW = Math.abs(x + W / 2)
    const dE = Math.abs(x - W / 2)
    const m = Math.min(dN, dS, dW, dE)
    const half = item.w / 2
    const t = item.d / 2
    const base = { elev: item.elev ?? (def.elev || 0), onId: null }
    if (m === dN) return { ...base, x: clamp(snap(x), -W / 2 + half, W / 2 - half), z: -L / 2 + t, rot: 0 }
    if (m === dS) return { ...base, x: clamp(snap(x), -W / 2 + half, W / 2 - half), z: L / 2 - t, rot: Math.PI }
    if (m === dW) return { ...base, x: -W / 2 + t, z: clamp(snap(z), -L / 2 + half, L / 2 - half), rot: Math.PI / 2 }
    return { ...base, x: W / 2 - t, z: clamp(snap(z), -L / 2 + half, L / 2 - half), rot: -Math.PI / 2 }
  }
  const { ex, ez } = extents(item)
  const cx = clamp(snap(x), -W / 2 + ex / 2, W / 2 - ex / 2)
  const cz = clamp(snap(z), -L / 2 + ez / 2, L / 2 - ez / 2)
  if (def?.ceiling) return { x: cx, z: cz, rot: item.rot, onId: null, elev: Math.max(0, room.height - item.h) }
  const sup = findSupport(item, cx, cz, room.items)
  return { x: cx, z: cz, rot: item.rot, onId: sup ? sup.id : null, elev: sup ? topOf(sup) : def?.elev || 0 }
}

// After anything moves or resizes: small items follow the surface under them (or drop to the floor).
export function resolveStacking(items) {
  return items.map((it) => {
    if (!CATALOG_BY_TYPE[it.type]?.small) return it
    const sup = findSupport(it, it.x, it.z, items)
    const elev = sup ? topOf(sup) : 0
    const onId = sup ? sup.id : null
    return it.elev === elev && it.onId === onId ? it : { ...it, elev, onId }
  })
}

// Two items clash only when they overlap on the floor AND at the same height,
// so a TV standing on a TV unit is fine.
const clash = (A, B) => {
  const ea = extents(A)
  const eb = extents(B)
  const floor = Math.abs(A.x - B.x) < (ea.ex + eb.ex) / 2 - 0.001 && Math.abs(A.z - B.z) < (ea.ez + eb.ez) / 2 - 0.001
  const a0 = A.elev || 0
  const b0 = B.elev || 0
  return floor && a0 < b0 + B.h - 0.001 && b0 < a0 + A.h - 0.001
}

// Ids of items that overlap another item (rugs, doors and windows are ignored).
export function findOverlaps(items) {
  const hit = new Set()
  const list = items.filter((i) => !CATALOG_BY_TYPE[i.type]?.noCollide)
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      if (clash(list[a], list[b])) {
        hit.add(list[a].id)
        hit.add(list[b].id)
      }
    }
  }
  return hit
}

// Pick a free spot for a newly added item. Small items prefer a matching surface (TV -> TV unit).
export function findFreeSpot(item, room) {
  const def = CATALOG_BY_TYPE[item.type]
  if (def?.opening) return constrain(item, 0, -room.length / 2, room)
  if (def?.noCollide) return constrain(item, 0, 0, room)
  const others = room.items.filter((i) => !CATALOG_BY_TYPE[i.type]?.noCollide)

  if (def?.small) {
    const surfaces = room.items
      .filter((i) => CATALOG_BY_TYPE[i.type]?.surface)
      .sort((a, b) => (b.type === def.prefer) - (a.type === def.prefer))
    for (const s of surfaces) {
      for (const off of [0, -0.28, 0.28]) {
        const x = s.x + off * s.w * Math.cos(s.rot)
        const z = s.z - off * s.w * Math.sin(s.rot)
        const c = constrain(item, x, z, room)
        if (c.onId && !others.some((o) => clash({ ...item, ...c }, o))) return c
      }
    }
  }

  const cands = []
  for (let x = -room.width / 2; x <= room.width / 2; x += 0.25)
    for (let z = -room.length / 2; z <= room.length / 2; z += 0.25) cands.push([x, z])
  cands.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
  for (const [x, z] of cands) {
    const c = { ...constrain(item, x, z, room), onId: null, elev: def?.elev || 0 }
    if (!others.some((o) => clash({ ...item, ...c }, o))) return c
  }
  return constrain(item, 0, 0, room)
}
