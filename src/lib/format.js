export const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

export const tanggalID = (iso) => {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export const hariIniISO = () => {
  const d = new Date()
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Link wa.me untuk mengirim pesan ke nomor tertentu (format 08xx → 628xx) */
export const linkWA = (nomor08, pesan) =>
  `https://wa.me/62${nomor08.replace(/^0/, '')}?text=${encodeURIComponent(pesan)}`
