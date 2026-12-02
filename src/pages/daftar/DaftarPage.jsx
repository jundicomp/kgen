import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Stepper } from '../../components/Form'
import { URUTAN_BIODATA, URUTAN_KONTAK } from '../../config/kgen'
import { getSettings, daftarPeserta } from '../../services/api'
import { rupiah } from '../../lib/format'
import { validasiBiodata, validasiKontak, validasiTes, validasiBayar, normalisasiWA } from '../../lib/validasi'
import { StepBiodata, StepKontak, StepTes, StepBayar } from './Steps'
import DaftarSelesai from './DaftarSelesai'
import { ElemenArt } from '../../components/HasilElemen'

const LANGKAH = ['Biodata', 'Kontak', 'Tes gaya belajar', 'Pembayaran']
const KOSONG = { nama: '', agama: '', jk: '', tempatLahir: '', tglLahir: '', golDarah: '', alamat: '', email: '', wa: '', metode: '', buktiNama: '', setuju: false }
const DRAFT_KEY = 'kgen.draft'

const muatDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || null
  } catch {
    return null
  }
}
const terisi = (v) => v != null && String(v).trim() !== '' && v !== false

export default function DaftarPage() {
  const [draft] = useState(muatDraft)
  const [settings, setSettings] = useState(null)
  const [mulai, setMulai] = useState(!!draft)
  const [step, setStep] = useState(draft?.step ?? 0)
  const [data, setData] = useState(draft?.data ?? KOSONG)
  const [jawaban, setJawabanArr] = useState(draft?.jawaban ?? [])
  const [err, setErr] = useState({})
  const [kirim, setKirim] = useState(false)
  const [hasil, setHasil] = useState(null)
  const topRef = useRef(null)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  const soal = useMemo(() => settings?.soal ?? [], [settings])
  const fields = useMemo(() => settings?.fields ?? {}, [settings])

  // simpan draft agar isian tidak hilang saat halaman di-refresh
  useEffect(() => {
    if (hasil || !mulai) return
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, data: { ...data, buktiNama: '', buktiFile: null }, jawaban }))
    } catch {
      /* abaikan */
    }
  }, [step, data, jawaban, hasil, mulai])

  // persentase pengisian: hanya menghitung isian wajib (+ metode bayar)
  const persen = useMemo(() => {
    if (!settings) return 0
    const wajib = [...URUTAN_BIODATA, ...URUTAN_KONTAK].filter((k) => fields[k]?.tampil !== false && fields[k]?.wajib)
    const soalWajib = soal.map((s, i) => i).filter((i) => soal[i].wajib !== false)
    const total = wajib.length + soalWajib.length + 1
    const isi = wajib.filter((k) => terisi(data[k])).length + soalWajib.filter((i) => jawaban[i] != null).length + (data.metode ? 1 : 0)
    return Math.round((isi / total) * 100)
  }, [settings, fields, soal, data, jawaban])

  const set = (k, v) => {
    setData((d) => ({ ...d, [k]: v }))
    setErr((e) => ({ ...e, [k]: undefined }))
  }
  const setJawaban = (i, v) => {
    setJawabanArr((j) => {
      const n = [...j]
      n[i] = v
      return n
    })
    setErr((e) => ({ ...e, [`s${i}`]: undefined }))
  }

  const keAtas = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  const validasi = () => {
    if (step === 0) return validasiBiodata(data, fields)
    if (step === 1) return validasiKontak(data, fields)
    if (step === 2) return validasiTes(jawaban, soal)
    const e = validasiBayar(data)
    if (!data.setuju) e.setuju = 'Centang pernyataan ini untuk melanjutkan.'
    return e
  }

  const lanjut = async () => {
    const e = validasi()
    if (Object.keys(e).length) {
      setErr(e)
      const target = step === 2 && e._first != null ? document.getElementById(`soal-${e._first}`) : document.querySelector('.has-error')
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (step < 3) {
      setStep(step + 1)
      keAtas()
      return
    }
    setKirim(true)
    try {
      const wa = data.wa ? normalisasiWA(data.wa) : ''
      const p = await daftarPeserta({ ...data, wa, nama: data.nama.trim(), jawaban: soal.map((_, i) => jawaban[i] ?? null) })
      sessionStorage.removeItem(DRAFT_KEY)
      setHasil(p)
      keAtas()
    } catch (ex) {
      setErr({ _global: ex?.message || 'Gagal mengirim pendaftaran. Coba lagi.' })
    } finally {
      setKirim(false)
    }
  }

  const ulang = () => {
    setHasil(null)
    setData(KOSONG)
    setJawabanArr([])
    setStep(0)
    setErr({})
    setMulai(false)
  }

  /* ---------- Halaman pembuka ---------- */
  if (!mulai) {
    return (
      <div className="landing">
        <div className="sheet">
          <img src={`${import.meta.env.BASE_URL}brand/logo-kgen-full.png`} alt="K-Gen Kecerdasan Genetika — Asma Learning Center" className="sheet-logo" width="160" height="198" />
          <span className="sheet-kicker">Tes Kecerdasan Genetika & Gaya Belajar</span>
          <h1>Kenali kecerdasan genetika dan gaya belajar Anda</h1>
          <p className="muted lead">
            Isi biodata, jawab {soal.length || 15} pertanyaan gaya belajar, lalu selesaikan pembayaran. Sertifikat hasil tes terbit setelah pembayaran diverifikasi admin.
          </p>
          <div className="elemen-strip" aria-label="Lima elemen K-Gen">
            {['Tanah', 'Api', 'Air', 'Logam', 'Kayu'].map((e) => (
              <span key={e} className={`es-item es-${e.toLowerCase()}`}><ElemenArt elemen={e} size={34} />{e}</span>
            ))}
          </div>
          {settings?.tampilkanHarga && (
            <div className="landing-price">
              <span className="small">Biaya tes</span>
              <div className="price">{rupiah(settings.harga)}</div>
            </div>
          )}
          <ol className="alur">
            <li><b>Isi form & tes</b><span>± 10 menit</span></li>
            <li><b>Bayar</b><span>Transfer atau di lokasi</span></li>
            <li><b>Verifikasi admin</b><span>Pembayaran dicek</span></li>
            <li><b>Sertifikat terbit</b><span>Bisa dicek kapan saja</span></li>
          </ol>
          <button type="button" className="btn gold big full" onClick={() => { setMulai(true); keAtas() }} disabled={!settings}>
            Mulai daftar
          </button>
          <p className="note center-text">Sudah pernah mendaftar? <Link to="/cek">Cek status sertifikat</Link></p>
        </div>
      </div>
    )
  }

  /* ---------- Selesai ---------- */
  if (hasil) {
    return (
      <div className="form-col">
        <DaftarSelesai peserta={hasil} settings={settings} onBaru={ulang} />
      </div>
    )
  }

  /* ---------- Form ---------- */
  const terjawab = jawaban.filter((j) => j != null).length
  return (
    <div className="form-col" ref={topRef}>
      <form className="card form-card" onSubmit={(e) => { e.preventDefault(); lanjut() }} noValidate>
        <div className="form-sticky">
          <div className="form-sticky-row">
            <span className="small muted">Langkah {step + 1} dari 4 · <b className="ink">{LANGKAH[step]}</b></span>
            <span className="persen" aria-label={`Terisi ${persen} persen`}>{persen}%</span>
          </div>
          <div className="progress-bar" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ width: `${persen}%` }} />
          </div>
          <Stepper steps={LANGKAH} current={step} />
          {step === 2 && <div className="small muted">Terjawab {terjawab} dari {soal.length} soal</div>}
        </div>

        <h2>{LANGKAH[step]}</h2>
        {!settings ? (
          <p className="muted">Memuat…</p>
        ) : (
          <>
            {step === 0 && <StepBiodata data={data} set={set} err={err} fields={fields} />}
            {step === 1 && <StepKontak data={data} set={set} err={err} fields={fields} />}
            {step === 2 && <StepTes jawaban={jawaban} setJawaban={setJawaban} err={err} soal={soal} showProgress={false} />}
            {step === 3 && <StepBayar data={data} set={set} err={err} settings={settings} />}
          </>
        )}
        {err._global && <div className="error">{err._global}</div>}
        <div className="actions">
          <button type="button" className="btn ghost" onClick={() => { if (step === 0) setMulai(false); else setStep(step - 1); setErr({}); keAtas() }}>
            {step === 0 ? 'Batal' : 'Kembali'}
          </button>
          <button type="submit" className={`btn ${step === 3 ? 'accent' : ''}`} disabled={kirim || !settings}>
            {kirim ? 'Mengirim…' : step === 3 ? 'Kirim pendaftaran' : 'Lanjut'}
          </button>
        </div>
      </form>
    </div>
  )
}
