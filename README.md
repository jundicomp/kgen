# K-Gen — Web App Tes Kecerdasan Genetika & Gaya Belajar

Web app untuk pendaftaran Tes K-Gen (Asma Learning Center): form pendaftaran publik, tes gaya belajar 15 soal, status pembayaran, cek sertifikat, dan (menyusul) halaman admin.

Dibangun dengan **React 19 + Vite + React Router**.

## Menjalankan di komputer

Butuh **Node.js 20+** (cek dengan `node -v`).

```bash
npm install      # sekali saja, untuk memasang dependensi
npm run dev      # buka http://localhost:5173
```

Build untuk produksi:

```bash
npm run build    # hasil di folder dist/
npm run preview  # coba hasil build di http://localhost:4173
```

## Status pengerjaan

- [x] Halaman depan — Daftar Tes (4 langkah: biodata, kontak, tes, pembayaran) + halaman berhasil
- [x] Cek Sertifikat — versi awal (cek status)
- [ ] Tampilan sertifikat + unduh PDF
- [x] Halaman admin: login (demo), dashboard + infografis, data peserta (CRUD + ekspor CSV), pengaturan
- [x] Edit Form (admin): ubah label kolom, tampil/sembunyi, wajib isi (*), edit/tambah/hapus/urutkan soal
- [x] Kunci & Rumus (admin): pemetaan angka 1–9 → tipe K-Gen (tanpa dobel), kunci jawaban V/A/K, simulator hitungan
- [ ] Backend / database asli

## Login admin (demo)

Buka `/admin` → username `admin`, kata sandi `admin123`. Login ini **masih simulasi di browser** dan wajib diganti dengan login lewat backend sebelum dipakai sungguhan.

## Struktur folder

```
src/
  config/kgen.js        Soal & kolom bawaan, tipe K-Gen, status, pengaturan default (harga, rekening, pemetaan)
  lib/hitung.js         Rumus: angka tanggal lahir → tipe K-Gen, skor gaya belajar, nomor sertifikat
  lib/validasi.js       Validasi isian form
  lib/format.js         Format rupiah, tanggal, link WhatsApp
  services/api.js       Lapisan data (sementara localStorage) — ganti ke backend asli di sini saja
  components/           Layout (header/footer), komponen form, stepper
  pages/daftar/         Halaman Daftar Tes (DaftarPage, Steps, DaftarSelesai)
  pages/CekPage.jsx     Halaman Cek Sertifikat
  pages/admin/          Login, AdminLayout (sidebar), Dashboard, Peserta (+Form, Detail), Edit Form, Kunci & Rumus, Pengaturan
  services/contoh.js    Generator data contoh untuk mencoba admin
  index.css             Tema hijau–putih
```

## Catatan penting

- **Data masih dummy.** Pemetaan angka 1–9 → tipe K-Gen dan kunci jawaban (Admin › Kunci & Rumus), serta teks soal (Admin › Edit Form) perlu disesuaikan dengan aturan asli. Nilai bawaannya ada di `src/config/kgen.js`.
- **Penyimpanan sementara.** Data pendaftaran disimpan di `localStorage` browser, jadi hanya terlihat di browser yang sama. Untuk produksi, ganti fungsi di `src/services/api.js` agar terhubung ke backend (mis. Google Apps Script + Google Sheet, Supabase, atau API PHP/MySQL).
- **Hosting.** Karena memakai React Router (BrowserRouter), server perlu mengarahkan semua alamat ke `index.html` (di Netlify/Vercel ini otomatis lewat pengaturan rewrite; di Apache pakai `.htaccess`).
