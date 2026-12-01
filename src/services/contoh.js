// Generator data contoh (dummy) untuk mencoba halaman admin.
import { SOAL } from '../config/kgen'

const NAMA = ['Budi Santoso', 'Siti Rahmawati', 'Ahmad Fauzi', 'Dewi Lestari', 'Rizky Pratama', 'Nur Aini', 'Fajar Hidayat', 'Intan Permata', 'Hendra Wijaya', 'Putri Ayu', 'Dimas Saputra', 'Laila Fitri', 'Yusuf Maulana', 'Rina Marlina', 'Arif Rahman', 'Salsa Nabila', 'Galih Prakoso', 'Maya Sari', 'Ilham Akbar', 'Zahra Aulia', 'Teguh Setiawan', 'Annisa Putri', 'Bayu Nugroho', 'Citra Kirana']
const KOTA = ['Bandung', 'Cimahi', 'Garut', 'Sumedang', 'Jakarta', 'Bekasi']

export function buatDataContoh(urutAwal = 0) {
  let seed = 11
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const pick = (a) => a[Math.floor(rnd() * a.length)]
  const p2 = (n) => String(n).padStart(2, '0')
  const now = new Date()

  return NAMA.map((nama, i) => {
    let d = new Date(now.getFullYear(), now.getMonth() - Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 27))
    if (d > now) d = new Date(now) // jangan sampai tanggal daftar di masa depan
    const tglDaftar = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
    const tglLahir = `${1975 + Math.floor(rnd() * 40)}-${p2(1 + Math.floor(rnd() * 12))}-${p2(1 + Math.floor(rnd() * 28))}`
    const condong = Math.floor(rnd() * 3)
    const status = pick(['lunas', 'lunas', 'lunas', 'lunas', 'verif', 'belum', 'batal'])
    const metode = pick(['Transfer', 'Bayar di lokasi'])
    return {
      urut: urutAwal + i + 1,
      nama,
      agama: pick(['Islam', 'Islam', 'Islam', 'Kristen', 'Katolik']),
      jk: i % 2 ? 'Perempuan' : 'Laki-laki',
      tempatLahir: pick(KOTA),
      tglLahir,
      golDarah: pick(['A', 'B', 'AB', 'O', 'O', '']),
      alamat: `Jl. Contoh No. ${i + 3}, ${pick(KOTA)}`,
      email: `${nama.split(' ')[0].toLowerCase()}@contoh.id`,
      wa: '0812' + String(10000000 + Math.floor(rnd() * 89999999)),
      jawaban: SOAL.map(() => (rnd() < 0.55 ? condong : Math.floor(rnd() * 3))),
      metode,
      buktiNama: status === 'verif' ? 'bukti-transfer.jpg' : '',
      status,
      sumber: rnd() < 0.3 ? 'Admin' : 'Form depan',
      tglDaftar,
      dibuat: d.toISOString(),
      contoh: true,
    }
  })
}
