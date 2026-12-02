import { Routes, Route, Link } from 'react-router-dom'
import Layout from './components/Layout'
import DaftarPage from './pages/daftar/DaftarPage'
import CekPage from './pages/CekPage'
import LoginPage from './pages/admin/LoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import DashboardPage from './pages/admin/DashboardPage'
import PesertaPage from './pages/admin/PesertaPage'
import PengaturanPage from './pages/admin/PengaturanPage'
import FormPage from './pages/admin/FormPage'
import RumusPage from './pages/admin/RumusPage'
import AkunPage from './pages/admin/AkunPage'

function NotFound() {
  return (
    <div className="card narrow center-text">
      <h1>Halaman tidak ditemukan</h1>
      <p className="muted">Alamat yang Anda buka tidak tersedia.</p>
      <Link className="btn" to="/">Kembali ke beranda</Link>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Halaman publik */}
      <Route element={<Layout />}>
        <Route index element={<DaftarPage />} />
        <Route path="cek" element={<CekPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Halaman admin */}
      <Route path="admin/login" element={<LoginPage />} />
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="peserta" element={<PesertaPage />} />
        <Route path="form" element={<FormPage />} />
        <Route path="rumus" element={<RumusPage />} />
        <Route path="pengaturan" element={<PengaturanPage />} />
        <Route path="akun" element={<AkunPage />} />
      </Route>
    </Routes>
  )
}
