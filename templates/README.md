# Template dokumen klien

Quotation, kontrak, invois dan resit berlogo **Shahr Studio** dalam saiz A4. Setiap dokumen ada versi Inggeris dan versi BM.

| Inggeris | BM | Guna bila |
| --- | --- | --- |
| `quotation.html` | `quotation-bm.html` | Bagi harga kepada klien |
| `contract.html` | `contract-bm.html` | Klien setuju, sebelum mula kerja |
| `invoice.html` | `invoice-bm.html` | Minta bayaran deposit atau baki |
| `receipt.html` | `receipt-bm.html` | Bayaran dah diterima |

## Cara guna

1. Clone atau download repo, kemudian buka fail `.html` dalam Chrome. Tak perlu install apa-apa.
2. Klik mana-mana teks dan taip. Ruang kuning belum diisi. Jumlah dikira sendiri.
3. Tukar ke dokumen lain melalui menu atas. Maklumat klien dan item ikut sekali.
4. Tekan **EN** atau **BM** untuk tukar bahasa. Tarikh dan peringkat bayaran asal ikut bertukar, tapi teks yang Shah taip sendiri (contoh: nama item) kekal.
5. Dalam invois dan resit, pilih bayaran yang berkenaan (contoh: Deposit) di menu atas.
6. Tekan **Cetak / PDF**, pilih "Save as PDF" dan matikan "Headers and footers".
7. Tekan **Simpan data** untuk simpan fail `.json` klien tu. **Buka data** untuk sambung kemudian. **Baru** untuk klien seterusnya.

Emel, telefon, nombor IC/SSM dan akaun bank Shah diisi sekali saja, dan pelayar akan ingat.

## Jangan commit data klien

Repo ini **public**. Simpan fail `.json` dan PDF klien dalam `templates/klien/` (git abaikan folder ni) atau di luar repo.

## Tukar terma asal

Tempoh sah quotation, tempoh bayar, peratus deposit, revisi dan support ada di bahagian atas `assets/doc.js`. Ayat terma ada dalam fail `.html` masing-masing. Kalau ubah terma, ubah dalam versi Inggeris dan BM sekali.

## Isi secara automatik

`contoh.json` menunjukkan semua medan. Untuk isi melalui skrip atau Claude, buka fail `.html` dengan Playwright, panggil `docs.load(data)`, kemudian `page.pdf({ preferCSSPageSize: true, printBackground: true })`.

## Sebelum guna

- Kontrak ini draf umum, bukan nasihat guaman. Minta peguam semak sebelum guna untuk projek besar.
- Tandatangan satu versi bahasa sahaja, supaya tak ada percanggahan antara versi Inggeris dan BM.
- Kontrak perlu disetem dalam 30 hari selepas tandatangan. Dalam kontrak ini, klien yang bayar. Semak kadar dengan [LHDN](https://www.hasil.gov.my/en/stamp-duty/).
- Invois di sini ialah invois biasa, bukan e-Invois MyInvois yang disahkan LHDN.
- Isi SST hanya kalau berdaftar SST. Kalau 0, baris SST tak dicetak.

Logo ada dalam `assets/`: `logo.svg` (hitam), `logo-white.svg` (putih), `logo-marker.svg` (putih dengan separuh atas ikon berwarna kuning, untuk latar gelap) dan `icon.png`.

Warna jenama: hitam `#0A0A0A`, putih `#FFFFFF`, kuning penanda `#FFE23D`, kelabu `#5F5F5F`, garisan `#E2E2E0`, latar lembut `#F5F5F3`. Kuning hanya untuk benda paling penting (butang utama, jumlah perlu dibayar), sentiasa di belakang teks hitam. Kontrak tak guna kuning langsung. Jangan guna untuk teks atas putih.
