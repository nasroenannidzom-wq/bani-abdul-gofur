import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  Megaphone,
  FileEdit,
  MapPin,
  Clock,
  Plus,
  CheckCircle2,
  Trash2,
} from 'lucide-react'

export default function HaulDanInfo({ sesiPengguna }) {
  const [tabAktif, setTabAktif] = useState('kalender')
  const [daftarAgenda, setDaftarAgenda] = useState([])
  const [daftarInfo, setDaftarInfo] = useState([])
  const [daftarPengajuan, setDaftarPengajuan] = useState([])
  const [daftarCabang, setDaftarCabang] = useState([])
  const [pesanSukses, setPesanSukses] = useState('')

  const [judulAgenda, setJudulAgenda] = useState('')
  const [tanggalMasehi, setTanggalMasehi] = useState('')
  const [tanggalHijriah, setTanggalHijriah] = useState('')
  const [waktuAcara, setWaktuAcara] = useState('')
  const [lokasiAcara, setLokasiAcara] = useState('')
  const [deskripsiAgenda, setDeskripsiAgenda] = useState('')

  const [kategoriInfo, setKategoriInfo] = useState('pengumuman')
  const [judulInfo, setJudulInfo] = useState('')
  const [isiKonten, setIsiKonten] = useState('')

  const [cabangPengaju, setCabangPengaju] = useState('')
  const [jenisPengajuan, setJenisPengajuan] = useState('tambah_anak')
  const [detailPengajuan, setDetailPengajuan] = useState('')

  const isAdmin =
    sesiPengguna?.peran === 'super_admin' || sesiPengguna?.peran === 'admin_cabang'

  useEffect(() => {
    muatSemuaData()
  }, [])

  async function muatSemuaData() {
    const { data: agenda } = await supabase
      .from('kalender_agenda')
      .select('*')
      .order('tanggal_masehi', { ascending: true })
    if (agenda) setDaftarAgenda(agenda)

    const { data: info } = await supabase
      .from('info_keluarga')
      .select('*')
      .order('created_at', { ascending: false })
    if (info) setDaftarInfo(info)

    const { data: cabang } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })
    if (cabang) setDaftarCabang(cabang)

    const { data: pengajuan } = await supabase
      .from('pengajuan_update_nasab')
      .select('*, cabang_keluarga(nama_cabang)')
      .order('created_at', { ascending: false })
    if (pengajuan) setDaftarPengajuan(pengajuan)
  }

  async function simpanAgenda(e) {
    e.preventDefault()
    const { error } = await supabase.from('kalender_agenda').insert([
      {
        judul_agenda: judulAgenda,
        jenis_agenda: 'haul_akbar',
        tanggal_masehi: tanggalMasehi,
        tanggal_hijriah: tanggalHijriah || null,
        waktu_acara: waktuAcara || null,
        lokasi_acara: lokasiAcara || null,
        deskripsi: deskripsiAgenda || null,
      },
    ])
    if (!error) {
      await supabase.from('notifikasi_keluarga').insert([
        {
          kategori: 'acara',
          judul: '📅 Jadwal Acara Keluarga Baru',
          pesan: `${judulAgenda} pada tanggal ${tanggalMasehi}${
            lokasiAcara ? ` di ${lokasiAcara}` : ''
          }.`,
          cabang_id: null,
          dibuat_oleh: sesiPengguna?.nama || 'Pengurus',
        },
      ])

      setPesanSukses('Jadwal acara berhasil ditambahkan!')
      setJudulAgenda('')
      setTanggalMasehi('')
      setTanggalHijriah('')
      setWaktuAcara('')
      setLokasiAcara('')
      setDeskripsiAgenda('')
      muatSemuaData()
    }
  }

  async function simpanInfo(e) {
    e.preventDefault()
    const { error } = await supabase.from('info_keluarga').insert([
      {
        kategori: kategoriInfo,
        judul: judulInfo,
        isi_konten: isiKonten,
      },
    ])
    if (!error) {
      await supabase.from('notifikasi_keluarga').insert([
        {
          kategori: kategoriInfo === 'kabar_duka' ? 'wafat' : 'acara',
          judul: `📢 ${judulInfo}`,
          pesan: isiKonten.slice(0, 120) + (isiKonten.length > 120 ? '...' : ''),
          cabang_id: null,
          dibuat_oleh: sesiPengguna?.nama || 'Pengurus',
        },
      ])

      setPesanSukses('Berita / informasi keluarga berhasil diterbitkan!')
      setJudulInfo('')
      setIsiKonten('')
      muatSemuaData()
    }
  }

  async function kirimPengajuan(e) {
    e.preventDefault()
    const { error } = await supabase.from('pengajuan_update_nasab').insert([
      {
        cabang_id: cabangPengaju || sesiPengguna?.cabang_id || null,
        jenis_pengajuan: jenisPengajuan,
        data_json: {
          pengirim: sesiPengguna?.nama || 'Anggota',
          rincian: detailPengajuan,
        },
        status: 'menunggu',
      },
    ])
    if (!error) {
      setPesanSukses('Pengajuan pembaruan data terkirim ke Admin Cabang!')
      setDetailPengajuan('')
      muatSemuaData()
    }
  }

  async function ubahStatusPengajuan(id, statusBaru) {
    await supabase.from('pengajuan_update_nasab').update({ status: statusBaru }).eq('id', id)
    muatSemuaData()
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <h1 className="text-lg font-bold">Kalender Haul, Info & Layanan</h1>
        <p className="mt-0.5 text-xs text-emerald-100">
          Jadwal acara keluarga besar, kabar berita, dan pengajuan pembaruan data nasab.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-emerald-950/70 p-1 text-xs font-semibold">
          <button
            onClick={() => setTabAktif('kalender')}
            className={`rounded-lg py-2 transition ${
              tabAktif === 'kalender' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Kalender Haul
          </button>
          <button
            onClick={() => setTabAktif('mading')}
            className={`rounded-lg py-2 transition ${
              tabAktif === 'mading' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Mading Info
          </button>
          <button
            onClick={() => setTabAktif('layanan')}
            className={`rounded-lg py-2 transition ${
              tabAktif === 'layanan' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Layanan Data
          </button>
        </div>
      </div>

      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{pesanSukses}</span>
        </div>
      )}

      {tabAktif === 'kalender' && (
        <div className="space-y-4">
          {isAdmin && (
            <form
              onSubmit={simpanAgenda}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <Plus className="h-4 w-4" />
                Tambah Jadwal Haul / Acara Keluarga
              </h2>
              <input
                type="text"
                required
                placeholder="Nama Acara (misal: Haul Akbar Bani Abdul Gofur ke-29)"
                value={judulAgenda}
                onChange={(e) => setJudulAgenda(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={tanggalMasehi}
                  onChange={(e) => setTanggalMasehi(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Tanggal Hijriah (misal: 15 Rajab)"
                  value={tanggalHijriah}
                  onChange={(e) => setTanggalHijriah(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Waktu (08.00 WIB - Selesai)"
                  value={waktuAcara}
                  onChange={(e) => setWaktuAcara(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Lokasi Acara"
                  value={lokasiAcara}
                  onChange={(e) => setLokasiAcara(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white"
              >
                Simpan Jadwal Acara
              </button>
            </form>
          )}

          <div className="space-y-3">
            {daftarAgenda.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      {item.tanggal_masehi} {item.tanggal_hijriah ? `• ${item.tanggal_hijriah}` : ''}
                    </span>
                    <h3 className="mt-1.5 text-sm font-extrabold text-slate-800">
                      {item.judul_agenda}
                    </h3>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={async () => {
                        await supabase.from('kalender_agenda').delete().eq('id', item.id)
                        muatSemuaData()
                      }}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  {item.waktu_acara && (
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      {item.waktu_acara}
                    </p>
                  )}
                  {item.lokasi_acara && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      {item.lokasi_acara}
                    </p>
                  )}
                  {item.deskripsi && <p className="pt-1 text-slate-500">{item.deskripsi}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tabAktif === 'mading' && (
        <div className="space-y-4">
          {isAdmin && (
            <form
              onSubmit={simpanInfo}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <Megaphone className="h-4 w-4" />
                Terbitkan Kabar / Pengumuman Keluarga
              </h2>
              <select
                value={kategoriInfo}
                onChange={(e) => setKategoriInfo(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="pengumuman">Pengumuman Umum</option>
                <option value="kabar_bahagia">Kabar Bahagia (Pernikahan / Kelahiran)</option>
                <option value="kabar_duka">Kabar Duka / Lelayu</option>
                <option value="sejarah_biografi">Sejarah & Biografi Leluhur</option>
              </select>
              <input
                type="text"
                required
                placeholder="Judul Informasi"
                value={judulInfo}
                onChange={(e) => setJudulInfo(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                rows="3"
                required
                placeholder="Tulis isi kabar keluarga secara lengkap..."
                value={isiKonten}
                onChange={(e) => setIsiKonten(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white"
              >
                Terbitkan ke Mading Keluarga
              </button>
            </form>
          )}

          <div className="space-y-3">
            {daftarInfo.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada berita atau pengumuman di mading keluarga.
              </p>
            ) : (
              daftarInfo.map((info) => (
                <div
                  key={info.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    {info.kategori.replace('_', ' ')}
                  </span>
                  <h3 className="mt-1.5 text-sm font-extrabold text-slate-800">{info.judul}</h3>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {info.isi_konten}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tabAktif === 'layanan' && (
        <div className="space-y-4">
          <form
            onSubmit={kirimPengajuan}
            className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <h2 className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <FileEdit className="h-4 w-4" />
              Ajukan Pembaruan Data Nasab / Biodata
            </h2>
            <p className="text-[11px] text-slate-500">
              Gunakan formulir ini untuk melaporkan kelahiran anak, pernikahan menantu baru, pindah domisili, atau kabar wafat agar diperbarui oleh Admin Cabang.
            </p>
            <select
              value={cabangPengaju}
              onChange={(e) => setCabangPengaju(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">-- Pilih Jalur Putra / Putri Anda --</option>
              {daftarCabang.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama_cabang}
                </option>
              ))}
            </select>
            <select
              value={jenisPengajuan}
              onChange={(e) => setJenisPengajuan(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="tambah_anak">Tambah Data Anak / Cucu Baru</option>
              <option value="tambah_menantu">Tambah Data Menantu & Silsilahnya</option>
              <option value="update_profil">Perbarui Pendidikan / Pekerjaan / Domisili</option>
              <option value="lapor_wafat">Laporan Anggota Wafat (Untuk Daftar Arwah)</option>
            </select>
            <textarea
              rows="3"
              required
              placeholder="Tuliskan rincian lengkap (Nama, bin/binti, tahun lahir/wafat, kota domisili, dll)..."
              value={detailPengajuan}
              onChange={(e) => setDetailPengajuan(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white"
            >
              Kirim Pengajuan ke Admin
            </button>
          </form>

          {isAdmin && daftarPengajuan.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold uppercase text-slate-500">
                Daftar Pengajuan Masuk ({daftarPengajuan.length})
              </h3>
              {daftarPengajuan.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-800">
                      {p.jenis_pengajuan.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{p.data_json?.rincian}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Oleh: {p.data_json?.pengirim} ({p.cabang_keluarga?.nama_cabang || 'Pusat'})
                  </p>
                  {p.status === 'menunggu' && (
                    <button
                      onClick={() => ubahStatusPengajuan(p.id, 'disetujui')}
                      className="mt-2 rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Tandai Selesai Diproses
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
