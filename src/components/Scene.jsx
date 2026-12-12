import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useDesign } from '../store/useDesign'
import { CATALOG_BY_TYPE, partsOf } from '../lib/furniture'
import { extents, findOverlaps } from '../lib/layout'
import { canShowAr } from '../lib/ar'
import { roleColors } from '../lib/colors'
import { sunState } from '../lib/sun'
import { wallGeometry, wallHoles, wallLayout, WALL_T } from '../lib/walls'
import Icon from './Icon'

const boxGeo = new THREE.BoxGeometry(1, 1, 1)
const EYE = 1.6
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

// Procedural wood-plank floor texture (one tile = 1 m x 1 m), tinted by the room's floor colour.
function makeFloorTexture(hex, W, L) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  const base = new THREE.Color(hex)
  const rows = 8
  const rowH = size / rows
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 200
    while (x < size) {
      const len = 140 + rnd() * 220
      const c = base.clone().multiplyScalar(0.92 + rnd() * 0.16)
      g.fillStyle = `#${c.getHexString()}`
      g.fillRect(x, r * rowH, len, rowH)
      g.fillStyle = 'rgba(0,0,0,0.22)'
      g.fillRect(x, r * rowH, 1.5, rowH)
      x += len
    }
    g.fillStyle = 'rgba(0,0,0,0.22)'
    g.fillRect(0, r * rowH, size, 1.5)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.repeat.set(W, L)
  return tex
}

// ---------- furniture ----------
function Furniture({ item, selected, colliding, readOnly, lampsOn }) {
  const def = CATALOG_BY_TYPE[item.type]
  const startDrag = useDesign((s) => s.startDrag)
  const colors = useMemo(() => roleColors(item.color), [item.color])
  // curtains slide open and closed
  const dynamic = Boolean(def) && typeof def.parts === 'function'
  const target = item.open === false ? 0 : 1
  const [amt, setAmt] = useState(target)
  useFrame((_, dt) => {
    if (!dynamic || amt === target) return
    setAmt(Math.abs(target - amt) < 0.01 ? target : amt + (target - amt) * Math.min(1, dt * 7))
  })
  if (!def) return null
  const { w, h, d } = item
  const parts = partsOf(def, item, dynamic ? amt : undefined)

  const onDown = (e) => {
    if (readOnly) return
    // a size handle under the pointer takes priority over the piece it is attached to
    if (e.intersections.some((h) => h.object.userData?.isHandle)) return
    e.stopPropagation()
    const planeY = item.elev || 0
    const hit = new THREE.Vector3()
    const ok = e.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY), hit)
    startDrag({
      id: item.id, planeY, dx: ok ? hit.x - item.x : 0, dz: ok ? hit.z - item.z : 0,
      sx: e.nativeEvent.clientX, sy: e.nativeEvent.clientY, ix: item.x, iz: item.z,
    })
  }

  return (
    <group position={[item.x, item.elev || 0, item.z]} rotation={[0, item.rot, 0]} onPointerDown={onDown}>
      {parts.map((p, i) => {
        const glass = p.c === 'q'
        const lit = p.c === 'l' && lampsOn
        return (
          <mesh key={i} position={[p.p[0] * w, p.p[1] * h, p.p[2] * d]} scale={[p.s[0] * w, p.s[1] * h, p.s[2] * d]} castShadow={!glass} receiveShadow={!glass}>
            {p.t === 'c' ? <cylinderGeometry args={[0.5, 0.5, 1, 24]} /> : p.t === 's' ? <sphereGeometry args={[0.5, 24, 16]} /> : <boxGeometry args={[1, 1, 1]} />}
            {/* Each part gets a slightly different depth offset so faces that share a plane
                (e.g. sofa arm and sofa base) never fight over the same pixels. */}
            <meshStandardMaterial
              color={colors[p.c]}
              emissive={colliding ? '#ff2d2d' : lit ? '#ffcf8a' : '#000000'}
              emissiveIntensity={colliding ? 0.45 : lit ? 0.85 : 0}
              roughness={0.85}
              transparent={glass}
              opacity={glass ? 0.35 : 1}
              depthWrite={!glass}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-(i + 1)}
            />
          </mesh>
        )
      })}
      {selected && (
        <lineSegments name="selection-outline" raycast={() => null} position={[0, h / 2, 0]} scale={[w + 0.05, h + 0.05, d + 0.05]}>
          <edgesGeometry args={[boxGeo]} />
          <lineBasicMaterial color="#b4532f" />
        </lineSegments>
      )}
    </group>
  )
}

