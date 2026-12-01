import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Modal from '../../components/Modal'
import { saveSettings } from '../../services/api'
import { GAYA_BELAJAR, URUTAN_BIODATA, URUTAN_KONTAK, DEFAULT_FIELDS, DEFAULT_SOAL } from '../../config/kgen'
import { IconUp, IconDown, IconTrash, IconPlus } from '../../components/Icons'

const MAX_OPSI = 4
const MIN_OPSI = 2
const uidSoal = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function BarisKolom({ k, f, onChange }) {
  const terkunci = !!f.kunci
  return (
    <div className="kolom-row">
      <div className="kolom-label">
        <input className="input sm" value={f.label} onChange={(e) => onChange({ ...f, label: e.target.value })} aria-label={`Label kolom ${k}`} />
        {terkunci && <span className="small muted">Dikunci sistem (dipakai untuk identitas/perhitungan)</span>}
      </div>
      <label className={`mini-switch ${terkunci ? 'disabled' : ''}`}>
        <input type="checkbox" checked={f.tampil !== false} disabled={terkunci} onChange={(e) => onChange({ ...f, tampil: e.target.checked, wajib: e.target.checked ? f.wajib : false })} />
        <span className="slider" aria-hidden />
        <span className="small">Tampil</span>
      </label>
      <label className={`wajib-check ${terkunci || f.tampil === false ? 'disabled' : ''}`}>
        <input type="checkbox" checked={!!f.wajib} disabled={terkunci || f.tampil === false} onChange={(e) => onChange({ ...f, wajib: e.target.checked })} />
        <span className="small">Wajib <i className="req">*</i></span>
      </label>
    </div>
  )
}

