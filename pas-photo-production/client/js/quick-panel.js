/* =====================================================================
 * client/js/quick-panel.js - Popup "Panel Edit Cepat" (floating toolbar)
 * ---------------------------------------------------------------------
 * Fitur BARU (revisi permintaan chat):
 *  - Toolbar melayang yang muncul otomatis begitu ada 1+ slot foto
 *    terpilih di artboard Illustrator. Isi: badge jumlah slot, swatch
 *    warna background cepat, "Ganti Foto", "Hapus BG", Flip H, Flip V,
 *    Putar 90, Hapus, Tutup - persis seperti mock-up gambar.
 *  - Foto yang ditambahkan lewat "Ganti Foto" / "Hapus BG" (baik dari
 *    panel cepat ini maupun tombol Ganti Foto di Slot Editor) otomatis
 *    DIMUAT ke galeri "Sumber Foto" (PFState) supaya kebaca di Preview.
 *
 * File ini SELF-CONTAINED: membuat DOM + CSS-nya sendiri, dan hanya
 * memakai global PFBridge / PFState / PFBg yang sudah ada. Cukup tambahkan
 *   <script src="js/quick-panel.js"></script>
 * SETELAH js/state.js, js/bg-swap.js, js/bridge.js, js/app.js di index.html.
 *
 * ES5 (kompatibel Chromium lama CEP). Lihat INTEGRATION.md.
 * ===================================================================== */
