import { useState } from 'react'
import Modal from '../../components/Modal'
import { Select } from '../../components/Form'
import { StepBiodata, StepKontak, StepTes } from '../daftar/Steps'
import { STATUS_BAYAR, METODE_BAYAR } from '../../config/kgen'
import { validasiBiodata, validasiKontak, validasiTes, normalisasiWA } from '../../lib/validasi'

const KOSONG = { nama: '', agama: '', jk: '', tempatLahir: '', tglLahir: '', golDarah: '', alamat: '', email: '', wa: '', metode: 'Bayar di lokasi', status: 'lunas' }
const LABEL_STATUS = Object.fromEntries(Object.entries(STATUS_BAYAR).map(([k, v]) => [v, k]))

// Form tambah / edit peserta oleh admin (dipakai ulang komponen dari halaman Daftar)
export default function PesertaForm({ peserta, settings, onClose, onSave }) {
  const { soal, fields } = settings
  const baru = !peserta
  const [data, setData] = useState(peserta ? { ...peserta } : KOSONG)
  const [jawaban, setJawabanArr] = useState(peserta?.jawaban ?? [])
  const [err, setErr] = useState({})
  const [tab, setTab] = useState('data')
  const [simpan, setSimpan] = useState(false)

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

  const kirim = async () => {
    const e1 = { ...validasiBiodata(data, fields), ...validasiKontak(data, fields) }
    const e2 = validasiTes(jawaban, soal)
    if (Object.keys(e1).length) {
      setErr(e1)
      setTab('data')
      return
    }
    if (Object.keys(e2).length) {
      setErr(e2)
      setTab('tes')
      setTimeout(() => document.getElementById(`soal-${e2._first}`)?.scrollIntoView({ block: 'center' }), 50)
      return
    }
    setSimpan(true)
    await onSave({ ...data, nama: data.nama.trim(), wa: data.wa ? normalisasiWA(data.wa) : '', jawaban: soal.map((_, i) => jawaban[i] ?? null) })
    setSimpan(false)
  }

  const terjawab = jawaban.filter((j) => j != null).length

  return (
    <Modal
      wide
      title={baru ? 'Tambah peserta' : `Edit: ${peserta.nama}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>Batal</button>
          <button className="btn" onClick={kirim} disabled={simpan}>{simpan ? 'Menyimpan…' : 'Simpan'}</button>
        </>
      }
    >
      {!baru && <p className="muted small">Nomor sertifikat: <b>{peserta.nomor}</b></p>}
      {baru && <p className="muted small">Untuk peserta yang tes langsung di lokasi. Nomor sertifikat dibuat otomatis.</p>}
      <div className="tabs">
        <button type="button" className={tab === 'data' ? 'on' : ''} onClick={() => setTab('data')}>Biodata & kontak</button>
        <button type="button" className={tab === 'tes' ? 'on' : ''} onClick={() => setTab('tes')}>Jawaban tes ({terjawab}/{soal.length})</button>
        <button type="button" className={tab === 'bayar' ? 'on' : ''} onClick={() => setTab('bayar')}>Pembayaran</button>
      </div>
      {tab === 'data' && (
        <>
          <StepBiodata data={data} set={set} err={err} fields={fields} />
          <StepKontak data={data} set={set} err={err} fields={fields} />
        </>
      )}
      {tab === 'tes' && <StepTes jawaban={jawaban} setJawaban={setJawaban} err={err} soal={soal} />}
      {tab === 'bayar' && (
        <div className="row">
          <Select id="status" label="Status bayar" value={STATUS_BAYAR[data.status]} onChange={(v) => set('status', LABEL_STATUS[v] || 'belum')} options={Object.values(STATUS_BAYAR)} placeholder="Pilih status" />
          <Select id="metode" label="Metode" value={data.metode} onChange={(v) => set('metode', v)} options={METODE_BAYAR} />
        </div>
      )}
      {Object.values(err).some((v) => typeof v === 'string') && (
        <div className="error mt">Masih ada isian yang perlu diperbaiki.</div>
      )}
    </Modal>
  )
}
