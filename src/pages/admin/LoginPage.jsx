
import { useState } from 'react'
import { Navigate, useNavigate, useLocation, Link } from 'react-router-dom'
import { TextInput } from '../../components/Form'
import { login, getSesi, MODE_DEMO } from '../../services/api'
import StatusKoneksi from '../../components/StatusKoneksi'

export default function LoginPage() {
  const navigate = useNavigate()
  const pesanAwal = useLocation().state?.pesan || ''
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  if (getSesi()) return <Navigate to="/admin" replace />

  const masuk = async (e) => {
    e.preventDefault()
    if (!u || !p) return setErr('Isi username dan kata sandi.')
    setLoading(true)
    try {
      await login(u.trim(), p)
      navigate('/admin', { replace: true })
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login" onSubmit={masuk} noValidate>
        <div className="login-logo">K-Gen</div>
        <h1>Login admin</h1>

        <StatusKoneksi />

        <p className="muted small">Khusus pengelola Asma Learning Center.</p>
        <TextInput id="u" label="Username" value={u} onChange={(v) => { setU(v); setErr('') }} autoComplete="username" />
        <TextInput id="p" type="password" label="Kata sandi" value={p} onChange={(v) => { setP(v); setErr('') }} autoComplete="current-password" />
        {!err && pesanAwal && <div className="warn">{pesanAwal}</div>}
        {err && <div className="error">{err}</div>}
        <button className="btn full mt" disabled={loading}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
        {MODE_DEMO && <p className="note">Mode demo (data di browser ini): username <b>admin</b>, kata sandi <b>admin123</b>.</p>}
        <Link to="/" className="small">← Kembali ke halaman depan</Link>
      </form>
    </div>
  )
}
