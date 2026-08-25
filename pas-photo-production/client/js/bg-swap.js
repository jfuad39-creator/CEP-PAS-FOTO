/* =====================================================================
 * client/js/bg-swap.js - chroma-key ganti background via <canvas>.
 * ---------------------------------------------------------------------
 * BELUM disambungkan ke UI (tidak dimuat oleh index.html). Dipertahankan
 * apa adanya untuk kompatibilitas struktur proyek - lihat README/CHANGELOG.
 * Modul mandiri: memproses ImageData untuk mengganti latar (chroma key)
 * secara sederhana. Aman diabaikan sampai ada fitur yang memakainya.
 * ===================================================================== */
(function (root) {
  "use strict";

  function hexToRgb(hex) {
    var m = String(hex || "").replace(/^#/, "").match(/^([0-9a-fA-F]{6})$/);
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  /* Ganti pixel yang mendekati warna `keyHex` (dalam toleransi) dengan
     `bgHex`. Mengembalikan ImageData baru (tidak mengubah input). */
  function chromaReplace(imageData, keyHex, bgHex, tolerance) {
    var key = hexToRgb(keyHex), bg = hexToRgb(bgHex);
    if (!key || !bg) return imageData;
    var tol = (typeof tolerance === "number" ? tolerance : 60);
    var data = imageData.data;
    var out = new Uint8ClampedArray(data);
    for (var i = 0; i < data.length; i += 4) {
      var dr = data[i] - key.r, dg = data[i + 1] - key.g, db = data[i + 2] - key.b;
      var dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist <= tol) { out[i] = bg.r; out[i + 1] = bg.g; out[i + 2] = bg.b; }
    }
    return new ImageData(out, imageData.width, imageData.height);
  }

  root.PFBgSwap = { chromaReplace: chromaReplace, hexToRgb: hexToRgb };
})(typeof window !== "undefined" ? window : this);
