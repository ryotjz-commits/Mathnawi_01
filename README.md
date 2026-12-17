# Matsnawi Reader — Starter

Fondasi aplikasi pembaca Matsnawi berbasis Vite + Vanilla JavaScript + Capacitor Android.

## Yang tersedia
- Reader teks berbasis JSON sesuai format `id`, `title`, `inggris`, `indo`, dan `description` (`src/data/bab1-sub1.json`)
- Membuka file EPUB lokal dengan epub.js
- Navigasi bab, ukuran teks, tema terang/gelap
- Menyimpan progres dan bookmark di localStorage
- Layout mobile-first
- Build APK debug melalui GitHub Actions

## Jalankan lokal
Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev
```

## Build APK melalui GitHub Actions
1. Buat repository GitHub baru.
2. Upload seluruh isi folder starter ini ke branch `main`.
3. Buka tab **Actions** dan izinkan workflow jika GitHub meminta.
4. Jalankan workflow **Build Android APK** melalui tombol **Run workflow**, atau push commit ke `main`.
5. Setelah selesai, buka hasil workflow dan unduh artifact `matsnawi-reader-debug-apk`.
6. Ekstrak artifact ZIP; file di dalamnya adalah `app-debug.apk`.

Workflow menghasilkan **APK debug untuk pengujian**, belum APK release yang ditandatangani untuk distribusi publik.

## Format data JSON
Format JSON utama berupa array objek bait. Setiap objek dapat memiliki `id`, `title`, `inggris`, `indo`, dan `description`. `description` mendukung format HTML sederhana seperti `<b>`, `<i>`, `<u>`, dan `<br>`. Reader juga tetap menerima format lama berbentuk `{ title, author, chapters }`.

## Catatan EPUB
EPUB dibuka dari penyimpanan perangkat dan dirender di dalam aplikasi. EPUB tidak otomatis dikonversi menjadi bait JSON. Untuk versi awal, EPUB dibaca sebagai dokumen dengan alur baca sendiri.

## Catatan penting
- Folder `android/` sengaja tidak disimpan di repo; workflow membuat proyek Android saat build.
- Dependency versi dipatok di `package.json`; setelah `npm install`, sebaiknya commit juga `package-lock.json` agar build berikutnya lebih konsisten.
- Jangan masukkan teks terjemahan berhak cipta ke repo publik kecuali Anda memiliki izin yang sesuai.


## Fitur navigasi lanjutan
- Daftar isi menampilkan bait per bab dan dapat langsung menuju bait pilihan.
- Pencarian mencakup teks Indonesia, Inggris, penjelasan, dan nomor bait.
- Penanda buku mendukung banyak bait, dapat dibuka kembali, dan dapat dihapus.
- Progres baca terakhir disimpan otomatis di perangkat.

\n## Rak Buku dan detail bait\n\n- Ketuk judul Matsnawi di header untuk membuka Rak Buku.\n- Tambahkan naskah melalui tombol Tambahkan JSON.\n- JSON tambahan disimpan secara lokal di perangkat (localStorage), tidak dikirim ke server.\n- Format array bait (`id`, `title`, `inggris`, `indo`, `description`) dan format buku `{ title, chapters }` didukung.\n- Teks Inggris dan keterangan disembunyikan secara default. Ketuk tombol kecil `EN` atau `CATATAN` untuk menampilkannya.\n- File bawaan berada di `src/data/bab1-sub1.json`.\n

## Struktur Rak Buku: Bab dan Subbab

Rak buku utama dikendalikan oleh `src/data/library.json`. Susun koleksi dengan hierarki `books` -> `sections`. Setiap `section` menunjuk ke satu file JSON melalui properti `file`. Contoh:

```json
{
  "books": [
    {
      "id": "book-1",
      "title": "Bab 1 — Suling Bambu",
      "sections": [
        {
          "id": "bab1-sub1",
          "title": "Subbab 1 — Suling Bambu",
          "file": "bab1-sub1.json",
          "description": "Bait 1–34"
        }
      ]
    }
  ]
}
```

Untuk menambahkan subbab baru: (1) letakkan file JSON di `src/data/`, (2) tambahkan entri baru ke `sections` pada `src/data/library.json`, dan (3) commit/push. Reader akan memuat file tersebut ke dalam rak buku saat aplikasi dibangun. JSON yang diimpor dari ponsel tetap muncul terpisah pada bagian **Naskah di Perangkat**.

## Progress membaca per subbab dan bab

- Posisi terakhir disimpan terpisah untuk setiap subbab, bukan lagi satu posisi global.
- Setiap subbab menampilkan persentase serta jumlah bait yang sudah dicapai.
- Bab menghitung kemajuan gabungan dari seluruh subbab yang terdaftar di `src/data/library.json`.
- Naskah JSON impor juga memiliki progress sendiri di perangkat.
- Data posisi lama pada `matsnawi-progress` dimigrasikan ke subbab contoh pertama saat pertama kali dibuka.
- Penyimpanan progress baru menggunakan localStorage `matsnawi-reading-progress-v2`.

Progress dihitung berdasarkan posisi baca terakhir (bait yang sedang dibuka ikut dihitung tercapai), bukan berdasarkan pelacakan waktu baca atau konfirmasi bahwa bait sudah selesai dibaca.

## Lanjutkan membaca dan riwayat

- Rak buku menampilkan bacaan terakhir di bagian **Lanjutkan Membaca**.
- Tombol **Lanjutkan membaca** membuka kembali naskah dan posisi bait terakhir.
- Riwayat menyimpan hingga 8 bacaan terakhir, termasuk JSON yang diimpor ke perangkat.
- Riwayat dan posisi baca disimpan lokal di `localStorage` browser/perangkat.
- Menghapus JSON lokal dari rak juga membuat item riwayatnya tidak bisa dibuka lagi; data riwayat lama tidak menghapus file lain.


## Upgrade 7 — Reading Experience & Typography

- Tombol **Aa** membuka pengaturan tampilan membaca.
- Pilihan font: Literata, Georgia, serif sistem, dan sans-serif.
- Jarak antarbaris dapat diatur dari rapat hingga sangat lapang.
- Lebar area teks dapat disesuaikan.
- Ukuran teks A−/A+ tetap tersedia.
- Mode fokus menyembunyikan header, daftar isi, navigasi, dan toolbar; tombol keluar tetap tersedia.
- Seluruh preferensi tampilan disimpan lokal pada perangkat dengan key `matsnawi-reading-display-v1`. Status mode fokus disimpan terpisah.

## Upgrade 8 — Navigasi Bait & Kemajuan Membaca
- Indikator kemajuan membaca kini tampil sebagai progress bar dengan jumlah bait selesai, total bait, dan persentase.
- Menu “Lompat ke bait” membuka input nomor bait pada subbab yang sedang dibaca. Pencarian mencocokkan nomor `id`/`number`; jika tidak ada, nomor urut bait digunakan.
- Setelah berpindah melalui tombol Sebelumnya/Berikutnya atau lompat bait, bait aktif tetap ditandai dan digulir ke area baca.
- Posisi bacaan tetap disimpan otomatis dan dapat dilanjutkan dari bagian “Lanjutkan Membaca” di rak buku.

## Upgrade 9 — Navigasi Antar-Subbab & Pencarian Rak Buku

- Menambahkan navigasi subbab sebelumnya/berikutnya di area pembaca.
- Navigasi mengikuti urutan buku dan subbab pada `src/data/library.json`.
- Posisi baca setiap subbab tetap terpisah karena setiap subbab memakai `progressId` sendiri.
- Menambahkan pencarian koleksi pada rak buku untuk menyaring bab, subbab, dan naskah JSON lokal.
- Navigasi antar-subbab otomatis nonaktif saat membaca EPUB atau naskah lokal yang tidak tercatat pada manifest.

Untuk menambah subbab baru, daftarkan objeknya pada `sections` di `src/data/library.json` dan letakkan file JSON di `src/data/`. Urutan pada manifest menjadi urutan tombol subbab sebelumnya/berikutnya.


## Status koleksi bawaan

Rak buku dikendalikan oleh `src/data/library.json`. Hanya subbab yang file JSON-nya tersedia yang ditampilkan. Beberapa entri contoh yang sebelumnya menunjuk ke file yang tidak ada telah dihapus dari manifest agar tidak menghasilkan tautan bacaan rusak. File contoh lain yang belum didaftarkan tetap tersimpan di `src/data/` dan dapat ditambahkan setelah isi serta judulnya diverifikasi. Data contoh bukan pengganti naskah asli Rumi.

Jalankan pemeriksaan integritas data dengan `npm run validate:data` sebelum build. Pemeriksaan ini memvalidasi sintaks JSON, ID manifest, format data, dan keberadaan setiap file subbab yang didaftarkan.

## Upgrade 10 — Sidebar Hierarkis & Pemulihan Sesi

- Daftar isi di sidebar disusun sebagai hierarki Bab → Subbab → Bait.
- Setiap Bab dan Subbab menggunakan elemen collapse/expand sehingga daftar panjang dapat diringkas.
- Tombol bait langsung membuka subbab terkait, memilih bait, dan menggulir ke lokasinya.
- Panel atas dan bawah memiliki tombol ciutkan/buka kembali yang responsif; status keduanya disimpan di perangkat.
- Bacaan terakhir (termasuk bab, subbab, bait, dan posisi gulir) disimpan otomatis. Saat aplikasi dibuka lagi, aplikasi mencoba memulihkan sesi terakhir yang masih tersedia.
- Penyimpanan sesi terakhir menggunakan `matsnawi-last-session-v1`; preferensi panel menggunakan `matsnawi-toolbar-panels-v1`.

### Navigasi akhir subbab

Di bagian paling bawah setelah bait terakhir setiap subbab tersedia tombol **Kembali** dan **Lanjutkan**. Tombol tersebut membuka subbab sebelumnya atau berikutnya sesuai urutan pada `src/data/library.json`. Tombol akan nonaktif jika tidak ada subbab sebelum/sesudahnya.
