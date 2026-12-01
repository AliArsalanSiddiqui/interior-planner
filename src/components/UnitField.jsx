import { useEffect, useState } from 'react'
import { decimals, fromDisplay, toDisplay, unitLabel } from '../lib/units'

// Number input shown in the user's unit system, stored in meters. Commits on blur / Enter.
export default function UnitField({ id, label, valueM, units, kind, min = 0.02, max = 50, onChange, onFocus, disabled }) {
  const fmt = (m) => String(Number(toDisplay(m, units, kind).toFixed(decimals(kind))))
  const [text, setText] = useState(fmt(valueM))
  const [editing, setEditing] = useState(false)
  useEffect(() => { if (!editing) setText(fmt(valueM)) }, [valueM, units, editing]) // eslint-disable-line

  const commit = () => {
    setEditing(false)
    const n = parseFloat(text)
    if (Number.isNaN(n)) return setText(fmt(valueM))
    const m = Math.min(max, Math.max(min, fromDisplay(n, units, kind)))
    onChange(m)
    setText(fmt(m))
  }
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <span className="field-input">
        <input
          id={id}
          inputMode="decimal"
          value={text}
          disabled={disabled}
          onFocus={() => { setEditing(true); onFocus?.() }}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <em>{unitLabel(units, kind)}</em>
      </span>
    </label>
  )
}
