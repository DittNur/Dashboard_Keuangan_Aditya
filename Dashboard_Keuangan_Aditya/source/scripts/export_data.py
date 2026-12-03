"""Ekspor data dari Excel ke src/data/data.json.
Pakai:  python3 scripts/export_data.py path/ke/Finances_Excel_Aditya.xlsx
Sheet yang dibaca: Checking - BofA + HYSA (transaksi bank/cash) dan Tabungan.
"""
import json, sys, openpyxl
src = sys.argv[1]
wb = openpyxl.load_workbook(src, data_only=True)
tx = []
for nama in ['Checking - BofA', 'HYSA']:
    for r in list(wb[nama].iter_rows(values_only=True))[1:]:
        if r[1] is None:
            continue
        tx.append(dict(akun=r[0], tgl=r[1].strftime('%Y-%m-%d'), ket=r[2], kat=r[3],
                       masuk=r[4] or 0, keluar=r[5] or 0, simulasi='Simulasi' in (r[7] or '')))
tx.sort(key=lambda t: t['tgl'])
tab = [dict(tgl=r[0].strftime('%Y-%m-%d'), ket=r[1], jenis=r[2], jumlah=r[3])
       for r in list(wb['Tabungan'].iter_rows(values_only=True))[1:] if r[0]]
json.dump(dict(tx=tx, tab=tab), open('src/data/data.json', 'w'), ensure_ascii=False, indent=1)
print(len(tx), 'transaksi,', len(tab), 'baris tabungan')
