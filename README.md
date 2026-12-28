# Converty

Alat dokumen yang berjalan di peramban. Berkas tidak pernah diunggah ke server.

| Halaman | Fungsi |
| --- | --- |
| `gabung.html` | Gabung PDF dan foto |
| `kompres.html` | Kompres PDF |
| `word-pdf.html` | Word (.docx) ke PDF |
| `gambar-pdf.html` | Gambar ke PDF |
| `pdf-gambar.html` | PDF ke PNG/JPG |
| `sign.html` | Tanda tangan |
| `meterai.html` | Periksa dokumen dan tandai ruang sebelum pembubuhan e-Meterai resmi |

- `app.js`: bahasa, pratinjau, daftar berkas, konversi, dan hasil (dipakai semua halaman)
- `placer.js`: menaruh tanda tangan atau penanda di halaman
- `style.css`: tampilan

Tidak perlu proses build. Jalankan lokal dengan `python3 -m http.server`.

Converty tidak membubuhkan e-Meterai. e-Meterai yang sah hanya diterbitkan lewat distributor resmi Peruri.