export default function FormPage() {
  const { settings, setSettings, notify } = useOutletContext()
  const [fields, setFields] = useState(() => structuredClone(settings.fields))
  const [soal, setSoal] = useState(() => structuredClone(settings.soal))
  const [simpan, setSimpan] = useState(false)
  const [hapusIdx, setHapusIdx] = useState(null)
  const [resetForm, setResetForm] = useState(false)
  const [err, setErr] = useState('')
  const [tab, setTab] = useState('biodata')

  const ubah = JSON.stringify(fields) !== JSON.stringify(settings.fields) || JSON.stringify(soal) !== JSON.stringify(settings.soal)

  const setField = (k, v) => setFields((o) => ({ ...o, [k]: v }))
  const updSoal = (i, fn) => setSoal((o) => o.map((s, k) => (k === i ? fn(structuredClone(s)) : s)))
  const pindah = (i, arah) =>
    setSoal((o) => {
      const j = i + arah
      if (j < 0 || j >= o.length) return o
      const n = [...o]
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })
  const tambahSoal = () => {
    setSoal((o) => [...o, { id: uidSoal(), q: '', a: ['', '', ''], kunci: ['V', 'A', 'K'], wajib: true }])
    setTimeout(() => document.querySelector('.soal-edit:last-of-type textarea')?.focus(), 50)
  }

  const masalah = soal
    .map((s, i) => (!s.q.trim() || s.a.some((t) => !t.trim()) ? i + 1 : null))
    .filter(Boolean)

  const simpanSemua = async () => {
    if (masalah.length) {
      setErr(`Soal ${masalah.join(', ')} masih ada teks yang kosong.`)
      return
    }
    if (Object.values(fields).some((f) => !f.label.trim())) {
      setErr('Label kolom tidak boleh kosong.')
      return
    }
    setErr('')
    setSimpan(true)
    const bersih = soal.map((s) => ({ ...s, q: s.q.trim(), a: s.a.map((t) => t.trim()) }))
    const s = await saveSettings({ ...settings, fields, soal: bersih })
    setSettings(s)
    setSoal(structuredClone(s.soal))
    setFields(structuredClone(s.fields))
    setSimpan(false)
    notify('Form disimpan — berlaku di halaman depan')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Edit form</h1>
          <p className="muted">Atur kolom pendaftaran, pertanyaan tes, kunci jawaban, dan mana yang wajib diisi (bertanda <i className="req">*</i>).</p>
        </div>
      </div>

      <div className="tabs big" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'biodata'} className={tab === 'biodata' ? 'on' : ''} onClick={() => setTab('biodata')}>Biodata <span className="tab-n">{URUTAN_BIODATA.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === 'kontak'} className={tab === 'kontak' ? 'on' : ''} onClick={() => setTab('kontak')}>Kontak <span className="tab-n">{URUTAN_KONTAK.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === 'soal'} className={tab === 'soal' ? 'on' : ''} onClick={() => setTab('soal')}>Soal tes gaya belajar <span className="tab-n">{soal.length}</span></button>
      </div>

      {tab !== 'soal' && (
        <section className="card">
          <h3>{tab === 'biodata' ? 'Kolom biodata' : 'Kolom kontak'}</h3>
          <p className="note">Ubah label, sembunyikan kolom yang tidak diperlukan, dan tentukan mana yang wajib.</p>
          <div className="kolom-head"><span>Label kolom</span><span>Tampil</span><span>Wajib</span></div>
          {(tab === 'biodata' ? URUTAN_BIODATA : URUTAN_KONTAK).map((k) => <BarisKolom key={k} k={k} f={fields[k]} onChange={(v) => setField(k, v)} />)}
        </section>
      )}

      {tab === 'soal' && (
      <section className="card">
        <h3>Soal tes gaya belajar ({soal.length})</h3>
        <div className="page-head" style={{ marginBottom: 0, alignItems: 'center' }}>
          <p className="note" style={{ margin: 0 }}>Setiap opsi jawaban diberi kunci: Visual, Auditori, atau Kinestetik.</p>
          <button type="button" className="btn ghost sm" onClick={() => setResetForm(true)}>Kembalikan soal bawaan</button>
        </div>
        <div className="warn">Mengubah soal atau kunci juga mengubah hasil gaya belajar peserta lama saat dihitung ulang. Sebaiknya atur soal sebelum tes dibuka.</div>

        {soal.map((s, i) => (
          <div key={s.id} className="soal-edit">
            <div className="soal-edit-head">
              <span className="soal-no">{i + 1}</span>
              <label className="wajib-check">
                <input type="checkbox" checked={s.wajib !== false} onChange={(e) => updSoal(i, (x) => ({ ...x, wajib: e.target.checked }))} />
                <span className="small">Wajib dijawab <i className="req">*</i></span>
              </label>
              <div className="soal-tools">
                <button type="button" className="icon-btn" onClick={() => pindah(i, -1)} disabled={i === 0} aria-label={`Naikkan soal ${i + 1}`}><IconUp size={18} /></button>
                <button type="button" className="icon-btn" onClick={() => pindah(i, 1)} disabled={i === soal.length - 1} aria-label={`Turunkan soal ${i + 1}`}><IconDown size={18} /></button>
                <button type="button" className="icon-btn danger-text" onClick={() => setHapusIdx(i)} disabled={soal.length <= 1} aria-label={`Hapus soal ${i + 1}`}><IconTrash size={18} /></button>
              </div>
            </div>
            <textarea className={`input ${!s.q.trim() ? 'kosong' : ''}`} rows={2} placeholder="Tulis pertanyaan…" value={s.q} onChange={(e) => updSoal(i, (x) => ({ ...x, q: e.target.value }))} aria-label={`Pertanyaan ${i + 1}`} />
            <div className="opsi-list">
              {s.a.map((t, o) => (
                <div key={o} className="opsi-row">
                  <span className="opsi-key">{'abcd'[o]}</span>
                  <input className={`input sm ${!t.trim() ? 'kosong' : ''}`} placeholder={`Opsi ${'abcd'[o]}`} value={t} onChange={(e) => updSoal(i, (x) => { x.a[o] = e.target.value; return x })} aria-label={`Soal ${i + 1} opsi ${'abcd'[o]}`} />
                  <select className="input sm kunci-sel" value={s.kunci[o]} onChange={(e) => updSoal(i, (x) => { x.kunci[o] = e.target.value; return x })} aria-label={`Kunci soal ${i + 1} opsi ${'abcd'[o]}`}>
                    {Object.entries(GAYA_BELAJAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button type="button" className="icon-btn" disabled={s.a.length <= MIN_OPSI} onClick={() => updSoal(i, (x) => { x.a.splice(o, 1); x.kunci.splice(o, 1); return x })} aria-label={`Hapus opsi ${'abcd'[o]}`}><IconTrash size={16} /></button>
                </div>
              ))}
              {s.a.length < MAX_OPSI && (
                <button type="button" className="link-btn" onClick={() => updSoal(i, (x) => { x.a.push(''); x.kunci.push('V'); return x })}><IconPlus size={16} /> Tambah opsi</button>
              )}
            </div>
          </div>
        ))}
        <button type="button" className="btn ghost full mt" onClick={tambahSoal}><IconPlus size={18} />&nbsp;Tambah soal</button>
      </section>
      )}

      <div className={`savebar ${ubah ? 'on' : ''}`}>
        <span>{err ? <span className="error" style={{ margin: 0 }}>{err}</span> : 'Ada perubahan form yang belum disimpan.'}</span>
        <div className="actions tight">
          <button className="btn ghost sm" onClick={() => { setFields(structuredClone(settings.fields)); setSoal(structuredClone(settings.soal)); setErr('') }}>Batalkan</button>
          <button className="btn sm" onClick={simpanSemua} disabled={simpan}>{simpan ? 'Menyimpan…' : 'Simpan form'}</button>
        </div>
      </div>

      {hapusIdx != null && (
        <Modal
          title={`Hapus soal nomor ${hapusIdx + 1}?`}
          onClose={() => setHapusIdx(null)}
          footer={<><button className="btn ghost" onClick={() => setHapusIdx(null)}>Batal</button><button className="btn danger" onClick={() => { setSoal((o) => o.filter((_, k) => k !== hapusIdx)); setHapusIdx(null) }}>Ya, hapus</button></>}
        >
          <p>“{soal[hapusIdx]?.q || 'Soal tanpa teks'}” akan dihapus dari form. Perubahan baru berlaku setelah Anda klik Simpan form.</p>
        </Modal>
      )}
      {resetForm && (
        <Modal
          title="Kembalikan soal & kolom bawaan?"
          onClose={() => setResetForm(false)}
          footer={<><button className="btn ghost" onClick={() => setResetForm(false)}>Batal</button><button className="btn danger" onClick={() => { setSoal(structuredClone(DEFAULT_SOAL)); setFields(structuredClone(DEFAULT_FIELDS)); setResetForm(false) }}>Kembalikan</button></>}
        >
          <p>15 soal bawaan, kunci jawabannya, dan pengaturan kolom akan dipulihkan. Klik Simpan form setelahnya untuk menerapkan.</p>
        </Modal>
      )}
    </>
  )
}
