/* =====================================================================
 * client/js/hud.js — jendela modeless Panel Cepat (v2.8.0)
 * Jendela tipis yang bisa diletakkan di atas artboard Illustrator.
 * Aksi host lewat PFBridge; foto baru dititip ke antrian ingest supaya
 * panel utama memuatnya ke galeri + Preview.
 * ===================================================================== */
(function () {
  "use strict";

  var B = window.PFBridge;
  var S = window.PFState;
  var Q = window.PFQuick;
  var lastSel = null;

  function toastFallback(msg) {
    try { window.console && console.log(msg); } catch (e) {}
    if (B && B.cs && B.cs.setWindowTitle) B.cs.setWindowTitle("Pas Foto — " + msg);
  }

  function applyBg(hex) {
    if (!B.isCEP) return toastFallback("Hanya aktif di Illustrator.");
    if (!lastSel || !lastSel.count) return toastFallback("Pilih slot dulu.");
    B.call("setBackground", { hex: hex || "" }, function (r) {
      toastFallback(r.message || (r.ok ? "OK" : "Gagal"));
    });
  }

  function replacePhoto() {
    if (!B.isCEP) return toastFallback("Hanya aktif di Illustrator.");
    B.call("pickFiles", {}, function (res) {
      if (!res.ok || !res.data || !res.data.files || !res.data.files.length) return;
      var f = res.data.files[0];
      var oldPath = (lastSel && lastSel.sourcePath) || "";
      B.call("replacePhoto", { path: f.path, sourceId: f.name }, function (r) {
        toastFallback(r.message || (r.ok ? "Foto diganti" : "Gagal"));
        if (r.ok) {
          S.queueIngest({ name: f.name, path: f.path, thumb: f.thumb || "", oldPath: oldPath });
          S.ingestPhoto(f.name, f.path, f.thumb || "");
        }
      });
    });
  }

  Q.mount(document.getElementById("quickRoot"), {
    keepVisible: true,
    onBg: applyBg,
    onClearBg: function () { applyBg(""); },
    onReplace: replacePhoto,
    onMove: function () {
      if (B.isCEP && B.cs && B.cs.requestOpenExtension) {
        B.cs.requestOpenExtension("com.internal.pasfoto.production.panel", "");
      }
    },
    onRotate: function () {
      if (!B.isCEP) return;
      B.call("rotate90", {}, function (r) { toastFallback(r.message); });
    },
    onDelete: function () {
      if (!B.isCEP) return;
      B.call("deleteSlot", {}, function (r) { toastFallback(r.message); });
    },
    onClose: function () {
      if (B.isCEP && B.cs && B.cs.closeExtension) B.cs.closeExtension();
    }
  });
  Q.show();
  Q.update({ count: 0 });

  function poll() {
    if (!B.isCEP) {
      Q.update({ count: 0 });
      return;
    }
    B.call("selectionInfo", {}, function (res) {
      if (!res.ok || !res.data || !res.data.count) {
        lastSel = { count: 0 };
        Q.update(lastSel);
        return;
      }
      lastSel = res.data;
      Q.update(lastSel);
    });
  }

  poll();
  setInterval(poll, 900);
})();
