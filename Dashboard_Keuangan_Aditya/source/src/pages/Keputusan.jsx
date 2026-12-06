import { useMemo, useState } from 'react'
import { buatHarian, modelPengeluaran, rentang, ukuran } from '../lib/models'
import { rp, sum, tgl } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Lencana, Catatan } from '../components/Ui'
import { BarChart, Cincin, WARNA } from '../components/Charts'

const POS_KELUAR = [
  { k: 'Jajan/Makanan', ket: 'Kopi, makan di luar, camilan' },
  { k: 'Transport', ket: 'Bensin, parkir, ongkos' },
  { k: 'Kebutuhan', ket: 'Potong rambut, server, keperluan harian' },
]

export default function Keputusan({ dataset }) {
  const [alpha] = useLokal('alpha', 0.2)
  const [pilihanId, setPilihanId] = useLokal('keputusan-terpilih-v1', 'seimbang')

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const m = useMemo(() => modelPengeluaran(harian, alpha), [harian, alpha])

  const tglAkhirData = harian.akhir || '2026-12-10'
  const sisaDesember = useMemo(
    () => rentang('2026-12-01', '2026-12-31').filter((d) => d > tglAkhirData),
    [tglAkhirData]
  )
  const nSisa = sisaDesember.length
  const N = m.baris.length

  const sisaPred = sisaDesember.map((d, j) => ({
    tgl: d,
    es: m.levelAkhir,
    reg: Math.max(0, m.full.a + m.full.b * (N + 1 + j)),
  }))

  // 1. Output Prediction: Pilih model terbaik (MAE terendah dari 1 Okt - akhir data)
  const rentangUji = m.baris.filter((b) => b.tgl >= '2026-10-01' && b.es != null)
  const ukES = ukuran(rentangUji.map((b) => ({ aktual: b.aktual, pred: b.es })))
  const ukReg = ukuran(rentangUji.map((b) => ({ aktual: b.aktual, pred: b.reg })))
  const modelTerbaik = ukES.mae <= ukReg.mae ? 'Exponential Smoothing' : 'Regresi Linear'

  const aktualDesTercatat = sum(m.baris.filter((b) => b.tgl.startsWith('2026-12')).map((b) => b.aktual))
  const prediksiSisaKeluar = ukES.mae <= ukReg.mae
    ? sum(sisaPred.map((d) => d.es))
    : sum(sisaPred.map((d) => d.reg))
  const estimasiKeluarDesBaseline = Math.round(aktualDesTercatat + prediksiSisaKeluar)

  const totalHari = harian.rows.length || 1
  const rataMasuk = Math.round(sum(harian.rows.map((r) => r.masuk)) / totalHari)
  const saldoTerakhir = harian.rows[harian.rows.length - 1]?.saldo ?? 0
  const estimasiSaldo31DesBaseline = Math.round(saldoTerakhir + rataMasuk * nSisa - prediksiSisaKeluar)

  // Target & Tabungan dari dataset
  const targetObj = dataset.tab.find((t) => t.jenis === 'Target')
  const targetTabungan = targetObj ? targetObj.jumlah : 1000000
  const tabunganTercatat = sum(dataset.tab.filter((t) => t.jenis === 'Setoran').map((t) => t.jumlah))
  const kekuranganTarget = Math.max(0, targetTabungan - tabunganTercatat)

  // Proporsi pengeluaran per kategori dari seluruh histori untuk alokasi batas harian
  const totalKeluarHistori = Math.max(1, sum(dataset.tx.map((t) => t.keluar)))
  const proporsiKategori = useMemo(() => {
    return POS_KELUAR.map((p) => {
      const katSum = sum(dataset.tx.filter((t) => t.kat === p.k).map((t) => t.keluar))
      return { ...p, rasio: katSum / totalKeluarHistori }
    })
  }, [dataset.tx, totalKeluarHistori])

  // 2 & 3. Sintesis Alternatif Keputusan Keuangan (Gabungan Prediction + Optimization + Adaptability)
  const alternatif = useMemo(() => {
    const opsi = [
      {
        id: 'konservatif',
        nama: 'Alternatif A · Status Quo (Tanpa Perubahan)',
        badge: 'Risiko Defisit Target',
        jenisBadge: 'kuning',
        potongPct: 0,
        ekstraMasuk: 0,
        fokus: 'Mempertahankan pola pengeluaran sesuai proyeksi model prediksi saat ini tanpa pemangkasan.',
        aksiUtama: 'Biarkan pengeluaran berjalan sesuai tren historis dan pantau saldo harian.',
      },
      {
        id: 'seimbang',
        nama: 'Alternatif B · Optimal Seimbang (Rekomendasi)',
        badge: 'Paling Realistis',
        jenisBadge: 'hijau',
        potongPct: 20,
        ekstraMasuk: 0,
        fokus: 'Memangkas pos konsumtif (Jajan & Transport) sebesar 20% pada sisa hari Desember tanpa mengganggu kebutuhan pokok.',
        aksiUtama: 'Terapkan batas belanja harian ketat di sisa Desember dan alihkan selisihnya ke tabungan.',
      },
      {
        id: 'akselerasi',
        nama: 'Alternatif C · Akselerasi Target Akhir Tahun',
        badge: 'Surplus Maksimal',
        jenisBadge: 'biru',
        potongPct: 30,
        ekstraMasuk: 150000,
        fokus: 'Kombinasi efisiensi pengeluaran 30% + mencari tambahan pemasukan sampingan (jual item game / freelance) Rp150.000.',
        aksiUtama: 'Kunci anggaran harian & targetkan 1–2 kali penjualan item/jasa sebelum 31 Desember 2026.',
      },
    ]

    return opsi.map((o) => {
      const hematSisaDes = Math.round((prediksiSisaKeluar * o.potongPct) / 100)
      const totalKeluarDes = Math.max(0, estimasiKeluarDesBaseline - hematSisaDes)
      const saldoAkhirDes = estimasiSaldo31DesBaseline + hematSisaDes + o.ekstraMasuk
      const potensiTabunganTotal = tabunganTercatat + Math.max(0, saldoAkhirDes)
      const capaiTargetPct = Math.min(100, (potensiTabunganTotal / Math.max(1, targetTabungan)) * 100)
      const sisaGapTarget = Math.max(0, targetTabungan - potensiTabunganTotal)

      const anggaranSisaTotal = Math.max(0, prediksiSisaKeluar - hematSisaDes)
      const batasHarianTotal = nSisa > 0 ? Math.round(anggaranSisaTotal / nSisa) : 0
      const alokasiPos = proporsiKategori.map((pk) => ({
        kategori: pk.k,
        ket: pk.ket,
        batasTotal: Math.round(anggaranSisaTotal * pk.rasio),
        batasHarian: nSisa > 0 ? Math.round((anggaranSisaTotal * pk.rasio) / nSisa) : 0,
      }))

      return {
        ...o,
        hematSisaDes,
        totalKeluarDes,
        saldoAkhirDes,
        potensiTabunganTotal,
        capaiTargetPct,
        sisaGapTarget,
        batasHarianTotal,
        alokasiPos,
      }
    })
  }, [
    prediksiSisaKeluar,
    estimasiKeluarDesBaseline,
    estimasiSaldo31DesBaseline,
    tabunganTercatat,
    targetTabungan,
    nSisa,
    proporsiKategori,
  ])

  const aktif = alternatif.find((a) => a.id === pilihanId) || alternatif[1]

  return (
    <>
      <div className="bar-atas">
        <div>
          <h2>Sistem Keputusan Keuangan Terpadu</h2>
          <p className="sub">
            Integrasi <b>Prediction</b> ({modelTerbaik}) + <b>Optimization</b> + <b>Adaptability</b> untuk menentukan langkah terbaik hingga 31 Desember 2026
          </p>
        </div>
        <Lencana jenis={aktif.jenisBadge}>Keputusan Aktif: {aktif.nama.split('·')[0].trim()}</Lencana>
      </div>

      {/* Ringkasan Alur 4 Tahap sesuai Kerangka Sistem Keputusan */}
      <div className="grid g4">
        <Angka
          label="1. Data Keuangan"
          ikon="dashboard"
          nilai={`${dataset.tx.length} Tx`}
          warna={WARNA.biru}
          catatan={`Histori hingga ${tgl(tglAkhirData)} · Saldo ${rp(saldoTerakhir)}`}
          kecil
        />
        <Angka
          label="2. Prediction Terbaik"
          ikon="prediksi"
          nilai={rp(estimasiKeluarDesBaseline)}
          warna={WARNA.oranye}
          catatan={`Model ${modelTerbaik} (MAE ${rp(Math.min(ukES.mae, ukReg.mae))}/hr)`}
          kecil
        />
        <Angka
          label="3. Optimization & Adaptif"
          ikon="optimasi"
          nilai={`+${rp(aktif.hematSisaDes + aktif.ekstraMasuk)}`}
          warna={WARNA.ungu}
          catatan={`Batas belanja sisa Des: ${rp(aktif.batasHarianTotal)}/hari`}
          kecil
        />
        <Angka
          label="4. Hasil Keputusan (31 Des)"
          ikon="tabungan"
          nilai={rp(aktif.potensiTabunganTotal)}
          warna={WARNA.hijau}
          catatan={
            aktif.sisaGapTarget === 0
              ? `Target ${rp(targetTabungan)} TERCAPAI 100%`
              : `Kurang ${rp(aktif.sisaGapTarget)} dari target ${rp(targetTabungan)}`
          }
          kecil
        />
      </div>

      {/* Pemilihan Alternatif Keputusan */}
      <Kartu
        judul="Pilih Alternatif Keputusan Keuangan yang Akan Diterapkan"
        sub="Klik salah satu opsi strategi di bawah untuk melihat rincian alokasi batas belanja dan dampak pencapaian target tabunganmu"
      >
        <div className="grid g3" style={{ marginTop: 6 }}>
          {alternatif.map((alt) => {
            const terpilih = alt.id === aktif.id
            return (
              <div
                key={alt.id}
                onClick={() => setPilihanId(alt.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setPilihanId(alt.id)
                }}
                style={{
                  padding: '16px 18px',
                  borderRadius: 16,
                  cursor: 'pointer',
                  background: terpilih
                    ? 'color-mix(in srgb, var(--biru) 10%, var(--kartu))'
                    : 'var(--lembut)',
                  border: terpilih
                    ? '2px solid var(--biru)'
                    : '1px solid var(--garis)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                  transition: 'all 0.15s ease',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <Lencana jenis={alt.jenisBadge}>{alt.badge}</Lencana>
                    {terpilih && <Lencana jenis="hijau">Dipilih</Lencana>}
                  </div>
                  <strong style={{ display: 'block', fontSize: 15, marginBottom: 6 }}>{alt.nama}</strong>
                  <p className="redup" style={{ fontSize: 13, lineHeight: 1.5, margin: 0 }}>
                    {alt.fokus}
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: 10,
                    borderTop: '1px solid var(--garis)',
                    display: 'grid',
                    gap: 4,
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="redup">Batas Pengeluaran Sisa Des:</span>
                    <b>{rp(alt.batasHarianTotal)}/hari</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="redup">Proyeksi Saldo 31 Des:</span>
                    <b className={alt.saldoAkhirDes >= 0 ? 'pos' : 'neg'}>{rp(alt.saldoAkhirDes)}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="redup">Pencapaian Target Tabungan:</span>
                    <b className="ungu">{Math.round(alt.capaiTargetPct)}%</b>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Kartu>

      {/* Detail Rencana Aksi & Alokasi Anggaran dari Keputusan Terpilih */}
      <div className="grid g2">
        <Kartu
          judul={`Rencana Aksi & Batas Anggaran (${aktif.nama.split('·')[1]?.trim() || aktif.nama})`}
          sub={`Alokasi batas pengeluaran otomatis untuk ${nSisa} hari tersisa di bulan Desember 2026`}
        >
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'color-mix(in srgb, var(--hijau) 10%, transparent)',
              border: '1px solid color-mix(in srgb, var(--hijau) 35%, transparent)',
              marginBottom: 14,
              fontSize: 13.5,
            }}
          >
            <strong>Langkah Tindakan:</strong> {aktif.aksiUtama}
          </div>

          <div className="gulir">
            <table>
              <thead>
                <tr>
                  <th>Pos Pengeluaran</th>
                  <th className="n">Plafon Sisa Des ({nSisa} hr)</th>
                  <th className="n">Batas Maksimal / Hari</th>
                </tr>
              </thead>
              <tbody>
                {aktif.alokasiPos.map((pos) => (
                  <tr key={pos.kategori}>
                    <td>
                      <b>{pos.kategori}</b>
                      <div className="redup" style={{ fontSize: 12 }}>{pos.ket}</div>
                    </td>
                    <td className="n">{rp(pos.batasTotal)}</td>
                    <td className="n"><b>{rp(pos.batasHarian)}/hari</b></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total Plafon Pengeluaran</td>
                  <td className="n">{rp(sum(aktif.alokasiPos.map((p) => p.batasTotal)))}</td>
                  <td className="n">{rp(aktif.batasHarianTotal)}/hari</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Kartu>

        <Kartu
          judul="Evaluasi Pencapaian Target Tabungan Akhir Tahun"
          sub={`Tabungan tercatat ${rp(tabunganTercatat)} + proyeksi sisa kas akhir Desember`}
        >
          <div className="target" style={{ marginBottom: 16 }}>
            <Cincin
              persen={aktif.capaiTargetPct}
              warna={aktif.capaiTargetPct >= 100 ? WARNA.hijau : WARNA.biru}
              ukuran={146}
              sub="dari target"
            />
            <dl>
              <div>
                <dt>Target Akhir Tahun 2026</dt>
                <dd>{rp(targetTabungan)}</dd>
              </div>
              <div>
                <dt>Tabungan Sudah Disetor</dt>
                <dd className="ungu">{rp(tabunganTercatat)} (Kurang {rp(kekuranganTarget)})</dd>
              </div>
              <div>
                <dt>Proyeksi Total Dana 31 Des</dt>
                <dd className="pos">{rp(aktif.potensiTabunganTotal)}</dd>
              </div>
              <div>
                <dt>Status Keputusan</dt>
                <dd>
                  {aktif.sisaGapTarget === 0
                    ? 'Target tercapai penuh sebelum tahun berganti'
                    : `Perlu tambahan ${rp(aktif.sisaGapTarget)} lagi untuk 100%`}
                </dd>
              </div>
            </dl>
          </div>

          <BarChart
            kategori={alternatif.map((a) => a.nama.split('·')[0].trim())}
            seri={[
              {
                nama: 'Proyeksi Total Dana (Tabungan + Saldo 31 Des)',
                warna: WARNA.hijau,
                nilai: alternatif.map((a) => a.potensiTabunganTotal),
              },
              {
                nama: 'Target Tabungan (Rp1.000.000)',
                warna: WARNA.ungu,
                nilai: alternatif.map(() => targetTabungan),
              },
            ]}
          />
          <Catatan>
            Setiap alternatif menggabungkan proyeksi model <b>{modelTerbaik}</b> dengan skenario penghematan dan tambahan pemasukan agar keputusan keuanganmu terukur secara kuantitatif.
          </Catatan>
        </Kartu>
      </div>
    </>
  )
}
