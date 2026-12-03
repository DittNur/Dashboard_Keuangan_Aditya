export const rp = (n) => {
  if (n == null || Number.isNaN(n)) return '-'
  const v = Math.round(n)
  return (v < 0 ? '-' : '') + 'Rp' + Math.abs(v).toLocaleString('id-ID')
}
export const tgl = (iso, opsi = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', opsi)
export const tglPendek = (iso) => tgl(iso, { day: 'numeric', month: 'short' })
export const sum = (a) => a.reduce((x, y) => x + y, 0)
export const NAMA_BULAN = {
  '2026-09': 'September 2026', '2026-10': 'Oktober 2026',
  '2026-11': 'November 2026', '2026-12': 'Desember 2026',
}
