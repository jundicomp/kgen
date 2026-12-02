import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Modal from '../../components/Modal'
import { TextInput, Select } from '../../components/Form'
import { listAdmin, tambahAdmin, updateAdmin, resetSandiAdmin, hapusAdmin, gantiSandiSaya } from '../../services/api'

const PERAN = { superadmin: 'Superadmin', admin: 'Admin' }
const LABEL_PERAN = { Superadmin: 'superadmin', Admin: 'admin' }

function FormGantiSandi({ notify }) {
  const [f, setF] = useState({ lama: '', baru: '', ulang: '' })
  const [err, setErr] = useState('')
  const [kirim, setKirim] = useState(false)
  const set = (k, v) => { setF((o) => ({ ...o, [k]: v })); setErr('') }
  const simpan = async (e) => {
    e.preventDefault()
    if (f.baru.length < 8) return setErr('Kata sandi baru minimal 8 karakter.')
    if (f.baru !== f.ulang) return setErr('Ulangi kata sandi baru tidak sama.')
    setKirim(true)
    try {
      await gantiSandiSaya(f.lama, f.baru)
      setF({ lama: '', baru: '', ulang: '' })
      notify('Kata sandi berhasil diganti')
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setKirim(false)
    }
  }
  return (
    <form className="card" onSubmit={simpan} noValidate>
      <h3>Ganti kata sandi saya</h3>
      <TextInput id="lama" type="password" label="Kata sandi lama" value={f.lama} onChange={(v) => set('lama', v)} autoComplete="current-password" />
      <TextInput id="baru" type="password" label="Kata sandi baru" hint="(minimal 8 karakter)" value={f.baru} onChange={(v) => set('baru', v)} autoComplete="new-password" />
      <TextInput id="ulang" type="password" label="Ulangi kata sandi baru" value={f.ulang} onChange={(v) => set('ulang', v)} autoComplete="new-password" />
      {err && <div className="error">{err}</div>}
      <div className="actions end"><button className="btn" disabled={kirim}>{kirim ? 'Menyimpan…' : 'Ganti kata sandi'}</button></div>
    </form>
  )
}

