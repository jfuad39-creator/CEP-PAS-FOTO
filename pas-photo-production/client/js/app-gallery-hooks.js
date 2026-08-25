/* =====================================================================
 * client/js/app-gallery-hooks.js
 * ---------------------------------------------------------------------
 * Jembatan kecil supaya foto yang diganti lewat tombol "Ganti Foto" di
 * SLOT EDITOR (app.js -> PFBridge.call("replacePhoto", ...)) juga otomatis
 * dimuat ke galeri "Sumber Foto" (lewat PFQuick.loadToGallery) - sama
 * seperti perilaku panel cepat (quick-panel.js).
 *
 * Caranya: membungkus PFBridge.call TANPA menyentuh app.js. Setiap panggilan
 * "replacePhoto" yang sukses akan menambahkan foto ke galeri (dedupe).
 *
 * Muat SETELAH bridge.js, state.js, quick-panel.js, dan app.js.
 * ES5. Lihat INTEGRATION.md.
 * ===================================================================== */
(function (root) {
  "use strict";
  var B = root.PFBridge;
  if (!B || typeof B.call !== "function" || B.__pfqWrapped) return;
  B.__pfqWrapped = true;

  var orig = B.call;
  B.call = function (fn, args, cb) {
    if (fn === "replacePhoto" && args && args.path) {
      var path = args.path;
      var name = args.sourceId || String(path).replace(/^.*[\\\/]/, "");
      var wrapped = function (res) {
        try {
          if (res && res.ok && root.PFQuick && typeof root.PFQuick.loadToGallery === "function") {
            root.PFQuick.loadToGallery(name, path);
          }
        } catch (e) {}
        if (cb) cb(res);
      };
      return orig.call(B, fn, args, wrapped);
    }
    return orig.apply(B, arguments);
  };
})(window);
