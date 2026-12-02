import { uid } from './id'

// Furniture is built from simple shapes ("parts") so it can be resized exactly.
// Part positions/sizes are FRACTIONS of the item's width (x), height (y) and depth (z).
// Origin is bottom-centre. Front of the item faces +z.
// t: b box, c cylinder, s sphere.
// c (colour role): m main, d darker main, w white, k black, a blue, g green, q glass, l lit (lamp shade, glows when lamps are on)
const B = (p, s, c = 'm') => ({ t: 'b', p, s, c })
const C = (p, s, c = 'm') => ({ t: 'c', p, s, c })
const S = (p, s, c = 'g') => ({ t: 's', p, s, c })
const legs = (x, z, y, sx, sy, sz, c = 'd') => [
  B([-x, y, -z], [sx, sy, sz], c), B([x, y, -z], [sx, sy, sz], c),
  B([-x, y, z], [sx, sy, sz], c), B([x, y, z], [sx, sy, sz], c),
]

// t = how open the curtains are: 0 closed, 1 fully open (gathered at the sides).
function curtainParts(item, t) {
  const pw = 0.5 - 0.3 * t // width of one panel as a fraction of the whole
  const cx = 0.5 - pw / 2 // distance of a panel's centre from the middle
  const depth = 0.14 + 0.08 * t // bunched curtains are thicker
  const out = [
    B([-0.5, 0.99, 0], [0.012, 0.015, 0.8], 'k'), B([0.5, 0.99, 0], [0.012, 0.015, 0.8], 'k'), B([0, 0.99, 0.28], [1.06, 0.015, 0.08], 'k'),
  ]
  for (const side of [-1, 1]) {
    out.push(B([side * cx, 0.49, 0.28], [pw, 0.98, depth]))
    for (const f of [-1, 1]) out.push(B([side * cx + f * pw * 0.28, 0.49, 0.28 + depth / 2], [pw * 0.2, 0.98, 0.06], 'd'))
  }
  return out
}

export const CATEGORIES = ['All', 'Bedroom', 'Living', 'Dining', 'Kitchen', 'Bath', 'Study', 'Lighting', 'Decor', 'Openings']

