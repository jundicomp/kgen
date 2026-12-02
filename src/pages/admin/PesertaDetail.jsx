import Modal from '../../components/Modal'
import HasilKartu from '../../components/HasilElemen'
import { hitungHasil, rincianPerhitungan } from '../../lib/hitung'
import { tanggalID, linkWA } from '../../lib/format'
import { TIPE_KGEN, GAYA_BELAJAR, STATUS_BAYAR } from '../../config/kgen'

export default function PesertaDetail({ peserta: p, settings, onClose, onEdit }) {
  const h = hitungHasil(p, settings)
  const r = rincianPerhitungan(h.lahir, h.tipe, TIPE_KGEN[h.tipe])
  const pesan = `Halo ${p.nama}, berikut info Tes K-Gen Anda.\nNomor sertifikat: ${p.nomor}\nStatus: ${STATUS_BAYAR[p.status]}\nCek: ${window.location.origin}${import.meta.env.BASE_URL}cek`
  return (
    <Modal
      wide
      title={p.nama}
      onClose={onClose}
      footer={
        <>
          <a className="btn wa" href={linkWA(p.wa, pesan)} target="_blank" rel="noreferrer">Kirim info via WA</a>
          <button className="btn" onClick={onEdit}>Edit data</button>
        </>
      }
    >
      <div className="detail-grid">
        <div>
          <HasilKartu tipe={h.tipe} gaya={h.gaya.dominan} compact />
          <div className={`badge s-${p.status} mt`}>{STATUS_BAYAR[p.status]}</div>
          <p className="note">{p.status === 'lunas' ? 'Sertifikat sudah terbit.' : 'Sertifikat belum terbit sampai status Lunas.'}</p>
        </div>
        <div>
          <h3>Rincian perhitungan</h3>
          <div className="rincian">
            <div><span>Digit tanggal lahir <em>(d+d+m+m+y+y+y+y)</em></span><b>{r.digit}</b></div>
            <div><span>Penjumlahan</span><b>{r.jumlah}</b></div>
            <div><span>Angka akhir</span><b className="hasil-akhir">{r.akhir}</b></div>
          </div>
          <h3 className="mt">Skor gaya belajar</h3>
          <div className="barlist">
            {['V', 'A', 'K'].map((k) => (
              <div key={k} className="bl-row">
                <span className="bl-label">{GAYA_BELAJAR[k]}{h.gaya.dominan === k ? ' ★' : ''}</span>
                <div className="bl-track"><div style={{ width: `${(h.gaya.skor[k] / Math.max(1, h.gaya.total)) * 100}%`, background: '#1b7a43' }} /></div>
                <span className="bl-n">{h.gaya.skor[k]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <h3 className="mt">Data peserta</h3>
      <div className="summary two">
        <div><span>Nomor sertifikat</span><b>{p.nomor}</b></div>
        <div><span>Tanggal daftar</span><b>{tanggalID(p.tglDaftar)}</b></div>
        <div><span>Tempat, tgl lahir</span><b>{p.tempatLahir}, {tanggalID(p.tglLahir)}</b></div>
        <div><span>Jenis kelamin</span><b>{p.jk}</b></div>
        <div><span>Agama</span><b>{p.agama}</b></div>
        <div><span>Golongan darah</span><b>{p.golDarah || '-'}</b></div>
        <div><span>No. WA</span><b>{p.wa}</b></div>
        <div><span>Email</span><b>{p.email}</b></div>
        <div><span>Alamat</span><b>{p.alamat}</b></div>
        <div><span>Metode bayar</span><b>{p.metode}{p.buktiNama ? ` · ${p.buktiNama}` : ''}{p.buktiUrl && <> · <a href={p.buktiUrl} target="_blank" rel="noreferrer">Lihat bukti</a></>}</b></div>
        <div><span>Sumber input</span><b>{p.sumber}</b></div>
        {p.tglLunas && <div><span>Tanggal lunas</span><b>{tanggalID(p.tglLunas)}</b></div>}
      </div>
    </Modal>
  )
}
