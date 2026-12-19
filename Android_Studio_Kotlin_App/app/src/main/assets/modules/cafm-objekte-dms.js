/* ============================================================================
   RE:MK Modul: CAFM-Objekt-Akten & Cloud-DMS v3.2
   - 1-Feld-Anlege-Regel (nur Name Pflicht, Rest optional)
   - Standort-Filter-Pills
   - Ersatzteile (antippbar) mit Typ/Art.-Nr., Bestell-Link, Notiz & +Einkauf
   - Optionale Technische Daten & Notizen: Antippen = Bearbeiten (kein
     versehentliches Löschen mehr; Löschen gezielt über ✕-Button)
   - Transparenter Objekt-Lebenslauf inkl. verknüpfter Aufgaben, Buchungen,
     Fixkosten & Verträge + 1-Klick-Dossier-Export
   ============================================================================ */
(function (global) {
  "use strict";

  var locFilter = "all";
  var objViewMode = "tree"; // "tree" (Ebenen-Stammbaum) | "flat" (Alle flach)
  var detailTab = "overview"; // children | overview | parts | specs | docs
  var detailEditMode = false;
  var activeDetailId = null;

  var TECH_PRESETS = {
    "Wohnung": ["Wohnfläche (m²)", "Kaltmiete / Hausgeld", "Baujahr / Sanierung", "Hauptsicherung / Zähler", "Wandfarbe Standard (RAL)"],
    "Raum": ["Fläche (m²)", "Tapete / Art.-Nr.", "Wandfarbe (RAL)", "Bodenbelag", "Deckenhöhe / Maße"],
    "Haus": ["Wohnfläche (m²)", "Wandfarbe (RAL)", "Hauptsicherung", "Dachneigung", "Baujahr"],
    "Auto": ["HSN / TSN", "Reifengröße", "Luftdruck", "Motoröl-Norm", "Zündkerzen / Batterie"],
    "Technik": ["Leistung (kW/W)", "Betriebsdruck (bar)", "Sicherung", "Filtertyp", "Wartungsintervall"],
    "Gerät": ["Leistung (Watt)", "Maße (B×H×T)", "Filter / Beutel-Typ", "Kaufpreis (€)"],
    "Möbel": ["Maße (B×H×T)", "Material / Holzart", "Farbton / Lack", "Hersteller / Serie"],
    "Garten": ["Schnittbreite", "Kraftstoff / Akku", "Öl-Typ", "Fläche (m²)"]
  };

  function escJs(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\r?\n/g, " ");
  }

  function inferNodeType(o) {
    if (!o) return "device";
    if (o.nodeType === "area" || o.nodeType === "room" || o.nodeType === "device") return o.nodeType;
    var cat = String(o.category || "").toLowerCase();
    if (cat === "haus" || cat === "wohnung" || cat === "garten" || cat === "gebäude") return "area";
    if (cat === "raum" || cat === "zimmer" || cat === "bereich") return "room";
    return "device";
  }

  function nodeIcon(nt) {
    if (nt === "area") return "";
    if (nt === "room") return "";
    return "";
  }

  function nodeOrder(nt) {
    if (nt === "area") return 0;
    if (nt === "room") return 1;
    return 2;
  }

  function nextChildProfile(parentObj) {
    var pnt = inferNodeType(parentObj);
    if (pnt === "area") return { nodeType: "room", category: "Raum", btnLabel: "+ Raum / Bereich" };
    return { nodeType: "device", category: "Gerät", btnLabel: "+ Gerät / Objekt" };
  }

  function getDirectChildren(allObjs, parentId) {
    return (allObjs || []).filter(function (x) { return (x.parentId || "") === parentId; }).sort(function (a, b) {
      var d = nodeOrder(inferNodeType(a)) - nodeOrder(inferNodeType(b));
      return d !== 0 ? d : String(a.name || "").localeCompare(String(b.name || ""), "de");
    });
  }

  function getDescendantIds(allObjs, rootId) {
    var out = [], seen = {};
    seen[rootId] = true;
    var queue = [rootId];
    while (queue.length) {
      var cur = queue.shift();
      for (var i = 0; i < (allObjs || []).length; i++) {
        var o = allObjs[i];
        if (o && o.parentId === cur && !seen[o.id]) {
          seen[o.id] = true;
          out.push(o.id);
          queue.push(o.id);
        }
      }
    }
    return out;
  }

  function getBreadcrumbChain(allObjs, id) {
    var chain = [], seen = {}, curId = id;
    while (curId && !seen[curId]) {
      seen[curId] = true;
      var o = (allObjs || []).find(function (x) { return x.id === curId; });
      if (!o) break;
      chain.unshift(o);
      curId = o.parentId || "";
    }
    return chain;
  }

  function getFullPathLabel(allObjs, id) {
    return getBreadcrumbChain(allObjs, id).map(function (x) { return x.name; }).join(" › ");
  }

  function assetCostBreakdown(state, assetId) {
    var tasks = (state.aufgaben || []).filter(function (t) { return t.assetId === assetId; });
    var taskSum = tasks.reduce(function (s, t) { return s + (parseFloat(t.costEur) || 0); }, 0);
    var exps = (state.finanzen && state.finanzen.ausgaben)
      ? state.finanzen.ausgaben.filter(function (e) { return e.assetId === assetId; })
      : [];
    var expSum = exps.reduce(function (s, e) { return s + (parseFloat(e.amount) || 0); }, 0);
    var fixes = (state.finanzen && state.finanzen.fixkosten)
      ? state.finanzen.fixkosten.filter(function (fx) { return fx.assetId === assetId; })
      : [];
    var fixYearly = fixes.reduce(function (s, fx) { return s + (parseFloat(fx.amount) || 0) * 12; }, 0);
    var contracts = (state.finanzen && state.finanzen.vertraege)
      ? state.finanzen.vertraege.filter(function (v) { return v.assetId === assetId; })
      : [];
    return {
      tasks: tasks,
      exps: exps,
      fixes: fixes,
      contracts: contracts,
      taskSum: Math.round(taskSum),
      expSum: Math.round(expSum),
      fixYearly: Math.round(fixYearly),
      totalYearly: Math.round(taskSum + expSum + fixYearly)
    };
  }

  function assetAnnualCosts(state, assetId, includeChildren) {
    var own = assetCostBreakdown(state, assetId).totalYearly;
    if (!includeChildren) return own;
    var desc = getDescendantIds(state.objekte || [], assetId);
    var sum = own;
    desc.forEach(function (did) { sum += assetCostBreakdown(state, did).totalYearly; });
    return sum;
  }

  function formatChildSummary(allObjs, objId) {
    var direct = getDirectChildren(allObjs, objId);
    if (!direct.length) return "";
    var desc = getDescendantIds(allObjs, objId);
    var rooms = 0, devs = 0;
    desc.forEach(function (did) {
      var o = allObjs.find(function (x) { return x.id === did; });
      if (!o) return;
      if (inferNodeType(o) === "room") rooms++;
      else devs++;
    });
    var parts = [];
    if (rooms) parts.push(rooms + (rooms === 1 ? " Raum" : " Räume"));
    if (devs) parts.push(devs + (devs === 1 ? " Objekt" : " Objekte"));
    return parts.join(" · ");
  }

  function render(app) {
    var esc = global.REMK_BRIDGE.esc;
    var u = app.getActiveUser();
    var allObjs = (app.state.objekte || []).filter(function (o) { return global.REMK_BRIDGE.canUserSee(u, o.visibility, null, o.createdBy); });
    var docs = (app.state.dmsDokumente || []).filter(function (d) { return global.REMK_BRIDGE.canUserSee(u, d.visibility, null, d.createdBy); });

    var modeBar =
      '<div class="h-strip">' +
        '<button type="button" class="pill-btn ' + (objViewMode === "tree" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setViewMode(\'tree\')">Ebenen-Stammbaum</button>' +
        '<button type="button" class="pill-btn ' + (objViewMode === "flat" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setViewMode(\'flat\')">Alle flach (' + allObjs.length + ')</button>' +
        '<button type="button" class="pill-btn" onclick="REMK_MOD_OBJEKTE.openTemplateWizard()">1-Tap Vorlagen</button>' +
      '</div>';

    var locs = [];
    allObjs.forEach(function (o) {
      var l = (o.location || "").split("·")[0].trim();
      if (l && locs.indexOf(l) < 0) locs.push(l);
    });
    var locBar = (objViewMode === "flat" && locs.length >1)
      ? '<div class="h-strip" style="padding-top:0;"><button class="pill-btn ' + (locFilter === "all" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setLoc(\'all\')">Alle Standorte</button>' +
        locs.map(function (l) {
          return '<button class="pill-btn ' + (locFilter === l ? "active" : "") + '" data-loc="' + esc(l) + '" onclick="REMK_MOD_OBJEKTE.setLoc(this.getAttribute(\'data-loc\'))">' + esc(l) + '</button>';
        }).join("") + '</div>'
      : '';

    var objs;
    if (objViewMode === "tree") {
      var idMap = {};
      allObjs.forEach(function (o) { idMap[o.id] = true; });
      objs = allObjs.filter(function (o) { return !o.parentId || !idMap[o.parentId]; }).sort(function (a, b) {
        var d = nodeOrder(inferNodeType(a)) - nodeOrder(inferNodeType(b));
        return d !== 0 ? d : String(a.name || "").localeCompare(String(b.name || ""), "de");
      });
    } else {
      objs = allObjs.filter(function (o) {
        if (locFilter === "all") return true;
        return (o.location || "").indexOf(locFilter) === 0;
      });
    }

    var oRows = objs.map(function (o) {
      var nt = inferNodeType(o);
      var partsCnt = (o.consumables || []).length;
      var yr = assetAnnualCosts(app.state, o.id, objViewMode === "tree");
      var childInfo = formatChildSummary(allObjs, o.id);
      var pathSub = (objViewMode === "flat" && o.parentId) ? getFullPathLabel(allObjs, o.parentId) : (o.location || o.category);
      var subBits = [pathSub, childInfo, partsCnt ? (partsCnt + " Material/Teile") : "", yr >0 ? ("~" + yr.toLocaleString("de-DE") + " €/J.") : ""].filter(Boolean);
      return (
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + o.id + '\')">' +
          '<span style="font-size:1.25rem;width:30px;text-align:center;flex-shrink:0;">' + nodeIcon(nt) + '</span>' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(o.name) + '</div>' +
            '<div class="row-sub">' + esc(subBits.join(" · ")) + '</div>' +
          '</div>' +
          '<div class="row-right">' +
            (childInfo ? '<span class="tag cyan" style="margin-right:4px;">Ebenen</span>' : '') +
            global.REMK_BRIDGE.ICONS.chev +
          '</div>' +
        '</div>'
      );
    }).join("");

    var dRows = docs.map(function (d) {
      var asset = app.state.objekte.find(function (o) { return o.id === d.assetId; });
      var isLocal = !!d.mediaId;
      var badge = isLocal
        ? (d.mimeType === "application/pdf" ? '<span class="tag orange">PDF</span>' : '<span class="tag emerald">IMG</span>')
        : '<span class="tag cyan">Link</span>';
      var subMeta = [
        asset ? getFullPathLabel(app.state.objekte || [], asset.id) : "Allgemein",
        d.docType || d.provider || "Dokument",
        d.sizeBytes ? formatBytes(d.sizeBytes) : ""
      ].filter(Boolean).join(" · ");
      return (
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openDocPreview(\'' + d.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(d.title) + '</div><div class="row-sub">' + esc(subMeta) + '</div></div>' +
          '<div class="row-right">' + badge + '</div>' +
        '</div>'
      );
    }).join("");

    return (
      modeBar +
      locBar +
      '<div class="sec-head"><span class="sec-title">' + (objViewMode === "tree" ? "Standorte & Objekte (Tippen öffnet Ebene)" : "Alle Objekte") + '</span><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openObjForm()">+ Neu anlegen</button></div>' +
      (allObjs.length <= 2
        ? '<div class="calm-card" style="padding:14px;margin-bottom:10px;border:1px solid var(--orange-soft);">' +
            '<div style="font-size:0.74rem;font-weight:800;color:var(--orange);text-transform:uppercase;letter-spacing:0.04em;">Schnellstart in 5 Sekunden</div>' +
            '<div style="font-size:0.92rem;font-weight:800;margin:2px 0 4px 0;">Keine Lust alles einzeln anzulegen?</div>' +
            '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;line-height:1.4;">Wähle eine Grund-Vorlage für Wohnung, Haus oder Auto inklusive Standard-Wartungen.</div>' +
            '<button type="button" class="btn primary sm" style="width:100%;" onclick="REMK_MOD_OBJEKTE.openTemplateWizard()">1-Tap Haushalts-Vorlage wählen ›</button>' +
          '</div>'
        : '') +
      '<div class="calm-card">' + (oRows || '<div class="empty-state">Noch keine Standorte oder Objekte erfasst.</div>') + '</div>' +
      '<div class="sec-head"><span class="sec-title">Dokumente & Cloud-DMS (' + docs.length + ')</span><div style="display:flex;gap:10px;"><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openMultiDocForm()">+ Dateien</button><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openDocForm()">+ Link</button></div></div>' +
      '<div class="calm-card">' + (dRows || '<div class="empty-state">Noch keine Dokumente hochgeladen oder verknüpft.</div>') + '</div>'
    );
  }


  function returnToDetail(objId) {
    var app = global.REMK_APP;
    if (app && app._sheetStack && app._sheetStack.length >0) {
      app.closeSheet(true);
    } else {
      openDetail(objId, true);
    }
  }

  function setDetailTab(tab) {
    if (tab === "children") tab = "inhalt";
    else if (tab === "overview" || tab === "parts" || tab === "specs") tab = "akte";
    else if (tab === "docs") tab = "dms";
    detailTab = tab;
    if (activeDetailId) openDetail(activeDetailId, true);
  }

  function openQuickAddForAsset(objId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    if (!o) return;
    var prof = nextChildProfile(o);
    var body =
      '<div class="calm-card">' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openObjForm(\'\',\'' + o.id + '\')"><div class="row-body"><div class="row-title">' + esc(prof.btnLabel) + '</div><div class="row-sub">Unterebene in „' + esc(o.name) + '“ anlegen</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openPartForm(\'' + o.id + '\')"><div class="row-body"><div class="row-title">+ Material, Tapete &amp; Ersatzteil</div><div class="row-sub">Filter, Farbe, Leuchtmittel oder Bestell-Link</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_AUFGABEN.openForm(\'\',\'task\',\'' + o.id + '\')"><div class="row-body"><div class="row-title">+ Aufgabe / Wartungsserie</div><div class="row-sub">Einmalig oder wiederkehrend mit Erinnerung</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openMultiDocForm(\'' + o.id + '\')"><div class="row-body"><div class="row-title">+ Dokument / PDF / Foto (DMS)</div><div class="row-sub">Rechnung, Anleitung oder Garantieschein</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openTechForm(\'' + o.id + '\')"><div class="row-body"><div class="row-title">+ Technischer Wert / Maß</div><div class="row-sub">RAL-Farbcode, Seriennummer, Größe</div></div>' + B.ICONS.chev + '</div>' +
      '</div>';
    app.openSheet("Neu in „" + o.name + "“", body, { lockBackdrop: false, confirmDirty: false });
  }

  function toggleDetailEdit() {
    detailEditMode = !detailEditMode;
    if (activeDetailId) openDetail(activeDetailId, true);
  }

  function openMoreActions(objId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    var prof = nextChildProfile(o);
    var curNt = inferNodeType(o);
    var body =
      '<div class="calm-card">' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openMoveSheet(\'' + objId + '\')"><div class="row-body"><div class="row-title">↪ In anderen Raum / Bereich verschieben</div><div class="row-sub">Schnell-Umzug inkl. aller Unterobjekte (Zyklenschutz aktiv)</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openDuplicateSheet(\'' + objId + '\')"><div class="row-body"><div class="row-title">⧉ Kopieren in anderen Raum…</div><div class="row-sub">Übernimmt Stammdaten, Teile &amp; Tech-Daten (z. B. gleicher Rauchmelder)</div></div>' + B.ICONS.chev + '</div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.cycleNodeType(\'' + objId + '\')"><div class="row-body"><div class="row-title">' + nodeIcon(curNt) + ' Ebenen-Profil wechseln</div><div class="row-sub">Aktuell: ' + B.esc(B.labelOf("nodeType", curNt)) + ' (Tippen wechselt Standort / Raum / Gerät)</div></div><span class="tag cyan">Wechseln</span></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openObjForm(\'\',\'' + objId + '\')"><div class="row-body"><div class="row-title">' + prof.btnLabel + ' hier anlegen</div><div class="row-sub">Unterebene direkt innerhalb dieses Bereichs anlegen</div></div></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openObjForm(\'' + objId + '\')"><div class="row-body"><div class="row-title">Stammdaten &amp; Ebene bearbeiten</div><div class="row-sub">Name, Profil, Übergeordneter Bereich, Hersteller, Garantie</div></div></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openNameplateUpload(\'' + objId + '\')"><div class="row-body"><div class="row-title">Typenschild- / Bereichsfoto</div><div class="row-sub">Foto für Typenschild, Raum oder Seriennummer</div></div></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.showQr(\'' + objId + '\')"><div class="row-body"><div class="row-title">QR-Anlagen-Etikett anzeigen</div><div class="row-sub">Zum Ausdrucken &amp; Aufkleben</div></div></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.exportAssetDossier(\'' + objId + '\')"><div class="row-body"><div class="row-title">Objekt-Dossier exportieren</div><div class="row-sub">Kompletter Lebenslauf &amp; Jahreskosten</div></div></div>' +
        '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.confirmDelObj(\'' + objId + '\')"><div class="row-body"><div class="row-title" style="color:var(--red);">Objekt löschen</div><div class="row-sub">Unterobjekte bleiben erhalten (rücken 1 Ebene hoch)</div></div></div>' +
      '</div>' +
      '<div class="action-bar"><span></span><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\',true)">Zurück zur Akte</button></div>';
    app.openSheet("Weitere Aktionen", body, { lockBackdrop: false, confirmDirty: false, fullScreen: false });
  }

  function openDetail(id, keepState) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var allObjs = app.state.objekte || [];
    var o = allObjs.find(function (x) { return x.id === id; });
    if (!o) return;
    o.consumables = o.consumables || [];
    o.techSpecs = o.techSpecs || [];
    o.notes = o.notes || [];
    o.links = o.links || [];

    var nt = inferNodeType(o);
    var children = getDirectChildren(allObjs, o.id);
    var isContainer = (nt === "area" || nt === "room" || children.length >0);
    var prof = nextChildProfile(o);

    if (!keepState || activeDetailId !== id) {
      activeDetailId = id;
      detailTab = isContainer ? "inhalt" : "akte";
      detailEditMode = false;
    }
    if (detailTab === "children") detailTab = "inhalt";
    else if (detailTab === "overview" || detailTab === "parts" || detailTab === "specs") detailTab = "akte";
    else if (detailTab === "docs") detailTab = "dms";

    var bd = assetCostBreakdown(app.state, o.id);
    var totalTreeYearly = assetAnnualCosts(app.state, o.id, true);
    var docs = (app.state.dmsDokumente || []).filter(function (d) { return d.assetId === o.id; });
    var npSrc = o.nameplatePhotoId ? B.getMedia(o.nameplatePhotoId) : "";
    var histCount = bd.tasks.length + bd.exps.length + bd.fixes.length + bd.contracts.length;

    var chain = getBreadcrumbChain(allObjs, o.id);
    var crumbsHtml =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
        '<div class="h-strip" style="padding:0;gap:4px;align-items:center;flex:1;">' +
          '<button type="button" class="pill-btn" style="min-height:28px;padding:4px 9px;font-size:0.74rem;" onclick="REMK_APP.closeAllSheets(true)">Alle</button>' +
          chain.map(function (cObj, idx) {
            var isCur = idx === chain.length - 1;
            return '<span style="color:var(--text-muted);font-size:0.74rem;">›</span>' +
              (isCur
                ? '<span class="tag orange" style="font-size:0.74rem;">' + nodeIcon(inferNodeType(cObj)) + ' ' + esc(cObj.name) + '</span>'
                : '<button type="button" class="pill-btn" style="min-height:28px;padding:4px 9px;font-size:0.74rem;" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + cObj.id + '\',false,true)">' + nodeIcon(inferNodeType(cObj)) + ' ' + esc(cObj.name) + '</button>');
          }).join("") +
        '</div>' +
        '<button type="button" class="btn sm primary" style="flex-shrink:0;min-height:30px;padding:4px 11px;font-weight:800;" onclick="REMK_MOD_OBJEKTE.openQuickAddForAsset(\'' + o.id + '\')" title="Neu anlegen">+</button>' +
      '</div>';

    // v42.0 Clean & Calm: 3 klare Tabs statt 5 (Inhalt | Akte & Daten | DMS & Verlauf)
    var tabsHtml =
      '<div class="seg-tabs ' + (isContainer ? "cols-3" : "") + '">' +
        (isContainer ? '<button type="button" class="u-tab ' + (detailTab === "inhalt" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setDetailTab(\'inhalt\')">Inhalt (' + children.length + ')</button>' : '') +
        '<button type="button" class="u-tab ' + (detailTab === "akte" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setDetailTab(\'akte\')">Akte &amp; Daten</button>' +
        '<button type="button" class="u-tab ' + (detailTab === "dms" ? "active" : "") + '" onclick="REMK_MOD_OBJEKTE.setDetailTab(\'dms\')">DMS &amp; Verlauf (' + (docs.length + histCount) + ')</button>' +
      '</div>';

    var editBanner = detailEditMode
      ? '<div class="edit-mode-banner"><span>Bearbeitungsmodus aktiv — Löschen-Buttons sichtbar</span><button type="button" class="btn sm primary" onclick="REMK_MOD_OBJEKTE.toggleDetailEdit()">Fertig</button></div>'
      : '';

    var contentHtml = "";

    if (detailTab === "inhalt") {
      var childRows = children.map(function (ch) {
        var cnt = inferNodeType(ch);
        var subCh = formatChildSummary(allObjs, ch.id);
        var chParts = (ch.consumables || []).length;
        var chYr = assetAnnualCosts(app.state, ch.id, true);
        var bits = [B.labelOf("nodeType", cnt), subCh, chParts ? (chParts + " Teile") : "", chYr >0 ? ("~" + chYr.toLocaleString("de-DE") + " €/J.") : ""].filter(Boolean);
        return '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + ch.id + '\',false,true)">' +
          '<span style="font-size:1.2rem;width:28px;text-align:center;flex-shrink:0;">' + nodeIcon(cnt) + '</span>' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(ch.name) + '</div>' +
            '<div class="row-sub">' + esc(bits.join(" · ")) + '</div>' +
          '</div>' +
          '<div class="row-right">' + (detailEditMode ? '<button type="button" class="btn sm cyan" onclick="event.stopPropagation();REMK_MOD_OBJEKTE.openMoveSheet(\'' + ch.id + '\')">↪</button>' : B.ICONS.chev) + '</div>' +
        '</div>';
      }).join("");

      var secLbl = nt === "area" ? "Räume & Bereiche in " + o.name : "Geräte & Objekte in " + o.name;
      contentHtml =
        '<div class="sec-head"><span class="sec-title">' + esc(secLbl) + ' (' + children.length + ')</span><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openObjForm(\'\',\'' + o.id + '\')">' + prof.btnLabel + '</button></div>' +
        '<div class="calm-card">' + (childRows || '<div class="empty-state">Noch keine Unterebenen. Tippe oben rechts auf <strong>+</strong>, um Räume, Geräte oder Material anzulegen.</div>') + '</div>';
    }

    else if (detailTab === "akte") {
      var c = o.contractor || {};
      var parentObj = o.parentId ? allObjs.find(function (x) { return x.id === o.parentId; }) : null;
      var partCards = o.consumables.map(function (cp, idx) {
        var hasQty = cp.qty != null && cp.qty !== "";
        var qtyNum = hasQty ? (parseFloat(cp.qty) || 0) : null;
        var minNum = parseFloat(cp.minQty) || 0;
        var unitStr = cp.unit || "Stk";
        var stockBadge = hasQty
          ? ' · <strong style="color:' + (minNum > 0 && qtyNum < minNum ? 'var(--red)' : 'var(--emerald)') + ';">Bestand: ' + qtyNum + ' ' + esc(unitStr) + (minNum > 0 ? ' (Min ' + minNum + ')' : '') + '</strong>'
          : '';
        return '<div class="part-card">' +
          '<div class="part-head" onclick="REMK_MOD_OBJEKTE.openPartDetail(\'' + o.id + '\',' + idx + ')">' +
            '<div class="row-title" style="white-space:normal;">' + esc(cp.name) + '</div>' +
            '<div class="row-sub" style="white-space:normal;">' + esc(cp.spec || "—") + stockBadge + (cp.note ? ' · ' + esc(cp.note) : '') + '</div>' +
          '</div>' +
          '<div class="part-actions">' +
            (hasQty ? '<button type="button" class="btn sm" onclick="REMK_MOD_OBJEKTE.stepPartQty(\'' + o.id + '\',' + idx + ',-1)">−1</button><button type="button" class="btn sm" onclick="REMK_MOD_OBJEKTE.stepPartQty(\'' + o.id + '\',' + idx + ',1)">+1</button>' : '') +
            (cp.orderUrl ? '<a href="' + esc(cp.orderUrl) + '" target="_blank" rel="noopener" class="btn sm cyan">Bestellen ↗</a>' : '') +
            '<button type="button" class="btn sm" data-pn="' + esc(cp.name) + '" data-ps="' + esc(cp.spec || "") + '" ' +
              'onclick="REMK_MOD_OBJEKTE.addPartToShop(this.getAttribute(\'data-pn\'),this.getAttribute(\'data-ps\'))">+ Liste</button>' +
            (detailEditMode ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_OBJEKTE.delPart(\'' + o.id + '\',' + idx + ')">✕</button>' : '') +
          '</div>' +
        '</div>';
      }).join("");
      var techRows = o.techSpecs.map(function (ts, idx) {
        return '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openTechForm(\'' + o.id + '\',' + idx + ')">' +
          '<div class="row-body"><div class="row-sub" style="margin:0;">' + esc(ts.key) + '</div><div class="row-title" style="white-space:normal;">' + esc(ts.value) + '</div></div>' +
          (detailEditMode ? '<button type="button" class="btn sm danger" onclick="event.stopPropagation();REMK_MOD_OBJEKTE.delTech(\'' + o.id + '\',' + idx + ')">✕</button>' : B.ICONS.chev) +
        '</div>';
      }).join("");
      var noteRows = o.notes.map(function (n, idx) {
        return '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openNoteForm(\'' + o.id + '\',' + idx + ')">' +
          '<div class="row-body"><div class="row-title" style="white-space:normal;">' + esc(n.text) + '</div><div class="row-sub">Notiz · ' + esc(n.date || "") + '</div></div>' +
          (detailEditMode ? '<button type="button" class="btn sm danger" onclick="event.stopPropagation();REMK_MOD_OBJEKTE.delNote(\'' + o.id + '\',' + idx + ')">✕</button>' : B.ICONS.chev) +
        '</div>';
      }).join("");
      var linkRows = o.links.map(function (l, idx) {
        return '<div class="calm-row">' +
          '<div class="row-body"><div class="row-title">' + esc(l.title) + '</div><div class="row-sub">' + esc(l.url) + '</div></div>' +
          (detailEditMode
            ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_OBJEKTE.delLink(\'' + o.id + '\',' + idx + ')">✕</button>'
            : '<a href="' + esc(l.url) + '" target="_blank" rel="noopener" class="btn sm cyan">Öffnen ↗</a>') +
        '</div>';
      }).join("");

      contentHtml =
        (npSrc ? '<div class="remk-photo-card">' +
          '<div class="remk-photo-stage" onclick="REMK_MOD_OBJEKTE.openNameplateLightbox(\'' + o.id + '\')">' +
            '<img src="' + npSrc + '" alt="' + esc(o.name) + '">' +
          '</div>' +
          '<div class="remk-photo-bar">' +
            '<span class="remk-photo-bar-left">Objekt- / Typenschildfoto</span>' +
            '<div class="remk-photo-bar-acts">' +
              '<button type="button" class="btn sm" onclick="REMK_MOD_OBJEKTE.openNameplateLightbox(\'' + o.id + '\')">Vollbild</button>' +
              '<button type="button" class="btn sm" onclick="REMK_MOD_OBJEKTE.openNameplateUpload(\'' + o.id + '\')">Ersetzen</button>' +
              '<button type="button" class="btn sm danger" onclick="REMK_MOD_OBJEKTE.confirmDeleteNameplate(\'' + o.id + '\')">Löschen</button>' +
            '</div>' +
          '</div>' +
        '</div>' : '') +
        '<div class="calm-card">' +
          '<div class="kv-grid">' +
            '<div class="kv-item"><span>Ebene</span><strong>' + nodeIcon(nt) + ' ' + esc(B.labelOf("nodeType", nt)) + '</strong></div>' +
            '<div class="kv-item"><span>Kategorie</span><strong>' + esc(o.category || "—") + '</strong></div>' +
            '<div class="kv-item"><span>Übergeordnet</span><strong>' + (parentObj ? '<span style="color:var(--cyan);cursor:pointer;" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + parentObj.id + '\',false,true)">' + esc(parentObj.name) + ' ↗</span>' : esc(o.location || "Oberste Ebene")) + '</strong></div>' +
            '<div class="kv-item"><span>Jahreskosten</span><strong style="color:var(--orange);">' + (totalTreeYearly >0 ? '~' + totalTreeYearly.toLocaleString("de-DE") + ' €/J.' : '0 €') + (totalTreeYearly >bd.totalYearly ? ' (inkl. Inhalt)' : '') + '</strong></div>' +
            '<div class="kv-item"><span>Hersteller / Modell</span><strong>' + esc(((o.manufacturer || "") + " " + (o.model || "")).trim() || "—") + '</strong></div>' +
            '<div class="kv-item"><span>Garantie bis</span><strong>' + esc(o.warrantyUntil || "—") + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="sec-head"><span class="sec-title">Material &amp; Ersatzteile (' + o.consumables.length + ')</span><div style="display:flex;gap:10px;"><button class="sec-link" onclick="if(window.REMK_MOD_LAGER)REMK_MOD_LAGER.openBarcodeScanner(\'stock_out\')">Entnahme-Scan</button><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openPartForm(\'' + o.id + '\')">+ Teil</button></div></div>' +
        (partCards || '<div class="calm-card"><div class="empty-state">Noch kein Material oder Ersatzteil hinterlegt.</div></div>') +
        '<div class="sec-head"><span class="sec-title">Maße, Farben &amp; Tech-Daten (' + o.techSpecs.length + ')</span><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openTechForm(\'' + o.id + '\')">+ Wert</button></div>' +
        '<div class="calm-card">' + (techRows || '<div class="empty-state">Keine technischen Daten eingetragen.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Fachbetrieb / Handwerker</span><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openContractorForm(\'' + o.id + '\')">' + (c.name ? "Bearbeiten" : "+ Hinterlegen") + '</button></div>' +
        '<div class="calm-card">' +
          (c.name
            ? '<div class="calm-row"><div class="row-body"><div class="row-title">' + esc(c.name) + '</div><div class="row-sub">' + esc(c.customerNo ? "Kd.-Nr.: " + c.customerNo : (c.note || "Kontakt hinterlegt")) + '</div></div>' +
              (c.phone ? '<a href="tel:' + esc(c.phone) + '" class="btn sm emerald">' + B.ICONS.phone + ' Anrufen</a>' : '') + '</div>'
            : '<div class="empty-state">Noch kein Handwerker hinterlegt.</div>') +
        '</div>' +
        '<div class="sec-head"><span class="sec-title">Notizen &amp; Links</span><div style="display:flex;gap:10px;"><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openNoteForm(\'' + o.id + '\')">+ Notiz</button><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openLinkForm(\'' + o.id + '\')">+ Link</button></div></div>' +
        '<div class="calm-card">' + ((noteRows + linkRows) || '<div class="empty-state">Noch keine Notizen oder Links.</div>') + '</div>';
    }

    else {
      var docRows = docs.map(function (d) {
        var isLocal = !!d.mediaId;
        var subLine = [d.docType || d.provider || "Google Drive", d.sizeBytes ? formatBytes(d.sizeBytes) : "", d.createdAt || d.updatedAt || ""].filter(Boolean).join(" · ");
        return '<div class="calm-row" onclick="REMK_MOD_OBJEKTE.openDocPreview(\'' + d.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(d.title) + '</div><div class="row-sub">' + esc(subLine) + '</div></div>' +
          '<div class="row-right">' +
            (detailEditMode
              ? '<button type="button" class="btn sm danger" onclick="event.stopPropagation();REMK_MOD_OBJEKTE.deleteDoc(\'' + d.id + '\',\'' + o.id + '\')">✕</button>'
              : '<span class="tag ' + (isLocal ? (d.mimeType === "application/pdf" ? "orange" : "emerald") : "cyan") + '">' + (isLocal ? (d.mimeType === "application/pdf" ? "PDF" : "IMG") : "Link ↗") + '</span>') +
          '</div>' +
        '</div>';
      }).join("");

      var histRows = [];
      bd.tasks.forEach(function (t) {
        histRows.push('<div class="calm-row" onclick="REMK_MOD_AUFGABEN.openDetail(\'' + t.id + '\')"><div class="row-body"><div class="row-title">' + (t.status === "done" ? "✓ " : "• ") + esc(t.title) + '</div><div class="row-sub">Wartung / Aufgabe · ' + esc((t.completedAt || t.dueAt || "").slice(0, 10)) + '</div></div><div class="row-right">' + (t.costEur >0 ? t.costEur + ' €' : B.ICONS.chev) + '</div></div>');
      });
      bd.exps.forEach(function (e) {
        histRows.push('<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\',\'' + e.id + '\')"><div class="row-body"><div class="row-title">Buchung: ' + esc(e.title) + '</div><div class="row-sub">' + esc(e.date || "") + '</div></div><div class="row-right" style="color:var(--orange);">−' + e.amount + ' €</div></div>');
      });
      bd.fixes.forEach(function (fx) {
        histRows.push('<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'fix\',\'' + fx.id + '\')"><div class="row-body"><div class="row-title">Fixkosten: ' + esc(fx.title) + '</div><div class="row-sub">' + fx.amount + ' €/Monat</div></div><div class="row-right" style="color:var(--cyan);">' + Math.round((fx.amount || 0) * 12).toLocaleString("de-DE") + ' €/J.</div></div>');
      });
      bd.contracts.forEach(function (v) {
        histRows.push('<div class="calm-row" onclick="REMK_MOD_FINANZEN.openContractForm(\'' + v.id + '\')"><div class="row-body"><div class="row-title">Vertrag: ' + esc(v.title) + '</div><div class="row-sub">' + v.monthlyEur + ' €/M · Frist ' + esc(v.cancelDeadline) + '</div></div><div class="row-right">' + B.ICONS.chev + '</div></div>');
      });

      contentHtml =
        '<div class="sec-head"><span class="sec-title">Dokumente &amp; DMS (' + docs.length + ')</span><div style="display:flex;gap:10px;"><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openMultiDocForm(\'' + o.id + '\')">+ Dateien</button><button class="sec-link" onclick="REMK_MOD_OBJEKTE.openDocForm(\'' + o.id + '\')">+ Link</button></div></div>' +
        '<div class="calm-card">' + (docRows || '<div class="empty-state">Noch keine Dokumente zu diesem Objekt.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Aufgaben, Wartung &amp; Kosten (' + histCount + ')</span><button class="sec-link" onclick="REMK_MOD_AUFGABEN.openForm(\'\',\'task\',\'' + o.id + '\')">+ Aufgabe / Serie</button></div>' +
        '<div class="calm-card">' + (histRows.length ? histRows.join("") : '<div class="empty-state">Noch keine verknüpften Wartungen, Buchungen oder Verträge.</div>') + '</div>';
    }

    var footerHtml =
      '<div class="sticky-footer-bar">' +
        (o.parentId ? '<button type="button" class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + o.parentId + '\',false,true)">↑ Ebene hoch</button>' : '') +
        '<button type="button" class="btn ' + (detailEditMode ? "primary" : "") + '" onclick="REMK_MOD_OBJEKTE.toggleDetailEdit()">' + (detailEditMode ? "Fertig" : "Bearbeiten") + '</button>' +
        '<button type="button" class="btn" onclick="REMK_MOD_OBJEKTE.openMoveSheet(\'' + o.id + '\')">↪ Verschieben</button>' +
        '<button type="button" class="btn" aria-label="Weitere Aktionen" onclick="REMK_MOD_OBJEKTE.openMoreActions(\'' + o.id + '\')">⋯</button>' +
      '</div>';

    var replaceSheet = !!keepState || !!arguments[2];
    app.openSheet(o.name, crumbsHtml + tabsHtml + editBanner + '<div class="tab-content">' + contentHtml + '</div>' + footerHtml, {
      fullScreen: true,
      lockBackdrop: true,
      confirmDirty: false,
      replace: replaceSheet,
      onRestore: function () { openDetail(id, true); }
    });
  }

  function openPartDetail(objId, idx) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o || !o.consumables || !o.consumables[idx]) return;
    var c = o.consumables[idx];
    var body =
      '<div style="font-size:0.84rem;color:var(--text-2);line-height:1.6;margin-bottom:12px;">' +
        '<div><strong>Objekt:</strong> ' + esc(o.name) + '</div>' +
        '<div><strong>Typ / Art.-Nr.:</strong> ' + esc(c.spec || "—") + '</div>' +
        (c.ean ? '<div><strong>Barcode / EAN:</strong> <span style="font-family:monospace;">' + esc(c.ean) + '</span></div>' : '') +
        (c.priceEur >0 ? '<div><strong>Richtpreis:</strong> ' + Number(c.priceEur).toFixed(2).replace('.', ',') + ' € (' + esc(c.dept || 'Baumarkt') + ')</div>' : '') +
        '<div><strong>Notiz:</strong> ' + esc(c.note || "Keine Notiz") + '</div>' +
        (c.orderUrl ? '<div style="margin-top:6px;"><a href="' + esc(c.orderUrl) + '" target="_blank" class="btn cyan sm">Direkt zum Bestell-Link ↗</a></div>' : '') +
      '</div>' +
      '<div class="action-bar">' +
        '<div style="display:flex;gap:6px;">' +
          '<button class="btn sm" onclick="REMK_MOD_OBJEKTE.openPartForm(\'' + objId + '\',' + idx + ')">Bearbeiten</button>' +
          '<button class="btn sm danger" onclick="REMK_MOD_OBJEKTE.delPart(\'' + objId + '\',' + idx + ')">Löschen</button>' +
        '</div>' +
        '<button class="btn primary sm" onclick="REMK_MOD_OBJEKTE.addPartToShop(\'' + escJs(c.name) + '\',\'' + escJs(c.spec || "") + '\');REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\');">+ Einkaufsliste</button>' +
      '</div>';
    app.openSheet(c.name, body);
  }

  function openPartForm(objId, editIdx) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    var isEdit = typeof editIdx === "number" && o.consumables && o.consumables[editIdx];
    var c = isEdit ? o.consumables[editIdx] : null;
    var body =
      '<div class="field"><label>Ersatzteil / Verbrauchsmaterial (Pflichtfeld)</label><input class="input" id="f_pt_n" value="' + esc(c ? c.name : "") + '" placeholder="z. B. Scheibenwischer vorne, Filter, Patrone"></div>' +
      '<div class="field"><label>Typ / Artikelnummer (optional)</label><input class="input" id="f_pt_s" value="' + esc(c ? c.spec : "") + '" placeholder="z. B. Bosch Aerotwin A863S"></div>' +
      '<div class="field"><label>Barcode / EAN / Code39 / QR (optional)</label>' +
        '<div style="display:flex;gap:8px;">' +
          '<input class="input" id="f_pt_ean" value="' + esc(c && c.ean ? c.ean : "") + '" placeholder="Scannen oder eingeben…">' +
          '<button type="button" class="btn sm cyan" onclick="REMK_MOD_OBJEKTE.scanPartEan()">Scan</button>' +
        '</div>' +
      '</div>' +
      '<div class="field"><label>Bestell-Link / Shop-URL (optional)</label><input class="input" id="f_pt_u" value="' + esc(c ? c.orderUrl : "") + '" placeholder="https://..."></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Richtpreis (€, optional)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_pt_p" value="' + (c && c.priceEur >0 ? Number(c.priceEur).toFixed(2) : "") + '" placeholder="z. B. 19.90"></div>' +
        '<div class="field"><label>Markt / Abteilung</label><input class="input" id="f_pt_d" value="' + esc(c && c.dept ? c.dept : "Baumarkt") + '" placeholder="Baumarkt, Drogerie, Online"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Lagerbestand (optional)</label><input type="number" step="1" min="0" inputmode="numeric" class="input" id="f_pt_qty" value="' + (c && c.qty != null && c.qty !== '' ? c.qty : '') + '" placeholder="z. B. 2"></div>' +
        '<div class="field"><label>Mindestbestand (Auto-Einkauf)</label><input type="number" step="1" min="0" inputmode="numeric" class="input" id="f_pt_min" value="' + (c && c.minQty > 0 ? c.minQty : '') + '" placeholder="z. B. 1"></div>' +
      '</div>' +
      '<div class="field"><label>Kurznotiz (optional)</label><input class="input" id="f_pt_nt" value="' + esc(c ? c.note : "") + '" placeholder="z. B. Wechsel jährlich, 2 Stück benötigt"></div>' +
      '<div class="action-bar">' +
        '<button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button>' +
        '<button class="btn primary" onclick="REMK_MOD_OBJEKTE.savePart(\'' + objId + '\',' + (isEdit ? editIdx : -1) + ')">Speichern</button>' +
      '</div>';
    app.openSheet(isEdit ? "Ersatzteil bearbeiten" : "Ersatzteil hinzufügen", body);
  }


  function scanPartEan() {
    if (!global.REMK_MOD_LAGER || typeof global.REMK_MOD_LAGER.openBarcodeScanner !== "function") {
      global.REMK_APP.toast("Scanner-Modul nicht geladen.");
      return;
    }
    global.REMK_MOD_LAGER.openBarcodeScanner("pick_ean", function (code) {
      var el = document.getElementById("f_pt_ean");
      if (el) el.value = code;
      global.REMK_APP.toast("Ersatzteil-Code übernommen: " + code);
    });
  }

  function savePart(objId, editIdx) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    var name = (document.getElementById("f_pt_n").value || "").trim();
    if (!o || !name) { app.toast("Bitte Teil-Namen eingeben."); return; }
    o.consumables = o.consumables || [];
    var data = {
      id: (editIdx >= 0 && o.consumables[editIdx] && o.consumables[editIdx].id) ? o.consumables[editIdx].id : global.REMK_BRIDGE.uid("pt"),
      name: name,
      spec: (document.getElementById("f_pt_s").value || "").trim(),
      orderUrl: (document.getElementById("f_pt_u").value || "").trim(),
      note: (document.getElementById("f_pt_nt").value || "").trim(),
      priceEur: parseFloat(String((document.getElementById("f_pt_p") && document.getElementById("f_pt_p").value) || "").replace(",", ".")) || 0,
      ean: global.REMK_BRIDGE.normBarcode((document.getElementById("f_pt_ean") && document.getElementById("f_pt_ean").value) || ""),
      dept: ((document.getElementById("f_pt_d") && document.getElementById("f_pt_d").value) || "").trim() || "Baumarkt",
      qty: (function () { var v = document.getElementById("f_pt_qty") ? String(document.getElementById("f_pt_qty").value || "").trim() : ""; return v === "" ? null : Math.max(0, parseFloat(v.replace(",", ".")) || 0); })(),
      minQty: (function () { var v = document.getElementById("f_pt_min") ? String(document.getElementById("f_pt_min").value || "").trim() : ""; return v === "" ? 0 : Math.max(0, parseFloat(v.replace(",", ".")) || 0); })(),
      unit: "Stk"
    };
    if (data.ean && typeof global.REMK_BRIDGE.linkEanToPriceBook === "function") {
      var fullPartN = data.name + (data.spec ? (" (" + data.spec + ")") : "");
      global.REMK_BRIDGE.linkEanToPriceBook(app.state, fullPartN, data.ean, { price: data.priceEur >0 ? data.priceEur : null, store: data.dept, dept: data.dept, unit: "Stk", targetLocation: "Werkstatt" });
    }
    if (editIdx >= 0 && o.consumables[editIdx]) o.consumables[editIdx] = data;
    else o.consumables.push(data);
    app.commit("Ersatzteil gespeichert");
    returnToDetail(objId);
  }

  function delPart(objId, idx) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    if (o && o.consumables) o.consumables.splice(idx, 1);
    global.REMK_APP.commit("Ersatzteil entfernt");
    openDetail(objId, true);
  }

  // Optionale Technische Daten: Neu & Bearbeiten
  function openTechForm(objId, editIdx) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    var isEdit = typeof editIdx === "number" && o.techSpecs && o.techSpecs[editIdx];
    var ts = isEdit ? o.techSpecs[editIdx] : null;
    var presets = TECH_PRESETS[o.category] || TECH_PRESETS["Gerät"];
    var chips = presets.map(function (p) {
      return '<button class="pill-btn" onclick="document.getElementById(\'f_tc_k\').value=\'' + escJs(p) + '\';document.getElementById(\'f_tc_v\').focus();">' + esc(p) + '</button>';
    }).join("");
    var body =
      '<div class="field"><label>Schnell-Vorlagen für ' + esc(o.category) + '</label><div class="h-strip" style="margin-bottom:4px;">' + chips + '</div></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Bezeichnung</label><input class="input" id="f_tc_k" value="' + esc(ts ? ts.key : "") + '" placeholder="z. B. Reifengröße, Leistung"></div>' +
        '<div class="field"><label>Wert</label><input class="input" id="f_tc_v" value="' + esc(ts ? ts.value : "") + '" placeholder="z. B. 215/55 R17, 19 kW"></div>' +
      '</div>' +
      '<div class="action-bar">' +
        (isEdit ? '<button class="btn sm danger" onclick="REMK_MOD_OBJEKTE.delTech(\'' + objId + '\',' + editIdx + ')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveTech(\'' + objId + '\',' + (isEdit ? editIdx : -1) + ')">Speichern</button></div>' +
      '</div>';
    app.openSheet(isEdit ? "Technischen Wert bearbeiten" : "Technisches Datum hinzufügen", body);
  }

  function saveTech(objId, editIdx) {
    var app = global.REMK_APP;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    var k = (document.getElementById("f_tc_k").value || "").trim();
    var v = (document.getElementById("f_tc_v").value || "").trim();
    if (!o || !k || !v) { app.toast("Bezeichnung und Wert ausfüllen."); return; }
    o.techSpecs = o.techSpecs || [];
    if (typeof editIdx === "number" && editIdx >= 0 && o.techSpecs[editIdx]) {
      o.techSpecs[editIdx] = { key: k, value: v };
    } else {
      o.techSpecs.push({ key: k, value: v });
    }
    app.commit("Technischer Wert gespeichert");
    returnToDetail(objId);
  }

  function delTech(objId, idx) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    if (o && o.techSpecs) o.techSpecs.splice(idx, 1);
    global.REMK_APP.commit("Technischer Wert entfernt");
    openDetail(objId, true);
  }

  // Objekt-Notizen: Neu & Bearbeiten
  function openNoteForm(objId, editIdx) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    var isEdit = typeof editIdx === "number" && o.notes && o.notes[editIdx];
    var n = isEdit ? o.notes[editIdx] : null;
    var body =
      '<div class="field"><label>Notiz zum Objekt</label><textarea id="f_on_t" rows="3" placeholder="z. B. Absperrhahn sitzt links, Nachfüllen auf 1,5 bar...">' + esc(n ? n.text : "") + '</textarea></div>' +
      '<div class="action-bar">' +
        (isEdit ? '<button class="btn sm danger" onclick="REMK_MOD_OBJEKTE.delNote(\'' + objId + '\',' + editIdx + ')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveNote(\'' + objId + '\',' + (isEdit ? editIdx : -1) + ')">Speichern</button></div>' +
      '</div>';
    app.openSheet(isEdit ? "Notiz bearbeiten" : "Notiz hinzufügen", body);
  }

  function saveNote(objId, editIdx) {
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    var t = (document.getElementById("f_on_t").value || "").trim();
    if (!o || !t) return;
    o.notes = o.notes || [];
    if (typeof editIdx === "number" && editIdx >= 0 && o.notes[editIdx]) {
      o.notes[editIdx].text = t;
      o.notes[editIdx].date = global.REMK_BRIDGE.todayIso(0);
    } else {
      o.notes.unshift({ id: global.REMK_BRIDGE.uid("nt"), text: t, date: global.REMK_BRIDGE.todayIso(0) });
    }
    global.REMK_APP.commit("Notiz gespeichert");
    returnToDetail(objId);
  }

  function delNote(objId, idx) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    if (o && o.notes) o.notes.splice(idx, 1);
    global.REMK_APP.commit("Notiz entfernt");
    openDetail(objId, true);
  }

  function openLinkForm(objId) {
    var body =
      '<div class="field"><label>Link-Titel</label><input class="input" id="f_ol_t" placeholder="z. B. Hersteller-Handbuch, Ersatzteil-Shop"></div>' +
      '<div class="field"><label>Web-Adresse (URL)</label><input class="input" id="f_ol_u" placeholder="https://..."></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveLink(\'' + objId + '\')">Speichern</button></div>';
    global.REMK_APP.openSheet("Web-Link hinzufügen", body);
  }

  function saveLink(objId) {
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    var t = (document.getElementById("f_ol_t").value || "").trim();
    var u = (document.getElementById("f_ol_u").value || "").trim();
    if (!o || !t || !u) return;
    o.links = o.links || [];
    o.links.push({ id: global.REMK_BRIDGE.uid("lk"), title: t, url: u });
    global.REMK_APP.commit("Link gespeichert");
    returnToDetail(objId);
  }

  function delLink(objId, idx) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    if (o && o.links) o.links.splice(idx, 1);
    global.REMK_APP.commit("Link entfernt");
    openDetail(objId, true);
  }

  function openContractorForm(objId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    var c = o.contractor || {};
    var body =
      '<div class="field"><label>Firma / Werkstatt / Fachbetrieb</label><input class="input" id="f_ct_n" value="' + esc(c.name || "") + '" placeholder="z. B. Heizungsbau Müller"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Telefon (für 1-Tap-Anruf)</label><input class="input" id="f_ct_p" value="' + esc(c.phone || "") + '" placeholder="07904..."></div>' +
        '<div class="field"><label>Kundennummer</label><input class="input" id="f_ct_k" value="' + esc(c.customerNo || "") + '"></div>' +
      '</div>' +
      '<div class="field"><label>Hinweis</label><input class="input" id="f_ct_nt" value="' + esc(c.note || "") + '" placeholder="z. B. Ansprechpartner Herr Klein"></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveContractor(\'' + objId + '\')">Speichern</button></div>';
    app.openSheet("Fachbetrieb / Handwerker", body);
  }

  function saveContractor(objId) {
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    o.contractor = {
      name: (document.getElementById("f_ct_n").value || "").trim(),
      phone: (document.getElementById("f_ct_p").value || "").trim(),
      customerNo: (document.getElementById("f_ct_k").value || "").trim(),
      note: (document.getElementById("f_ct_nt").value || "").trim()
    };
    global.REMK_APP.commit("Kontakt gespeichert");
    returnToDetail(objId);
  }

  function openNameplateUpload(objId) {
    var body =
      '<div class="field"><label>Foto vom Typenschild / Gerät</label><input type="file" accept="image/*" class="input" id="f_np_file"></div>' +
      '<div style="font-size:0.76rem;color:var(--text-muted);">Spart das Abtippen langer Serien- und Modellnummern. Wird lokal komprimiert gespeichert.</div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + objId + '\')">Zurück</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveNameplate(\'' + objId + '\')">Foto speichern</button></div>';
    global.REMK_APP.openSheet("Typenschild fotografieren", body);
  }

  function saveNameplate(objId) {
    var B = global.REMK_BRIDGE;
    var o = global.REMK_APP.state.objekte.find(function (x) { return x.id === objId; });
    var fi = document.getElementById("f_np_file");
    if (!o || !fi || !fi.files || !fi.files[0]) { global.REMK_APP.toast("Bitte Foto auswählen."); return; }
    B.compressImageFile(fi.files[0], 1024, function (dataUrl) {
      var pid = B.uid("np");
      B.saveMedia(pid, dataUrl, function () {
        o.nameplatePhotoId = pid;
        global.REMK_APP.commit("Typenschild gespeichert");
        returnToDetail(objId);
      });
    });
  }

  function deleteNameplate(objId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    if (!o || !o.nameplatePhotoId) return;
    var oldId = o.nameplatePhotoId;
    o.nameplatePhotoId = "";
    if (B.deleteMedia) B.deleteMedia(oldId);
    app.commit("Foto gelöscht");
    openDetail(objId, true);
  }

  function confirmDeleteNameplate(objId) {
    global.REMK_APP.openConfirmSheet("Objektfoto löschen?", "Das gespeicherte Foto wird dauerhaft entfernt.", function () {
      deleteNameplate(objId);
    }, { confirmText: "Löschen", danger: true });
  }

  function openNameplateLightbox(objId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    if (!o || !o.nameplatePhotoId) return;
    var src = B.getMedia(o.nameplatePhotoId);
    if (!src) return;
    app.openPhotoLightbox(src, o.name + " · Foto", {
      onDelete: function () { deleteNameplate(objId); }
    });
  }

  function stepPartQty(objId, idx, delta) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    if (!o || !o.consumables || !o.consumables[idx]) return;
    var cp = o.consumables[idx];
    var cur = typeof cp.qty === "number" ? cp.qty : (parseFloat(cp.qty) || 0);
    var next = Math.max(0, Math.round((cur + delta) * 10) / 10);
    cp.qty = next;
    var relisted = false;
    var minQ = parseFloat(cp.minQty) || 0;
    if (delta < 0 && minQ > 0 && next < minQ) {
      var fullN = cp.name + (cp.spec ? (" (" + cp.spec + ")") : "");
      var exists = (app.state.einkauf || []).some(function (s) {
        return s && !s.promoOnly && B.normPriceKey(s.name) === B.normPriceKey(fullN);
      });
      if (!exists) {
        var need = Math.max(1, Math.ceil(minQ - next));
        app.state.einkauf = app.state.einkauf || [];
        app.state.einkauf.unshift({
          id: B.uid("sh"), name: fullN, ean: cp.ean || "",
          amount: B.formatAmountParts(need, cp.unit || "Stk"), qty: need, unit: cp.unit || "Stk",
          store: cp.dept || "Baumarkt", dept: cp.dept || "Baumarkt",
          estPrice: cp.priceEur > 0 ? cp.priceEur : null, actualPrice: null,
          isPromo: false, priceMode: "unit", promoOnly: false, checked: false,
          origin: "min_stock", targetLocation: "Werkstatt"
        });
        relisted = true;
      }
    }
    app.commit(cp.name + ": Bestand " + next + " " + (cp.unit || "Stk") + (relisted ? " → automatisch auf Einkauf!" : ""));
    openDetail(objId, true);
  }

  function exportAssetDossier(objId) {
    var app = global.REMK_APP;
    var o = app.state.objekte.find(function (x) { return x.id === objId; });
    if (!o) return;
    var bd = assetCostBreakdown(app.state, o.id);
    var lines = [
      "RE:MK OBJEKT-AKTE — " + o.name,
      "Stand: " + global.REMK_BRIDGE.todayIso(0),
      "============================================",
      "Kategorie: " + (o.category || "—"),
      "Standort: " + (o.location || "—"),
      "Hersteller / Modell: " + (o.manufacturer || "—") + " " + (o.model || ""),
      "Seriennummer: " + (o.serialNo || "—"),
      "Garantie bis: " + (o.warrantyUntil || "—"),
      "Jahreskosten (gesamt): ~" + bd.totalYearly.toLocaleString("de-DE") + " EUR/Jahr",
      "",
      "TECHNISCHE DATEN:",
      (o.techSpecs || []).map(function (t) { return "- " + t.key + ": " + t.value; }).join("\n") || "- keine",
      "",
      "ERSATZTEILE:",
      (o.consumables || []).map(function (c) { return "- " + c.name + " (" + (c.spec || "") + ") " + (c.orderUrl || ""); }).join("\n") || "- keine",
      "",
      "FACHBETRIEB / HANDWERKER:",
      (o.contractor && o.contractor.name) ? (o.contractor.name + " | Tel: " + (o.contractor.phone || "—") + " | Kd-Nr: " + (o.contractor.customerNo || "—")) : "- keiner",
      "",
      "NOTIZEN:",
      (o.notes || []).map(function (n) { return "- " + n.date + ": " + n.text; }).join("\n") || "- keine",
      "",
      "WARTUNGS- & AUFGABEN-HISTORIE:",
      bd.tasks.map(function (t) { return "- [" + (t.status === "done" ? "ERLEDIGT" : "OFFEN") + "] " + t.title + " (" + (t.completedAt || t.dueAt || "").slice(0, 10) + ", " + (t.costEur || 0) + " EUR)"; }).join("\n") || "- keine",
      "",
      "VERKNÜPFTE BUCHUNGEN & FIXKOSTEN:",
      bd.exps.map(function (e) { return "- [BUCHUNG] " + e.title + " (" + (e.date || "") + ", -" + e.amount + " EUR)"; })
        .concat(bd.fixes.map(function (fx) { return "- [FIXKOSTEN] " + fx.title + " (" + fx.amount + " EUR/Monat)"; }))
        .concat(bd.contracts.map(function (v) { return "- [VERTRAG] " + v.title + " (" + v.monthlyEur + " EUR/Monat, Frist " + v.cancelDeadline + ")"; }))
        .join("\n") || "- keine"
    ].join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines], { type: "text/plain;charset=utf-8" }));
    a.download = "REMK_Akte_" + o.name.replace(/[^a-zA-Z0-9_-]/g, "_") + ".txt";
    a.click();
    app.toast("Objekt-Akte exportiert");
  }

  function addPartToShop(name, spec) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var fullName = name + (spec ? " (" + spec + ")" : "");
    var partHit = null;
    (app.state.objekte || []).forEach(function (o) {
      (o.consumables || []).forEach(function (c) {
        if (!partHit && c && c.name === name && (!spec || c.spec === spec)) partHit = c;
      });
    });
    var pb = B.getPriceEntry(app.state, fullName);
    var partPrice = (partHit && partHit.priceEur >0) ? Math.round(partHit.priceEur * 100) / 100 : null;
    var estPrice = partPrice !== null ? partPrice : ((pb && pb.basePrice >0) ? pb.basePrice : null);
    var dept = (partHit && partHit.dept) || (pb && pb.lastStore) || "Baumarkt";
    if (partPrice !== null && typeof B.updatePriceBook === "function") {
      B.updatePriceBook(app.state, fullName, { price: partPrice, store: dept, dept: dept, unit: "Stk", targetLocation: "Werkstatt" });
    }
    var ex = (app.state.einkauf || []).find(function (x) { return x && !x.checked && !x.promoOnly && B.normPriceKey(x.name) === B.normPriceKey(fullName); });
    if (ex) {
      ex.qty = (parseFloat(ex.qty) || 1) + 1;
      ex.amount = B.formatAmountParts(ex.qty, ex.unit || "Stk");
      if (estPrice !== null) ex.estPrice = estPrice;
      app.commit(fullName + " auf " + ex.qty + "× erhöht");
      return;
    }
    app.state.einkauf.unshift({
      id: B.uid("sh"),
      name: fullName,
      ean: (partHit && partHit.ean) || "",
      amount: "1 Stk",
      qty: 1,
      unit: "Stk",
      store: dept,
      dept: dept,
      estPrice: estPrice,
      actualPrice: null,
      isPromo: false,
      priceMode: "unit",
      promoOnly: false,
      checked: false,
      origin: "asset",
      targetLocation: "Werkstatt"
    });
    app.commit("Ersatzteil auf Einkaufsliste (" + dept + (estPrice ? " · " + estPrice.toFixed(2).replace(".", ",") + " €" : "") + ")");
  }

  function showQr(id) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = app.state.objekte.find(function (x) { return x.id === id; });
    if (!o) return;
    var h = 0; for (var i = 0; i < o.id.length; i++) h = ((h << 5) - h) + o.id.charCodeAt(i);
    var rects = "";
    for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) {
      var corner = (r < 3 && c < 3) || (r < 3 && c >5) || (r >5 && c < 3);
      if (corner || (((h >> ((r * 9 + c) % 24)) ^ (r * 7 + c * 13)) & 1))
        rects += '<rect x="' + (12 + c * 14) + '" y="' + (12 + r * 14) + '" width="12" height="12" rx="2" fill="#0f172a"/>';
    }
    var body =
      '<div style="text-align:center;background:#fff;color:#0f172a;padding:18px;border-radius:16px;">' +
        '<div style="font-weight:900;font-size:0.9rem;margin-bottom:6px;">RE:MK ANLAGEN-ETIKETT</div>' +
        '<svg width="144" height="144" viewBox="0 0 150 150">' + rects + '</svg>' +
        '<div style="font-weight:800;margin-top:6px;">' + esc(o.name) + '</div>' +
        '<div style="font-size:0.74rem;color:#475569;">' + esc(o.location || o.category) + ' · ' + esc(o.id) + '</div>' +
      '</div>' +
      '<div class="action-bar"><button class="btn" onclick="window.print()">Drucken</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + o.id + '\')">Zurück</button></div>';
    app.openSheet("QR-Etikett", body);
  }

  function openObjForm(editId, presetParentId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var allObjs = app.state.objekte || [];
    var o = editId ? allObjs.find(function (x) { return x.id === editId; }) : null;
    var targetParentId = o ? (o.parentId || "") : (presetParentId || "");
    var parentObj = targetParentId ? allObjs.find(function (x) { return x.id === targetParentId; }) : null;

    var defaultProfile = o
      ? { nodeType: inferNodeType(o), category: o.category || "Gerät" }
      : (parentObj ? nextChildProfile(parentObj) : { nodeType: "area", category: "Wohnung" });

    var blockedIds = {};
    if (editId) {
      blockedIds[editId] = true;
      getDescendantIds(allObjs, editId).forEach(function (did) { blockedIds[did] = true; });
    }

    var parentOpts = '<option value="">Oberste Ebene (z. B. Wohnung, Haus, Auto)</option>' +
      allObjs.filter(function (x) { return !blockedIds[x.id]; }).map(function (x) {
        var pathLbl = getFullPathLabel(allObjs, x.id);
        return '<option value="' + x.id + '" ' + (targetParentId === x.id ? "selected" : "") + '>' + nodeIcon(inferNodeType(x)) + ' ' + esc(pathLbl) + '</option>';
      }).join("");

    var npScanBtn = (app.canUsePhotoAiV447 && app.canUsePhotoAiV447())
      ? '<div class="photo-ai-strip">' +
          '<input type="file" id="f_o_np_ai" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_OBJEKTE.onNameplateAiScan(this)">' +
          '<button type="button" class="btn sm cyan" style="width:100%;" onclick="document.getElementById(\'f_o_np_ai\').click()">Typenschild aus Foto auslesen (KI)</button>' +
        '</div>'
      : '';
    var body =
      npScanBtn +
      '<div class="field"><label>Name (Pflichtfeld)</label><input class="input" id="f_o_n" value="' + esc(o ? o.name : "") + '" placeholder="' + (defaultProfile.nodeType === "area" ? "z. B. Wohnung, Haus, Garage" : (defaultProfile.nodeType === "room" ? "z. B. Wohnzimmer, Küche, Bad" : "z. B. Waschmaschine, Fernseher, Rasenmäher")) + '"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Ebenen-Profil</label><select id="f_o_nt">' +
          '<option value="area" ' + (defaultProfile.nodeType === "area" ? "selected" : "") + '>Standort / Wohnung</option>' +
          '<option value="room" ' + (defaultProfile.nodeType === "room" ? "selected" : "") + '>Raum / Bereich</option>' +
          '<option value="device" ' + (defaultProfile.nodeType === "device" ? "selected" : "") + '>Gerät / Bauteil</option>' +
        '</select></div>' +
        '<div class="field"><label>Übergeordnet (Stammbaum)</label><select id="f_o_parent">' + parentOpts + '</select></div>' +
      '</div>' +
      '<div class="field"><label>Kategorie</label>' + B.renderTermPicker(app.state, "assetCat", "f_o_c", o ? (o.category || defaultProfile.category) : defaultProfile.category, "Kategorie wählen oder neu tippen…") + '</div>' +
      '<div class="field"><label>Zusatz-Standort / Etage (optional)</label>' + B.renderTermPicker(app.state, "assetLoc", "f_o_loc", o ? (o.location || "") : (parentObj ? parentObj.name : ""), "z. B. 1. OG, Keller links") + '</div>' +
      '<details class="fold" ' + (o ? "open" : "") + '><summary>Optionale Stammdaten (Hersteller, Seriennr., Garantie)</summary>' +
        '<div class="f-grid" style="margin-top:10px;">' +
          '<div class="field"><label>Hersteller</label><input class="input" id="f_o_m" value="' + esc(o ? o.manufacturer : "") + '"></div>' +
          '<div class="field"><label>Modell</label><input class="input" id="f_o_mod" value="' + esc(o ? o.model : "") + '"></div>' +
          '<div class="field"><label>Seriennummer</label><input class="input" id="f_o_sn" value="' + esc(o ? o.serialNo : "") + '"></div>' +
          '<div class="field"><label>Garantie bis</label><input type="date" class="input" id="f_o_w" value="' + esc(o ? o.warrantyUntil : "") + '"></div>' +
        '</div>' +
      '</details>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveObj(\'' + (editId || "") + '\')">Speichern</button></div>';
    app.openSheet(o ? "Objekt / Ebene bearbeiten" : (parentObj ? ("Neu in " + parentObj.name) : "Neuer Standort / Objekt"), body);
  }

  function saveObj(editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP;
    var name = (document.getElementById("f_o_n").value || "").trim();
    if (!name) { app.toast("Bitte Namen eingeben."); return; }
    var ntEl = document.getElementById("f_o_nt");
    var pEl = document.getElementById("f_o_parent");
    var nodeType = ntEl ? ntEl.value : "device";
    var parentId = pEl ? (pEl.value || "") : "";
    if (editId && parentId === editId) parentId = "";
    var learnedCat = global.REMK_BRIDGE.learnTerm(app.state, "assetCat", document.getElementById("f_o_c").value) || (nodeType === "area" ? "Wohnung" : (nodeType === "room" ? "Raum" : "Gerät"));
    var learnedLoc = global.REMK_BRIDGE.learnTerm(app.state, "assetLoc", document.getElementById("f_o_loc").value);
    var data = {
      name: name,
      nodeType: nodeType,
      parentId: parentId,
      category: learnedCat,
      location: learnedLoc,
      manufacturer: (document.getElementById("f_o_m").value || "").trim(),
      model: (document.getElementById("f_o_mod").value || "").trim(),
      serialNo: (document.getElementById("f_o_sn").value || "").trim(),
      warrantyUntil: document.getElementById("f_o_w").value,
      visibility: "parents"
    };
    if (editId) {
      var ex = app.state.objekte.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
      app.commit("Objekt aktualisiert");
      openDetail(editId, true);
    } else {
      var nid = global.REMK_BRIDGE.uid("obj");
      app.state.objekte.push(Object.assign({ id: nid, consumables: [], techSpecs: [], notes: [], links: [], contractor: {}, nameplatePhotoId: "" }, data));
      app.commit("Angelegt");
      openDetail(nid, false, true);
    }
  }

  function confirmDelObj(id) {
    var app = global.REMK_APP;
    var chCnt = getDirectChildren(app.state.objekte || [], id).length;
    var msg = chCnt >0
      ? ("Dieses Objekt enthält " + chCnt + " Unterebene(n). Beim Löschen bleiben alle Unterobjekte erhalten und rücken eine Ebene nach oben.")
      : "Dieses Objekt wirklich dauerhaft löschen?";
    app.openConfirmSheet("Objekt löschen?", msg, function () {
      delObj(id);
    }, { danger: true, confirmText: "Löschen" });
  }

  function delObj(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP;
    var target = (app.state.objekte || []).find(function (x) { return x.id === id; });
    var fallbackParent = target ? (target.parentId || "") : "";
    (app.state.objekte || []).forEach(function (x) {
      if (x && x.parentId === id) x.parentId = fallbackParent;
    });
    app.state.objekte = (app.state.objekte || []).filter(function (x) { return x.id !== id; });
    app.closeAllSheets(true);
    app.commit("Objekt gelöscht");
  }

  // ---- v41.9: 1-TAP VERSCHIEBEN, KOPIEREN IN RAUM & PROFIL-WECHSEL ----
  function renderTargetPickerRows(allObjs, objId, curParentId, fnName, allowSelfAsTarget) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var blocked = {};
    if (!allowSelfAsTarget) {
      blocked[objId] = true;
      getDescendantIds(allObjs, objId).forEach(function (did) { blocked[did] = true; });
    }
    var candidates = allObjs.filter(function (x) { return !blocked[x.id]; }).sort(function (a, b) {
      var d = nodeOrder(inferNodeType(a)) - nodeOrder(inferNodeType(b));
      return d !== 0 ? d : getFullPathLabel(allObjs, a.id).localeCompare(getFullPathLabel(allObjs, b.id), "de");
    });

    var rootActive = !allowSelfAsTarget && !curParentId;
    var rows =
      '<div class="calm-row obj-move-row" data-search="oberste ebene root hauptebene" onclick="REMK_MOD_OBJEKTE.' + fnName + '(\'' + objId + '\',\'\')">' +
        '<span style="font-size:1.15rem;width:28px;text-align:center;flex-shrink:0;"></span>' +
        '<div class="row-body"><div class="row-title">Oberste Ebene (kein übergeordneter Bereich)</div><div class="row-sub">Direkt in der Hauptansicht anzeigen</div></div>' +
        '<div class="row-right">' + (rootActive ? '<span class="tag emerald">Aktuell</span>' : B.ICONS.chev) + '</div>' +
      '</div>';

    rows += candidates.map(function (c) {
      var nt = inferNodeType(c);
      var pathLbl = getFullPathLabel(allObjs, c.id);
      var isCur = !allowSelfAsTarget && (curParentId === c.id);
      return '<div class="calm-row obj-move-row" data-search="' + esc(pathLbl.toLowerCase()) + '" onclick="REMK_MOD_OBJEKTE.' + fnName + '(\'' + objId + '\',\'' + c.id + '\')">' +
        '<span style="font-size:1.15rem;width:28px;text-align:center;flex-shrink:0;">' + nodeIcon(nt) + '</span>' +
        '<div class="row-body"><div class="row-title">' + esc(c.name) + '</div><div class="row-sub">' + esc(pathLbl) + ' · ' + esc(B.labelOf("nodeType", nt)) + '</div></div>' +
        '<div class="row-right">' + (isCur ? '<span class="tag emerald">Aktuell</span>' : B.ICONS.chev) + '</div>' +
      '</div>';
    }).join("");

    return rows;
  }

  function filterMoveTargets(q) {
    var clean = String(q || "").trim().toLowerCase();
    document.querySelectorAll(".obj-move-row").forEach(function (el) {
      var s = el.getAttribute("data-search") || "";
      el.style.display = (!clean || s.indexOf(clean) >= 0) ? "" : "none";
    });
  }

  function openMoveSheet(objId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var allObjs = app.state.objekte || [];
    var o = allObjs.find(function (x) { return x.id === objId; });
    if (!o) return;
    var descCnt = getDescendantIds(allObjs, objId).length;
    var curPath = o.parentId ? getFullPathLabel(allObjs, o.parentId) : "Oberste Ebene";
    var body =
      '<div style="font-size:0.8rem;color:var(--text-2);margin-bottom:10px;line-height:1.45;">' +
        'Wohin soll <strong>' + esc(o.name) + '</strong>' + (descCnt >0 ? (' (inkl. ' + descCnt + ' Unterobjekte)') : '') + ' verschoben werden?<br>' +
        '<span style="color:var(--text-muted);">Aktuell in: ' + esc(curPath) + '</span>' +
      '</div>' +
      '<input type="search" class="input" placeholder="Ziel-Raum oder Bereich suchen…" oninput="REMK_MOD_OBJEKTE.filterMoveTargets(this.value)" style="margin-bottom:10px;">' +
      '<div class="calm-card">' + renderTargetPickerRows(allObjs, objId, o.parentId || "", "moveObj", false) + '</div>' +
      '<div class="action-bar"><span></span><button type="button" class="btn" onclick="REMK_APP.closeSheet(true)">Abbrechen</button></div>';
    app.openSheet("↪ Verschieben: " + o.name, body, { lockBackdrop: false, confirmDirty: false });
  }

  function moveObj(objId, newParentId) {
    var app = global.REMK_APP;
    var allObjs = app.state.objekte || [];
    var o = allObjs.find(function (x) { return x.id === objId; });
    if (!o) return;
    var targetId = newParentId || "";
    if (targetId === objId || (targetId && getDescendantIds(allObjs, objId).indexOf(targetId) >= 0)) {
      app.toast("Kann nicht in sich selbst oder ein Unterobjekt verschoben werden.");
      return;
    }
    o.parentId = targetId;
    var targetObj = targetId ? allObjs.find(function (x) { return x.id === targetId; }) : null;
    if (targetObj) o.location = targetObj.name;
    var destLbl = targetObj ? getFullPathLabel(allObjs, targetObj.id) : "Oberste Ebene";
    app.commit("↪ Verschoben nach: " + destLbl);
    openDetail(objId, true, true);
  }

  function openDuplicateSheet(objId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var allObjs = app.state.objekte || [];
    var o = allObjs.find(function (x) { return x.id === objId; });
    if (!o) return;
    var body =
      '<div style="font-size:0.8rem;color:var(--text-2);margin-bottom:10px;line-height:1.45;">' +
        'Wähle den Ziel-Raum für eine Kopie von <strong>' + esc(o.name) + '</strong> (Stammdaten, Material/Ersatzteile &amp; Tech-Daten werden übernommen):' +
      '</div>' +
      '<input type="search" class="input" placeholder="Ziel-Raum suchen…" oninput="REMK_MOD_OBJEKTE.filterMoveTargets(this.value)" style="margin-bottom:10px;">' +
      '<div class="calm-card">' + renderTargetPickerRows(allObjs, objId, "", "duplicateObjTo", true) + '</div>' +
      '<div class="action-bar"><span></span><button type="button" class="btn" onclick="REMK_APP.closeSheet(true)">Abbrechen</button></div>';
    app.openSheet("⧉ Kopieren: " + o.name, body, { lockBackdrop: false, confirmDirty: false });
  }

  function duplicateObjTo(objId, targetParentId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var allObjs = app.state.objekte || [];
    var o = allObjs.find(function (x) { return x.id === objId; });
    if (!o) return;
    var targetObj = targetParentId ? allObjs.find(function (x) { return x.id === targetParentId; }) : null;
    var nid = B.uid("obj");
    var copy = {
      id: nid,
      name: o.name + (targetObj ? (" (" + targetObj.name + ")") : " (Kopie)"),
      nodeType: inferNodeType(o),
      parentId: targetParentId || "",
      category: o.category || "Gerät",
      location: targetObj ? targetObj.name : (o.location || ""),
      manufacturer: o.manufacturer || "",
      model: o.model || "",
      serialNo: "",
      warrantyUntil: o.warrantyUntil || "",
      visibility: o.visibility || "parents",
      nameplatePhotoId: "",
      contractor: o.contractor ? Object.assign({}, o.contractor) : {},
      consumables: (o.consumables || []).map(function (c) { return Object.assign({}, c, { id: B.uid("pt") }); }),
      techSpecs: (o.techSpecs || []).map(function (ts) { return Object.assign({}, ts); }),
      notes: [],
      links: (o.links || []).map(function (l) { return Object.assign({}, l, { id: B.uid("lk") }); })
    };
    app.state.objekte.push(copy);
    app.commit("⧉ Kopie erstellt");
    openDetail(nid, false, true);
  }

  function cycleNodeType(objId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var o = (app.state.objekte || []).find(function (x) { return x.id === objId; });
    if (!o) return;
    var order = ["area", "room", "device"];
    var cur = inferNodeType(o);
    var next = order[(order.indexOf(cur) + 1) % order.length];
    o.nodeType = next;
    app.commit("Profil: " + B.labelOf("nodeType", next));
    openDetail(objId, true, true);
  }

  function openDocForm(preAssetId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var opts = '<option value="">Allgemein (kein Objekt)</option>' + app.state.objekte.map(function (o) {
      return '<option value="' + o.id + '" ' + (preAssetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
    }).join("");
    var body =
      '<div class="field"><label>Dokument-Titel</label><input class="input" id="f_d_t" placeholder="z. B. Police_2026.pdf"></div>' +
      '<div class="field"><label>Google-Drive-Link</label><input class="input" id="f_d_u" placeholder="https://drive.google.com/..."></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Objekt</label><select id="f_d_o">' + opts + '</select></div>' +
        '<div class="field"><label>Kreis</label><select id="f_d_v"><option value="parents">Nur Eltern</option><option value="family">Familie</option><option value="extended">Großfamilie</option></select></div>' +
      '</div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_OBJEKTE.saveDoc()">Speichern</button></div>';
    app.openSheet("Cloud-Dokument verknüpfen", body);
  }

  function saveDoc() {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP;
    var t = (document.getElementById("f_d_t").value || "").trim(), u = (document.getElementById("f_d_u").value || "").trim();
    if (!t || !u) return;
    app.state.dmsDokumente.unshift({ id: global.REMK_BRIDGE.uid("doc"), assetId: document.getElementById("f_d_o").value, title: t, provider: "Google Drive", url: u, visibility: document.getElementById("f_d_v").value, updatedAt: global.REMK_BRIDGE.todayIso(0) });
    app.closeSheet(true);
    app.commit("Dokument verknüpft");
  }


  // ---- v3.5: MULTI-DOKUMENT BATCH-UPLOAD, VORSCHAU & LÖSCHEN ----
  var _pendingFiles = [];
  var _pendingReturnAssetId = "";

  function formatBytes(b) {
    if (!b) return "";
    if (b < 1024 * 1024) return Math.round(b / 1024) + " KB";
    return (b / (1024 * 1024)).toFixed(1) + " MB";
  }

  function openMultiDocForm(preAssetId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    _pendingFiles = [];
    _pendingReturnAssetId = preAssetId || "";

    var assetOpts = '<option value="">Allgemein (kein Objekt)</option>' +
      (app.state.objekte || []).map(function (o) {
        return '<option value="' + o.id + '" ' + (preAssetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
      }).join("");

    var body =
      '<div id="dms-dropzone" class="dms-dropzone" onclick="document.getElementById(\'f_dms_multi\').click()">' +
        '<div style="font-weight:700;font-size:0.9rem;">Mehrere Dateien auswählen oder hierher ziehen</div>' +
        '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;">Alle gängigen Formate (PDF, Word, Excel, CSV, ZIP, Bilder · bis 8 MB EU-Cloud + FIFO-Warteschlange)</div>' +
        '<input type="file" id="f_dms_multi" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ods,.odt,.ppt,.pptx,.csv,.txt,.rtf,.md,.zip,.eml,.ics,.vcf,.m4a,.mp3,.ogg,.wav" style="display:none" onchange="REMK_MOD_OBJEKTE.handleFileSelect(this.files);this.value=\'\';">' +
      '</div>' +
      '<div class="f-grid" style="margin-top:10px;">' +
        '<div class="field"><label>Ziel-Objekt (für alle)</label><select id="f_dms_asset">' + assetOpts + '</select></div>' +
        '<div class="field"><label>Kategorie</label><select id="f_dms_cat">' +
          '<option>Rechnung</option><option>Garantie</option><option>Prüfbericht</option><option>Vertrag</option><option>Anleitung</option><option>Typenschild</option><option>Sonstiges</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="field"><label>Sichtbarkeit</label><select id="f_dms_vis">' +
        '<option value="parents">Nur Eltern</option><option value="family">Familie</option><option value="private">Privat</option><option value="extended">Großfamilie</option>' +
      '</select></div>' +
      '<div id="dms-queue-list"></div>' +
      '<div id="dms-progress" style="display:none;margin-top:10px;"></div>' +
      '<div id="dms-storage-hint" style="font-size:0.72rem;color:var(--text-muted);margin-top:8px;"></div>' +
      '<div class="action-bar">' +
        '<button type="button" class="btn sm" onclick="document.getElementById(\'f_dms_multi\').click()">+ Weitere</button>' +
        '<div class="action-bar-right">' +
          '<button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button>' +
          '<button type="button" class="btn primary" id="btn-dms-save-batch" onclick="REMK_MOD_OBJEKTE.saveBatchDocs()" disabled>Hochladen (0)</button>' +
        '</div>' +
      '</div>';

    app.openSheet("Dokumente hochladen (Batch)", body, { lockBackdrop: true, confirmDirty: false });

    var dz = document.getElementById("dms-dropzone");
    if (dz) {
      ["dragenter", "dragover"].forEach(function (evName) {
        dz.addEventListener(evName, function (e) { e.preventDefault(); dz.classList.add("drag-over"); });
      });
      ["dragleave", "drop"].forEach(function (evName) {
        dz.addEventListener(evName, function (e) { e.preventDefault(); dz.classList.remove("drag-over"); });
      });
      dz.addEventListener("drop", function (e) {
        if (e.dataTransfer && e.dataTransfer.files) handleFileSelect(e.dataTransfer.files);
      });
    }

    if (B.getStorageInfo) {
      B.getStorageInfo().then(function (info) {
        var el = document.getElementById("dms-storage-hint");
        if (el && info.quotaMb >0) {
          el.textContent = "Offline-Speicher belegt: " + info.usedMb + " MB (" + info.pct + " %)";
        }
      });
    }
  }

  function handleFileSelect(fileList) {
    if (!fileList || !fileList.length) return;
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      var cleanTitle = (f.name || "Dokument").replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
      _pendingFiles.push({ file: f, title: cleanTitle || f.name });
    }
    renderQueue();
  }

  function renderQueue() {
    var esc = global.REMK_BRIDGE.esc;
    var box = document.getElementById("dms-queue-list");
    var btn = document.getElementById("btn-dms-save-batch");
    if (!box || !btn) return;

    btn.disabled = _pendingFiles.length === 0;
    btn.textContent = "Hochladen (" + _pendingFiles.length + ")";

    if (!_pendingFiles.length) {
      box.innerHTML = "";
      return;
    }

    box.innerHTML = '<div class="calm-card" style="margin-top:8px;">' +
      _pendingFiles.map(function (item, idx) {
        var isPdf = /\.pdf$/i.test(item.file.name || "") || item.file.type === "application/pdf";
        return '<div class="calm-row" style="gap:8px;align-items:center;">' +
          '<span class="tag ' + (isPdf ? "orange" : "emerald") + '">' + (isPdf ? "PDF" : "IMG") + '</span>' +
          '<input class="input" style="flex:1;min-height:38px;padding:6px 10px;" value="' + esc(item.title) + '" onchange="REMK_MOD_OBJEKTE.renameQueued(' + idx + ',this.value)">' +
          '<span style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap;">' + formatBytes(item.file.size) + '</span>' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_OBJEKTE.removeQueued(' + idx + ')">✕</button>' +
        '</div>';
      }).join("") + '</div>';
  }

  function renameQueued(idx, val) { if (_pendingFiles[idx]) _pendingFiles[idx].title = (val || "").trim(); }
  function removeQueued(idx) { _pendingFiles.splice(idx, 1); renderQueue(); }

  async function saveBatchDocs() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    if (!_pendingFiles.length) return;

    var assetId = document.getElementById("f_dms_asset").value;
    var docType = document.getElementById("f_dms_cat").value;
    var vis = document.getElementById("f_dms_vis").value;
    var prog = document.getElementById("dms-progress");
    var btn = document.getElementById("btn-dms-save-batch");

    btn.disabled = true;
    prog.style.display = "block";

    var okCount = 0, errors = [];
    app.state.dmsDokumente = app.state.dmsDokumente || [];

    for (var i = 0; i < _pendingFiles.length; i++) {
      var item = _pendingFiles[i];
      var pct = Math.round(((i + 1) / _pendingFiles.length) * 100);
      prog.innerHTML =
        '<div style="font-size:0.78rem;margin-bottom:5px;">Verarbeite ' + (i + 1) + ' von ' + _pendingFiles.length + ' (' + B.esc(item.title) + ')…</div>' +
        '<div class="dms-prog-track"><div class="dms-prog-fill" style="width:' + pct + '%"></div></div>';

      try {
        var saved = await B.saveFileToMedia(item.file);
        var docObj = {
          id: B.uid("doc"),
          title: item.title || item.file.name,
          fileName: saved.fileName || item.file.name || item.title,
          assetId: assetId,
          docType: docType,
          provider: "Lokal (Offline)",
          moduleKey: "dms",
          mediaId: saved.mediaId,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          storagePath: "",
          cloudSynced: false,
          cloudState: saved.cloudState || "queued",
          url: "",
          visibility: vis,
          createdAt: B.todayIso(0),
          uploadedAt: saved.uploadedAt
        };
        app.state.dmsDokumente.unshift(docObj);
        if (typeof B.sbUploadMediaFile === "function") {
          var upRes = await B.sbUploadMediaFile(app.state, docObj, saved.dataUrl);
          if (upRes && upRes.ok) docObj.provider = " EU-Cloud";
          else if (upRes && upRes.reason === "quota_full") docObj.provider = " Lokal (Warteschlange)";
          else if (upRes && upRes.reason === "too_large") docObj.provider = " Lokal (>8 MB)";
          else if (upRes && upRes.reason === "local_only") docObj.provider = " Nur lokal";
          else docObj.provider = "⏳ Warteschlange";
        }
        okCount++;
      } catch (err) {
        errors.push((err && err.message) ? err.message : item.file.name);
      }
    }

    var retId = _pendingReturnAssetId;
    _pendingFiles = [];
    _pendingReturnAssetId = "";
    app.closeSheet(true);
    app.commit(okCount + " Dokument(e) gespeichert" + (errors.length ? " (" + errors.length + " übersprungen)" : ""));
    if (retId && app._sheetOpen) openDetail(retId, true);
    if (errors.length) app.toast("Hinweis: " + errors[0]);
  }

  async function openDocPreview(docId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var d = (app.state.dmsDokumente || []).find(function (x) { return x.id === docId; });
    if (!d) return;

    var asset = (app.state.objekte || []).find(function (o) { return o.id === d.assetId; });
    var cloudBadge = d.cloudSynced ? " EU-Cloud" : (d.cloudState === "quota_queued" ? " Lokal (Warteschlange)" : (d.url ? " Cloud-Link" : " Lokal"));
    var metaLine = [asset ? asset.name : "Allgemein", d.docType || "Dokument", cloudBadge, d.sizeBytes ? formatBytes(d.sizeBytes) : "", d.createdAt || d.updatedAt || ""].filter(Boolean).join(" · ");

    if (d.url && !d.mediaId) {
      window.open(d.url, "_blank");
      return;
    }

    var dataUrl = d.mediaId ? B.getMedia(d.mediaId) : "";
    if (!dataUrl && d.storagePath && typeof B.loadMediaOrFetch === "function") {
      app.toast("Lade Datei aus EU-Cloud…");
      dataUrl = await B.loadMediaOrFetch(app.state, d);
    }
    if (!dataUrl) {
      app.toast(d.cloudState === "quota_queued" ? "Datei wartet auf dem anderen Gerät auf freien Cloud-Speicher." : "Datei nicht im Offline-Cache gefunden.");
      return;
    }

    var fName = d.fileName || d.title || "Dokument";
    var mime = d.mimeType || "application/octet-stream";
    var isImg = /^image\//i.test(mime);
    var isPdf = mime === "application/pdf";

    var previewHtml = "";
    if (isImg) {
      previewHtml = '<div style="text-align:center;margin-bottom:12px;"><img src="' + dataUrl + '" style="max-width:100%;max-height:56vh;border-radius:14px;border:1px solid var(--border);" alt="' + esc(d.title) + '"></div>';
    } else if (isPdf) {
      previewHtml = '<div class="calm-card" style="padding:18px;text-align:center;margin-bottom:12px;">' +
        '<div style="font-size:1.05rem;font-weight:800;color:var(--orange);margin-bottom:6px;">PDF-Dokument</div>' +
        '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;">' + esc(fName) + '</div>' +
        '<button type="button" class="btn primary" onclick="REMK_MOD_OBJEKTE.openSmartDoc(\'' + d.id + '\',true)">PDF öffnen ↗</button>' +
      '</div>';
    } else {
      previewHtml = '<div class="calm-card" style="padding:18px;text-align:center;margin-bottom:12px;">' +
        '<div style="font-size:1.05rem;font-weight:800;color:var(--cyan);margin-bottom:6px;"> ' + esc(fName) + '</div>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:12px;">' + esc(mime) + ' · ' + formatBytes(d.sizeBytes || 0) + '</div>' +
        '<button type="button" class="btn primary" onclick="REMK_MOD_OBJEKTE.openSmartDoc(\'' + d.id + '\',true)">In passender App öffnen ↗</button>' +
      '</div>';
    }

    var body =
      '<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:10px;">' + esc(metaLine) + '</div>' +
      previewHtml +
      '<div class="action-bar">' +
        '<button type="button" class="btn sm danger" onclick="REMK_MOD_OBJEKTE.deleteDoc(\'' + d.id + '\')">Löschen</button>' +
        '<div class="action-bar-right">' +
          '<button type="button" class="btn sm cyan" onclick="REMK_MOD_OBJEKTE.openSmartDoc(\'' + d.id + '\',false)">Teilen / Speichern ↗</button>' +
          '<button type="button" class="btn sm primary" onclick="REMK_APP.closeSheet()">Fertig</button>' +
        '</div>' +
      '</div>';
    app.openSheet(d.title, body, { lockBackdrop: false, confirmDirty: false });
  }

  async function openSmartDoc(docId, openDirectly) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var d = (app.state.dmsDokumente || []).find(function (x) { return x.id === docId; });
    if (!d) return;
    var dataUrl = await B.loadMediaOrFetch(app.state, d);
    if (!dataUrl) { app.toast("Datei konnte nicht geladen werden."); return; }
    B.openMediaFileSmart(d.fileName || d.title || "Dokument", d.mimeType || "application/octet-stream", dataUrl, openDirectly);
  }

  function openPdfBlob(docId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var d = (app.state.dmsDokumente || []).find(function (x) { return x.id === docId; });
    if (!d || !d.mediaId) return;
    var dataUrl = B.getMedia(d.mediaId);
    if (!dataUrl) return;
    fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
      var blobUrl = URL.createObjectURL(blob);
      var w = window.open(blobUrl, "_blank");
      if (!w) {
        var a = document.createElement("a");
        a.href = blobUrl;
        a.download = (d.title || "Dokument").replace(/[^a-zA-Z0-9äöüÄÖÜß._-]/g, "_") + ".pdf";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      setTimeout(function () { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }, 60000);
    }).catch(function () {
      window.open(dataUrl, "_blank");
    });
  }

  function deleteDoc(docId, stayAssetId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("cafm_dms")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var d = (app.state.dmsDokumente || []).find(function (x) { return x.id === docId; });
    if (!d) return;
    if (typeof B.sbDeleteMediaFile === "function") B.sbDeleteMediaFile(app.state, d); else if (d.mediaId && B.deleteMedia) B.deleteMedia(d.mediaId);
    app.state.dmsDokumente = (app.state.dmsDokumente || []).filter(function (x) { return x.id !== docId; });
    if (!stayAssetId) app.closeSheet(true);
    app.commit("Dokument entfernt");
    if (stayAssetId) openDetail(stayAssetId, true);
  }


  function openTemplateWizard() {
    var app = global.REMK_APP;
    var cards = [
      { k: "wohnung", title: "Mietwohnung (3 Zimmer)", sub: "Wohnung mit Küche, Bad, Wohnzimmer, Schlafzimmer, Flur, Waschmaschine, Spülmaschine & 4 Wartungen" },
      { k: "haus", title: "Einfamilienhaus + Garten", sub: "Haus mit Heizungsraum, Keller, Küche, Bad, Wohnzimmer, Garten, Heizung & 4 Wartungen" },
      { k: "auto", title: "Auto / Fahrzeug", sub: "Fahrzeug-Akte inkl. Reifenwechsel (Frühjahr/Herbst), TÜV/HU-Check & Inspektions-Erinnerung" }
    ];
    var body =
      '<div style="font-size:0.8rem;color:var(--text-2);line-height:1.45;margin-bottom:12px;">' +
        'Legt eine saubere Grundstruktur mit einem Tipp an. Alles, was du nicht brauchst, kannst du später einfach löschen.' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">' +
        cards.map(function (c) {
          return '<button type="button" class="calm-card" style="width:100%;text-align:left;padding:13px 14px;cursor:pointer;" onclick="REMK_MOD_OBJEKTE.applyHouseholdTemplate(\'' + c.k + '\')">' +
            '<div style="font-size:0.9rem;font-weight:800;color:var(--text);">' + c.title + '</div>' +
            '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:3px;line-height:1.35;">' + c.sub + '</div>' +
          '</button>';
        }).join("") +
      '</div>' +
      '<button type="button" class="btn" style="width:100%;" onclick="REMK_APP.closeSheet(true)">Abbrechen</button>';
    app.openSheet("1-Tap Haushalts-Vorlagen", body, { lockBackdrop: false, confirmDirty: false });
  }

  function applyHouseholdTemplate(kind) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    if (app && typeof app.requireFeature === "function" && !app.requireFeature("cafm_dms")) return;
    var u = app.getActiveUser();
    app.state.objekte = app.state.objekte || [];
    app.state.aufgaben = app.state.aufgaben || [];
    var addedObjs = 0, addedTasks = 0;

    function addObj(name, nodeType, category, parentId, location, consumables) {
      var exists = app.state.objekte.find(function (x) {
        return x && x.name === name && (x.parentId || "") === (parentId || "");
      });
      if (exists) return exists.id;
      var id = B.uid("obj");
      app.state.objekte.push({
        id: id, name: name, nodeType: nodeType, category: category,
        parentId: parentId || "", location: location || name,
        visibility: "family", createdBy: u.id,
        consumables: consumables || [], techSpecs: [], notes: [], links: [], contractor: {}
      });
      addedObjs++;
      return id;
    }

    function addMaintTask(title, assetId, dueDays, rec, recEvery, recUnit) {
      var exists = app.state.aufgaben.find(function (t) { return t && t.title === title && t.assetId === assetId && t.status !== "done"; });
      if (exists) return;
      app.state.aufgaben.unshift({
        id: B.uid("t"), type: "task", title: title,
        checklist: [], assignees: [u.id], teamRule: "one_enough", priority: "normal",
        status: "open", createdAt: B.nowIso(), createdBy: u.id,
        dueAt: B.todayIso(dueDays), completedAt: "", completedBy: "",
        recurrence: rec || "custom", recEvery: recEvery || 6, recUnit: recUnit || "months", recMode: "completion",
        seriesId: B.uid("s"), maxOpen: 1, requiresReview: false, assetId: assetId || "",
        visibility: "family", costEur: 0, photoId: ""
      });
      addedTasks++;
    }

    if (kind === "wohnung") {
      var wId = addObj("Wohnung", "area", "Wohnung", "", "Wohnung");
      var kId = addObj("Küche", "room", "Raum", wId, "Wohnung · Küche");
      var bId = addObj("Bad", "room", "Raum", wId, "Wohnung · Bad");
      addObj("Wohnzimmer", "room", "Raum", wId, "Wohnung · Wohnzimmer");
      addObj("Schlafzimmer", "room", "Raum", wId, "Wohnung · Schlafzimmer");
      addObj("Flur", "room", "Raum", wId, "Wohnung · Flur");
      var wmId = addObj("Waschmaschine", "device", "Gerät", bId, "Wohnung · Bad", [
        { id: B.uid("pt"), name: "Entkalker-Tabs", spec: "Standard", priceEur: 6.90, dept: "Drogerie", qty: 1, minQty: 1, unit: "Pkg" }
      ]);
      var spId = addObj("Spülmaschine", "device", "Gerät", kId, "Wohnung · Küche", [
        { id: B.uid("pt"), name: "Spülmaschinensalz", spec: "2 kg", priceEur: 1.99, dept: "Drogerie", qty: 1, minQty: 1, unit: "Pkg" }
      ]);
      addMaintTask("Rauchmelder testen", wId, 30, "yearly", 1, "years");
      addMaintTask("Waschmaschine: Flusensieb reinigen", wmId, 14, "custom", 3, "months");
      addMaintTask("Spülmaschine: Maschinenpflege & Salz", spId, 21, "custom", 2, "months");
      addMaintTask("Heizkörper entlüften", wId, 45, "yearly", 1, "years");
    } else if (kind === "haus") {
      var hId = addObj("Haus & Garten", "area", "Haus", "", "Haus & Garten");
      var hzR = addObj("Heizungsraum", "room", "Raum", hId, "Haus · Heizungsraum");
      addObj("Keller", "room", "Raum", hId, "Haus · Keller");
      addObj("Küche", "room", "Raum", hId, "Haus · Küche");
      addObj("Bad", "room", "Raum", hId, "Haus · Bad");
      addObj("Wohnzimmer", "room", "Raum", hId, "Haus · Wohnzimmer");
      var gId = addObj("Garten & Terrasse", "room", "Raum", hId, "Haus · Garten");
      var hzId = addObj("Heizungsanlage", "device", "Gerät", hzR, "Haus · Heizungsraum", [
        { id: B.uid("pt"), name: "Heizungsfilter / Dichtung", spec: "Wartungsset", priceEur: 24.90, dept: "Baumarkt", qty: 1, minQty: 1, unit: "Stk" }
      ]);
      addMaintTask("Heizungswartung & Druck prüfen", hzId, 30, "yearly", 1, "years");
      addMaintTask("Dachrinnen & Fallrohre prüfen", gId, 20, "custom", 6, "months");
      addMaintTask("Rauchmelder im Haus testen", hId, 30, "yearly", 1, "years");
      addMaintTask("Hauswasserfilter rückspülen", hzR, 14, "custom", 2, "months");
    } else if (kind === "auto") {
      var aId = addObj("Familienauto", "area", "Fahrzeug", "", "Garage", [
        { id: B.uid("pt"), name: "Scheibenwischer vorne", spec: "Passendes Set", priceEur: 26.90, dept: "Autozubehör", qty: 0, minQty: 1, unit: "Set" }
      ]);
      addMaintTask("Reifenwechsel (Sommer / Winter)", aId, 30, "custom", 6, "months");
      addMaintTask("TÜV / HU-Termin prüfen", aId, 60, "custom", 2, "years");
      addMaintTask("Inspektion & Ölstand prüfen", aId, 21, "yearly", 1, "years");
    }

    app.closeSheet(true);
    app.commit("Vorlage angelegt: " + addedObjs + " Objekte & " + addedTasks + " Wartungen");
  }

  async function onNameplateAiScan(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var file = inp && inp.files && inp.files[0];
    if (!file) return;
    try {
      app.toast("Foto-KI liest Typenschild aus…");
      var saved = await B.saveFileToMedia(file);
      var res = await B.sbScanPhotoWithAi(app.state, saved.dataUrl, "nameplate", "Typenschild eines Haushaltsgeräts oder Fahrzeugs");
      if (res && res.ok && res.data) {
        var d = res.data;
        var setV = function (id, val) { var el = document.getElementById(id); if (el && val) el.value = String(val); };
        setV("f_o_n", d.name || ((d.manufacturer || "") + " " + (d.model || "")).trim());
        setV("f_o_m", d.manufacturer);
        setV("f_o_mod", d.model);
        setV("f_o_sn", d.serialNo);
        var ntEl = document.getElementById("f_o_nt");
        if (ntEl && !ntEl.value) ntEl.value = "device";
        var fold = document.querySelector("#sheet-body details.fold");
        if (fold) fold.open = true;
        app.toast("Typenschild erkannt — bitte kurz prüfen");
      } else {
        app.toast((res && res.message) || "Keine Typenschild-Daten erkannt.");
      }
    } catch (e) {
      app.toast((e && e.message) || "Foto konnte nicht gelesen werden.");
    }
    inp.value = "";
  }

  global.REMK_MOD_OBJEKTE = {
    openTemplateWizard: openTemplateWizard, applyHouseholdTemplate: applyHouseholdTemplate,
    render: render, setLoc: function (l) { locFilter = l; global.REMK_APP.render(); }, setViewMode: function (m) { objViewMode = m; global.REMK_APP.render(); }, getFullPathLabel: getFullPathLabel,
    assetCostBreakdown: assetCostBreakdown,
    openDetail: openDetail, setDetailTab: setDetailTab, toggleDetailEdit: toggleDetailEdit, openMoreActions: openMoreActions, openQuickAddForAsset: openQuickAddForAsset, openPartDetail: openPartDetail, openPartForm: openPartForm, scanPartEan: scanPartEan, savePart: savePart, delPart: delPart,
    openTechForm: openTechForm, saveTech: saveTech, delTech: delTech,
    openNoteForm: openNoteForm, saveNote: saveNote, delNote: delNote,
    openLinkForm: openLinkForm, saveLink: saveLink, delLink: delLink,
    openContractorForm: openContractorForm, saveContractor: saveContractor,
    openNameplateUpload: openNameplateUpload, saveNameplate: saveNameplate, deleteNameplate: deleteNameplate, confirmDeleteNameplate: confirmDeleteNameplate, openNameplateLightbox: openNameplateLightbox, stepPartQty: stepPartQty,
    exportAssetDossier: exportAssetDossier, addPartToShop: addPartToShop, showQr: showQr,
    openObjForm: openObjForm, saveObj: saveObj, delObj: delObj, confirmDelObj: confirmDelObj, openMoveSheet: openMoveSheet, filterMoveTargets: filterMoveTargets, moveObj: moveObj, openDuplicateSheet: openDuplicateSheet, duplicateObjTo: duplicateObjTo, cycleNodeType: cycleNodeType, openDocForm: openDocForm, saveDoc: saveDoc,
    openMultiDocForm: openMultiDocForm, handleFileSelect: handleFileSelect, renameQueued: renameQueued, removeQueued: removeQueued, saveBatchDocs: saveBatchDocs, openDocPreview: openDocPreview, openSmartDoc: openSmartDoc, openPdfBlob: openPdfBlob, deleteDoc: deleteDoc, onNameplateAiScan: onNameplateAiScan
  };
})(window);
