import { TextInput, Select, RadioGroup, Field } from '../../components/Form'
import { AGAMA, JENIS_KELAMIN, GOLONGAN_DARAH, METODE_BAYAR, SOAL } from '../../config/kgen'
import { rupiah } from '../../lib/format'

export function StepBiodata({ data, set, err }) {
  return (
    <>
      <TextInput id="nama" label="Nama lengkap" required value={data.nama} onChange={(v) => set('nama', v)} error={err.nama} autoComplete="name" />
      <Select id="agama" label="Agama" required value={data.agama} onChange={(v) => set('agama', v)} options={AGAMA} error={err.agama} />
      <RadioGroup name="jk" label="Jenis kelamin" required value={data.jk} onChange={(v) => set('jk', v)} options={JENIS_KELAMIN} error={err.jk} />
      <div className="row">
        <TextInput id="tempatLahir" label="Tempat lahir" required value={data.tempatLahir} onChange={(v) => set('tempatLahir', v)} error={err.tempatLahir} />
        <TextInput id="tglLahir" type="date" label="Tanggal lahir" required value={data.tglLahir} onChange={(v) => set('tglLahir', v)} error={err.tglLahir} />
      </div>
      <RadioGroup
        name="golDarah"
        label="Golongan darah"
        hint="(boleh dikosongkan jika belum tes)"
        value={data.golDarah}
        onChange={(v) => set('golDarah', data.golDarah === v ? '' : v)}
        options={GOLONGAN_DARAH}
      />
    </>
  )
}

export function StepKontak({ data, set, err }) {
  return (
    <>
      <TextInput id="alamat" label="Alamat" required value={data.alamat} onChange={(v) => set('alamat', v)} error={err.alamat} autoComplete="street-address" />
      <div className="row">
        <TextInput id="email" type="email" label="Email" required value={data.email} onChange={(v) => set('email', v)} error={err.email} autoComplete="email" />
        <TextInput id="wa" type="tel" inputMode="tel" label="No. telepon / WA" required value={data.wa} onChange={(v) => set('wa', v)} error={err.wa} placeholder="081234567890" autoComplete="tel" />
      </div>
      <p className="note">Nomor sertifikat dan info pembayaran akan dikirim ke nomor WA ini.</p>
    </>
  )
}

export function StepTes({ jawaban, setJawaban, err }) {
  const terjawab = jawaban.filter((j) => j != null).length
  return (
    <>
      <div className="progress-line">
        <span>Terjawab {terjawab} dari {SOAL.length} soal</span>
        <div className="track"><div style={{ width: `${(terjawab / SOAL.length) * 100}%` }} /></div>
      </div>
      {SOAL.map((s, i) => (
        <div key={i} id={`soal-${i}`} className={`soal ${err[`s${i}`] ? 'has-error' : ''}`}>
          <RadioGroup
            name={`s${i}`}
            label={`${i + 1}. ${s.q}`}
            vertical
            value={jawaban[i] == null ? null : String(jawaban[i])}
            onChange={(v) => setJawaban(i, Number(v))}
            options={s.a.map((t, k) => ({ value: String(k), label: `${'abc'[k]}. ${t}` }))}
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
            <input id="bukti" type="file" accept="image/*,.pdf" className="input" onChange={(e) => set('buktiNama', e.target.files[0]?.name || '')} />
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
