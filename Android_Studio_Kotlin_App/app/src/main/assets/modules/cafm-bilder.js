/* ============================================================================
   RE:MK Modul: Familien-Bilder & Cloud-Alben (v42.3)
   - Alben verweisen direkt auf die eigene Cloud (Google Fotos, iCloud, Drive, OneDrive, Nextcloud)
   - Optionales kleines Titelbild (~25 KB) über Supabase Storage für alle Geräte
   - 0 € Cloud-Speicherkosten für große Foto-/Video-Alben, jeder in der Familie öffnet per 1 Tap
   ============================================================================ */
(function (global) {
  "use strict";

  var selectedAlbum = "all";
  var _pendingCover = null;

  function detectCloudProvider(url) {
    var u = String(url || "").toLowerCase();
    if (u.indexOf("photos.google") >= 0 || u.indexOf("photos.app.goo.gl") >= 0) return { label: "Google Fotos", cls: "cyan" };
    if (u.indexOf("drive.google") >= 0) return { label: "Google Drive", cls: "emerald" };
    if (u.indexOf("icloud.com") >= 0) return { label: "Apple iCloud", cls: "cyan" };
    if (u.indexOf("onedrive") >= 0 || u.indexOf("1drv.ms") >= 0) return { label: "OneDrive", cls: "cyan" };
    if (u.indexOf("dropbox") >= 0) return { label: "Dropbox", cls: "cyan" };
    if (u.indexOf("nextcloud") >= 0 || u.indexOf("/s/") >= 0) return { label: "Nextcloud", cls: "emerald" };
    return { label: "Cloud-Album", cls: "orange" };
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var u = app.getActiveUser();
    var alben = (app.state.bilder.alben || []).filter(function (a) { return B.canUserSee(u, a.visibility); });
    var fotos = (app.state.bilder.fotos || []).filter(function (f) {
      if (!B.canUserSee(u, f.visibility)) return false;
      if (selectedAlbum !== "all" && f.albumId !== selectedAlbum) return false;
      return true;
    });

    var introNote =
      '<div class="sync-sub-line">Foto- &amp; Videoalben liegen in deiner eigenen Cloud (Google Fotos, iCloud, Drive, OneDrive) — alle berechtigten Familienmitglieder öffnen sie hier per 1 Tap.</div>';

    // Cloud-Alben-Kacheln (Hauptansicht)
    var albumCards = alben.length
      ? '<div class="cloud-album-grid">' + alben.map(function (a) {
          var prov = detectCloudProvider(a.externalUrl);
          var covSrc = (a.coverAttachment && a.coverAttachment.mediaId && B.getMedia(a.coverAttachment.mediaId)) || a.coverDataUrl || "";
          if (!covSrc && a.coverAttachment && a.coverAttachment.storagePath && typeof B.loadMediaOrFetch === "function") {
            B.loadMediaOrFetch(app.state, a.coverAttachment).then(function (url) {
              if (url) app.render();
            });
          }
          var openAct = a.externalUrl
            ? 'window.open(\'' + esc(a.externalUrl).replace(/'/g, "\\'") + '\',\'_blank\')'
            : 'REMK_MOD_BILDER.setAlbum(\'' + a.id + '\')';
          return '<div class="cloud-album-card" onclick="' + openAct + '">' +
            '<div class="cloud-album-cover">' +
              (covSrc ? '<img src="' + covSrc + '" alt="' + esc(a.title) + '">' : '<span style="font-size:1.7rem;">🖼️</span>') +
              '<span class="tag ' + prov.cls + ' cloud-album-badge">' + esc(a.externalUrl ? prov.label : "Lokal") + '</span>' +
            '</div>' +
            '<div class="cloud-album-meta">' +
              '<div class="cloud-album-title">' + esc(a.title) + '</div>' +
              '<div class="cloud-album-sub">' + B.labelOf("vis", a.visibility) + (a.date ? (' · ' + esc(a.date)) : '') + '</div>' +
            '</div>' +
            '<div class="cloud-album-foot" onclick="event.stopPropagation();">' +
              (a.externalUrl ? '<a href="' + esc(a.externalUrl) + '" target="_blank" class="sec-link">' + (u.role === "grandparent" ? "Im Browser öffnen ↗" : "Öffnen ↗") + '</a>' : '<button type="button" class="sec-link" onclick="REMK_MOD_BILDER.setAlbum(\'' + a.id + '\')">Ansehen</button>') +
              (u.role !== "grandparent" ? '<button type="button" class="sec-link" style="color:var(--text-muted);" onclick="REMK_MOD_BILDER.openAlbumForm(\'' + a.id + '\')">Bearbeiten</button>' : '') +
            '</div>' +
          '</div>';
        }).join("") + '</div>'
      : '<div class="calm-card"><div class="empty-state">Noch keine Cloud-Alben verknüpft. Tippe unten auf <strong>+ Cloud-Album verknüpfen</strong> und füge deinen Google-Fotos-, iCloud- oder Drive-Freigabelink ein.</div></div>';

    // Optionale Einzel-Fotos (Bestandsdaten-Kompatibilität)
    var localGrid = "";
    if (fotos.length > 0) {
      var albPills =
        '<div class="h-strip" style="margin-top:12px;">' +
          '<button class="pill-btn ' + (selectedAlbum === "all" ? "active" : "") + '" onclick="REMK_MOD_BILDER.setAlbum(\'all\')">Alle Fotos (' + fotos.length + ')</button>' +
          alben.map(function (a) {
            return '<button class="pill-btn ' + (selectedAlbum === a.id ? "active" : "") + '" onclick="REMK_MOD_BILDER.setAlbum(\'' + a.id + '\')">' + esc(a.title) + '</button>';
          }).join("") +
        '</div>';
      localGrid =
        '<div class="sec-head" style="margin-top:12px;"><span class="sec-title">Lokale Einzelfotos</span><button class="sec-link" onclick="REMK_MOD_BILDER.openUploadForm()">+ Einzelfoto</button></div>' +
        albPills +
        '<div class="photo-grid">' + fotos.map(function (f) {
          var src = B.getMedia(f.id) || f.thumbUrl || f.driveUrl || "";
          return '<div class="photo-tile" onclick="REMK_MOD_BILDER.openLightbox(\'' + f.id + '\')" title="' + esc(f.title) + '">' +
            (src ? '<img src="' + src + '" alt="' + esc(f.title) + '">' : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-muted);">' + B.ICONS.photo + '</div>') +
          '</div>';
        }).join("") + '</div>';
    }

    var cta = u.role === "grandparent"
      ? '<div style="margin-top:12px;padding:10px 12px;border-radius:14px;background:var(--surface);border:1px solid var(--border);font-size:0.82rem;color:var(--text-2);">Hinweis: Foto-Alben öffnen sich im Browser (Google Fotos, iCloud oder Drive). Mit der Zurück-Taste kommst du immer direkt zu RE:MK zurück.</div>'
      : '<div class="mod-bottom-cta" style="display:flex;gap:8px;">' +
          '<button type="button" class="cta-orange-full" style="flex:1;" onclick="REMK_MOD_BILDER.openAlbumForm()">+ Cloud-Album verknüpfen</button>' +
        '</div>';

    return introNote + albumCards + localGrid + cta;
  }

  function openAlbumForm(editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var a = editId ? (app.state.bilder.alben || []).find(function (x) { return x.id === editId; }) : null;
    _pendingCover = null;
    var body =
      '<div class="field"><label>Album-Name</label><input class="input" id="f_al_t" value="' + esc(a ? a.title : "") + '" placeholder="z. B. Sommerurlaub 2026, Einschulung"></div>' +
      '<div class="field"><label>Cloud-Freigabelink (Google Fotos, iCloud, Drive, OneDrive, Nextcloud)</label>' +
        '<input type="url" class="input" id="f_al_u" value="' + esc(a ? (a.externalUrl || "") : "") + '" placeholder="https://photos.app.goo.gl/… oder https://drive.google.com/…">' +
      '</div>' +
      '<div class="field"><label>Freigabe-Kreis in RE:MK</label><select id="f_al_v">' +
        '<option value="extended" ' + (!a || a.visibility === "extended" ? "selected" : "") + '>Großfamilie (inkl. Oma &amp; Opa)</option>' +
        '<option value="family" ' + (a && a.visibility === "family" ? "selected" : "") + '>Familie</option>' +
        '<option value="parents" ' + (a && a.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option>' +
        '<option value="private" ' + (a && a.visibility === "private" ? "selected" : "") + '>Nur ich (Privat)</option>' +
      '</select></div>' +
      '<div class="field"><label>Kleines Titelbild (optional, ~25 KB, wird für alle gesynct)</label>' +
        '<input type="file" accept="image/*" class="input" id="f_al_cov" onchange="REMK_MOD_BILDER.onCoverPicked(this)">' +
        '<div id="f_al_cov_info" style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;">' + (a && a.coverAttachment ? "Titelbild bereits gespeichert" : "Kein Titelbild gewählt") + '</div>' +
      '</div>' +
      '<div class="action-bar">' +
        (a ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_BILDER.removeAlbum(\'' + a.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_BILDER.saveAlbum(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(a ? "Cloud-Album bearbeiten" : "Cloud-Album verknüpfen", body);
  }

  function onCoverPicked(inp) {
    var B = global.REMK_BRIDGE;
    var f = inp && inp.files && inp.files[0];
    if (!f) return;
    B.compressImageFile(f, 360, function (dataUrl) {
      _pendingCover = dataUrl;
      var el = document.getElementById("f_al_cov_info");
      if (el) el.textContent = "✓ Titelbild bereit (~" + Math.round((dataUrl.length * 0.75) / 1024) + " KB)";
    });
  }

  async function saveAlbum(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_al_t").value || "").trim();
    if (!title) { app.toast("Bitte Album-Namen eingeben."); return; }
    var url = (document.getElementById("f_al_u").value || "").trim();
    var vis = document.getElementById("f_al_v").value;

    var alb = editId ? (app.state.bilder.alben || []).find(function (x) { return x.id === editId; }) : null;
    if (alb) {
      alb.title = title; alb.externalUrl = url; alb.visibility = vis;
    } else {
      alb = { id: B.uid("alb"), title: title, externalUrl: url, visibility: vis, date: B.todayIso(0) };
      app.state.bilder.alben.unshift(alb);
    }

    if (_pendingCover) {
      var covId = B.uid("cov");
      var covData = _pendingCover;
      _pendingCover = null;
      B.saveMedia(covId, covData);
      alb.coverAttachment = {
        mediaId: covId, fileName: "cover_" + alb.id + ".jpg", mimeType: "image/jpeg",
        sizeBytes: Math.round(covData.length * 0.75), visibility: vis, moduleKey: "bilder",
        storagePath: "", cloudSynced: false, cloudState: "queued", uploadedAt: B.nowIso()
      };
      if (typeof B.sbUploadMediaFile === "function") {
        B.sbUploadMediaFile(app.state, alb.coverAttachment, covData).then(function (res) {
          if (res && res.ok) app.commit("Album-Titelbild in EU-Cloud gesichert");
        });
      }
    }
    app.closeSheet(true);
    app.commit("Cloud-Album gespeichert");
  }

  function removeAlbum(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var a = (app.state.bilder.alben || []).find(function (x) { return x.id === id; });
    if (a && a.coverAttachment && typeof B.sbDeleteMediaFile === "function") B.sbDeleteMediaFile(app.state, a.coverAttachment);
    app.state.bilder.alben = (app.state.bilder.alben || []).filter(function (x) { return x.id !== id; });
    app.closeSheet(true);
    app.commit("Album entfernt");
  }

  function openUploadForm() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var opts = (app.state.bilder.alben || []).map(function (a) { return '<option value="' + a.id + '">' + esc(a.title) + '</option>'; }).join("");
    var body =
      '<div class="field"><label>Foto auswählen (lokal auf diesem Gerät)</label><input type="file" accept="image/*" class="input" id="f_p_file"></div>' +
      '<div class="field"><label>Titel</label><input class="input" id="f_p_t" placeholder="z. B. Turnier-Sieg!"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Album</label><select id="f_p_a">' + opts + '</select></div>' +
        '<div class="field"><label>Kreis</label><select id="f_p_v"><option value="extended">Großfamilie (Oma &amp; Opa)</option><option value="family">Familie</option><option value="parents">Nur Eltern</option></select></div>' +
      '</div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_BILDER.saveUpload()">Speichern</button></div>';
    app.openSheet("Einzelfoto lokal hinzufügen", body);
  }

  function saveUpload() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var fi = document.getElementById("f_p_file");
    if (!fi || !fi.files || !fi.files[0]) { app.toast("Bitte Foto wählen."); return; }
    var file = fi.files[0];
    var title = (document.getElementById("f_p_t").value || file.name.replace(/\.[^.]+$/, "")).trim();
    var albumId = document.getElementById("f_p_a").value;
    var visibility = document.getElementById("f_p_v").value;
    B.compressImageFile(file, 1280, function (dataUrl) {
      var id = B.uid("ph");
      var meta = { id: id, title: title, albumId: albumId, visibility: visibility, uploadedBy: app.getActiveUser().name, date: B.todayIso(0), driveUrl: "", thumbUrl: "" };
      B.saveMedia(id, dataUrl, function () {
        app.state.bilder.fotos.unshift(meta);
        app.closeSheet(true);
        app.commit("Foto lokal gespeichert");
      });
    });
  }

  function openLightbox(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var f = app.state.bilder.fotos.find(function (x) { return x.id === id; });
    if (!f) return;
    var src = B.getMedia(f.id) || f.thumbUrl || f.driveUrl || "";
    var body =
      '<div style="text-align:center;">' + (src ? '<img src="' + src + '" style="max-width:100%;max-height:58vh;border-radius:14px;">' : '<p>Keine Vorschau.</p>') + '</div>' +
      '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:10px;">Von ' + esc(f.uploadedBy) + ' · ' + esc(f.date) + ' · ' + B.labelOf("vis", f.visibility) + '</div>' +
      '<div class="action-bar"><button class="btn sm danger" onclick="REMK_MOD_BILDER.removePhoto(\'' + f.id + '\')">Löschen</button><button class="btn primary sm" onclick="REMK_APP.closeSheet()">Fertig</button></div>';
    app.openSheet(f.title, body);
  }

  function removePhoto(id) {
    var app = global.REMK_APP;
    app.state.bilder.fotos = app.state.bilder.fotos.filter(function (x) { return x.id !== id; });
    global.REMK_BRIDGE.deleteMedia(id, function () { app.closeSheet(true); app.commit("Foto gelöscht"); });
  }

  global.REMK_MOD_BILDER = {
    render: render, setAlbum: function (a) { selectedAlbum = a; global.REMK_APP.render(); },
    openAlbumForm: openAlbumForm, onCoverPicked: onCoverPicked, saveAlbum: saveAlbum, removeAlbum: removeAlbum,
    openUploadForm: openUploadForm, saveUpload: saveUpload, openLightbox: openLightbox, removePhoto: removePhoto
  };
})(window);
