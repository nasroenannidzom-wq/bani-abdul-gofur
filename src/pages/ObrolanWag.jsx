import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  MessageCircle,
  Send,
  Pin,
  Video,
  PlusCircle,
  Lock,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'

export default function ObrolanWag({ sesiPengguna }) {
  const [daftarRuang, setDaftarRuang] = useState([])
  const [ruangAktif, setRuangAktif] = useState(null)
  const [daftarPesan, setDaftarPesan] = useState([])
  const [isiPesan, setIsiPesan] = useState('')
  const [isPengumuman, setIsPengumuman] = useState(false)
  const [pesanEditId, setPesanEditId] = useState(null)
  const [loading, setLoading] = useState(true)

  const bawahChatRef = useRef(null)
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
    if (data) {
      setDaftarPesan(data)
      setTimeout(() => bawahChatRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
  }

  function formatLabelHari(tanggalStr) {
    const tgl = new Date(tanggalStr)
    const hariIni = new Date()
    const kemarin = new Date()
    kemarin.setDate(hariIni.getDate() - 1)

    if (tgl.toDateString() === hariIni.toDateString()) return 'Hari Ini'
    if (tgl.toDateString() === kemarin.toDateString()) return 'Kemarin'
    return tgl.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  async function kirimPesan(e) {
    e.preventDefault()
    if (!isiPesan.trim() || !ruangAktif) return

    const nama = sesiPengguna?.nama || 'Anggota Keluarga'

    if (pesanEditId) {
      // Mode Edit Pesan
      const { error } = await supabase
        .from('pesan_obrolan')
        .update({ isi_pesan: isiPesan.trim(), diedit: true })
        .eq('id', pesanEditId)

      if (!error) {
        setPesanEditId(null)
        setIsiPesan('')
        muatPesan(ruangAktif.id)
      }
      return
    }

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
      // Catat Notifikasi Obrolan Baru
      await supabase.from('notifikasi_keluarga').insert([
        {
          kategori: 'obrolan',
          judul: `💬 Pesan Baru di ${ruangAktif.nama_grup}`,
          pesan: `${nama}: "${isiPesan.trim().slice(0, 80)}${
            isiPesan.trim().length > 80 ? '...' : ''
          }"`,
          cabang_id: ruangAktif.tipe_grup === 'pusat' ? null : ruangAktif.cabang_id,
          dibuat_oleh: nama,
        },
      ])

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

  async function mulaiVideoCall() {
    if (!ruangAktif) return
    const nama = sesiPengguna?.nama || 'Anggota'
    const slugRuang = `BaniAbdulGofur-${ruangAktif.id.slice(0, 8)}`
    const linkVc = `https://meet.jit.si/${slugRuang}`

    const teksUndangan = `📹 UNDANGAN VIDEO CALL GRUP\n${nama} memulai panggilan video bersama di ${ruangAktif.nama_grup}.\nKetuk tautan ini untuk bergabung:\n${linkVc}`

    await supabase.from('pesan_obrolan').insert([
      {
        ruang_id: ruangAktif.id,
        nama_pengirim: nama,
        isi_pesan: teksUndangan,
        is_pengumuman: false,
      },
    ])

    await supabase.from('notifikasi_keluarga').insert([
      {
        kategori: 'obrolan',
        judul: `📹 Video Call di ${ruangAktif.nama_grup}`,
        pesan: `${nama} memulai Video Call keluarga. Buka menu Obrolan untuk bergabung.`,
        cabang_id: ruangAktif.tipe_grup === 'pusat' ? null : ruangAktif.cabang_id,
        dibuat_oleh: nama,
      },
    ])

    muatPesan(ruangAktif.id)
    window.open(linkVc, '_blank', 'noopener,noreferrer')
  }

  async function hapusPesan(id) {
    if (!window.confirm('Hapus pesan ini untuk semua anggota grup?')) return
    await supabase.from('pesan_obrolan').delete().eq('id', id)
    muatPesan(ruangAktif.id)
  }

  return (
    <div className="space-y-3 pb-6">
      {/* Header Grup */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-300" />
            <h1 className="text-lg font-bold">Forum WAG Keluarga</h1>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-900/90 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
            <Lock className="h-3 w-3" />
            {isSuperAdmin ? 'Semua Grup' : 'Privat Jalur'}
          </span>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {daftarRuang.map((ruang) => (
            <button
              key={ruang.id}
              onClick={() => {
                setRuangAktif(ruang)
                setPesanEditId(null)
                setIsiPesan('')
              }}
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

      {/* Info Ruang + Tombol Video Call (VC) */}
      {ruangAktif && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-2xs">
            <div className="min-w-0 pr-2">
              <p className="truncate font-bold text-slate-800">{ruangAktif.nama_grup}</p>
              <p className="truncate text-[11px] text-slate-500">{ruangAktif.deskripsi}</p>
            </div>
            <button
              onClick={mulaiVideoCall}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-[11px] font-bold text-white shadow hover:bg-emerald-800 active:scale-95"
              title="Mulai Video Call Grup"
            >
              <Video className="h-3.5 w-3.5" />
              <span>VC Grup</span>
            </button>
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

      {/* Area Chat Ala WhatsApp dengan Pembatas Tanggal */}
      <div className="min-h-[280px] max-h-[400px] space-y-2.5 overflow-y-auto rounded-2xl border border-slate-200 bg-[#efeae2] p-3.5">
        {loading ? (
          <p className="py-10 text-center text-xs text-slate-500">Memuat ruang obrolan...</p>
        ) : daftarPesan.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Belum ada percakapan di grup ini. Mulai sapa keluarga di bawah!
          </div>
        ) : (
          daftarPesan.map((msg, idx) => {
            const labelHariIni = formatLabelHari(msg.created_at)
            const labelHariSebelumnya =
              idx > 0 ? formatLabelHari(daftarPesan[idx - 1].created_at) : null
            const tampilkanTanggal = labelHariIni !== labelHariSebelumnya

            const pesanSaya = msg.nama_pengirim === sesiPengguna?.nama
            const bolehHapus = pesanSaya || isSuperAdmin
            const mengandungLinkVc = msg.isi_pesan.includes('https://meet.jit.si/')

            return (
              <div key={msg.id} className="space-y-2">
                {tampilkanTanggal && (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-lg bg-white/90 px-3 py-1 text-[10px] font-bold text-slate-600 shadow-2xs">
                      {labelHariIni}
                    </span>
                  </div>
                )}

                <div className={`flex ${pesanSaya ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-2xs ${
                      msg.is_pengumuman
                        ? 'border border-amber-300 bg-amber-50 text-slate-800'
                        : pesanSaya
                        ? 'rounded-tr-none bg-[#d9fdd3] text-slate-800'
                        : 'rounded-tl-none bg-white text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-extrabold text-emerald-800">
                        {pesanSaya ? 'Anda' : msg.nama_pengirim}
                      </span>

                      {(pesanSaya || bolehHapus) && (
                        <div className="flex items-center gap-1.5">
                          {pesanSaya && !mengandungLinkVc && (
                            <button
                              onClick={() => {
                                setPesanEditId(msg.id)
                                setIsiPesan(msg.isi_pesan)
                              }}
                              className="text-slate-400 hover:text-amber-700"
                              title="Edit Pesan"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                          {bolehHapus && (
                            <button
                              onClick={() => hapusPesan(msg.id)}
                              className="text-slate-400 hover:text-rose-600"
                              title="Hapus Pesan"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="mt-1 whitespace-pre-line break-words leading-relaxed text-slate-800">
                      {msg.isi_pesan}
                    </p>

                    {mengandungLinkVc && (
                      <a
                        href={msg.isi_pesan.match(/https:\/\/meet\.jit\.si\/\S+/)?.[0]}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Gabung Video Call Sekarang
                      </a>
                    )}

                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                      {msg.diedit && <span className="italic">diedit •</span>}
                      <span>
                        {new Date(msg.created_at).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={bawahChatRef} />
      </div>

      {/* Kotak Ketik Pesan */}
      <form
        onSubmit={kirimPesan}
        className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
      >
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {pesanEditId ? (
              <strong className="text-amber-700">Sedang mengedit pesan...</strong>
            ) : (
              <>
                Mengirim sebagai: <strong className="text-emerald-800">{sesiPengguna?.nama}</strong>
              </>
            )}
          </span>
          {pesanEditId && (
            <button
              type="button"
              onClick={() => {
                setPesanEditId(null)
                setIsiPesan('')
              }}
              className="flex items-center gap-0.5 font-bold text-rose-600"
            >
              <X className="h-3 w-3" /> Batal
            </button>
          )}
        </div>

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
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow ${
              pesanEditId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
            title={pesanEditId ? 'Simpan Edit' : 'Kirim Pesan'}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        {!pesanEditId && (isSuperAdmin || sesiPengguna?.peran === 'admin_cabang') && (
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
