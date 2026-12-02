import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { saveSettings } from '../../services/api'
import { TIPE_KGEN, GAYA_BELAJAR } from '../../config/kgen'
import { infoTipe } from '../../config/elemen'
import { hitungAngkaLahir, rincianPerhitungan } from '../../lib/hitung'
import DateInput from '../../components/DateInput'
import HasilKartu, { ElemenArt } from '../../components/HasilElemen'

const ANGKA = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const KODE = Object.keys(TIPE_KGEN)
const WARNA_GAYA = { V: 'gv', A: 'ga', K: 'gk' }

export default function RumusPage() {
  const { settings, setSettings, notify } = useOutletContext()
  const [peta, setPeta] = useState(() => ({ ...settings.peta }))
  const [kunci, setKunci] = useState(() => settings.soal.map((s) => [...s.kunci]))
  const [tglSim, setTglSim] = useState('2010-09-22')
  const [simpan, setSimpan] = useState(false)

  const ubah = JSON.stringify(peta) !== JSON.stringify(settings.peta) || JSON.stringify(kunci) !== JSON.stringify(settings.soal.map((s) => s.kunci))
  const kosong = ANGKA.filter((n) => !peta[n])
  const terpakai = (kecuali) => new Set(ANGKA.filter((n) => n !== kecuali && peta[n]).map((n) => peta[n]))
  const sisa = KODE.filter((k) => !Object.values(peta).includes(k))

  const sim = tglSim ? hitungAngkaLahir(tglSim) : null
  const simTipe = sim ? peta[sim.angka] : null
  const simR = sim && simTipe ? rincianPerhitungan(sim, simTipe, TIPE_KGEN[simTipe]) : null

  const simpanSemua = async () => {
    if (kosong.length) return notify(`Angka ${kosong.join(', ')} belum dipasangkan ke tipe`)
    setSimpan(true)
    const soal = settings.soal.map((s, i) => ({ ...s, kunci: kunci[i] }))
    try {
      const s = await saveSettings({ ...settings, peta, soal })
      setSettings(s)
      setPeta({ ...s.peta })
      setKunci(s.soal.map((q) => [...q.kunci]))
      notify('Kunci & rumus disimpan')
    } catch (e) {
      notify(e.message)
    } finally {
      setSimpan(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kunci & rumus</h1>
          <p className="muted">Pemetaan angka tanggal lahir ke tipe K-Gen, kunci jawaban gaya belajar, dan simulator hitungan.</p>
        </div>
      </div>

      <div className="rumus-grid">
        <section className="card">
          <h3>1 · Pemetaan angka → tipe K-Gen</h3>
          <p className="note">Setiap tipe hanya boleh dipakai satu angka. Tipe yang sudah dipasang tidak muncul lagi di angka lain. Untuk menukar, kosongkan dulu salah satunya.</p>
          {sisa.length > 0 && (
            <div className="warn">
              Belum dipasang: {sisa.map((k) => <b key={k} className="chip-tipe">{k}</b>)}
              {kosong.length > 0 && <> · Angka kosong: <b>{kosong.join(', ')}</b></>}
            </div>
          )}
          <div className="peta-kartu">
            {ANGKA.map((n) => {
              const kode = peta[n]
              const t = kode ? infoTipe(kode) : null
              const dipakai = terpakai(n)
              return (
                <div key={n} className={`pk ${kode ? 'isi' : 'kosong'}`} style={t ? { '--e1': t.warna[0], '--e2': t.warna[1] } : undefined}>
                  <div className="pk-top">
                    <span className="pk-n">{n}</span>
                    {t && <span className="pk-art"><ElemenArt elemen={t.elemen} size={34} /></span>}
                  </div>
                  <select className="input sm" value={kode || ''} onChange={(e) => setPeta((p) => ({ ...p, [n]: e.target.value }))} aria-label={`Tipe untuk angka ${n}`}>
                    <option value="">— kosongkan —</option>
                    {KODE.filter((k) => k === kode || !dipakai.has(k)).map((k) => <option key={k} value={k}>{k} · {TIPE_KGEN[k]}</option>)}
                  </select>
                </div>
              )
            })}
          </div>
        </section>

        <section className="card">
          <h3>2 · Simulator hitungan</h3>
          <p className="note">Ketik tanggal lahir untuk mengecek hasilnya dengan pemetaan di sebelah (termasuk yang belum disimpan).</p>
          <DateInput id="sim" label="Tanggal lahir" value={tglSim} onChange={setTglSim} />
          {sim && (
            <div className="sim-steps">
              <div><span>1</span><div><small>Digit (d+d+m+m+y+y+y+y)</small><b>{sim.digit.join(' + ')} = {sim.langkah[0]}</b></div></div>
              <div><span>2</span><div><small>Jumlahkan sampai 1 digit</small><b>{simR ? simR.jumlah : sim.langkah.join(' → ')}</b></div></div>
              <div><span>3</span><div><small>Cocokkan ke pemetaan</small><b>{simTipe ? `${sim.angka} = ${simTipe} : ${TIPE_KGEN[simTipe]}` : `Angka ${sim.angka} belum dipasangkan`}</b></div></div>
            </div>
          )}
          {simTipe && <div className="mt"><HasilKartu tipe={simTipe} compact label="Hasil simulasi" /></div>}
        </section>
      </div>

      <section className="card mt">
        <h3>3 · Kunci jawaban gaya belajar</h3>
        <p className="note">Tentukan setiap opsi masuk ke Visual, Auditori, atau Kinestetik. Teks soal diubah di menu <Link to="/admin/form">Edit Form</Link>.</p>
        <div className="kunci-legend">
          {Object.entries(GAYA_BELAJAR).map(([k, v]) => <span key={k} className={`kg ${WARNA_GAYA[k]}`}>{k} = {v}</span>)}
        </div>
        <div className="table-wrap">
          <table className="table kunci-table">
            <thead>
              <tr><th>No</th><th>Pertanyaan</th><th>a</th><th>b</th><th>c</th><th>d</th><th>Ringkas</th></tr>
            </thead>
            <tbody>
              {settings.soal.map((s, i) => (
                <tr key={s.id}>
                  <td><b>{i + 1}</b></td>
                  <td className="kt-q">{s.q}</td>
                  {[0, 1, 2, 3].map((o) => (
                    <td key={o}>
                      {s.a[o] != null ? (
                        <select className={`kunci-pill ${WARNA_GAYA[kunci[i][o]]}`} value={kunci[i][o]} title={s.a[o]} aria-label={`Soal ${i + 1} opsi ${'abcd'[o]}: ${s.a[o]}`}
                          onChange={(e) => setKunci((k) => k.map((r, ri) => (ri === i ? r.map((x, oi) => (oi === o ? e.target.value : x)) : r)))}>
                          {Object.keys(GAYA_BELAJAR).map((g) => <option key={g} value={g}>{g}</option>)}
                        </select>
                      ) : <span className="muted">–</span>}
                    </td>
                  ))}
                  <td className="small muted">{kunci[i].join(' / ')}{new Set(kunci[i]).size < kunci[i].length ? ' (ada dobel)' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={`savebar ${ubah ? 'on' : ''}`}>
        <span>{kosong.length ? `Angka ${kosong.join(', ')} belum dipasangkan.` : 'Ada perubahan kunci/rumus yang belum disimpan.'}</span>
        <div className="actions tight">
          <button className="btn ghost sm" onClick={() => { setPeta({ ...settings.peta }); setKunci(settings.soal.map((s) => [...s.kunci])) }}>Batalkan</button>
          <button className="btn sm" onClick={simpanSemua} disabled={simpan || kosong.length > 0}>{simpan ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </>
  )
}