// role = which colour of a theme (palette) applies. fixed = never recoloured by themes.
// surface: small things can rest on it. small: can rest on surfaces. ceiling: hangs from the ceiling.
// opening: mounted on a wall (snaps to walls). hole: cuts a hole in the wall (door/window).
// light: { y, x, z (fractions), intensity } gives off light when lamps are on.
export const CATALOG = [
  { type: 'bed-double', name: 'Double bed', cat: 'Bedroom', role: 'upholstery', w: 1.6, d: 2.0, h: 1.0, color: '#7a8fb3',
    parts: [B([0, 0.12, 0], [1, 0.24, 1], 'd'), B([0, 0.34, 0.01], [0.94, 0.2, 0.95], 'w'), B([0, 0.38, 0.18], [0.94, 0.14, 0.6]),
      B([0, 0.5, -0.48], [1, 1, 0.04], 'd'), B([-0.25, 0.47, -0.36], [0.4, 0.08, 0.14], 'w'), B([0.25, 0.47, -0.36], [0.4, 0.08, 0.14], 'w')] },
  { type: 'bed-single', name: 'Single bed', cat: 'Bedroom', role: 'upholstery', w: 0.95, d: 2.0, h: 0.9, color: '#8fb39a',
    parts: [B([0, 0.13, 0], [1, 0.26, 1], 'd'), B([0, 0.37, 0.01], [0.94, 0.22, 0.95], 'w'), B([0, 0.41, 0.18], [0.94, 0.14, 0.6]),
      B([0, 0.5, -0.48], [1, 1, 0.04], 'd'), B([0, 0.52, -0.36], [0.6, 0.08, 0.14], 'w')] },
  { type: 'wardrobe', name: 'Wardrobe', cat: 'Bedroom', role: 'wood', w: 1.2, d: 0.6, h: 2.1, color: '#a67c52',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.5, 0.505], [0.012, 0.96, 0.01], 'd'), B([-0.06, 0.5, 0.51], [0.03, 0.2, 0.02], 'd'), B([0.06, 0.5, 0.51], [0.03, 0.2, 0.02], 'd')] },
  { type: 'dresser', name: 'Dresser', cat: 'Bedroom', role: 'wood', surface: true, w: 1.2, d: 0.5, h: 0.8, color: '#b08968',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.33, 0.505], [0.9, 0.012, 0.01], 'd'), B([0, 0.66, 0.505], [0.9, 0.012, 0.01], 'd')] },
  { type: 'nightstand', name: 'Bedside table', cat: 'Bedroom', role: 'wood', surface: true, w: 0.45, d: 0.4, h: 0.5, color: '#b08968',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.6, 0.505], [0.8, 0.012, 0.01], 'd')] },

  { type: 'sofa-3', name: 'Sofa (3 seater)', cat: 'Living', role: 'upholstery', w: 2.0, d: 0.9, h: 0.85, color: '#6b7f99',
    parts: [B([0, 0.2, 0], [1, 0.4, 1], 'd'), B([0, 0.47, 0.08], [0.8, 0.14, 0.8]), B([0, 0.65, -0.4], [1, 0.7, 0.2]), B([-0.45, 0.5, 0], [0.1, 0.5, 1]), B([0.45, 0.5, 0], [0.1, 0.5, 1])] },
  { type: 'sofa-2', name: 'Sofa (2 seater)', cat: 'Living', role: 'upholstery', w: 1.5, d: 0.9, h: 0.85, color: '#9a6b6b',
    parts: [B([0, 0.2, 0], [1, 0.4, 1], 'd'), B([0, 0.47, 0.08], [0.76, 0.14, 0.8]), B([0, 0.65, -0.4], [1, 0.7, 0.2]), B([-0.44, 0.5, 0], [0.12, 0.5, 1]), B([0.44, 0.5, 0], [0.12, 0.5, 1])] },
  { type: 'armchair', name: 'Armchair', cat: 'Living', role: 'upholstery', w: 0.85, d: 0.85, h: 0.85, color: '#7d9a6b',
    parts: [B([0, 0.2, 0], [1, 0.4, 1], 'd'), B([0, 0.47, 0.08], [0.7, 0.14, 0.8]), B([0, 0.65, -0.4], [1, 0.7, 0.2]), B([-0.42, 0.5, 0], [0.16, 0.5, 1]), B([0.42, 0.5, 0], [0.16, 0.5, 1])] },
  { type: 'pouf', name: 'Pouf', cat: 'Living', role: 'upholstery', w: 0.5, d: 0.5, h: 0.4, color: '#c9a45c',
    parts: [C([0, 0.45, 0], [1, 0.9, 1]), C([0, 0.96, 0], [0.88, 0.08, 0.88], 'd')] },
  { type: 'coffee-table', name: 'Coffee table', cat: 'Living', role: 'wood', surface: true, w: 1.1, d: 0.6, h: 0.42, color: '#8b6b4a',
    parts: [B([0, 0.93, 0], [1, 0.14, 1]), ...legs(0.44, 0.4, 0.43, 0.08, 0.86, 0.1)] },
  { type: 'side-table', name: 'Side table', cat: 'Living', role: 'wood', surface: true, w: 0.45, d: 0.45, h: 0.5, color: '#9c7a54',
    parts: [C([0, 0.94, 0], [1, 0.12, 1]), C([0, 0.45, 0], [0.12, 0.9, 0.12], 'd'), C([0, 0.02, 0], [0.7, 0.04, 0.7], 'd')] },
  { type: 'tv-unit', name: 'TV unit', cat: 'Living', role: 'wood', surface: true, w: 1.5, d: 0.4, h: 0.5, color: '#5b4636',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.5, 0.505], [0.012, 0.9, 0.01], 'd')] },
  { type: 'tv', name: 'Television', cat: 'Living', role: 'fixed', small: true, prefer: 'tv-unit', w: 1.2, d: 0.08, h: 0.7, color: '#222222',
    parts: [B([0, 0.55, 0], [1, 0.9, 1], 'k'), B([0, 0.05, 0], [0.25, 0.1, 3], 'k')] },
  { type: 'bookshelf', name: 'Bookshelf', cat: 'Living', role: 'wood', surface: true, w: 0.9, d: 0.3, h: 1.8, color: '#9c7a54',
    parts: [B([-0.48, 0.5, 0], [0.04, 1, 1]), B([0.48, 0.5, 0], [0.04, 1, 1]), B([0, 0.5, -0.48], [1, 1, 0.04]),
      ...[0.015, 0.25, 0.5, 0.75, 0.985].map((y) => B([0, y, 0], [1, 0.03, 1]))] },

  { type: 'dining-table', name: 'Dining table', cat: 'Dining', role: 'wood', surface: true, w: 1.6, d: 0.9, h: 0.75, color: '#8b6b4a',
    parts: [B([0, 0.97, 0], [1, 0.06, 1]), ...legs(0.45, 0.42, 0.47, 0.06, 0.94, 0.08)] },
  { type: 'chair', name: 'Chair', cat: 'Dining', role: 'wood', w: 0.45, d: 0.45, h: 0.9, color: '#a67c52',
    parts: [B([0, 0.5, 0], [1, 0.07, 1]), ...legs(0.42, 0.42, 0.23, 0.1, 0.46, 0.1), B([0, 0.77, -0.45], [1, 0.45, 0.1])] },
  { type: 'sideboard', name: 'Sideboard', cat: 'Dining', role: 'wood', surface: true, w: 1.5, d: 0.45, h: 0.85, color: '#7a5c42',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([-0.17, 0.5, 0.505], [0.012, 0.85, 0.01], 'd'), B([0.17, 0.5, 0.505], [0.012, 0.85, 0.01], 'd')] },

  { type: 'counter', name: 'Kitchen counter', cat: 'Kitchen', role: 'neutral', surface: true, w: 1.2, d: 0.6, h: 0.9, color: '#c9c2b8',
    parts: [B([0, 0.46, 0], [1, 0.92, 1]), B([0, 0.96, 0.02], [1.02, 0.08, 1.04], 'k')] },
  { type: 'fridge', name: 'Fridge', cat: 'Kitchen', role: 'fixed', w: 0.7, d: 0.7, h: 1.8, color: '#d9dde1',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.64, 0.505], [0.96, 0.008, 0.01], 'd'), B([-0.38, 0.8, 0.52], [0.04, 0.2, 0.03], 'k'), B([-0.38, 0.45, 0.52], [0.04, 0.2, 0.03], 'k')] },
  { type: 'stove', name: 'Cooking range', cat: 'Kitchen', role: 'fixed', w: 0.6, d: 0.6, h: 0.9, color: '#b8bcc2',
    parts: [B([0, 0.46, 0], [1, 0.92, 1]), B([0, 0.93, 0], [1, 0.04, 1], 'k'), C([-0.22, 0.96, -0.2], [0.28, 0.02, 0.28], 'd'), C([0.22, 0.96, -0.2], [0.28, 0.02, 0.28], 'd'), C([-0.22, 0.96, 0.2], [0.28, 0.02, 0.28], 'd'), C([0.22, 0.96, 0.2], [0.28, 0.02, 0.28], 'd')] },

  { type: 'toilet', name: 'Toilet', cat: 'Bath', role: 'fixed', w: 0.4, d: 0.7, h: 0.75, color: '#f4f1ec',
    parts: [B([0, 0.25, 0.15], [1, 0.5, 0.7], 'w'), B([0, 0.65, -0.38], [0.95, 0.5, 0.24], 'w'), B([0, 0.52, 0.15], [0.95, 0.05, 0.65], 'w')] },
  { type: 'vanity', name: 'Vanity with sink', cat: 'Bath', role: 'neutral', w: 0.6, d: 0.5, h: 0.85, color: '#9aa6b2',
    parts: [B([0, 0.46, 0], [1, 0.92, 1]), B([0, 0.95, 0], [0.7, 0.06, 0.7], 'w'), B([0, 1.1, -0.35], [0.06, 0.15, 0.06], 'k')] },
  { type: 'bathtub', name: 'Bathtub', cat: 'Bath', role: 'fixed', w: 1.7, d: 0.75, h: 0.55, color: '#f4f1ec',
    parts: [B([0, 0.5, 0], [1, 1, 1], 'w'), B([0, 0.99, 0], [0.92, 0.04, 0.86], 'a')] },
  { type: 'shower', name: 'Shower tray', cat: 'Bath', role: 'fixed', w: 0.9, d: 0.9, h: 0.1, color: '#e6e9ec',
    parts: [B([0, 0.5, 0], [1, 1, 1], 'w'), B([0, 1.0, 0], [0.8, 0.05, 0.8], 'a')] },

  { type: 'desk', name: 'Desk', cat: 'Study', role: 'wood', surface: true, w: 1.4, d: 0.7, h: 0.75, color: '#a68a64',
    parts: [B([0, 0.97, 0], [1, 0.06, 1]), B([-0.46, 0.46, 0], [0.06, 0.92, 0.9], 'd'), B([0.46, 0.46, 0], [0.06, 0.92, 0.9], 'd')] },
  { type: 'office-chair', name: 'Office chair', cat: 'Study', role: 'upholstery', w: 0.55, d: 0.55, h: 1.0, color: '#333b45',
    parts: [C([0, 0.04, 0], [0.9, 0.04, 0.9], 'k'), C([0, 0.25, 0], [0.08, 0.5, 0.08], 'k'), B([0, 0.5, 0], [1, 0.08, 1]), B([0, 0.77, -0.45], [0.9, 0.45, 0.1])] },

  // ---- lighting ----
  { type: 'floor-lamp', name: 'Floor lamp', cat: 'Lighting', role: 'accent', w: 0.35, d: 0.35, h: 1.6, color: '#f2d98c', light: { y: 0.88, intensity: 5 },
    parts: [C([0, 0.01, 0], [0.8, 0.02, 0.8], 'k'), C([0, 0.5, 0], [0.06, 1, 0.06], 'k'), C([0, 0.9, 0], [1, 0.2, 1], 'l')] },
  { type: 'arc-lamp', name: 'Arc floor lamp', cat: 'Lighting', role: 'accent', w: 0.4, d: 1.4, h: 2.0, color: '#f2d98c', light: { y: 0.9, z: 0.14, intensity: 5 },
    parts: [B([0, 0.01, -0.44], [1, 0.02, 0.16], 'k'), C([0, 0.5, -0.44], [0.12, 1, 0.04], 'k'), B([0, 0.985, -0.18], [0.12, 0.02, 0.58], 'k'), C([0, 0.93, 0.14], [0.9, 0.1, 0.28], 'l')] },
  { type: 'table-lamp', name: 'Table lamp', cat: 'Lighting', role: 'accent', small: true, prefer: 'nightstand', w: 0.25, d: 0.25, h: 0.45, color: '#f2d98c', light: { y: 0.75, intensity: 2.5 },
    parts: [C([0, 0.04, 0], [0.7, 0.08, 0.7], 'k'), C([0, 0.35, 0], [0.12, 0.6, 0.12], 'k'), C([0, 0.78, 0], [1, 0.42, 1], 'l')] },
  { type: 'desk-lamp', name: 'Desk lamp', cat: 'Lighting', role: 'accent', small: true, prefer: 'desk', w: 0.2, d: 0.28, h: 0.42, color: '#e8c36a', light: { y: 0.8, z: 0.1, intensity: 2 },
    parts: [C([0, 0.03, -0.3], [0.7, 0.06, 0.5], 'k'), B([0, 0.45, -0.3], [0.08, 0.85, 0.08], 'k'), C([0, 0.85, 0.05], [0.9, 0.25, 0.7], 'l')] },
  { type: 'pendant', name: 'Pendant light', cat: 'Lighting', role: 'accent', ceiling: true, noCollide: true, w: 0.45, d: 0.45, h: 1.0, color: '#d9c7a8', light: { y: 0.15, intensity: 6 },
    parts: [C([0, 0.65, 0], [0.02, 0.7, 0.02], 'k'), C([0, 0.18, 0], [1, 0.36, 1], 'l')] },
  { type: 'ceiling-light', name: 'Ceiling light', cat: 'Lighting', role: 'trim', ceiling: true, noCollide: true, w: 0.5, d: 0.5, h: 0.08, color: '#fbf6ea', light: { y: 0, intensity: 6 },
    parts: [C([0, 0.5, 0], [1, 1, 1], 'l')] },
  { type: 'chandelier', name: 'Chandelier', cat: 'Lighting', role: 'accent', ceiling: true, noCollide: true, w: 0.8, d: 0.8, h: 0.8, color: '#e0c98c', light: { y: 0.28, intensity: 8 },
    parts: [C([0, 0.7, 0], [0.03, 0.6, 0.03], 'k'), C([0, 0.2, 0], [1, 0.05, 1], 'k'), S([0.4, 0.28, 0], [0.14, 0.14, 0.14], 'l'), S([-0.4, 0.28, 0], [0.14, 0.14, 0.14], 'l'), S([0, 0.28, 0.4], [0.14, 0.14, 0.14], 'l'), S([0, 0.28, -0.4], [0.14, 0.14, 0.14], 'l')] },
  { type: 'sconce', name: 'Wall light', cat: 'Lighting', role: 'accent', opening: true, noCollide: true, w: 0.16, d: 0.16, h: 0.26, elev: 1.6, color: '#f2d98c', light: { y: 0.55, z: 0.1, intensity: 3 },
    parts: [B([0, 0.5, -0.42], [0.6, 1, 0.16], 'k'), B([0, 0.55, 0.05], [0.7, 0.7, 0.6], 'l')] },

  // ---- decor ----
  { type: 'rug', name: 'Rug', cat: 'Decor', role: 'accent', noCollide: true, w: 2.0, d: 1.4, h: 0.02, color: '#b5651d',
    parts: [B([0, 0.5, 0], [1, 1, 1])] },
  { type: 'plant', name: 'Potted plant', cat: 'Decor', role: 'fixed', small: true, prefer: 'sideboard', w: 0.4, d: 0.4, h: 1.0, color: '#8c5a3c',
    parts: [C([0, 0.12, 0], [0.9, 0.24, 0.9], 'd'), S([0, 0.6, 0], [1, 0.7, 1], 'g')] },
  { type: 'vase', name: 'Vase', cat: 'Decor', role: 'accent', small: true, prefer: 'coffee-table', w: 0.18, d: 0.18, h: 0.35, color: '#6f8fa8',
    parts: [C([0, 0.4, 0], [0.9, 0.8, 0.9]), C([0, 0.88, 0], [0.45, 0.24, 0.45])] },
  { type: 'books', name: 'Stack of books', cat: 'Decor', role: 'accent', small: true, prefer: 'bookshelf', w: 0.26, d: 0.2, h: 0.12, color: '#a0522d',
    parts: [B([0, 0.17, 0], [1, 0.33, 1]), B([0.02, 0.5, 0], [0.92, 0.33, 0.95], 'w'), B([-0.02, 0.83, 0], [0.95, 0.33, 0.9], 'd')] },
  { type: 'laptop', name: 'Laptop', cat: 'Decor', role: 'fixed', small: true, prefer: 'desk', w: 0.34, d: 0.24, h: 0.24, color: '#9aa3ad',
    parts: [B([0, 0.04, 0.05], [1, 0.08, 0.9], 'm'), B([0, 0.5, -0.45], [1, 0.9, 0.06], 'k')] },
  { type: 'wall-art', name: 'Wall art', cat: 'Decor', role: 'accent', opening: true, noCollide: true, w: 0.8, d: 0.04, h: 0.6, elev: 1.3, color: '#c97b5b',
    parts: [B([0, 0.5, 0], [1, 1, 1], 'd'), B([0, 0.5, 0.5], [0.88, 0.86, 0.1], 'w'), B([-0.15, 0.45, 0.55], [0.4, 0.45, 0.1]), B([0.22, 0.6, 0.55], [0.26, 0.28, 0.1], 'a')] },
  { type: 'mirror', name: 'Mirror', cat: 'Decor', role: 'wood', opening: true, noCollide: true, w: 0.6, d: 0.04, h: 1.6, elev: 0.2, color: '#a67c52',
    parts: [B([0, 0.5, 0], [1, 1, 1]), B([0, 0.5, 0.5], [0.88, 0.94, 0.1], 'a')] },
  // Curtains hang about 20 cm in front of the wall, clear of a window sill (which sticks out ~16 cm), with rod brackets back to the wall.
  // Curtains hang about 20 cm in front of the wall, clear of a window sill (which sticks out ~16 cm), with rod brackets back to the wall.
  // Their shape depends on item.open: open = bunched at both sides, closed = meeting in the middle.
  { type: 'curtains', name: 'Curtains', cat: 'Decor', role: 'accent', opening: true, noCollide: true, w: 1.8, d: 0.26, h: 2.4, elev: 0.05, color: '#c9b79c', open: true,
    parts: curtainParts },

  // ---- openings ----
  { type: 'door', name: 'Door', cat: 'Openings', role: 'trim', opening: true, hole: true, noCollide: true, w: 0.9, d: 0.1, h: 2.1, color: '#9b6b43',
    parts: [B([0, 0.49, 0], [0.94, 0.98, 0.8]), B([-0.485, 0.5, 0], [0.03, 1, 1], 'w'), B([0.485, 0.5, 0], [0.03, 1, 1], 'w'), B([0, 0.99, 0], [1, 0.03, 1], 'w'),
      B([0, 0.72, 0.5], [0.64, 0.3, 0.1], 'd'), B([0, 0.3, 0.5], [0.64, 0.4, 0.1], 'd'), B([0.36, 0.48, 0.6], [0.06, 0.025, 0.6], 'k')] },
  { type: 'window', name: 'Window', cat: 'Openings', role: 'trim', opening: true, hole: true, noCollide: true, w: 1.2, d: 0.1, h: 1.1, elev: 1.0, color: '#f4f1ec',
    parts: [B([0, 0.97, 0], [1, 0.06, 1]), B([0, 0.03, 0], [1, 0.06, 1]), B([-0.485, 0.5, 0], [0.03, 1, 1]), B([0.485, 0.5, 0], [0.03, 1, 1]),
      B([0, 0.5, 0], [0.025, 0.9, 0.6]), B([0, 0.5, 0], [0.94, 0.03, 0.6]), B([0, 0.5, 0], [0.94, 0.88, 0.12], 'q'), B([0, 0.0, 0.7], [1.1, 0.04, 0.9])] },
]

// Parts of an item (some pieces, like curtains, change shape).
export const partsOf = (def, item, t) => (typeof def.parts === 'function' ? def.parts(item, t ?? (item.open === false ? 0 : 1)) : def.parts)

export const CATALOG_BY_TYPE = Object.fromEntries(CATALOG.map((c) => [c.type, c]))

// A theme (palette) recolours items by their role.
export function colorFor(def, palette) {
  if (palette && def.role && def.role !== 'fixed' && palette[def.role]) return palette[def.role]
  return def.color
}

export function makeItem(type, palette) {
  const def = CATALOG_BY_TYPE[type]
  return {
    id: uid(), type, name: def.name, x: 0, z: 0, rot: 0, onId: null,
    w: def.w, d: def.d, h: def.h, color: colorFor(def, palette), elev: def.elev || 0,
    ...(def.open !== undefined ? { open: def.open } : {}),
  }
}
