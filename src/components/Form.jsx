// Komponen input kecil yang dipakai ulang di semua form.

export function Field({ label, required, hint, error, id, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <i className="req">*</i>} {hint && <em className="hint">{hint}</em>}
        </label>
      )}
      {children}
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  )
}

export function TextInput({ id, label, required, hint, error, value, onChange, ...rest }) {
  return (
    <Field id={id} label={label} required={required} hint={hint} error={error}>
      <input id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} {...rest} />
    </Field>
  )
}

export function Select({ id, label, required, error, value, onChange, options, placeholder = 'Pilih…' }) {
  return (
    <Field id={id} label={label} required={required} error={error}>
      <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </Field>
  )
}

/** options: array string, atau array {value,label} */
export function RadioGroup({ name, label, required, hint, error, value, onChange, options, vertical }) {
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <div className={`opts ${vertical ? 'vertical' : ''}`} role="radiogroup">
        {opts.map((o) => (
          <label key={o.value} className={`opt ${value === o.value ? 'on' : ''}`}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </Field>
  )
}

export function Stepper({ steps, current }) {
  return (
    <div className="stepper" aria-label={`Langkah ${current + 1} dari ${steps.length}`}>
      {steps.map((s, i) => (
        <div key={s} className={`step ${i < current ? 'done' : ''} ${i === current ? 'on' : ''}`}>
          <span className="dot">{i < current ? '✓' : i + 1}</span>
          <span className="txt">{s}</span>
        </div>
      ))}
    </div>
  )
}
