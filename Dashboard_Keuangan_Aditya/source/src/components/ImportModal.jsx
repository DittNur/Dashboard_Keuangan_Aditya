import { useRef, useState } from 'react'
import { exportKeExcel, parseFileKeuangan } from '../lib/useKeuanganData'
import { rp, sum, tgl } from '../lib/format'
import { Lencana } from './Ui'

export default function ImportModal({ terbuka, onTutup, dataset, onSimpan, onReset }) {
  const inputRef = useRef(null)
  const [mode, setMode] = useState('replace') // 'replace' | 'append'
  const [pratinjau, setPratinjau] = useState(null)
  const [galat, setGalat] = useState('')
  const [sedangBaca, setSedangBaca] = useState(false)

  if (!terbuka) return null

  const tanganiFile = async (file) => {
    if (!file) return
    setGalat('')
    setSedangBaca(true)
    try {
      const hasil = await parseFileKeuangan(file)
      setPratinjau(hasil)
    } catch (err) {
      setPratinjau(null)
      setGalat(err?.message || 'Gagal membaca file. Pastikan format Excel/CSV sesuai.')
    } finally {
      setSedangBaca(false)
    }
  }

  const konfirmasiImport = () => {
    if (!pratinjau) return
    onSimpan(pratinjau, mode)
    setPratinjau(null)
    setGalat('')
    onTutup()
  }

  const totalMasukBaru = pratinjau ? sum(pratinjau.tx.map((t) => t.masuk)) : 0
  const totalKeluarBaru = pratinjau ? sum(pratinjau.tx.map((t) => t.keluar)) : 0
  const totalTabBaru = pratinjau
    ? sum(pratinjau.tab.filter((t) => t.jenis === 'Setoran').map((t) => t.jumlah))
    : 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import Data Keuangan"
      onClick={onTutup}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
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
          width: 'min(580px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          margin: 0,
          padding: '22px 24px',
        }}
      >
        <header style={{ marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 18 }}>Import & Export Data Keuangan</h3>
            <p className="sub-kartu">
              Unggah <b>DATA_KEUANGAN_AdityaNurrohmat_Sep_Des_2026.xlsx</b> (atau CSV/Excel lain) untuk langsung memperbarui semua angka & grafik
            </p>
          </div>
          <button type="button" className="tombol" onClick={onTutup} aria-label="Tutup">
            Tutup
          </button>
        </header>

        {/* Status Dataset Aktif */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            background: 'var(--lembut)',
            border: '1px solid var(--garis)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12 }} className="redup">Sumber Data Aktif Saat Ini</div>
            <strong style={{ fontSize: 13.5 }}>{dataset.sumber}</strong>
            <div style={{ fontSize: 12 }} className="redup">
              {dataset.tx.length} transaksi operasional · {dataset.tab.filter((t) => t.jenis === 'Setoran').length} catatan tabungan
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="tombol"
              onClick={() => exportKeExcel(dataset)}
              title="Unduh data aktif dalam format Excel baru (.xlsx)"
            >
              Unduh Excel
            </button>
            {dataset.kustom && (
              <button
                type="button"
                className="tombol"
                onClick={() => {
                  onReset()
                  setPratinjau(null)
                }}
                style={{ color: 'var(--merah)' }}
              >
                Reset Bawaan
              </button>
            )}
          </div>
        </div>

        {/* Pilihan Mode Import */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            className="tombol"
            onClick={() => setMode('replace')}
            style={
              mode === 'replace'
                ? { background: 'var(--biru)', color: '#fff', borderColor: 'var(--biru)', fontWeight: 600, flex: 1 }
                : { flex: 1 }
            }
          >
            Ganti Semua Data
          </button>
          <button
            type="button"
            className="tombol"
            onClick={() => setMode('append')}
            style={
              mode === 'append'
                ? { background: 'var(--biru)', color: '#fff', borderColor: 'var(--biru)', fontWeight: 600, flex: 1 }
                : { flex: 1 }
            }
          >
            Gabungkan (Tambah Baru)
          </button>
        </div>

        {/* Area Drop / Pilih File */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            tanganiFile(e.dataTransfer.files?.[0])
          }}
          onClick={() => inputRef.current?.click()}
          style={{
            border: '1.5px dashed var(--biru)',
            borderRadius: 14,
            padding: '22px 16px',
            textAlign: 'center',
            cursor: 'pointer',
            background: 'color-mix(in srgb, var(--biru) 6%, transparent)',
            marginBottom: 12,
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.json"
            style={{ display: 'none' }}
            onChange={(e) => tanganiFile(e.target.files?.[0])}
          />
          <strong style={{ display: 'block', fontSize: 14.5, marginBottom: 4 }}>
            {sedangBaca ? 'Membaca file...' : 'Klik untuk pilih file Excel / CSV atau tarik ke sini'}
          </strong>
          <small className="redup">
            Otomatis mengenali format baru (<b>Tanggal, Kategori, Tipe Transaksi, Metode Bayar, Keterangan, Nominal, Catatan</b>) maupun format lama
          </small>
        </div>

        {galat && (
          <p className="catatan peringatan" style={{ marginBottom: 10 }}>
            {galat}
          </p>
        )}

        {/* Pratinjau File sebelum Diterapkan */}
        {pratinjau && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: 'var(--lembut)',
              border: '1px solid var(--garis)',
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: 14 }}>Pratinjau: {pratinjau.sumber}</strong>
              <Lencana jenis="hijau">{pratinjau.tx.length} transaksi siap</Lencana>
            </div>
            <div style={{ fontSize: 13, display: 'grid', gap: 4 }}>
              <div>
                Rentang tanggal:{' '}
                <b>
                  {tgl(pratinjau.tx[0].tgl)} – {tgl(pratinjau.tx[pratinjau.tx.length - 1].tgl)}
                </b>
              </div>
              <div>
                Total Pemasukan: <b className="pos">+{rp(totalMasukBaru)}</b> · Total Pengeluaran:{' '}
                <b className="neg">-{rp(totalKeluarBaru)}</b>
              </div>
              <div>
                Tabungan Terdeteksi: <b className="ungu">{rp(totalTabBaru)}</b>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="tombol" onClick={() => setPratinjau(null)}>
                Batal
              </button>
              <button
                type="button"
                className="tombol"
                onClick={konfirmasiImport}
                style={{ background: 'var(--hijau)', color: '#fff', borderColor: 'var(--hijau)', fontWeight: 600 }}
              >
                Terapkan ke Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
