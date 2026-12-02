// Lapisan data aplikasi.
// Dua mode, dipilih otomatis:
//  • MODE BACKEND  — bila VITE_API_URL diisi (file .env). Data tersimpan di
//    Google Sheet lewat Google Apps Script (lihat backend/Code.gs).
//  • MODE DEMO     — bila VITE_API_URL kosong. Data tersimpan di localStorage
//    browser ini saja (untuk mencoba / pengembangan).
// Komponen halaman cukup memanggil fungsi di file ini; tidak perlu tahu modenya.

import { DEFAULT_SETTINGS } from '../config/kgen'
import { buatNomorSertifikat, hitungHasil } from '../lib/hitung'
import { hariIniISO } from '../lib/format'
import { buatDataContoh } from './contoh'

// URL backend utama K-GEN. Nilai ini sengaja memiliki fallback langsung agar
// aplikasi tetap terhubung meskipun VITE_API_URL belum disetel saat build.
const BACKEND_DEFAULT = 'https://script.google.com/macros/s/AKfycbyBfV1-aklOjWZb3UhqAB01GYPxjgKIp3UsqxVZbgUOV4sUAeAaDUuixpGwGGDlOeid8Q/exec'
const BACKEND_ENV = (import.meta.env.VITE_API_URL || '').trim()
export const API_URL = (!BACKEND_ENV || BACKEND_ENV.includes('XXXXXXXX')) ? BACKEND_DEFAULT : BACKEND_ENV
export const MODE_DEMO = !API_URL

const KEY_PESERTA = 'kgen.peserta'
const KEY_SETTINGS = 'kgen.settings'
const KEY_ADMIN = 'kgen.admin'
const KEY_SESI = 'kgen.sesi'
const MAKS_BUKTI_MB = 5

/* ===================== util ===================== */
const jeda = (ms = 250) => new Promise((r) => setTimeout(r, ms))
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

/** Gabungkan pengaturan tersimpan dengan nilai bawaan */
function gabungPengaturan(s = {}) {
  let soal = s.soal
  if (!soal && s.kunci) soal = DEFAULT_SETTINGS.soal.map((q, i) => ({ ...q, kunci: s.kunci[i] || q.kunci }))
  const fields = {}
  for (const k of Object.keys(DEFAULT_SETTINGS.fields)) fields[k] = { ...DEFAULT_SETTINGS.fields[k], ...(s.fields?.[k] || {}), kunci: DEFAULT_SETTINGS.fields[k].kunci }
  const rest = { ...s }
  delete rest.kunci
  return {
    ...DEFAULT_SETTINGS,
    ...rest,
    harga: s.harga ?? DEFAULT_SETTINGS.harga,
    rekening: { ...DEFAULT_SETTINGS.rekening, ...s.rekening },
    nomor: { ...DEFAULT_SETTINGS.nomor, ...s.nomor },
    peta: { ...DEFAULT_SETTINGS.peta, ...s.peta },
    fields,
    soal: soal || DEFAULT_SETTINGS.soal,
  }
}

/** Ubah File menjadi data yang bisa dikirim ke backend */
async function fileKeBukti(file) {
  if (!file) return null
  if (file.size > MAKS_BUKTI_MB * 1024 * 1024) throw new Error(`Ukuran bukti maksimal ${MAKS_BUKTI_MB} MB.`)
  const base64 = await new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(new Error('Gagal membaca file.'))
    r.readAsDataURL(file)
  })
  return { name: file.name, mime: file.type || 'application/octet-stream', base64 }
}

/** Data yang boleh dilihat peserta di halaman Cek (sama dengan backend) */
function publik(p, settings) {
  const lunas = p.status === 'lunas'
  const h = lunas ? hitungHasil(p, settings) : null
  return {
    nama: p.nama, nomor: p.nomor, tglLahir: p.tglLahir, status: p.status, metode: p.metode, wa: p.wa, buktiNama: p.buktiNama,
    hasilTes: h ? { tipe: h.tipe, gaya: h.gaya.dominan } : null,
  }
}

