// Tema visual per elemen hasil K-Gen (warna, ilustrasi, karakter).
// CATATAN: kata-kata karakter di bawah masih CONTOH — sesuaikan dengan
// deskripsi resmi dari Asma Learning Center.

export const ELEMEN = {
  Tanah: { warna: ['#6b3f17', '#c4904f'], soft: '#f7efe4', ink: '#5a3412', karakter: ['Stabil', 'Dapat diandalkan', 'Sabar', 'Membumi'] },
  Api: { warna: ['#a3220f', '#f39a1e'], soft: '#fff1e6', ink: '#8f2a0c', karakter: ['Bersemangat', 'Ekspresif', 'Berani', 'Hangat'] },
  Air: { warna: ['#0b4f93', '#43a9e3'], soft: '#e7f3fb', ink: '#0b4579', karakter: ['Tenang', 'Mudah beradaptasi', 'Mengalir', 'Peka'] },
  Logam: { warna: ['#3d4654', '#aab3c0'], soft: '#eef1f5', ink: '#323a46', karakter: ['Tegas', 'Teliti', 'Terstruktur', 'Fokus'] },
  Kayu: { warna: ['#1c5f28', '#6fb543'], soft: '#ecf6e5', ink: '#1a5224', karakter: ['Bertumbuh', 'Kreatif', 'Peduli', 'Gigih'] },
}

const PETA_TIPE = {
  Ti: ['Tanah', 'Internal'], Te: ['Tanah', 'Eksternal'],
  Ai: ['Api', 'Internal'], Ae: ['Api', 'Eksternal'],
  A: ['Air', null],
  Li: ['Logam', 'Internal'], Le: ['Logam', 'Eksternal'],
  Ki: ['Kayu', 'Internal'], Ke: ['Kayu', 'Eksternal'],
}

/** Info lengkap satu kode tipe: elemen, arah (Internal/Eksternal/null), dan temanya */
export function infoTipe(kode) {
  const [elemen, arah] = PETA_TIPE[kode] || ['Air', null]
  return { kode, elemen, arah, ...ELEMEN[elemen] }
}
