// north 180: the bottom wall of the plan faces north, so the top wall (where windows usually are) faces south and gets sun.
export const SUN_DEFAULT = { on: true, time: 15, north: 180, lamps: false }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t

export function fmtTime(t) {
  const h = Math.floor(t)
  const m = Math.round((t - h) * 60)
  const hh = ((h + 11) % 12) + 1
  return `${hh}:${String(m === 60 ? 0 : m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

// Sun position from the time of day (sun rises in the east, is in the south at about 1 pm, sets in the west).
// `north` = which way true north points in the plan: 0 = top wall, 90 = right wall, 180 = bottom, 270 = left.
export function sunState(sun) {
  const t = clamp(sun.time, 6, 20)
  const elev = 4 + 58 * Math.sin((Math.PI * (t - 6)) / 14)
  const az = 90 + (180 * (t - 6)) / 14
  const phi = ((sun.north + az) * Math.PI) / 180
  const e = (elev * Math.PI) / 180
  const dir = [Math.sin(phi) * Math.cos(e), Math.sin(e), -Math.cos(phi) * Math.cos(e)]
  const k = clamp((elev - 4) / 30, 0, 1)
  const rgb = [mix(255, 255, k), mix(176, 244, k), mix(102, 224, k)].map(Math.round)
  const color = `rgb(${rgb.join(',')})`
  const intensity = sun.on ? 2.6 * clamp((elev - 2) / 20, 0.18, 1) : 0
  return { dir, elev, color, intensity }
}