/* ===================== panggilan backend ===================== */
async function panggil(action, data = {}) {
  const sesi = getSesi()
  let res
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      // text/plain agar tidak memicu preflight CORS di Apps Script
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data, token: sesi?.token }),
      redirect: 'follow',
    })
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.')
  }
  let j
  try {
    j = await res.json()
  } catch {
    throw new Error('Jawaban server tidak valid. Pastikan URL backend benar.')
  }
  if (!j.ok) {
    if (j.error === 'SESI_HABIS') {
      hapusSesiLokal()
      window.dispatchEvent(new Event('kgen:sesi-habis'))
      throw new Error('Sesi login sudah habis. Silakan masuk lagi.')
    }
    throw new Error(j.error || 'Terjadi kesalahan di server.')
  }
  return j.data
}

/* ===================== STATUS KONEKSI ===================== */

/** 'online' | 'offline' | 'demo' — dipakai lampu status di header */
export async function cekKoneksi() {
  if (MODE_DEMO) return 'demo'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(API_URL, { method: 'GET', redirect: 'follow', signal: ctrl.signal, cache: 'no-store' })
    const j = await res.json()
    return j && j.ok ? 'online' : 'offline'
  } catch {
    return 'offline'
  } finally {
    clearTimeout(t)
  }
}

/* ===================== PENGATURAN ===================== */

/** Pengaturan untuk halaman publik (di mode backend: tanpa kunci jawaban & pemetaan) */
export async function getSettings() {
  if (!MODE_DEMO) return gabungPengaturan(await panggil('pengaturanPublik'))
  await jeda(60)
  return gabungPengaturan(baca(KEY_SETTINGS, {}))
}

/** Pengaturan lengkap untuk admin */
export async function getSettingsAdmin() {
  if (!MODE_DEMO) return gabungPengaturan(await panggil('pengaturan'))
  return getSettings()
}

export async function saveSettings(settings) {
  if (!MODE_DEMO) return gabungPengaturan(await panggil('simpanPengaturan', settings))
  await jeda()
  tulis(KEY_SETTINGS, settings)
  return gabungPengaturan(settings)
}

export async function resetSettings() {
  if (!MODE_DEMO) return saveSettings({})
  await jeda()
  localStorage.removeItem(KEY_SETTINGS)
  return getSettings()
}

/* ===================== PESERTA (publik) ===================== */

const semuaLokal = () => baca(KEY_PESERTA, [])
const simpanLokal = (arr) => tulis(KEY_PESERTA, arr)

async function siapkanBaruLokal(data, sumber, statusDefault) {
  const settings = await getSettings()
  const urut = semuaLokal().reduce((m, p) => Math.max(m, p.urut), 0) + 1
  const tglDaftar = hariIniISO()
  const rest = { ...data }
  delete rest.buktiFile
  return {
    ...rest,
    id: uid(),
    urut,
    tglDaftar,
    nomor: buatNomorSertifikat(urut, tglDaftar, settings.nomor),
    status: data.status || statusDefault,
    tglLunas: (data.status || statusDefault) === 'lunas' ? tglDaftar : undefined,
    sumber,
    dibuat: new Date().toISOString(),
  }
}

/** Pendaftaran dari halaman depan. data.buktiFile = File (opsional) */
export async function daftarPeserta(data) {
  if (!MODE_DEMO) {
    const bukti = await fileKeBukti(data.buktiFile)
    const kirim = { ...data, bukti }
    delete kirim.buktiFile
    delete kirim.buktiNama
    delete kirim.setuju
    return panggil('daftar', kirim)
  }
  await jeda()
  const p = await siapkanBaruLokal({ ...data, buktiNama: data.buktiFile?.name || '' }, 'Form depan', data.buktiFile ? 'verif' : 'belum')
  simpanLokal([...semuaLokal(), p])
  return publik(p, await getSettingsAdmin())
}

/** Halaman Cek: nomor + tanggal lahir harus cocok. Hasil tes hanya ada bila Lunas. */
export async function cekSertifikat(nomor, tglLahir) {
  if (!MODE_DEMO) return panggil('cek', { nomor, tglLahir })
  await jeda()
  const n = nomor.trim().toUpperCase().replace(/\s+/g, ' ')
  const p = semuaLokal().find((x) => x.nomor.toUpperCase() === n && x.tglLahir === tglLahir)
  return p ? publik(p, await getSettingsAdmin()) : null
}

