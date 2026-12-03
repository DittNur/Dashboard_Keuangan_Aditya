// Semua perhitungan model. Rumusnya sama dengan measure DAX di Power BI.
import { sum } from './format.js'

const hariKe = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const rentang = (awal, akhir) => {
  const out = []; let d = awal
  while (d <= akhir) { out.push(d); d = hariKe(d, 1) }
  return out
}

/** Data harian dari transaksi: tanggal, pemasukan, pengeluaran, saldo kumulatif (tanpa saldo awal). */
export function buatHarian(tx) {
  const awal = tx.reduce((m, t) => (t.tgl < m ? t.tgl : m), tx[0].tgl)
  const akhir = tx.reduce((m, t) => (t.tgl > m ? t.tgl : m), tx[0].tgl)
  const tgls = rentang(awal, akhir)
  const masuk = new Map(), keluar = new Map()
  tx.forEach((t) => {
    masuk.set(t.tgl, (masuk.get(t.tgl) || 0) + t.masuk)
    keluar.set(t.tgl, (keluar.get(t.tgl) || 0) + t.keluar)
  })
  let s = 0
  const rows = tgls.map((d) => {
    const m = masuk.get(d) || 0, k = keluar.get(d) || 0
    s += m - k
    return { tgl: d, masuk: m, keluar: k, saldo: s }
  })
  return { awal, akhir, rows }
}

/* ---------- Regresi linear (kuadrat terkecil) ---------- */
export function regresi(ys) {
  const n = ys.length
  let sx = 0, sy = 0, sxy = 0, sxx = 0
  ys.forEach((y, i) => { const x = i + 1; sx += x; sy += y; sxy += x * y; sxx += x * x })
  const den = n * sxx - sx * sx
  const b = den === 0 ? 0 : (n * sxy - sx * sy) / den
  const a = (sy - b * sx) / n
  return { a, b }
}

/* ---------- Exponential Smoothing ---------- */
/** Level setelah tiap hari. Awal = hari pertama (sama dengan rumus DAX). */
export function levelES(ys, alpha) {
  let s = ys[0]
  return ys.map((v) => (s = alpha * v + (1 - alpha) * s))
}

/** Backtest pengeluaran: prediksi hari ke-i hanya dari data sebelum hari itu. */
export function modelPengeluaran(harian, alpha = 0.2, minData = 7) {
  const ys = harian.rows.map((r) => r.keluar)
  const lvl = levelES(ys, alpha)
  const N = ys.length
  const baris = harian.rows.map((r, i) => {
    if (i < minData) return { tgl: r.tgl, aktual: r.keluar, es: null, reg: null }
    const { a, b } = regresi(ys.slice(0, i))
    return { tgl: r.tgl, aktual: r.keluar, es: lvl[i - 1], reg: Math.max(0, a + b * (i + 1)) }
  })
  const full = regresi(ys)
  const levelAkhir = lvl[N - 1]
  const desember = rentang('2026-12-01', '2026-12-31').map((d, j) => ({
    tgl: d, es: levelAkhir, reg: Math.max(0, full.a + full.b * (N + 1 + j)),
  }))
  return {
    alpha, baris, desember, full, levelAkhir, lvl,
    totalES: levelAkhir * 31,
    totalReg: sum(desember.map((d) => d.reg)),
    garisReg: ys.map((_, i) => full.a + full.b * (i + 1)),
  }
}

/** Ukuran kesalahan untuk daftar {aktual, pred}. */
export function ukuran(pasangan) {
  const v = pasangan.filter((p) => p.pred != null)
  if (!v.length) return { mae: 0, rmse: 0, n: 0 }
  const e = v.map((p) => p.pred - p.aktual)
  return {
    n: v.length,
    mae: sum(e.map(Math.abs)) / v.length,
    rmse: Math.sqrt(sum(e.map((x) => x * x)) / v.length),
  }
}

/* ---------- Model adaptif: saldo ---------- */
export function modelSaldo(harian, P = 7, mulai = '2026-11-01') {
  const rows = harian.rows
  const idx = new Map(rows.map((r, i) => [r.tgl, i]))
  const S = (d) => rows[idx.get(d)].saldo
  const akhir = harian.akhir
  const maPred = (d) => {
    const basis = d <= akhir ? hariKe(d, -1) : akhir
    const awalJendela = hariKe(basis, -P)
    const sAwal = idx.has(awalJendela) ? S(awalJendela) : 0
    return S(basis) + ((S(basis) - sAwal) / P) * (idx_selisih(basis, d))
  }
  const rrPred = (d) => {
    const basis = d <= akhir ? hariKe(d, -1) : akhir
    const pts = []
    for (let i = 0; i < P; i++) {
      const dd = hariKe(basis, -(P - 1) + i)
      if (idx.has(dd)) pts.push([i + 1, S(dd)])
    }
    const n = pts.length
    const sx = sum(pts.map((p) => p[0])), sy = sum(pts.map((p) => p[1]))
    const sxy = sum(pts.map((p) => p[0] * p[1])), sxx = sum(pts.map((p) => p[0] * p[0]))
    const den = n * sxx - sx * sx
    const b = den === 0 ? 0 : (n * sxy - sx * sy) / den
    return S(basis) + b * idx_selisih(basis, d)
  }
  const tgls = rentang(harian.awal, '2026-12-31')
  const seri = tgls.map((d) => ({
    tgl: d,
    aktual: d <= akhir ? S(d) : null,
    ma: d >= mulai ? maPred(d) : null,
    rr: d >= mulai ? rrPred(d) : null,
  }))
  const uji = rows.filter((r) => r.tgl >= mulai)
  return {
    P, seri,
    maDes: maPred('2026-12-31'), rrDes: rrPred('2026-12-31'),
    ukMA: ukuran(uji.map((r) => ({ aktual: r.saldo, pred: maPred(r.tgl) }))),
    ukRR: ukuran(uji.map((r) => ({ aktual: r.saldo, pred: rrPred(r.tgl) }))),
  }
}
const idx_selisih = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)
