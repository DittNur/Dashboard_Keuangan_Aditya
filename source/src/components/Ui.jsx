import { NAMA_BULAN } from '../lib/format'
import Icon from './Icon'
import { Spark } from './Charts'

export const Kartu = ({ judul, sub, children, className = '', aksi }) => (
  <section className={`kartu ${className}`}>
    {(judul || aksi) && (
      <header>
        <div><h3>{judul}</h3>{sub && <p className="sub-kartu">{sub}</p>}</div>
        {aksi}
      </header>
    )}
    {children}
  </section>
)

/** Kartu angka: ikon berwarna, nilai besar, catatan kecil, dan sparkline opsional. */
export const Angka = ({ label, nilai, warna = 'var(--biru)', ikon, kecil, catatan, spark }) => (
  <section className="kartu angka" style={{ '--w': warna }}>
    <div className="angka-atas">
      <span className="chip">{ikon ? <Icon nama={ikon} ukuran={18} /> : <i />}</span>
      <span className="label">{label}</span>
    </div>
    <strong className={kecil ? 'kecil' : ''}>{nilai}</strong>
    <div className="angka-bawah">
      {catatan && <small>{catatan}</small>}
      {spark && <Spark nilai={spark} warna={warna} />}
    </div>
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
