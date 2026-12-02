/**
 * K-GEN — Backend Google Apps Script + Google Sheet
 * ------------------------------------------------------------
 * Cara pasang singkat (lengkapnya di backend/PANDUAN-BACKEND.md):
 * 1. Buat Google Sheet baru → Ekstensi → Apps Script → tempel file ini.
 * 2. Ubah ADMIN_AWAL di bawah (username & kata sandi admin pertama).
 * 3. Jalankan fungsi `setup` sekali (izinkan akses).
 * 4. Deploy → Deployment baru → Aplikasi web
 *    (Jalankan sebagai: Saya · Akses: Siapa saja) → salin URL /exec.
 * 5. Tempel URL itu ke file `.env` di proyek React: VITE_API_URL=...
 * Setelah setup, HAPUS kata sandi dari ADMIN_AWAL (tidak dipakai lagi).
 */

// ===================== KONFIGURASI =====================
const ADMIN_AWAL = { username: 'admin', nama: 'Admin ALC', password: 'GANTI-KATA-SANDI-INI' };
const ZONA = 'Asia/Jakarta';
const SESI_JAM = 12; // lama login berlaku
const FOLDER_BUKTI = 'K-Gen Bukti Transfer';
const MAKS_BUKTI_MB = 5;
const ITERASI_HASH = 500;

const SH = { peserta: 'Peserta', pengaturan: 'Pengaturan', admin: 'Admin', sesi: 'Sesi' };
const KOL_PESERTA = ['id', 'urut', 'nomor', 'tglDaftar', 'nama', 'agama', 'jk', 'tempatLahir', 'tglLahir', 'golDarah', 'alamat', 'email', 'wa', 'metode', 'status', 'tipe', 'gayaDominan', 'skorV', 'skorA', 'skorK', 'buktiNama', 'buktiUrl', 'sumber', 'tglLunas', 'jawaban', 'dibuat', 'diubah'];
const JUDUL_PESERTA = ['ID', 'Urut', 'Nomor Sertifikat', 'Tgl Daftar', 'Nama', 'Agama', 'Jenis Kelamin', 'Tempat Lahir', 'Tgl Lahir', 'Gol. Darah', 'Alamat', 'Email', 'No. WA', 'Metode Bayar', 'Status', 'Tipe K-Gen', 'Gaya Belajar', 'Skor V', 'Skor A', 'Skor K', 'Bukti (nama file)', 'Bukti (link)', 'Sumber', 'Tgl Lunas', 'Jawaban (JSON)', 'Dibuat', 'Diubah'];
const KOL_TANGGAL = ['tglDaftar', 'tglLahir', 'tglLunas']; // disimpan dd/mm/yyyy
const KOL_ADMIN = ['username', 'nama', 'role', 'aktif', 'salt', 'hash', 'dibuat', 'loginTerakhir'];
const KOL_SESI = ['token', 'username', 'nama', 'role', 'kedaluwarsa'];
const STATUS = ['belum', 'verif', 'lunas', 'batal'];

// Nilai bawaan bila admin belum menyimpan pengaturan
// Pemetaan angka → tipe sesuai aturan resmi Asma Learning Center
const DEF_PETA = { 1: 'Li', 2: 'Ae', 3: 'Te', 4: 'Ti', 5: 'Ai', 6: 'Ke', 7: 'Ki', 8: 'Le', 9: 'A' };
const DEF_KUNCI = Array.from({ length: 15 }, (_, i) => (i === 3 ? ['A', 'V', 'K'] : ['V', 'A', 'K']));
const DEF_NOMOR = { prefix: 'SA', kode: '2424', cabang: 'BDG' };

