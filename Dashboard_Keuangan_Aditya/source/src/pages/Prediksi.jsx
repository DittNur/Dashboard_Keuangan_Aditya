import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { buatHarian, modelPengeluaran, ukuran } from '../lib/models'
import { rp, tgl, sum } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, PilihBulan, Lencana, Catatan } from '../components/Ui'
import { LineChart, WARNA } from '../components/Charts'

const harian = buatHarian(data.tx)
const AMBANG_DEKAT = 10000, AMBANG_SEDANG = 25000

const Gap = ({ aktual, pred }) => {
  if (aktual == null || pred == null) return <td className="n">-</td>
  const g = aktual - pred, a = Math.abs(g)
  const jenis = a <= AMBANG_DEKAT ? 'hijau' : a <= AMBANG_SEDANG ? 'kuning' : 'merah'
  return <td className="n"><span className="gap">{g > 0 ? '+' : g < 0 ? '-' : ''}{rp(a)}</span> <Lencana jenis={jenis}>{jenis === 'hijau' ? 'dekat' : jenis === 'kuning' ? 'sedang' : 'jauh'}</Lencana></td>
}

export default function Prediksi() {
  const [alpha, setAlpha] = useLokal('alpha', 0.2)
  const [bulan, setBulan] = useState('2026-11')
  const [aktualDes, setAktualDes] = useLokal('aktual-desember', {})
  const m = useMemo(() => modelPengeluaran(harian, alpha), [alpha])

  const x = [...m.baris.map((b) => b.tgl), ...m.desember.map((d) => d.tgl)]
  const kosongDes = m.desember.map(() => null)
  const aktualSeri = [...m.baris.map((b) => b.aktual), ...m.desember.map((d) => aktualDes[d.tgl] ?? null)]
  const N = m.baris.length
  const esSeri = [...m.baris.map((b) => b.es), ...m.desember.map((d) => d.es)]
  const regSeri = [...m.baris.map((b) => b.reg), ...m.desember.map((d) => d.reg)]

  const nov = m.baris.filter((b) => b.tgl >= '2026-11-01')
  const ukES = ukuran(nov.map((b) => ({ aktual: b.aktual, pred: b.es })))
  const ukReg = ukuran(nov.map((b) => ({ aktual: b.aktual, pred: b.reg })))
  const dekat = (k) => nov.filter((b) => Math.abs(b.aktual - b[k]) <= AMBANG_DEKAT).length
  const lebihBaik = ukES.mae <= ukReg.mae ? 'Exponential Smoothing' : 'Regresi Linear'

  const barisTabel = bulan === 'all'
    ? m.baris.filter((b) => b.es != null)
    : bulan === '2026-12' ? m.desember.map((d) => ({ tgl: d.tgl, aktual: aktualDes[d.tgl] ?? null, es: d.es, reg: d.reg }))
    : m.baris.filter((b) => b.tgl.startsWith(bulan) && b.es != null)
  const terisi = barisTabel.filter((b) => b.aktual != null)

  return (
    <>
      <div className="bar-atas">
        <div><h2>Model Prediksi Pengeluaran Desember 2026</h2><p className="sub">Exponential Smoothing dan Regresi Linear, dilatih dari data September–November</p></div>
      </div>

      <div className="grid g3">
        <Angka label="Prediksi Desember · Exponential Smoothing" ikon="prediksi" nilai={rp(m.totalES)} warna={WARNA.oranye} catatan={`${rp(m.levelAkhir)} per hari × 31 hari`} />
        <Angka label="Prediksi Desember · Regresi Linear" ikon="prediksi" nilai={rp(m.totalReg)} warna={WARNA.biru} catatan={`Tren ${m.full.b < 0 ? 'turun' : 'naik'} ${rp(Math.abs(m.full.b))} per hari`} />
        <Angka label="Selisih Kedua Metode" ikon="info" nilai={rp(Math.abs(m.totalES - m.totalReg))} catatan="Prediksi Exponential Smoothing lebih tinggi" kecil />
      </div>

      <Kartu judul="Metode Exponential Smoothing"
        aksi={<label className="ctl">α = {alpha.toFixed(2)}<input type="range" min="0.1" max="0.9" step="0.05" value={alpha} onChange={(e) => setAlpha(+e.target.value)} aria-label="Nilai alpha" /></label>}>
        <LineChart x={x} garisVertikal={N - 1} label="Exponential Smoothing" seri={[
          { nama: 'Pengeluaran harian (asli)', warna: WARNA.oranye, nilai: aktualSeri, tebal: 1.8 },
          { nama: 'Prediksi Exponential Smoothing', warna: WARNA.navy, nilai: esSeri, tebal: 2.4 },
        ]} />
        <Catatan>Garis biru tua pada September–November adalah prediksi satu hari ke depan yang dibuat hanya dari data sebelum hari itu, jadi bisa dibandingkan jujur dengan pengeluaran asli. Semakin besar α, semakin berat bobot data terbaru. Desember berisi garis datar dari level terakhir.</Catatan>
      </Kartu>

      <Kartu judul="Metode Regresi Linear">
        <LineChart x={x} garisVertikal={N - 1} label="Regresi Linear" seri={[
          { nama: 'Pengeluaran harian (asli)', warna: WARNA.biru, nilai: aktualSeri, tebal: 1.8 },
          { nama: 'Prediksi Regresi Linear', warna: WARNA.navy, nilai: regSeri, tebal: 2.4 },
        ]} />
        <Catatan>Sebelum 30 November, garis dihitung ulang tiap hari dari data sebelumnya. Untuk Desember dipakai garis lurus dari seluruh data September–November, dipotong di Rp0 karena pengeluaran tidak bisa negatif.</Catatan>
      </Kartu>

      <Kartu judul="Seberapa Jauh Prediksi dari Data Asli (1–30 November)">
        <div className="gulir">
          <table>
            <thead><tr><th>Metode</th><th className="n">Rata-rata selisih per hari (MAE)</th><th className="n">RMSE</th><th className="n">Hari dekat (selisih ≤ {rp(AMBANG_DEKAT)})</th></tr></thead>
            <tbody>
              <tr><td>Exponential Smoothing</td><td className="n">{rp(ukES.mae)}</td><td className="n">{rp(ukES.rmse)}</td><td className="n">{dekat('es')} dari {nov.length} hari</td></tr>
              <tr><td>Regresi Linear</td><td className="n">{rp(ukReg.mae)}</td><td className="n">{rp(ukReg.rmse)}</td><td className="n">{dekat('reg')} dari {nov.length} hari</td></tr>
            </tbody>
          </table>
        </div>
        <Catatan>Selisih yang lebih kecil berarti prediksi lebih dekat dengan pengeluaran asli. Pada data November, <b>{lebihBaik}</b> lebih dekat. Karena pengeluaran harianmu sering nol di hari tertentu, selisih per hari wajar besar.</Catatan>
      </Kartu>

      <Kartu judul="Perbandingan per Hari: Prediksi vs Pengeluaran Asli"
        aksi={<PilihBulan value={bulan} onChange={setBulan} termasukDesember />}>
        {bulan === '2026-12' && <Catatan>Isi pengeluaran asli Desember di kolom “Asli” seiring berjalannya bulan. Data tersimpan di browser ini, lalu selisihnya langsung dihitung.</Catatan>}
        <div className="gulir tinggi">
          <table>
            <thead><tr><th>Tanggal</th><th className="n">Asli</th><th className="n">Prediksi ES</th><th className="n">Selisih ES</th><th className="n">Prediksi Regresi</th><th className="n">Selisih Regresi</th></tr></thead>
            <tbody>
              {barisTabel.map((b) => (
                <tr key={b.tgl}>
                  <td>{tgl(b.tgl)}</td>
                  <td className="n">
                    {bulan === '2026-12'
                      ? <input className="angka-in" type="number" min="0" step="1000" placeholder="isi" value={aktualDes[b.tgl] ?? ''} onChange={(e) => {
                          const v = e.target.value; setAktualDes((s) => { const n = { ...s }; if (v === '') delete n[b.tgl]; else n[b.tgl] = +v; return n })
                        }} />
                      : rp(b.aktual)}
                  </td>
                  <td className="n">{rp(b.es)}</td><Gap aktual={b.aktual} pred={b.es} />
                  <td className="n">{rp(b.reg)}</td><Gap aktual={b.aktual} pred={b.reg} />
                </tr>
              ))}
            </tbody>
            {terisi.length > 0 && (
              <tfoot><tr>
                <td>Total {terisi.length} hari</td><td className="n">{rp(sum(terisi.map((b) => b.aktual)))}</td>
                <td className="n">{rp(sum(terisi.map((b) => b.es)))}</td><td className="n">{rp(sum(terisi.map((b) => b.aktual - b.es)))}</td>
                <td className="n">{rp(sum(terisi.map((b) => b.reg)))}</td><td className="n">{rp(sum(terisi.map((b) => b.aktual - b.reg)))}</td>
              </tr></tfoot>
            )}
          </table>
        </div>
        <Catatan>Selisih = asli − prediksi. Plus berarti pengeluaran lebih besar dari prediksi. Label: dekat (≤ {rp(AMBANG_DEKAT)}), sedang (≤ {rp(AMBANG_SEDANG)}), jauh (di atas itu). Data September dan 15–30 November adalah simulasi.</Catatan>
      </Kartu>
    </>
  )
}
