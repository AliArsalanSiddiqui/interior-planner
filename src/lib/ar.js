import * as THREE from 'three'
import { CATALOG_BY_TYPE } from './furniture'
import { buildItemGroup } from './thumbs'

// Pieces that can be previewed in the room with AR (everything except lights that hang from the ceiling).
export const canShowAr = (item) => {
  const def = CATALOG_BY_TYPE[item.type]
  return Boolean(def) && !def.ceiling
}

// Wall pieces (windows, mirrors, curtains, wall art, wall lights) are placed on a wall, the rest on the floor.
export const arPlacement = (item) => {
  const def = CATALOG_BY_TYPE[item.type]
  return def?.opening && item.type !== 'door' ? 'wall' : 'floor'
}

// Builds a real-size (metres) .glb of one piece in its current size, colour and state (e.g. curtains open or closed).
export async function exportItemGLB(item) {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
  const group = buildItemGroup(item)
  // glTF has no "depth offset", so make each later part a hair bigger (under 1 cm). Faces that share a plane
  // then never flicker in the AR view.
  group.children.forEach((m, i) => {
    const e = 0.0003 * (i + 1)
    m.scale.x += e
    m.scale.y += e
    m.scale.z += e
    m.material.polygonOffset = false
  })
  const root = new THREE.Group()
  root.name = item.name
  root.add(group)
  return new Promise((resolve, reject) => {
    new GLTFExporter().parse(root, (buf) => resolve(new Blob([buf], { type: 'model/gltf-binary' })), reject, { binary: true })
  })
}
