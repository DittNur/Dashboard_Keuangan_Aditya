// Mencocokkan hasil model JavaScript dengan angka di Power BI.
import data from '../src/data/data.json' with { type: 'json' }
import { buatHarian, modelPengeluaran, modelSaldo } from '../src/lib/models.js'
const h = buatHarian(data.tx)
const m = modelPengeluaran(h, 0.2)
const s7 = modelSaldo(h, 7)
const cek = (nama, nilai, target) => {
  const ok = Math.round(nilai) === target
  console.log(ok ? 'OK  ' : 'BEDA', nama, Math.round(nilai), '(Power BI:', target + ')')
  if (!ok) process.exitCode = 1
}
cek('Exponential Smoothing Desember', m.totalES, 220077)
cek('Regresi Linear Desember', m.totalReg, 77191)
cek('Moving Average 7 hari, saldo 31 Des', s7.maDes, 1216229)
cek('Rolling Regression 7 hari, saldo 31 Des', s7.rrDes, 1098871)
console.log('MAE MA', Math.round(s7.ukMA.mae), 'RR', Math.round(s7.ukRR.mae))
