import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import PohonNasab from './pages/PohonNasab'
import InputNasab from './pages/InputNasab'
import YasinTahlil from './pages/YasinTahlil'
import ObrolanWag from './pages/ObrolanWag'
import KasHaul from './pages/KasHaul'
import HaulDanInfo from './pages/HaulDanInfo'
import {
  Network,
  UserPlus,
  BookOpen,
  MessageCircle,
  Wallet,
  Calendar,
  LogOut,
  Shield,
  Bell,
  Users,
  X,
  UserCheck,
} from 'lucide-react'

const PIN_SUPER_ADMIN = '1945'
const PIN_ADMIN_CABANG = '2026'

export default function App() {
  const [menu, setMenu] = useState('nasab')
  const [sesiPengguna, setSesiPengguna] = useState(null)
  const [daftarCabang, setDaftarCabang] = useState([])

  // State Notifikasi & Anggota Bergabung
  const [notifikasiList, setNotifikasiList] = useState([])
  const [bukaNotif, setBukaNotif] = useState(false)
  const [jumlahBelumDibaca, setJumlahBelumDibaca] = useState(0)
  const [daftarPengguna, setDaftarPengguna] = useState([])
  const [bukaDaftarAnggota, setBukaDaftarAnggota] = useState(false)

  // State Form Masuk Keluarga
  const [namaMasuk, setNamaMasuk] = useState('')
  const [peranMasuk, setPeranMasuk] = useState('anggota')
  const [cabangMasuk, setCabangMasuk] = useState('')
  const [pinInput, setPinInput] = useState('')

  useEffect(() => {
    const tersimpan = localStorage.getItem('sesi_bani_abdul_gofur')
    if (tersimpan) {
      const parsed = JSON.parse(tersimpan)
      setSesiPengguna(parsed)
      sinkronkanPengguna(parsed)
    }
    muatCabang()
  }, [])

  useEffect(() => {
    if (sesiPengguna) {
      muatNotifikasi()
      muatDaftarPengguna()
    }
  }, [sesiPengguna, menu])

  async function muatCabang() {
    const { data } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })
    if (data) setDaftarCabang(data)
  }

  async function sinkronkanPengguna(dataSesi) {
    const { data: ada } = await supabase
      .from('pengguna_aplikasi')
      .select('*')
      .ilike('nama_lengkap', dataSesi.nama)
      .maybeSingle()

    if (ada) {
      // Jika Super Admin mengubah perannya di database, otomatis ikuti peran terbaru
      const peranTerbaru =
        dataSesi.peran === 'super_admin' ? 'super_admin' : ada.peran || dataSesi.peran
      await supabase
        .from('pengguna_aplikasi')
        .update({
          cabang_id: dataSesi.cabang_id || ada.cabang_id,
          peran: peranTerbaru,
          terakhir_aktif: new Date().toISOString(),
        })
        .eq('id', ada.id)

      if (peranTerbaru !== dataSesi.peran) {
        const sesiUpdate = { ...dataSesi, peran: peranTerbaru }
        localStorage.setItem('sesi_bani_abdul_gofur', JSON.stringify(sesiUpdate))
        setSesiPengguna(sesiUpdate)
      }
    } else {
      await supabase.from('pengguna_aplikasi').insert([
        {
          nama_lengkap: dataSesi.nama,
          cabang_id: dataSesi.cabang_id,
          peran: dataSesi.peran,
        },
      ])
    }
  }

  async function muatDaftarPengguna() {
    const { data } = await supabase
      .from('pengguna_aplikasi')
      .select('*, cabang_keluarga(nama_cabang)')
      .order('terakhir_aktif', { ascending: false })
    if (data) setDaftarPengguna(data)
  }

  async function muatNotifikasi() {
    const { data } = await supabase
      .from('notifikasi_keluarga')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30)

    if (data && sesiPengguna) {
      const terfilter = data.filter((n) => {
        if (sesiPengguna.peran === 'super_admin') return true
        if (!n.cabang_id) return true
        return n.cabang_id === sesiPengguna.cabang_id
      })
      setNotifikasiList(terfilter)

      const terakhirBaca = localStorage.getItem('waktu_baca_notif_bag') || '1970-01-01T00:00:00Z'
      const baru = terfilter.filter((n) => new Date(n.created_at) > new Date(terakhirBaca))
      setJumlahBelumDibaca(baru.length)
    }
  }

  function bukaPanelNotifikasi() {
    setBukaNotif(true)
    setJumlahBelumDibaca(0)
    localStorage.setItem('waktu_baca_notif_bag', new Date().toISOString())
  }

  async function ubahPeranAnggota(userId, peranBaru) {
    await supabase.from('pengguna_aplikasi').update({ peran: peranBaru }).eq('id', userId)
    muatDaftarPengguna()
  }

  async function prosesMasuk(e) {
    e.preventDefault()
    if (peranMasuk === 'super_admin' && pinInput !== PIN_SUPER_ADMIN) {
      alert('PIN Admin Pusat salah! Silakan hubungi pengurus pusat.')
      return
    }
    if (peranMasuk === 'admin_cabang' && pinInput !== PIN_ADMIN_CABANG) {
      alert('PIN Admin Cabang salah! Silakan hubungi koordinator cabang.')
      return
    }
    if (peranMasuk !== 'super_admin' && !cabangMasuk) {
      alert('Silakan pilih Jalur Putra / Putri keluarga Anda terlebih dahulu.')
      return
    }

    const dataSesi = {
      nama: namaMasuk.trim(),
      peran: peranMasuk,
      cabang_id: peranMasuk === 'super_admin' ? null : cabangMasuk,
    }
    localStorage.setItem('sesi_bani_abdul_gofur', JSON.stringify(dataSesi))
    setSesiPengguna(dataSesi)
    await sinkronkanPengguna(dataSesi)
    setMenu('nasab')
  }

  function keluarSesi() {
    localStorage.removeItem('sesi_bani_abdul_gofur')
    setSesiPengguna(null)
    setPinInput('')
  }

  if (!sesiPengguna) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-gradient-to-b from-emerald-900 to-emerald-950 p-5 text-white">
        <div className="rounded-3xl bg-white p-6 text-slate-800 shadow-2xl">
          <div className="text-center">
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
              SILATURAHMI & NASAB DIGITAL
            </span>
            <h1 className="mt-2 text-xl font-extrabold text-emerald-950">
              Bani KH. Abdul Gofur
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Masukkan nama dan pilih jalur keluarga Anda untuk menjaga privasi grup WAG & Kas cabang.
            </p>
          </div>

          <form onSubmit={prosesMasuk} className="mt-5 space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-600">Nama Lengkap Anda *</label>
              <input
                type="text"
                required
                placeholder="Contoh: H. Ahmad Fauzi"
                value={namaMasuk}
                onChange={(e) => setNamaMasuk(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Masuk Sebagai</label>
              <select
                value={peranMasuk}
                onChange={(e) => setPeranMasuk(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800"
              >
                <option value="anggota">Anggota Keluarga (Akses Nasab, Tahlil, WAG & Kas Cabang)</option>
                <option value="admin_cabang">Admin Cabang Putra/Putri (Input Data & Kas Cabang)</option>
                <option value="super_admin">Admin Pusat / Super Admin (Akses Semua Jalur)</option>
              </select>
            </div>

            {peranMasuk !== 'super_admin' && (
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Jalur Keluarga (Putra / Putri) *
                </label>
                <select
                  required
                  value={cabangMasuk}
                  onChange={(e) => setCabangMasuk(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                >
                  <option value="">-- Pilih Jalur Keturunan Anda --</option>
                  {daftarCabang.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama_cabang}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(peranMasuk === 'super_admin' || peranMasuk === 'admin_cabang') && (
              <div>
                <label className="text-xs font-bold text-amber-800">PIN Keamanan Pengurus *</label>
                <input
                  type="password"
                  required
                  placeholder="Masukkan PIN Pengurus"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 py-2.5 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              className="mt-2 w-full rounded-xl bg-emerald-700 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-emerald-800"
            >
              Masuk ke Aplikasi Keluarga
            </button>
          </form>
        </div>
      </div>
    )
  }

  const isAdmin =
    sesiPengguna.peran === 'super_admin' || sesiPengguna.peran === 'admin_cabang'
  const isSuperAdmin = sesiPengguna.peran === 'super_admin'

  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 p-4 pb-28 shadow-xl">
      {/* Bilah Status Pengguna, Lonceng Notifikasi & Daftar Anggota Bergabung */}
      <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-2xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <span className="truncate font-bold text-slate-800">{sesiPengguna.nama}</span>
          <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            {isSuperAdmin
              ? 'Admin Pusat'
              : sesiPengguna.peran === 'admin_cabang'
              ? 'Admin Cabang'
              : 'Anggota'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Tombol Daftar Anggota Bergabung */}
          <button
            onClick={() => {
              muatDaftarPengguna()
              setBukaDaftarAnggota(true)
            }}
            className="relative rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
            title="Anggota Bergabung"
          >
            <Users className="h-3.5 w-3.5" />
          </button>

          {/* Tombol Lonceng Notifikasi */}
          <button
            onClick={bukaPanelNotifikasi}
            className="relative rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
            title="Notifikasi Keluarga"
          >
            <Bell className="h-3.5 w-3.5" />
            {jumlahBelumDibaca > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white">
                {jumlahBelumDibaca}
              </span>
            )}
          </button>

          <button
            onClick={keluarSesi}
            className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
          >
            <LogOut className="h-3 w-3" />
            Keluar
          </button>
        </div>
      </div>

      {/* Konten Halaman Aktif */}
      {menu === 'nasab' && <PohonNasab />}
      {menu === 'admin' && isAdmin && <InputNasab sesiPengguna={sesiPengguna} />}
      {menu === 'tahlil' && <YasinTahlil />}
      {menu === 'wag' && <ObrolanWag sesiPengguna={sesiPengguna} />}
      {menu === 'kas' && <KasHaul sesiPengguna={sesiPengguna} />}
      {menu === 'info' && <HaulDanInfo sesiPengguna={sesiPengguna} />}

      {/* Navigasi Bawah */}
      <nav
        className={`fixed bottom-11 left-0 right-0 z-40 mx-auto grid max-w-md ${
          isAdmin ? 'grid-cols-6' : 'grid-cols-5'
        } border-t border-b border-slate-200 bg-white py-2 text-[10px] font-medium text-slate-500 shadow-lg`}
      >
        <button
          onClick={() => setMenu('nasab')}
          className={`flex flex-col items-center gap-1 ${
            menu === 'nasab' ? 'font-bold text-emerald-700' : ''
          }`}
        >
          <Network className="h-4 w-4" />
          Nasab
        </button>

        {isAdmin && (
          <button
            onClick={() => setMenu('admin')}
            className={`flex flex-col items-center gap-1 ${
              menu === 'admin' ? 'font-bold text-emerald-700' : ''
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Input
          </button>
        )}

        <button
          onClick={() => setMenu('tahlil')}
          className={`flex flex-col items-center gap-1 ${
            menu === 'tahlil' ? 'font-bold text-emerald-700' : ''
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Yasin/Tahlil
        </button>

        <button
          onClick={() => setMenu('wag')}
          className={`flex flex-col items-center gap-1 ${
            menu === 'wag' ? 'font-bold text-emerald-700' : ''
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          Obrolan
        </button>

        <button
          onClick={() => setMenu('kas')}
          className={`flex flex-col items-center gap-1 ${
            menu === 'kas' ? 'font-bold text-emerald-700' : ''
          }`}
        >
          <Wallet className="h-4 w-4" />
          Kas Haul
        </button>

        <button
          onClick={() => setMenu('info')}
          className={`flex flex-col items-center gap-1 ${
            menu === 'info' ? 'font-bold text-emerald-700' : ''
          }`}
        >
          <Calendar className="h-4 w-4" />
          Info/Haul
        </button>
      </nav>

      <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto h-11 max-w-md bg-slate-100/95" />

      {/* MODAL 1: PUSAT NOTIFIKASI KELUARGA */}
      {bukaNotif && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-extrabold text-slate-800">
                  Kabar & Notifikasi Keluarga
                </h2>
              </div>
              <button
                onClick={() => setBukaNotif(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {notifikasiList.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  Belum ada notifikasi terbaru.
                </p>
              ) : (
                notifikasiList.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.kategori === 'wafat'
                        ? 'border-slate-300 bg-slate-100 text-slate-800'
                        : 'border-emerald-100 bg-emerald-50/40 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-emerald-900">{n.judul}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-600">{n.pesan}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DAFTAR ANGGOTA BERGABUNG & PENGATURAN ADMIN CABANG (SUPER ADMIN) */}
      {bukaDaftarAnggota && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="flex max-h-[82vh] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-700" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">
                    Keluarga yang Sudah Bergabung ({daftarPengguna.length})
                  </h2>
                  {isSuperAdmin && (
                    <p className="text-[10px] text-emerald-700">
                      Mode Admin Pusat: Anda dapat menunjuk / mengganti Admin Cabang di bawah.
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setBukaDaftarAnggota(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
              {daftarPengguna.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-bold text-slate-800">{u.nama_lengkap}</p>
                    <p className="text-[10px] text-slate-500">
                      {u.cabang_keluarga?.nama_cabang || 'Pengurus Pusat'}
                    </p>
                  </div>

                  {isSuperAdmin && u.peran !== 'super_admin' ? (
                    <select
                      value={u.peran}
                      onChange={(e) => ubahPeranAnggota(u.id, e.target.value)}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${
                        u.peran === 'admin_cabang'
                          ? 'border-amber-400 bg-amber-100 text-amber-900'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <option value="anggota">Anggota</option>
                      <option value="admin_cabang">Admin Cabang</option>
                    </select>
                  ) : (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        u.peran === 'super_admin'
                          ? 'bg-emerald-700 text-white'
                          : u.peran === 'admin_cabang'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {u.peran === 'super_admin'
                        ? 'Admin Pusat'
                        : u.peran === 'admin_cabang'
                        ? 'Admin Cabang'
                        : 'Anggota'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
