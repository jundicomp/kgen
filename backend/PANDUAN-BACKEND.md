# Panduan memasang backend K-Gen (Google Sheet + Apps Script)

Waktu: sekitar 10–15 menit. Yang dibutuhkan: akun Google milik Asma Learning Center
(sebaiknya akun lembaga, bukan pribadi, karena data peserta & bukti transfer akan tersimpan di sana).

## 1. Buat Google Sheet

1. Buka https://sheets.google.com → **Blank / Kosong**.
2. Beri nama, misalnya **Database Tes K-Gen**.

## 2. Tempel kode backend

1. Di Sheet tadi: menu **Ekstensi → Apps Script**.
2. Hapus isi `Code.gs` bawaan, lalu tempel seluruh isi file `backend/Code.gs` dari proyek ini.
3. Di bagian atas kode, ubah akun admin pertama:
   ```js
   const ADMIN_AWAL = { username: 'admin', nama: 'Admin ALC', password: 'GANTI-KATA-SANDI-INI' };
   ```
   Ganti `password` dengan kata sandi yang kuat (minimal 8 karakter).
4. Klik ikon **Simpan** (💾).

## 3. Jalankan setup (sekali saja)

1. Di toolbar Apps Script, pilih fungsi **setup** di dropdown, lalu klik **Jalankan / Run**.
2. Google akan meminta izin → **Tinjau izin** → pilih akun → **Lanjutan / Advanced** →
   **Buka (tidak aman)** → **Izinkan**. (Peringatan ini normal untuk skrip buatan sendiri.)
3. Kembali ke Sheet: sekarang ada tab **Peserta, Pengaturan, Admin, Sesi**.
4. Setelah berhasil, **hapus kata sandi** dari `ADMIN_AWAL` di kode (ganti jadi `''`) lalu simpan.
   Kata sandi sudah tersimpan dalam bentuk hash di tab Admin.

## 4. Deploy sebagai Web App

1. Klik **Deploy → Deployment baru / New deployment**.
2. Ikon roda gigi → pilih **Aplikasi web / Web app**.
3. Isi:
   - Deskripsi: `K-Gen API v1`
   - Jalankan sebagai / Execute as: **Saya (akun Anda)**
   - Yang memiliki akses / Who has access: **Siapa saja / Anyone**
4. Klik **Deploy** → salin **URL Aplikasi web** (berakhiran `/exec`).
5. Tes: buka URL itu di browser. Harus muncul tulisan seperti `{"ok":true,"app":"K-Gen API",...}`.

## 5. Sambungkan ke aplikasi React

1. Di folder proyek (`D:\PROJECT SOFTWARE JUNDI\Kgen`), buat file bernama **`.env`**
   (salin dari `.env.example`), isinya:
   ```
   VITE_API_URL=https://script.google.com/macros/s/XXXXXXXX/exec
   ```
2. Coba di komputer: `npm run dev` → buka http://localhost:5173/admin → login dengan akun dari langkah 2.
   Label **MODE DEMO** di kanan atas admin harus sudah hilang.
3. Upload ke GitHub:
   ```bash
   git add .
   git commit -m "Sambungkan ke backend Google Sheet"
   git push
   ```
   File `.env` ikut ter-upload dan dipakai saat GitHub Actions membangun web.
   (URL Web App memang publik, jadi aman di repo. Yang rahasia hanya kata sandi admin.)

## 6. Mulai pakai

1. Login admin → **Akun Admin** → tambahkan akun untuk staf lain (peran **Admin**).
2. **Kunci & Rumus** → isi pemetaan angka 1–9 yang asli → Simpan.
3. **Pengaturan** → harga, rekening, nomor WA admin → Simpan.
4. Coba daftar sebagai peserta dari halaman depan, lalu cek datanya muncul di tab **Peserta** di Google Sheet.

---

## Penting saat mengubah kode backend

Setiap kali `Code.gs` diubah, Web App **tidak otomatis ikut berubah**. Lakukan:
**Deploy → Kelola deployment → ✏️ Edit → Versi: Versi baru → Deploy.**
URL-nya tetap sama, jadi `.env` tidak perlu diganti.

## Isi Google Sheet

| Tab | Isi |
|---|---|
| **Peserta** | Satu baris per peserta. Tanggal dalam format dd/mm/yyyy. Kolom Tipe K-Gen, Gaya Belajar, dan Skor V/A/K dihitung otomatis oleh sistem. |
| **Pengaturan** | Pengaturan aplikasi (harga, rekening, soal, kunci, pemetaan) dalam bentuk JSON. Ubah lewat menu admin, jangan diedit manual. |
| **Admin** | Akun admin. Kata sandi disimpan sebagai hash (tidak bisa dibaca). |
| **Sesi** | Token login yang sedang aktif. Boleh dikosongkan kapan saja (semua admin akan keluar). |

Bukti transfer tersimpan di Google Drive, folder **K-Gen Bukti Transfer**, dan linknya ada di kolom "Bukti (link)".

## Keamanan yang sudah diterapkan

- Kata sandi admin di-hash (SHA-256 berulang + salt), tidak pernah disimpan asli.
- Login memakai token yang kedaluwarsa setelah 12 jam.
- Salah kata sandi 5 kali → login dikunci 10 menit.
- Kunci jawaban & pemetaan tidak dikirim ke halaman publik.
- Halaman Cek hanya menampilkan data bila **nomor + tanggal lahir** cocok, dan hasil tes hanya bila status **Lunas**.
- Upload bukti hanya menerima gambar/PDF, maksimal 5 MB.

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| "Tidak bisa terhubung ke server" | URL di `.env` salah, atau Web App belum di-deploy dengan akses **Siapa saja**. |
| "Jawaban server tidak valid" | URL yang disalin bukan yang berakhiran `/exec`. |
| "Sheet ... belum ada" | Fungsi `setup` belum dijalankan. |
| Perubahan kode tidak berpengaruh | Belum membuat **Versi baru** di Kelola deployment. |
| Lupa kata sandi superadmin | Hapus baris akun di tab Admin, isi lagi `ADMIN_AWAL` di kode, jalankan `setup` ulang (akun dibuat bila tab Admin kosong). |
