import * as THREE from 'three'
import { CATALOG, CATALOG_BY_TYPE, partsOf } from './furniture'
import { roleColors } from './colors'
import { wallGeometry, wallHoles, wallLayout, wallOf, WALL_T } from './walls'
import { ROOM_TYPES } from './rooms'
import { buildRoomScene } from './roomScenes'

// Builds a THREE group for one furniture item (used for thumbnails).
export function buildItemGroup(item) {
  const def = CATALOG_BY_TYPE[item.type]
  const colors = roleColors(item.color)
  const g = new THREE.Group()
  partsOf(def, item).forEach((p, i) => {
    const geo = p.t === 'c' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 24) : p.t === 's' ? new THREE.SphereGeometry(0.5, 24, 16) : new THREE.BoxGeometry(1, 1, 1)
    const mat = new THREE.MeshStandardMaterial({ color: colors[p.c], roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -(i + 1) })
    if (p.c === 'q') { mat.transparent = true; mat.opacity = 0.35; mat.depthWrite = false }
    if (p.c === 'l') { mat.emissive = new THREE.Color(item.color); mat.emissiveIntensity = 0.5 }
    const m = new THREE.Mesh(geo, mat)
    m.position.set(p.p[0] * item.w, p.p[1] * item.h, p.p[2] * item.d)
    m.scale.set(p.s[0] * item.w, p.s[1] * item.h, p.s[2] * item.d)
    g.add(m)
  })
  return g
}

// One shared offscreen renderer; jobs run one after another.
let renderer = null
let queue = Promise.resolve()
const getRenderer = () => {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.shadowMap.enabled = false
  }
  return renderer
}
const enqueue = (job) => {
  const run = queue.then(() => new Promise((res) => setTimeout(res, 0))).then(job)
  queue = run.catch(() => {})
  return run
}
const addLights = (scene) => {
  scene.add(new THREE.HemisphereLight('#fff4e0', '#b59a7c', 1.15))
  const d = new THREE.DirectionalLight('#fff1dc', 1.6)
  d.position.set(3, 5, 4)
  scene.add(d)
}
function frame(camera, obj, dirVec, fov) {
  const box = new THREE.Box3().setFromObject(obj)
  const c = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2 || 1
  const dist = (radius / Math.sin((fov * Math.PI) / 360)) * 1.02
  camera.position.copy(c).add(dirVec.clone().normalize().multiplyScalar(dist))
  camera.lookAt(c)
  camera.near = 0.05
  camera.far = dist * 6
  camera.updateProjectionMatrix()
}

const catalogCache = new Map()
export const cachedCatalogThumb = (type) => catalogCache.get(type)

// Renders every catalog item to a PNG data URL (cached). onEach(type, url) is called as each finishes.
export function renderCatalogThumbs(onEach) {
  return enqueue(async () => {
    const r = getRenderer()
    const S = 240
    r.setSize(S, S, false)
    for (const def of CATALOG) {
      if (catalogCache.has(def.type)) { onEach(def.type, catalogCache.get(def.type)); continue }
      const scene = new THREE.Scene()
      addLights(scene)
      const item = { type: def.type, w: def.w, d: def.d, h: def.h, color: def.color }
      const g = buildItemGroup(item)
      scene.add(g)
      const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 100)
      frame(cam, g, new THREE.Vector3(1, 0.8, 1.15), 30)
      r.setClearColor(0x000000, 0)
      r.render(scene, cam)
      const url = r.domElement.toDataURL('image/png')
      catalogCache.set(def.type, url)
      onEach(def.type, url)
      scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.() })
      await new Promise((res) => setTimeout(res, 0))
    }
  })
}

// Thumbnail of a room corner (two back walls, floor, doors and windows) like a dollhouse cut-away.
const roomCache = new Map()
export function renderRoomThumb(key, room, palette, tight = 0.8) {
  if (roomCache.has(key)) return Promise.resolve(roomCache.get(key))
  return enqueue(async () => {
    const r = getRenderer()
    const w = 420
    const h = 280
    r.setSize(w, h, false)
    const scene = new THREE.Scene()
    addLights(scene)
    const W = room.width
    const L = room.length
    const H = room.height
    const wallColor = palette?.wall || '#efe6da'
    const floorColor = palette?.floor || '#c9a67f'
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.1, L + 0.2), new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.8 }))
    floor.position.y = -0.05
    scene.add(floor)
    const lay = wallLayout(W, L)
    const holes = wallHoles(room)
    for (const k of ['N', 'W']) {
      const m = new THREE.Mesh(wallGeometry(lay[k].len, H, WALL_T, holes[k]), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 }))
      m.position.set(...lay[k].pos)
      m.rotation.y = lay[k].rotY
      scene.add(m)
    }
    for (const it of room.items) {
      if (CATALOG_BY_TYPE[it.type]?.opening && !['N', 'W'].includes(wallOf(it.rot))) continue
      const g = buildItemGroup(it)
      g.position.set(it.x, it.elev || 0, it.z)
      g.rotation.y = it.rot
      scene.add(g)
    }
    const box = new THREE.Box3().setFromObject(scene)
    const c = box.getCenter(new THREE.Vector3())
    const cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 200)
    frame(cam, scene, new THREE.Vector3(1, 0.95, 1.25), 32)
    cam.position.sub(c).multiplyScalar(tight).add(c)
    cam.position.y += 0.15
    cam.lookAt(c)
    r.setClearColor(0x000000, 0)
    r.render(scene, cam)
    const url = r.domElement.toDataURL('image/png')
    scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.() })
    roomCache.set(key, url)
    return url
  })
}

// Furnished picture of each room type (bedroom, kitchen, ...), cached.
const roomTypeCache = new Map()
export const cachedRoomTypeImage = (type) => roomTypeCache.get(type)
export function renderRoomTypeImages(onEach) {
  return (async () => {
    for (const rt of ROOM_TYPES) {
      if (roomTypeCache.has(rt.type)) { onEach(rt.type, roomTypeCache.get(rt.type)); continue }
      const { room, palette } = buildRoomScene(rt.type)
      const url = await renderRoomThumb(`type-${rt.type}`, room, palette, 0.66)
      roomTypeCache.set(rt.type, url)
      onEach(rt.type, url)
    }
  })()
}
