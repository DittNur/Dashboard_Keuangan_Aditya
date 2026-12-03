import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { rp, sum } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, PilihBulan, Catatan } from '../components/Ui'
import { BarChart, Donat, WARNA } from '../components/Charts'

const AWAL = [
  { k: 'Jajan/Makanan', p: 40, c: WARNA.biru, nyata: true },
  { k: 'Transport', p: 10, c: WARNA.oranye, nyata: true },
  { k: 'Kebutuhan', p: 10, c: WARNA.hijau, nyata: true },
  { k: 'Tabungan', p: 30, c: WARNA.ungu },
  { k: 'Dana Cadangan', p: 10, c: WARNA.abu },
]

export default function Optimasi() {
  const [bulan, setBulan] = useState('all')
  const [prop, setProp] = useLokal('proporsi', Object.fromEntries(AWAL.map((a) => [a.k, a.p])))
  const tx = useMemo(() => data.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)), [bulan])
  const masuk = sum(tx.map((t) => t.masuk)), keluar = sum(tx.map((t) => t.keluar))
  const total = sum(AWAL.map((a) => prop[a.k] ?? a.p))

  const baris = AWAL.map((a) => {
    const p = prop[a.k] ?? a.p
    const anggaran = (masuk * p) / 100
    const real = a.nyata ? sum(tx.filter((t) => t.kat === a.k).map((t) => t.keluar)) : null
    return { ...a, p, anggaran, real, selisih: real == null ? null : anggaran - real }
  })
  const kb = baris.filter((b) => b.real != null)

  return (
    <>
      <div className="bar-atas">
        <div><h2>Model Optimasi: Alokasi Anggaran</h2><p className="sub">Pemasukan dibagi ke pos anggaran berdasarkan proporsi, lalu dibandingkan dengan pengeluaran sebenarnya</p></div>
        <PilihBulan value={bulan} onChange={setBulan} />
      </div>

      <div className="grid g3">
        <Angka label="Total Pemasukan" ikon="masuk" nilai={rp(masuk)} warna={WARNA.hijau} />
        <Angka label="Total Pengeluaran" ikon="keluar" nilai={rp(keluar)} warna={WARNA.oranye} />
        <Angka ikon="tabungan" label={`Anggaran Tabungan (${prop['Tabungan'] ?? 30}%)`} nilai={rp((masuk * (prop['Tabungan'] ?? 30)) / 100)} warna={WARNA.ungu} />
      </div>

      <div className="grid g12">
        <Kartu judul="Proporsi Anggaran" aksi={<button className="tombol" onClick={() => setProp(Object.fromEntries(AWAL.map((a) => [a.k, a.p])))}>Kembalikan</button>}>
          <Donat tanpaDaftar item={baris.map((b) => ({ nama: b.k, nilai: b.p, warna: b.c }))} />
          <div className="atur">
            {baris.map((b) => (
              <label key={b.k}>
                <span><i style={{ background: b.c }} />{b.k}</span>
                <input type="number" min="0" max="100" step="5" value={b.p} onChange={(e) => setProp((s) => ({ ...s, [b.k]: Math.max(0, Math.min(100, +e.target.value || 0)) }))} aria-label={`Proporsi ${b.k}`} />%
              </label>
            ))}
          </div>
          <p className={`catatan ${total === 100 ? '' : 'peringatan'}`}>Total proporsi: <b>{total}%</b>{total === 100 ? '' : ' (harus 100%)'}</p>
        </Kartu>
        <Kartu judul="Anggaran vs Realisasi per Kategori">
          <BarChart kategori={kb.map((b) => b.k)} seri={[
            { nama: 'Anggaran', warna: WARNA.biru, nilai: kb.map((b) => b.anggaran) },
            { nama: 'Realisasi', warna: WARNA.oranye, nilai: kb.map((b) => b.real) },
          ]} />
        </Kartu>
      </div>

      <Kartu judul="Rincian Anggaran per Kategori">
        <div className="gulir">
          <table>
            <thead><tr><th>Kategori</th><th className="n">Proporsi</th><th className="n">Anggaran</th><th className="n">Realisasi</th><th className="n">Selisih</th></tr></thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.k}>
                  <td>{b.k}</td><td className="n">{b.p}%</td><td className="n">{rp(b.anggaran)}</td>
                  <td className="n">{b.real == null ? '-' : rp(b.real)}</td>
                  <td className={`n ${b.selisih == null ? '' : b.selisih < 0 ? 'neg' : 'pos'}`}>{b.selisih == null ? '-' : rp(b.selisih)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td>Total</td><td className="n">{total}%</td><td className="n">{rp((masuk * total) / 100)}</td><td className="n">{rp(keluar)}</td><td className="n">{rp(masuk - keluar)}</td></tr></tfoot>
          </table>
        </div>
        <Catatan>Anggaran = proporsi × total pemasukan bulan terpilih. Selisih positif berarti pengeluaran masih di bawah anggaran, negatif berarti melebihi. Tabungan dan Dana Cadangan bukan pengeluaran, jadi realisasinya kosong. Ubah angka proporsi untuk mencoba pembagian lain.</Catatan>
      </Kartu>
    </>
  )
}
