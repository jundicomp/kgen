// Logika perhitungan Tes K-Gen

const jumlahDigit = (n) => String(n).split('').reduce((a, b) => a + Number(b), 0)

/**
 * Hitung angka tanggal lahir.
 * Contoh: "2022-09-22" → digit 2,0,2,2,0,9,2,2 → 19 → 10 → 1
 * @param {string} tglISO format YYYY-MM-DD (dari <input type="date">)
 */
export function hitungAngkaLahir(tglISO) {
  const [y, m, d] = tglISO.split('-')
  const digit = (d + m + y).split('').map(Number) // urutan DD MM YYYY
  let total = digit.reduce((a, b) => a + b, 0)
  const langkah = [total]
  while (total > 9) {
    total = jumlahDigit(total)
    langkah.push(total)
  }
  return { digit, langkah, angka: total }
}

/** Angka 1–9 → kode tipe K-Gen sesuai pengaturan */
export function tipeDariAngka(angka, peta) {
  return peta[angka]
}

/**
 * Hitung skor gaya belajar dari jawaban (array index opsi per soal).
 * soal = settings.soal → tiap soal punya `kunci` (V/A/K per opsi).
 * Jika seri, urutan prioritas V → A → K.
 */
export function hitungGayaBelajar(jawaban = [], soal = []) {
  const skor = { V: 0, A: 0, K: 0 }
  soal.forEach((s, i) => {
    const pilihan = jawaban[i]
    const kat = pilihan == null ? null : s.kunci?.[pilihan]
    if (kat && skor[kat] != null) skor[kat]++
  })
  const dominan = ['V', 'A', 'K'].reduce((best, k) => (skor[k] > skor[best] ? k : best), 'V')
  return { skor, dominan, total: soal.length }
}

/** Ringkasan hasil lengkap satu peserta */
export function hitungHasil(peserta, settings) {
  const lahir = hitungAngkaLahir(peserta.tglLahir)
  const tipe = tipeDariAngka(lahir.angka, settings.peta)
  const gaya = hitungGayaBelajar(peserta.jawaban, settings.soal)
  return { lahir, tipe, gaya }
}

/**
 * Nomor sertifikat: PREFIX.KODE.DDMMYY(tgl daftar).URUT CABANG
 * Contoh: SA.2424.011226.0026 BDG
 */
export function buatNomorSertifikat(urut, tglDaftarISO, cfg) {
  const [y, m, d] = tglDaftarISO.split('-')
  return `${cfg.prefix}.${cfg.kode}.${d}${m}${y.slice(2)}.${String(urut).padStart(4, '0')} ${cfg.cabang}`
}

/**
 * Teks rincian perhitungan untuk ditampilkan.
 * digit:  "0 + 1 + 1 + 2 + 2 + 0 + 2 + 6 = 14"
 * jumlah: "14 → 1 + 4 = 5"  (bisa beberapa tahap: "29 → 2 + 9 = 11 → 1 + 1 = 2")
 * akhir:  "5 = A : Air"
 */
export function rincianPerhitungan(lahir, tipe, namaTipe) {
  const digit = `${lahir.digit.join(' + ')} = ${lahir.langkah[0]}`
  let jumlah
  if (lahir.langkah.length === 1) jumlah = `${lahir.langkah[0]} (sudah 1 digit)`
  else {
    jumlah = String(lahir.langkah[0])
    for (let i = 1; i < lahir.langkah.length; i++) {
      jumlah += ` → ${String(lahir.langkah[i - 1]).split('').join(' + ')} = ${lahir.langkah[i]}`
    }
  }
  return { digit, jumlah, akhir: `${lahir.angka} = ${tipe} : ${namaTipe}` }
}
