import { NavLink, Outlet } from 'react-router-dom'
import StatusKoneksi from './StatusKoneksi'

const TAHUN = new Date().getFullYear()

export default function Layout() {
  return (
    <>
      <header className="header">
        <div className="header-in">
          <NavLink to="/" className="logo">
            <img src={`${import.meta.env.BASE_URL}brand/logo-alc.png`} alt="" className="logo-img" width="40" height="40" />
            <span>
              K-Gen
              <small>Kecerdasan Genetika · Asma Learning Center</small>
            </span>
          </NavLink>
          <nav className="nav">
            <NavLink to="/" end>Daftar Tes</NavLink>
            <NavLink to="/cek">Cek Sertifikat</NavLink>
          </nav>
          <StatusKoneksi varian="terang" />
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        © {TAHUN} Asma Learning Center · Tes K-Gen (Kecerdasan Genetika) · <NavLink to="/admin">Admin</NavLink>
      </footer>
    </>
  )
}
