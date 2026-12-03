DASHBOARD KEUANGAN PRIBADI - ADITYA
===================================

CARA MEMBUKA (paling mudah)
  Klik dua kali  Dashboard_Keuangan.html  -> terbuka di browser (Chrome/Edge/Firefox).
  Tidak perlu internet, tidak perlu instalasi.

ISI HALAMAN
  1. Dashboard        Ringkasan pemasukan, pengeluaran, sisa saldo, pie chart komposisi
                      saldo (Blu BCA vs Cash), progres target tabungan, kategori, dan
                      detail transaksi.
                      Ada pilihan bulan dan kotak pencarian.
  2. Model Prediksi   Prediksi pengeluaran Desember 2026 dari data Sep-Nov dengan
                      Exponential Smoothing dan Regresi Linear. Ada tabel per hari
                      (pengeluaran asli vs prediksi, plus selisihnya). Untuk Desember,
                      isi pengeluaran asli per hari di kolom "Asli"; selisih dihitung otomatis.
  3. Model Adaptif    Prediksi sisa saldo akhir Desember dengan Moving Average dan
                      Rolling Regression (jendela 7/14/21 hari bisa diganti).
  4. Model Optimasi   Alokasi pemasukan ke pos anggaran berdasarkan proporsi
                      (bisa diubah), dibandingkan dengan pengeluaran sebenarnya.

TAMPILAN
  Modern minimalis, ada tema terang dan gelap (tombol di sidebar; mengikuti pengaturan
  perangkat secara otomatis). Di HP menu pindah ke bawah.

CATATAN DATA
  - Data September dan 15-30 November adalah SIMULASI (diberi label di tabel transaksi).
  - Saldo dihitung sebagai pemasukan - pengeluaran sejak 1 September, tanpa saldo awal.
  - Pie chart saldo hanya menggambar saldo yang positif; jika saldo suatu akun negatif
    pada bulan terpilih, nilainya tetap tampil di daftar tetapi tidak masuk pie.
  - Tabungan tidak dihitung sebagai pemasukan dan terpisah dari sisa saldo.
  - Angka prediksi sama dengan yang ada di Power BI (dicek otomatis, lihat "npm test").

ISI FOLDER
  Dashboard_Keuangan.html     Website siap pakai (hasil build, satu file).
  data/                       File Excel sumber data.
  source/                     Kode sumber React (Vite).

MENGUBAH ATAU MENGEMBANGKAN (opsional, butuh Node.js 18+)
  cd source
  npm install
  npm run dev        # jalankan mode pengembangan di http://localhost:5173
  npm run build      # hasilnya di dist/index.html (satu file)
  npm test           # cek angka model terhadap angka Power BI

MEMPERBARUI DATA DARI EXCEL
  cd source
  python3 scripts/export_data.py ../data/Finances_Excel_Aditya.xlsx
  npm run build
  (membutuhkan Python dengan paket openpyxl)
  Catatan: tanggal akhir data dan angka Power BI di "npm test" menyesuaikan file terbaru;
  jika datanya berubah, angka target di scripts/cek-model.mjs perlu diperbarui.
