import { infoTipe } from '../config/elemen'
import { TIPE_KGEN, GAYA_BELAJAR } from '../config/kgen'

// Ilustrasi sederhana per elemen (SVG), digambar putih di atas latar warna elemen.
export function ElemenArt({ elemen, size = 140 }) {
  const common = { width: size, height: size, viewBox: '0 0 120 120', 'aria-hidden': true }
  if (elemen === 'Air')
    return (
      <svg {...common}>
        <path d="M60 12C60 12 31 48 31 70a29 29 0 0 0 58 0C89 48 60 12 60 12z" fill="#fff" opacity=".92" />
        <path d="M46 72a14 14 0 0 0 14 14" stroke="#0b4f93" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".45" />
        <path d="M10 104c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 24 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".75" />
      </svg>
    )
  if (elemen === 'Api')
    return (
      <svg {...common}>
        <path d="M60 10c8 22 30 34 28 64-1 22-14 36-28 36S30 98 30 78c0-17 10-25 14-40 8 12 12 14 16-28z" fill="#fff" opacity=".92" />
        <path d="M60 52c4 12 16 18 15 34-1 11-7 18-15 18s-15-7-15-17c0-9 5-13 8-21 4 6 6 6 7-14z" fill="#f39a1e" />
      </svg>
    )
  if (elemen === 'Tanah')
    return (
      <svg {...common}>
        <circle cx="88" cy="30" r="12" fill="#fff" opacity=".6" />
        <path d="M6 104L42 40l20 32 14-20 38 52z" fill="#fff" opacity=".92" />
        <path d="M42 40l9 15-9 6-8-6z" fill="#c4904f" opacity=".7" />
        <path d="M6 110h108" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      </svg>
    )
  if (elemen === 'Logam')
    return (
      <svg {...common}>
        <path d="M32 30h56l22 26-50 56L10 56z" fill="#fff" opacity=".92" />
        <path d="M10 56h100M32 30l14 26 14-26 14 26 14-26M46 56l14 56 14-56" stroke="#3d4654" strokeWidth="2.5" fill="none" opacity=".45" strokeLinejoin="round" />
        <path d="M98 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" />
      </svg>
    )
  // Kayu
  return (
    <svg {...common}>
      <rect x="54" y="70" width="12" height="40" rx="4" fill="#fff" opacity=".85" />
      <circle cx="60" cy="44" r="28" fill="#fff" opacity=".92" />
      <circle cx="38" cy="62" r="18" fill="#fff" opacity=".92" />
      <circle cx="82" cy="62" r="18" fill="#fff" opacity=".92" />
      <path d="M60 30v40M60 50l-12-10M60 58l12-10" stroke="#1c5f28" strokeWidth="3" strokeLinecap="round" opacity=".45" />
    </svg>
  )
}

function ArahIkon({ arah }) {
  // Internal: panah menuju pusat · Eksternal: panah keluar dari pusat
  const ke = arah === 'Internal'
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      {ke ? <path d="M12 2v5M12 22v-5M2 12h5M22 12h-5M10 5l2 2 2-2M10 19l2-2 2 2M5 10l2 2-2 2M19 10l-2 2 2 2" /> : <path d="M12 7V2M12 17v5M7 12H2M17 12h5M10 4l2-2 2 2M10 20l2 2 2-2M4 10l-2 2 2 2M20 10l2 2-2 2" />}
    </svg>
  )
}

/** Kartu hasil bertema elemen. compact = versi kecil untuk admin. */
export default function HasilKartu({ tipe, gaya, compact = false, label = 'Hasil tes K-Gen' }) {
  const t = infoTipe(tipe)
  return (
    <div className={`hasil-kartu ${compact ? 'compact' : ''}`} style={{ '--e1': t.warna[0], '--e2': t.warna[1], '--es': t.soft, '--ei': t.ink }}>
      <div className="hk-top">
        <div className="hk-teks">
          <span className="hk-label">{label}</span>
          <strong className="hk-kode">{tipe}</strong>
          <span className="hk-nama">{TIPE_KGEN[tipe]}</span>
          <div className="hk-badges">
            <span className="hk-badge">Elemen {t.elemen}</span>
            {t.arah && <span className="hk-badge"><ArahIkon arah={t.arah} />{t.arah}</span>}
          </div>
        </div>
        <div className="hk-art"><ElemenArt elemen={t.elemen} size={compact ? 96 : 140} /></div>
      </div>
      <div className="hk-bawah">
        <div className="hk-karakter">
          <span className="small">Karakter</span>
          <div className="hk-chips">{t.karakter.map((k) => <span key={k}>{k}</span>)}</div>
        </div>
        {gaya && (
          <div className="hk-gaya">
            <span className="small">Gaya belajar dominan</span>
            <b>{GAYA_BELAJAR[gaya]}</b>
          </div>
        )}
      </div>
    </div>
  )
}