(function (root) {
  "use strict";

  var B = root.PFBridge || null;
  var S = root.PFState || null;

  /* ---------------- konfigurasi swatch (samakan dg state.bgPresets) ---------------- */
  var SWATCHES = [
    { value: "", label: "Transparan", none: true },
    { value: "#ffffff", label: "Putih" },
    { value: "#e0201f", label: "Merah" },
    { value: "#1a56db", label: "Biru" },
    { value: "#4a90d9", label: "Biru Muda" }
  ];

  var POLL_MS = 1000;
  var lastSig = "";        /* signature seleksi terakhir (dipakai deteksi ganti seleksi) */
  var dismissedSig = "";   /* signature saat user menekan "Tutup" - jangan tampil lagi utk seleksi yg sama */
  var lastInfo = null;     /* data selectionInfo terakhir */
  var bar = null;

  /* ---------------- helpers ---------------- */
  function ce(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function toast(msg, kind) {
    /* pakai toast app.js kalau ada; kalau tidak, fallback ke elemen sendiri */
    if (root.PFApp && typeof root.PFApp.toast === "function") { root.PFApp.toast(msg, kind); return; }
    var t = document.getElementById("pfqToast");
    if (!t) {
      t = ce("div", "pfq-toast");
      t.id = "pfqToast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = "pfq-toast show " + (kind || "");
    clearTimeout(t._tmr);
    t._tmr = setTimeout(function () { t.className = "pfq-toast " + (kind || ""); }, 2600);
  }

  /* SVG ikon (stroke, senada theme panel) */
  function svg(paths) {
    return '<svg class="pfq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var IC = {
    camera: svg('<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>'),
    erase: svg('<path d="M4 15l7-7 6 6-4 4H8z"/><path d="M4 21h16"/>'),
    flipH: svg('<path d="M12 3v18"/><path d="M7 8l-4 4 4 4"/><path d="M17 8l4 4-4 4"/>'),
    flipV: svg('<path d="M3 12h18"/><path d="M8 7l4-4 4 4"/><path d="M8 17l4 4 4-4"/>'),
    rotate: svg('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>'),
    close: svg('<path d="M6 6l12 12"/><path d="M18 6L6 18"/>')
  };

  /* ---------------- galeri: muat foto hasil ganti ke Sumber Foto ---------------- */
  function loadToGallery(name, path) {
    if (!S || !path) return;
    var photo = null;
    if (typeof S.addPhotoDedupe === "function") {
      photo = S.addPhotoDedupe(name || path, path, "");
    } else {
      /* fallback: cek manual biar tidak dobel */
      var norm = String(path).replace(/\\/g, "/");
      var existing = (S.get().photos || []).filter(function (p) {
        return String(p.path).replace(/\\/g, "/") === norm;
      })[0];
      photo = existing || S.addPhoto(name || path, path, "");
    }
    /* baris order yang belum punya sumber -> pakai foto ini biar langsung tampil di preview */
    try {
      var st = S.get();
      st.items.forEach(function (it) { if (!it.sourceId) it.sourceId = photo.id; });
      S.save();
    } catch (eAssign) {}

    /* refresh UI: pakai hook app.js kalau tersedia (paling mulus), kalau
       tidak, minimal render kartu + picu preview lewat event resize. */
    if (root.PFApp && typeof root.PFApp.reload === "function") {
      root.PFApp.reload();
    } else {
      renderGalleryFallback();
      try { root.dispatchEvent(new Event("resize")); } catch (eR) {}
    }
    return photo;
  }

  /* Fallback ringan: tampilkan kartu foto baru di #photoGrid tanpa
     mengandalkan renderPhotos() app.js (yang privat di dalam IIFE). */
  function renderGalleryFallback() {
    if (!S) return;
    var grid = document.getElementById("photoGrid");
    if (!grid) return;
    var hint = document.getElementById("photoHint");
    if (hint) hint.style.display = "none";
    var photos = S.get().photos || [];
    photos.forEach(function (p) {
      if (grid.querySelector('[data-pfq-photo="' + p.id + '"]')) return;
      var renderable = /\.(jpe?g|png|gif|bmp|webp)$/i.test(String(p.path || ""));
      var url = "file:///" + encodeURI(String(p.path).replace(/\\/g, "/").replace(/^\/+/, ""));
      var card = ce("div", "photo-card pfq-added");
      card.setAttribute("data-pfq-photo", p.id);
      var thumb = renderable
        ? '<div class="pfq-thumb" style="background-image:url(\'' + (p.thumb || url) + '\')"></div>'
        : '<div class="pfq-thumb pfq-thumb-file">TIFF</div>';
      card.innerHTML = thumb + '<div class="pfq-card-name">' + (p.name || "foto") + '</div>' +
        '<div class="pfq-card-tag">via panel cepat</div>';
      grid.appendChild(card);
    });
  }

  /* ---------------- aksi bridge ---------------- */
  function callHost(fn, args, cb) {
    if (!B || !B.isCEP) { toast("Fitur ini hanya aktif di dalam Illustrator.", "err"); return; }
    B.call(fn, args || {}, function (r) {
      r = r || {};
      if (cb) cb(r);
      else toast(r.message || (r.ok ? "OK" : "Gagal"), r.ok ? "ok" : "err");
    });
  }

  function applyBg(hex) {
    callHost("setBackground", { hex: hex }, function (r) {
      toast(r.message || (r.ok ? "Background diterapkan." : "Gagal"), r.ok ? "ok" : "err");
      pollNow();
    });
  }

  function doReplace() {
    callHost("pickFiles", {}, function (res) {
      if (!res.ok || !res.data || !res.data.files || !res.data.files.length) return;
      var f = res.data.files[0];
      callHost("replacePhoto", { path: f.path, sourceId: f.name }, function (r) {
        toast(r.message || (r.ok ? "Foto diganti." : "Gagal ganti foto."), r.ok ? "ok" : "err");
        if (r.ok) loadToGallery(f.name, f.path);
      });
    });
  }

  function doRemoveBg() {
    if (!root.PFBg) { toast("Modul bg-swap.js belum dimuat.", "err"); return; }
    if (!root.PFBg.isNodeAvailable) {
      toast("Hapus BG butuh Node (CEF --enable-nodejs). Cek manifest.xml.", "err");
      return;
    }
    var src = lastInfo && lastInfo.sourcePath;
    if (!src) { toast("Slot terpilih tidak punya foto sumber.", "err"); return; }
    setBusy(true, "removebg");
    root.PFBg.process({ id: "pfq-" + Date.now(), path: src }, { transparent: true, tolerance: 42 }, function (err, out) {
      setBusy(false, "removebg");
      if (err || !out || !out.path) {
        toast((err && err.message) || "Gagal proses Hapus BG (file tidak tersimpan).", "err");
        return;
      }
      var name = "nobg-" + src.replace(/^.*[\\\/]/, "").replace(/\.[^.]+$/, "") + ".png";
      callHost("replacePhoto", { path: out.path, sourceId: name }, function (r) {
        toast(r.message || (r.ok ? "Background dihapus (transparan)." : "Gagal terapkan."), r.ok ? "ok" : "err");
        if (r.ok) loadToGallery(name, out.path);
      });
    });
  }

  var ACTIONS = {
    replace: doReplace,
    removebg: doRemoveBg,
    fliph: function () { callHost("flip", { horizontal: true }); },
    flipv: function () { callHost("flip", { vertical: true }); },
    rotate: function () { callHost("rotate90", {}); },
    delete: function () { callHost("deleteSlot", {}, function (r) { toast(r.message, r.ok ? "ok" : "err"); pollNow(); }); },
    close: function () { dismissedSig = lastSig; hide(); }
  };

  function setBusy(on, act) {
    if (!bar) return;
    var b = bar.querySelector('[data-act="' + act + '"]');
    if (b) { b.disabled = !!on; b.classList.toggle("busy", !!on); }
  }

  /* ---------------- build DOM ---------------- */
  function build() {
    injectCss();
    bar = ce("div", "pfq-bar");
    bar.id = "pfQuickPanel";
    bar.setAttribute("hidden", "hidden");

    var badge = ce("span", "pfq-badge", "0 slot");
    badge.setAttribute("data-role", "badge");
    bar.appendChild(badge);

    var sw = ce("div", "pfq-swatches");
    SWATCHES.forEach(function (s) {
      var b = ce("button", "pfq-sw" + (s.none ? " pfq-sw-none" : ""));
      b.title = s.label;
      b.setAttribute("aria-label", "Background " + s.label);
      if (s.value) b.style.background = s.value;
      b.onclick = function () { applyBg(s.value); };
      sw.appendChild(b);
    });
    /* custom color (rainbow) */
    var wrap = ce("label", "pfq-sw pfq-sw-custom");
    wrap.title = "Warna kustom";
    var ci = ce("input");
    ci.type = "color";
    ci.value = "#1a56db";
    ci.onchange = function (e) { applyBg(e.target.value); };
    wrap.appendChild(ci);
    sw.appendChild(wrap);
    bar.appendChild(sw);

    bar.appendChild(ce("span", "pfq-div"));

    bar.appendChild(mkBtn("replace", IC.camera + "<span>Ganti Foto</span>", "pfq-btn"));
    bar.appendChild(mkBtn("removebg", IC.erase + "<span>Hapus BG</span>", "pfq-btn"));

    bar.appendChild(ce("span", "pfq-div"));

    bar.appendChild(mkBtn("fliph", IC.flipH, "pfq-ico", "Flip Horizontal"));
    bar.appendChild(mkBtn("flipv", IC.flipV, "pfq-ico", "Flip Vertical"));
    bar.appendChild(mkBtn("rotate", IC.rotate, "pfq-ico", "Putar 90\u00b0"));
    bar.appendChild(mkBtn("delete", IC.trash, "pfq-ico pfq-danger", "Hapus slot"));
    bar.appendChild(mkBtn("close", IC.close, "pfq-ico pfq-close", "Tutup"));

    document.body.appendChild(bar);
  }

  function mkBtn(act, html, cls, title) {
    var b = ce("button", cls, html);
    b.setAttribute("data-act", act);
    if (title) { b.title = title; b.setAttribute("aria-label", title); }
    b.onclick = function () { if (ACTIONS[act]) ACTIONS[act](); };
    return b;
  }

  function show() { if (bar) bar.removeAttribute("hidden"); }
  function hide() { if (bar) bar.setAttribute("hidden", "hidden"); }

  /* ---------------- polling seleksi ---------------- */
  function sigOf(d) {
    if (!d) return "";
    return [d.count, d.label || d.slotId || "", d.sourcePath || "", d.size || ""].join("|");
  }

  function pollNow() {
    if (!B || !B.isCEP) return;
    B.call("selectionInfo", {}, function (res) {
      if (!res || !res.ok || !res.data || !res.data.count) {
        lastInfo = null; lastSig = ""; hide();
        return;
      }
      lastInfo = res.data;
      var sig = sigOf(res.data);
      var badge = bar.querySelector('[data-role="badge"]');
      if (badge) badge.textContent = res.data.count + " slot";
      if (sig !== lastSig) { lastSig = sig; if (sig !== dismissedSig) show(); }
      else if (dismissedSig !== sig && bar.hasAttribute("hidden")) { /* keep hidden if dismissed */ }
      if (sig !== dismissedSig && bar.hasAttribute("hidden")) show();
    });
  }

  /* ---------------- CSS (injected) ---------------- */
  function injectCss() {
    if (document.getElementById("pfqCss")) return;
    var css = [
      ".pfq-bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;",
      "display:flex;align-items:center;gap:8px;padding:7px 9px;max-width:calc(100vw - 20px);",
      "background:linear-gradient(180deg,#242427,#161618);border:1px solid #3a3a3d;border-radius:999px;",
      "box-shadow:0 12px 30px -8px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.02) inset;",
      "font:12px/1.4 'Segoe UI',-apple-system,Tahoma,sans-serif;color:#f0f0f1;flex-wrap:nowrap;overflow-x:auto;}",
      ".pfq-bar[hidden]{display:none;}",
      ".pfq-badge{flex:0 0 auto;display:inline-flex;align-items:center;padding:6px 12px;border-radius:999px;",
      "background:linear-gradient(180deg,#0c8f83,#0a7d73);color:#eafff9;font-weight:700;white-space:nowrap;",
      "box-shadow:0 1px 0 rgba(255,255,255,.12) inset;}",
      ".pfq-swatches{display:flex;align-items:center;gap:6px;flex:0 0 auto;}",
      ".pfq-sw{width:22px;height:22px;border-radius:50%;border:2px solid rgba(255,255,255,.85);cursor:pointer;",
      "padding:0;position:relative;transition:transform .1s;background:#fff;}",
      ".pfq-sw:hover{transform:scale(1.12);} .pfq-sw:active{transform:scale(.95);}",
      ".pfq-sw-none{background:conic-gradient(#c9c9c9 25%,#fff 0 50%,#c9c9c9 0 75%,#fff 0)!important;background-size:10px 10px;}",
      ".pfq-sw-custom{overflow:hidden;background:conic-gradient(from 0deg,#ff004c,#ffb400,#3bff3b,#00e0ff,#4b6cff,#ff00e0,#ff004c)!important;}",
      ".pfq-sw-custom input{opacity:0;width:100%;height:100%;cursor:pointer;border:0;padding:0;display:block;}",
      ".pfq-div{flex:0 0 auto;width:1px;height:24px;background:rgba(255,255,255,.14);margin:0 2px;}",
      ".pfq-btn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:999px;",
      "border:1px solid #3d3d40;background:#2b2b2e;color:#f0f0f1;font-weight:600;cursor:pointer;white-space:nowrap;",
      "transition:background .12s,border-color .12s;}",
      ".pfq-btn:hover{background:#37373b;border-color:#4d4d52;} .pfq-btn:active{background:#242427;}",
      ".pfq-ico{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;",
      "border-radius:50%;border:1px solid #3d3d40;background:#2b2b2e;color:#e6e6e8;cursor:pointer;transition:background .12s;}",
      ".pfq-ico:hover{background:#37373b;} .pfq-ico:active{background:#242427;}",
      ".pfq-danger{color:#ff6b64;border-color:#5a2b2b;background:#331e1e;} .pfq-danger:hover{background:#412323;}",
      ".pfq-close{color:#c9c9cc;}",
      ".pfq-ic{width:17px;height:17px;} .pfq-btn .pfq-ic{width:16px;height:16px;}",
      ".pfq-bar button.busy{opacity:.55;cursor:progress;}",
      ".pfq-bar button:disabled{opacity:.5;cursor:not-allowed;}",
      /* fallback toast */
      ".pfq-toast{position:fixed;left:50%;bottom:64px;transform:translateX(-50%) translateY(8px);z-index:10000;",
      "background:#242427;color:#f0f0f1;padding:9px 16px;border-radius:10px;border:1px solid #3a3a3d;",
      "opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;font:12px/1.4 'Segoe UI',sans-serif;max-width:90vw;}",
      ".pfq-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}",
      ".pfq-toast.ok{border-color:#0a7d73;} .pfq-toast.err{border-color:#b3453a;}",
      /* kartu galeri fallback */
      ".photo-card.pfq-added .pfq-thumb{width:100%;height:64px;border-radius:8px;background:#2a2a2c center/cover no-repeat;}",
      ".photo-card.pfq-added .pfq-thumb-file{display:flex;align-items:center;justify-content:center;color:#9a9a9d;font-size:11px;}",
      ".photo-card.pfq-added .pfq-card-name{font-size:11px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".photo-card.pfq-added .pfq-card-tag{font-size:9px;color:#0fb9a6;text-transform:uppercase;letter-spacing:.06em;}"
    ].join("");
    var st = ce("style");
    st.id = "pfqCss";
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------------- API publik ---------------- */
  root.PFQuick = {
    show: show,
    hide: hide,
    refresh: pollNow,
    loadToGallery: loadToGallery,
    /* dipanggil manual dari demo/browser utk melihat tampilan tanpa Illustrator */
    demo: function (count) {
      build ? null : null;
      var badge = bar && bar.querySelector('[data-role="badge"]');
      if (badge) badge.textContent = (count || 3) + " slot";
      show();
    }
  };

  /* ---------------- init ---------------- */
  function init() {
    B = root.PFBridge || B;
    S = root.PFState || S;
    build();
    if (B && B.isCEP) {
      pollNow();
      setInterval(pollNow, POLL_MS);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
