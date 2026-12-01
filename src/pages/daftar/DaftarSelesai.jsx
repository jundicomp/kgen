import { useState } from 'react'
import { Link } from 'react-router-dom'
import { STATUS_BAYAR } from '../../config/kgen'
import { rupiah, linkWA } from '../../lib/format'

export default function DaftarSelesai({ peserta, settings, onBaru }) {
  const [tersalin, setTersalin] = useState(false)
  const salin = async () => {
    try {
      await navigator.clipboard.writeText(peserta.nomor)
      setTersalin(true)
      setTimeout(() => setTersalin(false), 2000)
    } catch {
      /* clipboard tidak diizinkan */
    }
  }
  const biaya = settings.tampilkanHarga ? ` ${rupiah(settings.harga)}` : ''
  const pesan = `Halo ${peserta.nama}, pendaftaran Tes K-Gen berhasil.\nNomor sertifikat: ${peserta.nomor}\nCek status: ${window.location.origin}${import.meta.env.BASE_URL}cek`

  return (
    <div className="card done">
      <div className="done-icon" aria-hidden>✓</div>
      <h2>Pendaftaran berhasil</h2>
      <p className="muted">Simpan nomor ini untuk mengecek status dan mengunduh sertifikat.</p>

      <div className="nomor-box">
        <span>Nomor sertifikat</span>
        <strong>{peserta.nomor}</strong>
        <span className={`badge s-${peserta.status}`}>{STATUS_BAYAR[peserta.status]}</span>
      </div>

      <div className="actions center">
        <button type="button" className="btn ghost" onClick={salin}>{tersalin ? 'Tersalin ✓' : 'Salin nomor'}</button>
        <a className="btn wa" href={linkWA(peserta.wa, pesan)} target="_blank" rel="noreferrer">Kirim ke WhatsApp saya</a>
      </div>

      <p className="small">
        {peserta.status === 'verif'
          ? 'Bukti transfer sudah kami terima dan akan diverifikasi admin.'
          : peserta.metode === 'Transfer'
            ? `Silakan transfer${biaya} ke ${settings.rekening.bank} ${settings.rekening.nomor} a.n. ${settings.rekening.atasNama}.`
            : `Silakan lakukan pembayaran${biaya} di lokasi.`}{' '}
        {!settings.tampilkanHarga && 'Rincian biaya akan dikirim admin melalui WhatsApp. '}
        Sertifikat terbit setelah status menjadi <b>Lunas</b>.
      </p>

      <div className="actions">
        <button type="button" className="btn ghost" onClick={onBaru}>Daftarkan peserta lain</button>
        <Link className="btn" to={`/cek?nomor=${encodeURIComponent(peserta.nomor)}`}>Cek status</Link>
      </div>
    </div>
  )
}
