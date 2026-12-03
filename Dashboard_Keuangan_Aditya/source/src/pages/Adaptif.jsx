import { useMemo } from 'react'
import data from '../data/data.json'
import { buatHarian, modelSaldo } from '../lib/models'
import { rp } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Catatan } from '../components/Ui'
import { LineChart, WARNA } from '../components/Charts'

const harian = buatHarian(data.tx)

export default function Adaptif() {
  const [P, setP] = useLokal('jendela', 7)
  const m = useMemo(() => modelSaldo(harian, P), [P])
  const x = m.seri.map((s) => s.tgl)
  const akhir = m.seri.findIndex((s) => s.aktual == null) - 1
  const lebihBaik = m.ukRR.mae < m.ukMA.mae ? 'Rolling Regression' : 'Moving Average'
  const aktual = { nama: 'Saldo Aktual', warna: WARNA.biru, nilai: m.seri.map((s) => s.aktual) }

  return (
    <>
      <div className="bar-atas">
        <div><h2>Model Adaptif: Sisa Saldo Akhir Desember 2026</h2><p className="sub">Prediksi berbasis {P} hari terakhir yang bergeser tiap hari, sehingga ikut berubah begitu ada data baru</p></div>
        <label className="ctl">Jendela
          <select className="pilih" value={P} onChange={(e) => setP(+e.target.value)}>
            {[7, 14, 21].map((v) => <option key={v} value={v}>{v} hari terakhir</option>)}
          </select>
        </label>
      </div>

      <div className="grid g3">
        <Angka label="Prediksi Saldo Desember · Moving Average" ikon="adaptif" nilai={rp(m.maDes)} warna={WARNA.navy} />
        <Angka label="Prediksi Saldo Desember · Rolling Regression" ikon="adaptif" nilai={rp(m.rrDes)} warna={WARNA.oranye} />
        <Angka label="Saldo Terakhir (30 Nov)" ikon="saldo" nilai={rp(m.seri[akhir].aktual)} kecil catatan="Pemasukan − pengeluaran sejak 1 September, tanpa saldo awal" />
      </div>

      <Kartu judul={`Metode Moving Average (${P} hari terakhir)`}>
        <LineChart x={x} garisVertikal={akhir} label="Moving Average" seri={[aktual, { nama: 'Prediksi Saldo Moving Average', warna: WARNA.navy, nilai: m.seri.map((s) => s.ma), tebal: 2.4 }]} />
        <Catatan>Prediksi hari itu = saldo kemarin + rata-rata kenaikan saldo per hari dalam {P} hari terakhir. Hanya saldo di awal dan akhir jendela yang menentukan kenaikannya.</Catatan>
      </Kartu>

      <Kartu judul={`Metode Rolling Regression (${P} hari terakhir)`}>
        <LineChart x={x} garisVertikal={akhir} label="Rolling Regression" seri={[aktual, { nama: 'Prediksi Saldo Rolling Regression', warna: WARNA.oranye, nilai: m.seri.map((s) => s.rr), tebal: 2.4 }]} />
        <Catatan>Jendelanya sama, tetapi kenaikan per hari dihitung dari garis tren yang melewati semua titik saldo di jendela itu, jadi satu hari yang tidak biasa kurang berpengaruh.</Catatan>
      </Kartu>

      <div className="grid g2">
        <Kartu judul="Selisih terhadap Saldo Asli (1–30 November)">
          <table>
            <thead><tr><th>Metode</th><th className="n">Rata-rata selisih per hari</th></tr></thead>
            <tbody>
              <tr><td>Moving Average</td><td className="n">{rp(m.ukMA.mae)}</td></tr>
              <tr><td>Rolling Regression</td><td className="n">{rp(m.ukRR.mae)}</td></tr>
            </tbody>
          </table>
          <Catatan>Lebih kecil berarti lebih dekat dengan saldo asli. Pada jendela {P} hari, <b>{lebihBaik}</b> sedikit lebih dekat, tetapi selisihnya tipis.</Catatan>
        </Kartu>
        <Kartu judul="Cara Membaca">
          <Catatan>Garis biru adalah saldo sebenarnya sampai 30 November. Garis prediksi berjalan di sekitarnya selama November untuk menunjukkan akurasinya, lalu lanjut ke 31 Desember. Ubah jendela di kanan atas untuk melihat bagaimana prediksi bereaksi: jendela pendek cepat menyesuaikan, jendela panjang lebih halus.</Catatan>
        </Kartu>
      </div>
    </>
  )
}
