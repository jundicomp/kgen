// Lapisan data aplikasi.
// SEMENTARA: data disimpan di localStorage browser (untuk pengembangan).
// Nanti cukup ganti isi fungsi-fungsi di file ini agar terhubung ke
// backend asli (Google Apps Script + Google Sheet, Supabase, atau API PHP),
// tanpa mengubah komponen halaman.

import { DEFAULT_SETTINGS, ADMIN_DEMO } from '../config/kgen'
import { buatNomorSertifikat } from '../lib/hitung'
import { hariIniISO } from '../lib/format'
import { buatDataContoh } from './contoh'

const KEY_PESERTA = 'kgen.peserta'
const KEY_SETTINGS = 'kgen.settings'
const KEY_SESI = 'kgen.sesi'
const jeda = (ms = 300) => new Promise((r) => setTimeout(r, ms)) // simulasi jaringan

const baca = (key, fallback, store = localStorage) => {
  try {
    const v = store.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
const tulis = (key, val, store = localStorage) => {
  try {
    store.setItem(key, JSON.stringify(val))
  } catch {
    /* penyimpanan penuh / diblokir */
  }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))
const semuaPeserta = () => baca(KEY_PESERTA, [])
const simpanSemua = (arr) => tulis(KEY_PESERTA, arr)

/* ---------------- Pengaturan ---------------- */

export async function getSettings() {
  await jeda(80)
  const s = baca(KEY_SETTINGS, {})
  // migrasi dari versi lama yang menyimpan kunci jawaban terpisah
  let soal = s.soal
  if (!soal && s.kunci) soal = DEFAULT_SETTINGS.soal.map((q, i) => ({ ...q, kunci: s.kunci[i] || q.kunci }))
  const fields = {}
  for (const k of Object.keys(DEFAULT_SETTINGS.fields)) fields[k] = { ...DEFAULT_SETTINGS.fields[k], ...(s.fields?.[k] || {}), kunci: DEFAULT_SETTINGS.fields[k].kunci }
  const rest = { ...s }
  delete rest.kunci
  return {
    ...DEFAULT_SETTINGS,
    ...rest,
    rekening: { ...DEFAULT_SETTINGS.rekening, ...s.rekening },
    nomor: { ...DEFAULT_SETTINGS.nomor, ...s.nomor },
    peta: { ...DEFAULT_SETTINGS.peta, ...s.peta },
    fields,
    soal: soal || DEFAULT_SETTINGS.soal,
  }
}

export async function saveSettings(settings) {
  await jeda()
  tulis(KEY_SETTINGS, settings)
  return settings
}

export async function resetSettings() {
  await jeda()
  localStorage.removeItem(KEY_SETTINGS)
  return getSettings()
}

/* ---------------- Peserta ---------------- */

async function siapkanBaru(data, sumber, statusDefault) {
  const settings = await getSettings()
  const semua = semuaPeserta()
  const urut = semua.reduce((m, p) => Math.max(m, p.urut), 0) + 1
  const tglDaftar = data.tglDaftar || hariIniISO()
  return {
    ...data,
    id: uid(),
    urut,
    tglDaftar,
    nomor: buatNomorSertifikat(urut, tglDaftar, settings.nomor),
    status: data.status || statusDefault,
    sumber,
    dibuat: new Date().toISOString(),
  }
}

/** Pendaftaran dari halaman depan */
export async function daftarPeserta(data) {
  await jeda()
  const p = await siapkanBaru(data, 'Form depan', data.buktiNama ? 'verif' : 'belum')
  simpanSemua([...semuaPeserta(), p])
  return p
}

/** Cari peserta untuk halaman Cek Sertifikat (nomor + tanggal lahir harus cocok) */
export async function cekSertifikat(nomor, tglLahir) {
  await jeda()
  const n = nomor.trim().toUpperCase().replace(/\s+/g, ' ')
  return semuaPeserta().find((p) => p.nomor.toUpperCase() === n && p.tglLahir === tglLahir) || null
}

// --- Khusus admin ---

export async function listPeserta() {
  await jeda(150)
  return semuaPeserta().sort((a, b) => b.urut - a.urut)
}

export async function tambahPeserta(data) {
  await jeda()
  const p = await siapkanBaru(data, 'Admin', 'lunas')
  simpanSemua([...semuaPeserta(), p])
  return p
}

export async function updatePeserta(id, perubahan) {
  await jeda(150)
  let hasil = null
  const semua = semuaPeserta().map((p) => {
    if (p.id !== id) return p
    hasil = { ...p, ...perubahan, diubah: new Date().toISOString() }
    if (perubahan.status === 'lunas' && p.status !== 'lunas') hasil.tglLunas = hariIniISO()
    return hasil
  })
  simpanSemua(semua)
  return hasil
}

/** Peserta mengunggah bukti transfer dari halaman Cek → status jadi Menunggu verifikasi */
export async function kirimBuktiBayar(id, namaFile) {
  await jeda()
  let hasil = null
  simpanSemua(
    semuaPeserta().map((p) => {
      if (p.id !== id) return p
      hasil = { ...p, buktiNama: namaFile, metode: 'Transfer', status: p.status === 'belum' ? 'verif' : p.status, diubah: new Date().toISOString() }
      return hasil
    }),
  )
  return hasil
}

export async function hapusPeserta(id) {
  await jeda(150)
  simpanSemua(semuaPeserta().filter((p) => p.id !== id))
}

/** Isi data contoh untuk mencoba dashboard (hanya untuk pengembangan) */
export async function isiDataContoh() {
  await jeda()
  const settings = await getSettings()
  const awal = semuaPeserta().reduce((m, p) => Math.max(m, p.urut), 0)
  const contoh = buatDataContoh(awal).map((p) => ({
    ...p,
    id: uid(),
    nomor: buatNomorSertifikat(p.urut, p.tglDaftar, settings.nomor),
  }))
  simpanSemua([...semuaPeserta(), ...contoh])
}

export async function hapusSemuaData() {
  await jeda()
  simpanSemua([])
}

/* ---------------- Login admin ---------------- */
// PERINGATAN: login ini hanya simulasi di sisi browser, BUKAN pengamanan sungguhan.
// Untuk produksi, verifikasi username/kata sandi wajib dilakukan di backend.

export async function login(username, password) {
  await jeda(400)
  if (username === ADMIN_DEMO.username && password === ADMIN_DEMO.password) {
    const sesi = { username, nama: ADMIN_DEMO.nama, masuk: new Date().toISOString() }
    tulis(KEY_SESI, sesi, sessionStorage)
    return sesi
  }
  throw new Error('Username atau kata sandi salah.')
}

export function getSesi() {
  return baca(KEY_SESI, null, sessionStorage)
}

export function logout() {
  try {
    sessionStorage.removeItem(KEY_SESI)
  } catch {
    /* abaikan */
  }
}
