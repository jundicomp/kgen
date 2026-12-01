import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TextInput } from '../components/Form'
import { STATUS_BAYAR, TIPE_KGEN, GAYA_BELAJAR } from '../config/kgen'
import { cekSertifikat, getSettings } from '../services/api'
import { hitungHasil } from '../lib/hitung'
import { tanggalID } from '../lib/format'

// Versi awal: cek status pendaftaran. Tampilan sertifikat lengkap + unduh PDF menyusul.
export default function CekPage() {
  const [params] = useSearchParams()
  const [nomor, setNomor] = useState(params.get('nomor') || '')
  const [tgl, setTgl] = useState('')
  const [err, setErr] = useState({})
  const [loading, setLoading] = useState(false)
  const [hasil, setHasil] = useState(undefined) // undefined = belum cari, null = tidak ketemu
  const [settings, setSettings] = useState(null)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  const cari = async (e) => {
    e.preventDefault()
    const v = {}
    if (!nomor.trim()) v.nomor = 'Isi nomor sertifikat.'
    if (!tgl) v.tgl = 'Isi tanggal lahir.'
    setErr(v)
    if (Object.keys(v).length) return
    setLoading(true)
    setHasil(await cekSertifikat(nomor, tgl))
    setLoading(false)
  }

  const h = hasil && settings ? hitungHasil(hasil, settings) : null

  return (
    <div className="narrow">
      <h1>Cek status & sertifikat</h1>
      <p className="muted">Masukkan nomor sertifikat dan tanggal lahir peserta.</p>
      <form className="card" onSubmit={cari} noValidate>
        <div className="row">
          <TextInput id="nomor" label="Nomor sertifikat" value={nomor} onChange={setNomor} error={err.nomor} placeholder="SA.2424.011226.0001 BDG" />
          <TextInput id="tgl" type="date" label="Tanggal lahir" value={tgl} onChange={setTgl} error={err.tgl} />
        </div>
        <div className="actions end">
          <button className="btn" disabled={loading}>{loading ? 'Mencari…' : 'Cek'}</button>
        </div>
      </form>

      {hasil === null && (
        <div className="card mt">
          <h3>Data tidak ditemukan</h3>
          <p className="muted">Periksa kembali nomor sertifikat dan tanggal lahir. Nomor tertera di layar setelah mendaftar dan dikirim ke WhatsApp.</p>
        </div>
      )}

      {hasil && h && (
        <div className="card mt">
          <div className="summary">
            <div><span>Nama</span><b>{hasil.nama}</b></div>
            <div><span>Nomor</span><b>{hasil.nomor}</b></div>
            <div><span>Tanggal lahir</span><b>{tanggalID(hasil.tglLahir)}</b></div>
            <div><span>Status bayar</span><b><span className={`badge s-${hasil.status}`}>{STATUS_BAYAR[hasil.status]}</span></b></div>
          </div>
          {hasil.status === 'lunas' ? (
            <div className="box-soft">
              <p>Hasil tes: <b>{h.tipe} ({TIPE_KGEN[h.tipe]})</b> · Gaya belajar: <b>{GAYA_BELAJAR[h.gaya.dominan]}</b></p>
              <p className="note">Tampilan sertifikat & unduh PDF akan ditambahkan di tahap berikutnya.</p>
            </div>
          ) : (
            <div className="box-lock">Sertifikat <b>belum terbit</b>. Sertifikat akan tersedia setelah status pembayaran menjadi <b>Lunas</b>.</div>
          )}
        </div>
      )}
    </div>
  )
}
