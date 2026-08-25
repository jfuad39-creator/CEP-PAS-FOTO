/* =====================================================================
 * client/js/state.js - state panel + persistensi localStorage.
 *
 * Sumber kebenaran untuk data form panel (foto sumber, order ukuran,
 * pengaturan media). buildJob() mengubah state ini jadi payload untuk
 * client/js/layout-engine.js. Riwayat perubahan: lihat CHANGELOG.md.
 * ===================================================================== */
(function (root) {
  "use strict";

  var KEY = "pfpm.state.v22";

  var DEFAULT_SIZES = [
    { id: "4x6", label: "4x6", width: 40, height: 60 },
    { id: "3x4", label: "3x4", width: 30, height: 40 },
    { id: "2x3", label: "2x3", width: 20, height: 30 },
    { id: "2R", label: "2R", width: 60, height: 90 },
    { id: "3R", label: "3R", width: 89, height: 127 },
    { id: "4R", label: "4R", width: 102, height: 152 },
    { id: "5R", label: "5R", width: 127, height: 178 },
    { id: "6R", label: "6R", width: 152, height: 203 },
    { id: "8R", label: "8R", width: 203, height: 254 }
  ];

  /* paket cetak foto default: sama seperti tombol "Paket Cetak Foto" (4x6=4, 3x4=4, 2x3=6) */
  var PRINT_PACKAGE = [
    { sizeId: "4x6", quantity: 4 },
    { sizeId: "3x4", quantity: 4 },
    { sizeId: "2x3", quantity: 6 }
  ];

  var defaults = {
    photos: [],
    items: [],
    media: { type: "A5", orientation: "portrait", margin: 4.5, gap: 0, customWidth: 210, customHeight: 297 },
    options: {
      offsetBorder: 1.5,
      noBorder: false,
      rotateMode: "auto",
      cutGuide: false,
      grouping: "flat",
      artboards: true,
      fitMode: "fill",
      replacePrev: true,
      position: "center"
    },
    /* caption: label teks di bawah tiap foto (mis. "NAMA SEKOLAH"), digambar
       di dalam frame slot yang sama (memotong sedikit tinggi area foto,
       BUKAN menambah ukuran fisik slot) - lihat createSlot() di host/main.jsx.
       "text" di sini adalah default GLOBAL; bisa di-override per foto sumber
       (photos[i].captionText) atau per baris Order Ukuran (items[i].captionText).
       Prioritas resolusi (lihat buildJob()): item > foto > global. */
    caption: { enabled: false, text: "", heightMm: 8, fontSize: 7, bold: true, uppercase: false }
  };

  var COLORS = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

  /* preset warna background standar pas foto (di belakang PNG transparan).
     value "" = tanpa background (transparan, perilaku default lama). */
  var BG_PRESETS = [
    { id: "none", label: "Transparan", value: "" },
    { id: "white", label: "Putih", value: "#ffffff" },
    { id: "red", label: "Merah", value: "#e0201f" },
    { id: "blue", label: "Biru", value: "#1a56db" },
    { id: "lightblue", label: "Biru Muda", value: "#4a90d9" },
    { id: "gray", label: "Abu-abu", value: "#a0a0a0" }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var state = clone(defaults);

  /** Bangun daftar item default (paket cetak foto) untuk sesi baru. */
  function defaultItems() {
    return PRINT_PACKAGE.map(function (p) {
      var preset = DEFAULT_SIZES.filter(function (s) { return s.id === p.sizeId; })[0] || DEFAULT_SIZES[0];
      return {
        id: uid("item"),
        sizeId: preset.id,
        label: preset.label,
        width: preset.width,
        height: preset.height,
        quantity: p.quantity,
        sourceId: "",
        captionText: ""
      };
    });
  }

  function load() {
    /* Setiap sesi baru (panel dibuka) selalu kembali ke kondisi default:
       sumber foto kosong, order ukuran = paket cetak foto, media/opsi sesuai default. */
    state.photos = [];
    state.items = defaultItems();
    state.media = clone(defaults.media);
    state.options = clone(defaults.options);
    state.caption = clone(defaults.caption);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Math.random().toString(36).substr(2, 7);
  }

  function nextColor() {
    return COLORS[state.photos.length % COLORS.length];
  }

  function addPhoto(name, path, thumb) {
    var p = { id: uid("photo"), name: name, path: path, thumb: thumb || "", color: nextColor(), bg: "", captionText: "" };
    state.photos.push(p);
    save();
    return p;
  }

  /** Cari foto yang sudah ada berdasar path (dipakai supaya foto yang
      ditambahkan lewat "Ganti Foto" tidak dobel masuk gallery). */
  function photoByPath(path) {
    if (!path) return null;
    var norm = String(path).replace(/\\/g, "/").toLowerCase();
    return state.photos.filter(function (p) {
      return String(p.path).replace(/\\/g, "/").toLowerCase() === norm;
    })[0] || null;
  }

  /** Tambahkan foto ke gallery HANYA kalau path-nya belum ada. Mengembalikan
      objek foto (baru atau yang sudah ada). Dipakai saat user menambah foto
      lewat fitur "Ganti Foto" di slot editor / popup cepat, supaya foto itu
      langsung ikut tampil di gallery & preview panel. */
  function ensurePhoto(name, path, thumb) {
    var existing = photoByPath(path);
    if (existing) {
      if (thumb && !existing.thumb) { existing.thumb = thumb; save(); }
      return existing;
    }
    return addPhoto(name || path, path, thumb);
  }

  /** Set warna background (hex "#rrggbb" atau "" untuk transparan) untuk satu foto sumber. */
  function setPhotoBg(id, hex) {
    var p = photoById(id);
    if (!p) return;
    p.bg = hex || "";
    save();
  }

  /** Set override teks caption untuk satu foto sumber ("" = ikut default global). */
  function setPhotoCaption(id, text) {
    var p = photoById(id);
    if (!p) return;
    p.captionText = text || "";
    save();
  }

  function removePhoto(id) {
    state.photos = state.photos.filter(function (p) { return p.id !== id; });
    state.items.forEach(function (it) { if (it.sourceId === id) it.sourceId = ""; });
    save();
  }

  function addItem(sizeId) {
    var preset = DEFAULT_SIZES.filter(function (s) { return s.id === sizeId; })[0] || DEFAULT_SIZES[0];
    var item = {
      id: uid("item"),
      sizeId: preset.id,
      label: preset.label,
      width: preset.width,
      height: preset.height,
      quantity: preset.id === "2x3" ? 6 : 4,
      sourceId: state.photos.length ? state.photos[0].id : "",
      captionText: ""
    };
    state.items.push(item);
    save();
    return item;
  }

  function removeItem(id) {
    state.items = state.items.filter(function (i) { return i.id !== id; });
    save();
  }

  function photoById(id) {
    return state.photos.filter(function (p) { return p.id === id; })[0] || null;
  }

  function reset() {
    state.photos = [];
    state.items = defaultItems();
    state.media = clone(defaults.media);
    state.options = clone(defaults.options);
    state.caption = clone(defaults.caption);
    save();
  }

  /** Membangun job object untuk PFLayout.generate() */
  function buildJob() {
    var items = state.items.map(function (it) {
      var src = photoById(it.sourceId);
      /* Resolusi teks caption: baris Order Ukuran (paling spesifik) > foto
         sumber > default global di tab Label. Kosong di satu level berarti
         "ikut level di atasnya", bukan "sengaja dikosongkan" - sama seperti
         konvensi bg: "" (lihat setPhotoBg) yang berarti "tidak di-override". */
      var captionText = it.captionText || (src && src.captionText) || state.caption.text || "";
      return {
        /* id: identitas unik PER BARIS order (dipakai layout-engine untuk
           membuat slotId unik, mis. "4x6|ab12-1"). */
        id: it.sizeId + "|" + it.id.substr(-4),
        /* sizeId: identitas ukuran fisik MENTAH (mis. "4x6"), sama dengan
           yang dipakai dropdown "Ganti Background -> Terapkan ke Ukuran
           Ini". Field ini diteruskan apa adanya oleh layout-engine ke
           setiap slot yang dihasilkan (lihat layout-engine.js), sehingga
           slot-slot dengan ukuran fisik sama TETAP bisa dicocokkan
           meskipun berasal dari baris order / foto sumber berbeda. */
        sizeId: it.sizeId,
        label: it.label,
        width: Number(it.width),
        height: Number(it.height),
        quantity: Number(it.quantity),
        sourceId: it.sourceId,
        sourcePath: src ? src.path : "",
        backgroundColor: src ? (src.bg || "") : "",
        captionText: captionText
      };
    });
    return { items: items, media: clone(state.media), options: clone(state.options), caption: clone(state.caption) };
  }

  load();

  root.PFState = {
    get: function () { return state; },
    save: save,
    reset: reset,
    uid: uid,
    sizes: DEFAULT_SIZES,
    colors: COLORS,
    bgPresets: BG_PRESETS,
    addPhoto: addPhoto,
    ensurePhoto: ensurePhoto,
    photoByPath: photoByPath,
    setPhotoBg: setPhotoBg,
    setPhotoCaption: setPhotoCaption,
    removePhoto: removePhoto,
    addItem: addItem,
    removeItem: removeItem,
    photoById: photoById,
    buildJob: buildJob
  };
})(window);
