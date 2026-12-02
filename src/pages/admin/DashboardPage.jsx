import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { listPeserta, updatePeserta, isiDataContoh, MODE_DEMO } from '../../services/api'
import { hitungHasil } from '../../lib/hitung'
import { rupiah } from '../../lib/format'
import { TIPE_KGEN, GAYA_BELAJAR, STATUS_BAYAR } from '../../config/kgen'

const WARNA_GAYA = { V: '#1b7a43', A: '#5cbf7f', K: '#b5e0c2' }
const WARNA_STATUS = { lunas: '#1b7a43', verif: '#c98a00', belum: '#c0392b', batal: '#9aa6a1' }

function BarList({ data, total, warna }) {
  const max = Math.max(1, ...data.map((d) => d.n))
  return (
    <div className="barlist">
      {data.map((d) => (
        <div key={d.label} className="bl-row">
          <span className="bl-label">{d.label}</span>
          <div className="bl-track"><div style={{ width: `${(d.n / (total || max)) * 100}%`, background: d.warna || warna }} /></div>
          <span className="bl-n">{d.n}</span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { settings, notify } = useOutletContext()
  const [data, setData] = useState(null)

  const [err, setErr] = useState('')
  const muat = () => listPeserta().then(setData).catch((e) => setErr(e.message))
  useEffect(() => {
    muat()
  }, [])

  const s = useMemo(() => {
    if (!data) return null
    const n = data.length
    const by = (f) => data.reduce((m, p) => ((m[f(p)] = (m[f(p)] || 0) + 1), m), {})
    const hasil = data.map((p) => hitungHasil(p, settings))
    const status = by((p) => p.status)
    const tipe = hasil.reduce((m, h) => ((m[h.tipe] = (m[h.tipe] || 0) + 1), m), {})
    const gaya = hasil.reduce((m, h) => ((m[h.gaya.dominan] = (m[h.gaya.dominan] || 0) + 1), m), {})
    const now = new Date()
    const bulan = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      return { key, label: d.toLocaleDateString('id-ID', { month: 'short' }), n: data.filter((p) => p.tglDaftar.startsWith(key)).length }
    })
    return {
      n,
      status,
      lunas: status.lunas || 0,
      belumLunas: (status.belum || 0) + (status.verif || 0),
      tipe,
      gaya,
      bulan,
      gol: by((p) => p.golDarah || 'Belum tes'),
      jk: by((p) => p.jk),
      sumber: by((p) => p.sumber),
      antrean: data.filter((p) => p.status === 'verif'),
    }
  }, [data, settings])

  if (err) return <div className="box-lock">Gagal memuat data: {err}</div>
  if (!s) return <p className="muted">Memuat data…</p>

  const verifikasi = async (p) => {
    try {
      await updatePeserta(p.id, { status: 'lunas' })
      notify(`${p.nama}: Lunas, sertifikat terbit`)
      muat()
    } catch (e) {
      notify(e.message)
    }
  }

  if (s.n === 0)
    return (
      <div className="card empty">
        <h1>Belum ada peserta</h1>
        <p className="muted">Data akan muncul setelah ada pendaftaran dari halaman depan atau ditambahkan admin.</p>
        <div className="actions center">
          <Link to="/admin/peserta" className="btn">Tambah peserta</Link>
          {MODE_DEMO && <button className="btn ghost" onClick={async () => { await isiDataContoh(); notify('Data contoh ditambahkan'); muat() }}>Isi data contoh</button>}
        </div>
      </div>
    )

  const maxBulan = Math.max(1, ...s.bulan.map((b) => b.n))

  return (
    <>
      <h1>{s.n} peserta, {s.lunas} sertifikat sudah terbit</h1>
      <p className="muted">
        {s.status.verif || 0} pembayaran menunggu verifikasi dan {s.status.belum || 0} belum bayar — sertifikat mereka belum bisa terbit.
      </p>

      <div className="kpis">
        <div className="card kpi"><b>{s.n}</b><span>Total peserta</span></div>
        <div className="card kpi"><b>{s.lunas}</b><span>Lunas / sertifikat terbit</span></div>
        <div className="card kpi"><b>{s.belumLunas}</b><span>Belum lunas</span></div>
        <div className="card kpi"><b>{rupiah(s.lunas * settings.harga)}</b><span>Perkiraan pendapatan (lunas × harga)</span></div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Pendaftar 6 bulan terakhir</h3>
          <div className="cols">
            {s.bulan.map((b) => (
              <div key={b.key}><b>{b.n}</b><i style={{ height: `${(b.n / maxBulan) * 120}px` }} /><span>{b.label}</span></div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Perlu verifikasi pembayaran</h3>
          {s.antrean.length === 0 ? (
            <p className="muted">Tidak ada antrean verifikasi.</p>
          ) : (
            <ul className="antrean">
              {s.antrean.map((p) => (
                <li key={p.id}>
                  <div><b>{p.nama}</b><span className="small muted">{p.buktiNama || 'tanpa bukti'} · {p.metode}</span></div>
                  <button className="btn sm" onClick={() => verifikasi(p)}>Verifikasi → Lunas</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Sebaran tipe K-Gen</h3>
          <BarList
            warna="#1b7a43"
            data={Object.keys(TIPE_KGEN).map((k) => ({ label: `${k} · ${TIPE_KGEN[k]}`, n: s.tipe[k] || 0 })).sort((a, b) => b.n - a.n)}
          />
        </div>
        <div className="card">
          <h3>Gaya belajar dominan</h3>
          <div className="stackbar">
            {['V', 'A', 'K'].map((k) => <div key={k} style={{ width: `${((s.gaya[k] || 0) / s.n) * 100}%`, background: WARNA_GAYA[k] }} />)}
          </div>
          <div className="legend">
            {['V', 'A', 'K'].map((k) => (
              <span key={k}><i style={{ background: WARNA_GAYA[k] }} />{GAYA_BELAJAR[k]} {s.gaya[k] || 0} ({Math.round(((s.gaya[k] || 0) / s.n) * 100)}%)</span>
            ))}
          </div>
          <h3 className="mt">Status pembayaran</h3>
          <BarList total={s.n} data={Object.keys(STATUS_BAYAR).map((k) => ({ label: STATUS_BAYAR[k], n: s.status[k] || 0, warna: WARNA_STATUS[k] }))} />
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Golongan darah</h3>
          <BarList total={s.n} warna="#1b7a43" data={['A', 'B', 'AB', 'O', 'Belum tes'].map((k) => ({ label: k, n: s.gol[k] || 0 }))} />
        </div>
        <div className="card">
          <h3>Jenis kelamin & sumber input</h3>
          <BarList total={s.n} data={[{ label: 'Laki-laki', n: s.jk['Laki-laki'] || 0, warna: '#1b7a43' }, { label: 'Perempuan', n: s.jk.Perempuan || 0, warna: '#5cbf7f' }]} />
          <div className="mt" />
          <BarList total={s.n} data={[{ label: 'Form depan', n: s.sumber['Form depan'] || 0, warna: '#1b7a43' }, { label: 'Input admin', n: s.sumber.Admin || 0, warna: '#5cbf7f' }]} />
        </div>
      </div>
    </>
  )
}
