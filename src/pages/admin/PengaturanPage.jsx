import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Modal from '../../components/Modal'
import { TextInput } from '../../components/Form'
import { saveSettings, resetSettings, isiDataContoh, hapusSemuaData, MODE_DEMO } from '../../services/api'
import { buatNomorSertifikat } from '../../lib/hitung'
import { rupiah, hariIniISO } from '../../lib/format'

export default function PengaturanPage() {
  const { settings, setSettings, notify, sesi } = useOutletContext()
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

  const simpanSemua = async () => {
    setSimpan(true)
    try {
      const s = await saveSettings({ ...f, harga: Number(f.harga) || 0, nomor: { ...f.nomor, prefix: f.nomor.prefix.toUpperCase(), cabang: f.nomor.cabang.toUpperCase() } })
      setSettings(s)
      setF(structuredClone(s))
      notify('Pengaturan disimpan')
    } catch (e) {
      notify(e.message)
    } finally {
      setSimpan(false)
    }
  }

  const jalankan = async () => {
    try {
    if (konfirmasi === 'reset') {
      const s = await resetSettings()
      setSettings(s)
      setF(structuredClone(s))
      notify('Pengaturan dikembalikan ke default')
    } else {
      await hapusSemuaData()
      notify('Semua data peserta dihapus')
    }
    } catch (e) {
      notify(e.message)
    }
    setKonfirmasi(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengaturan</h1>
          <p className="muted">Biaya, rekening, kontak admin, dan format nomor sertifikat.</p>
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
          <h3 className="mt-lg">Kontak admin</h3>
          <TextInput id="waAdmin" type="tel" label="No. WhatsApp admin" hint="(untuk tombol 'Hubungi admin' di halaman Cek)" value={f.waAdmin} onChange={(v) => set('waAdmin', v)} placeholder="08xxxxxxxxxx" />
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

          <p className="note mt">Pemetaan angka → tipe K-Gen dan kunci jawaban ada di menu <b>Kunci & Rumus</b>.</p>
        </section>
      </div>

      <section className="card mt">
        <h3>Data & pemeliharaan</h3>
        <p className="note">{MODE_DEMO ? 'Mode demo: data tersimpan di browser ini.' : 'Data tersimpan di Google Sheet. Hapus semua data hanya bisa dilakukan superadmin.'}</p>
        <div className="actions start">
          {MODE_DEMO && <button className="btn ghost" onClick={async () => { await isiDataContoh(); notify('24 data contoh ditambahkan') }}>Isi data contoh</button>}
          <button className="btn ghost" onClick={() => setKonfirmasi('reset')}>Kembalikan pengaturan default</button>
          {sesi?.role === 'superadmin' && <button className="btn ghost danger-text" onClick={() => setKonfirmasi('hapus')}>Hapus semua data peserta</button>}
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
          <p>{konfirmasi === 'reset' ? 'Harga, rekening, format nomor, pemetaan, soal, kunci jawaban, dan kolom form kembali ke nilai awal.' : 'Seluruh data peserta di browser ini akan dihapus permanen dan tidak bisa dikembalikan.'}</p>
        </Modal>
      )}
    </>
  )
}
