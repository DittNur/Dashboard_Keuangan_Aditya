import { useMemo, useState } from 'react'
import { buatHarian, rentang } from '../lib/models'
import { rp, sum, tgl } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Lencana, Catatan } from '../components/Ui'
import { LineChart, BarChart, Donat, WARNA } from '../components/Charts'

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

export default function Adaptif({ dataset }) {
  const [sim, setSim] = useLokal('adaptif-simulasi-v3', {
    ubahMasuk: 0,
    ubahKeluar: 0,
    bonus: 0,
    danaDarurat: 0,
  })
  const [skenarioAktif, setSkenarioAktif] = useState('normal')

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const totalHari = harian.rows.length || 1
  const rataMasuk = Math.round(sum(harian.rows.map((r) => r.masuk)) / totalHari)
  const rataKeluar = Math.round(sum(harian.rows.map((r) => r.keluar)) / totalHari)
  const saldoTerakhir = harian.rows[harian.rows.length - 1]?.saldo ?? 0
  const tglAkhirData = harian.akhir || '2026-11-30'

  const terapkanSkenario = (sk) => {
    setSkenarioAktif(sk.id)
    setSim({ ...sk.val })
  }

  const updateSim = (kunci, nilai) => {
    setSkenarioAktif('custom')
    setSim((prev) => ({ ...prev, [kunci]: nilai }))
  }

  const hasil = useMemo(() => {
    const masukHarianBaru = Math.max(0, Math.round(rataMasuk * (1 + sim.ubahMasuk / 100)))
    const keluarHarianBaru = Math.max(0, Math.round(rataKeluar * (1 + sim.ubahKeluar / 100)))
    const selisihHarianBaru = masukHarianBaru - keluarHarianBaru
    const selisihHarianNormal = rataMasuk - rataKeluar

    // Mulai proyeksi tepat 1 hari setelah data transaksi terakhir hingga 31 Desember 2026
    const tglProyeksi = rentang('2026-12-01', '2026-12-31').filter((d) => d > tglAkhirData)
    const nProyeksi = tglProyeksi.length

    const seriGabungan = [
      ...harian.rows.map((r, idx) => ({
        tgl: r.tgl,
        aktual: r.saldo,
        normal: idx === harian.rows.length - 1 ? r.saldo : null,
        adaptif: idx === harian.rows.length - 1 ? r.saldo : null,
      })),
      ...tglProyeksi.map((d, j) => {
        const hariKe = j + 1
        const titikTengah = Math.max(1, Math.ceil(nProyeksi / 2))
        const efekSekali = hariKe >= titikTengah ? sim.bonus - sim.danaDarurat : 0
        const saldoNormal = saldoTerakhir + selisihHarianNormal * hariKe
        const saldoAdaptif = saldoTerakhir + selisihHarianBaru * hariKe + efekSekali
        return {
          tgl: d,
          aktual: null,
          normal: saldoNormal,
          adaptif: saldoAdaptif,
        }
      }),
    ]

    const saldoAkhirNormal = saldoTerakhir + selisihHarianNormal * nProyeksi
    const saldoAkhirAdaptif = saldoTerakhir + selisihHarianBaru * nProyeksi + (sim.bonus - sim.danaDarurat)
    const selisihAkhir = saldoAkhirAdaptif - saldoAkhirNormal

    // Total Desember = aktual yang sudah tercatat di Desember + sisa proyeksi Desember
    const desAktualRows = harian.rows.filter((r) => r.tgl.startsWith('2026-12'))
    const masukDesAktual = sum(desAktualRows.map((r) => r.masuk))
    const keluarDesAktual = sum(desAktualRows.map((r) => r.keluar))

    const totalMasukDes = masukDesAktual + masukHarianBaru * nProyeksi + sim.bonus
    const totalKeluarDes = keluarDesAktual + keluarHarianBaru * nProyeksi + sim.danaDarurat
    const rasioHemat = totalMasukDes > 0 ? ((totalMasukDes - totalKeluarDes) / totalMasukDes) * 100 : 0

    // Breakdown mingguan dari akhir data hingga 31 Desember
    const mingguan = [
      { label: 'Minggu 1 (1–7 Des)', akhir: '2026-12-07' },
      { label: 'Minggu 2 (8–14 Des)', akhir: '2026-12-14' },
      { label: 'Minggu 3 (15–21 Des)', akhir: '2026-12-21' },
      { label: 'Minggu 4 (22–28 Des)', akhir: '2026-12-28' },
      { label: 'Akhir Bln (29–31 Des)', akhir: '2026-12-31' },
    ]

    const tabelMingguan = mingguan.map((mg) => {
      const titik = [...seriGabungan].reverse().find((s) => s.tgl <= mg.akhir) || seriGabungan[seriGabungan.length - 1]
      const sNormal = titik.normal ?? titik.aktual ?? saldoTerakhir
      const sAdaptif = titik.adaptif ?? titik.aktual ?? saldoTerakhir
      return {
        label: mg.label,
        saldoNormal: sNormal,
        saldoAdaptif: sAdaptif,
        selisih: sAdaptif - sNormal,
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
      nProyeksi,
    }
  }, [harian, rataMasuk, rataKeluar, saldoTerakhir, tglAkhirData, sim])

  const akhirAktualIdx = harian.rows.length - 1
  const statusKondisi =
    hasil.saldoAkhirAdaptif >= hasil.saldoAkhirNormal + 100000
      ? { teks: 'Sangat Sehat (Surplus Meningkat)', jenis: 'hijau' }
      : hasil.saldoAkhirAdaptif >= saldoTerakhir
      ? { teks: 'Stabil & Terkendali', jenis: 'kuning' }
      : { teks: 'Waspada (Saldo Menurun)', jenis: 'merah' }

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Simulasi Adaptif: Proyeksi Saldo Desember 2026</h2>
          <p className="sub">
            Berbasis data hingga <b>{tgl(tglAkhirData)}</b> · Geser parameter di bawah untuk melihat pergerakan saldo dan grafik secara langsung
          </p>
        </div>
        <Lencana jenis={statusKondisi.jenis}>{statusKondisi.teks}</Lencana>
      </div>

      {/* 3 Kartu KPI Utama */}
      <div className="grid g3">
        <Angka
          label="Proyeksi Saldo Akhir (31 Des)"
          ikon="adaptif"
          nilai={rp(hasil.saldoAkhirAdaptif)}
          warna={hasil.saldoAkhirAdaptif >= saldoTerakhir ? WARNA.hijau : WARNA.oranye}
          catatan={`${hasil.selisihAkhir >= 0 ? '+' : ''}${rp(hasil.selisihAkhir)} dibanding kondisi normal (${rp(hasil.saldoAkhirNormal)})`}
        />
        <Angka
          label="Arus Kas Bersih / Hari (Sisa Des)"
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

      {/* Panel Kontrol Interaktif */}
      <Kartu
        judul="Panel Kontrol Simulasi Langsung"
        sub="Pilih skenario cepat atau geser tiap tuas untuk menyesuaikan kondisi keuanganmu di sisa bulan Desember"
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
              <span className="redup">Rata-rata awal: {rp(rataMasuk)}/hari</span>
              <span>
                Menjadi: <b className="pos">{rp(hasil.masukHarianBaru)}/hari</b>
              </span>
            </div>
          </div>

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
              <span className="redup">Rata-rata awal: {rp(rataKeluar)}/hari</span>
              <span>
                Menjadi: <b>{rp(hasil.keluarHarianBaru)}/hari</b>
              </span>
            </div>
          </div>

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

      {/* Grafik Garis Utama */}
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
              nama: 'Saldo Aktual Tercatat',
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
          Titik awal proyeksi dimulai dari saldo akhir tercatat per <b>{tgl(tglAkhirData)}</b> (<b>{rp(saldoTerakhir)}</b>), lalu memproyeksikan sisa <b>{hasil.nProyeksi} hari</b> menuju 31 Desember 2026.
        </Catatan>
      </Kartu>

      {/* Grid 2 Diagram Tambahan */}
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
                nilai: [
                  hasil.totalMasukDes - (hasil.masukHarianBaru - rataMasuk) * hasil.nProyeksi - sim.bonus,
                  hasil.totalKeluarDes - (hasil.keluarHarianBaru - rataKeluar) * hasil.nProyeksi - sim.danaDarurat,
                  Math.max(0, hasil.saldoAkhirNormal),
                ],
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

      {/* Tabel Rincian Mingguan */}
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