// ===================== SETUP (jalankan sekali) =====================
function setup() {
  const ss = SpreadsheetApp.getActive();
  const buat = (nama, header) => {
    let sh = ss.getSheetByName(nama);
    if (!sh) sh = ss.insertSheet(nama);
    if (sh.getLastRow() === 0) sh.appendRow(header);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold').setBackground('#0b4a3e').setFontColor('#ffffff');
    return sh;
  };
  const p = buat(SH.peserta, JUDUL_PESERTA);
  // kolom tanggal, nomor WA, nomor sertifikat disimpan sebagai teks
  ['nomor', 'wa', ...KOL_TANGGAL].forEach((k) => p.getRange(1, KOL_PESERTA.indexOf(k) + 1, p.getMaxRows()).setNumberFormat('@'));
  buat(SH.pengaturan, ['kunci', 'nilai (JSON)']);
  const a = buat(SH.admin, KOL_ADMIN);
  buat(SH.sesi, KOL_SESI);

  if (a.getLastRow() < 2) {
    if (!ADMIN_AWAL.password || ADMIN_AWAL.password === 'GANTI-KATA-SANDI-INI') throw new Error('Ubah ADMIN_AWAL.password dulu sebelum menjalankan setup.');
    const salt = Utilities.getUuid();
    a.appendRow([ADMIN_AWAL.username.toLowerCase(), ADMIN_AWAL.nama, 'superadmin', true, salt, hashSandi(ADMIN_AWAL.password, salt), sekarang(), '']);
  }
  ['Sheet1', 'Lembar1'].forEach((n) => {
    const s = ss.getSheetByName(n);
    if (s && ss.getSheets().length > 1 && s.getLastRow() === 0) ss.deleteSheet(s);
  });
  return 'Setup selesai. Admin awal: ' + ADMIN_AWAL.username;
}

// ===================== ROUTER =====================
function doGet() {
  return json({ ok: true, app: 'K-Gen API', waktu: sekarang() });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const data = req.data || {};
    if (PUBLIK[req.action]) return json({ ok: true, data: PUBLIK[req.action](data) });
    if (!ADMIN[req.action]) throw new Error('Aksi tidak dikenal: ' + req.action);
    const sesi = cekToken(req.token);
    return json({ ok: true, data: ADMIN[req.action](data, sesi) });
  } catch (err) {
    return json({ ok: false, error: String((err && err.message) || err) });
  }
}

const PUBLIK = {
  pengaturanPublik: () => {
    const s = bacaPengaturan();
    return {
      harga: s.tampilkanHarga === false ? null : s.harga,
      tampilkanHarga: s.tampilkanHarga,
      rekening: s.rekening,
      waAdmin: s.waAdmin,
      fields: s.fields,
      // soal tanpa kunci jawaban (kunci hanya untuk admin)
      soal: s.soal ? s.soal.map((q) => ({ id: q.id, q: q.q, a: q.a, wajib: q.wajib })) : undefined,
    };
  },
  daftar: (d) => publikPeserta(simpanPesertaBaru(d, 'Form depan')),
  cek: (d) => {
    const r = cariPeserta(d.nomor, d.tglLahir);
    return r ? publikPeserta(r.obj) : null;
  },
  kirimBukti: (d) => {
    const r = cariPeserta(d.nomor, d.tglLahir);
    if (!r) throw new Error('Data tidak ditemukan.');
    if (!d.bukti) throw new Error('File bukti belum dipilih.');
    const up = unggahBukti(d.bukti, r.obj.nomor);
    const baru = Object.assign({}, r.obj, { buktiNama: up.nama, buktiUrl: up.url, metode: 'Transfer', status: r.obj.status === 'belum' ? 'verif' : r.obj.status, diubah: sekarang() });
    tulisBaris(r.baris, baru);
    return publikPeserta(baru);
  },
  login: (d) => login(d.username, d.password),
};

