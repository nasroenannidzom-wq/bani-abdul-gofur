import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MessageCircle, Send, Pin, Users, PlusCircle, Lock } from 'lucide-react'

export default function ObrolanWag({ sesiPengguna }) {
  const [daftarRuang, setDaftarRuang] = useState([])
  const [ruangAktif, setRuangAktif] = useState(null)
  const [daftarPesan, setDaftarPesan] = useState([])
  const [isiPesan, setIsiPesan] = useState('')
  const [isPengumuman, setIsPengumuman] = useState(false)
  const [loading, setLoading] = useState(true)

  const isSuperAdmin = sesiPengguna?.peran === 'super_admin'

  useEffect(() => {
    muatDaftarRuang()
  }, [sesiPengguna])

  useEffect(() => {
    if (ruangAktif) {
      muatPesan(ruangAktif.id)
    }
  }, [ruangAktif])

  async function muatDaftarRuang() {
    setLoading(true)
    const { data: cabang } = await supabase.from('cabang_keluarga').select('*')
    let { data: ruang } = await supabase
      .from('ruang_obrolan')
      .select('*')
      .order('tipe_grup', { ascending: false })

    if (cabang && ruang) {
      const cabangBelumPunyaGrup = cabang.filter(
        (c) => !ruang.some((r) => r.cabang_id === c.id)
      )
      if (cabangBelumPunyaGrup.length > 0) {
        await supabase.from('ruang_obrolan').insert(
          cabangBelumPunyaGrup.map((c) => ({
            tipe_grup: 'cabang',
            cabang_id: c.id,
            nama_grup: `WAG ${c.nama_cabang}`,
            deskripsi: `Grup internal jalur ${c.nama_cabang}`,
          }))
        )
        const resBaru = await supabase
          .from('ruang_obrolan')
          .select('*')
          .order('tipe_grup', { ascending: false })
        ruang = resBaru.data || []
      }
    }

    // FILTER PRIVASI:
    // Super Admin melihat semua WAG. Non-Super Admin hanya melihat WAG Pusat + WAG Cabangnya sendiri.
    const ruangTerfilter = (ruang || []).filter((r) => {
      if (isSuperAdmin) return true
      if (r.tipe_grup === 'pusat') return true
      return sesiPengguna?.cabang_id && r.cabang_id === sesiPengguna.cabang_id
    })

    setDaftarRuang(ruangTerfilter)
    if (ruangTerfilter.length > 0) {
      setRuangAktif(ruangTerfilter[0])
    } else {
      setRuangAktif(null)
    }
    setLoading(false)
  }

  async function muatPesan(ruangId) {
    const { data } = await supabase
      .from('pesan_obrolan')
      .select('*')
      .eq('ruang_id', ruangId)
      .order('created_at', { ascending: true })
    if (data) setDaftarPesan(data)
  }

  async function kirimPesan(e) {
    e.preventDefault()
    if (!isiPesan.trim() || !ruangAktif) return

    const nama = sesiPengguna?.nama || 'Anggota Keluarga'
    const { error } = await supabase.from('pesan_obrolan').insert([
      {
        ruang_id: ruangAktif.id,
        nama_pengirim: nama,
        isi_pesan: isiPesan.trim(),
        is_pengumuman: isPengumuman,
      },
    ])

    if (error) {
      alert('Gagal mengirim pesan: ' + error.message)
    } else {
      if (isPengumuman) {
        await supabase
          .from('ruang_obrolan')
          .update({ pesan_disematkan: `${nama}: ${isiPesan.trim()}` })
          .eq('id', ruangAktif.id)
        setRuangAktif({ ...ruangAktif, pesan_disematkan: `${nama}: ${isiPesan.trim()}` })
      }
      setIsiPesan('')
      setIsPengumuman(false)
      muatPesan(ruangAktif.id)
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-300" />
            <h1 className="text-lg font-bold">Forum WAG Keluarga</h1>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-900/90 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
            <Lock className="h-3 w-3" />
            {isSuperAdmin ? 'Akses Semua Grup' : 'Privat Jalur'}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-emerald-100">
          {isSuperAdmin
            ? 'Mode Admin Pusat: Anda dapat memantau WAG Pusat dan seluruh WAG Cabang.'
            : 'Anda terhubung ke WAG Pusat dan grup internal cabang keluarga Anda.'}
        </p>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {daftarRuang.map((ruang) => (
            <button
              key={ruang.id}
              onClick={() => setRuangAktif(ruang)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition ${
                ruangAktif?.id === ruang.id
                  ? 'bg-white text-emerald-950 shadow'
                  : 'bg-emerald-900/70 text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              {ruang.tipe_grup === 'pusat' ? '🏛️ ' : '🌿 '}
              {ruang.nama_grup}
            </button>
          ))}
        </div>
      </div>

      {ruangAktif && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <div>
              <p className="font-bold text-slate-800">{ruangAktif.nama_grup}</p>
              <p className="text-[11px] text-slate-500">{ruangAktif.deskripsi}</p>
            </div>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>

          {ruangAktif.pesan_disematkan && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              <Pin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <span className="block text-[10px] font-extrabold uppercase text-amber-700">
                  Pengumuman Disematkan
                </span>
                <p className="mt-0.5 leading-snug">{ruangAktif.pesan_disematkan}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="min-h-[260px] max-h-[380px] space-y-2.5 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-100/70 p-3.5">
        {loading ? (
          <p className="py-10 text-center text-xs text-slate-400">Memuat ruang obrolan...</p>
        ) : daftarPesan.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Belum ada percakapan di grup ini. Mulai sapa keluarga di bawah!
          </div>
        ) : (
          daftarPesan.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-3 text-xs shadow-2xs ${
                msg.is_pengumuman
                  ? 'border border-amber-300 bg-amber-50 text-slate-800'
                  : 'border border-slate-200 bg-white text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-emerald-800">{msg.nama_pengirim}</span>
                <span className="text-[10px] text-slate-400">
                  {new Date(msg.created_at).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">
                {msg.isi_pesan}
              </p>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={kirimPesan}
        className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
      >
        <p className="text-[11px] text-slate-500">
          Mengirim sebagai: <strong className="text-emerald-800">{sesiPengguna?.nama}</strong>
        </p>

        <div className="flex items-end gap-2">
          <textarea
            rows="2"
            required
            placeholder="Tulis pesan silaturahmi atau info keluarga..."
            value={isiPesan}
            onChange={(e) => setIsiPesan(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow hover:bg-emerald-800"
            title="Kirim Pesan"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        {(isSuperAdmin || sesiPengguna?.peran === 'admin_cabang') && (
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
            <input
              type="checkbox"
              checked={isPengumuman}
              onChange={(e) => setIsPengumuman(e.target.checked)}
            />
            <PlusCircle className="h-3.5 w-3.5 text-amber-600" />
            Sematkan sebagai Pengumuman Penting di atas grup
          </label>
        )}
      </form>
    </div>
  )
}