// Quick actions above the selected item (same actions as the Properties panel).
// This is ONE plain DOM bar next to the canvas. BarTracker (inside the canvas) moves it every frame to
// the screen position above the piece. (drei's <Html> left a copy behind every time it was remounted.)
function BarTracker({ item, view, barRef }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const el = barRef.current
    if (!el) return
    if (view === 'top') v.set(item.x, 0.1, item.z - extents(item).ez / 2 - 0.3)
    else v.set(item.x, (item.elev || 0) + item.h + 0.22, item.z)
    v.project(camera)
    if (v.z > 1) { el.style.visibility = 'hidden'; return }
    // keep the whole bar inside the view, even for pieces near the edge of the screen
    const bw = el.offsetWidth || 200
    const bh = el.offsetHeight || 44
    const x = Math.min(Math.max((v.x * 0.5 + 0.5) * size.width, bw / 2 + 8), size.width - bw / 2 - 8)
    const y = Math.min(Math.max((-v.y * 0.5 + 0.5) * size.height, bh + 8), size.height - 8)
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
    el.style.visibility = 'visible'
  })
  return null
}

const QuickBar = forwardRef(function QuickBar({ item }, ref) {
  const def = CATALOG_BY_TYPE[item.type]
  const { rotateItem, duplicateItem, removeItem, updateItem, checkpoint, setOpen } = useDesign.getState()
  const isOpen = item.open !== false
  return (
    <div ref={ref} className="ctx-bar" style={{ visibility: 'hidden' }} role="toolbar" aria-label={`Quick actions for ${item.name}`}>
      {!def.opening && (
        <>
          <button onClick={() => rotateItem(item.id, -Math.PI / 2)} aria-label="Rotate left 90 degrees" title="Rotate left"><Icon name="rotate-left" size={17} /></button>
          <button onClick={() => rotateItem(item.id, Math.PI / 2)} aria-label="Rotate right 90 degrees" title="Rotate right"><Icon name="rotate" size={17} /></button>
        </>
      )}
      {item.type === 'curtains' && (
        <button className="with-label" onClick={() => setOpen(item.id, !isOpen)} aria-label={isOpen ? 'Close the curtains' : 'Open the curtains'} title={isOpen ? 'Close the curtains' : 'Open the curtains'}>
          <Icon name="curtain" size={17} /><span>{isOpen ? 'Close' : 'Open'}</span>
        </button>
      )}
      <button onClick={() => duplicateItem(item.id)} aria-label="Duplicate" title="Duplicate"><Icon name="copy" size={17} /></button>
      {canShowAr(item) && (
        <button className="with-label" onClick={() => useDesign.getState().setAr(item.id)} aria-label="See it in your room with AR" title="See it in your room with AR"><Icon name="cube" size={17} /><span>AR</span></button>
      )}
      <label className="ctx-swatch" title="Colour">
        <input type="color" aria-label="Colour" value={item.color} onFocus={checkpoint} onChange={(e) => updateItem(item.id, { color: e.target.value })} />
      </label>
      <button className="danger" onClick={() => removeItem(item.id)} aria-label="Delete" title="Delete"><Icon name="trash" size={17} /></button>
    </div>
  )
})

