import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { buatHarian, rentang } from '../lib/models'
import { rp, sum, tglPendek } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Lencana, Catatan } from '../components/Ui'
import { LineChart, BarChart, Donat, WARNA } from '../components/Charts'

const harian = buatHarian(data.tx)

// Rata-rata historis per hari dari data Sep-Nov (91 hari)
const TOTAL_HARI = harian.rows.length || 91
const RATA_MASUK = Math.round(sum(harian.rows.map((r) => r.masuk)) / TOTAL_HARI)
const RATA_KELUAR = Math.round(sum(harian.rows.map((r) => r.keluar)) / TOTAL_HARI)
const SALDO_30_NOV = harian.rows[harian.rows.length - 1]?.saldo ?? 0

const SKENARIO = [
  {
    id: 'ketat',
    nama: 'Mode Hemat Ketat',
    ket: 'Pengeluaran ditekan 20%, pemasukan normal',
    val: { ubahMasuk: 0, ubahKeluar: -20, bonus: 0, danaDarurat: 0 },
  },
  {
    id: 'normal',
    nama: 'Kondisi Normal',
    ket: 'Mengikuti rata-rata kebiasaan harian saat ini',
    val: { ubahMasuk: 0, ubahKeluar: 0, bonus: 0, danaDarurat: 0 },
  },
  {
    id: 'ekstra',
    nama: 'Pemasukan Ekstra',
    ket: 'Pemasukan naik 15% + bonus Rp250rb',
    val: { ubahMasuk: 15, ubahKeluar: -5, bonus: 250000, danaDarurat: 0 },
  },
  {
    id: 'boros',
    nama: 'Liburan Akhir Tahun',
    ket: 'Pengeluaran naik 25% + belanja ekstra Rp200rb',
    val: { ubahMasuk: 0, ubahKeluar: 25, bonus: 0, danaDarurat: 200000 },
  },
]

