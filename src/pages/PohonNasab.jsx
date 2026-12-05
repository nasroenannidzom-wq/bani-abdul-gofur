import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { toPng } from 'html-to-image'
import {
  Users,
  MapPin,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Search,
  Phone,
  GitFork,
  ArrowLeft,
  Download,
  LayoutList,
  Network,
  Heart,
  X,
} from 'lucide-react'

export default function PohonNasab() {
  const [anggota, setAnggota] = useState([])
  const [tabAktif, setTabAktif] = useState('induk') // 'induk' | 'menantu'
  const [modeTampilan, setModeTampilan] = useState('bagan') // 'bagan' | 'daftar'
  const [kataKunci, setKataKunci] = useState('')
  const [profilTerpilih, setProfilTerpilih] = useState(null)
  const [menantuFokus, setMenantuFokus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sedangUnduh, setSedangUnduh] = useState(false)

  const baganRef = useRef(null)

  useEffect(() => {
    ambilDataNasab()
  }, [])

  async function ambilDataNasab() {
    setLoading(true)
    const { data, error } = await supabase
      .from('anggota_nasab')
      .select('*, cabang_keluarga(nama_cabang, jenis_jalur)')
      .order('generasi_ke', { ascending: true })
      .order('urutan_dalam_keluarga', { ascending: true })

    if (!error && data) setAnggota(data)
    setLoading(false)
  }

  async function unduhBaganPng() {
    if (!baganRef.current) return
    try {
      setSedangUnduh(true)
      const dataUrl = await toPng(baganRef.current, {
        cacheBust: true,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      })
      const link = document.createElement('a')
      link.download = `Silsilah-Bani-Abdul-Gofur-${tabAktif}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      alert('Gagal mengunduh gambar bagan: ' + err.message)
    } finally {
      setSedangUnduh(false)
    }
  }

  function cariPasangan(orangId) {
    return anggota.filter((item) => item.pasangan_id === orangId)
  }

  function cariAnak(ayahId) {
    return anggota.filter(
      (item) => item.ayah_id === ayahId && item.kelompok_nasab === 'induk_abdul_gofur'
    )
  }

  function cariNamaById(id) {
    const ketemu = anggota.find((item) => item.id === id)
    if (!ketemu) return '-'
    return [ketemu.gelar_depan, ketemu.nama_lengkap, ketemu.gelar_belakang].filter(Boolean).join(' ')
  }

  const dataInduk = anggota.filter((item) => {
    if (item.kelompok_nasab !== 'induk_abdul_gofur') return false
    if (kataKunci.trim() !== '') {
      const q = kataKunci.toLowerCase()
      return (
        item.nama_lengkap.toLowerCase().includes(q) ||
        (item.domisili_kota || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  const dataMenantu = anggota.filter((item) => {
    if (item.kelompok_nasab !== 'jalur_menantu') return false
    if (menantuFokus) {
      return (
        item.id === menantuFokus.id ||
        item.id === menantuFokus.ayah_id ||
        item.id === menantuFokus.ibu_id
      )
    }
    if (kataKunci.trim() !== '') {
      return item.nama_lengkap.toLowerCase().includes(kataKunci.toLowerCase())
    }
    return true
  })

  const daftarIdInduk = new Set(dataInduk.map((a) => a.id))
  const akarPohon = dataInduk.filter((a) => !a.ayah_id || !daftarIdInduk.has(a.ayah_id))

  // Komponen Kotak Nama Ringkas (Tanpa Foto)
  function KotakNama({ orang, adalahPasangan = false }) {
    const isWafat = orang.status_hidup === 'wafat'
    const namaTampil = [orang.gelar_depan, orang.nama_lengkap, orang.gelar_belakang]
      .filter(Boolean)
      .join(' ')

    let gayaKotak = 'border-emerald-500 bg-white text-slate-800 hover:border-emerald-700'
    if (isWafat) {
      gayaKotak =
        'border-slate-300 bg-gradient-to-b from-white to-slate-200/90 text-slate-600'
    } else if (adalahPasangan) {
      gayaKotak = 'border-amber-400 bg-amber-50/70 text-slate-800 hover:border-amber-600'
    }

    return (
      <div
        onClick={() => setProfilTerpilih(orang)}
        className={`min-w-[125px] max-w-[160px] cursor-pointer rounded-xl border-2 px-3 py-2 text-center shadow-xs transition active:scale-95 ${gayaKotak}`}
      >
        <p className="text-xs font-bold leading-snug">
          {isWafat ? (orang.jenis_kelamin === 'L' ? 'Alm. ' : 'Almh. ') : ''}
          {namaTampil}
        </p>

        {orang.cabang_keluarga?.nama_cabang && !adalahPasangan && (
          <span className="mt-1 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
            {orang.cabang_keluarga.nama_cabang}
          </span>
        )}

        {isWafat && (
          <span className="mt-0.5 block text-[10px] font-medium text-slate-500">
            {orang.tahun_wafat ? `Wafat ${orang.tahun_wafat}` : 'Wafat'}
          </span>
        )}
      </div>
    )
  }

  // Komponen Rekursif Cabang Pohon Silsilah (Garis Bercabang)
  function CabangPohon({ orang }) {
    const pasanganList = cariPasangan(orang.id)
    const anakList = cariAnak(orang.id)

    return (
      <div className="flex flex-col items-center">
        {/* Baris Orang Tua & Pasangan */}
        <div className="flex items-center justify-center gap-1">
          <KotakNama orang={orang} />

          {pasanganList.map((pasangan) => (
            <div key={pasangan.id} className="flex items-center gap-1">
              <div className="flex items-center">
                <div className="h-0.5 w-2.5 bg-slate-400"></div>
                <div className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 bg-white text-rose-500">
                  <Heart className="h-2.5 w-2.5 fill-current" />
                </div>
                <div className="h-0.5 w-2.5 bg-slate-400"></div>
              </div>
              <KotakNama orang={pasangan} adalahPasangan={true} />
            </div>
          ))}
        </div>

        {/* Garis Vertikal & Percabangan ke Anak-Anak */}
        {anakList.length > 0 && (
          <div className="flex flex-col items-center">
            <div className="h-5 w-0.5 bg-slate-400"></div>

            <div className="relative flex items-start justify-center gap-4 pt-4">
              {anakList.length > 1 && (
                <div
                  className="absolute top-0 h-0.5 bg-slate-400"
                  style={{
                    left: `${100 / (anakList.length * 2)}%`,
                    right: `${100 / (anakList.length * 2)}%`,
                  }}
                ></div>
              )}

              {anakList.map((anak) => (
                <div key={anak.id} className="relative flex flex-col items-center">
                  <div className="absolute -top-4 h-4 w-0.5 bg-slate-400"></div>
                  <CabangPohon orang={anak} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Pengelompokan Mode Daftar Kartu
  const daftarTampil = tabAktif === 'induk' ? dataInduk : dataMenantu
  const kelompokGenerasi = daftarTampil.reduce((acc, orang) => {
    const gen = orang.generasi_ke
    if (!acc[gen]) acc[gen] = []
    acc[gen].push(orang)
    return acc
  }, {})
  const daftarGenerasiUrut = Object.keys(kelompokGenerasi)
    .map(Number)
    .sort((a, b) => a - b)

  return (
    <div className="space-y-4 pb-24">
      {/* Header Utama & Pemisah Tab Induk vs Menantu */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <h1 className="text-lg font-bold tracking-tight">Pohon Nasab Bani Abdul Gofur</h1>
        <p className="mt-0.5 text-xs text-emerald-100">
          Ketuk nama untuk melihat biodata lengkap, profesi, domisili & silsilah.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-emerald-950/70 p-1 text-xs font-semibold">
          <button
            onClick={() => {
              setTabAktif('induk')
              setMenantuFokus(null)
            }}
            className={`rounded-lg py-2 transition ${
              tabAktif === 'induk' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Pohon Induk Abdul Gofur
          </button>
          <button
            onClick={() => setTabAktif('menantu')}
            className={`rounded-lg py-2 transition ${
              tabAktif === 'menantu' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Nasab Jalur Menantu
          </button>
        </div>
      </div>

      {/* Baris Kontrol: Mode Bagan Pohon vs Daftar Kartu + Tombol Download PNG */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
        <div className="flex gap-1">
          <button
            onClick={() => setModeTampilan('bagan')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              modeTampilan === 'bagan'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Bagan Pohon
          </button>
          <button
            onClick={() => setModeTampilan('daftar')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              modeTampilan === 'daftar'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" />
            Daftar Kartu
          </button>
        </div>

        <button
          onClick={unduhBaganPng}
          disabled={sedangUnduh}
          className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700"
        >
          <Download className="h-3.5 w-3.5" />
          {sedangUnduh ? 'Mengunduh...' : 'Download Bagan'}
        </button>
      </div>

      {/* Legenda Warna Kotak Nama */}
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-white py-2 px-3 text-[11px] text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-emerald-500 bg-white"></span>
          Hidup
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-amber-400 bg-amber-50"></span>
          Menantu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-slate-300 bg-slate-200"></span>
          Wafat (Putih Abu-Abu)
        </span>
      </div>

      {tabAktif === 'menantu' && menantuFokus && (
        <button
          onClick={() => setMenantuFokus(null)}
          className="flex items-center gap-1.5 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tampilkan Semua Jalur Menantu
        </button>
      )}

      {/* TAMPILAN 1: BAGAN POHON VISUAL KOTAK NAMA BERCABANG */}
      {modeTampilan === 'bagan' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div ref={baganRef} className="min-w-max bg-white p-6">
            <div className="mb-6 text-center">
              <h2 className="text-base font-extrabold uppercase tracking-wide text-emerald-900">
                {tabAktif === 'induk'
                  ? 'Silsilah Keluarga Besar Bani Abdul Gofur'
                  : 'Silsilah Nasab Jalur Menantu (Besan)'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Geser ke kanan/kiri untuk melihat seluruh cabang keturunan
              </p>
            </div>

            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">Menyusun bagan pohon...</p>
            ) : tabAktif === 'induk' ? (
              <div className="flex justify-center gap-8">
                {akarPohon.map((akar) => (
                  <CabangPohon key={akar.id} orang={akar} />
                ))}
              </div>
            ) : dataMenantu.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada data pada kolom Nasab Jalur Menantu.
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-4">
                {dataMenantu.map((m) => (
                  <KotakNama key={m.id} orang={m} adalahPasangan={true} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAMPILAN 2: MODE DAFTAR KARTU & PENCARIAN */}
      {modeTampilan === 'daftar' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari nama keluarga atau kota domisili..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {daftarGenerasiUrut.map((gen) => (
            <div key={gen} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                  {gen === 0
                    ? 'Tokoh Sentral'
                    : gen < 0
                    ? `Leluhur (Generasi ${gen})`
                    : `Generasi ke-${gen}`}
                </span>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>

              <div className="space-y-2 border-l-2 border-emerald-200 pl-2">
                {kelompokGenerasi[gen].map((orang) => {
                  const isWafat = orang.status_hidup === 'wafat'
                  return (
                    <div
                      key={orang.id}
                      onClick={() => setProfilTerpilih(orang)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 shadow-xs ${
                        isWafat
                          ? 'border-slate-300 bg-gradient-to-r from-white to-slate-200/80 text-slate-700'
                          : 'border-emerald-200 bg-white text-slate-800'
                      }`}
                    >
                      <div>
                        <h3 className="text-sm font-bold">
                          {isWafat ? (orang.jenis_kelamin === 'L' ? 'Alm. ' : 'Almh. ') : ''}
                          {[orang.gelar_depan, orang.nama_lengkap, orang.gelar_belakang]
                            .filter(Boolean)
                            .join(' ')}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {orang.jenis_kelamin === 'L' ? 'bin ' : 'binti '}
                          {cariNamaById(orang.ayah_id)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          isWafat
                            ? 'border border-slate-300 bg-slate-100 text-slate-600'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isWafat
                          ? orang.tahun_wafat
                            ? `Wafat ${orang.tahun_wafat}`
                            : 'Wafat'
                          : 'Hidup'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Kartu Biodata Terpisah */}
      {profilTerpilih && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  {profilTerpilih.kelompok_nasab === 'jalur_menantu'
                    ? 'Biodata Jalur Menantu'
                    : 'Biodata Dzurriyyah'}
                </span>
                <h2 className="mt-1 text-lg font-extrabold text-slate-800">
                  {profilTerpilih.status_hidup === 'wafat'
                    ? profilTerpilih.jenis_kelamin === 'L'
                      ? 'Alm. '
                      : 'Almh. '
                    : ''}
                  {[
                    profilTerpilih.gelar_depan,
                    profilTerpilih.nama_lengkap,
                    profilTerpilih.gelar_belakang,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                </h2>
                <p className="text-xs text-slate-500">
                  {profilTerpilih.jenis_kelamin === 'L' ? 'Putra dari ' : 'Putri dari '}
                  {cariNamaById(profilTerpilih.ayah_id)}
                </p>
              </div>

              <button
                onClick={() => setProfilTerpilih(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Tahun Lahir / Wafat:</strong> {profilTerpilih.tahun_lahir || '-'} /{' '}
                  {profilTerpilih.status_hidup === 'wafat'
                    ? profilTerpilih.tahun_wafat || 'Wafat'
                    : 'Masih Hidup'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Pendidikan:</strong> {profilTerpilih.pendidikan || 'Belum diisi'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Briefcase className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Pekerjaan:</strong> {profilTerpilih.pekerjaan || 'Belum diisi'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Domisili:</strong> {profilTerpilih.domisili_kota || 'Belum diisi'}
                </span>
              </div>
              {profilTerpilih.lokasi_makam && (
                <div className="flex items-center gap-2.5">
                  <HeartHandshake className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>
                    <strong>Lokasi Makam:</strong> {profilTerpilih.lokasi_makam}
                  </span>
                </div>
              )}

              {profilTerpilih.no_whatsapp &&
                profilTerpilih.tampilkan_wa_publik &&
                profilTerpilih.status_hidup === 'hidup' && (
                  <a
                    href={`https://wa.me/${profilTerpilih.no_whatsapp.replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 py-2 text-xs font-bold text-emerald-800"
                  >
                    <Phone className="h-4 w-4" />
                    Silaturahmi via WhatsApp ({profilTerpilih.no_whatsapp})
                  </a>
                )}

              {profilTerpilih.kelompok_nasab === 'jalur_menantu' && (
                <button
                  onClick={() => {
                    setMenantuFokus(profilTerpilih)
                    setTabAktif('menantu')
                    setProfilTerpilih(null)
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white"
                >
                  <GitFork className="h-4 w-4" />
                  Lihat Kolom Silsilah Menantu Ini
                </button>
              )}
            </div>

            <button
              onClick={() => setProfilTerpilih(null)}
              className="mt-4 w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-semibold text-white"
            >
              Tutup Biodata
            </button>
          </div>
        </div>
      )}
    </div>
  )
}