const ADMIN = {
  logout: (d, sesi) => {
    hapusSesi(sesi.token);
    return true;
  },
  saya: (d, sesi) => ({ username: sesi.username, nama: sesi.nama, role: sesi.role }),
  pengaturan: () => bacaPengaturan(true),
  simpanPengaturan: (d) => {
    simpanPengaturanKe(d);
    hitungUlangSemua();
    return bacaPengaturan(true);
  },
  listPeserta: () => semuaPeserta().map((r) => r.obj),
  tambahPeserta: (d) => simpanPesertaBaru(d, 'Admin'),
  updatePeserta: (d) => {
    const r = semuaPeserta().find((x) => x.obj.id === d.id);
    if (!r) throw new Error('Peserta tidak ditemukan.');
    const p = Object.assign({}, r.obj, bersihkanInput(d.perubahan || {}), { diubah: sekarang() });
    if (p.status === 'lunas' && r.obj.status !== 'lunas') p.tglLunas = hariIni();
    Object.assign(p, hitungHasil(p, bacaPengaturan(true)));
    tulisBaris(r.baris, p);
    return p;
  },
  hapusPeserta: (d) => {
    const r = semuaPeserta().find((x) => x.obj.id === d.id);
    if (r) sheet(SH.peserta).deleteRow(r.baris);
    return true;
  },
  hapusSemuaPeserta: (d, sesi) => {
    wajibSuper(sesi);
    const sh = sheet(SH.peserta);
    if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
    return true;
  },
  // ---- akun admin ----
  listAdmin: (d, sesi) => {
    wajibSuper(sesi);
    return semuaAdmin().map((r) => tanpaRahasia(r.obj));
  },
  tambahAdmin: (d, sesi) => {
    wajibSuper(sesi);
    const u = String(d.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('Username 3–30 karakter: huruf kecil, angka, titik, - atau _.');
    if (semuaAdmin().some((r) => r.obj.username === u)) throw new Error('Username sudah dipakai.');
    cekSandiKuat(d.password);
    const salt = Utilities.getUuid();
    sheet(SH.admin).appendRow([u, String(d.nama || u).trim(), d.role === 'superadmin' ? 'superadmin' : 'admin', true, salt, hashSandi(d.password, salt), sekarang(), '']);
    return true;
  },
  updateAdmin: (d, sesi) => {
    wajibSuper(sesi);
    const r = semuaAdmin().find((x) => x.obj.username === d.username);
    if (!r) throw new Error('Akun tidak ditemukan.');
    const baru = Object.assign({}, r.obj, {
      nama: d.nama != null ? String(d.nama).trim() : r.obj.nama,
      role: d.role === 'superadmin' || d.role === 'admin' ? d.role : r.obj.role,
      aktif: d.aktif != null ? !!d.aktif : r.obj.aktif,
    });
    if (r.obj.username === sesi.username && (!baru.aktif || baru.role !== 'superadmin')) throw new Error('Anda tidak bisa menonaktifkan atau menurunkan peran akun sendiri.');
    pastikanAdaSuper(r.obj.username, baru);
    tulisAdmin(r.baris, baru);
    if (!baru.aktif) hapusSesiUser(baru.username);
    return tanpaRahasia(baru);
  },
  resetSandiAdmin: (d, sesi) => {
    wajibSuper(sesi);
    const r = semuaAdmin().find((x) => x.obj.username === d.username);
    if (!r) throw new Error('Akun tidak ditemukan.');
    cekSandiKuat(d.password);
    const salt = Utilities.getUuid();
    tulisAdmin(r.baris, Object.assign({}, r.obj, { salt, hash: hashSandi(d.password, salt) }));
    hapusSesiUser(r.obj.username);
    return true;
  },
  hapusAdmin: (d, sesi) => {
    wajibSuper(sesi);
    if (d.username === sesi.username) throw new Error('Tidak bisa menghapus akun sendiri.');
    const r = semuaAdmin().find((x) => x.obj.username === d.username);
    if (!r) return true;
    pastikanAdaSuper(r.obj.username, null);
    sheet(SH.admin).deleteRow(r.baris);
    hapusSesiUser(d.username);
    return true;
  },
  gantiSandiSaya: (d, sesi) => {
    const r = semuaAdmin().find((x) => x.obj.username === sesi.username);
    if (!r || hashSandi(d.lama || '', r.obj.salt) !== r.obj.hash) throw new Error('Kata sandi lama salah.');
    cekSandiKuat(d.baru);
    const salt = Utilities.getUuid();
    tulisAdmin(r.baris, Object.assign({}, r.obj, { salt, hash: hashSandi(d.baru, salt) }));
    return true;
  },
};

// ===================== PESERTA =====================
function simpanPesertaBaru(d, sumber) {
  const input = bersihkanInput(d);
  if (!input.nama || String(input.nama).trim().length < 3) throw new Error('Nama wajib diisi.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.tglLahir || '')) throw new Error('Tanggal lahir tidak valid.');
  const kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    const s = bacaPengaturan(true);
    const ada = semuaPeserta();
    const urut = ada.reduce((m, r) => Math.max(m, Number(r.obj.urut) || 0), 0) + 1;
    const tglDaftar = hariIni();
    const p = Object.assign({}, input, {
      id: Utilities.getUuid(),
      urut,
      tglDaftar,
      nomor: buatNomor(urut, tglDaftar, s.nomor || DEF_NOMOR),
      sumber,
      status: sumber === 'Admin' ? (STATUS.indexOf(input.status) >= 0 ? input.status : 'lunas') : 'belum',
      buktiNama: '',
      buktiUrl: '',
      dibuat: sekarang(),
      diubah: '',
    });
    if (d.bukti) {
      const up = unggahBukti(d.bukti, p.nomor);
      p.buktiNama = up.nama;
      p.buktiUrl = up.url;
      if (p.status === 'belum') p.status = 'verif';
    }
    if (p.status === 'lunas') p.tglLunas = tglDaftar;
    Object.assign(p, hitungHasil(p, s));
    sheet(SH.peserta).appendRow(keBaris(p));
    return p;
  } finally {
    kunci.releaseLock();
  }
}

// hanya field yang boleh diisi dari luar
function bersihkanInput(d) {
  const boleh = ['nama', 'agama', 'jk', 'tempatLahir', 'tglLahir', 'golDarah', 'alamat', 'email', 'wa', 'metode', 'status', 'jawaban'];
  const o = {};
  boleh.forEach((k) => {
    if (d[k] !== undefined) o[k] = d[k];
  });
  if (o.status && STATUS.indexOf(o.status) < 0) delete o.status;
  if (o.jawaban && !Array.isArray(o.jawaban)) delete o.jawaban;
  ['nama', 'tempatLahir', 'alamat', 'email'].forEach((k) => {
    if (typeof o[k] === 'string') o[k] = o[k].trim().slice(0, 300);
  });
  return o;
}

// data yang boleh dilihat peserta (tanpa jawaban & data pribadi lain)
function publikPeserta(p) {
  return {
    nama: p.nama,
    nomor: p.nomor,
    tglLahir: p.tglLahir,
    status: p.status,
    metode: p.metode,
    wa: p.wa,
    buktiNama: p.buktiNama,
    hasilTes: p.status === 'lunas' ? { tipe: p.tipe, gaya: p.gayaDominan } : null,
  };
}

function cariPeserta(nomor, tglLahir) {
  const n = String(nomor || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!n || !tglLahir) return null;
  return semuaPeserta().find((r) => String(r.obj.nomor).toUpperCase() === n && r.obj.tglLahir === tglLahir) || null;
}

function semuaPeserta() {
  const sh = sheet(SH.peserta);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, KOL_PESERTA.length).getValues().map((row, i) => ({ baris: i + 2, obj: dariBaris(row) })).filter((r) => r.obj.id);
}

