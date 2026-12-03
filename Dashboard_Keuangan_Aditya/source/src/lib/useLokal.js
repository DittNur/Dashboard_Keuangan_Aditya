import { useEffect, useState } from 'react'

/** useState yang disimpan di localStorage (aman jika penyimpanan diblokir). */
export function useLokal(kunci, awal) {
  const [nilai, setNilai] = useState(() => {
    try { const s = localStorage.getItem(kunci); return s ? JSON.parse(s) : awal } catch { return awal }
  })
  useEffect(() => { try { localStorage.setItem(kunci, JSON.stringify(nilai)) } catch { /* abaikan */ } }, [kunci, nilai])
  return [nilai, setNilai]
}
