import { useEffect, useState } from 'react'
import Dashboard from './pages/Dashboard'
import Prediksi from './pages/Prediksi'
import Adaptif from './pages/Adaptif'
import Optimasi from './pages/Optimasi'
import Icon from './components/Icon'
import ImportModal from './components/ImportModal'
import { useKeuanganData } from './lib/useKeuanganData'

const HALAMAN = [
  { id: 'dashboard', nama: 'Dashboard', ikon: 'dashboard', komponen: Dashboard },
  { id: 'prediksi', nama: 'Prediksi', ikon: 'prediksi', komponen: Prediksi },
  { id: 'adaptif', nama: 'Adaptif', ikon: 'adaptif', komponen: Adaptif },
  { id: 'optimasi', nama: 'Optimasi', ikon: 'optimasi', komponen: Optimasi },
]
const dariHash = () => (HALAMAN.find((h) => h.id === location.hash.slice(1)) || HALAMAN[0]).id
const gelapSistem = () => window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches

export default function App() {
  const [aktif, setAktif] = useState(dariHash)
  const [modalImport, setModalImport] = useState(false)
  const { dataset, simpanDataset, resetDataset } = useKeuanganData()

  const [tema, setTema] = useState(() => { try { return localStorage.getItem('tema') || '' } catch { return '' } })
  useEffect(() => { const f = () => setAktif(dariHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => {
    if (tema) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema
    try { localStorage.setItem('tema', tema) } catch { /* abaikan */ }
  }, [tema])
  const gelap = tema ? tema === 'gelap' : gelapSistem()
  const Halaman = HALAMAN.find((h) => h.id === aktif).komponen

  return (
    <div className="app">
      <aside>
        <div className="merek"><span>Rp</span><div><b>Keuangan Aditya</b><small>Dashboard pribadi</small></div></div>
        <nav aria-label="Halaman">
          {HALAMAN.map((h) => (
            <a key={h.id} href={`#${h.id}`} className={h.id === aktif ? 'on' : ''} aria-current={h.id === aktif ? 'page' : undefined}>
              <Icon nama={h.ikon} ukuran={20} /><span>{h.nama}</span>
            </a>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', display: 'grid', gap: 8 }}>
          <button
            type="button"
            className="tema"
            onClick={() => setModalImport(true)}
            aria-label="Import data Excel atau CSV"
            style={{
              marginTop: 0,
              background: 'color-mix(in srgb, var(--biru) 12%, transparent)',
              color: 'var(--biru)',
              borderColor: 'color-mix(in srgb, var(--biru) 30%, transparent)',
              fontWeight: 600,
            }}
          >
            <Icon nama="masuk" ukuran={19} />
            <span>Import Data</span>
          </button>

          <button
            type="button"
            className="tema"
            style={{ marginTop: 0 }}
            onClick={() => setTema(gelap ? 'terang' : 'gelap')}
            aria-label="Ganti tema"
          >
            <Icon nama={gelap ? 'matahari' : 'bulan'} ukuran={19} /><span>{gelap ? 'Tema terang' : 'Tema gelap'}</span>
          </button>
        </div>
      </aside>

      <main key={`${aktif}-${dataset.sumber}-${dataset.tx.length}`}>
        <Halaman dataset={dataset} bukaImport={() => setModalImport(true)} />
      </main>

      <ImportModal
        terbuka={modalImport}
        onTutup={() => setModalImport(false)}
        dataset={dataset}
        onSimpan={simpanDataset}
        onReset={resetDataset}
      />
    </div>
  )
}
