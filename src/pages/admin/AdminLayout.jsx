import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getSesi, getSettingsAdmin, logout, MODE_DEMO } from '../../services/api'
import { Toast } from '../../components/Modal'
import StatusKoneksi from '../../components/StatusKoneksi'
import { IconDashboard, IconUsers, IconForm, IconSettings, IconExternal, IconLogout, IconMenu, IconX, IconKey, IconShield } from '../../components/Icons'

const KEY_CIUT = 'kgen.sidebarCiut'
const MENU = [
  { to: '/admin', end: true, label: 'Dashboard', Icon: IconDashboard },
  { to: '/admin/peserta', label: 'Data Peserta', Icon: IconUsers },
  { to: '/admin/form', label: 'Edit Form', Icon: IconForm },
  { to: '/admin/rumus', label: 'Kunci & Rumus', Icon: IconKey },
  { to: '/admin/pengaturan', label: 'Pengaturan', Icon: IconSettings },
  { to: '/admin/akun', label: 'Akun Admin', Icon: IconShield },
]

const bacaCiut = () => {
  try {
    return localStorage.getItem(KEY_CIUT) === '1'
  } catch {
    return false
  }
}

// Kerangka halaman admin: sidebar (bisa diciutkan) + area konten. Semua halaman admin wajib login.
export default function AdminLayout() {
  const sesi = getSesi()
  const navigate = useNavigate()
  const [settings, setSettings] = useState(null)
  const [toast, setToast] = useState('')
  const [ciut, setCiut] = useState(bacaCiut) // desktop: sidebar hanya ikon
  const [buka, setBuka] = useState(false) // HP: sidebar terbuka
  const timer = useRef()

  const [errMuat, setErrMuat] = useState('')
  useEffect(() => {
    getSettingsAdmin().then(setSettings).catch((e) => setErrMuat(e.message))
  }, [])

  // sesi habis / token ditolak server → kembali ke login
  useEffect(() => {
    const habis = () => navigate('/admin/login', { replace: true, state: { pesan: 'Sesi login sudah habis. Silakan masuk lagi.' } })
    window.addEventListener('kgen:sesi-habis', habis)
    return () => window.removeEventListener('kgen:sesi-habis', habis)
  }, [navigate])

  const notify = useCallback((pesan) => {
    setToast(pesan)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2500)
  }, [])

  if (!sesi) return <Navigate to="/admin/login" replace />

  const toggle = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setBuka(!buka)
    } else {
      const n = !ciut
      setCiut(n)
      try {
        localStorage.setItem(KEY_CIUT, n ? '1' : '0')
      } catch {
        /* abaikan */
      }
    }
  }
  const keluar = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className={`admin ${ciut ? 'ciut' : ''}`}>
      <aside className={`side ${buka ? 'open' : ''}`}>
        <div className="side-logo">
          <span className="side-mark">KG</span>
          <span className="side-txt">K-Gen <small>Panel Admin</small></span>
          <button type="button" className="side-close" onClick={() => setBuka(false)} aria-label="Tutup menu"><IconX /></button>
        </div>
        <nav className="side-nav" onClick={() => setBuka(false)}>
          {MENU.map(({ to, end, label, Icon }) => (
            <NavLink key={to} to={to} end={end} title={ciut ? label : undefined}>
              <Icon /><span className="side-txt">{label}</span>
            </NavLink>
          ))}
          <span className="side-sep" />
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer" title={ciut ? 'Lihat halaman depan' : undefined}>
            <IconExternal /><span className="side-txt">Lihat halaman depan</span>
          </a>
        </nav>
        <div className="side-user">
          <span className="side-txt small">Masuk sebagai <b>{sesi.nama}</b><br /><span className="role-tag">{sesi.role === 'superadmin' ? 'Superadmin' : 'Admin'}</span></span>
          <button type="button" className="side-out" onClick={keluar} title="Keluar"><IconLogout /><span className="side-txt">Keluar</span></button>
        </div>
      </aside>
      {buka && <div className="side-backdrop" onClick={() => setBuka(false)} />}
      <div className="admin-main">
        <div className="admin-top">
          <button type="button" className="burger" onClick={toggle} aria-label={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}>
            <IconMenu size={22} />
          </button>
          <span className="admin-top-r">
            {!MODE_DEMO && <span className="muted small sembunyi-hp">Asma Learning Center · Tes K-Gen</span>}
            <StatusKoneksi panjang />
          </span>
        </div>
        <div className="admin-content">
          {errMuat ? <div className="box-lock">Gagal memuat data: {errMuat}</div> : settings ? <Outlet context={{ settings, setSettings, notify, sesi }} /> : <p className="muted">Memuat…</p>}
        </div>
      </div>
      <Toast pesan={toast} />
    </div>
  )
}