// ---------- room ----------
function RoomShell({ room, view, inside }) {
  const { width: W, length: L, height: H } = room
  const floorTex = useMemo(() => makeFloorTexture(room.floorColor, W, L), [room.floorColor, W, L])
  useEffect(() => () => floorTex.dispose(), [floorTex])
  const holes = wallHoles(room)
  const holeKey = JSON.stringify(holes)
  const lay = useMemo(() => wallLayout(W, L), [W, L])
  const geos = useMemo(
    () => Object.fromEntries(['N', 'S', 'E', 'W'].map((k) => [k, wallGeometry(lay[k].len, H, WALL_T, holes[k])])),
    [holeKey, lay, H], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos])
  const baseH = 0.12
  const baseMat = <meshStandardMaterial color="#6b4a33" roughness={0.7} />
  const wallOpacity = inside ? 1 : view === 'top' ? 0.88 : 0.28
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, L]} />
        <meshStandardMaterial map={floorTex} roughness={0.8} />
      </mesh>
      {!inside && (
        <Grid position={[0, 0.012, 0]} args={[W, L]} cellSize={0.5} sectionSize={1} cellThickness={0.5} sectionThickness={0.9}
          cellColor="#8a6a4d" sectionColor="#6b4a33" fadeDistance={80} infiniteGrid={false} polygonOffset polygonOffsetFactor={-2} />
      )}
      <mesh position={[0, baseH / 2, -L / 2 + 0.01]}><boxGeometry args={[W, baseH, 0.02]} />{baseMat}</mesh>
      <mesh position={[0, baseH / 2, L / 2 - 0.01]}><boxGeometry args={[W, baseH, 0.02]} />{baseMat}</mesh>
      <mesh position={[-W / 2 + 0.01, baseH / 2, 0]}><boxGeometry args={[0.02, baseH, L]} />{baseMat}</mesh>
      <mesh position={[W / 2 - 0.01, baseH / 2, 0]}><boxGeometry args={[0.02, baseH, L]} />{baseMat}</mesh>
      {/* Walls have real openings where doors and windows are, so sunlight comes through them. */}
      {['N', 'S', 'E', 'W'].map((k) => (
        <mesh key={k} geometry={geos[k]} position={lay[k].pos} rotation={[0, lay[k].rotY, 0]} castShadow renderOrder={2}>
          <meshStandardMaterial color={room.wallColor} transparent={!inside} opacity={wallOpacity} side={THREE.DoubleSide} depthWrite={inside} roughness={0.95} />
        </mesh>
      ))}
      {/* Ceiling: always blocks sunlight (light may only enter through windows). It is invisible from
          outside, and drawn as a real ceiling when you walk inside. */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow raycast={() => null}>
        <planeGeometry args={[W + 0.4, L + 0.4]} />
        {inside ? (
          <meshStandardMaterial color="#f7f2e8" emissive="#e8e0d0" emissiveIntensity={0.55} side={THREE.DoubleSide} />
        ) : (
          <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
        )}
      </mesh>
    </group>
  )
}

// ---------- light ----------
function SunLight({ sun, room }) {
  const { width: W, length: L, height: H } = room
  const st = sunState(sun)
  const R = Math.hypot(W, L, H) / 2 + 0.6
  const dist = R * 3
  const lightRef = useRef()
  const target = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    target.position.set(0, H / 3, 0)
    target.updateMatrixWorld()
    const l = lightRef.current
    if (!l) return
    const c = l.shadow.camera
    c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 0.5; c.far = dist + R * 2
    c.updateProjectionMatrix()
  }, [R, dist, H, target])
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={lightRef} target={target} color={st.color} intensity={st.intensity} castShadow
        position={[st.dir[0] * dist, st.dir[1] * dist + H / 3, st.dir[2] * dist]}
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.04}
      />
    </>
  )
}

function Lamps({ items, on }) {
  if (!on) return null
  const lights = items.filter((it) => CATALOG_BY_TYPE[it.type]?.light).slice(0, 8)
  return lights.map((it) => {
    const l = CATALOG_BY_TYPE[it.type].light
    const lx = (l.x || 0) * it.w
    const lz = (l.z || 0) * it.d
    const c = Math.cos(it.rot)
    const s = Math.sin(it.rot)
    return (
      <pointLight key={it.id} color="#ffd9a0" intensity={l.intensity} distance={7} decay={2}
        position={[it.x + lx * c + lz * s, (it.elev || 0) + it.h * l.y, it.z - lx * s + lz * c]} />
    )
  })
}

// Ends a drag/resize whenever the mouse button is released. This listener lives for the whole session:
// attaching it only after React re-rendered missed quick clicks (released before the listener existed),
// which left the piece "stuck" to the cursor and made the next click misbehave.
function PointerRelease() {
  useEffect(() => {
    const end = () => {
      const st = useDesign.getState()
      if (st.dragging) st.endDrag()
      if (st.resizing) st.endResize()
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => { window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end) }
  }, [])
  return null
}

