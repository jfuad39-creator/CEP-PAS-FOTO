/* =====================================================================
 * client/js/quick-edit.js - Quick Edit Panel (Draggable + Glassmorphism)
 * ---------------------------------------------------------------------
 * Fitur:
 * - Panel bisa di-drag (seperti floating window)
 * - Desain glassmorphism dengan opacity solid
 * - Saat klik "Ganti Foto" → muncul popup galeri dulu
 * ===================================================================== */
(function (root) {
  "use strict";

  var B = root.PFBridge;
  var S = root.PFState;

  var hooks = null;
  var panelEl = null;
  var lastSelKey = "";
  var visible = false;
  var pendingBg = "";
  var manuallyClosed = false;
  var isDragging = false;
  var dragOffsetX = 0, dragOffsetY = 0;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function toast(msg, kind) { if (hooks && hooks.toast) hooks.toast(msg, kind); }
  function icon(id, cls) {
    return '<svg class="ic ' + (cls || "") + '"><use xlink:href="#' + id + '"/></svg>';
  }

  /* ---------- Build Panel ---------- */
  function build() {
    if (panelEl) return;

    panelEl = el("div", "qe-panel");
    panelEl.innerHTML = `
      <div class="qe-header" id="qe-drag-handle">
        <div class="qe-title">
          <span>Edit Cepat</span>
          <span class="qe-badge" id="qe-count">0</span>
        </div>
        <button class="qe-close" id="qe-close-btn" title="Tutup">×</button>
      </div>

      <div class="qe-section">
        <div class="qe-label">Background</div>
        <div class="qe-swatches" id="qe-swatches"></div>
      </div>

      <div class="qe-actions">
        <button class="qe-btn qe-btn-primary" id="qe-replace">
          ${icon("i-image", "ic-sm")}<span>Ganti Foto</span>
        </button>
        <button class="qe-btn qe-btn-danger" id="qe-clearbg">
          ${icon("i-crop", "ic-sm")}<span>Hapus BG</span>
        </button>
      </div>

      <div class="qe-section">
        <div class="qe-label">Transform</div>
        <div class="qe-transform">
          <button class="qe-btn qe-btn-icon" id="qe-fliph" title="Flip Horizontal">${icon("i-flip-h")}</button>
          <button class="qe-btn qe-btn-icon" id="qe-flipv" title="Flip Vertical">${icon("i-flip-v")}</button>
          <button class="qe-btn qe-btn-icon" id="qe-rotate" title="Rotate 90°">${icon("i-rotate")}</button>
        </div>
      </div>

      <div class="qe-footer">
        <button class="qe-btn qe-btn-danger qe-btn-block" id="qe-delete">
          ${icon("i-trash", "ic-sm")}<span>Hapus Slot</span>
        </button>
      </div>
    `;

    document.body.appendChild(panelEl);

    /* Drag handler */
    const handle = $("#qe-drag-handle");
    handle.onmousedown = startDrag;

    /* Events */
    $("#qe-close-btn").onclick = () => { manuallyClosed = true; hide(); };
    $("#qe-replace").onclick = showPhotoGalleryModal;
    $("#qe-clearbg").onclick = () => applyBg("");
    $("#qe-fliph").onclick = () => call("flip", { horizontal: true });
    $("#qe-flipv").onclick = () => call("flip", { vertical: true });
    $("#qe-rotate").onclick = () => call("rotate90", {});
    $("#qe-delete").onclick = deleteSelectedSlots;

    /* Restore saved position */
    restorePosition();
  }

  /* ---------- Draggable ---------- */
  function startDrag(e) {
    if (e.target.id === "qe-close-btn") return;
    isDragging = true;
    const rect = panelEl.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;

    document.onmousemove = onDrag;
    document.onmouseup = stopDrag;
    panelEl.style.transition = "none";
    panelEl.style.cursor = "grabbing";
  }

  function onDrag(e) {
    if (!isDragging) return;
    const x = e.clientX - dragOffsetX;
    const y = e.clientY - dragOffsetY;
    panelEl.style.left = `${x}px`;
    panelEl.style.top = `${y}px`;
    panelEl.style.right = "auto";
  }

  function stopDrag() {
    isDragging = false;
    document.onmousemove = null;
    document.onmouseup = null;
    panelEl.style.transition = "";
    panelEl.style.cursor = "";

    /* Save position */
    savePosition();
  }

  function savePosition() {
    if (!panelEl) return;
    const rect = panelEl.getBoundingClientRect();
    localStorage.setItem("qe-panel-pos", JSON.stringify({
      left: rect.left,
      top: rect.top
    }));
  }

  function restorePosition() {
    const saved = localStorage.getItem("qe-panel-pos");
    if (!saved || !panelEl) return;
    try {
      const pos = JSON.parse(saved);
      panelEl.style.left = `${pos.left}px`;
      panelEl.style.top = `${pos.top}px`;
      panelEl.style.right = "auto";
    } catch (e) {}
  }

  /* ---------- Swatches ---------- */
  function renderSwatches() {
    const wrap = $("#qe-swatches");
    if (!wrap) return;
    const presetValues = S.bgPresets.map(bp => bp.value);
    const isCustom = pendingBg !== "" && !presetValues.includes(pendingBg);
    let html = S.bgPresets.map(bp => {
      const active = pendingBg === bp.value ? " active" : "";
      const noneCls = bp.value === "" ? " none" : "";
      const style = bp.value ? `style="background:${esc(bp.value)}"` : "";
      return `<button type="button" class="qe-swatch${noneCls}${active}" data-bg="${esc(bp.value)}" title="${esc(bp.label)}" ${style}></button>`;
    }).join("");
    html += `<label class="qe-swatch qe-swatch-custom${isCustom ? " active" : ""}" title="Warna custom">
               <input type="color" value="${esc(isCustom ? pendingBg : "#ffffff")}" />
             </label>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll("[data-bg]").forEach(btn => {
      btn.onclick = () => {
        pendingBg = btn.getAttribute("data-bg");
        renderSwatches();
        applyBg(pendingBg);
      };
    });
    const customInput = wrap.querySelector(".qe-swatch-custom input");
    if (customInput) {
      customInput.oninput = e => pendingBg = e.target.value;
      customInput.onchange = () => {
        renderSwatches();
        applyBg(pendingBg);
      };
    }
  }

  /* ---------- Actions ---------- */
  function applyBg(hex) {
    if (!B.isCEP) return toast("Hanya tersedia di dalam Illustrator.", "err");
    pendingBg = hex;
    renderSwatches();
    B.call("setBackground", { hex }, r => {
      toast(r.message, r.ok ? "ok" : "err");
      if (hooks && hooks.refreshSelection) hooks.refreshSelection(true);
      if (hooks && hooks.forceRefreshBackgrounds) hooks.forceRefreshBackgrounds();
    });
  }

  function call(fn, args) {
    if (!B.isCEP) return toast("Hanya tersedia di dalam Illustrator.", "err");
    B.call(fn, args, r => {
      toast(r.message, r.ok ? "ok" : "err");
      if (hooks && hooks.refreshSelection) hooks.refreshSelection(true);
      if (hooks && hooks.forceRefreshBackgrounds) hooks.forceRefreshBackgrounds();
    });
  }

  function deleteSelectedSlots() {
    if (!B.isCEP) return toast("Hanya tersedia di dalam Illustrator.", "err");
      B.call("deleteSlot", {}, r => {
        toast(r.message, r.ok ? "ok" : "err");
        hide();
        if (hooks && hooks.refreshSelection) hooks.refreshSelection(true);
        if (hooks && hooks.forceRefreshBackgrounds) hooks.forceRefreshBackgrounds();
      });
  }

  /* ---------- Gallery Modal for "Ganti Foto" ---------- */
  function showPhotoGalleryModal() {
    if (!B.isCEP) return toast("Hanya tersedia di dalam Illustrator.", "err");

    // Create modal
    const modal = el("div", "qe-gallery-modal");
    modal.innerHTML = `
      <div class="qe-gallery-content">
        <div class="qe-gallery-header">
          <div class="qe-gallery-title">
            <svg class="ic"><use xlink:href="#i-image"/></svg>
            <span>Ganti Foto</span>
          </div>
          <button class="qe-close" id="qe-gallery-close">×</button>
        </div>

        <div class="qe-gallery-body">
          <div class="qe-gallery-list" id="qe-gallery-list"></div>
        </div>

        <div class="qe-gallery-footer">
          <button class="qe-btn qe-btn-primary qe-btn-block" id="qe-upload-new">
            <svg class="ic ic-sm"><use xlink:href="#i-upload"/></svg>
            <span>Unggah foto baru & ganti</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Render current photos
    renderGalleryPhotos(modal);

    // Close handlers
    $("#qe-gallery-close", modal).onclick = () => modal.remove();
    modal.onclick = e => { if (e.target === modal) modal.remove(); };

    // Upload new photo
    $("#qe-upload-new", modal).onclick = () => {
      modal.remove();
      uploadAndReplacePhoto();
    };
  }

  function renderGalleryPhotos(modal) {
    const container = $("#qe-gallery-list", modal);
    const photos = S.get().photos;

    if (!photos.length) {
      container.innerHTML = `<p class="qe-gallery-empty">Belum ada foto di gallery.</p>`;
      return;
    }

    photos.forEach(photo => {
      const item = el("div", "qe-gallery-item");
      const thumb = photo.thumb || fileUrl(photo.path);
      item.innerHTML = `
        <div class="qe-gallery-thumb">
          <img src="${esc(thumb)}" alt="" onerror="this.style.background='#444'">
        </div>
        <div class="qe-gallery-info">
          <div class="qe-gallery-name">${esc(photo.name)}</div>
          <div class="qe-gallery-path">${esc(photo.path)}</div>
        </div>
      `;
      item.onclick = () => {
        modal.remove();
        replaceWithExistingPhoto(photo);
      };
      container.appendChild(item);
    });
  }

  function fileUrl(p) {
    if (!p) return "";
    return "file:///" + encodeURI(String(p).replace(/\\/g, "/").replace(/^\/+/, ""));
  }

  function replaceWithExistingPhoto(photo) {
    B.call("replacePhoto", { path: photo.path, sourceId: photo.name }, r => {
      toast(r.message, r.ok ? "ok" : "err");
      if (hooks && hooks.refreshSelection) hooks.refreshSelection(true);
    });
  }

  function uploadAndReplacePhoto() {
    B.call("pickFiles", {}, res => {
      if (!res.ok || !res.data || !res.data.files.length) return;
      const f = res.data.files[0];
      let added = false;
      if (S.ensurePhoto) {
        const before = S.get().photos.length;
        S.ensurePhoto(f.name, f.path, "");
        added = S.get().photos.length > before;
      }
      B.call("replacePhoto", { path: f.path, sourceId: f.name }, r => {
        toast(r.message, r.ok ? "ok" : "err");
        if (added && hooks && hooks.onGalleryChanged) hooks.onGalleryChanged();
        if (hooks && hooks.refreshSelection) hooks.refreshSelection(true);
      });
    });
  }

  /* ---------- Show / Hide ---------- */
  function show() {
    build();
    if (!visible) {
      panelEl.classList.add("show");
      visible = true;
    }
  }

  function hide() {
    if (panelEl) panelEl.classList.remove("show");
    visible = false;
  }

  /* ---------- Public API ---------- */
  function init(h) {
    hooks = h || {};
    build();
  }

  function update(d) {
    if (!B.isCEP) return;
    build();

    // Cek apakah Quick Edit diaktifkan (dari checkbox di samping Generate)
    const qeCheckbox = document.getElementById("qeEnabledGenerate");
    const isEnabled = qeCheckbox ? qeCheckbox.checked : true;

    if (!d || !d.count || !isEnabled) {
      lastSelKey = "";
      manuallyClosed = false;
      hide();
      return;
    }

    const key = (d.slotId || "") + "|" + d.count + "|" + (d.bgMixed ? "mix" : (d.backgroundColor || ""));
    const changed = key !== lastSelKey;
    if (changed) {
      lastSelKey = key;
      manuallyClosed = false;
      pendingBg = d.bgMixed ? "" : (d.backgroundColor || "");
      renderSwatches();
    }

    if (manuallyClosed) { hide(); return; }

    const countEl = $("#qe-count");
    if (countEl) countEl.textContent = d.count;

    show();
  }

  /* Public method untuk mengecek apakah Quick Edit aktif */
  function isEnabled() {
    const qeCheckbox = document.getElementById("qeEnabledGenerate");
    return qeCheckbox ? qeCheckbox.checked : true;
  }

  root.PFQuickEdit = {
    init,
    update,
    show,
    hide,
    isEnabled
  };
})(window);
