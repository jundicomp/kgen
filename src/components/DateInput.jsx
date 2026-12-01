import { useRef, useState } from 'react'
import { Field } from './Form'

// Input tanggal dengan format tetap dd/mm/yyyy (tidak tergantung bahasa browser).
// Nilai yang disimpan tetap ISO (yyyy-mm-dd) agar mudah diolah.
const isoKeTeks = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}
const teksKeIso = (t) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t)
  if (!m) return ''
  const [, d, mo, y] = m
  const dt = new Date(+y, +mo - 1, +d)
  if (dt.getFullYear() !== +y || dt.getMonth() !== +mo - 1 || dt.getDate() !== +d) return ''
  return `${y}-${mo}-${d}`
}
const mask = (raw) => {
  const n = raw.replace(/\D/g, '').slice(0, 8)
  if (n.length <= 2) return n
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`
}

export default function DateInput({ id, label, required, hint, error, value, onChange }) {
  const [teks, setTeks] = useState(() => isoKeTeks(value))
  const [lokal, setLokal] = useState('')
  const picker = useRef(null)

  const ketik = (v) => {
    const t = mask(v)
    setTeks(t)
    const iso = teksKeIso(t)
    setLokal(t.length === 10 && !iso ? 'Tanggal tidak valid.' : '')
    onChange(iso)
  }

  const bukaKalender = () => {
    try {
      picker.current?.showPicker?.()
    } catch {
      picker.current?.focus()
    }
  }

  return (
    <Field id={id} label={label} required={required} hint={hint} error={error || lokal}>
      <div className="date-wrap">
        <input
          id={id}
          className="input"
          inputMode="numeric"
          placeholder="dd/mm/yyyy"
          maxLength={10}
          value={teks}
          onChange={(e) => ketik(e.target.value)}
          aria-invalid={!!(error || lokal)}
          autoComplete="bday"
        />
        <button type="button" className="date-btn" onClick={bukaKalender} aria-label="Pilih dari kalender">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
        </button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden="true" className="date-hidden" value={value || ''} onChange={(e) => { setTeks(isoKeTeks(e.target.value)); setLokal(''); onChange(e.target.value) }} />
      </div>
    </Field>
  )
}