// ---------- dragging ----------
// Dollhouse / top view: the piece follows the cursor on the floor.
// Walking inside: the camera sits low, so the floor under the cursor is far away and a tiny mouse move
// would fling the piece (or flip it when the cursor passes the horizon). Instead the piece moves in the
// screen directions (right / away) by the distance the cursor travelled, scaled to its distance.
function DragController() {
  const { camera, gl } = useThree()
  const dragging = useDesign((s) => s.dragging)
  useEffect(() => {
    if (!dragging) return
    const walking = useDesign.getState().view === 'walk' && camera.isPerspectiveCamera
    let move
    if (walking) {
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir)
      const fwd = new THREE.Vector3(dir.x, 0, dir.z)
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1)
      fwd.normalize()
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x)
      const dist = Math.max(0.8, Math.hypot(dragging.ix - camera.position.x, dragging.iz - camera.position.z))
      const k = (2 * dist * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, gl.domElement.clientHeight)
      move = (e) => {
        const dxp = e.clientX - dragging.sx
        const dyp = e.clientY - dragging.sy
        useDesign.getState().moveLive(
          dragging.id,
          dragging.ix + right.x * dxp * k - fwd.x * dyp * k,
          dragging.iz + right.z * dxp * k - fwd.z * dyp * k,
        )
      }
    } else {
      const ray = new THREE.Raycaster()
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(dragging.planeY || 0))
      const v = new THREE.Vector3()
      move = (e) => {
        const r = gl.domElement.getBoundingClientRect()
        const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        if (ray.ray.intersectPlane(plane, v)) useDesign.getState().moveLive(dragging.id, v.x - dragging.dx, v.z - dragging.dz)
      }
    }
    const up = () => useDesign.getState().endDrag()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [dragging, camera, gl])
  return null
}

// ---------- resizing by dragging the handles on a selected piece ----------
const snap05 = (v) => Math.round(v / 0.05) * 0.05
// fingers are less precise than a mouse, so handles are bigger on touch screens
const COARSE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

// Size handles: small rounded squares that always face the camera and keep the same size on screen.
// The visible square is tiny so it never hides the piece; an invisible, larger circle around it is the grab area
// (bigger on touch screens). Sizes below are in screen pixels.
const HANDLE = COARSE ? { vis: 6, hit: 24 } : { vis: 4, hit: 13 }
function roundedSquare(half, r) {
  const s = new THREE.Shape()
  const x = -half
  const y = -half
  const w = half * 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + w - r); s.quadraticCurveTo(x + w, y + w, x + w - r, y + w)
  s.lineTo(x + r, y + w); s.quadraticCurveTo(x, y + w, x, y + w - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return new THREE.ShapeGeometry(s)
}
const handleOuter = roundedSquare(HANDLE.vis + 1.6, 2.2)
const handleInner = roundedSquare(HANDLE.vis, 1.4)
const handleHit = new THREE.CircleGeometry(HANDLE.hit, 14)

function Handle({ position, cursor, onStart }) {
  const ref = useRef()
  const [hover, setHover] = useState(false)
  const { camera, size } = useThree()
  useFrame(() => {
    const g = ref.current
    if (!g) return
    g.quaternion.copy(camera.quaternion) // face the camera
    const perPixel = camera.isOrthographicCamera ? 1 / camera.zoom : (2 * camera.position.distanceTo(g.position) * Math.tan((camera.fov * Math.PI) / 360)) / size.height
    g.scale.setScalar(perPixel * (hover ? 1.35 : 1))
  })
  return (
    <group ref={ref} position={position}
      onPointerDown={(e) => { e.stopPropagation(); onStart(e) }}
      onPointerOver={() => { setHover(true); document.body.style.cursor = cursor }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
      <mesh geometry={handleHit} renderOrder={20} userData={{ isHandle: true }}>
        <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} />
      </mesh>
      <mesh geometry={handleOuter} renderOrder={21} userData={{ isHandle: true }}>
        <meshBasicMaterial color="#b4532f" transparent opacity={0.9} depthTest={false} />
      </mesh>
      <mesh geometry={handleInner} renderOrder={22} position={[0, 0, 0.001]} userData={{ isHandle: true }}>
        <meshBasicMaterial color={hover ? '#b4532f' : '#ffffff'} transparent opacity={0.92} depthTest={false} />
      </mesh>
    </group>
  )
}

