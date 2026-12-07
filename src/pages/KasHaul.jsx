import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Wallet, ArrowDownLeft, ArrowUpRight, Plus, CheckCircle2, Trash2, Lock } from 'lucide-react'

export default function KasHaul({ sesiPengguna }) {
  const [daftarCabang, setDaftarCabang] = useState([])
  const [lingkupAktif, setLingkupAktif] = useState('pusat')
  const [transaksi, setTransaksi] = useState([])
  const [tampilForm, setTampilForm] = useState(false)
  const [pesanSukses, setPesanSukses] = useState('')
  const [loading, setLoading] = useState(true)

  const [jenisTransaksi, setJenisTransaksi] = useState('pemasukan')
  const [kategori, setKategori] = useState('Iuran Haul')
  const [nominal, setNominal] = useState('')
  const [namaPenyetor, setNamaPenyetor] = useState('')
  const [keterangan, setKeterangan] = useState('')
  const [tanggalTransaksi, setTanggalTransaksi] = useState(
    new Date().toISOString().split('T')[0]
  )

  const isSuperAdmin = sesiPengguna?.peran === 'super_admin'
  const isAdminCabang = sesiPengguna?.peran === 'admin_cabang'

  // Hak mencatat kas: Pusat hanya oleh Super Admin; Cabang oleh Super Admin atau Admin Cabang terkait
  const bolehCatatKas =
    isSuperAdmin || (isAdminCabang && lingkupAktif === sesiPengguna?.cabang_id)

  useEffect(() => {
    muatDataKas()
  }, [sesiPengguna])

  async function muatDataKas() {
    setLoading(true)
    const { data: cabang } = await supabase
      .from('cabang_keluarga')
      .select('*')
      .order('urutan_anak', { ascending: true })

    if (cabang) {
      // PRIVASI KAS CABANG: Super Admin melihat semua cabang; non-Super Admin hanya cabangnya sendiri
      const cabangTerfilter = cabang.filter((c) => {
        if (isSuperAdmin) return true
        return sesiPengguna?.cabang_id && c.id === sesiPengguna.cabang_id
      })
      setDaftarCabang(cabangTerfilter)
    }

    const { data: kas } = await supabase
      .from('transaksi_kas')
      .select('*, cabang_keluarga(nama_cabang)')
      .order('tanggal_transaksi', { ascending: false })
      .order('created_at', { ascending: false })
    if (kas) setTransaksi(kas)
    setLoading(false)
  }

  const transaksiTampil = transaksi.filter((t) => {
    if (lingkupAktif === 'pusat') return t.lingkup_kas === 'pusat'
    if (!isSuperAdmin && lingkupAktif !== sesiPengguna?.cabang_id) return false
    return t.lingkup_kas === 'cabang' && t.cabang_id === lingkupAktif
  })

  const totalMasuk = transaksiTampil
    .filter((t) => t.jenis_transaksi === 'pemasukan')
    .reduce((sum, t) => sum + Number(t.nominal), 0)

  const totalKeluar = transaksiTampil
    .filter((t) => t.jenis_transaksi === 'pengeluaran')
    .reduce((sum, t) => sum + Number(t.nominal), 0)

  const saldoAkhir = totalMasuk - totalKeluar

  function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(angka)
  }

  async function simpanTransaksi(e) {
    e.preventDefault()
    if (!bolehCatatKas) return
    setPesanSukses('')

    const payload = {
      lingkup_kas: lingkupAktif === 'pusat' ? 'pusat' : 'cabang',
      cabang_id: lingkupAktif === 'pusat' ? null : lingkupAktif,
      jenis_transaksi: jenisTransaksi,
      kategori,
      nominal: Number(nominal),
      nama_penyetor: namaPenyetor || null,
      keterangan,
      tanggal_transaksi: tanggalTransaksi,
      status_verifikasi: 'terverifikasi',
    }

    const { error } = await supabase.from('transaksi_kas').insert([payload])
    if (error) {
      alert('Gagal mencatat kas: ' + error.message)
    } else {
      // Kirim notifikasi laporan kas
      await supabase.from('notifikasi_keluarga').insert([
        {
          kategori: 'kas',
          judul: `💰 Kas ${lingkupAktif === 'pusat' ? 'Pusat' : 'Cabang'} (${
            jenisTransaksi === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'
          })`,
          pesan: `${keterangan} sebesar ${formatRupiah(Number(nominal))} dicatat oleh ${
            sesiPengguna?.nama || 'Bendahara'
          }.`,
          cabang_id: lingkupAktif === 'pusat' ? null : lingkupAktif,
          dibuat_oleh: sesiPengguna?.nama,
        },
      ])

      setPesanSukses('Catatan kas berhasil disimpan!')
      setNominal('')
      setNamaPenyetor('')
      setKeterangan('')
      setTampilForm(false)
      muatDataKas()
    }
  }

  async function hapusTransaksi(id) {
    if (!bolehCatatKas) return
    if (!window.confirm('Hapus catatan transaksi kas ini?')) return
    await supabase.from('transaksi_kas').delete().eq('id', id)
    muatDataKas()
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-300" />
            <h1 className="text-lg font-bold">Kas Haul Keluarga</h1>
          </div>

          {bolehCatatKas ? (
            <button
              onClick={() => setTampilForm(!tampilForm)}
              className="flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-emerald-950 shadow hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              {tampilForm ? 'Tutup Form' : 'Catat Kas'}
            </button>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-emerald-900/90 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
              <Lock className="h-3 w-3" />
              Privat Jalur
            </span>
          )}
        </div>

        {/* Pilihan Buku Kas (Hanya Pusat + Cabang Milik Pengguna) */}
        <div className="mt-3">
          <select
            value={lingkupAktif}
            onChange={(e) => {
              setLingkupAktif(e.target.value)
              setTampilForm(false)
            }}
            className="w-full rounded-xl border border-emerald-700 bg-emerald-950/80 px-3 py-2 text-xs font-bold text-white focus:outline-none"
          >
            <option value="pusat">🏛️ Buku Kas Haul Pusat (Bani Abdul Gofur)</option>
            {daftarCabang.map((c) => (
              <option key={c.id} value={c.id}>
                🌿 Kas Internal — {c.nama_cabang}
              </option>
            ))}
          </select>
        </div>

        {/* Ringkasan Saldo */}
        <div className="mt-3 rounded-xl bg-white/10 p-3 backdrop-blur-xs">
          <p className="text-[11px] text-emerald-200">Saldo Kas Saat Ini</p>
          <p className="text-2xl font-extrabold tracking-tight">{formatRupiah(saldoAkhir)}</p>

          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/15 pt-2 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-200">
              <ArrowDownLeft className="h-4 w-4 text-emerald-300" />
              <div>
                <span className="block text-[10px]">Pemasukan</span>
                <span className="font-bold text-white">{formatRupiah(totalMasuk)}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-rose-200">
              <ArrowUpRight className="h-4 w-4 text-rose-300" />
              <div>
                <span className="block text-[10px]">Pengeluaran</span>
                <span className="font-bold text-white">{formatRupiah(totalKeluar)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{pesanSukses}</span>
        </div>
      )}

      {tampilForm && bolehCatatKas && (
        <form
          onSubmit={simpanTransaksi}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <h2 className="text-sm font-bold text-slate-800">Catat Transaksi Kas Baru</h2>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Jenis</label>
              <select
                value={jenisTransaksi}
                onChange={(e) => setJenisTransaksi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
              >
                <option value="pemasukan">Pemasukan (+)</option>
                <option value="pengeluaran">Pengeluaran (-)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="Iuran Haul">Iuran Wajib Haul</option>
                <option value="Infak Sukarela">Infak / Shodaqoh</option>
                <option value="Konsumsi">Konsumsi & Jamuan</option>
                <option value="Tenda & Sound">Tenda, Sound & Perlengkapan</option>
                <option value="Bisyaroh & Sosial">Bisyaroh & Santunan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Nominal (Rp) *</label>
              <input
                type="number"
                min="1000"
                required
                placeholder="Contoh: 250000"
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Tanggal</label>
              <input
                type="date"
                required
                value={tanggalTransaksi}
                onChange={(e) => setTanggalTransaksi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {jenisTransaksi === 'pemasukan' && (
            <div>
              <label className="text-xs font-semibold text-slate-600">Nama Penyetor / Donatur</label>
              <input
                type="text"
                placeholder="Contoh: Kel. H. Ahmad"
                value={namaPenyetor}
                onChange={(e) => setNamaPenyetor(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-600">Keterangan Rincian *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Iuran Haul Bani Abdul Gofur"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800"
          >
            Simpan Transaksi Kas
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Riwayat Mutasi Dana ({transaksiTampil.length})
        </h3>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Memuat buku kas...</p>
        ) : transaksiTampil.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Belum ada catatan pemasukan atau pengeluaran pada buku kas ini.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {transaksiTampil.map((item) => {
              const isMasuk = item.jenis_transaksi === 'pemasukan'
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          isMasuk
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.kategori}
                      </span>
                      <span className="text-[10px] text-slate-400">{item.tanggal_transaksi}</span>
                    </div>
                    <p className="mt-1 font-bold text-slate-800">{item.keterangan}</p>
                    {item.nama_penyetor && (
                      <p className="text-[11px] text-slate-500">Dari: {item.nama_penyetor}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`font-extrabold ${
                        isMasuk ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {isMasuk ? '+' : '-'}
                      {formatRupiah(item.nominal)}
                    </span>
                    {bolehCatatKas && (
                      <button
                        onClick={() => hapusTransaksi(item.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-600"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
