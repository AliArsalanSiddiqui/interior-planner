// All dimensions are stored in METERS. These helpers convert for display and input.
// kind 'room'  -> metric: m,  imperial: ft   (room width/length/height)
// kind 'item'  -> metric: cm, imperial: in   (furniture sizes)
const M_PER_FT = 0.3048
const M_PER_IN = 0.0254

export function unitLabel(units, kind) {
  if (kind === 'room') return units === 'metric' ? 'm' : 'ft'
  return units === 'metric' ? 'cm' : 'in'
}

export function toDisplay(m, units, kind) {
  if (kind === 'room') return units === 'metric' ? m : m / M_PER_FT
  return units === 'metric' ? m * 100 : m / M_PER_IN
}

export function fromDisplay(v, units, kind) {
  if (kind === 'room') return units === 'metric' ? v : v * M_PER_FT
  return units === 'metric' ? v / 100 : v * M_PER_IN
}

export function decimals(kind) {
  return kind === 'room' ? 2 : 0
}

// Human readable length, e.g. "3.70 m", "45 cm", or 12′ 2″
export function formatLength(m, units) {
  if (units === 'metric') return m >= 1 ? `${m.toFixed(2)} m` : `${Math.round(m * 100)} cm`
  const totalIn = Math.round(m / M_PER_IN)
  const ft = Math.floor(totalIn / 12)
  const inch = totalIn % 12
  return inch ? `${ft}\u2032 ${inch}\u2033` : `${ft}\u2032`
}

export function formatSize(w, d, units) {
  return `${formatLength(w, units)} \u00d7 ${formatLength(d, units)}`
}