// Width and depth handles sit on the sides, the height handle on top. Only the handles that make sense
// for the piece are shown (doors/windows: width + height; hanging lights: width; rugs: width + depth).
function ResizeHandles({ item, view }) {
  const def = CATALOG_BY_TYPE[item.type]
  const startResize = useDesign((s) => s.startResize)
  useEffect(() => () => { document.body.style.cursor = '' }, [])
  if (!def) return null
  const OUT = 0.07 // handles sit just outside the piece, so they never cover it
  const r = item.rot
  const ax = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r))
  const az = new THREE.Vector3(Math.sin(r), 0, Math.cos(r))
  const yMid = (item.elev || 0) + Math.min(item.h / 2, 0.45)
  const c = new THREE.Vector3(item.x, yMid, item.z)
  const base = { id: item.id, planeY: yMid, cx: item.x, cz: item.z, elev: item.elev || 0, out: OUT }
  const side = (kind, axis, sign, half) => {
    const a = axis.clone().multiplyScalar(sign)
    return {
      key: kind + sign,
      pos: c.clone().addScaledVector(a, half + OUT).toArray(),
      cursor: 'ew-resize',
      start: () => startResize({ ...base, kind, axis: a.toArray(), fixed: c.clone().addScaledVector(a, -half).toArray() }),
    }
  }
  const hs = [side('w', ax, 1, item.w / 2), side('w', ax, -1, item.w / 2)]
  if (!def.opening && !def.ceiling) hs.push(side('d', az, 1, item.d / 2), side('d', az, -1, item.d / 2))
  if (view !== 'top' && !def.ceiling && item.h >= 0.1) {
    hs.push({ key: 'h', pos: [item.x, (item.elev || 0) + item.h + OUT, item.z], cursor: 'ns-resize', start: () => startResize({ ...base, kind: 'h' }) })
  }
  return hs.map((h) => <Handle key={h.key} position={h.pos} cursor={h.cursor} onStart={h.start} />)
}

function ResizeController() {
  const { camera, gl } = useThree()
  const resizing = useDesign((s) => s.resizing)
  useEffect(() => {
    if (!resizing) return
    const ray = new THREE.Raycaster()
    const v = new THREE.Vector3()
    const move = (e) => {
      const rect = gl.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera)
      const st = useDesign.getState()
      if (resizing.kind === 'h') {
        const dir = new THREE.Vector3()
        camera.getWorldDirection(dir)
        const n = new THREE.Vector3(dir.x, 0, dir.z)
        if (n.lengthSq() < 1e-4) return
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n.normalize(), new THREE.Vector3(resizing.cx, 0, resizing.cz))
        if (ray.ray.intersectPlane(plane, v)) st.updateItem(resizing.id, { h: clamp(snap05(v.y - resizing.elev - resizing.out), 0.05, 4) })
        return
      }
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -resizing.planeY)
      if (!ray.ray.intersectPlane(plane, v)) return
      const a = new THREE.Vector3(...resizing.axis)
      const fixed = new THREE.Vector3(...resizing.fixed)
      const size = clamp(snap05(v.sub(fixed).dot(a) - resizing.out), 0.1, 6)
      const center = fixed.addScaledVector(a, size / 2)
      st.updateItem(resizing.id, resizing.kind === 'w' ? { w: size, x: center.x, z: center.z } : { d: size, x: center.x, z: center.z })
    }
    const up = () => useDesign.getState().endResize()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [resizing, camera, gl])
  return null
}

function CaptureBridge({ captureRef }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    captureRef.current = () => {
      // saved previews and exported images should not show the blue selection outline
      const hidden = []
      scene.traverse((o) => { if (o.name === 'selection-outline' && o.visible) { o.visible = false; hidden.push(o) } })
      gl.render(scene, camera)
      const url = gl.domElement.toDataURL('image/png')
      hidden.forEach((o) => { o.visible = true })
      return url
    }
    return () => { captureRef.current = null }
  }, [gl, scene, camera, captureRef])
  return null
}

