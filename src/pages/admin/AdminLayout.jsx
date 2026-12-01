import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getSesi, getSettings, logout } from '../../services/api'
import { Toast } from '../../components/Modal'

// Kerangka halaman admin: sidebar + area konten. Semua halaman admin wajib login.
export default function AdminLayout() {
  const sesi = getSesi()
  const navigate = useNavigate()
  const [settings, setSettings] = useState(null)
  const [toast, setToast] = useState('')
  const [menu, setMenu] = useState(false)
  const timer = useRef()

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  const notify = useCallback((pesan) => {
    setToast(pesan)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2500)
  }, [])

  if (!sesi) return <Navigate to="/admin/login" replace />

  const keluar = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin">
      <aside className={`side ${menu ? 'open' : ''}`}>
        <div className="side-logo">
          K-Gen <small>Panel Admin</small>
        </div>
        <nav className="side-nav" onClick={() => setMenu(false)}>
          <NavLink to="/admin" end>Dashboard</NavLink>
          <NavLink to="/admin/peserta">Data Peserta</NavLink>
          <NavLink to="/admin/pengaturan">Pengaturan</NavLink>
          <span className="side-sep" />
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer">Lihat halaman depan ↗</a>
        </nav>
        <div className="side-user">
          <span>Masuk sebagai <b>{sesi.nama}</b></span>
          <button type="button" className="btn ghost sm" onClick={keluar}>Keluar</button>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <button type="button" className="btn ghost sm burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰ Menu</button>
          <span className="muted small">Asma Learning Center · Tes K-Gen</span>
        </div>
        <div className="admin-content">
          {settings ? <Outlet context={{ settings, setSettings, notify }} /> : <p className="muted">Memuat…</p>}
        </div>
      </div>
      <Toast pesan={toast} />
    </div>
  )
}
