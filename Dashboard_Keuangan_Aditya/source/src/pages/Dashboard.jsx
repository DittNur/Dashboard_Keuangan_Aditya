import { useMemo, useState } from 'react'
import { buatHarian } from '../lib/models'
import { rp, tgl, sum } from '../lib/format'
import { Kartu, Angka, PilihBulan, Lencana } from '../components/Ui'
import { LineChart, Pie, Cincin, WARNA } from '../components/Charts'
import Icon from '../components/Icon'

const kumulatif = (a) => { let s = 0; return a.map((v) => (s += v)) }

function Rincian({ baris, total, warna }) {
  if (!baris.length) return <p className="catatan">Belum ada data.</p>
  return baris.map(([k, v]) => (
    <div className="rincian" key={k}>
      <div><span>{k}</span><span><b>{rp(v)}</b> <em>{Math.round((v / total) * 100)}%</em></span></div>
      <div className="batang"><div style={{ width: `${(v / total) * 100}%`, background: warna }} /></div>
    </div>
  ))
}

export default function Dashboard({ dataset, bukaImport, bukaTambah, onHapusManual }) {
  const [bulan, setBulan] = useState('all')
  const [cari, setCari] = useState('')

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const tx = useMemo(() => dataset.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)), [dataset.tx, bulan])
  const masuk = sum(tx.map((t) => t.masuk)), keluar = sum(tx.map((t) => t.keluar))
  const akun = (a) => sum(tx.filter((t) => t.akun === a).map((t) => t.masuk - t.keluar))

  const baris = harian.rows.filter((r) => bulan === 'all' || r.tgl.startsWith(bulan))
  const kategori = (f) => {
    const o = {}
    tx.forEach((t) => { const v = f(t); if (v > 0) o[t.kat] = (o[t.kat] || 0) + v })
    return Object.entries(o).sort((a, b) => b[1] - a[1])
  }
  const setor = dataset.tab.filter((t) => t.jenis === 'Setoran')
  const target = dataset.tab.find((t) => t.jenis === 'Target') || { jumlah: 1000000 }
  const tabungan = sum(setor.map((t) => t.jumlah))
  const persen = Math.min(100, (tabungan / Math.max(1, target.jumlah)) * 100)
  const q = cari.toLowerCase()
  const daftar = tx.filter((t) => !q || (t.ket + t.kat + t.akun).toLowerCase().includes(q)).slice().reverse()

  const rentangTeks = dataset.tx.length > 0
    ? `${tgl(dataset.tx[0].tgl)} – ${tgl(dataset.tx[dataset.tx.length - 1].tgl)}`
    : 'Belum ada transaksi'

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Ringkasan Keuangan</h2>
          <p className="sub">{rentangTeks} · Sumber: <b>{dataset.sumber}</b></p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="tombol"
            onClick={bukaTambah}
            style={{
              background: 'var(--biru)',
              color: '#fff',
              borderColor: 'var(--biru)',
              fontWeight: 600,
            }}
          >
            + Tambah Transaksi
          </button>
          <button type="button" className="tombol" onClick={bukaImport}>
            Import / Export Excel
          </button>
          <PilihBulan value={bulan} onChange={setBulan} termasukDesember />
        </div>
      </div>

      <div className="grid g3">
        <Angka label="Total Pemasukan" ikon="masuk" nilai={rp(masuk)} warna={WARNA.hijau} spark={kumulatif(baris.map((r) => r.masuk))} />
        <Angka label="Total Pengeluaran" ikon="keluar" nilai={rp(keluar)} warna={WARNA.oranye} spark={kumulatif(baris.map((r) => r.keluar))} />
        <Angka label="Sisa Saldo" ikon="saldo" nilai={rp(masuk - keluar)} warna={WARNA.biru} catatan="Pemasukan dikurangi pengeluaran" spark={kumulatif(baris.map((r) => r.masuk - r.keluar))} />
      </div>

      <div className="grid g2">
        <Kartu judul="Komposisi Sisa Saldo" sub="Pembagian saldo antara Blu BCA dan Cash">
          <Pie item={[
            { nama: 'Blu BCA', nilai: akun('Blu BCA'), warna: WARNA.biru },
            { nama: 'Cash', nilai: akun('Cash'), warna: WARNA.oranye },
          ]} />
        </Kartu>
        <Kartu judul="Target Tabungan Akhir Tahun" sub="Tabungan terpisah dari sisa saldo">
          <div className="target">
            <Cincin persen={persen} warna={WARNA.ungu} sub="tercapai" />
            <dl>
              <div><dt>Tabungan saat ini</dt><dd>{rp(tabungan)}</dd></div>
              <div><dt>Target 31 Des 2026</dt><dd>{rp(target.jumlah)}</dd></div>
              <div><dt>Kurang</dt><dd className="ungu">{rp(Math.max(0, target.jumlah - tabungan))}</dd></div>
            </dl>
          </div>
        </Kartu>
      </div>

      <Kartu judul="Pemasukan dan Pengeluaran Harian" sub="Hover pada grafik untuk melihat angka tiap hari">
        <LineChart area x={baris.map((r) => r.tgl)} label="Pemasukan dan pengeluaran harian" seri={[
          { nama: 'Pemasukan', warna: WARNA.hijau, nilai: baris.map((r) => r.masuk) },
          { nama: 'Pengeluaran', warna: WARNA.oranye, nilai: baris.map((r) => r.keluar) },
        ]} />
      </Kartu>

      <div className="grid g2">
        <Kartu judul="Detail Kategori Pengeluaran"><Rincian baris={kategori((t) => t.keluar)} total={keluar || 1} warna={WARNA.oranye} /></Kartu>
        <Kartu judul="Detail Kategori Pemasukan"><Rincian baris={kategori((t) => t.masuk)} total={masuk || 1} warna={WARNA.hijau} /></Kartu>
      </div>

      <Kartu judul="Detail Transaksi" aksi={
        <label className="cari-wrap"><Icon nama="cari" ukuran={16} />
          <input className="cari" type="search" placeholder="Cari transaksi atau kategori…" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>}>
        <div className="gulir">
          <table>
            <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Kategori</th><th>Akun</th><th className="n">Nominal</th></tr></thead>
            <tbody>
              {daftar.map((t, i) => (
                <tr key={t.id || i}>
                  <td className="redup">{tgl(t.tgl)}</td>
                  <td>
                    {t.ket}{' '}
                    {t.manual && <Lencana jenis="biru">baru</Lencana>}
                    {t.simulasi && <Lencana jenis="abu">simulasi</Lencana>}
                  </td>
                  <td><Lencana jenis={t.masuk > 0 ? 'hijau' : 'netral'}>{t.kat}</Lencana></td>
                  <td className="redup">{t.akun}</td>
                  <td className={`n ${t.masuk > 0 ? 'pos' : ''}`}>
                    {t.masuk > 0 ? '+' : '-'}{rp(t.masuk > 0 ? t.masuk : t.keluar)}
                    {t.manual && onHapusManual && (
                      <button
                        type="button"
                        onClick={() => onHapusManual(t.id)}
                        title="Hapus transaksi baru ini"
                        style={{
                          marginLeft: 8,
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--merah)',
                          cursor: 'pointer',
                          fontWeight: 700,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>
    </>
  )
}