// ---------- camera: dollhouse (orbit), top view, and walking inside the room ----------
function CameraRig({ room, apiRef }) {
  const view = useDesign((s) => s.view)
  const dragging = useDesign((s) => s.dragging)
  const resizing = useDesign((s) => s.resizing)
  const { camera, gl } = useThree()
  const { width: W, length: L, height: H } = room
  const span = Math.max(W, L)
  const minDist = span * 0.45
  const orbit = useRef(null)
  const fly = useRef(null)
  const walk = useRef({ x: 0, z: 0, yaw: 0, pitch: -0.04 })
  const pointer = useRef({ x: 0.5, y: 0.5 })
  const keys = useRef(new Set())
  const look = useRef(null)
  const pendingEnter = useRef(false)
  const fns = useRef({})
  const dollPos = useMemo(() => new THREE.Vector3(span * 0.9, span * 0.85, span * 1.2), [span])
  const dollTarget = useMemo(() => new THREE.Vector3(0, 0.6, 0), [])

  const eyeQuat = (yaw, pitch) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))
  const dollQuat = () => {
    const o = new THREE.Object3D()
    o.position.copy(dollPos)
    o.lookAt(dollTarget)
    return o.quaternion.clone()
  }
  const startFly = (p1, q1, fov1, dur, done) => {
    fly.current = { t: 0, dur, p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov, p1, q1, f1: fov1, done }
  }
  const moveWalk = (fwd, strafe) => {
    const w = walk.current
    const fx = -Math.sin(w.yaw)
    const fz = -Math.cos(w.yaw)
    w.x = clamp(w.x + fx * fwd + Math.cos(w.yaw) * strafe, -W / 2 + 0.25, W / 2 - 0.25)
    w.z = clamp(w.z + fz * fwd - Math.sin(w.yaw) * strafe, -L / 2 + 0.25, L / 2 - 0.25)
  }
  // Stand inside the room at the floor point under the cursor (or the screen centre).
  const enterWalk = (center) => {
    if (!camera.isPerspectiveCamera || fly.current) return
    const ray = new THREE.Raycaster()
    ray.setFromCamera(center ? new THREE.Vector2(0, 0) : new THREE.Vector2(pointer.current.x * 2 - 1, -(pointer.current.y * 2 - 1)), camera)
    const hit = new THREE.Vector3()
    let x = 0
    let z = 0
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) { x = hit.x; z = hit.z }
    x = clamp(x, -W / 2 + 0.4, W / 2 - 0.4)
    z = clamp(z, -L / 2 + 0.4, L / 2 - 0.4)
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    let dx = dir.x
    let dz = dir.z
    if (Math.hypot(dx, dz) < 0.15) { dx = -x; dz = -z; if (Math.hypot(dx, dz) < 0.1) { dx = 0; dz = -1 } }
    // Keep the heading you were looking along, unless a wall is right in front of you:
    // then turn towards the direction with the most open space.
    const free = (yw) => {
      const fx = -Math.sin(yw)
      const fz = -Math.cos(yw)
      const tx = fx > 1e-6 ? (W / 2 - x) / fx : fx < -1e-6 ? (-W / 2 - x) / fx : Infinity
      const tz = fz > 1e-6 ? (L / 2 - z) / fz : fz < -1e-6 ? (-L / 2 - z) / fz : Infinity
      return Math.min(tx, tz)
    }
    let yaw = Math.atan2(-dx, -dz)
    if (free(yaw) < 2.2) {
      const toCenter = Math.hypot(x, z) > 0.3 ? Math.atan2(x, z) : yaw
      yaw = [toCenter, yaw + Math.PI / 2, yaw - Math.PI / 2, yaw + Math.PI].reduce((best, c) => (free(c) > free(best) ? c : best), yaw)
    }
    walk.current = { x, z, yaw, pitch: -0.04 }
    const st = useDesign.getState()
    st.setView('walk')
    startFly(new THREE.Vector3(x, Math.min(EYE, H - 0.3), z), eyeQuat(yaw, -0.04), 72, 0.8, () => useDesign.getState().setInside(true))
  }
  const exitWalk = () => {
    const st = useDesign.getState()
    st.setInside(false)
    startFly(dollPos.clone(), dollQuat(), 50, 0.8, () => useDesign.getState().setView('dollhouse'))
  }
  fns.current = { enterWalk, moveWalk }
  if (typeof window !== 'undefined' && window.__plannerDebug) window.__plannerDebug.camera = camera // test hook, inactive normally

  apiRef.current = {
    setView(v) {
      const st = useDesign.getState()
      if (fly.current) return
      if (v === 'walk') {
        if (st.view === 'walk') return
        if (st.view === 'top') { st.setView('dollhouse'); pendingEnter.current = true } else enterWalk(true)
      } else if (v === 'dollhouse') {
        if (st.view === 'walk') exitWalk()
        else st.setView('dollhouse')
      } else if (v === 'top') {
        st.setInside(false)
        st.setView('top')
      }
    },
    zoom(dir) {
      const st = useDesign.getState()
      if (fly.current) return
      if (st.view === 'walk') { if (st.inside) moveWalk(dir * 0.7, 0); return }
      if (st.view === 'top') { camera.zoom = clamp(camera.zoom * (dir > 0 ? 1.25 : 0.8), 8, 400); camera.updateProjectionMatrix(); return }
      const ctrl = orbit.current
      if (!ctrl) return
      const off = camera.position.clone().sub(ctrl.target)
      const dist = off.length()
      const nd = dist * (dir > 0 ? 0.8 : 1.25)
      if (dir > 0 && nd < minDist) { enterWalk(true); return }
      camera.position.copy(ctrl.target).add(off.multiplyScalar(clamp(nd, minDist, span * 6) / dist))
      ctrl.update()
    },
    reset() {
      const st = useDesign.getState()
      if (st.view === 'dollhouse' && orbit.current) {
        orbit.current.target.copy(dollTarget)
        camera.position.copy(dollPos)
        orbit.current.update()
      } else if (st.view === 'top') {
        camera.zoom = Math.max(20, 640 / span)
        camera.position.set(0, 50, 0)
        camera.updateProjectionMatrix()
      }
    },
  }

  // changing room: back to a clean state
  useEffect(() => {
    fly.current = null
    pendingEnter.current = false
    const st = useDesign.getState()
    if (st.view === 'walk') { st.setView('dollhouse'); st.setInside(false) }
  }, [room.id])

  // wheel + pointer tracking
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e) => {
      const st = useDesign.getState()
      if (st.view === 'walk') {
        e.preventDefault(); e.stopPropagation()
        if (st.inside) fns.current.moveWalk(-e.deltaY * 0.004, 0)
        return
      }
      if (st.view === 'dollhouse' && e.deltaY < 0 && orbit.current && !fly.current) {
        if (camera.position.distanceTo(orbit.current.target) <= minDist * 1.03) {
          e.preventDefault(); e.stopPropagation()
          fns.current.enterWalk(false)
        }
      }
    }
    const onMove = (e) => {
      const r = el.getBoundingClientRect()
      pointer.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
    }
    el.addEventListener('wheel', onWheel, { passive: false, capture: true })
    el.addEventListener('pointermove', onMove)
    return () => { el.removeEventListener('wheel', onWheel, { capture: true }); el.removeEventListener('pointermove', onMove) }
  }, [gl, camera, minDist])

  // look around by dragging (walk mode)
  useEffect(() => {
    const el = gl.domElement
    const down = (e) => {
      const st = useDesign.getState()
      if (st.view === 'walk' && st.inside && e.button === 0) look.current = { x: e.clientX, y: e.clientY }
    }
    const move = (e) => {
      if (!look.current) return
      if (useDesign.getState().dragging) { look.current = null; return }
      const dx = e.clientX - look.current.x
      const dy = e.clientY - look.current.y
      look.current = { x: e.clientX, y: e.clientY }
      walk.current.yaw += dx * 0.0045
      walk.current.pitch = clamp(walk.current.pitch + dy * 0.0045, -1.2, 1.2)
    }
    const up = () => { look.current = null }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [gl])

  // keyboard walking: W A S D / arrows (arrows nudge furniture instead when something is selected), Q E turn
  useEffect(() => {
    const kd = (e) => {
      const st = useDesign.getState()
      if (st.view !== 'walk' || !st.inside || e.ctrlKey || e.metaKey) return
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const k = e.key.toLowerCase()
      const arrow = k.startsWith('arrow')
      if (arrow && st.selectedId) return
      if (arrow || ['w', 'a', 's', 'd', 'q', 'e'].includes(k)) { keys.current.add(k); if (arrow) e.preventDefault() }
    }
    const ku = (e) => keys.current.delete(e.key.toLowerCase())
    const clear = () => keys.current.clear()
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    window.addEventListener('blur', clear)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', clear) }
  }, [])

  useFrame((_, dt) => {
    if (!camera.isPerspectiveCamera) return
    const f = fly.current
    if (f) {
      f.t = Math.min(1, f.t + dt / f.dur)
      const k = ease(f.t)
      camera.position.lerpVectors(f.p0, f.p1, k)
      camera.quaternion.slerpQuaternions(f.q0, f.q1, k)
      camera.fov = f.f0 + (f.f1 - f.f0) * k
      camera.updateProjectionMatrix()
      if (f.t >= 1) { fly.current = null; f.done?.() }
      return
    }
    const st = useDesign.getState()
    if (pendingEnter.current && st.view === 'dollhouse') { pendingEnter.current = false; fns.current.enterWalk(true); return }
    if (st.view === 'walk' && st.inside) {
      const K = keys.current
      let fwd = 0
      let str = 0
      let turn = 0
      if (K.has('w') || K.has('arrowup')) fwd += 1
      if (K.has('s') || K.has('arrowdown')) fwd -= 1
      if (K.has('d')) str += 1
      if (K.has('a')) str -= 1
      if (K.has('arrowleft') || K.has('q')) turn += 1
      if (K.has('arrowright') || K.has('e')) turn -= 1
      if (turn) walk.current.yaw += turn * 1.8 * dt
      if (fwd || str) moveWalk(fwd * 2 * dt, str * 2 * dt)
      const w = walk.current
      camera.position.set(w.x, Math.min(EYE, H - 0.3), w.z)
      camera.quaternion.copy(eyeQuat(w.yaw, w.pitch))
    }
  })

  return (
    <>
      {view !== 'top' ? (
        <PerspectiveCamera key={`p-${room.id}`} makeDefault position={dollPos.toArray()} fov={50} near={0.1} far={300} />
      ) : (
        <OrthographicCamera key={`o-${room.id}`} makeDefault position={[0, 50, 0]} up={[0, 0, -1]} zoom={Math.max(20, 640 / span)} near={0.3} far={200} onUpdate={(c) => c.lookAt(0, 0, 0)} />
      )}
      {view === 'dollhouse' && (
        <OrbitControls ref={orbit} key={`oc-${room.id}`} makeDefault enabled={!dragging && !resizing} enableDamping dampingFactor={0.12}
          maxPolarAngle={Math.PI} minDistance={minDist} maxDistance={span * 6} target={dollTarget} />
      )}
      {view === 'top' && <OrbitControls key={`ot-${room.id}`} makeDefault enabled={!dragging && !resizing} enableRotate={false} target={[0, 0, 0]} />}
    </>
  )
}

