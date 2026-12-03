import { useMemo, useState } from 'react'
import data from '../data/data.json'
import { rp, sum } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, PilihBulan, Lencana, Catatan } from '../components/Ui'
import { BarChart, Cincin, WARNA } from '../components/Charts'

const POS_KELUAR = [
  { k: 'Jajan/Makanan', warna: WARNA.oranye, defaultPotong: 25, ket: 'Kopi, makan di luar, camilan' },
  { k: 'Transport', warna: WARNA.biru, defaultPotong: 15, ket: 'Bensin, parkir, ongkos' },
  { k: 'Kebutuhan', warna: WARNA.ungu, defaultPotong: 10, ket: 'Potong rambut, keperluan harian' },
]

const PRESET = [
  { id: 'santai', nama: 'Hemat Santai', pot: { 'Jajan/Makanan': 15, Transport: 10, Kebutuhan: 5 } },
  { id: 'seimbang', nama: 'Seimbang (Rekomendasi)', pot: { 'Jajan/Makanan': 25, Transport: 15, Kebutuhan: 10 } },
  { id: 'agresif', nama: 'Fokus Target', pot: { 'Jajan/Makanan': 40, Transport: 20, Kebutuhan: 15 } },
]

export default function Optimasi() {
  const [bulan, setBulan] = useState('all')
  const [potong, setPotong] = useLokal(
    'optimasi-potong-v2',
    Object.fromEntries(POS_KELUAR.map((p) => [p.k, p.defaultPotong]))
  )

  const targetObj = data.tab.find((t) => t.jenis === 'Target')
  const targetDefault = targetObj ? targetObj.jumlah : 1000000
  const tabunganAwal = sum(data.tab.filter((t) => t.jenis === 'Setoran').map((t) => t.jumlah))
  const [target, setTarget] = useLokal('optimasi-target-v2', targetDefault)

  const tx = useMemo(
    () => data.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)),
    [bulan]
  )

  const jumlahBulan = bulan === 'all' ? 3 : 1
  const masuk = sum(tx.map((t) => t.masuk))
  const keluar = sum(tx.map((t) => t.keluar))
  const sisaAktual = masuk - keluar

  const baris = POS_KELUAR.map((p) => {
    const aktual = sum(tx.filter((t) => t.kat === p.k).map((t) => t.keluar))
    const persen = potong[p.k] ?? p.defaultPotong
    const hemat = Math.round((aktual * persen) / 100)
    const setelah = aktual - hemat
    return { ...p, aktual, persen, hemat, setelah }
  })

  const totalHemat = sum(baris.map((b) => b.hemat))
  const keluarBaru = keluar - totalHemat
  const sisaBaru = masuk - keluarBaru
  const hematPerBulan = totalHemat / jumlahBulan
  const sisaPerBulanBaru = sisaBaru / jumlahBulan

  const kekuranganTarget = Math.max(0, target - tabunganAwal)
  const estimasiBulan =
    kekuranganTarget === 0
      ? 0
      : sisaPerBulanBaru > 0
      ? Math.ceil(kekuranganTarget / sisaPerBulanBaru)
      : null

  const totalSaldoProyeksi = tabunganAwal + sisaBaru
  const persenTarget = Math.min(100, (totalSaldoProyeksi / Math.max(1, target)) * 100)

  const terapkanPreset = (preset) => {
    setPotong({ ...preset.pot })
  }

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Model Optimasi: Simulasi Pemangkasan Pengeluaran</h2>
          <p className="sub">
            Atur persentase pemangkasan pada tiap pos pengeluaran untuk melihat tambahan tabungan dan waktu pencapaian target
          </p>
        </div>
        <PilihBulan value={bulan} onChange={setBulan} />
      </div>

      {/* 3 Kartu KPI Utama */}
      <div className="grid g3">
        <Angka
          label={bulan === 'all' ? 'Potensi Penghematan (Sep–Nov)' : 'Potensi Penghematan Bulan Ini'}
          ikon="tabungan"
          nilai={`+${rp(totalHemat)}`}
          warna={WARNA.hijau}
          catatan={bulan === 'all' ? `Rata-rata +${rp(hematPerBulan)} / bulan` : `Pengeluaran turun dari ${rp(keluar)}`}
        />
        <Angka
          label="Proyeksi Sisa Kas Baru"
          ikon="saldo"
          nilai={rp(sisaBaru)}
          warna={sisaBaru >= 0 ? WARNA.biru : WARNA.oranye}
          catatan={`Sebelumnya ${rp(sisaAktual)} (${sisaBaru >= sisaAktual ? '+' : ''}${rp(sisaBaru - sisaAktual)})`}
        />
        <Angka
          label="Estimasi Target Tercapai"
          ikon="optimasi"
          nilai={
            kekuranganTarget === 0
              ? 'Sudah Tercapai'
              : estimasiBulan == null
              ? 'Belum Tercapai'
              : `${estimasiBulan} Bulan`
          }
          warna={WARNA.ungu}
          catatan={`Target ${rp(target)} · Tabungan tercatat ${rp(tabunganAwal)}`}
        />
      </div>

      {/* Grid Utama: Panel Simulasi Slider & Hasil Proyeksi */}
      <div className="grid g2">
        <Kartu
          judul="Simulasi Pemangkasan Pengeluaran"
          sub="Geser persentase penghematan untuk setiap kategori pengeluaran"
          aksi={
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {PRESET.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  className="tombol"
                  onClick={() => terapkanPreset(pr)}
                >
                  {pr.nama}
                </button>
              ))}
            </div>
          }
        >
          <div style={{ display: 'grid', gap: 14, marginTop: 6 }}>
            {baris.map((b) => (
              <div
                key={b.k}
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'var(--lembut)',
                  border: '1px solid var(--garis)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <div>
                    <strong style={{ fontSize: 14.5 }}>{b.k}</strong>
                    <span className="redup" style={{ fontSize: 13, marginLeft: 8 }}>
                      ({rp(b.aktual)})
                    </span>
                  </div>
                  <Lencana jenis={b.persen >= 30 ? 'hijau' : b.persen > 0 ? 'kuning' : 'abu'}>
                    -{b.persen}%
                  </Lencana>
                </div>

                <input
                  type="range"
                  min="0"
                  max="60"
                  step="5"
                  value={b.persen}
                  onChange={(e) =>
                    setPotong((s) => ({ ...s, [b.k]: Number(e.target.value) }))
                  }
                  aria-label={`Persentase pemangkasan ${b.k}`}
                  style={{ width: '100%', accentColor: b.warna, cursor: 'pointer', margin: '8px 0' }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span className="redup">{b.ket}</span>
                  <span>
                    Hemat <b className="pos">+{rp(b.hemat)}</b> → Jadi <b>{rp(b.setelah)}</b>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Kartu>

        <Kartu
          judul="Hasil Proyeksi & Dampak Target"
          sub="Perbandingan arus kas sebelum dan sesudah simulasi hemat"
        >
          <div className="target" style={{ marginBottom: 18 }}>
            <Cincin
              persen={persenTarget}
              warna={WARNA.ungu}
              ukuran={146}
              sub="dari target"
            />
            <dl>
              <div>
                <dt>Target Tabungan</dt>
                <dd style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>Rp</span>
                  <input
                    type="number"
                    min="100000"
                    step="100000"
                    className="angka-in"
                    value={target}
                    onChange={(e) => setTarget(Math.max(0, Number(e.target.value) || 0))}
                    aria-label="Target tabungan"
                  />
                </dd>
              </div>
              <div>
                <dt>Tabungan Tercatat + Sisa Baru</dt>
                <dd className="ungu">{rp(totalSaldoProyeksi)}</dd>
              </div>
              <div>
                <dt>Pengeluaran Sebelum → Sesudah</dt>
                <dd>
                  {rp(keluar)} → <span className="pos">{rp(keluarBaru)}</span>
                </dd>
              </div>
              <div>
                <dt>Rata-rata Sisa Kas / Bulan</dt>
                <dd className={sisaPerBulanBaru >= 0 ? 'pos' : 'neg'}>
                  {rp(sisaPerBulanBaru)} / bln
                </dd>
              </div>
            </dl>
          </div>

          <BarChart
            kategori={baris.map((b) => b.k)}
            seri={[
              { nama: 'Aktual Sekarang', warna: WARNA.oranye, nilai: baris.map((b) => b.aktual) },
              { nama: 'Setelah Pangkas', warna: WARNA.hijau, nilai: baris.map((b) => b.setelah) },
            ]}
          />
        </Kartu>
      </div>

      {/* Tabel Rincian Detail per Pos Pengeluaran */}
      <Kartu
        judul="Rincian Simulasi Penghematan per Kategori"
        sub="Detail selisih anggaran sebelum dan sesudah pemangkasan"
      >
        <div className="gulir">
          <table>
            <thead>
              <tr>
                <th>Kategori Pengeluaran</th>
                <th className="n">Pengeluaran Aktual</th>
                <th className="n">Target Pangkas</th>
                <th className="n">Nominal Dihemat</th>
                <th className="n">Batas Baru</th>
                <th className="n">Batas Harian (30 Hari)</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.k}>
                  <td>
                    <b>{b.k}</b>
                    <div className="redup" style={{ fontSize: 12 }}>{b.ket}</div>
                  </td>
                  <td className="n">{rp(b.aktual)}</td>
                  <td className="n">
                    <Lencana jenis={b.persen > 0 ? 'hijau' : 'abu'}>-{b.persen}%</Lencana>
                  </td>
                  <td className="n pos">+{rp(b.hemat)}</td>
                  <td className="n"><b>{rp(b.setelah)}</b></td>
                  <td className="n redup">{rp(Math.round((b.setelah / jumlahBulan) / 30))}/hari</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total Pengeluaran</td>
                <td className="n">{rp(keluar)}</td>
                <td className="n">-{keluar > 0 ? Math.round((totalHemat / keluar) * 100) : 0}%</td>
                <td className="n pos">+{rp(totalHemat)}</td>
                <td className="n">{rp(keluarBaru)}</td>
                <td className="n">{rp(Math.round((keluarBaru / jumlahBulan) / 30))}/hari</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <Catatan>
          Rumus simulasi: <b>Nominal Dihemat = Pengeluaran Aktual × Persentase Pangkas</b>, dan <b>Batas Baru = Pengeluaran Aktual − Nominal Dihemat</b>. Gunakan tombol preset di atas atau geser masing-masing slider untuk melihat dampaknya terhadap sisa kas dan estimasi waktu tercapainya target tabungan.
        </Catatan>
      </Kartu>
    </>
  )
}