function dariBaris(row) {
  const o = {};
  KOL_PESERTA.forEach((k, i) => {
    let v = row[i];
    if (v instanceof Date) v = Utilities.formatDate(v, ZONA, KOL_TANGGAL.indexOf(k) >= 0 ? 'dd/MM/yyyy' : "yyyy-MM-dd'T'HH:mm:ss");
    if (KOL_TANGGAL.indexOf(k) >= 0) v = idKeIso(String(v || ''));
    if (k === 'jawaban') {
      try {
        v = v ? JSON.parse(v) : [];
      } catch (e) {
        v = [];
      }
    }
    if (k === 'urut' || k === 'skorV' || k === 'skorA' || k === 'skorK') v = Number(v) || 0;
    if (k === 'wa' || k === 'nomor') v = String(v || '');
    o[k] = v;
  });
  return o;
}

function keBaris(p) {
  return KOL_PESERTA.map((k) => {
    let v = p[k];
    if (KOL_TANGGAL.indexOf(k) >= 0) return isoKeId(v || '');
    if (k === 'jawaban') return JSON.stringify(v || []);
    return v == null ? '' : v;
  });
}

function tulisBaris(baris, p) {
  sheet(SH.peserta).getRange(baris, 1, 1, KOL_PESERTA.length).setValues([keBaris(p)]);
}