/** Peserta mengunggah bukti transfer dari halaman Cek → status Menunggu verifikasi */
export async function kirimBuktiBayar(nomor, tglLahir, file) {
  if (!MODE_DEMO) return panggil('kirimBukti', { nomor, tglLahir, bukti: await fileKeBukti(file) })
  await jeda()
  let hasil = null
  simpanLokal(
    semuaLokal().map((p) => {
      if (p.nomor !== nomor || p.tglLahir !== tglLahir) return p
      hasil = { ...p, buktiNama: file.name, metode: 'Transfer', status: p.status === 'belum' ? 'verif' : p.status, diubah: new Date().toISOString() }
      return hasil
    }),
  )
  return hasil ? publik(hasil, await getSettingsAdmin()) : null
}

/* ===================== PESERTA (admin) ===================== */

export async function listPeserta() {
  if (!MODE_DEMO) return (await panggil('listPeserta')).sort((a, b) => b.urut - a.urut)
  await jeda(120)
  return semuaLokal().sort((a, b) => b.urut - a.urut)
}

export async function tambahPeserta(data) {
  if (!MODE_DEMO) return panggil('tambahPeserta', data)
  await jeda()
  const p = await siapkanBaruLokal(data, 'Admin', 'lunas')
  simpanLokal([...semuaLokal(), p])
  return p
}

export async function updatePeserta(id, perubahan) {
  if (!MODE_DEMO) return panggil('updatePeserta', { id, perubahan })
  await jeda(120)
  let hasil = null
  simpanLokal(
    semuaLokal().map((p) => {
      if (p.id !== id) return p
      hasil = { ...p, ...perubahan, diubah: new Date().toISOString() }
      if (perubahan.status === 'lunas' && p.status !== 'lunas') hasil.tglLunas = hariIniISO()
      return hasil
    }),
  )
  return hasil
}

export async function hapusPeserta(id) {
  if (!MODE_DEMO) return panggil('hapusPeserta', { id })
  await jeda(120)
  simpanLokal(semuaLokal().filter((p) => p.id !== id))
}

export async function hapusSemuaData() {
  if (!MODE_DEMO) return panggil('hapusSemuaPeserta')
  await jeda()
  simpanLokal([])
}

/** Data contoh — hanya di mode demo */
export async function isiDataContoh() {
  if (!MODE_DEMO) throw new Error('Data contoh hanya tersedia di mode demo.')
  await jeda()
  const settings = await getSettings()
  const awal = semuaLokal().reduce((m, p) => Math.max(m, p.urut), 0)
  const contoh = buatDataContoh(awal).map((p) => ({ ...p, id: uid(), nomor: buatNomorSertifikat(p.urut, p.tglDaftar, settings.nomor) }))
  simpanLokal([...semuaLokal(), ...contoh])
}

/* ===================== LOGIN & SESI ===================== */

async function sha(teks) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks))
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}
async function hashLokal(pw, salt) {
  let h = `${salt}|${pw}`
  for (let i = 0; i < 50; i++) h = await sha(h + salt)
  return h
}
async function adminLokal() {
  let list = baca(KEY_ADMIN, null)
  if (!list) {
    // akun demo awal
    const salt = uid()
    list = [{ username: 'admin', nama: 'Admin ALC', role: 'superadmin', aktif: true, salt, hash: await hashLokal('admin123', salt), dibuat: new Date().toLocaleString('id-ID'), loginTerakhir: '' }]
    tulis(KEY_ADMIN, list)
  }
  return list
}
const tanpaRahasia = ({ username, nama, role, aktif, dibuat, loginTerakhir }) => ({ username, nama, role, aktif, dibuat, loginTerakhir })
function hapusSesiLokal() {
  try {
    sessionStorage.removeItem(KEY_SESI)
  } catch {
    /* abaikan */
  }
}

export async function login(username, password) {
  const u = String(username || '').trim().toLowerCase()
  if (!MODE_DEMO) {
    const sesi = await panggil('login', { username: u, password })
    tulis(KEY_SESI, sesi, sessionStorage)
    return sesi
  }
  await jeda(300)
  const list = await adminLokal()
  const a = list.find((x) => x.username === u)
  if (!a || !a.aktif || (await hashLokal(password, a.salt)) !== a.hash) throw new Error('Username atau kata sandi salah.')
  a.loginTerakhir = new Date().toLocaleString('id-ID')
  tulis(KEY_ADMIN, list)
  const sesi = { token: 'demo', username: a.username, nama: a.nama, role: a.role, kedaluwarsa: new Date(Date.now() + 12 * 3600e3).toISOString() }
  tulis(KEY_SESI, sesi, sessionStorage)
  return sesi
}

