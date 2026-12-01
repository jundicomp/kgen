import { useEffect, useRef, useState } from 'react'
import { Stepper } from '../../components/Form'
import { SOAL } from '../../config/kgen'
import { getSettings, daftarPeserta } from '../../services/api'
import { rupiah } from '../../lib/format'
import { validasiBiodata, validasiKontak, validasiTes, validasiBayar, normalisasiWA } from '../../lib/validasi'
import { StepBiodata, StepKontak, StepTes, StepBayar } from './Steps'
import DaftarSelesai from './DaftarSelesai'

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

export default function DaftarPage() {
  const [draft] = useState(muatDraft)
  const [settings, setSettings] = useState(null)
  const [step, setStep] = useState(draft?.step ?? 0)
  const [data, setData] = useState(draft?.data ?? KOSONG)
  const [jawaban, setJawabanArr] = useState(draft?.jawaban ?? Array(SOAL.length).fill(null))
  const [err, setErr] = useState({})
  const [kirim, setKirim] = useState(false)
  const [hasil, setHasil] = useState(null)
  const formRef = useRef(null)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  // simpan draft agar isian tidak hilang saat halaman di-refresh
  useEffect(() => {
    if (hasil) return
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, data: { ...data, buktiNama: '' }, jawaban }))
    } catch {
      /* abaikan */
    }
  }, [step, data, jawaban, hasil])

  const set = (k, v) => {
    setData((d) => ({ ...d, [k]: v }))
    setErr((e) => ({ ...e, [k]: undefined }))
  }
  const setJawaban = (i, v) => {
    setJawabanArr((j) => j.map((x, k) => (k === i ? v : x)))
    setErr((e) => ({ ...e, [`s${i}`]: undefined }))
  }

  const keAtas = () => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const validasi = () => {
    if (step === 0) return validasiBiodata(data)
    if (step === 1) return validasiKontak(data)
    if (step === 2) return validasiTes(jawaban)
    const e = validasiBayar(data)
    if (!data.setuju) e.setuju = 'Centang pernyataan ini untuk melanjutkan.'
    return e
  }

  const lanjut = async () => {
    const e = validasi()
    if (Object.keys(e).length) {
      setErr(e)
      if (step === 2 && e._first != null) document.getElementById(`soal-${e._first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (step < 3) {
      setStep(step + 1)
      keAtas()
      return
    }
    setKirim(true)
    try {
      const p = await daftarPeserta({ ...data, wa: normalisasiWA(data.wa), nama: data.nama.trim(), jawaban })
      sessionStorage.removeItem(DRAFT_KEY)
      setHasil(p)
      keAtas()
    } catch {
      setErr({ _global: 'Gagal mengirim pendaftaran. Coba lagi.' })
    } finally {
      setKirim(false)
    }
  }

  const ulang = () => {
    setHasil(null)
    setData(KOSONG)
    setJawabanArr(Array(SOAL.length).fill(null))
    setStep(0)
    setErr({})
  }

  return (
    <div className="hero">
      <section className="intro">
        <h1>Kenali kecerdasan genetika dan gaya belajar Anda</h1>
        <p className="muted">
          Isi biodata, jawab 15 pertanyaan gaya belajar, lalu selesaikan pembayaran. Sertifikat hasil tes terbit otomatis setelah pembayaran diverifikasi admin.
        </p>
        <div className="card price-card">
          {settings?.tampilkanHarga && (
            <>
              <span className="muted small">Biaya tes</span>
              <div className="price">{rupiah(settings.harga)}</div>
            </>
          )}
          {settings && !settings.tampilkanHarga && <h3>Alur tes</h3>}
          <ol className="alur">
            <li>Isi form & tes (± 10 menit)</li>
            <li>Bayar via transfer atau di lokasi</li>
            <li>Admin memverifikasi pembayaran</li>
            <li>Sertifikat PDF terbit, bisa dicek kapan saja</li>
          </ol>
        </div>
      </section>

      <section ref={formRef} className="form-wrap">
        {hasil ? (
          <DaftarSelesai peserta={hasil} settings={settings} onBaru={ulang} />
        ) : (
          <form className="card" onSubmit={(e) => { e.preventDefault(); lanjut() }} noValidate>
            <Stepper steps={LANGKAH} current={step} />
            <h2>{LANGKAH[step]}</h2>
            {step === 0 && <StepBiodata data={data} set={set} err={err} />}
            {step === 1 && <StepKontak data={data} set={set} err={err} />}
            {step === 2 && <StepTes jawaban={jawaban} setJawaban={setJawaban} err={err} />}
            {step === 3 && settings && <StepBayar data={data} set={set} err={err} settings={settings} />}
            {err._global && <div className="error">{err._global}</div>}
            <div className="actions">
              {step > 0 ? (
                <button type="button" className="btn ghost" onClick={() => { setStep(step - 1); setErr({}); keAtas() }}>Kembali</button>
              ) : <span />}
              <button type="submit" className={`btn ${step === 3 ? 'accent' : ''}`} disabled={kirim}>
                {kirim ? 'Mengirim…' : step === 3 ? 'Kirim pendaftaran' : 'Lanjut'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
