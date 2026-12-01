import { CATALOG_BY_TYPE } from './furniture'

// Colour themes. Each one colours the walls, the floor and every piece of furniture by role,
// so a room looks "colour coded". Inspired by combinations designers are using in 2026:
// sage + cream, sage + terracotta, navy + terracotta, warm neutrals, forest + brass, etc.
export const PALETTE_TAGS = ['All', 'Minimal', 'Cosy', 'Colourful', 'Cool', 'Dark']

export const PALETTES = [
  { id: 'sage-cream', name: 'Sage & Cream', tag: 'Cool', vibe: 'Calm and fresh',
    wall: '#e6ebdf', floor: '#cdb28a', upholstery: '#7d9a7a', wood: '#efe7d8', accent: '#4d6b4a', neutral: '#f5f0e6', trim: '#faf6ee' },
  { id: 'sage-terracotta', name: 'Sage & Terracotta', tag: 'Colourful', vibe: 'Earthy and warm',
    wall: '#e8ecdf', floor: '#c4966a', upholstery: '#7f9c7a', wood: '#cda57d', accent: '#c4623d', neutral: '#f2e8da', trim: '#fbf5ea' },
  { id: 'navy-terracotta', name: 'Navy & Terracotta', tag: 'Colourful', vibe: 'Rich and balanced',
    wall: '#eceff3', floor: '#b98a5e', upholstery: '#2f4a7a', wood: '#e6d5bc', accent: '#c4623d', neutral: '#f4efe6', trim: '#fbf8f2' },
  { id: 'warm-neutrals', name: 'Warm Neutrals', tag: 'Cosy', vibe: 'Greige, oatmeal and caramel',
    wall: '#efe6d8', floor: '#b98e63', upholstery: '#a98a6b', wood: '#7a5a40', accent: '#d6c4a8', neutral: '#f6efe4', trim: '#faf5ec' },
  { id: 'scandi-minimal', name: 'Scandi Minimal', tag: 'Minimal', vibe: 'Light, bright and simple',
    wall: '#f4f2ee', floor: '#dcc6a1', upholstery: '#bdb8b0', wood: '#eadcc2', accent: '#3a3a3a', neutral: '#ffffff', trim: '#ffffff' },
  { id: 'japandi', name: 'Japandi', tag: 'Minimal', vibe: 'Quiet wood and stone',
    wall: '#ece4d8', floor: '#cdb08a', upholstery: '#8f8878', wood: '#b79267', accent: '#3a3732', neutral: '#f2ece1', trim: '#f8f3e9' },
  { id: 'blush-navy', name: 'Blush & Navy', tag: 'Colourful', vibe: 'Soft with deep contrast',
    wall: '#f4e4de', floor: '#c9a67f', upholstery: '#2b3f66', wood: '#8a6446', accent: '#e3a99a', neutral: '#f7efe9', trim: '#fff8f3' },
  { id: 'coastal-blue', name: 'Coastal Blue', tag: 'Cool', vibe: 'Airy like the seaside',
    wall: '#e1edf2', floor: '#d3bd98', upholstery: '#5a86a8', wood: '#f1ece1', accent: '#e0c27a', neutral: '#f6f3ec', trim: '#ffffff' },
  { id: 'olive-oatmeal', name: 'Olive & Oatmeal', tag: 'Cosy', vibe: 'Natural and grounded',
    wall: '#ede7d6', floor: '#bf9a6d', upholstery: '#7b7f45', wood: '#8a6d4b', accent: '#c4623d', neutral: '#f2ead8', trim: '#faf5e8' },
  { id: 'mocha-clay', name: 'Mocha & Clay', tag: 'Cosy', vibe: 'Chocolate with clay accents',
    wall: '#eadbcb', floor: '#a47c58', upholstery: '#7d5a45', wood: '#5d4132', accent: '#c8825f', neutral: '#f3e8da', trim: '#f9f1e5' },
  { id: 'bold-orange-navy', name: 'Bold Orange & Navy', tag: 'Colourful', vibe: 'Playful and energetic',
    wall: '#f5efe3', floor: '#c9a67f', upholstery: '#d9531e', wood: '#e9dcc3', accent: '#1f2f55', neutral: '#f5efe3', trim: '#ffffff' },
  { id: 'charcoal-sand', name: 'Charcoal & Sand', tag: 'Dark', vibe: 'Modern and grounded',
    wall: '#dcd5c9', floor: '#9c8467', upholstery: '#4a4d52', wood: '#d8c8a9', accent: '#b89968', neutral: '#efe9de', trim: '#f7f3ea' },
  { id: 'forest-brass', name: 'Forest & Brass', tag: 'Dark', vibe: 'Moody and luxurious',
    wall: '#35493b', floor: '#7a573a', upholstery: '#b38b4a', wood: '#4a3426', accent: '#d9c8a4', neutral: '#e8dfcc', trim: '#efe7d6' },
]

export const paletteById = (id) => PALETTES.find((p) => p.id === id) || null

export function applyPaletteToRoom(room, palette) {
  if (!palette) return room
  return {
    ...room,
    paletteId: palette.id,
    wallColor: palette.wall,
    floorColor: palette.floor,
    items: room.items.map((it) => {
      const def = CATALOG_BY_TYPE[it.type]
      if (!def || !def.role || def.role === 'fixed' || !palette[def.role]) return it
      return { ...it, color: palette[def.role] }
    }),
  }
}
