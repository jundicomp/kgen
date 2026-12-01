// Validasi form pendaftaran. Mengembalikan objek { namaField: 'pesan error' }.
// `fields` = settings.fields → menentukan kolom mana yang tampil & wajib.

export function normalisasiWA(wa) {
  let n = (wa || '').replace(/[^\d+]/g, '')
  if (n.startsWith('+62')) n = '0' + n.slice(3)
  else if (n.startsWith('62')) n = '0' + n.slice(2)
  return n
}

const kosong = (v) => v == null || String(v).trim() === ''
const aktif = (fields, k) => fields?.[k]?.tampil !== false
const wajib = (fields, k) => aktif(fields, k) && fields?.[k]?.wajib

function cekWajib(d, fields, keys, pesan) {
  const e = {}
  keys.forEach((k) => {
    if (wajib(fields, k) && kosong(d[k])) e[k] = pesan[k] || `${fields[k].label} wajib diisi.`
  })
  return e
}

export function validasiBiodata(d, fields) {
  const e = cekWajib(d, fields, ['nama', 'agama', 'jk', 'tempatLahir', 'tglLahir', 'golDarah'], {
    agama: 'Pilih agama.', jk: 'Pilih jenis kelamin.', golDarah: 'Pilih golongan darah.',
  })
  if (!e.nama && d.nama && d.nama.trim().length < 3) e.nama = 'Nama terlalu pendek.'
  if (!e.tglLahir && d.tglLahir && new Date(d.tglLahir) > new Date()) e.tglLahir = 'Tanggal lahir tidak boleh di masa depan.'
  return e
}

export function validasiKontak(d, fields) {
  const e = cekWajib(d, fields, ['alamat', 'email', 'wa'], {})
  if (!e.email && aktif(fields, 'email') && !kosong(d.email) && !/^\S+@\S+\.\S+$/.test(d.email)) e.email = 'Format email belum benar.'
  if (!e.wa && aktif(fields, 'wa') && !kosong(d.wa) && !/^08\d{8,12}$/.test(normalisasiWA(d.wa))) e.wa = 'Nomor WA belum benar (contoh: 081234567890).'
  return e
}

export function validasiTes(jawaban, soal) {
  const i = soal.findIndex((s, k) => s.wajib !== false && jawaban[k] == null)
  return i >= 0 ? { [`s${i}`]: `Soal nomor ${i + 1} wajib dijawab.`, _first: i } : {}
}

export function validasiBayar(d) {
  return d.metode ? {} : { metode: 'Pilih metode pembayaran.' }
}
