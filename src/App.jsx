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
  Clock,
  Check,
  Ban,
} from 'lucide-react'

const PIN_SUPER_ADMIN = '1945'
const PIN_ADMIN_CABANG = '2026'
const PIN_KELUARGA = '2505' // PIN khusus anggota keluarga besar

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

  // Mode Layar Masuk: 'masuk' (sudah terdaftar) atau 'daftar' (anggota baru)
  const [modeAuth, setModeAuth] = useState('masuk')
  const [namaMasuk, setNamaMasuk] = useState('')
  const [noWaMasuk, setNoWaMasuk] = useState('')
  const [peranMasuk, setPeranMasuk] = useState('anggota')
  const [cabangMasuk, setCabangMasuk] = useState('')
  const [pinInput, setPinInput] = useState('')
  const [statusMenunggu, setStatusMenunggu] = useState(false)
  const [loadingAuth, setLoadingAuth] = useState(false)

  useEffect(() => {
    const tersimpan = localStorage.getItem('sesi_bani_abdul_gofur')
    if (tersimpan) {
      const parsed = JSON.parse(tersimpan)
      cekStatusTerbaru(parsed)
    }
    muatCabang()
  }, [])

  useEffect(() => {
    if (sesiPengguna) {
      muatNotifikasi()
      muatDaftarPengguna()
    }
  }, [sesiPengguna, menu])

  function normalisasiWa(nomor) {
    let bersih = nomor.replace(/[^0-9]/g, '')
    if (bersih.startsWith('62')) bersih = '0' + bersih.slice(2)
    return bersih
  }

  async function muatCabang() {
    const { data } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })
    if (data) setDaftarCabang(data)
  }

  async function cekStatusTerbaru(dataSesi) {
    let query = supabase.from('pengguna_aplikasi').select('*')
    if (dataSesi.id) {
      query = query.eq('id', dataSesi.id)
    } else if (dataSesi.no_whatsapp) {
      query = query.eq('no_whatsapp', dataSesi.no_whatsapp)
    } else {
      query = query.ilike('nama_lengkap', dataSesi.nama)
    }

    const { data: ada } = await query.maybeSingle()

    if (ada) {
      if (ada.status_persetujuan === 'ditolak') {
        alert('Akses akun Anda dinonaktifkan oleh pengurus.')
        keluarSesi()
        return
      }
      if (ada.status_persetujuan === 'menunggu') {
        setStatusMenunggu(true)
        return
      }

      const sesiUpdate = {
        id: ada.id,
        nama: ada.nama_lengkap,
        no_whatsapp: ada.no_whatsapp,
        peran: ada.peran || dataSesi.peran,
        cabang_id: ada.cabang_id,
      }
      localStorage.setItem('sesi_bani_abdul_gofur', JSON.stringify(sesiUpdate))
      setSesiPengguna(sesiUpdate)
      setStatusMenunggu(false)

      await supabase
        .from('pengguna_aplikasi')
        .update({ terakhir_aktif: new Date().toISOString() })
        .eq('id', ada.id)
    } else {
      setSesiPengguna(dataSesi)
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
    muatNotifikasi()
    setBukaNotif(true)
    setJumlahBelumDibaca(0)
    localStorage.setItem('waktu_baca_notif_bag', new Date().toISOString())
  }

  async function ubahPeranAnggota(userId, peranBaru) {
    await supabase.from('pengguna_aplikasi').update({ peran: peranBaru }).eq('id', userId)
    muatDaftarPengguna()
  }

  async function ubahStatusPersetujuan(userId, statusBaru) {
    await supabase
      .from('pengguna_aplikasi')
      .update({ status_persetujuan: statusBaru })
      .eq('id', userId)
    muatDaftarPengguna()
  }

  // PROSES 1: MASUK (UNTUK YANG SUDAH TERDAFTAR)
  async function prosesMasuk(e) {
    e.preventDefault()
    setLoadingAuth(true)
    const waBersih = normalisasiWa(noWaMasuk)

    if (waBersih.length < 9) {
      alert('Masukkan nomor WhatsApp yang valid (minimal 9 digit).')
      setLoadingAuth(false)
      return
    }

    const { data: pengguna } = await supabase
      .from('pengguna_aplikasi')
      .select('*')
      .eq('no_whatsapp', waBersih)
      .maybeSingle()

    setLoadingAuth(false)

    if (!pengguna) {
      alert(
        'Nomor WhatsApp belum terdaftar. Silakan pindah ke tab "Daftar Baru" untuk mendaftarkan diri.'
      )
      setModeAuth('daftar')
      return
    }

    if (pengguna.status_persetujuan === 'ditolak') {
      alert('Maaf, pendaftaran nomor ini ditolak / diblokir oleh Admin Keluarga.')
      return
    }

    if (pengguna.status_persetujuan === 'menunggu') {
      localStorage.setItem(
        'sesi_bani_abdul_gofur',
        JSON.stringify({ id: pengguna.id, nama: pengguna.nama_lengkap, no_whatsapp: waBersih })
      )
      setStatusMenunggu(true)
      return
    }

    const dataSesi = {
      id: pengguna.id,
      nama: pengguna.nama_lengkap,
      no_whatsapp: pengguna.no_whatsapp,
      peran: pengguna.peran,
      cabang_id: pengguna.cabang_id,
    }
    localStorage.setItem('sesi_bani_abdul_gofur', JSON.stringify(dataSesi))
    setSesiPengguna(dataSesi)
    setMenu('nasab')
  }

  // PROSES 2: PENDAFTARAN BARU (WAJIB PIN + PERSETUJUAN ADMIN)
  async function prosesDaftar(e) {
    e.preventDefault()
    setLoadingAuth(true)
    const waBersih = normalisasiWa(noWaMasuk)

    if (waBersih.length < 9) {
      alert('Nomor WhatsApp tidak valid.')
      setLoadingAuth(false)
      return
    }

    if (peranMasuk === 'super_admin' && pinInput !== PIN_SUPER_ADMIN) {
      alert('PIN Admin Pusat salah!')
      setLoadingAuth(false)
      return
    }
    if (peranMasuk === 'admin_cabang' && pinInput !== PIN_ADMIN_CABANG) {
      alert('PIN Admin Cabang salah!')
      setLoadingAuth(false)
      return
    }
    if (peranMasuk === 'anggota' && pinInput !== PIN_KELUARGA) {
      alert('PIN Rahasia Keluarga salah! Silakan minta PIN kepada pengurus keluarga.')
      setLoadingAuth(false)
      return
    }
    if (peranMasuk !== 'super_admin' && !cabangMasuk) {
      alert('Pilih jalur keluarga (Putra / Putri) Anda.')
      setLoadingAuth(false)
      return
    }

    // Cek apakah nomor WA sudah pernah mendaftar
    const { data: sudahAda } = await supabase
      .from('pengguna_aplikasi')
      .select('*')
      .eq('no_whatsapp', waBersih)
      .maybeSingle()

    if (sudahAda) {
      setLoadingAuth(false)
      alert('Nomor WhatsApp ini sudah terdaftar. Silakan masuk melalui tab "Sudah Terdaftar".')
      setModeAuth('masuk')
      return
    }

    // Pengurus dengan PIN valid langsung disetujui; Anggota biasa menunggu verifikasi Admin
    const statusAwal =
      peranMasuk === 'super_admin' || peranMasuk === 'admin_cabang' ? 'disetujui' : 'menunggu'

    const { data: baru, error } = await supabase
      .from('pengguna_aplikasi')
      .insert([
        {
          nama_lengkap: namaMasuk.trim(),
          no_whatsapp: waBersih,
          cabang_id: peranMasuk === 'super_admin' ? null : cabangMasuk,
          peran: peranMasuk,
          status_persetujuan: statusAwal,
        },
      ])
      .select()
      .single()

    setLoadingAuth(false)

    if (error) {
      alert('Gagal mendaftar: ' + error.message)
      return
    }

    // Kirim notifikasi ke pengurus bahwa ada anggota baru mendaftar
    await supabase.from('notifikasi_keluarga').insert([
      {
        kategori: 'anggota_baru',
        judul: '🛡️ Pendaftar Anggota Baru',
        pesan: `${namaMasuk.trim()} (${waBersih}) mendaftar masuk aplikasi${
          statusAwal === 'menunggu' ? ' dan menunggu persetujuan Admin.' : '.'
        }`,
        cabang_id: peranMasuk === 'super_admin' ? null : cabangMasuk,
        dibuat_oleh: namaMasuk.trim(),
      },
    ])

    if (statusAwal === 'menunggu') {
      localStorage.setItem(
        'sesi_bani_abdul_gofur',
        JSON.stringify({ id: baru.id, nama: baru.nama_lengkap, no_whatsapp: waBersih })
      )
      setStatusMenunggu(true)
    } else {
      const dataSesi = {
        id: baru.id,
        nama: baru.nama_lengkap,
        no_whatsapp: waBersih,
        peran: baru.peran,
        cabang_id: baru.cabang_id,
      }
      localStorage.setItem('sesi_bani_abdul_gofur', JSON.stringify(dataSesi))
      setSesiPengguna(dataSesi)
    }
  }

  function keluarSesi() {
    localStorage.removeItem('sesi_bani_abdul_gofur')
    setSesiPengguna(null)
    setStatusMenunggu(false)
    setPinInput('')
  }

  // TAMPILAN JIKA AKUN MASIH MENUNGGU PERSETUJUAN ADMIN
  if (statusMenunggu && !sesiPengguna) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-gradient-to-b from-emerald-900 to-emerald-950 p-5 text-white">
        <div className="rounded-3xl bg-white p-6 text-center text-slate-800 shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-emerald-950">
            Menunggu Persetujuan Pengurus
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Data pendaftaran Anda telah dikirim ke <strong>Admin Cabang / Admin Pusat</strong> untuk
            memastikan keamanan silsilah keluarga Bani KH. Abdul Gofur.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              onClick={() => {
                const tersimpan = JSON.parse(localStorage.getItem('sesi_bani_abdul_gofur') || '{}')
                cekStatusTerbaru(tersimpan)
              }}
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-800"
            >
              Cek Status Persetujuan Sekarang
            </button>
            <button
              onClick={keluarSesi}
              className="w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600"
            >
              Kembali ke Halaman Depan
            </button>
          </div>
        </div>
      </div>
    )
  }

  // TAMPILAN GERBANG MASUK & PENDAFTARAN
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
              Akses khusus dzurriyyah dan keluarga besar terverifikasi.
            </p>
          </div>

          {/* Pilihan Masuk / Daftar Baru */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setModeAuth('masuk')}
              className={`rounded-lg py-2 transition ${
                modeAuth === 'masuk' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Sudah Terdaftar
            </button>
            <button
              type="button"
              onClick={() => setModeAuth('daftar')}
              className={`rounded-lg py-2 transition ${
                modeAuth === 'daftar' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          {modeAuth === 'masuk' ? (
            <form onSubmit={prosesMasuk} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Nomor WhatsApp Terdaftar *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081234567890"
                  value={noWaMasuk}
                  onChange={(e) => setNoWaMasuk(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-emerald-800"
              >
                {loadingAuth ? 'Memeriksa...' : 'Masuk dengan Nomor WhatsApp'}
              </button>
            </form>
          ) : (
            <form onSubmit={prosesDaftar} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600">Nama Lengkap Anda *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: H. Ahmad Fauzi"
                  value={namaMasuk}
                  onChange={(e) => setNamaMasuk(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Nomor WhatsApp Aktif *</label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081234567890"
                  value={noWaMasuk}
                  onChange={(e) => setNoWaMasuk(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Daftar Sebagai</label>
                <select
                  value={peranMasuk}
                  onChange={(e) => setPeranMasuk(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="anggota">Anggota Keluarga</option>
                  <option value="admin_cabang">Admin Cabang</option>
                  <option value="super_admin">Admin Pusat</option>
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
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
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

              <div>
                <label className="text-xs font-bold text-amber-800">
                  {peranMasuk === 'anggota'
                    ? 'PIN Rahasia Keluarga *'
                    : 'PIN Keamanan Pengurus *'}
                </label>
                <input
                  type="password"
                  required
                  placeholder="Masukkan PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-emerald-800"
              >
                {loadingAuth ? 'Mendaftarkan...' : 'Kirim Pendaftaran Keluarga'}
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  const isAdmin =
    sesiPengguna.peran === 'super_admin' || sesiPengguna.peran === 'admin_cabang'
  const isSuperAdmin = sesiPengguna.peran === 'super_admin'

  // Hitung pendaftar baru yang menunggu persetujuan
  const pendaftarMenunggu = daftarPengguna.filter(
    (u) =>
      u.status_persetujuan === 'menunggu' &&
      (isSuperAdmin || u.cabang_id === sesiPengguna.cabang_id)
  )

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
          <button
            onClick={() => {
              muatDaftarPengguna()
              setBukaDaftarAnggota(true)
            }}
            className="relative flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
            title="Anggota Bergabung & Verifikasi"
          >
            <Users className="h-3.5 w-3.5" />
            <span className="text-[10px] font-bold">
              {daftarPengguna.filter((u) => u.status_persetujuan !== 'ditolak').length}
            </span>
            {isAdmin && pendaftarMenunggu.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white">
                +{pendaftarMenunggu.length}
              </span>
            )}
          </button>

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 pb-16">
          <div className="flex max-h-[75vh] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl">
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

      {/* MODAL 2: DAFTAR ANGGOTA BERGABUNG, PERSETUJUAN & ADMIN CABANG */}
      {bukaDaftarAnggota && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 pb-16">
          <div className="flex max-h-[75vh] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-700" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">
                    Keluarga Terdaftar ({daftarPengguna.length})
                  </h2>
                  {isAdmin && (
                    <p className="text-[10px] text-emerald-700">
                      Setujui pendaftar baru atau atur Admin Cabang di bawah.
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
              {daftarPengguna.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Belum ada data anggota yang tercatat.
                </p>
              ) : (
                daftarPengguna.map((u) => {
                  const bisaKelola =
                    isSuperAdmin ||
                    (sesiPengguna.peran === 'admin_cabang' &&
                      u.cabang_id === sesiPengguna.cabang_id)

                  return (
                    <div
                      key={u.id}
                      className={`rounded-xl border px-3 py-2.5 text-xs ${
                        u.status_persetujuan === 'menunggu'
                          ? 'border-amber-300 bg-amber-50/70'
                          : u.status_persetujuan === 'ditolak'
                          ? 'border-rose-200 bg-rose-50/40 opacity-70'
                          : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">{u.nama_lengkap}</p>
                          <p className="text-[10px] text-slate-500">
                            {u.cabang_keluarga?.nama_cabang || 'Pengurus Pusat'}
                            {isAdmin && u.no_whatsapp ? ` • WA: ${u.no_whatsapp}` : ''}
                          </p>
                        </div>

                        {isSuperAdmin &&
                        u.peran !== 'super_admin' &&
                        u.status_persetujuan === 'disetujui' ? (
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
                              u.status_persetujuan === 'menunggu'
                                ? 'bg-amber-500 text-white'
                                : u.status_persetujuan === 'ditolak'
                                ? 'bg-rose-600 text-white'
                                : u.peran === 'super_admin'
                                ? 'bg-emerald-700 text-white'
                                : u.peran === 'admin_cabang'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {u.status_persetujuan === 'menunggu'
                              ? 'Menunggu ACC'
                              : u.status_persetujuan === 'ditolak'
                              ? 'Ditolak'
                              : u.peran === 'super_admin'
                              ? 'Admin Pusat'
                              : u.peran === 'admin_cabang'
                              ? 'Admin Cabang'
                              : 'Anggota'}
                          </span>
                        )}
                      </div>

                      {/* Tombol ACC / Tolak bagi Admin Cabang & Admin Pusat */}
                      {bisaKelola && u.peran !== 'super_admin' && (
                        <div className="mt-2 flex items-center gap-2 border-t border-slate-200/70 pt-2">
                          {u.status_persetujuan !== 'disetujui' && (
                            <button
                              onClick={() => ubahStatusPersetujuan(u.id, 'disetujui')}
                              className="flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800"
                            >
                              <Check className="h-3 w-3" /> Setujui Masuk
                            </button>
                          )}
                          {u.status_persetujuan !== 'ditolak' && (
                            <button
                              onClick={() => ubahStatusPersetujuan(u.id, 'ditolak')}
                              className="flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-200"
                            >
                              <Ban className="h-3 w-3" /> Tolak / Blokir
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
