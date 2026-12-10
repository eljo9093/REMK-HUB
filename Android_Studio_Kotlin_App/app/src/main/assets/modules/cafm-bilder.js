/* ============================================================================
   RE:MK Modul: Familien-Bilder & Alben v3.0
   ============================================================================ */
(function (global) {
  "use strict";

  var selectedAlbum = "all";

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var u = app.getActiveUser();
    var alben = (app.state.bilder.alben || []).filter(function (a) { return B.canUserSee(u, a.visibility); });
    var fotos = (app.state.bilder.fotos || []).filter(function (f) {
      if (!B.canUserSee(u, f.visibility)) return false;
      if (selectedAlbum !== "all" && f.albumId !== selectedAlbum) return false;
      return true;
    });

    var albPills =
      '<div class="h-strip">' +
        '<button class="pill-btn ' + (selectedAlbum === "all" ? "active" : "") + '" onclick="REMK_MOD_BILDER.setAlbum(\'all\')">Alle</button>' +
        alben.map(function (a) {
          return '<button class="pill-btn ' + (selectedAlbum === a.id ? "active" : "") + '" onclick="REMK_MOD_BILDER.setAlbum(\'' + a.id + '\')">' + esc(a.title) + '</button>';
        }).join("") +
      '</div>';

    var syncLine = '<div class="sync-sub-line">Geteilt mit Familie & Oma & Opa · ' + (app.state.syncConfig && app.state.syncConfig.apiUrl ? "Google Drive Sync" : "Lokal gespeichert") + '</div>';

    var activeAlbObj = selectedAlbum !== "all" ? alben.find(function (a) { return a.id === selectedAlbum; }) : null;
    var cloudBar = activeAlbObj && activeAlbObj.externalUrl
      ? '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--border);font-size:0.8rem;"><span>Cloud-Album (' + B.labelOf("vis", activeAlbObj.visibility) + ')</span><a href="' + esc(activeAlbObj.externalUrl) + '" target="_blank" class="sec-link">Öffnen ↗</a></div>'
      : '';

    var grid = fotos.length
      ? '<div class="photo-grid">' + fotos.map(function (f) {
          var src = B.getMedia(f.id) || f.thumbUrl || f.driveUrl || "";
          return '<div class="photo-tile" onclick="REMK_MOD_BILDER.openLightbox(\'' + f.id + '\')" title="' + esc(f.title) + '">' +
            (src ? '<img src="' + src + '" alt="' + esc(f.title) + '">' : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-muted);">' + B.ICONS.photo + '</div>') +
          '</div>';
        }).join("") + '</div>'
      : '<div class="calm-card"><div class="empty-state">Noch keine Fotos. Tippe unten auf <strong>+ Foto hinzufügen</strong> — so können alle (inkl. Oma & Opa) Bilder direkt hier sehen.</div></div>';

    var cta = '<div class="mod-bottom-cta"><button class="cta-orange-full" onclick="REMK_MOD_BILDER.openUploadForm()">+ Foto hinzufügen</button></div>';

    return albPills + syncLine + cloudBar + grid + cta;
  }

  function openUploadForm() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var opts = (app.state.bilder.alben || []).map(function (a) { return '<option value="' + a.id + '">' + esc(a.title) + '</option>'; }).join("");
    var body =
      '<div class="field"><label>Foto auswählen</label><input type="file" accept="image/*" class="input" id="f_p_file"></div>' +
      '<div class="field"><label>Titel</label><input class="input" id="f_p_t" placeholder="z. B. Turnier-Sieg!"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Album</label><select id="f_p_a">' + opts + '</select></div>' +
        '<div class="field"><label>Kreis</label><select id="f_p_v"><option value="extended">Großfamilie (Oma & Opa)</option><option value="family">Familie</option><option value="parents">Nur Eltern</option></select></div>' +
      '</div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_BILDER.saveUpload()">Speichern</button></div>';
    app.openSheet("Foto hinzufügen", body);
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
      B.saveMedia(id, dataUrl, async function () {
        app.state.bilder.fotos.unshift(meta);
        app.closeSheet(true);
        app.commit("Foto gespeichert");
        var up = await B.uploadPhotoToDrive(app.state, meta, dataUrl);
        if (up && up.ok) { meta.driveUrl = up.driveUrl; meta.thumbUrl = up.thumbUrl; app.commit("Foto in Drive gesichert"); }
      });
    });
  }

  function openAlbumForm() {
    var body =
      '<div class="field"><label>Album-Name</label><input class="input" id="f_al_t" placeholder="z. B. Urlaub 2026"></div>' +
      '<div class="field"><label>Cloud-Album-Link (optional)</label><input class="input" id="f_al_u" placeholder="https://photos.google.com/..."></div>' +
      '<div class="field"><label>Kreis</label><select id="f_al_v"><option value="extended">Großfamilie (Oma & Opa)</option><option value="family">Familie</option><option value="parents">Nur Eltern</option></select></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_BILDER.saveAlbum()">Anlegen</button></div>';
    global.REMK_APP.openSheet("Neues Foto-Album", body);
  }

  function saveAlbum() {
    var app = global.REMK_APP;
    var title = (document.getElementById("f_al_t").value || "").trim();
    if (!title) return;
    app.state.bilder.alben.push({ id: global.REMK_BRIDGE.uid("alb"), title: title, visibility: document.getElementById("f_al_v").value, externalUrl: (document.getElementById("f_al_u").value || "").trim() });
    app.closeSheet(true);
    app.commit("Album erstellt");
  }

  function openLightbox(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var f = app.state.bilder.fotos.find(function (x) { return x.id === id; });
    if (!f) return;
    var src = B.getMedia(f.id) || f.thumbUrl || f.driveUrl || "";
    var body =
      '<div style="text-align:center;">' + (src ? '<img src="' + src + '" style="max-width:100%;max-height:58vh;border-radius:14px;">' : '<p>Keine Vorschau.</p>') + '</div>' +
      '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:10px;">Von ' + esc(f.uploadedBy) + ' · ' + esc(f.date) + ' · ' + B.labelOf("vis", f.visibility) + '</div>' +
      '<div class="action-bar">' +
        '<button class="btn sm danger" onclick="REMK_MOD_BILDER.removePhoto(\'' + f.id + '\')">Löschen</button>' +
        (f.driveUrl ? '<a href="' + esc(f.driveUrl) + '" target="_blank" class="btn sm cyan">Drive ↗</a>' : '<button class="btn primary sm" onclick="REMK_APP.closeSheet()">Fertig</button>') +
      '</div>';
    app.openSheet(f.title, body);
  }

  function removePhoto(id) {
    var app = global.REMK_APP;
    app.state.bilder.fotos = app.state.bilder.fotos.filter(function (x) { return x.id !== id; });
    global.REMK_BRIDGE.deleteMedia(id, function () { app.closeSheet(true); app.commit("Foto gelöscht"); });
  }

  global.REMK_MOD_BILDER = {
    render: render, setAlbum: function (a) { selectedAlbum = a; global.REMK_APP.render(); },
    openUploadForm: openUploadForm, saveUpload: saveUpload, openAlbumForm: openAlbumForm, saveAlbum: saveAlbum,
    openLightbox: openLightbox, removePhoto: removePhoto
  };
})(window);
