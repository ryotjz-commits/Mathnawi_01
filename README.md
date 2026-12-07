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