/** Sesi aktif (null bila belum login / sudah kedaluwarsa) */
export function getSesi() {
  const s = baca(KEY_SESI, null, sessionStorage)
  if (!s) return null
  if (s.kedaluwarsa && new Date(s.kedaluwarsa) < new Date()) {
    hapusSesiLokal()
    return null
  }
  return s
}

export function logout() {
  if (!MODE_DEMO && getSesi()) panggil('logout').catch(() => {})
  hapusSesiLokal()
}

/* ===================== AKUN ADMIN ===================== */

function cekUsername(u) {
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('Username 3–30 karakter: huruf kecil, angka, titik, - atau _.')
}
function cekSandi(pw) {
  if (!pw || pw.length < 8) throw new Error('Kata sandi minimal 8 karakter.')
}
function wajibSuper() {
  if (getSesi()?.role !== 'superadmin') throw new Error('Hanya superadmin yang boleh melakukan ini.')
}
function cekSisaSuper(list, username, baru) {
  const sisa = list.filter((a) => a.username !== username && a.role === 'superadmin' && a.aktif).length
  if (!sisa && !(baru && baru.role === 'superadmin' && baru.aktif)) throw new Error('Harus ada minimal satu superadmin aktif.')
}

export async function listAdmin() {
  if (!MODE_DEMO) return panggil('listAdmin')
  wajibSuper()
  return (await adminLokal()).map(tanpaRahasia)
}

export async function tambahAdmin({ username, nama, role, password }) {
  const u = String(username || '').trim().toLowerCase()
  if (!MODE_DEMO) return panggil('tambahAdmin', { username: u, nama, role, password })
  wajibSuper()
  cekUsername(u)
  cekSandi(password)
  const list = await adminLokal()
  if (list.some((a) => a.username === u)) throw new Error('Username sudah dipakai.')
  const salt = uid()
  list.push({ username: u, nama: (nama || u).trim(), role: role === 'superadmin' ? 'superadmin' : 'admin', aktif: true, salt, hash: await hashLokal(password, salt), dibuat: new Date().toLocaleString('id-ID'), loginTerakhir: '' })
  tulis(KEY_ADMIN, list)
}

export async function updateAdmin({ username, nama, role, aktif }) {
  if (!MODE_DEMO) return panggil('updateAdmin', { username, nama, role, aktif })
  wajibSuper()
  const list = await adminLokal()
  const a = list.find((x) => x.username === username)
  if (!a) throw new Error('Akun tidak ditemukan.')
  const baru = { ...a, nama: nama ?? a.nama, role: role ?? a.role, aktif: aktif ?? a.aktif }
  if (username === getSesi()?.username && (!baru.aktif || baru.role !== 'superadmin')) throw new Error('Anda tidak bisa menonaktifkan atau menurunkan peran akun sendiri.')
  cekSisaSuper(list, username, baru)
  Object.assign(a, baru)
  tulis(KEY_ADMIN, list)
}

export async function resetSandiAdmin(username, password) {
  if (!MODE_DEMO) return panggil('resetSandiAdmin', { username, password })
  wajibSuper()
  cekSandi(password)
  const list = await adminLokal()
  const a = list.find((x) => x.username === username)
  if (!a) throw new Error('Akun tidak ditemukan.')
  a.salt = uid()
  a.hash = await hashLokal(password, a.salt)
  tulis(KEY_ADMIN, list)
}

export async function hapusAdmin(username) {
  if (!MODE_DEMO) return panggil('hapusAdmin', { username })
  wajibSuper()
  if (username === getSesi()?.username) throw new Error('Tidak bisa menghapus akun sendiri.')
  const list = await adminLokal()
  cekSisaSuper(list, username, null)
  tulis(KEY_ADMIN, list.filter((a) => a.username !== username))
}

export async function gantiSandiSaya(lama, baru) {
  if (!MODE_DEMO) return panggil('gantiSandiSaya', { lama, baru })
  const list = await adminLokal()
  const a = list.find((x) => x.username === getSesi()?.username)
  if (!a || (await hashLokal(lama, a.salt)) !== a.hash) throw new Error('Kata sandi lama salah.')
  cekSandi(baru)
  a.salt = uid()
  a.hash = await hashLokal(baru, a.salt)
  tulis(KEY_ADMIN, list)
}
