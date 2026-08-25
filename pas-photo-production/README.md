# Pas Foto Print — Production Manager

Plugin CEP untuk Adobe Illustrator (2021+) — auto-layout pas foto ke dalam
lembar cetak (A4, A5, 4R, 10R, dst), lengkap dengan Slot Editor dan
**Popup Edit Cepat** untuk mengedit posisi, crop, background, dan foto
per-slot langsung saat slot diseleksi di artboard.

Versi saat ini: **2.8.0** (lihat `CSXS/manifest.xml`). Riwayat perubahan:
`CHANGELOG.md`.

## Fitur utama
- Import beberapa foto sumber sekaligus, atau ambil langsung dari objek
  yang dipilih di Illustrator.
- Order ukuran (4x6, 3x4, 2x3, 2R–8R, dll) dengan quantity per baris,
  termasuk shortcut "Paket Cetak Foto" (4x6=4, 3x4=4, 2x3=6).
- Auto-layout ke lembar cetak dengan beberapa strategi packing sesuai
  media — lihat `client/js/layout-engine.js`.
- **Slot Editor**: geser posisi, crop, zoom, duplikat, ganti background,
  ganti foto per slot atau per ukuran.
- **Popup Edit Cepat (baru v2.8.0)**: bar konteks yang muncul otomatis
  saat slot diseleksi di artboard — ganti background, ganti foto, hapus BG,
  flip, rotate, hapus, semua dalam 1 baris. Lihat `client/js/quick-edit.js`.
- **Gallery sinkron**: foto yang ditambahkan lewat "Ganti Foto" otomatis
  masuk ke Gallery sehingga terbaca di Preview panel.
- Generate ulang yang mempertahankan edit manual sebelumnya.
- Panel bisa dibuka langsung di browser (`client/index.html`) untuk mode
  preview saja.

## Instalasi (mode developer / unsigned extension)
1. Salin folder `pas-photo-production/` ke folder ekstensi CEP:
   - **Windows**: `%APPDATA%\Adobe\CEP\extensions\pas-photo-production`
   - **macOS**: `~/Library/Application Support/Adobe/CEP/extensions/pas-photo-production`
2. Aktifkan `PlayerDebugMode`:
   - **Windows (Registry)**: `HKEY_CURRENT_USER\Software\Adobe\CSXS.11` →
     `PlayerDebugMode` = `"1"` (String)
   - **macOS (Terminal)**: `defaults write com.adobe.CSXS.11 PlayerDebugMode 1`
3. Restart Illustrator, buka via `Window > Extensions > Pas Foto Print`.

## Struktur proyek
```
pas-photo-production/
├── README.md
├── CHANGELOG.md
├── .debug
├── CSXS/
│   ├── manifest.xml
│   └── English.xml
├── lib/
│   └── CSInterface.js
├── host/
│   └── main.jsx
└── client/
    ├── index.html
    ├── app.json
    ├── css/
    │   ├── theme.css
    │   └── panel.css
    └── js/
        ├── state.js
        ├── bridge.js
        ├── layout-engine.js
        ├── quick-edit.js      (BARU — popup edit cepat)
        ├── bg-swap.js         (belum aktif)
        └── app.js
```

## Cara pakai Popup Edit Cepat
1. Generate layout ke Illustrator seperti biasa.
2. Klik salah satu / beberapa slot foto di artboard.
3. Bar "Edit Cepat" muncul otomatis di dalam panel (di bawah topbar).
4. Klik swatch untuk ganti warna background, atau tombol Ganti Foto /
   Hapus BG / Flip / Rotate / Hapus. Klik ✕ untuk menutup bar.
