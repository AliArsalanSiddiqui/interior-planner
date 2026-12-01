export default function UnitToggle({ units, onChange }) {
  return (
    <div className="segmented" role="group" aria-label="Measurement units">
      <button type="button" aria-pressed={units === 'metric'} className={units === 'metric' ? 'on' : ''} onClick={() => onChange('metric')}>Metric (m / cm)</button>
      <button type="button" aria-pressed={units === 'imperial'} className={units === 'imperial' ? 'on' : ''} onClick={() => onChange('imperial')}>Feet &amp; inches</button>
    </div>
  )
}
