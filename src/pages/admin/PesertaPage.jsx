import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Modal from '../../components/Modal'
import PesertaForm from './PesertaForm'
import PesertaDetail from './PesertaDetail'
import { listPeserta, tambahPeserta, updatePeserta, hapusPeserta } from '../../services/api'
import { hitungHasil } from '../../lib/hitung'
import { tanggalID } from '../../lib/format'
import { STATUS_BAYAR, TIPE_KGEN, GAYA_BELAJAR } from '../../config/kgen'

const PER_HALAMAN = 15

function unduhCSV(baris, settings) {
  const kolom = ['Nomor', 'Tgl daftar', 'Nama', 'JK', 'Agama', 'Tempat lahir', 'Tgl lahir', 'Gol. darah', 'Alamat', 'Email', 'WA', 'Tipe K-Gen', 'Gaya belajar', 'Status', 'Metode', 'Sumber']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const isi = baris.map((p) => {
    const h = hitungHasil(p, settings)
    return [p.nomor, tanggalID(p.tglDaftar), p.nama, p.jk, p.agama, p.tempatLahir, tanggalID(p.tglLahir), p.golDarah, p.alamat, p.email, p.wa, `${h.tipe} (${TIPE_KGEN[h.tipe]})`, GAYA_BELAJAR[h.gaya.dominan], STATUS_BAYAR[p.status], p.metode, p.sumber].map(esc).join(',')
  })
  const blob = new Blob(['﻿' + [kolom.map(esc).join(','), ...isi].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `peserta-kgen-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function PesertaPage() {
  const { settings, notify } = useOutletContext()
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [fTipe, setFTipe] = useState('')
  const [hal, setHal] = useState(1)
  const [modal, setModal] = useState(null) // {jenis:'form'|'detail'|'hapus', peserta}

  const muat = () => listPeserta().then(setData).catch((e) => notify(e.message))
  useEffect(() => {
    muat()
  }, [])

  const baris = useMemo(() => {
    if (!data) return []
    const kata = q.trim().toLowerCase()
    return data
      .map((p) => ({ ...p, _h: hitungHasil(p, settings) }))
      .filter((p) => (!fStatus || p.status === fStatus) && (!fTipe || p._h.tipe === fTipe) && (!kata || `${p.nama} ${p.nomor} ${p.wa} ${p.email}`.toLowerCase().includes(kata)))
  }, [data, q, fStatus, fTipe, settings])

  const totalHal = Math.max(1, Math.ceil(baris.length / PER_HALAMAN))
  const halaman = Math.min(hal, totalHal)
  const tampil = baris.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN)

  const ubahStatus = async (p, status) => {
    try {
      await updatePeserta(p.id, { status })
      notify(`${p.nama}: ${STATUS_BAYAR[status]}${status === 'lunas' ? ' — sertifikat terbit' : ''}`)
    } catch (e) {
      notify(e.message)
    }
    muat()
  }

  const simpan = async (isi) => {
    try {
      if (modal.peserta) {
        await updatePeserta(modal.peserta.id, isi)
        notify('Perubahan disimpan')
      } else {
        const p = await tambahPeserta(isi)
        notify(`Peserta ditambahkan · ${p.nomor}`)
      }
      setModal(null)
      muat()
    } catch (e) {
      notify(e.message)
    }
  }

  const hapus = async () => {
    try {
      await hapusPeserta(modal.peserta.id)
      notify('Data peserta dihapus')
    } catch (e) {
      notify(e.message)
    }
    setModal(null)
    muat()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Data peserta</h1>
          <p className="muted">Tambah, ubah status bayar, edit, dan hapus data peserta.</p>
        </div>
        <div className="actions tight">
          <button className="btn ghost" onClick={() => unduhCSV(baris, settings)} disabled={!baris.length}>Ekspor CSV</button>
          <button className="btn accent" onClick={() => setModal({ jenis: 'form' })}>+ Tambah peserta</button>
        </div>
      </div>

      <div className="filters">
        <input className="input" placeholder="Cari nama, nomor, WA, email…" value={q} onChange={(e) => { setQ(e.target.value); setHal(1) }} />
        <select className="input" value={fStatus} onChange={(e) => { setFStatus(e.target.value); setHal(1) }}>
          <option value="">Semua status</option>
          {Object.entries(STATUS_BAYAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" value={fTipe} onChange={(e) => { setFTipe(e.target.value); setHal(1) }}>
          <option value="">Semua tipe</option>
          {Object.entries(TIPE_KGEN).map(([k, v]) => <option key={k} value={k}>{k} · {v}</option>)}
        </select>
      </div>

      <div className="card table-card">
        {!data ? (
          <p className="muted">Memuat…</p>
        ) : (
          <table className="table stack">
            <thead>
              <tr><th>Nomor</th><th>Nama</th><th>Tgl lahir</th><th>Hasil</th><th>Gaya</th><th>Status bayar</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {tampil.map((p) => (
                <tr key={p.id}>
                  <td data-l="Nomor" className="small">{p.nomor}<div className="muted">{tanggalID(p.tglDaftar)}</div></td>
                  <td data-l="Nama"><b>{p.nama}</b><div className="small muted">{p.wa}</div></td>
                  <td data-l="Tgl lahir">{tanggalID(p.tglLahir)}</td>
                  <td data-l="Hasil"><span className="pill" title={TIPE_KGEN[p._h.tipe]}>{p._h.tipe}</span></td>
                  <td data-l="Gaya">{GAYA_BELAJAR[p._h.gaya.dominan]}</td>
                  <td data-l="Status bayar">
                    <select className={`status-sel s-${p.status}`} value={p.status} onChange={(e) => ubahStatus(p, e.target.value)} aria-label={`Status bayar ${p.nama}`}>
                      {Object.entries(STATUS_BAYAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td data-l="Aksi">
                    <div className="row-actions">
                      <button className="btn sm" onClick={() => setModal({ jenis: 'detail', peserta: p })}>Detail</button>
                      <button className="btn sm ghost" onClick={() => setModal({ jenis: 'form', peserta: p })}>Edit</button>
                      <button className="btn sm ghost danger-text" onClick={() => setModal({ jenis: 'hapus', peserta: p })}>Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
              {tampil.length === 0 && (
                <tr><td colSpan={7} className="muted center-text">{data.length ? 'Tidak ada data yang cocok dengan pencarian.' : 'Belum ada peserta.'}</td></tr>
              )}
            </tbody>
          </table>
        )}
        <div className="table-foot">
          <span className="small muted">Menampilkan {tampil.length} dari {baris.length} peserta</span>
          {totalHal > 1 && (
            <div className="pager">
              <button className="btn sm ghost" disabled={halaman === 1} onClick={() => setHal(halaman - 1)}>‹</button>
              <span className="small">{halaman} / {totalHal}</span>
              <button className="btn sm ghost" disabled={halaman === totalHal} onClick={() => setHal(halaman + 1)}>›</button>
            </div>
          )}
        </div>
      </div>

      {modal?.jenis === 'form' && <PesertaForm peserta={modal.peserta} settings={settings} onClose={() => setModal(null)} onSave={simpan} />}
      {modal?.jenis === 'detail' && (
        <PesertaDetail peserta={modal.peserta} settings={settings} onClose={() => setModal(null)} onEdit={() => setModal({ jenis: 'form', peserta: modal.peserta })} />
      )}
      {modal?.jenis === 'hapus' && (
        <Modal
          title="Hapus data peserta?"
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setModal(null)}>Batal</button>
              <button className="btn danger" onClick={hapus}>Ya, hapus</button>
            </>
          }
        >
          <p>Data <b>{modal.peserta.nama}</b> ({modal.peserta.nomor}) beserta hasil tesnya akan dihapus dan tidak bisa dikembalikan.</p>
        </Modal>
      )}
    </>
  )
}