function hitungUlangSemua() {
  const s = bacaPengaturan(true);
  const data = semuaPeserta();
  if (!data.length) return;
  const rows = data.map((r) => keBaris(Object.assign({}, r.obj, hitungHasil(r.obj, s))));
  sheet(SH.peserta).getRange(2, 1, rows.length, KOL_PESERTA.length).setValues(rows);
}

// ===================== HITUNG HASIL =====================
function hitungAngka(tglIso) {
  const [y, m, d] = tglIso.split('-');
  let t = (d + m + y).split('').reduce((a, c) => a + Number(c), 0);
  while (t > 9) t = String(t).split('').reduce((a, c) => a + Number(c), 0);
  return t;
}

function hitungHasil(p, s) {
  const peta = s.peta || DEF_PETA;
  const soal = s.soal || DEF_KUNCI.map((k) => ({ kunci: k }));
  const skor = { V: 0, A: 0, K: 0 };
  (p.jawaban || []).forEach((pil, i) => {
    const kat = pil == null || !soal[i] ? null : soal[i].kunci && soal[i].kunci[pil];
    if (kat && skor[kat] != null) skor[kat]++;
  });
  const dominan = ['V', 'A', 'K'].reduce((b, k) => (skor[k] > skor[b] ? k : b), 'V');
  return { tipe: p.tglLahir ? peta[hitungAngka(p.tglLahir)] || '' : '', gayaDominan: dominan, skorV: skor.V, skorA: skor.A, skorK: skor.K };
}

function buatNomor(urut, tglIso, cfg) {
  const [y, m, d] = tglIso.split('-');
  return cfg.prefix + '.' + cfg.kode + '.' + d + m + y.slice(2) + '.' + ('000' + urut).slice(-4) + ' ' + cfg.cabang;
}

// ===================== PENGATURAN =====================
function bacaPengaturan() {
  const sh = sheet(SH.pengaturan);
  if (sh.getLastRow() < 2) return {};
  const row = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().find((r) => r[0] === 'settings');
  if (!row) return {};
  try {
    return JSON.parse(row[1]);
  } catch (e) {
    return {};
  }
}

function simpanPengaturanKe(s) {
  const bersih = Object.assign({}, s);
  delete bersih.kunci;
  const sh = sheet(SH.pengaturan);
  const nilai = JSON.stringify(bersih);
  const rows = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  const idx = rows.findIndex((r) => r[0] === 'settings');
  if (idx >= 0) sh.getRange(idx + 2, 2).setValue(nilai);
  else sh.appendRow(['settings', nilai]);
}

// ===================== LOGIN & SESI =====================
function login(username, password) {
  const u = String(username || '').trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const kunciGagal = 'gagal_' + u;
  const gagal = Number(cache.get(kunciGagal) || 0);
  if (gagal >= 5) throw new Error('Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  const r = semuaAdmin().find((x) => x.obj.username === u);
  if (!r || !r.obj.aktif || hashSandi(password || '', r.obj.salt) !== r.obj.hash) {
    cache.put(kunciGagal, String(gagal + 1), 600);
    throw new Error('Username atau kata sandi salah.');
  }
  cache.remove(kunciGagal);
  bersihkanSesiLama();
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  const exp = new Date(Date.now() + SESI_JAM * 3600 * 1000);
  sheet(SH.sesi).appendRow([token, r.obj.username, r.obj.nama, r.obj.role, exp.toISOString()]);
  tulisAdmin(r.baris, Object.assign({}, r.obj, { loginTerakhir: sekarang() }));
  return { token, username: r.obj.username, nama: r.obj.nama, role: r.obj.role, kedaluwarsa: exp.toISOString() };
}

function cekToken(token) {
  if (!token) throw new Error('SESI_HABIS');
  const sh = sheet(SH.sesi);
  if (sh.getLastRow() < 2) throw new Error('SESI_HABIS');
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, KOL_SESI.length).getValues();
  const row = rows.find((r) => r[0] === token);
  if (!row || new Date(row[4]) < new Date()) throw new Error('SESI_HABIS');
  const adm = semuaAdmin().find((x) => x.obj.username === row[1]);
  if (!adm || !adm.obj.aktif) throw new Error('SESI_HABIS');
  return { token, username: row[1], nama: adm.obj.nama, role: adm.obj.role };
}

