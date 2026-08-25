# Changelog — Pas Foto Print

## 2.8.1
### Diperbaiki
- **Preview kini sinkron dengan artboard untuk warna background.**
  Sebelumnya Preview panel hanya menampilkan warna dari `photo.bg` (yang
  di-set di gallery), sehingga background yang diubah lewat Slot Editor /
  popup Edit Cepat ("Terapkan ke Slot Terpilih" / "Terapkan ke Ukuran
  Ini") tidak ikut terlihat di Preview — akibatnya foto 4x6/3x4 terlihat
  transparan di Preview padahal merah di artboard.
  - Host baru: `api.slotBackgrounds` mengembalikan warna background AKTUAL
    per `sizeId` dan per `slotId` dari dokumen.
  - `app.js` membaca warna itu (cache `docBg`) dan memakainya di Preview
    dengan prioritas: warna slot → warna ukuran (dokumen) → `photo.bg` →
    transparan.
  - Preview di-refresh otomatis setelah Generate, setelah menerapkan
    background (Slot Editor / popup), dan lewat sinkron pasif tiap 2 detik
    (hanya render ulang kalau ada perubahan).
- Warna background di Preview kini digambar pada FRAME slot (bukan pada
  elemen foto yang ikut berputar), jadi seluruh area frame terisi warna
  persis seperti di artboard — termasuk untuk slot yang dirotasi 90°.

## 2.8.0
### Ditambahkan
- **Popup "Edit Cepat" (Quick Edit Bar).** Bar konteks mengambang yang
  muncul otomatis begitu satu/beberapa slot foto diseleksi di artboard
  Illustrator (`client/js/quick-edit.js`). Isi bar (kiri → kanan):
  - Badge **jumlah slot** terpilih ("N slot").
  - **Swatch background** (transparan / putih / merah / biru / biru muda /
    abu-abu / custom) — klik langsung menerapkan warna ke slot terpilih.
  - **Ganti Foto** — pilih file baru untuk slot terpilih.
  - **Hapus BG** — hapus warna background (kembali transparan).
  - **Flip H / Flip V / Rotate 90° / Hapus slot**.
  - Tombol **Tutup** (bar akan muncul lagi saat seleksi berganti).

  Catatan teknis: CEP tidak bisa membuat jendela yang benar-benar melayang
  di atas kanvas Illustrator dari satu panel biasa, jadi bar dirender
  sebagai overlay `position:fixed` di dalam panel (menempel di bawah
  topbar). Selama panel Pas Foto Print terlihat, bar mengikuti seleksi
  kanvas (poll `selectionInfo` tiap ~1 detik).

- **Foto dari "Ganti Foto" masuk ke Gallery.** Setiap foto yang dipilih
  lewat "Ganti Foto" (baik di Slot Editor maupun di popup edit cepat)
  otomatis ditambahkan ke daftar foto sumber (Gallery) via
  `PFState.ensurePhoto()` — jadi ikut terbaca & tampil di Preview panel,
  dan bisa dipilih ulang untuk slot lain. Tidak dobel kalau path-nya sama.

### Berubah
- Interval poll seleksi dipercepat dari 1400 ms → 1000 ms supaya bar edit
  cepat terasa lebih responsif mengikuti seleksi.
- Versi manifest & host ping dinaikkan ke 2.8.0.

## 2.7.x
- Lihat riwayat sebelumnya (Slot Editor, caption/label, background per
  ukuran, dsb).
