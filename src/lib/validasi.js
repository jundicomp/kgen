// Validasi form pendaftaran. Mengembalikan objek { namaField: 'pesan error' }.

export function normalisasiWA(wa) {
  let n = (wa || '').replace(/[^\d+]/g, '')
  if (n.startsWith('+62')) n = '0' + n.slice(3)
  else if (n.startsWith('62')) n = '0' + n.slice(2)
  return n
}

export function validasiBiodata(d) {
  const e = {}
  if (!d.nama?.trim()) e.nama = 'Nama wajib diisi.'
  else if (d.nama.trim().length < 3) e.nama = 'Nama terlalu pendek.'
  if (!d.agama) e.agama = 'Pilih agama.'
  if (!d.jk) e.jk = 'Pilih jenis kelamin.'
  if (!d.tempatLahir?.trim()) e.tempatLahir = 'Tempat lahir wajib diisi.'
  if (!d.tglLahir) e.tglLahir = 'Tanggal lahir wajib diisi.'
  else if (new Date(d.tglLahir) > new Date()) e.tglLahir = 'Tanggal lahir tidak boleh di masa depan.'
  return e
}

export function validasiKontak(d) {
  const e = {}
  if (!d.alamat?.trim()) e.alamat = 'Alamat wajib diisi.'
  if (!/^\S+@\S+\.\S+$/.test(d.email || '')) e.email = 'Format email belum benar.'
  if (!/^08\d{8,12}$/.test(normalisasiWA(d.wa))) e.wa = 'Nomor WA belum benar (contoh: 081234567890).'
  return e
}

export function validasiTes(jawaban) {
  const kosong = jawaban.findIndex((j) => j == null)
  return kosong >= 0 ? { [`s${kosong}`]: `Soal nomor ${kosong + 1} belum dijawab.`, _first: kosong } : {}
}

export function validasiBayar(d) {
  return d.metode ? {} : { metode: 'Pilih metode pembayaran.' }
}
