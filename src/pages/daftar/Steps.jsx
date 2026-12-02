import { TextInput, Select, RadioGroup, Field } from '../../components/Form'
import { AGAMA, JENIS_KELAMIN, GOLONGAN_DARAH, METODE_BAYAR } from '../../config/kgen'
import { rupiah } from '../../lib/format'
import DateInput from '../../components/DateInput'

// Properti label/wajib/tampil tiap kolom diambil dari settings.fields (Admin > Edit Form)
const prop = (fields, k) => {
  const f = fields[k] || {}
  return { tampil: f.tampil !== false, label: f.label, required: !!f.wajib }
}

export function StepBiodata({ data, set, err, fields }) {
  const nama = prop(fields, 'nama'), agama = prop(fields, 'agama'), jk = prop(fields, 'jk')
  const tempat = prop(fields, 'tempatLahir'), tgl = prop(fields, 'tglLahir'), gol = prop(fields, 'golDarah')
  return (
    <>
      <TextInput id="nama" label={nama.label} required={nama.required} value={data.nama} onChange={(v) => set('nama', v)} error={err.nama} autoComplete="name" />
      {agama.tampil && <Select id="agama" label={agama.label} required={agama.required} value={data.agama} onChange={(v) => set('agama', v)} options={AGAMA} error={err.agama} />}
      {jk.tampil && <RadioGroup name="jk" label={jk.label} required={jk.required} value={data.jk} onChange={(v) => set('jk', v)} options={JENIS_KELAMIN} error={err.jk} />}
      <div className="row">
        {tempat.tampil && <TextInput id="tempatLahir" label={tempat.label} required={tempat.required} value={data.tempatLahir} onChange={(v) => set('tempatLahir', v)} error={err.tempatLahir} />}
        <DateInput id="tglLahir" label={tgl.label} required={tgl.required} value={data.tglLahir} onChange={(v) => set('tglLahir', v)} error={err.tglLahir} />
      </div>
      {gol.tampil && (
        <RadioGroup
          name="golDarah"
          label={gol.label}
          required={gol.required}
          hint={gol.required ? '' : '(boleh dikosongkan jika belum tes)'}
          value={data.golDarah}
          onChange={(v) => set('golDarah', data.golDarah === v && !gol.required ? '' : v)}
          options={GOLONGAN_DARAH}
          error={err.golDarah}
        />
      )}
    </>
  )
}

export function StepKontak({ data, set, err, fields }) {
  const alamat = prop(fields, 'alamat'), email = prop(fields, 'email'), wa = prop(fields, 'wa')
  return (
    <>
      {alamat.tampil && <TextInput id="alamat" label={alamat.label} required={alamat.required} value={data.alamat} onChange={(v) => set('alamat', v)} error={err.alamat} autoComplete="street-address" />}
      <div className="row">
        {email.tampil && <TextInput id="email" type="email" label={email.label} required={email.required} value={data.email} onChange={(v) => set('email', v)} error={err.email} autoComplete="email" />}
        {wa.tampil && <TextInput id="wa" type="tel" inputMode="tel" label={wa.label} required={wa.required} value={data.wa} onChange={(v) => set('wa', v)} error={err.wa} placeholder="081234567890" autoComplete="tel" />}
      </div>
      {wa.tampil && <p className="note">Nomor sertifikat dan info pembayaran akan dikirim ke nomor WA ini.</p>}
    </>
  )
}

export function StepTes({ jawaban, setJawaban, err, soal, showProgress = true }) {
  const terjawab = jawaban.filter((j) => j != null).length
  return (
    <>
      {showProgress && (
        <div className="progress-line">
          <span>Terjawab {terjawab} dari {soal.length} soal</span>
        </div>
      )}
      {soal.map((s, i) => (
        <div key={s.id || i} id={`soal-${i}`} className={`soal ${err[`s${i}`] ? 'has-error' : ''}`}>
          <RadioGroup
            name={`s${i}`}
            label={`${i + 1}. ${s.q}`}
            required={s.wajib !== false}
            vertical
            value={jawaban[i] == null ? null : String(jawaban[i])}
            onChange={(v) => setJawaban(i, Number(v))}
            options={s.a.map((t, k) => ({ value: String(k), label: `${'abcd'[k]}. ${t}` }))}
            error={err[`s${i}`]}
          />
        </div>
      ))}
    </>
  )
}

export function StepBayar({ data, set, err, settings }) {
  const { rekening } = settings
  return (
    <>
      <div className="summary">
        <div><span>Peserta</span><b>{data.nama}</b></div>
        <div><span>Biaya tes</span><b>{settings.tampilkanHarga ? rupiah(settings.harga) : 'Diinformasikan admin via WhatsApp'}</b></div>
      </div>
      <RadioGroup name="metode" label="Metode pembayaran" required value={data.metode} onChange={(v) => set('metode', v)} options={METODE_BAYAR} error={err.metode} />
      {data.metode === 'Transfer' && (
        <div className="box-soft">
          <p>Transfer ke rekening berikut:</p>
          <p className="rek">{rekening.bank} <b>{rekening.nomor}</b><br />a.n. {rekening.atasNama}</p>
          <Field id="bukti" label="Bukti transfer" hint="(opsional, bisa menyusul)">
            <input id="bukti" type="file" accept="image/*,.pdf" className="input" onChange={(e) => { const f = e.target.files[0] || null; set('buktiFile', f); set('buktiNama', f?.name || '') }} />
            <span className="small muted">Gambar atau PDF, maksimal 5 MB.</span>
          </Field>
        </div>
      )}
      {data.metode === 'Bayar di lokasi' && (
        <div className="box-soft"><p>Silakan lakukan pembayaran di lokasi Asma Learning Center. Sertifikat terbit setelah admin mengonfirmasi pembayaran.</p></div>
      )}
      <label className="check">
        <input type="checkbox" checked={!!data.setuju} onChange={(e) => set('setuju', e.target.checked)} />
        <span>Saya menyatakan data yang saya isi sudah benar.</span>
      </label>
      {err.setuju && <div className="error">{err.setuju}</div>}
    </>
  )
}