export default function Adaptif() {
  const [sim, setSim] = useLokal('adaptif-simulasi-v3', {
    ubahMasuk: 0,     // persentase perubahan pemasukan harian (-30% s.d. +50%)
    ubahKeluar: 0,    // persentase perubahan pengeluaran harian (-40% s.d. +50%)
    bonus: 0,         // tambahan pemasukan sekali di Desember
    danaDarurat: 0,   // pengeluaran mendadak sekali di Desember
  })
  const [skenarioAktif, setSkenarioAktif] = useState('normal')

  const terapkanSkenario = (sk) => {
    setSkenarioAktif(sk.id)
    setSim({ ...sk.val })
  }

  const updateSim = (kunci, nilai) => {
    setSkenarioAktif('custom')
    setSim((prev) => ({ ...prev, [kunci]: nilai }))
  }

  // Perhitungan dinamis penuh berdasarkan posisi slider saat ini
  const hasil = useMemo(() => {
    const masukHarianBaru = Math.max(0, Math.round(RATA_MASUK * (1 + sim.ubahMasuk / 100)))
    const keluarHarianBaru = Math.max(0, Math.round(RATA_KELUAR * (1 + sim.ubahKeluar / 100)))
    const selisihHarianBaru = masukHarianBaru - keluarHarianBaru
    const selisihHarianNormal = RATA_MASUK - RATA_KELUAR

    const tglDes = rentang('2026-12-01', '2026-12-31')
    const nDes = tglDes.length // 31 hari

    // Bangun deret waktu gabungan: Aktual (Sep-Nov) + Proyeksi Normal + Proyeksi Adaptif (Desember)
    const seriGabungan = [
      ...harian.rows.map((r, idx) => ({
        tgl: r.tgl,
        aktual: r.saldo,
        normal: idx === harian.rows.length - 1 ? r.saldo : null,
        adaptif: idx === harian.rows.length - 1 ? r.saldo : null,
      })),
      ...tglDes.map((d, j) => {
        const hariKe = j + 1
        // Bonus & pengeluaran mendadak masuk bertahap/pada pertengahan bulan (hari ke-15) agar terlihat jelas di grafik
        const efekSekali = hariKe >= 15 ? sim.bonus - sim.danaDarurat : 0
        const saldoNormal = SALDO_30_NOV + selisihHarianNormal * hariKe
        const saldoAdaptif = SALDO_30_NOV + selisihHarianBaru * hariKe + efekSekali
        return {
          tgl: d,
          aktual: null,
          normal: saldoNormal,
          adaptif: saldoAdaptif,
        }
      }),
    ]

    const saldoAkhirNormal = SALDO_30_NOV + selisihHarianNormal * nDes
    const saldoAkhirAdaptif = SALDO_30_NOV + selisihHarianBaru * nDes + (sim.bonus - sim.danaDarurat)
    const selisihAkhir = saldoAkhirAdaptif - saldoAkhirNormal

    const totalMasukDes = masukHarianBaru * nDes + sim.bonus
    const totalKeluarDes = keluarHarianBaru * nDes + sim.danaDarurat
    const rasioHemat = totalMasukDes > 0 ? ((totalMasukDes - totalKeluarDes) / totalMasukDes) * 100 : 0

    // Breakdown mingguan Desember (Minggu 1 s.d. Minggu 5)
    const mingguan = [
      { label: 'Minggu 1 (1–7 Des)', hari: 7, bonusSlot: 0 },
      { label: 'Minggu 2 (8–14 Des)', hari: 7, bonusSlot: 0 },
      { label: 'Minggu 3 (15–21 Des)', hari: 7, bonusSlot: sim.bonus - sim.danaDarurat },
      { label: 'Minggu 4 (22–28 Des)', hari: 7, bonusSlot: 0 },
      { label: 'Akhir Bln (29–31 Des)', hari: 3, bonusSlot: 0 },
    ]

    let kumulatifNormal = SALDO_30_NOV
    let kumulatifAdaptif = SALDO_30_NOV
    const tabelMingguan = mingguan.map((mg) => {
      kumulatifNormal += selisihHarianNormal * mg.hari
      kumulatifAdaptif += selisihHarianBaru * mg.hari + mg.bonusSlot
      return {
        ...mg,
        saldoNormal: kumulatifNormal,
        saldoAdaptif: kumulatifAdaptif,
        selisih: kumulatifAdaptif - kumulatifNormal,
      }
    })

    return {
      masukHarianBaru,
      keluarHarianBaru,
      selisihHarianBaru,
      seriGabungan,
      saldoAkhirNormal,
      saldoAkhirAdaptif,
      selisihAkhir,
      totalMasukDes,
      totalKeluarDes,
      rasioHemat,
      tabelMingguan,
    }
  }, [sim])

  const akhirAktualIdx = harian.rows.length - 1
  const statusKondisi =
    hasil.saldoAkhirAdaptif >= hasil.saldoAkhirNormal + 100000
      ? { teks: 'Sangat Sehat (Surplus Meningkat)', jenis: 'hijau' }
      : hasil.saldoAkhirAdaptif >= SALDO_30_NOV
      ? { teks: 'Stabil & Terkendali', jenis: 'kuning' }
      : { teks: 'Waspada (Saldo Menurun)', jenis: 'merah' }

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Simulasi Adaptif: Proyeksi Saldo Desember 2026</h2>
          <p className="sub">
            Geser parameter pemasukan, pengeluaran, dan kejadian tak terduga untuk melihat pergerakan saldo dan grafik secara langsung
          </p>
        </div>
        <Lencana jenis={statusKondisi.jenis}>{statusKondisi.teks}</Lencana>
      </div>

      {/* 3 Kartu KPI Utama yang langsung bergerak saat slider digeser */}
      <div className="grid g3">
        <Angka
          label="Proyeksi Saldo Akhir (31 Des)"
          ikon="adaptif"
          nilai={rp(hasil.saldoAkhirAdaptif)}
          warna={hasil.saldoAkhirAdaptif >= SALDO_30_NOV ? WARNA.hijau : WARNA.oranye}
          catatan={`${hasil.selisihAkhir >= 0 ? '+' : ''}${rp(hasil.selisihAkhir)} dibanding kondisi normal (${rp(hasil.saldoAkhirNormal)})`}
        />
        <Angka
          label="Arus Kas Bersih / Hari (Desember)"
          ikon="saldo"
          nilai={`${hasil.selisihHarianBaru >= 0 ? '+' : ''}${rp(hasil.selisihHarianBaru)}`}
          warna={hasil.selisihHarianBaru >= 0 ? WARNA.biru : WARNA.oranye}
          catatan={`Masuk ${rp(hasil.masukHarianBaru)}/hr − Keluar ${rp(hasil.keluarHarianBaru)}/hr`}
        />
        <Angka
          label="Estimasi Total Pengeluaran Des"
          ikon="optimasi"
          nilai={rp(hasil.totalKeluarDes)}
          warna={WARNA.ungu}
          catatan={`Total pemasukan Des: ${rp(hasil.totalMasukDes)} (Rasio simpan ${hasil.rasioHemat.toFixed(0)}%)`}
        />
      </div>

      {/* Panel Kontrol Interaktif (Slider & Preset) */}
      <Kartu
        judul="Panel Kontrol Simulasi Langsung"
        sub="Pilih skenario cepat atau geser tiap tuas untuk menyesuaikan kondisi keuanganmu di bulan Desember"
        aksi={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {SKENARIO.map((sk) => {
              const aktif = skenarioAktif === sk.id
              return (
                <button
                  key={sk.id}
                  type="button"
                  className="tombol"
                  onClick={() => terapkanSkenario(sk)}
                  style={
                    aktif
                      ? {
                          background: 'var(--biru)',
                          color: '#fff',
                          borderColor: 'var(--biru)',
                          fontWeight: 600,
                        }
                      : undefined
                  }
                >
                  {sk.nama}
                </button>
              )
            })}
          </div>
        }
      >
        <div className="grid g2" style={{ marginTop: 6 }}>
          {/* Slider 1: Perubahan Pemasukan Harian */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ fontSize: 14 }}>Perubahan Pemasukan Harian</strong>
              <Lencana jenis={sim.ubahMasuk > 0 ? 'hijau' : sim.ubahMasuk < 0 ? 'merah' : 'abu'}>
                {sim.ubahMasuk > 0 ? `+${sim.ubahMasuk}%` : `${sim.ubahMasuk}%`}
              </Lencana>
            </div>
            <input
              type="range"
              min="-30"
              max="50"
              step="5"
              value={sim.ubahMasuk}
              onChange={(e) => updateSim('ubahMasuk', Number(e.target.value))}
              aria-label="Perubahan pemasukan harian"
              style={{ width: '100%', accentColor: WARNA.hijau, cursor: 'pointer', margin: '8px 0' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span className="redup">Rata-rata awal: {rp(RATA_MASUK)}/hari</span>
              <span>
                Menjadi: <b className="pos">{rp(hasil.masukHarianBaru)}/hari</b>
              </span>
            </div>
          </div>

          {/* Slider 2: Perubahan Pengeluaran Harian */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ fontSize: 14 }}>Perubahan Pengeluaran Harian</strong>
              <Lencana jenis={sim.ubahKeluar < 0 ? 'hijau' : sim.ubahKeluar > 0 ? 'merah' : 'abu'}>
                {sim.ubahKeluar > 0 ? `+${sim.ubahKeluar}%` : `${sim.ubahKeluar}%`}
              </Lencana>
            </div>
            <input
              type="range"
              min="-40"
              max="50"
              step="5"
              value={sim.ubahKeluar}
              onChange={(e) => updateSim('ubahKeluar', Number(e.target.value))}
              aria-label="Perubahan pengeluaran harian"
              style={{ width: '100%', accentColor: WARNA.oranye, cursor: 'pointer', margin: '8px 0' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span className="redup">Rata-rata awal: {rp(RATA_KELUAR)}/hari</span>
              <span>
                Menjadi: <b>{rp(hasil.keluarHarianBaru)}/hari</b>
              </span>
            </div>
          </div>

          {/* Slider 3: Tambahan Pemasukan / Bonus */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ fontSize: 14 }}>Tambahan Pemasukan / Bonus (Desember)</strong>
              <Lencana jenis={sim.bonus > 0 ? 'hijau' : 'abu'}>
                +{rp(sim.bonus)}
              </Lencana>
            </div>
            <input
              type="range"
              min="0"
              max="1000000"
              step="50000"
              value={sim.bonus}
              onChange={(e) => updateSim('bonus', Number(e.target.value))}
              aria-label="Tambahan pemasukan bonus"
              style={{ width: '100%', accentColor: WARNA.biru, cursor: 'pointer', margin: '8px 0' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span className="redup">Misal: hasil jual item, hadiah, freelance</span>
              <span>Rp0 s.d. Rp1.000.000</span>
            </div>
          </div>

          {/* Slider 4: Pengeluaran Tak Terduga */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ fontSize: 14 }}>Pengeluaran Tak Terduga / Belanja Ekstra</strong>
              <Lencana jenis={sim.danaDarurat > 0 ? 'merah' : 'abu'}>
                -{rp(sim.danaDarurat)}
              </Lencana>
            </div>
            <input
              type="range"
              min="0"
              max="1000000"
              step="50000"
              value={sim.danaDarurat}
              onChange={(e) => updateSim('danaDarurat', Number(e.target.value))}
              aria-label="Pengeluaran tak terduga"
              style={{ width: '100%', accentColor: WARNA.ungu, cursor: 'pointer', margin: '8px 0' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span className="redup">Misal: servis motor, kebutuhan mendadak</span>
              <span>Rp0 s.d. Rp1.000.000</span>
            </div>
          </div>
        </div>
      </Kartu>

      {/* Grafik Garis Utama yang Langsung Bergerak Saat Slider Digeser */}
      <Kartu
        judul="Grafik Pergerakan Saldo Aktual & Proyeksi Simulasi"
        sub="Garis hijau akan naik atau turun secara langsung mengikuti pengaturan simulasi di atas"
      >
        <LineChart
          x={hasil.seriGabungan.map((s) => s.tgl)}
          tinggi={300}
          garisVertikal={akhirAktualIdx}
          label="Grafik Proyeksi Saldo Adaptif"
          seri={[
            {
              nama: 'Saldo Aktual (Sep–Nov)',
              warna: WARNA.biru,
              nilai: hasil.seriGabungan.map((s) => s.aktual),
              tebal: 2.5,
            },
            {
              nama: 'Proyeksi Kebiasaan Normal',
              warna: WARNA.abu,
              nilai: hasil.seriGabungan.map((s) => s.normal),
              putus: true,
              tebal: 2,
            },
            {
              nama: 'Proyeksi Simulasi Pilihanmu',
              warna: WARNA.hijau,
              nilai: hasil.seriGabungan.map((s) => s.adaptif),
              tebal: 2.8,
            },
          ]}
        />
        <Catatan>
          Titik awal proyeksi dimulai dari saldo akhir 30 November (<b>{rp(SALDO_30_NOV)}</b>). Garis abu-abu putus-putus menunjukkan jalur jika kebiasaan tidak berubah, sedangkan garis hijau menunjukkan hasil penyesuaianmu hingga 31 Desember 2026.
        </Catatan>
      </Kartu>

      {/* Grid 2 Diagram Tambahan yang Ikut Berubah Dinamis */}
      <div className="grid g2">
        <Kartu
          judul="Perbandingan Arus Kas Bulan Desember"
          sub="Diagram batang pemasukan, pengeluaran, dan saldo akhir hasil simulasi"
        >
          <BarChart
            kategori={['Total Pemasukan', 'Total Pengeluaran', 'Saldo Akhir 31 Des']}
            seri={[
              {
                nama: 'Kondisi Normal',
                warna: WARNA.abu,
                nilai: [RATA_MASUK * 31, RATA_KELUAR * 31, Math.max(0, hasil.saldoAkhirNormal)],
              },
              {
                nama: 'Hasil Simulasi',
                warna: WARNA.biru,
                nilai: [hasil.totalMasukDes, hasil.totalKeluarDes, Math.max(0, hasil.saldoAkhirAdaptif)],
              },
            ]}
          />
        </Kartu>

        <Kartu
          judul="Komposisi Arus Kas Desember (Hasil Simulasi)"
          sub="Proporsi antara dana yang terpakai untuk pengeluaran dan sisa kas bersih"
        >
          <Donat
            item={[
              {
                nama: 'Pengeluaran Desember',
                nilai: hasil.totalKeluarDes,
                warna: WARNA.oranye,
              },
              {
                nama: 'Sisa Saldo Akhir (31 Des)',
                nilai: Math.max(0, hasil.saldoAkhirAdaptif),
                warna: WARNA.hijau,
              },
            ]}
            formatNilai={(i) => rp(i.nilai)}
          />
          <Catatan>
            Jika <b>Sisa Saldo Akhir</b> lebih besar dari pengeluaran bulanan, kondisi keuanganmu berada di zona aman untuk menutup tahun 2026.
          </Catatan>
        </Kartu>
      </div>

      {/* Tabel Rincian Perkembangan Saldo per Minggu di Bulan Desember */}
      <Kartu
        judul="Rincian Perkembangan Saldo per Minggu (Desember 2026)"
        sub="Tabel proyeksi bertahap setiap minggu yang ikut terhitung ulang secara otomatis"
      >
        <div className="gulir">
          <table>
            <thead>
              <tr>
                <th>Periode Desember</th>
                <th className="n">Saldo Jalur Normal</th>
                <th className="n">Saldo Hasil Simulasi</th>
                <th className="n">Selisih Dampak</th>
              </tr>
            </thead>
            <tbody>
              {hasil.tabelMingguan.map((row) => (
                <tr key={row.label}>
                  <td><b>{row.label}</b></td>
                  <td className="n redup">{rp(row.saldoNormal)}</td>
                  <td className="n"><b>{rp(row.saldoAdaptif)}</b></td>
                  <td className={`n ${row.selisih >= 0 ? 'pos' : 'neg'}`}>
                    {row.selisih >= 0 ? `+${rp(row.selisih)}` : rp(row.selisih)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Posisi Akhir (31 Desember 2026)</td>
                <td className="n">{rp(hasil.saldoAkhirNormal)}</td>
                <td className="n">{rp(hasil.saldoAkhirAdaptif)}</td>
                <td className={`n ${hasil.selisihAkhir >= 0 ? 'pos' : 'neg'}`}>
                  {hasil.selisihAkhir >= 0 ? `+${rp(hasil.selisihAkhir)}` : rp(hasil.selisihAkhir)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Kartu>
    </>
  )
}
