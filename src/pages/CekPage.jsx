import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TextInput, Field } from '../components/Form'
import DateInput from '../components/DateInput'
import HasilKartu from '../components/HasilElemen'
import { STATUS_BAYAR } from '../config/kgen'
import { cekSertifikat, getSettings, kirimBuktiBayar } from '../services/api'
import { tanggalID, rupiah, linkWA } from '../lib/format'

function TombolWA({ settings, peserta, teks = 'Hubungi admin via WhatsApp' }) {
  if (!settings.waAdmin) return null
  const pesan = `Halo Admin K-Gen, saya ${peserta.nama} (nomor sertifikat ${peserta.nomor}). Mohon bantuannya terkait status pembayaran.`
  return (
    <a className="btn wa" href={linkWA(settings.waAdmin, pesan)} target="_blank" rel="noreferrer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.5-.3z" /></svg>
      &nbsp;{teks}
    </a>
  )
}

function PanelBelumBayar({ peserta, settings, onTerkirim }) {
  const [file, setFile] = useState(null)
  const [kirim, setKirim] = useState(false)
  const [err, setErr] = useState('')
  const [salin, setSalin] = useState(false)
  const r = settings.rekening

  const upload = async () => {
    if (!file) return setErr('Pilih file bukti transfer dulu.')
    setKirim(true)
    try {
      onTerkirim(await kirimBuktiBayar(peserta.nomor, peserta.tglLahir, file))
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setKirim(false)
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(r.nomor)
      setSalin(true)
      setTimeout(() => setSalin(false), 1800)
    } catch {
      /* abaikan */
    }
  }

  return (
    <div className="status-panel belum">
      <div className="sp-head">
        <span className="sp-ikon" aria-hidden="true">!</span>
        <div>
          <b>Selesaikan pembayaran untuk menerbitkan sertifikat</b>
          <p>Hasil tes akan tampil di halaman ini setelah pembayaran diverifikasi admin.</p>
        </div>
      </div>
      <div className="sp-grid">
        <div className="sp-box">
          <span className="small muted">Transfer ke</span>
          <div className="rek-line"><b>{r.bank} {r.nomor}</b><button type="button" className="btn ghost sm" onClick={copy}>{salin ? 'Tersalin ✓' : 'Salin'}</button></div>
          <span className="small">a.n. {r.atasNama}</span>
          {settings.tampilkanHarga && <div className="sp-nominal">{rupiah(settings.harga)}</div>}
        </div>
        <div className="sp-box">
          <Field id="buktiCek" label="Sudah transfer? Unggah buktinya" error={err}>
            <input id="buktiCek" type="file" accept="image/*,.pdf" className="input" onChange={(e) => { setFile(e.target.files[0] || null); setErr('') }} />
          </Field>
          <button type="button" className="btn full mt" onClick={upload} disabled={kirim}>{kirim ? 'Mengirim…' : 'Kirim bukti transfer'}</button>
        </div>
      </div>
      <div className="sp-foot">
        <span className="small muted">Bayar di lokasi atau ada kendala?</span>
        <TombolWA settings={settings} peserta={peserta} />
      </div>
    </div>
  )
}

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
    if (!tgl) v.tgl = 'Isi tanggal lahir lengkap (dd/mm/yyyy).'
    setErr(v)
    if (Object.keys(v).length) return
    setLoading(true)
    try {
      setHasil(await cekSertifikat(nomor, tgl))
    } catch (ex) {
      setErr({ nomor: ex.message })
    } finally {
      setLoading(false)
    }
  }

  const h = hasil?.hasilTes

  return (
    <div className="narrow">
      <h1>Cek status & sertifikat</h1>
      <p className="muted">Masukkan nomor sertifikat dan tanggal lahir peserta.</p>
      <form className="card" onSubmit={cari} noValidate>
        <div className="row">
          <TextInput id="nomor" label="Nomor sertifikat" value={nomor} onChange={setNomor} error={err.nomor} placeholder="SA.2424.011226.0001 BDG" />
          <DateInput id="tgl" label="Tanggal lahir" value={tgl} onChange={setTgl} error={err.tgl} />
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

      {hasil && settings && (
        <div className="card mt">
          <h3>Hasil pengecekan</h3>
          <div className="summary">
            <div><span>Nama</span><b>{hasil.nama}</b></div>
            <div><span>Nomor</span><b>{hasil.nomor}</b></div>
            <div><span>Tanggal lahir</span><b>{tanggalID(hasil.tglLahir)}</b></div>
            <div><span>Status bayar</span><b><span className={`badge s-${hasil.status}`}>{STATUS_BAYAR[hasil.status]}</span></b></div>
          </div>

          {hasil.status === 'lunas' && (
            <div className="mt">
              {h?.tipe ? <HasilKartu tipe={h.tipe} gaya={h.gaya} /> : <p className="muted">Hasil tes sedang disiapkan admin.</p>}
              <p className="note">Tampilan sertifikat & unduh PDF akan ditambahkan di tahap berikutnya.</p>
            </div>
          )}

          {hasil.status === 'belum' && <PanelBelumBayar peserta={hasil} settings={settings} onTerkirim={setHasil} />}

          {hasil.status === 'verif' && (
            <div className="status-panel verif">
              <div className="sp-head">
                <span className="sp-ikon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span>
                <div>
                  <b>Pembayaran sedang diverifikasi admin</b>
                  <p>Bukti {hasil.buktiNama ? <em>“{hasil.buktiNama}”</em> : 'pembayaran'} sudah kami terima. Sertifikat dan hasil tes akan tampil di sini setelah dinyatakan Lunas.</p>
                </div>
              </div>
              <div className="sp-foot"><span className="small muted">Belum ada kabar?</span><TombolWA settings={settings} peserta={hasil} /></div>
            </div>
          )}

          {hasil.status === 'batal' && (
            <div className="status-panel batal">
              <div className="sp-head">
                <span className="sp-ikon" aria-hidden="true">✕</span>
                <div>
                  <b>Pendaftaran dibatalkan</b>
                  <p>Sertifikat untuk nomor ini tidak diterbitkan. Silakan hubungi admin bila menurut Anda ini keliru.</p>
                </div>
              </div>
              <div className="sp-foot"><span /><TombolWA settings={settings} peserta={hasil} /></div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
