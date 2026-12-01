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
- [ ] Halaman admin: login, dashboard, data peserta (CRUD), pengaturan
- [ ] Backend / database asli

## Struktur folder

```
src/
  config/kgen.js        Daftar soal, tipe K-Gen, status, pengaturan default (harga, rekening, pemetaan, kunci)
  lib/hitung.js         Rumus: angka tanggal lahir → tipe K-Gen, skor gaya belajar, nomor sertifikat
  lib/validasi.js       Validasi isian form
  lib/format.js         Format rupiah, tanggal, link WhatsApp
  services/api.js       Lapisan data (sementara localStorage) — ganti ke backend asli di sini saja
  components/           Layout (header/footer), komponen form, stepper
  pages/daftar/         Halaman Daftar Tes (DaftarPage, Steps, DaftarSelesai)
  pages/CekPage.jsx     Halaman Cek Sertifikat
  index.css             Tema hijau–putih
```

## Catatan penting

- **Data masih dummy.** Pemetaan angka 1–9 → tipe K-Gen dan kunci jawaban gaya belajar ada di `src/config/kgen.js` dan perlu disesuaikan dengan aturan asli.
- **Penyimpanan sementara.** Data pendaftaran disimpan di `localStorage` browser, jadi hanya terlihat di browser yang sama. Untuk produksi, ganti fungsi di `src/services/api.js` agar terhubung ke backend (mis. Google Apps Script + Google Sheet, Supabase, atau API PHP/MySQL).
- **Hosting.** Karena memakai React Router (BrowserRouter), server perlu mengarahkan semua alamat ke `index.html` (di Netlify/Vercel ini otomatis lewat pengaturan rewrite; di Apache pakai `.htaccess`).
