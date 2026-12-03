import { useEffect, useState } from 'react'
import Dashboard from './pages/Dashboard'
import Prediksi from './pages/Prediksi'
import Adaptif from './pages/Adaptif'
import Optimasi from './pages/Optimasi'

const HALAMAN = [
  { id: 'dashboard', nama: 'Dashboard', ikon: '▦', komponen: Dashboard },
  { id: 'prediksi', nama: 'Model Prediksi', ikon: '↗', komponen: Prediksi },
  { id: 'adaptif', nama: 'Model Adaptif', ikon: '⟳', komponen: Adaptif },
  { id: 'optimasi', nama: 'Model Optimasi', ikon: '%', komponen: Optimasi },
]
const dariHash = () => (HALAMAN.find((h) => h.id === location.hash.slice(1)) || HALAMAN[0]).id

export default function App() {
  const [aktif, setAktif] = useState(dariHash)
  const [tema, setTema] = useState(() => { try { return localStorage.getItem('tema') || '' } catch { return '' } })
  useEffect(() => { const f = () => setAktif(dariHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => {
    if (tema) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema
    try { localStorage.setItem('tema', tema) } catch { /* abaikan */ }
  }, [tema])
  const Halaman = HALAMAN.find((h) => h.id === aktif).komponen

  return (
    <div className="app">
      <aside>
        <div className="merek"><span>Rp</span><div><b>Keuangan Aditya</b><small>Dashboard pribadi</small></div></div>
        <nav aria-label="Halaman">
          {HALAMAN.map((h) => (
            <a key={h.id} href={`#${h.id}`} className={h.id === aktif ? 'on' : ''} aria-current={h.id === aktif ? 'page' : undefined}><span aria-hidden>{h.ikon}</span>{h.nama}</a>
          ))}
        </nav>
        <button className="tombol tema" onClick={() => setTema((t) => (t === 'gelap' ? 'terang' : 'gelap'))}>◐ Ganti tema</button>
      </aside>
      <main key={aktif}><Halaman /></main>
    </div>
  )
}
