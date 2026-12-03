import { NAMA_BULAN } from '../lib/format'

export const Kartu = ({ judul, children, className = '', aksi }) => (
  <section className={`kartu ${className}`}>
    {(judul || aksi) && <header><h3>{judul}</h3>{aksi}</header>}
    {children}
  </section>
)

export const Angka = ({ label, nilai, warna, kecil, catatan }) => (
  <section className="kartu angka">
    <span className="label"><i style={{ background: warna || 'var(--abu)' }} />{label}</span>
    <strong className={kecil ? 'kecil' : ''}>{nilai}</strong>
    {catatan && <small>{catatan}</small>}
  </section>
)

export const PilihBulan = ({ value, onChange, termasukDesember = false }) => (
  <select className="pilih" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Pilih bulan">
    <option value="all">Semua bulan (Sep–Nov)</option>
    {Object.entries(NAMA_BULAN).filter(([k]) => termasukDesember || k !== '2026-12').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
  </select>
)

export const Lencana = ({ jenis, children }) => <span className={`lencana ${jenis}`}>{children}</span>

export const Catatan = ({ children }) => <p className="catatan">{children}</p>
