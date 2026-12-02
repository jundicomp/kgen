import { useEffect, useState } from 'react'
import { cekKoneksi } from '../services/api'

const TEKS = {
  cek: { pendek: 'Memeriksa…', panjang: 'Memeriksa koneksi database…' },
  online: { pendek: 'Online', panjang: 'Terhubung ke Google Sheet' },
  offline: { pendek: 'Offline', panjang: 'Database tidak terhubung' },
  demo: { pendek: 'Demo', panjang: 'Mode demo · data di browser ini' },
}
const INTERVAL = 60_000 // cek ulang tiap 1 menit

/** Lampu status koneksi database. varian "terang" untuk latar gelap (header hijau). */
export default function StatusKoneksi({ panjang = false, varian = 'gelap' }) {
  const [status, setStatus] = useState('cek')

  useEffect(() => {
    let aktif = true
    const cek = () => cekKoneksi().then((s) => aktif && setStatus(s))
    cek()
    const t = setInterval(cek, INTERVAL)
    window.addEventListener('online', cek)
    window.addEventListener('offline', cek)
    window.addEventListener('focus', cek)
    return () => {
      aktif = false
      clearInterval(t)
      window.removeEventListener('online', cek)
      window.removeEventListener('offline', cek)
      window.removeEventListener('focus', cek)
    }
  }, [])

  const t = TEKS[status]
  return (
    <span className={`koneksi k-${status} k-${varian}`} role="status" title={t.panjang} aria-label={t.panjang}>
      <span className="k-dot" aria-hidden="true" />
      <span className="k-teks">{panjang ? t.panjang : t.pendek}</span>
    </span>
  )
}
