import { create } from 'zustand'
import { makeItem } from '../lib/furniture'
import { constrain, findFreeSpot, resolveStacking } from '../lib/layout'
import { applyPaletteToRoom, paletteById } from '../lib/palettes'
import { SUN_DEFAULT } from '../lib/sun'
import { uid } from '../lib/id'

const clone = (o) => JSON.parse(JSON.stringify(o))
const MAX_HISTORY = 60

const mutateRoom = (state, fn) => ({
  design: { ...state.design, rooms: state.design.rooms.map((r) => (r.id === state.activeRoomId ? fn(r) : r)) },
  dirty: true,
})

export const useDesign = create((set, get) => ({
  design: null, // { id, name, units, rooms, sun, isShared, shareId }
  activeRoomId: null,
  selectedId: null,
  past: [],
  future: [],
  dirty: false,
  view: 'dollhouse', // 'dollhouse' | 'top' | 'walk'
  inside: false, // true once the camera is standing inside the room
  dragging: null,
  resizing: null, // set while a size handle is being dragged
  arItemId: null, // piece shown in the AR preview dialog

  load: (rec) => {
    // saved curtains from before the depth change: give them the new depth so they clear the window sill
    const rooms = (rec.data?.rooms || []).map((r) => ({
      ...r,
      items: (r.items || []).map((it) => {
        if (it.type !== 'curtains' || it.d >= 0.2) return it
        const fixed = { ...it, d: 0.26 }
        return { ...fixed, ...constrain(fixed, fixed.x, fixed.z, r) }
      }),
    }))
    set({
      design: {
        id: rec.id, name: rec.name, units: rec.data?.units || 'metric', rooms,
        sun: { ...SUN_DEFAULT, ...(rec.data?.sun || {}) },
        isShared: !!rec.is_shared, shareId: rec.share_id || null,
      },
      activeRoomId: rooms[0]?.id ?? null, selectedId: null, past: [], future: [], dirty: false, dragging: null, resizing: null, view: 'dollhouse', inside: false,
    })
  },
  toRecord: () => {
    const { design } = get()
    return { name: design.name, data: { units: design.units, rooms: design.rooms, sun: design.sun } }
  },
  markSaved: () => set({ dirty: false }),
  setShared: (isShared, shareId) => set((s) => ({ design: { ...s.design, isShared, shareId: shareId ?? s.design.shareId } })),

  setName: (name) => set((s) => ({ design: { ...s.design, name }, dirty: true })),
  setUnits: (units) => set((s) => ({ design: { ...s.design, units }, dirty: true })),
  setSun: (patch) => set((s) => ({ design: { ...s.design, sun: { ...s.design.sun, ...patch } }, dirty: true })),
  setView: (view) => set({ view }),
  setAr: (id) => set({ arItemId: id }),
  setInside: (inside) => set({ inside }),
  setActive: (id) => set({ activeRoomId: id, selectedId: null }),
  select: (id) => set({ selectedId: id }),

  checkpoint: () =>
    set((s) => ({ past: [...s.past, JSON.stringify(s.design.rooms)].slice(-MAX_HISTORY), future: [] })),
  undo: () => {
    const { past, design, future } = get()
    if (!past.length) return
    const prev = JSON.parse(past[past.length - 1])
    set({ design: { ...design, rooms: prev }, past: past.slice(0, -1), future: [JSON.stringify(design.rooms), ...future], selectedId: null, dirty: true })
  },
  redo: () => {
    const { past, design, future } = get()
    if (!future.length) return
    const next = JSON.parse(future[0])
    set({ design: { ...design, rooms: next }, future: future.slice(1), past: [...past, JSON.stringify(design.rooms)], selectedId: null, dirty: true })
  },

  // Apply a colour theme to this room or to every room of the house.
  applyPalette: (paletteId, scope) => {
    const palette = paletteById(paletteId)
    if (!palette) return
    get().checkpoint()
    set((s) => ({
      design: {
        ...s.design,
        rooms: s.design.rooms.map((r) => (scope === 'house' || r.id === s.activeRoomId ? applyPaletteToRoom(r, palette) : r)),
      },
      dirty: true,
    }))
  },

  updateRoom: (patch) =>
    set((s) =>
      mutateRoom(s, (r) => {
        const room = { ...r, ...patch }
        room.items = resolveStacking(room.items.map((it) => ({ ...it, ...constrain(it, it.x, it.z, room) })))
        return room
      }),
    ),

  addItem: (type) => {
    get().checkpoint()
    const room0 = get().design.rooms.find((r) => r.id === get().activeRoomId)
    const item = makeItem(type, paletteById(room0?.paletteId))
    set((s) => {
      const state = mutateRoom(s, (r) => {
        const placed = { ...item, ...findFreeSpot(item, r) }
        return { ...r, items: resolveStacking([...r.items, placed]) }
      })
      return { ...state, selectedId: item.id }
    })
  },
  updateItem: (id, patch) =>
    set((s) =>
      mutateRoom(s, (r) => ({
        ...r,
        items: resolveStacking(
          r.items.map((it) => {
            if (it.id !== id) return it
            const next = { ...it, ...patch }
            return { ...next, ...constrain(next, next.x, next.z, r) }
          }),
        ),
      })),
    ),
  moveLive: (id, x, z) =>
    set((s) =>
      mutateRoom(s, (r) => {
        const it = r.items.find((i) => i.id === id)
        if (!it) return r
        const c = constrain(it, x, z, r)
        const dx = c.x - it.x
        const dz = c.z - it.z
        // things resting on the moved item travel with it
        const items = r.items.map((o) => (o.id === id ? { ...o, ...c } : o.onId === id ? { ...o, x: o.x + dx, z: o.z + dz } : o))
        return { ...r, items: resolveStacking(items) }
      }),
    ),
  startDrag: (drag) => {
    get().checkpoint()
    set({ dragging: drag, selectedId: drag.id })
  },
  endDrag: () => set({ dragging: null }),
  startResize: (r) => {
    get().checkpoint()
    set({ resizing: r, selectedId: r.id })
  },
  endResize: () => set({ resizing: null }),

  removeItem: (id) => {
    get().checkpoint()
    set((s) => ({ ...mutateRoom(s, (r) => ({ ...r, items: resolveStacking(r.items.filter((it) => it.id !== id)) })), selectedId: null }))
  },
  duplicateItem: (id) => {
    const room = get().design.rooms.find((r) => r.id === get().activeRoomId)
    const src = room?.items.find((i) => i.id === id)
    if (!src) return
    get().checkpoint()
    const copy = { ...src, id: uid(), x: src.x + 0.3, z: src.z + 0.3 }
    set((s) => ({ ...mutateRoom(s, (r) => ({ ...r, items: resolveStacking([...r.items, { ...copy, ...constrain(copy, copy.x, copy.z, r) }]) })), selectedId: copy.id }))
  },
  setOpen: (id, open) => {
    get().checkpoint()
    get().updateItem(id, { open })
  },
  rotateItem: (id, delta) => {
    get().checkpoint()
    const room = get().design.rooms.find((r) => r.id === get().activeRoomId)
    const it = room?.items.find((i) => i.id === id)
    if (it) get().updateItem(id, { rot: it.rot + delta })
  },
}))

if (typeof window !== 'undefined' && window.__plannerDebug) window.__plannerDebug.store = useDesign // test hook, inactive normally