function hapusSesi(token) {
  hapusSesiJika((r) => r[0] === token);
}
function hapusSesiUser(username) {
  hapusSesiJika((r) => r[1] === username);
}
function bersihkanSesiLama() {
  const now = new Date();
  hapusSesiJika((r) => new Date(r[4]) < now);
}
function hapusSesiJika(fn) {
  const sh = sheet(SH.sesi);
  if (sh.getLastRow() < 2) return;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, KOL_SESI.length).getValues();
  for (let i = rows.length - 1; i >= 0; i--) if (fn(rows[i])) sh.deleteRow(i + 2);
}

// ===================== AKUN ADMIN =====================
function semuaAdmin() {
  const sh = sheet(SH.admin);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, KOL_ADMIN.length).getValues().map((row, i) => {
    const o = {};
    KOL_ADMIN.forEach((k, j) => (o[k] = row[j] instanceof Date ? Utilities.formatDate(row[j], ZONA, 'dd/MM/yyyy HH:mm') : row[j]));
    o.username = String(o.username).toLowerCase();
    o.aktif = o.aktif === true || o.aktif === 'TRUE' || o.aktif === 'true';
    return { baris: i + 2, obj: o };
  }).filter((r) => r.obj.username);
}
function tulisAdmin(baris, o) {
  sheet(SH.admin).getRange(baris, 1, 1, KOL_ADMIN.length).setValues([KOL_ADMIN.map((k) => (o[k] == null ? '' : o[k]))]);
}
function tanpaRahasia(o) {
  return { username: o.username, nama: o.nama, role: o.role, aktif: o.aktif, dibuat: o.dibuat, loginTerakhir: o.loginTerakhir };
}
function wajibSuper(sesi) {
  if (sesi.role !== 'superadmin') throw new Error('Hanya superadmin yang boleh melakukan ini.');
}
function pastikanAdaSuper(usernameDiubah, baru) {
  const sisa = semuaAdmin().filter((r) => r.obj.username !== usernameDiubah && r.obj.role === 'superadmin' && r.obj.aktif).length;
  const tetapSuper = baru && baru.role === 'superadmin' && baru.aktif;
  if (!sisa && !tetapSuper) throw new Error('Harus ada minimal satu superadmin aktif.');
}
function cekSandiKuat(pw) {
  if (!pw || String(pw).length < 8) throw new Error('Kata sandi minimal 8 karakter.');
}
function hashSandi(pw, salt) {
  let h = salt + '|' + pw;
  for (let i = 0; i < ITERASI_HASH; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  }
  return h;
}

// ===================== BUKTI TRANSFER (Google Drive) =====================
function unggahBukti(bukti, nomor) {
  const ok = /^(image\/(png|jpe?g|webp|gif|heic)|application\/pdf)$/i.test(bukti.mime || '');
  if (!ok) throw new Error('Bukti harus berupa gambar atau PDF.');
  const bytes = Utilities.base64Decode(String(bukti.base64 || '').replace(/^data:.*?;base64,/, ''));
  if (bytes.length > MAKS_BUKTI_MB * 1024 * 1024) throw new Error('Ukuran bukti maksimal ' + MAKS_BUKTI_MB + ' MB.');
  const it = DriveApp.getFoldersByName(FOLDER_BUKTI);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_BUKTI);
  const nama = String(nomor).replace(/[^\w.-]+/g, '_') + '_' + String(bukti.name || 'bukti').replace(/[^\w.-]+/g, '_').slice(-60);
  const file = folder.createFile(Utilities.newBlob(bytes, bukti.mime, nama));
  return { nama: bukti.name || nama, url: file.getUrl() };
}

// ===================== UTIL =====================
function sheet(nama) {
  const sh = SpreadsheetApp.getActive().getSheetByName(nama);
  if (!sh) throw new Error('Sheet "' + nama + '" belum ada. Jalankan setup() dulu.');
  return sh;
}
function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function hariIni() {
  return Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
}
function sekarang() {
  return Utilities.formatDate(new Date(), ZONA, 'dd/MM/yyyy HH:mm');
}
function isoKeId(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : iso || '';
}
function idKeIso(id) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(id || '');
  return m ? m[3] + '-' + m[2] + '-' + m[1] : id || '';
}
