// Konfigurasi dasar Tes K-Gen.
// CATATAN: pemetaan angka → tipe dan kunci jawaban masih DUMMY.
// Ganti sesuai aturan asli Asma Learning Center. Nanti nilai ini dipindah
// ke halaman Admin > Pengaturan dan disimpan di database.

export const TIPE_KGEN = {
  Ti: 'Tanah Internal',
  Te: 'Tanah Eksternal',
  Ai: 'Api Internal',
  Ae: 'Api Eksternal',
  A: 'Air',
  Li: 'Logam Internal',
  Le: 'Logam Eksternal',
  Ki: 'Kayu Internal',
  Ke: 'Kayu Eksternal',
}

export const GAYA_BELAJAR = { V: 'Visual', A: 'Auditori', K: 'Kinestetik' }

export const STATUS_BAYAR = {
  belum: 'Belum bayar',
  verif: 'Menunggu verifikasi',
  lunas: 'Lunas',
  batal: 'Batal',
}

export const AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu']
export const JENIS_KELAMIN = ['Laki-laki', 'Perempuan']
export const GOLONGAN_DARAH = ['A', 'B', 'AB', 'O']
export const METODE_BAYAR = ['Transfer', 'Bayar di lokasi']

// 15 soal gaya belajar (sesuai Google Form "Form Test KGen & Gaya Belajar")
export const SOAL = [
  { q: 'Kalau ada orang yang meminta petunjuk jalan, biasanya saya akan', a: ['Menggambar peta jalan pada sebuah kertas', 'Memberitahu secara lisan (melalui ucapan)', 'Mencoba memberitahu dengan isyarat tangan atau langsung mengantar'] },
  { q: 'Saya paling suka permainan', a: ['Kata bergambar', 'Acak kata', 'Pantomim'] },
  { q: 'Saya ingin sekali menonton film di bioskop karena', a: ['Melihat cover iklan yang menarik', 'Membaca sinopsis cerita', 'Menonton potongan film'] },
  { q: 'Saya punya guru favorit. Saat mengajar, ia selalu menggunakan', a: ['Ceramah, diskusi dan debat', 'Diagram, bagan alur dan slide', 'Trial, uji coba dan praktik test'] },
  { q: 'Ketika bicara, biasanya saya paling suka', a: ['Berbicara perlahan dan jelas, tapi tidak suka mendengarkan terlalu lama', 'Mendengarkan orang lain bicara, baru kemudian berbicara', 'Berbicara dengan menggunakan bahasa tubuh dan gerakan yang banyak'] },
  { q: 'Sebelum mengerjakan sesuatu, saya biasanya', a: ['Membaca instruksinya terlebih dahulu', 'Mendengarkan instruksinya dari orang lain, baru mengerjakan', 'Langsung melakukan uji coba'] },
  { q: 'Ketika lupa sesuatu, biasanya saya…', a: ['Berusaha mengingat dari gambaran bentuk, warna atau cirinya', 'Berusaha mengingat dari ciri suaranya', 'Berusaha mengingat apa yang dilakukan dan penggunaannya'] },
  { q: 'Hal yang paling bisa saya ingat dari seseorang adalah', a: ['Ekspresi wajah yang menawan', 'Suara yang khas', 'Gerakan tubuh yang memukau'] },
  { q: 'Saat berkomunikasi, saya suka kalau…', a: ['Bertemu secara langsung', 'Bicara melalui telepon', 'Bertemu dalam sebuah kegiatan aktif'] },
  { q: 'Kemampuan yang saya bisa dan paling saya sukai adalah', a: ['Menggambar, melukis atau mewarnai', 'Bernyanyi atau bermain alat musik', 'Menari atau beladiri'] },
  { q: 'Ketika santai, saya biasanya', a: ['Membaca novel atau buku', 'Mendengarkan musik atau radio', 'Berolahraga atau bermain'] },
  { q: 'Saat marah, saya biasanya…', a: ['Lebih memilih untuk diam saja', 'Memaki dan berkata-kata secara emosional', 'Membanting barang atau memukul'] },
  { q: 'Konsentrasi saya terganggu jika', a: ['Kondisi ruangan yang berantakan dan tidak rapi', 'Bising dan suara gaduh', 'Gerakan yang ada di sekitar'] },
  { q: 'Saat belajar, saya biasanya', a: ['Membuat catatan atau rangkuman dari materi', 'Menghafal sambil menggunakan suara', 'Melakukan praktik atau simulasi dari pelajaran'] },
  { q: 'Saat membaca sesuatu saya biasanya', a: ['Menyukai bacaan yang bercerita tentang detail peristiwa', 'Menyukai bacaan yang memiliki banyak percakapan antar tokoh', 'Menyukai bacaan yang melibatkan aksi dari tokohnya'] },
]

// Pengaturan default (DUMMY)
export const DEFAULT_SETTINGS = {
  harga: 350000,
  tampilkanHarga: true, // false = harga disembunyikan di halaman publik
  rekening: { bank: 'BSI', nomor: '1234567890', atasNama: 'Asma Learning Center' },
  nomor: { prefix: 'SA', kode: '2424', cabang: 'BDG' },
  // angka hasil tanggal lahir (1–9) → kode tipe K-Gen
  peta: { 1: 'Ti', 2: 'Te', 3: 'Ai', 4: 'Ae', 5: 'A', 6: 'Li', 7: 'Le', 8: 'Ki', 9: 'Ke' },
  // kunci jawaban per soal: [opsi a, opsi b, opsi c]
  kunci: SOAL.map((_, i) => (i === 3 ? ['A', 'V', 'K'] : ['V', 'A', 'K'])),
}

// Akun admin DEMO — hanya untuk pengembangan (login masih simulasi di browser).
// Ganti dengan login lewat backend sebelum dipakai sungguhan.
export const ADMIN_DEMO = { username: 'admin', password: 'admin123', nama: 'Admin ALC' }
