import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Modal from '../../components/Modal'
import { TextInput } from '../../components/Form'
import { saveSettings, resetSettings, isiDataContoh, hapusSemuaData } from '../../services/api'
import { buatNomorSertifikat } from '../../lib/hitung'
import { rupiah, hariIniISO } from '../../lib/format'
import { TIPE_KGEN, GAYA_BELAJAR, SOAL } from '../../config/kgen'

export default function PengaturanPage() {
  const { settings, setSettings, notify } = useOutletContext()
  const [f, setF] = useState(() => structuredClone(settings))
  const [simpan, setSimpan] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState(null) // 'reset' | 'hapus'

  const ubah = JSON.stringify(f) !== JSON.stringify(settings)
  const set = (path, v) =>
    setF((old) => {
      const n = structuredClone(old)
      const keys = path.split('.')
      let o = n
      keys.slice(0, -1).forEach((k) => (o = o[k]))
      o[keys.at(-1)] = v
      return n
    })
  const setKunci = (i, o, v) => setF((old) => ({ ...old, kunci: old.kunci.map((r, ri) => (ri === i ? r.map((x, oi) => (oi === o ? v : x)) : r)) }))

  const kunciBermasalah = f.kunci.map((r, i) => (new Set(r).size < 3 ? i + 1 : null)).filter(Boolean)

  const simpanSemua = async () => {
    setSimpan(true)
    const s = await saveSettings({ ...f, harga: Number(f.harga) || 0, nomor: { ...f.nomor, prefix: f.nomor.prefix.toUpperCase(), cabang: f.nomor.cabang.toUpperCase() } })
    setSettings(s)
    setF(structuredClone(s))
    setSimpan(false)
    notify('Pengaturan disimpan')
  }

  const jalankan = async () => {
    if (konfirmasi === 'reset') {
      const s = await resetSettings()
      setSettings(s)
      setF(structuredClone(s))
      notify('Pengaturan dikembalikan ke default')
    } else {
      await hapusSemuaData()
      notify('Semua data peserta dihapus')
    }
    setKonfirmasi(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengaturan</h1>
          <p className="muted">Perubahan berlaku untuk halaman depan dan perhitungan hasil tes.</p>
        </div>
      </div>

      <div className="grid2">
        <section className="card">
          <h3>Biaya tes</h3>
          <TextInput id="harga" type="number" min="0" step="1000" label="Harga tes (Rp)" value={f.harga} onChange={(v) => set('harga', v)} />
          <label className="switch mt">
            <input type="checkbox" checked={f.tampilkanHarga} onChange={(e) => set('tampilkanHarga', e.target.checked)} />
            <span className="slider" aria-hidden />
            <span>
              <b>Tampilkan harga di halaman depan</b>
              <span className="small muted block">
                {f.tampilkanHarga
                  ? `Pengunjung melihat biaya ${rupiah(f.harga)}.`
                  : 'Harga disembunyikan. Peserta diberi tahu bahwa rincian biaya dikirim admin via WhatsApp.'}
              </span>
            </span>
          </label>

          <h3 className="mt-lg">Rekening pembayaran</h3>
          <div className="row">
            <TextInput id="bank" label="Bank" value={f.rekening.bank} onChange={(v) => set('rekening.bank', v)} />
            <TextInput id="norek" label="Nomor rekening" value={f.rekening.nomor} onChange={(v) => set('rekening.nomor', v)} inputMode="numeric" />
          </div>
          <TextInput id="an" label="Atas nama" value={f.rekening.atasNama} onChange={(v) => set('rekening.atasNama', v)} />
        </section>

        <section className="card">
          <h3>Format nomor sertifikat</h3>
          <div className="row three">
            <TextInput id="prefix" label="Prefix" value={f.nomor.prefix} onChange={(v) => set('nomor.prefix', v)} />
            <TextInput id="kode" label="Kode tengah" value={f.nomor.kode} onChange={(v) => set('nomor.kode', v)} />
            <TextInput id="cabang" label="Kode cabang" value={f.nomor.cabang} onChange={(v) => set('nomor.cabang', v)} />
          </div>
          <p className="note">
            Format: PREFIX.KODE.DDMMYY (tgl daftar).URUT CABANG<br />
            Contoh: <b>{buatNomorSertifikat(1, hariIniISO(), { ...f.nomor, prefix: f.nomor.prefix.toUpperCase(), cabang: f.nomor.cabang.toUpperCase() })}</b>
          </p>
          <p className="note">Perubahan format hanya berlaku untuk peserta baru. Nomor yang sudah terbit tidak berubah.</p>

          <h3 className="mt-lg">Pemetaan angka tanggal lahir → tipe K-Gen</h3>
          <div className="peta">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <label key={n} className="peta-item">
                <span className="peta-n">{n}</span>
                <select className="input" value={f.peta[n]} onChange={(e) => set(`peta.${n}`, e.target.value)}>
                  {Object.entries(TIPE_KGEN).map(([k, v]) => <option key={k} value={k}>{k} · {v}</option>)}
                </select>
              </label>
            ))}
          </div>
        </section>
      </div>

      <section className="card mt">
        <h3>Kunci jawaban gaya belajar</h3>
        <p className="note">Tentukan setiap opsi a/b/c masuk ke Visual (V), Auditori (A), atau Kinestetik (K).</p>
        {kunciBermasalah.length > 0 && <div className="warn">Soal {kunciBermasalah.join(', ')} punya kategori ganda. Periksa kembali jika itu tidak disengaja.</div>}
        <div className="kunci">
          {SOAL.map((s, i) => (
            <div key={i} className="kunci-row">
              <div className="kunci-q"><b>{i + 1}.</b> {s.q}</div>
              {[0, 1, 2].map((o) => (
                <label key={o} className="kunci-opt" title={s.a[o]}>
                  <span className="small muted">{'abc'[o]}. {s.a[o]}</span>
                  <select className="input sm" value={f.kunci[i][o]} onChange={(e) => setKunci(i, o, e.target.value)}>
                    {Object.entries(GAYA_BELAJAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="card mt">
        <h3>Data & pemeliharaan</h3>
        <p className="note">Khusus masa pengembangan (data masih tersimpan di browser ini).</p>
        <div className="actions start">
          <button className="btn ghost" onClick={async () => { await isiDataContoh(); notify('24 data contoh ditambahkan') }}>Isi data contoh</button>
          <button className="btn ghost" onClick={() => setKonfirmasi('reset')}>Kembalikan pengaturan default</button>
          <button className="btn ghost danger-text" onClick={() => setKonfirmasi('hapus')}>Hapus semua data peserta</button>
        </div>
      </section>

      <div className={`savebar ${ubah ? 'on' : ''}`}>
        <span>Ada perubahan yang belum disimpan.</span>
        <div className="actions tight">
          <button className="btn ghost sm" onClick={() => setF(structuredClone(settings))}>Batalkan</button>
          <button className="btn sm" onClick={simpanSemua} disabled={simpan}>{simpan ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
        </div>
      </div>

      {konfirmasi && (
        <Modal
          title={konfirmasi === 'reset' ? 'Kembalikan pengaturan default?' : 'Hapus semua data peserta?'}
          onClose={() => setKonfirmasi(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setKonfirmasi(null)}>Batal</button>
              <button className="btn danger" onClick={jalankan}>Ya, lanjutkan</button>
            </>
          }
        >
          <p>{konfirmasi === 'reset' ? 'Harga, rekening, format nomor, pemetaan, dan kunci jawaban kembali ke nilai awal.' : 'Seluruh data peserta di browser ini akan dihapus permanen dan tidak bisa dikembalikan.'}</p>
        </Modal>
      )}
    </>
  )
}
