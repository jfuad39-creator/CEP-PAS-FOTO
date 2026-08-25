/* =====================================================================
 * client/js/quickbar.js - controller popup Edit Cepat (modeless).
 *
 * TIDAK memuat state.js: load() di state mereset gallery setiap sesi.
 * Foto hasil Ganti Foto dikirim ke panel utama lewat CSEvent
 * "com.pasfoto.galleryUpdated".
 * ===================================================================== */
(function () {
  "use strict";

  var B = window.PFBridge;
  var cs = B.cs;
  var pendingBg = "";
  var lastCount = 0;
  var lastBg = "";

  var QB_PRESETS = [
    { id: "none", label: "Transparan", value: "" },
    { id: "white", label: "Putih", value: "#ffffff" },
    { id: "red", label: "Merah", value: "#e0201f" },
    { id: "lightblue", label: "Biru Muda", value: "#4a90d9" },
    { id: "blue", label: "Biru", value: "#1a56db" }
  ];

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function emit(type, data) {
    if (!B.isCEP || typeof CSEvent === "undefined") return;
    try {
      var ev = new CSEvent(type, "APPLICATION");
      ev.data = data ? JSON.stringify(data) : "";
      cs.dispatchEvent(ev);
    } catch (e) {}
  }

  function renderSwatches() {
    var wrap = $("qbSwatches");
    if (!wrap) return;
    var presetValues = QB_PRESETS.map(function (bp) { return bp.value; });
    var isCustom = pendingBg !== "" && presetValues.indexOf(pendingBg) === -1;
    var html = QB_PRESETS.map(function (bp) {
      var active = (pendingBg === bp.value) ? " active" : "";
      var noneCls = (bp.value === "") ? " none" : "";
      var style = bp.value ? ' style="background:' + esc(bp.value) + '"' : "";
      return '<button type="button" class="qb-swatch' + noneCls + active + '" data-bg="' + esc(bp.value) + '" title="' + esc(bp.label) + '"' + style + "></button>";
    }).join("");
    html += '<label class="qb-custom' + (isCustom ? " active" : "") + '" title="Warna custom">' +
      '<input type="color" value="' + esc(isCustom ? pendingBg : "#ffffff") + '" /></label>';
    wrap.innerHTML = html;

    Array.prototype.forEach.call(wrap.querySelectorAll("[data-bg]"), function (btn) {
      btn.onclick = function () {
        pendingBg = btn.getAttribute("data-bg") || "";
        applyBg(pendingBg);
        renderSwatches();
      };
    });
    var customInput = wrap.querySelector(".qb-custom input");
    if (customInput) {
      customInput.oninput = function (e) { pendingBg = e.target.value; };
      customInput.onchange = function (e) {
        pendingBg = e.target.value;
        applyBg(pendingBg);
        renderSwatches();
      };
    }
  }

  function applyBg(hex) {
    if (!B.isCEP) return;
    B.call("setBackground", { hex: hex }, function () { refresh(true); });
  }

  function setCount(n) {
    var el = $("qbCount");
    if (el) el.textContent = n + " slot";
  }

  function refresh(silent) {
    if (!B.isCEP) { setCount(0); return; }
    B.call("selectionInfo", {}, function (res) {
      var count = (res.ok && res.data && res.data.count) ? res.data.count : 0;
      lastCount = count;
      setCount(count);
      if (count && res.data) {
        if (res.data.bgMixed) {
          /* biarkan pendingBg apa adanya */
        } else if (typeof res.data.backgroundColor === "string" && res.data.backgroundColor !== lastBg) {
          pendingBg = res.data.backgroundColor;
          lastBg = res.data.backgroundColor;
          renderSwatches();
        }
      }
      if (!count && !silent) {
        /* seleksi kosong: tutup diri supaya tidak menghalangi artboard */
        closeSelf(false);
      }
    });
  }

  function ingestReplacedPhoto(file) {
    if (!file || !file.path) return;
    emit("com.pasfoto.galleryUpdated", {
      name: file.name || "Foto",
      path: file.path,
      thumb: file.thumb || ""
    });
  }

  function replacePhoto() {
    if (!B.isCEP) return;
    B.call("pickFiles", {}, function (res) {
      if (!res.ok || !res.data || !res.data.files || !res.data.files.length) return;
      var f = res.data.files[0];
      B.call("replacePhoto", { path: f.path, sourceId: f.name }, function (r) {
        if (r.ok) ingestReplacedPhoto(f);
        refresh(true);
      });
    });
  }

  function closeSelf(dismissed) {
    if (dismissed) emit("com.pasfoto.quickbarDismissed", {});
    try { cs.closeExtension(); } catch (e) {}
  }

  function bind() {
    $("qbReplace").onclick = replacePhoto;
    $("qbClearBg").onclick = function () { pendingBg = ""; applyBg(""); renderSwatches(); };
    $("qbFlipH").onclick = function () { B.call("flip", { horizontal: true }, function () { refresh(true); }); };
    $("qbFlipV").onclick = function () { B.call("flip", { vertical: true }, function () { refresh(true); }); };
    $("qbRotate").onclick = function () { B.call("rotate90", {}, function () { refresh(true); }); };
    $("qbDelete").onclick = function () { B.call("deleteSlot", {}, function () { refresh(false); }); };
    $("qbClose").onclick = function () { closeSelf(true); };
  }

  function init() {
    try { cs.setWindowTitle("Edit Cepat"); } catch (e) {}
    renderSwatches();
    bind();
    refresh(true);
    if (B.isCEP) {
      setInterval(function () { refresh(true); }, 900);
      cs.addEventListener("com.pasfoto.quickbarHide", function () { closeSelf(false); });
    }
  }

  init();
})();
