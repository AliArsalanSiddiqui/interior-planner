import * as THREE from 'three'
import { CATALOG_BY_TYPE } from './furniture'

// Which wall an item that snapped to a wall sits on (from its rotation).
export function wallOf(rot) {
  const full = Math.PI * 2
  const r = ((rot % full) + full) % full
  const near = (a) => Math.abs(r - a) < 0.2
  if (near(0) || near(full)) return 'N'
  if (near(Math.PI)) return 'S'
  if (near(Math.PI / 2)) return 'W'
  if (near((3 * Math.PI) / 2)) return 'E'
  return null
}

// Rectangles to cut out of each wall for doors and windows, in that wall's own coordinates.
export function wallHoles(room) {
  const holes = { N: [], S: [], E: [], W: [] }
  for (const it of room.items) {
    if (!CATALOG_BY_TYPE[it.type]?.hole) continue
    const wall = wallOf(it.rot)
    if (!wall) continue
    const u = wall === 'N' || wall === 'S' ? it.x : wall === 'W' ? it.z : -it.z
    const elev = it.elev || 0
    holes[wall].push({ u0: u - it.w / 2, u1: u + it.w / 2, y0: Math.max(0.01, elev), y1: Math.min(room.height - 0.05, elev + it.h) })
  }
  return holes
}

// A wall slab (length x height x thickness) with rectangular holes.
export function wallGeometry(len, H, t, holes) {
  const shape = new THREE.Shape()
  shape.moveTo(-len / 2, 0)
  shape.lineTo(len / 2, 0)
  shape.lineTo(len / 2, H)
  shape.lineTo(-len / 2, H)
  shape.lineTo(-len / 2, 0)
  for (const h of holes) {
    const x0 = Math.max(h.u0, -len / 2 + 0.05)
    const x1 = Math.min(h.u1, len / 2 - 0.05)
    if (x1 - x0 < 0.05 || h.y1 - h.y0 < 0.05) continue
    const p = new THREE.Path()
    p.moveTo(x0, h.y0)
    p.lineTo(x1, h.y0)
    p.lineTo(x1, h.y1)
    p.lineTo(x0, h.y1)
    p.lineTo(x0, h.y0)
    shape.holes.push(p)
  }
  return new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false })
}

export const WALL_T = 0.1

// Placement of the four walls: position, rotation about Y, length. Holes use the same local axis.
export function wallLayout(W, L) {
  const t = WALL_T
  return {
    N: { pos: [0, 0, -L / 2 - t], rotY: 0, len: W + 2 * t },
    S: { pos: [0, 0, L / 2], rotY: 0, len: W + 2 * t },
    W: { pos: [-W / 2, 0, 0], rotY: -Math.PI / 2, len: L },
    E: { pos: [W / 2, 0, 0], rotY: Math.PI / 2, len: L },
  }
}
