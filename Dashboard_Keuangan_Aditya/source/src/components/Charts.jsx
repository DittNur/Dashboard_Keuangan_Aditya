import { useId, useMemo, useRef, useState } from 'react'
import { rp, tgl, NAMA_BULAN } from '../lib/format'

export const WARNA = { biru: '#3B82F6', oranye: '#F97316', hijau: '#10B981', ungu: '#8B5CF6', abu: '#94A3B8', navy: '#4F46E5' }

function tickBagus(min, max, n = 5) {
  if (min === max) max = min + 1
  const kasar = (max - min) / (n - 1)
  const mag = Math.pow(10, Math.floor(Math.log10(kasar)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= kasar)
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step
  const t = []
  for (let v = lo; v <= hi + 1e-9; v += step) t.push(v)
  return t
}

/** Grafik garis dengan tooltip. seri: [{nama, warna, nilai[], putus?, tebal?}] */
export function LineChart({ x, seri, tinggi = 260, garisVertikal, label, area = false }) {
  const gid = useId().replace(/:/g, '')
  const W = 1000, H = tinggi, m = { l: 92, r: 16, t: 10, b: 26 }
  const iw = W - m.l - m.r, ih = H - m.t - m.b
  const wrap = useRef(null)
  const [hover, setHover] = useState(null)

  const { ticks, X, Y } = useMemo(() => {
    const semua = seri.flatMap((s) => s.nilai.filter((v) => v != null))
    const ticks = tickBagus(Math.min(0, ...semua), Math.max(...semua))
    const y0 = ticks[0], y1 = ticks[ticks.length - 1], n = x.length
    return {
      ticks,
      X: (i) => m.l + (n > 1 ? (i / (n - 1)) * iw : 0),
      Y: (v) => m.t + ih - ((v - y0) / (y1 - y0)) * ih,
    }
  }, [x, seri, tinggi])

  const labelBulan = []
  let terakhir = ''
  x.forEach((d, i) => { const k = d.slice(0, 7); if (k !== terakhir) { terakhir = k; labelBulan.push([i, (NAMA_BULAN[k] || k).replace(' 2026', '')]) } })

  const gerak = (e) => {
    const svg = e.currentTarget.ownerSVGElement
    const r = svg.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const i = Math.max(0, Math.min(x.length - 1, Math.round(((px - m.l) / iw) * (x.length - 1))))
    const w = wrap.current.getBoundingClientRect()
    setHover({ i, px: e.clientX - w.left, py: e.clientY - w.top, lebar: w.width })
  }

  return (
    <div className="chart" ref={wrap}>
      <div className="legend">
        {seri.map((s) => (
          <span key={s.nama}><i style={{ background: s.warna, opacity: s.putus ? 0.7 : 1 }} />{s.nama}</span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label || 'Grafik garis'}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} className={t === 0 ? 'sumbu0' : 'kisi'} />
            <text x={m.l - 8} y={Y(t) + 4} textAnchor="end" className="tick">{rp(t)}</text>
          </g>
        ))}
        {labelBulan.map(([i, t]) => (
          <text key={t} x={X(i)} y={H - 6} className="tick" textAnchor={i === 0 ? 'start' : 'middle'}>{t}</text>
        ))}
        {garisVertikal != null && (
          <g>
            <line x1={X(garisVertikal)} x2={X(garisVertikal)} y1={m.t} y2={m.t + ih} className="penanda" />
            <text x={X(garisVertikal) + 6} y={m.t + 12} className="tick">data berakhir</text>
          </g>
        )}
        {area && <defs>{seri.map((s, k) => (
          <linearGradient key={k} id={`${gid}${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={s.warna} stopOpacity=".28" /><stop offset="1" stopColor={s.warna} stopOpacity="0" /></linearGradient>
        ))}</defs>}
        {area && seri.map((s, k) => s.nilai.every((v) => v != null) && (
          <path key={'a' + k} d={s.nilai.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('') + `L${X(s.nilai.length - 1)},${Y(0)}L${X(0)},${Y(0)}Z`} fill={`url(#${gid}${k})`} />
        ))}
        {seri.map((s) => {
          let d = '', pen = false
          s.nilai.forEach((v, i) => {
            if (v == null) { pen = false; return }
            d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true
          })
          return <path key={s.nama} d={d} fill="none" stroke={s.warna} strokeWidth={s.tebal || 2.2} strokeDasharray={s.putus ? '6 5' : undefined} strokeLinejoin="round" strokeLinecap="round" />
        })}
        {hover && (
          <g>
            <line x1={X(hover.i)} x2={X(hover.i)} y1={m.t} y2={m.t + ih} className="penanda" />
            {seri.filter((s) => s.nilai[hover.i] != null).map((s) => (
              <circle key={s.nama} cx={X(hover.i)} cy={Y(s.nilai[hover.i])} r="4.5" fill={s.warna} stroke="var(--kartu)" strokeWidth="1.5" />
            ))}
          </g>
        )}
        <rect x={m.l} y={m.t} width={iw} height={ih} fill="transparent" onMouseMove={gerak} onMouseLeave={() => setHover(null)} />
      </svg>
      {hover && (
        <div className="tooltip" style={{ left: hover.px > hover.lebar - 230 ? hover.px - 224 : hover.px + 14, top: Math.max(0, hover.py - 30) }}>
          <b>{tgl(x[hover.i])}</b>
          {seri.filter((s) => s.nilai[hover.i] != null).map((s) => (
            <div key={s.nama}><i style={{ background: s.warna }} />{s.nama}<span>{rp(s.nilai[hover.i])}</span></div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Batang berkelompok. seri: [{nama, warna, nilai[]}] */
export function BarChart({ kategori, seri }) {
  const W = 640, H = 300, m = { l: 88, r: 8, t: 10, b: 34 }
  const iw = W - m.l - m.r, ih = H - m.t - m.b
  const mx = Math.max(1, ...seri.flatMap((s) => s.nilai))
  const ticks = tickBagus(0, mx, 5), top = ticks[ticks.length - 1]
  const Y = (v) => m.t + ih - (v / top) * ih
  const gw = iw / kategori.length, bw = Math.min(52, gw / (seri.length + 1))
  return (
    <div className="chart">
      <div className="legend">{seri.map((s) => <span key={s.nama}><i style={{ background: s.warna, height: 10 }} />{s.nama}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} className="kisi" />
            <text x={m.l - 8} y={Y(t) + 4} textAnchor="end" className="tick">{rp(t)}</text>
          </g>
        ))}
        {kategori.map((k, i) => {
          const cx = m.l + gw * i + gw / 2
          return (
            <g key={k}>
              {seri.map((s, j) => {
                const xx = cx - (seri.length * bw) / 2 + j * bw
                return (
                  <path key={s.nama} d={batangBulat(xx, Y(s.nilai[i]), bw - 4, Math.max(0, ih + m.t - Y(s.nilai[i])), 7)} fill={s.warna}>
                    <title>{k} · {s.nama}: {rp(s.nilai[i])}</title>
                  </path>
                )
              })}
              <text x={cx} y={H - 8} textAnchor="middle" className="tick">{k}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** Donat. item: [{nama, nilai, warna}] */
export function Donat({ item, formatNilai, tanpaDaftar }) {
  const total = item.reduce((s, i) => s + i.nilai, 0) || 1
  const R = 62, K = 2 * Math.PI * R
  let off = 0
  return (
    <div className="donat">
      <svg viewBox="0 0 220 220" role="img" aria-label="Diagram donat proporsi">
        <g transform="translate(110,110) rotate(-90)" fill="none" strokeWidth="34">
          {item.map((i) => {
            const l = (i.nilai / total) * K
            const el = <circle key={i.nama} r={R} stroke={i.warna} strokeDasharray={`${l} ${K - l}`} strokeDashoffset={-off}><title>{i.nama}: {(i.nilai / total * 100).toFixed(0)}%</title></circle>
            off += l
            return el
          })}
        </g>
      </svg>
      {!tanpaDaftar && <ul>
        {item.map((i) => (
          <li key={i.nama}><i style={{ background: i.warna }} />{i.nama}<b>{formatNilai ? formatNilai(i) : `${(i.nilai / total * 100).toFixed(0)}%`}</b></li>
        ))}
      </ul>}
    </div>
  )
}

/** Batang dengan sudut atas membulat. */
function batangBulat(x, y, w, h, r) {
  r = Math.min(r, w / 2, h)
  if (h <= 0) return ''
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

/** Pie chart penuh. item: [{nama, nilai, warna}] — hanya nilai positif yang digambar. */
export function Pie({ item, ukuran = 190 }) {
  const [aktif, setAktif] = useState(null)
  const pos = item.filter((i) => i.nilai > 0)
  const total = pos.reduce((s, i) => s + i.nilai, 0)
  if (!total) return <p className="catatan">Belum ada saldo positif untuk ditampilkan.</p>
  const R = 90, cx = 100, cy = 100
  let sudut = -Math.PI / 2
  const irisan = pos.map((i) => {
    const a = (i.nilai / total) * Math.PI * 2
    const a0 = sudut, a1 = sudut + a; sudut = a1
    const mid = (a0 + a1) / 2
    const p = (ang) => [cx + R * Math.cos(ang), cy + R * Math.sin(ang)]
    const [x0, y0] = p(a0), [x1, y1] = p(a1)
    const d = pos.length === 1
      ? `M${cx - R},${cy}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0Z`
      : `M${cx},${cy}L${x0},${y0}A${R},${R} 0 ${a > Math.PI ? 1 : 0} 1 ${x1},${y1}Z`
    return { ...i, d, mid, persen: (i.nilai / total) * 100 }
  })
  return (
    <div className="pie">
      <svg viewBox="0 0 200 200" width={ukuran} height={ukuran} role="img" aria-label="Pie chart komposisi saldo">
        {irisan.map((i) => (
          <g key={i.nama} onMouseEnter={() => setAktif(i.nama)} onMouseLeave={() => setAktif(null)}
             style={{ transform: aktif === i.nama ? `translate(${Math.cos(i.mid) * 5}px,${Math.sin(i.mid) * 5}px)` : 'none', transition: 'transform .2s' }}>
            <path d={i.d} fill={i.warna} stroke="var(--kartu)" strokeWidth="3"><title>{i.nama}: {rp(i.nilai)} ({i.persen.toFixed(0)}%)</title></path>
            {i.persen > 9 && <text x={cx + R * 0.6 * Math.cos(i.mid)} y={cy + R * 0.6 * Math.sin(i.mid) + 5} textAnchor="middle" className="pie-teks">{i.persen.toFixed(0)}%</text>}
          </g>
        ))}
      </svg>
      <ul>
        {item.map((i) => (
          <li key={i.nama} className={aktif === i.nama ? 'on' : ''}>
            <i style={{ background: i.warna }} />
            <span>{i.nama}</span>
            <b className={i.nilai < 0 ? 'neg' : ''}>{rp(i.nilai)}</b>
            <small>{i.nilai > 0 ? `${((i.nilai / total) * 100).toFixed(0)}%` : 'saldo negatif, tidak masuk pie'}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Cincin progres. */
export function Cincin({ persen, warna = WARNA.ungu, ukuran = 150, teks, sub }) {
  const R = 52, K = 2 * Math.PI * R, p = Math.max(0, Math.min(100, persen))
  return (
    <div className="cincin" style={{ width: ukuran, height: ukuran }}>
      <svg viewBox="0 0 120 120" width={ukuran} height={ukuran} role="img" aria-label={`Progres ${p.toFixed(0)} persen`}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--lembut)" strokeWidth="11" />
        <circle cx="60" cy="60" r={R} fill="none" stroke={warna} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(p / 100) * K} ${K}`} transform="rotate(-90 60 60)" />
      </svg>
      <div><strong>{teks ?? `${p.toFixed(0)}%`}</strong>{sub && <small>{sub}</small>}</div>
    </div>
  )
}

/** Sparkline kecil dari deret angka. */
export function Spark({ nilai, warna }) {
  const id = useId().replace(/:/g, '')
  if (!nilai || nilai.length < 2) return null
  const W = 110, H = 34, mn = Math.min(...nilai), mx = Math.max(...nilai), r = mx - mn || 1
  const pts = nilai.map((v, i) => [(i / (nilai.length - 1)) * W, H - 3 - ((v - mn) / r) * (H - 8)])
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={warna} stopOpacity=".3" /><stop offset="1" stopColor={warna} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d}L${W},${H}L0,${H}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={warna} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
