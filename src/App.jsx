import { Routes, Route, Link } from 'react-router-dom'
import Layout from './components/Layout'
import DaftarPage from './pages/daftar/DaftarPage'
import CekPage from './pages/CekPage'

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
      <Route element={<Layout />}>
        <Route index element={<DaftarPage />} />
        <Route path="cek" element={<CekPage />} />
        {/* Halaman admin menyusul: /admin, /admin/peserta, /admin/pengaturan */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
