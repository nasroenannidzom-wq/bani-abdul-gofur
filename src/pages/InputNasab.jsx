import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  UserPlus,
  FolderPlus,
  CheckCircle2,
  ShieldCheck,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'

export default function InputNasab({ sesiPengguna }) {
  const [daftarCabang, setDaftarCabang] = useState([])
  const [daftarAnggota, setDaftarAnggota] = useState([])
  const [modeForm, setModeForm] = useState('anggota')
  const [pesanSukses, setPesanSukses] = useState('')
  const [loading, setLoading] = useState(false)

  const [idEdit, setIdEdit] = useState(null)

  const [urutanAnak, setUrutanAnak] = useState(1)
  const [namaCabang, setNamaCabang] = useState('')
  const [jenisJalur, setJenisJalur] = useState('putra')

  const [kelompokNasab, setKelompokNasab] = useState('induk_abdul_gofur')
  const [arahSilsilah, setArahSilsilah] = useState('dzurriyyah_bawah')
  const [cabangId, setCabangId] = useState('')
  const [ayahId, setAyahId] = useState('')
  const [pasanganId, setPasanganId] = useState('')
  const [generasiKe, setGenerasiKe] = useState(1)
  const [gelarDepan, setGelarDepan] = useState('')
  const [namaLengkap, setNamaLengkap] = useState('')
  const [gelarBelakang, setGelarBelakang] = useState('')
  const [jenisKelamin, setJenisKelamin] = useState('L')
  const [statusHidup, setStatusHidup] = useState('hidup')
  const [tahunLahir, setTahunLahir] = useState('')
  const [tahunWafat, setTahunWafat] = useState('')
  const [lokasiMakam, setLokasiMakam] = useState('')
  const [pendidikan, setPendidikan] = useState('')
  const [pekerjaan, setPekerjaan] = useState('')
  const [domisiliKota, setDomisiliKota] = useState('')
  const [noWhatsapp, setNoWhatsapp] = useState('')
  const [ikutArwahPusat, setIkutArwahPusat] = useState(true)

  useEffect(() => {
    muatReferensi()
  }, [])

  async function muatReferensi() {
    const { data: cabang } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })
    if (cabang) setDaftarCabang(cabang)

    const { data: anggota } = await supabase
      .from('anggota_nasab')
      .select('*')
      .order('generasi_ke', { ascending: true })
      .order('nama_lengkap', { ascending: true })
    if (anggota) setDaftarAnggota(anggota)
  }

  function resetFormAnggota() {
    setIdEdit(null)
    setKelompokNasab('induk_abdul_gofur')
    setArahSilsilah('dzurriyyah_bawah')
    setCabangId('')
    setAyahId('')
    setPasanganId('')
    setGenerasiKe(1)
    setGelarDepan('')
    setNamaLengkap('')
    setGelarBelakang('')
    setJenisKelamin('L')
    setStatusHidup('hidup')
    setTahunLahir('')
    setTahunWafat('')
    setLokasiMakam('')
    setPendidikan('')
    setPekerjaan('')
    setDomisiliKota('')
    setNoWhatsapp('')
    setIkutArwahPusat(true)
  }

  function mulaiEditAnggota(orang) {
    setIdEdit(orang.id)
    setKelompokNasab(orang.kelompok_nasab || 'induk_abdul_gofur')
    setArahSilsilah(orang.arah_silsilah || 'dzurriyyah_bawah')
    setCabangId(orang.cabang_id || '')
    setAyahId(orang.ayah_id || '')
    setPasanganId(orang.pasangan_id || '')
    setGenerasiKe(orang.generasi_ke ?? 1)
    setGelarDepan(orang.gelar_depan || '')
    setNamaLengkap(orang.nama_lengkap || '')
    setGelarBelakang(orang.gelar_belakang || '')
    setJenisKelamin(orang.jenis_kelamin || 'L')
    setStatusHidup(orang.status_hidup || 'hidup')
    setTahunLahir(orang.tahun_lahir || '')
    setTahunWafat(orang.tahun_wafat || '')
    setLokasiMakam(orang.lokasi_makam || '')
    setPendidikan(orang.pendidikan || '')
    setPekerjaan(orang.pekerjaan || '')
    setDomisiliKota(orang.domisili_kota || '')
    setNoWhatsapp(orang.no_whatsapp || '')
    setIkutArwahPusat(orang.ikut_arwah_pusat ?? true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function hapusAnggota(orang) {
    const konfirmasi = window.confirm(
      `Yakin ingin menghapus data "${orang.nama_lengkap}" dari Pohon Nasab?`
    )
    if (!konfirmasi) return

    const { error } = await supabase.from('anggota_nasab').delete().eq('id', orang.id)
    if (error) {
      alert('Gagal menghapus: ' + error.message)
    } else {
      setPesanSukses(`Data "${orang.nama_lengkap}" berhasil dihapus.`)
      if (idEdit === orang.id) resetFormAnggota()
      muatReferensi()
    }
  }

  async function simpanCabang(e) {
    e.preventDefault()
    setLoading(true)
    setPesanSukses('')

    const { error } = await supabase.from('cabang_keluarga').insert([
      {
        urutan_anak: Number(urutanAnak),
        nama_cabang: namaCabang,
        jenis_jalur: jenisJalur,
      },
    ])

    setLoading(false)
    if (error) {
      alert('Gagal menyimpan cabang: ' + error.message)
    } else {
      setPesanSukses(`Cabang "${namaCabang}" berhasil ditambahkan!`)
      setNamaCabang('')
      setUrutanAnak((prev) => Number(prev) + 1)
      muatReferensi()
    }
  }

  async function hapusCabang(cabang) {
    const konfirmasi = window.confirm(`Hapus cabang "${cabang.nama_cabang}"?`)
    if (!konfirmasi) return

    const { error } = await supabase.from('cabang_keluarga').delete().eq('id', cabang.id)
    if (error) {
      alert('Gagal menghapus cabang: ' + error.message)
    } else {
      setPesanSukses(`Cabang "${cabang.nama_cabang}" dihapus.`)
      muatReferensi()
    }
  }

  async function simpanAnggota(e) {
    e.preventDefault()
    setLoading(true)
    setPesanSukses('')

    const payload = {
      kelompok_nasab: kelompokNasab,
      arah_silsilah: kelompokNasab === 'jalur_menantu' ? 'leluhur_menantu' : arahSilsilah,
      cabang_id: cabangId || null,
      ayah_id: ayahId || null,
      pasangan_id: pasanganId || null,
      generasi_ke: Number(generasiKe),
      gelar_depan: gelarDepan || null,
      nama_lengkap: namaLengkap,
      gelar_belakang: gelarBelakang || null,
      jenis_kelamin: jenisKelamin,
      status_hidup: statusHidup,
      tahun_lahir: tahunLahir ? Number(tahunLahir) : null,
      tahun_wafat: statusHidup === 'wafat' && tahunWafat ? Number(tahunWafat) : null,
      lokasi_makam: statusHidup === 'wafat' ? lokasiMakam || null : null,
      pendidikan: pendidikan || null,
      pekerjaan: pekerjaan || null,
      domisili_kota: domisiliKota || null,
      no_whatsapp: noWhatsapp || null,
      ikut_arwah_pusat: ikutArwahPusat,
    }

    const namaLengkapGelar = [gelarDepan, namaLengkap].filter(Boolean).join(' ')
    const dataSebelumnya = idEdit ? daftarAnggota.find((a) => a.id === idEdit) : null

    let error
    if (idEdit) {
      const res = await supabase.from('anggota_nasab').update(payload).eq('id', idEdit)
      error = res.error
    } else {
      const res = await supabase.from('anggota_nasab').insert([payload])
      error = res.error
    }

    setLoading(false)
    if (error) {
      alert('Gagal menyimpan data nasab: ' + error.message)
    } else {
      // Pemicu Notifikasi Otomatis (Anggota Baru / Kabar Wafat)
      const baruWafat =
        statusHidup === 'wafat' && (!dataSebelumnya || dataSebelumnya.status_hidup !== 'wafat')

      if (baruWafat) {
        await supabase.from('notifikasi_keluarga').insert([
          {
            kategori: 'wafat',
            judul: '🤲 Kabar Duka / Pembaruan Daftar Arwah',
            pesan: `Inna lillahi wa inna ilaihi raji'un. ${
              jenisKelamin === 'L' ? 'Alm.' : 'Almh.'
            } ${namaLengkapGelar} telah tercatat wafat${
              tahunWafat ? ` (${tahunWafat})` : ''
            } dan masuk ke daftar arwah tahlil keluarga.`,
            cabang_id: null,
            dibuat_oleh: sesiPengguna?.nama || 'Admin',
          },
        ])
      } else if (!idEdit) {
        await supabase.from('notifikasi_keluarga').insert([
          {
            kategori: 'anggota_baru',
            judul: '🌳 Anggota Silsilah Baru Ditambahkan',
            pesan: `${namaLengkapGelar} telah ditambahkan ke dalam Pohon Nasab Bani Abdul Gofur oleh ${
              sesiPengguna?.nama || 'Admin'
            }.`,
            cabang_id: null,
            dibuat_oleh: sesiPengguna?.nama || 'Admin',
          },
        ])
      }

      setPesanSukses(
        idEdit
          ? `Perubahan data "${namaLengkap}" berhasil disimpan!`
          : `Data "${namaLengkap}" berhasil masuk ke Pohon Nasab!`
      )
      resetFormAnggota()
      muatReferensi()
    }
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-300" />
          <h1 className="text-lg font-bold">Panel Input, Edit & Hapus Nasab</h1>
        </div>
        <p className="mt-0.5 text-xs text-emerald-100">
          Kelola cabang jalur Putra/Putri, silsilah induk, jalur menantu, serta perbarui biodata.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-emerald-950/70 p-1 text-xs font-semibold">
          <button
            onClick={() => setModeForm('anggota')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              modeForm === 'anggota' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Data Anggota & Menantu
          </button>
          <button
            onClick={() => setModeForm('cabang')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              modeForm === 'cabang' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Kelola Jalur Putra/Putri
          </button>
        </div>
      </div>

      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{pesanSukses}</span>
        </div>
      )}

      {modeForm === 'cabang' && (
        <div className="space-y-4">
          <form
            onSubmit={simpanCabang}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h2 className="text-sm font-bold text-slate-800">
              Tambah Jalur Cabang (Putra / Putri Abdul Gofur)
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Urutan Anak Ke-</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={urutanAnak}
                  onChange={(e) => setUrutanAnak(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Jenis Jalur</label>
                <select
                  value={jenisJalur}
                  onChange={(e) => setJenisJalur(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="putra">Jalur Putra</option>
                  <option value="putri">Jalur Putri</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Nama Cabang Keluarga</label>
              <input
                type="text"
                required
                placeholder="Contoh: Jalur Putra Ke-1 (KH. Ahmad)"
                value={namaCabang}
                onChange={(e) => setNamaCabang(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800"
            >
              {loading ? 'Menyimpan...' : 'Simpan Jalur Cabang'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Daftar Cabang Putra & Putri ({daftarCabang.length})
            </h3>
            <div className="mt-2 space-y-2">
              {daftarCabang.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada jalur cabang dibuat.</p>
              ) : (
                daftarCabang.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-800">
                        #{c.urutan_anak} — {c.nama_cabang}
                      </span>
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.jenis_jalur === 'putra'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.jenis_jalur === 'putra' ? 'Putra' : 'Putri'}
                      </span>
                    </div>
                    <button
                      onClick={() => hapusCabang(c)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Hapus Cabang"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {modeForm === 'anggota' && (
        <div className="space-y-4">
          <form
            onSubmit={simpanAnggota}
            className={`space-y-3 rounded-2xl border p-4 shadow-sm ${
              idEdit ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                {idEdit ? `Edit Biodata: ${namaLengkap}` : 'Tambah Data Silsilah Baru'}
              </h2>
              {idEdit && (
                <button
                  type="button"
                  onClick={resetFormAnggota}
                  className="flex items-center gap-1 rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Batal Edit
                </button>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Kelompok Pohon Nasab</label>
              <select
                value={kelompokNasab}
                onChange={(e) => setKelompokNasab(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-emerald-50/50 px-3 py-2 text-sm font-semibold text-emerald-900"
              >
                <option value="induk_abdul_gofur">
                  Pohon Induk Bani Abdul Gofur (Atas & Dzurriyyah)
                </option>
                <option value="jalur_menantu">
                  Kolom Terpisah — Jalur Menantu / Silsilah Besan
                </option>
              </select>
            </div>

            {kelompokNasab === 'induk_abdul_gofur' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Arah Silsilah</label>
                  <select
                    value={arahSilsilah}
                    onChange={(e) => {
                      setArahSilsilah(e.target.value)
                      if (e.target.value === 'leluhur_atas') setGenerasiKe(-1)
                      if (e.target.value === 'dzurriyyah_bawah') setGenerasiKe(1)
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="dzurriyyah_bawah">Dzurriyyah Ke Bawah</option>
                    <option value="leluhur_atas">Nasab Ke Atas (Leluhur)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Tingkat Generasi</label>
                  <input
                    type="number"
                    value={generasiKe}
                    onChange={(e) => setGenerasiKe(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Cabang Keluarga (Jalur Putra/Putri)
              </label>
              <select
                value={cabangId}
                onChange={(e) => setCabangId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Pilih Jalur Cabang (Opsional) --</option>
                {daftarCabang.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama_cabang}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Nama Ayah (Untuk otomatis bin/binti)
                </label>
                <select
                  value={ayahId}
                  onChange={(e) => setAyahId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">-- Pilih Nama Ayah di Database --</option>
                  {daftarAnggota
                    .filter((a) => a.id !== idEdit)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {[a.gelar_depan, a.nama_lengkap].filter(Boolean).join(' ')} (G{a.generasi_ke})
                      </option>
                    ))}
                </select>
              </div>

              {kelompokNasab === 'jalur_menantu' && (
                <div>
                  <label className="text-xs font-semibold text-amber-700">
                    Menikah Dengan (Dzurriyyah Bani Abdul Gofur)
                  </label>
                  <select
                    value={pasanganId}
                    onChange={(e) => setPasanganId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 py-2 text-xs"
                  >
                    <option value="">-- Pilih Pasangan di Bani Abdul Gofur --</option>
                    {daftarAnggota
                      .filter((a) => a.kelompok_nasab === 'induk_abdul_gofur' && a.id !== idEdit)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {[a.gelar_depan, a.nama_lengkap].filter(Boolean).join(' ')}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Gelar Depan</label>
                <input
                  type="text"
                  placeholder="KH. / H. / Nyai"
                  value={gelarDepan}
                  onChange={(e) => setGelarDepan(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-600">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  placeholder="Nama lengkap tanpa bin/binti"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Jenis Kelamin</label>
                <select
                  value={jenisKelamin}
                  onChange={(e) => setJenisKelamin(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Status</label>
                <select
                  value={statusHidup}
                  onChange={(e) => setStatusHidup(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="hidup">Masih Hidup (Putih-Hijau)</option>
                  <option value="wafat">Sudah Wafat (Putih Abu-Abu)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Tahun Lahir</label>
                <input
                  type="number"
                  placeholder="Contoh: 1975"
                  value={tahunLahir}
                  onChange={(e) => setTahunLahir(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {statusHidup === 'wafat' && (
                <div>
                  <label className="text-xs font-semibold text-slate-600">Tahun Wafat</label>
                  <input
                    type="number"
                    placeholder="Contoh: 2020"
                    value={tahunWafat}
                    onChange={(e) => setTahunWafat(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            {statusHidup === 'wafat' && (
              <div className="space-y-2 rounded-xl bg-slate-100 p-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Lokasi Makam</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pemakaman Keluarga..."
                    value={lokasiMakam}
                    onChange={(e) => setLokasiMakam(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={ikutArwahPusat}
                    onChange={(e) => setIkutArwahPusat(e.target.checked)}
                  />
                  Tampilkan otomatis di Daftar Arwah Yasin & Tahlil Pusat
                </label>
              </div>
            )}

            <div className="border-t pt-3">
              <p className="mb-2 text-xs font-bold text-emerald-800">
                Biodata Terpisah (Tampil saat kartu nama diklik)
              </p>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Pendidikan terakhir / Pesantren"
                  value={pendidikan}
                  onChange={(e) => setPendidikan(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Pekerjaan / Profesi saat ini"
                  value={pekerjaan}
                  onChange={(e) => setPekerjaan(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Kota Domisili"
                    value={domisiliKota}
                    onChange={(e) => setDomisiliKota(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="No. WhatsApp (08...)"
                    value={noWhatsapp}
                    onChange={(e) => setNoWhatsapp(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full rounded-xl py-3 text-sm font-bold text-white shadow-md ${
                idEdit ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-700 hover:bg-emerald-800'
              }`}
            >
              {loading
                ? 'Menyimpan...'
                : idEdit
                ? 'Simpan Perubahan Data'
                : 'Simpan ke Pohon Nasab'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Kelola Data Anggota Terdaftar ({daftarAnggota.length})
            </h3>
            <div className="mt-2.5 space-y-2">
              {daftarAnggota.map((orang) => (
                <div
                  key={orang.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800">
                      {[orang.gelar_depan, orang.nama_lengkap].filter(Boolean).join(' ')}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {orang.kelompok_nasab === 'jalur_menantu'
                        ? 'Jalur Menantu'
                        : `Generasi ${orang.generasi_ke}`}{' '}
                      • {orang.status_hidup === 'wafat' ? 'Wafat' : 'Hidup'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => mulaiEditAnggota(orang)}
                      className="flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 font-semibold text-amber-800 hover:bg-amber-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => hapusAnggota(orang)}
                      className="rounded-lg bg-rose-100 p-1.5 text-rose-700 hover:bg-rose-200"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
