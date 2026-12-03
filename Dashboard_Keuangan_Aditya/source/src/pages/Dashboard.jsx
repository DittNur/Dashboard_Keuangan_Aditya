import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { buatHarian } from '../lib/models'
import { rp, tgl, sum } from '../lib/format'
import { Kartu, Angka, PilihBulan, Lencana } from '../components/Ui'
import { LineChart, WARNA } from '../components/Charts'

const harian = buatHarian(data.tx)

function Rincian({ baris, total, warna }) {
  if (!baris.length) return <p className="catatan">Belum ada data.</p>
  return baris.map(([k, v]) => (
    <div className="rincian" key={k}>
      <div><span>{k}</span><span>{rp(v)} · {Math.round((v / total) * 100)}%</span></div>
      <div className="batang"><div style={{ width: `${(v / total) * 100}%`, background: warna }} /></div>
    </div>
  ))
}

export default function Dashboard() {
  const [bulan, setBulan] = useState('all')
  const [cari, setCari] = useState('')
  const tx = useMemo(() => data.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)), [bulan])
  const masuk = sum(tx.map((t) => t.masuk)), keluar = sum(tx.map((t) => t.keluar))
  const akun = (a) => sum(tx.filter((t) => t.akun === a).map((t) => t.masuk - t.keluar))

  const baris = harian.rows.filter((r) => bulan === 'all' || r.tgl.startsWith(bulan))
  const kategori = (f) => {
    const o = {}
    tx.forEach((t) => { const v = f(t); if (v > 0) o[t.kat] = (o[t.kat] || 0) + v })
    return Object.entries(o).sort((a, b) => b[1] - a[1])
  }
  const setor = data.tab.filter((t) => t.jenis === 'Setoran')
  const target = data.tab.find((t) => t.jenis === 'Target')
  const tabungan = sum(setor.map((t) => t.jumlah))
  const persen = Math.min(100, (tabungan / target.jumlah) * 100)
  const q = cari.toLowerCase()
  const daftar = tx.filter((t) => !q || (t.ket + t.kat + t.akun).toLowerCase().includes(q)).slice().reverse()

  return (
    <>
      <div className="bar-atas">
        <div><h2>Ringkasan Keuangan</h2><p className="sub">1 September – 30 November 2026</p></div>
        <PilihBulan value={bulan} onChange={setBulan} />
      </div>

      <div className="grid g3">
        <Angka label="Total Pemasukan" nilai={rp(masuk)} warna={WARNA.hijau} />
        <Angka label="Total Pengeluaran" nilai={rp(keluar)} warna={WARNA.oranye} />
        <Angka label="Sisa Saldo" nilai={rp(masuk - keluar)} warna={WARNA.biru} catatan="Pemasukan dikurangi pengeluaran" />
      </div>

      <div className="grid g3">
        <Angka label="Saldo Blu BCA" nilai={rp(akun('Blu BCA'))} kecil />
        <Angka label="Saldo Cash" nilai={rp(akun('Cash'))} kecil />
        <section className="kartu angka">
          <span className="label"><i style={{ background: WARNA.ungu }} />Target Tabungan Akhir Tahun</span>
          <strong className="kecil">{rp(tabungan)} <small>dari {rp(target.jumlah)}</small></strong>
          <div className="batang tebal"><div style={{ width: `${persen}%`, background: WARNA.ungu }} /></div>
          <small>{persen.toFixed(0)}% tercapai · kurang {rp(target.jumlah - tabungan)}. Tabungan terpisah dari sisa saldo.</small>
        </section>
      </div>

      <Kartu judul="Pemasukan dan Pengeluaran Harian">
        <LineChart x={baris.map((r) => r.tgl)} label="Pemasukan dan pengeluaran harian" seri={[
          { nama: 'Pemasukan', warna: WARNA.hijau, nilai: baris.map((r) => r.masuk) },
          { nama: 'Pengeluaran', warna: WARNA.oranye, nilai: baris.map((r) => r.keluar) },
        ]} />
      </Kartu>

      <div className="grid g2">
        <Kartu judul="Detail Kategori Pengeluaran"><Rincian baris={kategori((t) => t.keluar)} total={keluar || 1} warna={WARNA.oranye} /></Kartu>
        <Kartu judul="Detail Kategori Pemasukan"><Rincian baris={kategori((t) => t.masuk)} total={masuk || 1} warna={WARNA.hijau} /></Kartu>
      </div>

      <Kartu judul="Detail Transaksi" aksi={<input className="cari" type="search" placeholder="Cari transaksi atau kategori…" value={cari} onChange={(e) => setCari(e.target.value)} />}>
        <div className="gulir">
          <table>
            <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Kategori</th><th>Akun</th><th className="n">Nominal</th></tr></thead>
            <tbody>
              {daftar.map((t, i) => (
                <tr key={i}>
                  <td>{tgl(t.tgl)}</td>
                  <td>{t.ket} {t.simulasi && <Lencana jenis="abu">simulasi</Lencana>}</td>
                  <td>{t.kat}</td><td>{t.akun}</td>
                  <td className={`n ${t.masuk > 0 ? 'pos' : ''}`}>{t.masuk > 0 ? '+' : '-'}{rp(t.masuk > 0 ? t.masuk : t.keluar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>
    </>
  )
}
