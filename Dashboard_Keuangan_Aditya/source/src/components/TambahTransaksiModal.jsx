import { useState } from 'react'
import { rp } from '../lib/format'
import { Lencana } from './Ui'

const KATEGORI_KELUAR = ['Jajan/Makanan', 'Transport', 'Kebutuhan', 'Lainnya']
const KATEGORI_MASUK = ['Uang Harian', 'Penjualan Game', 'Tabungan', 'Lainnya']
const AKUN_LIST = ['Cash', 'Blu BCA']

export default function TambahTransaksiModal({ terbuka, onTutup, onTambah, defaultTanggal }) {
  const hariIni = new Date().toISOString().slice(0, 10)
  const [tgl, setTgl] = useState(defaultTanggal || hariIni)
  const [tipe, setTipe] = useState('Keluar')
  const [kat, setKat] = useState('Jajan/Makanan')
  const [akun, setAkun] = useState('Cash')
  const [ket, setKet] = useState('')
  const [nominal, setNominal] = useState('')
  const [suksesMsg, setSuksesMsg] = useState('')
  const [galat, setGalat] = useState('')

  if (!terbuka) return null

  const gantiTipe = (tipeBaru) => {
    setTipe(tipeBaru)
    setKat(tipeBaru === 'Masuk' ? 'Uang Harian' : 'Jajan/Makanan')
    setGalat('')
  }

  const submitForm = (e, tutupSetelah = true) => {
    e.preventDefault()
    const nilai = Number(String(nominal).replace(/[^0-9]/g, ''))
    if (!tgl) {
      setGalat('Tanggal wajib diisi.')
      return
    }
    if (!nilai || nilai <= 0) {
      setGalat('Masukkan nominal lebih dari Rp0.')
      return
    }
    if (!ket.trim()) {
      setGalat('Keterangan transaksi wajib diisi (misal: Pembelian Makanan).')
      return
    }

    onTambah({
      tgl,
      tipe,
      kat,
      akun,
      ket: ket.trim(),
      nominal: nilai,
    })

    setGalat('')
    setKet('')
    setNominal('')

    if (tutupSetelah) {
      setSuksesMsg('')
      onTutup()
    } else {
      setSuksesMsg(`Tersimpan: ${ket.trim()} (${rp(nilai)})`)
      setTimeout(() => setSuksesMsg(''), 3000)
    }
  }

  const daftarKategori = tipe === 'Masuk' ? KATEGORI_MASUK : KATEGORI_KELUAR

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tambah Data Keuangan Harian"
      onClick={onTutup}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(8, 13, 24, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="kartu"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(500px, 100%)',
          maxHeight: '92vh',
          overflowY: 'auto',
          margin: 0,
          padding: '22px 24px',
        }}
      >
        <header style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 18 }}>Tambah Transaksi Harian</h3>
            <p className="sub-kartu">
              Catat langsung tanpa membuka Excel — otomatis memperbarui grafik, prediksi, dan keputusan
            </p>
          </div>
          <button type="button" className="tombol" onClick={onTutup} aria-label="Tutup">
            Tutup
          </button>
        </header>

        {/* Toggle Tipe Transaksi */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className="tombol"
            onClick={() => gantiTipe('Keluar')}
            style={
              tipe === 'Keluar'
                ? {
                    background: 'var(--oranye)',
                    color: '#fff',
                    borderColor: 'var(--oranye)',
                    fontWeight: 600,
                    flex: 1,
                  }
                : { flex: 1 }
            }
          >
            − Pengeluaran (Keluar)
          </button>
          <button
            type="button"
            className="tombol"
            onClick={() => gantiTipe('Masuk')}
            style={
              tipe === 'Masuk'
                ? {
                    background: 'var(--hijau)',
                    color: '#fff',
                    borderColor: 'var(--hijau)',
                    fontWeight: 600,
                    flex: 1,
                  }
                : { flex: 1 }
            }
          >
            + Pemasukan (Masuk)
          </button>
        </div>

        <form onSubmit={(e) => submitForm(e, true)} style={{ display: 'grid', gap: 12 }}>
          <div className="grid g2" style={{ gap: 10 }}>
            <label style={{ display: 'grid', gap: 5, fontSize: 13 }}>
              <span className="redup">Tanggal Transaksi</span>
              <input
                type="date"
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                required
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--garis)',
                  background: 'var(--lembut)',
                  color: 'inherit',
                  font: 'inherit',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: 5, fontSize: 13 }}>
              <span className="redup">Metode Bayar / Akun</span>
              <select
                value={akun}
                onChange={(e) => setAkun(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--garis)',
                  background: 'var(--lembut)',
                  color: 'inherit',
                  font: 'inherit',
                }}
              >
                {AKUN_LIST.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid g2" style={{ gap: 10 }}>
            <label style={{ display: 'grid', gap: 5, fontSize: 13 }}>
              <span className="redup">Kategori</span>
              <select
                value={kat}
                onChange={(e) => setKat(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--garis)',
                  background: 'var(--lembut)',
                  color: 'inherit',
                  font: 'inherit',
                }}
              >
                {daftarKategori.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 5, fontSize: 13 }}>
              <span className="redup">Nominal (Rp)</span>
              <input
                type="number"
                min="100"
                step="100"
                placeholder="Contoh: 25000"
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                required
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--garis)',
                  background: 'var(--lembut)',
                  color: 'inherit',
                  font: 'inherit',
                  fontWeight: 600,
                }}
              />
            </label>
          </div>

          <label style={{ display: 'grid', gap: 5, fontSize: 13 }}>
            <span className="redup">Keterangan Transaksi</span>
            <input
              type="text"
              placeholder={
                tipe === 'Keluar'
                  ? 'Contoh: Pembelian Makanan, Bensin, Kuota Internet'
                  : 'Contoh: Uang Harian, Penjualan Item Game'
              }
              value={ket}
              onChange={(e) => setKet(e.target.value)}
              required
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--garis)',
                background: 'var(--lembut)',
                color: 'inherit',
                font: 'inherit',
              }}
            />
          </label>

          {kat === 'Tabungan' && (
            <div style={{ fontSize: 12.5 }}>
              <Lencana jenis="ungu">Info</Lencana>{' '}
              <span className="redup">
                Kategori <b>Tabungan</b> otomatis menambah progres cincin <b>Target Tabungan Akhir Tahun</b>.
              </span>
            </div>
          )}

          {galat && (
            <p className="catatan peringatan" style={{ margin: 0 }}>
              {galat}
            </p>
          )}

          {suksesMsg && (
            <p
              style={{
                margin: 0,
                padding: '8px 12px',
                borderRadius: 10,
                background: 'color-mix(in srgb, var(--hijau) 14%, transparent)',
                color: 'var(--hijau)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              ✓ {suksesMsg}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="tombol"
              onClick={(e) => submitForm(e, false)}
              title="Simpan transaksi ini lalu isi transaksi berikutnya"
            >
              Simpan & Tambah Lagi
            </button>
            <button
              type="submit"
              className="tombol"
              style={{
                background: 'var(--biru)',
                color: '#fff',
                borderColor: 'var(--biru)',
                fontWeight: 600,
              }}
            >
              Simpan Transaksi
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
