# Template dokumen klien

Quotation, kontrak, invois dan resit berlogo **Shah.** dalam saiz A4. Dokumen ditulis dalam bahasa Inggeris, sama macam website.

| Fail | Guna bila |
| --- | --- |
| `quotation.html` | Bagi harga kepada klien |
| `contract.html` | Klien setuju, sebelum mula kerja |
| `invoice.html` | Minta bayaran deposit atau baki |
| `receipt.html` | Bayaran dah diterima |

## Cara guna

1. Clone atau download repo, kemudian buka fail `.html` dalam Chrome. Tak perlu install apa-apa.
2. Klik mana-mana teks dan taip. Ruang kuning belum diisi. Jumlah dikira sendiri.
3. Tukar ke dokumen lain melalui menu atas. Maklumat klien dan item ikut sekali.
4. Dalam invois dan resit, pilih bayaran yang berkenaan (contoh: Deposit) di menu atas.
5. Tekan **Cetak / PDF**, pilih "Save as PDF" dan matikan "Headers and footers".
6. Tekan **Simpan data** untuk simpan fail `.json` klien tu. **Buka data** untuk sambung kemudian. **Baru** untuk klien seterusnya.

Emel, telefon, nombor IC/SSM dan akaun bank Shah diisi sekali saja, dan pelayar akan ingat.

## Jangan commit data klien

Repo ini **public**. Simpan fail `.json` dan PDF klien dalam `templates/klien/` (git abaikan folder ni) atau di luar repo.

## Tukar terma asal

Tempoh sah quotation, tempoh bayar, peratus deposit, revisi dan support ada di bahagian atas `assets/doc.js`. Ayat terma ada dalam fail `.html` masing-masing.

## Isi secara automatik

`contoh.json` menunjukkan semua medan. Untuk isi melalui skrip atau Claude, buka fail `.html` dengan Playwright, panggil `docs.load(data)`, kemudian `page.pdf({ preferCSSPageSize: true, printBackground: true })`.

## Sebelum guna

- Kontrak ini draf umum, bukan nasihat guaman. Minta peguam semak sebelum guna untuk projek besar.
- Kontrak perkhidmatan mungkin perlu dimatikan setem. Semak dengan [LHDN](https://www.hasil.gov.my/en/stamp-duty/).
- `invoice.html` ialah invois biasa, bukan e-Invois MyInvois yang disahkan LHDN.
- Isi SST hanya kalau berdaftar SST. Kalau 0, baris SST tak dicetak.

Logo ada dalam `assets/`: `logo.svg` (hitam), `logo-white.svg` (putih) dan `icon.png`.
