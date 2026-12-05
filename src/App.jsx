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
} from 'lucide-react'

// PIN Keamanan Sederhana (Bisa Anda ubah sesuai kesepakatan pengurus keluarga)
const PIN_SUPER_ADMIN = '1945'
const PIN_ADMIN_CABANG = '2026'

export default function App() {
  const [menu, setMenu] = useState('nasab')
  const [sesiPengguna, setSesiPengguna] = useState(null)
  const [daftarCabang, setDaftarCabang] = useState([])

  // State Form Masuk Keluarga
  const [namaMasuk, setNamaMasuk] = useState('')
  const [peranMasuk, setPeranMasuk] = useState('anggota')
  const [cabangMasuk, setCabangMasuk] = useState('')
  const [pinInput, setPinInput] = useState('')

  useEffect(() => {
    const tersimpan = localStorage.getItem('sesi_bani_abdul_gofur')
    if (tersimpan) {
      setSesiPengguna(JSON.parse(tersimpan))
    }
    muatCabang()
  }, [])

  async function muatCabang() {
    const { data } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })
    if (data) setDaftarCabang(data)
  }

  function prosesMasuk(e) {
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
    setMenu('nasab')
  }

  function keluarSesi() {
    localStorage.removeItem('sesi_bani_abdul_gofur')
    setSesiPengguna(null)
    setPinInput('')
  }

  // TAMPILAN GERBANG MASUK KELUARGA BESAR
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
              Masukkan nama dan pilih jalur keluarga Anda untuk menjaga privasi grup WAG cabang.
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
                <option value="anggota">Anggota Keluarga (Akses Nasab, Tahlil, WAG Pusat & Cabang)</option>
                <option value="admin_cabang">Admin Cabang Putra/Putri (Input Data Jalur)</option>
                <option value="super_admin">Admin Pusat / Super Admin (Akses Semua Jalur & WAG)</option>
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

  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 p-4 pb-28 shadow-xl">
      {/* Bilah Status Pengguna di Bagian Atas */}
      <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-2xs">
        <div className="flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-emerald-700" />
          <span className="font-bold text-slate-800">{sesiPengguna.nama}</span>
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            {sesiPengguna.peran === 'super_admin'
              ? 'Admin Pusat'
              : sesiPengguna.peran === 'admin_cabang'
              ? 'Admin Cabang'
              : 'Anggota'}
          </span>
        </div>
        <button
          onClick={keluarSesi}
          className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
        >
          <LogOut className="h-3 w-3" />
          Ganti Akun
        </button>
      </div>

      {/* Konten Halaman Aktif */}
      {menu === 'nasab' && <PohonNasab />}
      {menu === 'admin' && isAdmin && <InputNasab />}
      {menu === 'tahlil' && <YasinTahlil />}
      {menu === 'wag' && <ObrolanWag sesiPengguna={sesiPengguna} />}
      {menu === 'kas' && <KasHaul />}
      {menu === 'info' && <HaulDanInfo sesiPengguna={sesiPengguna} />}

      {/* Navigasi Bawah (Digeser ke atas bottom-11 agar tidak tertutup lencana Netlify) */}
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

      {/* Ruang Bawah untuk Lencana Netlify */}
      <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto h-11 max-w-md bg-slate-100/95" />
    </div>
  )
}
