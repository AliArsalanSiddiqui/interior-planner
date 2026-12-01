import * as THREE from 'three'

const FIXED = { w: '#f4f1ec', k: '#2b2b2b', a: '#b7d9f2', g: '#4f8a4a', q: '#cfe8f5' }

// Colours for each part role, derived from an item's main colour.
export function roleColors(hex) {
  const main = new THREE.Color(hex)
  return { ...FIXED, m: main, d: main.clone().multiplyScalar(0.62), l: main }
}