export default function AkunPage() {
  const { notify, sesi } = useOutletContext()
  const isSuper = sesi?.role === 'superadmin'
  const [list, setList] = useState(null)
  const [errMuat, setErrMuat] = useState('')
  const [modal, setModal] = useState(null) // {jenis:'tambah'|'edit'|'reset'|'hapus', akun}
  const [f, setF] = useState({})
  const [err, setErr] = useState('')
  const [kirim, setKirim] = useState(false)

  const muat = useCallback(() => {
    if (!isSuper) return
    listAdmin().then(setList).catch((e) => setErrMuat(e.message))
  }, [isSuper])
  useEffect(() => {
    muat()
  }, [muat])

  const buka = (jenis, akun) => {
    setModal({ jenis, akun })
    setErr('')
    setF(jenis === 'tambah' ? { username: '', nama: '', role: 'admin', password: '' } : jenis === 'edit' ? { nama: akun.nama, role: akun.role, aktif: akun.aktif } : { password: '' })
  }
  const set = (k, v) => { setF((o) => ({ ...o, [k]: v })); setErr('') }

  const jalankan = async () => {
    setKirim(true)
    try {
      const { jenis, akun } = modal
      if (jenis === 'tambah') {
        await tambahAdmin(f)
        notify(`Akun ${f.username} ditambahkan`)
      } else if (jenis === 'edit') {
        await updateAdmin({ username: akun.username, ...f })
        notify('Akun diperbarui')
      } else if (jenis === 'reset') {
        await resetSandiAdmin(akun.username, f.password)
        notify(`Kata sandi ${akun.username} direset`)
      } else if (jenis === 'hapus') {
        await hapusAdmin(akun.username)
        notify(`Akun ${akun.username} dihapus`)
      }
      setModal(null)
      muat()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setKirim(false)
    }
  }

  const judul = { tambah: 'Tambah akun admin', edit: `Edit akun: ${modal?.akun?.username}`, reset: `Reset kata sandi: ${modal?.akun?.username}`, hapus: `Hapus akun ${modal?.akun?.username}?` }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Akun admin</h1>
          <p className="muted">{isSuper ? 'Kelola siapa saja yang boleh masuk ke panel admin.' : 'Ganti kata sandi akun Anda.'}</p>
        </div>
        {isSuper && <button className="btn accent" onClick={() => buka('tambah')}>+ Tambah akun</button>}
      </div>

      {isSuper && (
        <div className="card table-card mt">
          {errMuat ? <p className="error" style={{ padding: 16 }}>{errMuat}</p> : !list ? <p className="muted" style={{ padding: 16 }}>Memuat…</p> : (
            <table className="table stack">
              <thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Status</th><th>Login terakhir</th><th>Aksi</th></tr></thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.username}>
                    <td data-l="Username"><b>{a.username}</b>{a.username === sesi.username && <span className="pill" style={{ marginLeft: 6 }}>Anda</span>}</td>
                    <td data-l="Nama">{a.nama}</td>
                    <td data-l="Peran"><span className={`badge ${a.role === 'superadmin' ? 's-verif' : 's-batal'}`}>{PERAN[a.role]}</span></td>
                    <td data-l="Status"><span className={`badge ${a.aktif ? 's-lunas' : 's-belum'}`}>{a.aktif ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td data-l="Login terakhir" className="small muted">{a.loginTerakhir || '—'}</td>
                    <td data-l="Aksi">
                      <div className="row-actions">
                        <button className="btn sm ghost" onClick={() => buka('edit', a)}>Edit</button>
                        <button className="btn sm ghost" onClick={() => buka('reset', a)}>Reset sandi</button>
                        {a.username !== sesi.username && <button className="btn sm ghost danger-text" onClick={() => buka('hapus', a)}>Hapus</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="grid2 mt">
        <FormGantiSandi notify={notify} />
        <div className="card">
          <h3>Tentang peran</h3>
          <div className="summary">
            <div><span>Superadmin</span><b>Semua menu + kelola akun admin</b></div>
            <div><span>Admin</span><b>Dashboard, peserta, form, kunci & rumus, pengaturan</b></div>
          </div>
          <p className="note">Akun yang dinonaktifkan langsung keluar dan tidak bisa login. Minimal harus ada satu superadmin aktif.</p>
        </div>
      </div>

      {modal && (
        <Modal
          title={judul[modal.jenis]}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setModal(null)}>Batal</button>
              <button className={`btn ${modal.jenis === 'hapus' ? 'danger' : ''}`} onClick={jalankan} disabled={kirim}>{kirim ? 'Memproses…' : modal.jenis === 'hapus' ? 'Ya, hapus' : 'Simpan'}</button>
            </>
          }
        >
          {modal.jenis === 'tambah' && (
            <>
              <TextInput id="nu" label="Username" hint="(huruf kecil/angka, tanpa spasi)" value={f.username} onChange={(v) => set('username', v.toLowerCase().replace(/\s/g, ''))} autoComplete="off" />
              <TextInput id="nn" label="Nama" value={f.nama} onChange={(v) => set('nama', v)} />
              <Select id="nr" label="Peran" value={PERAN[f.role]} onChange={(v) => set('role', LABEL_PERAN[v] || 'admin')} options={Object.values(PERAN)} placeholder="Pilih peran" />
              <TextInput id="np" type="password" label="Kata sandi awal" hint="(minimal 8 karakter)" value={f.password} onChange={(v) => set('password', v)} autoComplete="new-password" />
            </>
          )}
          {modal.jenis === 'edit' && (
            <>
              <TextInput id="en" label="Nama" value={f.nama} onChange={(v) => set('nama', v)} />
              <Select id="er" label="Peran" value={PERAN[f.role]} onChange={(v) => set('role', LABEL_PERAN[v] || 'admin')} options={Object.values(PERAN)} placeholder="Pilih peran" />
              <label className="switch mt">
                <input type="checkbox" checked={!!f.aktif} onChange={(e) => set('aktif', e.target.checked)} />
                <span className="slider" aria-hidden />
                <span><b>Akun aktif</b><span className="small muted block">{f.aktif ? 'Bisa login ke panel admin.' : 'Tidak bisa login.'}</span></span>
              </label>
            </>
          )}
          {modal.jenis === 'reset' && (
            <TextInput id="rp" type="password" label="Kata sandi baru" hint="(minimal 8 karakter)" value={f.password} onChange={(v) => set('password', v)} autoComplete="new-password" />
          )}
          {modal.jenis === 'hapus' && <p>Akun <b>{modal.akun.username}</b> ({modal.akun.nama}) tidak akan bisa login lagi.</p>}
          {err && <div className="error mt">{err}</div>}
        </Modal>
      )}
    </>
  )
}