export default function Scene({ room, readOnly, captureRef, apiRef, sun }) {
  const view = useDesign((s) => s.view)
  const inside = useDesign((s) => s.inside)
  const selectedId = useDesign((s) => s.selectedId)
  const dragging = useDesign((s) => s.dragging)
  const resizing = useDesign((s) => s.resizing)
  const select = useDesign((s) => s.select)
  const overlaps = useMemo(() => findOverlaps(room.items), [room.items])
  const selected = room.items.find((i) => i.id === selectedId)
  const barRef = useRef(null)
  const showBar = Boolean(selected) && !readOnly && !dragging && !resizing

  return (
    <>
    <Canvas shadows dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, antialias: true }} onPointerMissed={() => select(null)}
      aria-label="3D room view. Drag furniture to move it. Drag empty space to rotate the view.">
      <color attach="background" args={['#efe6da']} />
      <CameraRig room={room} apiRef={apiRef} />
      <hemisphereLight args={['#fff4e0', '#b59a7c', 1.1]} />
      <SunLight sun={sun} room={room} />
      <Lamps items={room.items} on={sun.lamps} />
      <RoomShell room={room} view={view} inside={inside} />
      {room.items.map((it) => (
        <Furniture key={it.id} item={it} selected={it.id === selectedId} colliding={overlaps.has(it.id)} readOnly={readOnly} lampsOn={sun.lamps} />
      ))}
      {showBar && <BarTracker item={selected} view={view} barRef={barRef} />}
      {selected && !readOnly && !dragging && view !== 'walk' && <ResizeHandles key={selected.id} item={selected} view={view} />}
      <ResizeController />
      <PointerRelease />
      <DragController />
      <CaptureBridge captureRef={captureRef} />
    </Canvas>
    {showBar && <QuickBar key={selected.id} ref={barRef} item={selected} />}
    </>
  )
}
