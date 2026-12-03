import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { buatHarian, modelSaldo } from '../lib/models'
import { rp, sum, tglPendek } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Lencana, Catatan } from '../components/Ui'
import { LineChart, BarChart, WARNA } from '../components/Charts'

const harian = buatHarian(data.tx)

const OPSI_JENDELA = [
  { v: 7, nama: '7 Hari', ket: 'Cepat tanggap (responsif)' },
  { v: 14, nama: '14 Hari', ket: 'Seimbang (2 minggu)' },
  { v: 21, nama: '21 Hari', ket: 'Halus & stabil (3 minggu)' },
]

export default function Adaptif() {
  const [P, setP] = useLokal('jendela-adaptif-v2', 7)
  const [kejutan, setKejutan] = useState(0)

  const m = useMemo(() => modelSaldo(harian, P), [P])
  const m7 = useMemo(() => modelSaldo(harian, 7), [])
  const m14 = useMemo(() => modelSaldo(harian, 14), [])
  const m21 = useMemo(() => modelSaldo(harian, 21), [])

  const x = m.seri.map((s) => s.tgl)
  const akhir = m.seri.findIndex((s) => s.aktual == null) - 1
  const saldoTerakhir = m.seri[akhir]?.aktual ?? 0

  const lebihBaik = m.ukRR.mae <= m.ukMA.mae ? 'Rolling Regression' : 'Moving Average'
  const selisihMAE = Math.abs(m.ukMA.mae - m.ukRR.mae)

  // Laju perubahan saldo harian rata-rata menuju akhir Desember (31 hari)
  const lajuMA = (m.maDes - saldoTerakhir) / 31
  const lajuRR = (m.rrDes - saldoTerakhir) / 31

  // Simulasi adaptif jika terjadi transaksi tak terduga hari ini
  const dampakMA = Math.round(kejutan * (1 + 31 / P))
  const dampakRR = Math.round(kejutan * (1 + (3 * 31) / P))
  const maDesSimulasi = m.maDes + dampakMA
  const rrDesSimulasi = m.rrDes + dampakRR

  // Titik evaluasi mingguan selama bulan November (backtest aktual vs prediksi)
  const logNovember = useMemo(() => {
    const tglUji = ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-30']
    return tglUji
      .map((t) => m.seri.find((s) => s.tgl === t))
      .filter(Boolean)
      .map((s) => ({
        ...s,
        errMA: s.ma != null && s.aktual != null ? s.ma - s.aktual : null,
        errRR: s.rr != null && s.aktual != null ? s.rr - s.aktual : null,
      }))
  }, [m])

  const perbandinganJendela = [
    { jendela: '7 Hari (Responsif)', data: m7 },
    { jendela: '14 Hari (Seimbang)', data: m14 },
    { jendela: '21 Hari (Stabil)', data: m21 },
  ]

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Model Adaptif: Proyeksi Saldo Dinamis (Desember 2026)</h2>
          <p className="sub">
            Jendela geser <b>{P} hari terakhir</b> yang terus memperbarui arah tren saldo setiap kali transaksi baru masuk
          </p>
        </div>

        {/* Tombol Pilihan Jendela Cepat */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="redup" style={{ fontSize: 13, marginRight: 4 }}>Jendela Geser:</span>
          {OPSI_JENDELA.map((op) => {
            const aktif = P === op.v
            return (
              <button
                key={op.v}
                type="button"
                className="tombol"
                onClick={() => setP(op.v)}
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
                {op.nama}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3 Kartu KPI Utama */}
      <div className="grid g3">
        <Angka
          label={`Proyeksi Akhir Des · Moving Average (${P}h)`}
          ikon="adaptif"
          nilai={rp(m.maDes)}
          warna={WARNA.navy}
          catatan={`Laju ${lajuMA >= 0 ? '+' : ''}${rp(lajuMA)} / hari · MAE ${rp(m.ukMA.mae)}`}
        />
        <Angka
          label={`Proyeksi Akhir Des · Rolling Regression (${P}h)`}
          ikon="adaptif"
          nilai={rp(m.rrDes)}
          warna={WARNA.oranye}
          catatan={`Laju ${lajuRR >= 0 ? '+' : ''}${rp(lajuRR)} / hari · MAE ${rp(m.ukRR.mae)}`}
        />
        <Angka
          label="Saldo Aktual Terakhir (30 Nov)"
          ikon="saldo"
          nilai={rp(saldoTerakhir)}
          warna={WARNA.hijau}
          catatan={`Model paling akurat di jendela ini: ${lebihBaik}`}
        />
      </div>

      {/* Grafik Utama Gabungan: Aktual + Moving Average + Rolling Regression */}
      <Kartu
        judul={`Perbandingan Trajektori Saldo Adaptif (Jendela ${P} Hari)`}
        sub="Membandingkan saldo aktual (Sep–Nov) dengan proyeksi adaptif Moving Average dan Rolling Regression hingga 31 Desember 2026"
        aksi={
          <Lencana jenis="hijau">
            Unggul: {lebihBaik} (Selisih MAE {rp(selisihMAE)})
          </Lencana>
        }
      >
        <LineChart
          x={x}
          tinggi={300}
          garisVertikal={akhir}
          label="Grafik Gabungan Model Adaptif"
          seri={[
            { nama: 'Saldo Aktual', warna: WARNA.biru, nilai: m.seri.map((s) => s.aktual), tebal: 2.6 },
            { nama: `Moving Average (${P}h)`, warna: WARNA.navy, nilai: m.seri.map((s) => s.ma), putus: true, tebal: 2.2 },
            { nama: `Rolling Regression (${P}h)`, warna: WARNA.oranye, nilai: m.seri.map((s) => s.rr), tebal: 2.3 },
          ]}
        />
        <Catatan>
          Garis biru solid menunjukkan akumulasi saldo bersih dari 1 September hingga 30 November 2026. Mulai 1 November, kedua garis adaptif diuji mengikuti data harian (<i>walk-forward validation</i>), lalu memproyeksikan saldo akhir pada 31 Desember 2026.
        </Catatan>
      </Kartu>

      {/* Grid 2 Kolom: Simulasi Sensitivitas Kejutan & Perbandingan Lintas Jendela */}
      <div className="grid g2">
        <Kartu
          judul="Simulasi Sensitivitas Transaksi Baru"
          sub="Uji seberapa cepat kedua model beradaptasi jika ada pemasukan atau pengeluaran mendadak di awal Desember"
          aksi={
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { label: 'Reset', val: 0 },
                { label: '-Rp300rb', val: -300000 },
                { label: '-Rp150rb', val: -150000 },
                { label: '+Rp250rb', val: 250000 },
                { label: '+Rp500rb', val: 500000 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="tombol"
                  onClick={() => setKejutan(p.val)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          }
        >
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 14 }}>Skenario Kejutan Kas Hari Ini</strong>
              <Lencana jenis={kejutan > 0 ? 'hijau' : kejutan < 0 ? 'merah' : 'abu'}>
                {kejutan > 0 ? `+${rp(kejutan)}` : kejutan < 0 ? rp(kejutan) : 'Normal (Rp0)'}
              </Lencana>
            </div>

            <input
              type="range"
              min="-500000"
              max="500000"
              step="50000"
              value={kejutan}
              onChange={(e) => setKejutan(Number(e.target.value))}
              aria-label="Simulasi kejutan transaksi"
              style={{ width: '100%', accentColor: WARNA.biru, cursor: 'pointer', margin: '8px 0' }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }} className="redup">
              <span>Pengeluaran Darurat (-Rp500rb)</span>
              <span>Bonus / Pemasukan (+Rp500rb)</span>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid var(--garis)',
              }}
            >
              <div>
                <div style={{ fontSize: 13 }} className="redup">Proyeksi Moving Average ({P}h)</div>
                <strong style={{ fontSize: 17 }}>{rp(maDesSimulasi)}</strong>
              </div>
              <span className={dampakMA >= 0 ? 'pos' : 'neg'} style={{ fontSize: 13 }}>
                {dampakMA >= 0 ? `+${rp(dampakMA)}` : rp(dampakMA)}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid var(--garis)',
              }}
            >
              <div>
                <div style={{ fontSize: 13 }} className="redup">Proyeksi Rolling Regression ({P}h)</div>
                <strong style={{ fontSize: 17 }}>{rp(rrDesSimulasi)}</strong>
              </div>
              <span className={dampakRR >= 0 ? 'pos' : 'neg'} style={{ fontSize: 13 }}>
                {dampakRR >= 0 ? `+${rp(dampakRR)}` : rp(dampakRR)}
              </span>
            </div>
          </div>

          <Catatan>
            Jendela yang lebih pendek (<b>7 hari</b>) bereaksi paling tajam terhadap perubahan transaksi baru, sedangkan jendela panjang (<b>21 hari</b>) meredam fluktuasi sesaat.
          </Catatan>
        </Kartu>

        <Kartu
          judul="Perbandingan Proyeksi Lintas Jendela (7, 14, 21 Hari)"
          sub="Membandingkan hasil akhir Desember 2026 dari ketiga ukuran jendela geser"
        >
          <BarChart
            kategori={['7 Hari', '14 Hari', '21 Hari']}
            seri={[
              { nama: 'Moving Average', warna: WARNA.navy, nilai: [m7.maDes, m14.maDes, m21.maDes] },
              { nama: 'Rolling Regression', warna: WARNA.oranye, nilai: [m7.rrDes, m14.rrDes, m21.rrDes] },
            ]}
          />
          <Catatan>
            Jika kedua batang pada jendela tertentu berdekatan, artinya tren kenaikan saldo harian cenderung konsisten dan tidak banyak dipengaruhi lonjakan satu hari.
          </Catatan>
        </Kartu>
      </div>

      {/* Tabel Evaluasi Akurasi & Log Uji November */}
      <div className="grid g2">
        <Kartu
          judul="Evaluasi Akurasi Model per Jendela (1–30 Nov)"
          sub="Perbandingan rata-rata kesalahan absolut (MAE) dan RMSE"
        >
          <div className="gulir">
            <table>
              <thead>
                <tr>
                  <th>Ukuran Jendela</th>
                  <th className="n">MAE Moving Avg</th>
                  <th className="n">MAE Rolling Reg</th>
                  <th className="n">Proyeksi Des (RR)</th>
                </tr>
              </thead>
              <tbody>
                {perbandinganJendela.map((item) => {
                  const aktif = item.data.P === P
                  return (
                    <tr
                      key={item.jendela}
                      style={aktif ? { background: 'var(--lembut)', fontWeight: 600 } : undefined}
                    >
                      <td>
                        {item.jendela}{' '}
                        {aktif && <Lencana jenis="hijau">Aktif</Lencana>}
                      </td>
                      <td className="n">{rp(item.data.ukMA.mae)}</td>
                      <td className="n">{rp(item.data.ukRR.mae)}</td>
                      <td className="n"><b>{rp(item.data.rrDes)}</b></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Catatan>
            <b>MAE (Mean Absolute Error)</b> mengukur rata-rata selisih harian antara prediksi dan saldo asli selama November. Semakin kecil nilainya, semakin presisi model tersebut.
          </Catatan>
        </Kartu>

        <Kartu
          judul={`Sampel Uji Adaptif Mingguan (November · Jendela ${P}h)`}
          sub="Melacak seberapa dekat prediksi terhadap saldo aktual tiap minggu"
        >
          <div className="gulir">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th className="n">Saldo Aktual</th>
                  <th className="n">Prediksi MA</th>
                  <th className="n">Prediksi RR</th>
                </tr>
              </thead>
              <tbody>
                {logNovember.map((row) => (
                  <tr key={row.tgl}>
                    <td><b>{tglPendek(row.tgl)}</b></td>
                    <td className="n">{rp(row.aktual)}</td>
                    <td className="n">
                      {rp(row.ma)}
                      {row.errMA != null && (
                        <div className={Math.abs(row.errMA) <= m.ukMA.mae ? 'pos' : 'redup'} style={{ fontSize: 11.5 }}>
                          {row.errMA >= 0 ? `+${rp(row.errMA)}` : rp(row.errMA)}
                        </div>
                      )}
                    </td>
                    <td className="n">
                      {rp(row.rr)}
                      {row.errRR != null && (
                        <div className={Math.abs(row.errRR) <= m.ukRR.mae ? 'pos' : 'redup'} style={{ fontSize: 11.5 }}>
                          {row.errRR >= 0 ? `+${rp(row.errRR)}` : rp(row.errRR)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Catatan>
            Angka kecil di bawah nominal prediksi menunjukkan selisih (<i>error</i>) terhadap saldo aktual pada tanggal tersebut.
          </Catatan>
        </Kartu>
      </div>
    </>
  )
}
