// Lapisan data aplikasi.
// SEMENTARA: data disimpan di localStorage browser (untuk pengembangan).
// Nanti cukup ganti isi fungsi-fungsi di file ini agar terhubung ke
// backend asli (Google Apps Script + Google Sheet, Supabase, atau API PHP),
// tanpa mengubah komponen halaman.

import { DEFAULT_SETTINGS } from '../config/kgen'
import { buatNomorSertifikat } from '../lib/hitung'
import { hariIniISO } from '../lib/format'

const KEY_PESERTA = 'kgen.peserta'
const KEY_SETTINGS = 'kgen.settings'
const jeda = (ms = 400) => new Promise((r) => setTimeout(r, ms)) // simulasi jaringan

const baca = (key, fallback) => {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
const tulis = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    /* penyimpanan penuh / diblokir */
  }
}

export async function getSettings() {
  await jeda(100)
  return { ...DEFAULT_SETTINGS, ...baca(KEY_SETTINGS, {}) }
}

/**
 * Simpan pendaftaran baru dari halaman depan.
 * @returns peserta yang tersimpan (lengkap dengan id, nomor, status)
 */
export async function daftarPeserta(data) {
  await jeda()
  const settings = await getSettings()
  const semua = baca(KEY_PESERTA, [])
  const urut = semua.reduce((m, p) => Math.max(m, p.urut), 0) + 1
  const tglDaftar = hariIniISO()
  const peserta = {
    ...data,
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    urut,
    tglDaftar,
    nomor: buatNomorSertifikat(urut, tglDaftar, settings.nomor),
    status: data.buktiNama ? 'verif' : 'belum',
    sumber: 'Form depan',
    dibuat: new Date().toISOString(),
  }
  semua.push(peserta)
  tulis(KEY_PESERTA, semua)
  return peserta
}

/** Cari peserta untuk halaman Cek Sertifikat (nomor + tanggal lahir harus cocok) */
export async function cekSertifikat(nomor, tglLahir) {
  await jeda()
  const n = nomor.trim().toUpperCase().replace(/\s+/g, ' ')
  return baca(KEY_PESERTA, []).find((p) => p.nomor.toUpperCase() === n && p.tglLahir === tglLahir) || null
}
