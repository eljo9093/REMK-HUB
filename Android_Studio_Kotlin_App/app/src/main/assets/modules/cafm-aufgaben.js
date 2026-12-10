/* ============================================================================
   RE:MK Modul: Aufgaben v3.0
   - 100 % deutsche Badges & saubere einzeilige Button-Leiste
   - Einzeln abhakbare Checklisten-Unterpunkte direkt im Detail-Popup
   - Saison- & Inspektions-Rundgänge (SOP-Vorlagen) per 1 Tap startbar
   - Störungsmeldung mit Foto direkt am CAFM-Objekt
   ============================================================================ */
(function (global) {
  "use strict";

  var uiFilter = { person: "all", statusTab: "open", showDone: false };

  function normChecklist(list) {
    return (list || []).map(function (c) {
      if (typeof c === "string") return { text: c, done: false };
      return { text: c.text || "", done: !!c.done };
    });
  }

  function getVisibleTasks(app) {
    var s = app.state, u = app.getActiveUser();
    var isChild = u.role === "child";
    return (s.aufgaben || []).filter(function (t) {
      if (!global.REMK_BRIDGE.canUserSee(u, t.visibility, t.assignees)) return false;
      if (isChild && u.widgetLockOwnOnly) {
        var mine = (t.assignees || []).indexOf(u.id) >= 0;
        if (!mine && t.type !== "pin") return false;
      }
      return true;
    });
  }

  function formatDueShort(dueIso) {
    if (!dueIso) return "";
    var today = global.REMK_BRIDGE.todayIso(0);
    var tom = global.REMK_BRIDGE.todayIso(1);
    if (dueIso === today) return "Heute";
    if (dueIso === tom) return "Morgen";
    if (dueIso < today) return "Überfällig";
    return dueIso.slice(8, 10) + "." + dueIso.slice(5, 7) + ".";
  }

  function renderTaskRow(app, t) {
    var esc = global.REMK_BRIDGE.esc;
    var members = app.state.members || [];
    var dots = (t.assignees || []).map(function (aid) {
      var m = members.find(function (x) { return x.id === aid; });
      return m ? '<span class="dot" style="background:' + m.color + ';"></span>' : '';
    }).join("");
    var names = (t.assignees || []).map(function (aid) {
      var m = members.find(function (x) { return x.id === aid; });
      return m ? m.name : "";
    }).filter(Boolean).join(", ");

    var chk = normChecklist(t.checklist);
    var chkInfo = chk.length ? " · " + chk.filter(function (c) { return c.done; }).length + "/" + chk.length : "";

    var checkCls = t.status === "done" ? "done" : (t.status === "pending_review" ? "pending" : "");
    var checkTxt = t.status === "done" ? "✓" : (t.status === "pending_review" ? "!" : "");

    var rightTag = "";
    if (t.status === "pending_review") rightTag = '<span class="tag amber">Prüfen</span>';
    else if (t.type === "pin") rightTag = '<span class="tag orange">Pin</span>';
    else if (t.type === "issue") rightTag = '<span class="tag red">Störung</span>';
    else if (t.priority === "urgent") rightTag = '<span class="tag red">Sofort</span>';
    else if (t.dueAt) {
      var ds = formatDueShort(t.dueAt);
      rightTag = '<span class="tag ' + (ds === "Überfällig" ? "red" : (ds === "Heute" ? "orange" : "")) + '">' + ds + '</span>';
    }

    return (
      '<div class="calm-row ' + (t.status === "done" ? "done" : "") + '" onclick="REMK_MOD_AUFGABEN.openDetail(\'' + t.id + '\')">' +
        '<button class="check-btn ' + checkCls + '" onclick="event.stopPropagation();REMK_MOD_AUFGABEN.toggle(\'' + t.id + '\')">' + checkTxt + '</button>' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(t.title) + '</div>' +
          '<div class="row-sub"><span class="dot-group">' + dots + '</span><span>' + esc(names) + chkInfo + '</span></div>' +
        '</div>' +
        '<div class="row-right">' + rightTag + '</div>' +
      '</div>'
    );
  }

  function render(app) {
    var esc = global.REMK_BRIDGE.esc;
    var u = app.getActiveUser();
    var isChild = u.role === "child";
    var allVis = getVisibleTasks(app);

    var openCnt = allVis.filter(function (t) { return t.status !== "done"; }).length;
    var revCnt = allVis.filter(function (t) { return t.status === "pending_review"; }).length;
    var doneCntAll = allVis.filter(function (t) { return t.status === "done"; }).length;

    var childBar = "";
    if (isChild) {
      var own = allVis.filter(function (t) { return t.type !== "pin" && (t.assignees || []).indexOf(u.id) >= 0; });
      var doneCnt = own.filter(function (t) { return t.status === "done" || t.status === "pending_review"; }).length;
      var pct = own.length ? Math.round((doneCnt / own.length) * 100) : 100;
      childBar =
        '<div class="calm-card padded">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<strong style="font-size:0.88rem;">Heute ' + doneCnt + ' von ' + own.length + ' erledigt</strong>' +
            '<span class="tag emerald">' + (u.streakDays || 1) + ' Tage Serie</span>' +
          '</div>' +
          '<div class="prog-track"><div class="prog-fill" style="width:' + pct + '%;"></div></div>' +
        '</div>';
    }

    var tabPills =
      '<div class="h-strip">' +
        '<button class="pill-btn ' + (uiFilter.statusTab === "open" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'open\')">Offen ' + openCnt + '</button>' +
        (!isChild ? '<button class="pill-btn ' + (uiFilter.statusTab === "review" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'review\')">Prüfen ' + revCnt + '</button>' : '') +
        '<button class="pill-btn ' + (uiFilter.statusTab === "done" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'done\')">Erledigt' + (doneCntAll ? ' ' + doneCntAll : '') + '</button>' +
      '</div>';

    var personStrip = "";
    if (!isChild && app.state.members.length > 1) {
      personStrip = '<div class="h-strip" style="padding-top:0;">' +
        '<button class="pill-btn ' + (uiFilter.person === "all" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'all\')">Alle</button>' +
        app.state.members.map(function (m) {
          return '<button class="pill-btn ' + (uiFilter.person === m.id ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'' + m.id + '\')"><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</button>';
        }).join("") +
      '</div>';
    }

    var filtered = allVis.filter(function (t) {
      if (uiFilter.statusTab === "open" && t.status === "done") return false;
      if (uiFilter.statusTab === "review" && t.status !== "pending_review") return false;
      if (uiFilter.statusTab === "done" && t.status !== "done") return false;
      if (uiFilter.person !== "all" && (t.assignees || []).indexOf(uiFilter.person) < 0) return false;
      return true;
    });

    var prioOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
    filtered.sort(function (a, b) {
      if (a.status === "pending_review" && b.status !== "pending_review") return -1;
      if (a.status !== "pending_review" && b.status === "pending_review") return 1;
      if (a.type === "issue" && b.type !== "issue") return -1;
      if (a.type !== "issue" && b.type === "issue") return 1;
      if (a.type === "pin" && b.type !== "pin") return -1;
      if (a.type !== "pin" && b.type === "pin") return 1;
      return (prioOrder[a.priority] || 2) - (prioOrder[b.priority] || 2);
    });

    var rows = filtered.length
      ? filtered.map(function (t) { return renderTaskRow(app, t); }).join("")
      : '<div class="empty-state">Alles erledigt.</div>';

    var cta = '<div class="mod-bottom-cta"><button class="cta-orange-pill" onclick="REMK_MOD_AUFGABEN.openForm()">+ Neue Aufgabe</button></div>';

    return childBar + tabPills + personStrip + '<div class="calm-card">' + rows + '</div>' + cta;
  }

  function openDetail(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    t.checklist = normChecklist(t.checklist);

    var asset = (app.state.objekte || []).find(function (o) { return o.id === t.assetId; });
    var names = (t.assignees || []).map(function (aid) {
      var m = app.state.members.find(function (x) { return x.id === aid; });
      return m ? m.name : "";
    }).filter(Boolean).join(", ");
    var isParent = u.role === "admin" || u.role === "parent";

    var photoSrc = t.photoId ? B.getMedia(t.photoId) : "";
    var photoHtml = photoSrc
      ? '<div style="margin-bottom:12px;"><img src="' + photoSrc + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;border:1px solid var(--border);"></div>'
      : '';

    var doneSteps = t.checklist.filter(function (c) { return c.done; }).length;
    var chkHtml =
      '<div style="margin:12px 0;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span class="sec-title">Checkliste' + (t.checklist.length ? ' (' + doneSteps + '/' + t.checklist.length + ')' : '') + '</span>' +
          '<button class="sec-link" onclick="REMK_MOD_AUFGABEN.addCheckStep(\'' + t.id + '\')">+ Punkt</button>' +
        '</div>' +
        (t.checklist.length
          ? t.checklist.map(function (c, idx) {
              return '<div class="chk-item ' + (c.done ? "done" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleCheckStep(\'' + t.id + '\',' + idx + ')">' +
                '<span class="check-btn ' + (c.done ? "done" : "") + '" style="width:20px;height:20px;font-size:0.7rem;">' + (c.done ? "✓" : "") + '</span>' +
                '<span style="flex:1;">' + esc(c.text) + '</span>' +
              '</div>';
            }).join("")
          : '<div style="font-size:0.78rem;color:var(--text-muted);">Keine Unterpunkte.</div>') +
      '</div>';

    var primaryAction = (isParent && t.status === "pending_review")
      ? '<button class="btn emerald" onclick="REMK_MOD_AUFGABEN.approve(\'' + t.id + '\')">Abnehmen ✓</button>'
      : '<button class="btn primary" onclick="REMK_MOD_AUFGABEN.toggle(\'' + t.id + '\');REMK_APP.closeSheet();">' + (t.status === "done" ? "Öffnen" : "Erledigen") + '</button>';

    var body =
      photoHtml +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">' +
        '<span class="tag ' + (t.priority === "urgent" ? "red" : (t.priority === "high" ? "orange" : "cyan")) + '">' + B.labelOf("prio", t.priority) + '</span>' +
        '<span class="tag">' + B.labelOf("vis", t.visibility) + '</span>' +
        (t.recurrence && t.recurrence !== "once" ? '<span class="tag">' + B.labelOf("rec", t.recurrence) + '</span>' : '') +
        (asset ? '<span class="tag cyan" style="cursor:pointer;" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + asset.id + '\')">' + esc(asset.name) + '</span>' : '') +
        (t.costEur > 0 ? '<span class="tag amber">' + t.costEur + ' €</span>' : '') +
      '</div>' +
      '<div style="font-size:0.83rem;color:var(--text-2);line-height:1.6;">' +
        '<div><strong>Zuständig:</strong> ' + esc(names) + ((t.assignees || []).length > 1 ? ' (' + (t.teamRule === "each" ? "Jeder einzeln" : "Einer reicht") + ')' : '') + '</div>' +
        '<div><strong>Fällig:</strong> ' + esc(t.dueAt || "Kein Datum") + ' · <strong>Erstellt:</strong> ' + esc((t.createdAt || "").slice(0, 10)) + '</div>' +
        (t.completedAt ? '<div><strong>Erledigt am:</strong> ' + esc(t.completedAt.slice(0, 16).replace("T", " ")) + '</div>' : '') +
      '</div>' +
      chkHtml +
      '<div class="action-bar">' +
        '<div style="display:flex;gap:6px;">' +
          (isParent ? '<button class="btn sm" onclick="REMK_MOD_AUFGABEN.openForm(\'' + t.id + '\')">Bearbeiten</button>' : '') +
          (isParent ? '<button class="btn sm danger" onclick="REMK_MOD_AUFGABEN.remove(\'' + t.id + '\')">Löschen</button>' : '') +
        '</div>' +
        '<div class="action-bar-right">' + primaryAction + '</div>' +
      '</div>';

    app.openSheet(t.title, body, { lockBackdrop: false, confirmDirty: false, replace: !!arguments[1], onRestore: function () { openDetail(id, true); } });
  }

  function toggleCheckStep(taskId, idx) {
    var app = global.REMK_APP;
    var t = app.state.aufgaben.find(function (x) { return x.id === taskId; });
    if (!t) return;
    t.checklist = normChecklist(t.checklist);
    if (t.checklist[idx]) t.checklist[idx].done = !t.checklist[idx].done;
    app.commit();
    openDetail(taskId, true);
  }

  function addCheckStep(taskId) {
    var app = global.REMK_APP;
    app.openPromptSheet("Neuer Unterpunkt", "Checklisten-Unterpunkt", "", "z. B. Filter prüfen…", function (txt) {
      var t = app.state.aufgaben.find(function (x) { return x.id === taskId; });
      if (!t || !txt || !txt.trim()) return;
      t.checklist = normChecklist(t.checklist);
      t.checklist.push({ text: txt.trim(), done: false });
      app.commit("Unterpunkt hinzugefügt");
      openDetail(taskId, true);
    }, { confirmText: "Hinzufügen" });
  }

  function openForm(editId, presetType) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var t = editId ? app.state.aufgaben.find(function (x) { return x.id === editId; }) : null;
    var u = app.getActiveUser();
    var assignIds = t ? (t.assignees || []) : [u.id];
    var curType = t ? t.type : (presetType || "task");

    var assignBoxes = app.state.members.map(function (m) {
      var chk = assignIds.indexOf(m.id) >= 0 ? "checked" : "";
      return '<label class="pill-btn" style="cursor:pointer;"><input type="checkbox" name="t_assign" value="' + m.id + '" ' + chk + '><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</label>';
    }).join("");

    var assetOpts = '<option value="">Kein Objekt</option>' +
      (app.state.objekte || []).map(function (o) {
        return '<option value="' + o.id + '" ' + (t && t.assetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
      }).join("");

    var chkStr = t ? normChecklist(t.checklist).map(function (c) { return c.text; }).join(", ") : "";

    var body =
      '<div class="field"><label>' + (curType === "issue" ? "Was ist defekt / auffällig?" : "Aufgabe") + '</label><input class="input" id="f_t_title" value="' + esc(t ? t.title : "") + '" placeholder="' + (curType === "issue" ? "z. B. Wasserhahn Bad tropft" : "z. B. Müll rausbringen, TÜV buchen") + '"></div>' +
      '<div class="field"><label>Wer? (Mehrfach-Auswahl)</label><div class="h-strip" style="margin-bottom:4px;">' + assignBoxes + '</div></div>' +
      (curType === "issue" ? '<div class="field"><label>Beleg-/Schadensfoto (optional)</label><input type="file" accept="image/*" class="input" id="f_t_photo"></div>' : '') +
      '<div class="f-grid">' +
        '<div class="field"><label>Fällig bis</label><input type="date" class="input" id="f_t_due" value="' + esc(t ? t.dueAt : global.REMK_BRIDGE.todayIso(0)) + '"></div>' +
        '<div class="field"><label>Priorität</label><select id="f_t_prio">' +
          '<option value="normal" ' + (!t || t.priority === "normal" ? "selected" : "") + '>Normal</option>' +
          '<option value="high" ' + ((t && t.priority === "high") || (!t && curType === "issue") ? "selected" : "") + '>Hoch</option>' +
          '<option value="urgent" ' + (t && t.priority === "urgent" ? "selected" : "") + '>Sofort</option>' +
          '<option value="low" ' + (t && t.priority === "low" ? "selected" : "") + '>Niedrig</option>' +
        '</select></div>' +
        '<div class="field"><label>Kreis</label><select id="f_t_vis">' +
          '<option value="family" ' + (!t || t.visibility === "family" ? "selected" : "") + '>Familie</option>' +
          '<option value="extended" ' + (t && t.visibility === "extended" ? "selected" : "") + '>Großfamilie (Oma & Opa)</option>' +
          '<option value="parents" ' + (t && t.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option>' +
          '<option value="private" ' + (t && t.visibility === "private" ? "selected" : "") + '>Privat</option>' +
        '</select></div>' +
        '<div class="field"><label>Typ</label><select id="f_t_type">' +
          '<option value="task" ' + (curType === "task" ? "selected" : "") + '>Aufgabe</option>' +
          '<option value="issue" ' + (curType === "issue" ? "selected" : "") + '>Störungsmeldung</option>' +
          '<option value="pin" ' + (curType === "pin" ? "selected" : "") + '>Pinboard-Notiz</option>' +
        '</select></div>' +
      '</div>' +
      '<details class="fold" ' + (curType === "issue" ? "open" : "") + '><summary>Erweitert (Objekt, Intervall, Checkliste, Kinder-Prüfung)</summary>' +
        '<div class="f-grid" style="margin-top:10px;">' +
          '<div class="field"><label>CAFM-Objekt</label><select id="f_t_asset">' + assetOpts + '</select></div>' +
          '<div class="field"><label>Wiederholung</label><select id="f_t_rec">' +
            '<option value="once" ' + (!t || t.recurrence === "once" ? "selected" : "") + '>Einmalig</option>' +
            '<option value="daily" ' + (t && t.recurrence === "daily" ? "selected" : "") + '>Täglich</option>' +
            '<option value="weekly" ' + (t && t.recurrence === "weekly" ? "selected" : "") + '>Wöchentlich</option>' +
            '<option value="monthly" ' + (t && t.recurrence === "monthly" ? "selected" : "") + '>Monatlich</option>' +
            '<option value="yearly" ' + (t && t.recurrence === "yearly" ? "selected" : "") + '>Jährlich</option>' +
          '</select></div>' +
          '<div class="field"><label>Team-Regel</label><select id="f_t_team">' +
            '<option value="one_enough" ' + (!t || t.teamRule === "one_enough" ? "selected" : "") + '>Einer reicht</option>' +
            '<option value="each" ' + (t && t.teamRule === "each" ? "selected" : "") + '>Jeder einzeln</option>' +
          '</select></div>' +
          '<div class="field"><label>Kosten (€)</label><input type="number" class="input" id="f_t_cost" value="' + (t ? (t.costEur || 0) : 0) + '"></div>' +
        '</div>' +
        '<div class="field"><label>Checkliste (kommagetrennt)</label><input class="input" id="f_t_chk" value="' + esc(chkStr) + '" placeholder="Punkt 1, Punkt 2"></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;"><input type="checkbox" id="f_t_rev" ' + (t && t.requiresReview ? "checked" : "") + '> Eltern-Abnahme fürs Kind aktivieren</label>' +
      '</details>' +
      '<div class="action-bar">' +
        '<button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button>' +
        '<button class="btn primary" onclick="REMK_MOD_AUFGABEN.saveForm(\'' + (editId || "") + '\')">Speichern</button>' +
      '</div>';

    app.openSheet(t ? "Aufgabe bearbeiten" : (curType === "issue" ? "Störung melden" : "Neue Aufgabe"), body);
  }

  function saveForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_t_title").value || "").trim();
    if (!title) { app.toast("Bitte Titel eingeben."); return; }
    var assignees = Array.from(document.querySelectorAll('input[name="t_assign"]:checked')).map(function (el) { return el.value; });
    if (!assignees.length) assignees = [app.getActiveUser().id];
    var chkRaw = (document.getElementById("f_t_chk").value || "").trim();
    var checklist = chkRaw ? chkRaw.split(",").map(function (s) { return { text: s.trim(), done: false }; }).filter(function (c) { return c.text; }) : [];

    var data = {
      title: title,
      type: document.getElementById("f_t_type").value,
      assignees: assignees,
      teamRule: document.getElementById("f_t_team").value,
      priority: document.getElementById("f_t_prio").value,
      dueAt: document.getElementById("f_t_due").value,
      visibility: document.getElementById("f_t_vis").value,
      recurrence: document.getElementById("f_t_rec").value,
      assetId: document.getElementById("f_t_asset").value,
      costEur: parseFloat(document.getElementById("f_t_cost").value) || 0,
      checklist: checklist,
      requiresReview: document.getElementById("f_t_rev").checked
    };

    function finishSave(photoId) {
      if (photoId) data.photoId = photoId;
      if (editId) {
        var existing = app.state.aufgaben.find(function (x) { return x.id === editId; });
        if (existing) Object.assign(existing, data);
        app.commit("Aufgabe aktualisiert");
      } else {
        var maxN = 0;
        app.state.aufgaben.forEach(function (x) {
          var m = String(x.id || "").match(/A-(\d+)/);
          if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
        });
        var num = String(maxN + 1); while (num.length < 3) num = "0" + num;
        app.state.aufgaben.unshift(Object.assign({
          id: "A-" + num, status: "open", photoId: photoId || "",
          createdAt: B.nowIso(), createdBy: app.getActiveUser().id,
          completedAt: "", completedBy: ""
        }, data));
        app.commit(data.type === "issue" ? "Störung gemeldet" : "Aufgabe erstellt");
      }
      app.closeSheet(true);
    }

    var fileEl = document.getElementById("f_t_photo");
    if (fileEl && fileEl.files && fileEl.files[0]) {
      B.compressImageFile(fileEl.files[0], 1024, function (dataUrl) {
        var pid = B.uid("iss");
        B.saveMedia(pid, dataUrl, function () { finishSave(pid); });
      });
    } else {
      finishSave("");
    }
  }

  // Inspektions- & Saison-Rundgänge (SOP-Vorlagen)
  function openRundgaenge() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var list = app.state.rundgaenge || [];
    var rows = list.map(function (r) {
      var asset = app.state.objekte.find(function (o) { return o.id === r.assetId; });
      return (
        '<div class="calm-row" onclick="REMK_MOD_AUFGABEN.startRundgang(\'' + r.id + '\')">' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(r.title) + '</div>' +
            '<div class="row-sub">' + (r.steps ? r.steps.length : 0) + ' Prüfschritte' + (asset ? ' · ' + esc(asset.name) : '') + '</div>' +
          '</div>' +
          '<div class="row-right"><span class="tag orange">Starten</span></div>' +
        '</div>'
      );
    }).join("");

    var body =
      '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">Tippe auf eine Vorlage, um sofort eine fertige Aufgabe mit abhakbarer Checkliste zu starten.</div>' +
      '<div class="calm-card">' + rows + '</div>' +
      '<div class="action-bar">' +
        '<button class="btn sm" onclick="REMK_MOD_AUFGABEN.openNewRundgang()">+ Neue Vorlage</button>' +
        '<button class="btn primary" onclick="REMK_APP.closeSheet()">Schließen</button>' +
      '</div>';
    app.openSheet("Saison- & Prüf-Rundgänge", body);
  }

  function startRundgang(sopId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var sop = (app.state.rundgaenge || []).find(function (x) { return x.id === sopId; });
    if (!sop) return;
    var maxN = 0;
    app.state.aufgaben.forEach(function (x) { var m = String(x.id || "").match(/A-(\d+)/); if (m) maxN = Math.max(maxN, parseInt(m[1], 10)); });
    var num = String(maxN + 1); while (num.length < 3) num = "0" + num;
    var newId = "A-" + num;
    app.state.aufgaben.unshift({
      id: newId, type: "task", title: sop.title,
      checklist: (sop.steps || []).map(function (st) { return { text: st, done: false }; }),
      assignees: [app.getActiveUser().id], teamRule: "one_enough", priority: "normal",
      status: "open", createdAt: B.nowIso(), createdBy: app.getActiveUser().id,
      dueAt: B.todayIso(3), completedAt: "", completedBy: "",
      recurrence: "once", requiresReview: false, assetId: sop.assetId || "", visibility: "parents", costEur: 0, photoId: ""
    });
    app.commit("Rundgang gestartet");
    openDetail(newId);
  }

  function openNewRundgang() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var assetOpts = '<option value="">Allgemein</option>' + app.state.objekte.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join("");
    var body =
      '<div class="field"><label>Name des Rundgangs</label><input class="input" id="f_sop_t" placeholder="z. B. Garten Frühjahrs-Check"></div>' +
      '<div class="field"><label>CAFM-Objekt</label><select id="f_sop_a">' + assetOpts + '</select></div>' +
      '<div class="field"><label>Prüfschritte (eine Zeile pro Schritt)</label><textarea id="f_sop_s" rows="4" placeholder="Schritt 1\nSchritt 2\nSchritt 3"></textarea></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_MOD_AUFGABEN.openRundgaenge()">Zurück</button><button class="btn primary" onclick="REMK_MOD_AUFGABEN.saveNewRundgang()">Speichern</button></div>';
    app.openSheet("Neue Rundgang-Vorlage", body);
  }

  function saveNewRundgang() {
    var app = global.REMK_APP;
    var t = (document.getElementById("f_sop_t").value || "").trim();
    var steps = (document.getElementById("f_sop_s").value || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    if (!t || !steps.length) { app.toast("Name und mindestens 1 Schritt eingeben."); return; }
    app.state.rundgaenge.push({ id: global.REMK_BRIDGE.uid("sop"), title: t, assetId: document.getElementById("f_sop_a").value, steps: steps });
    app.commit("Vorlage gespeichert");
    openRundgaenge();
  }

  function toggle(id) {
    var app = global.REMK_APP, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    if (t.status === "done") { t.status = "open"; t.completedAt = ""; t.completedBy = ""; }
    else if (u.role === "child" && t.requiresReview && t.status !== "pending_review") {
      t.status = "pending_review"; t.completedAt = global.REMK_BRIDGE.nowIso(); t.completedBy = u.id;
      app.toast("An Eltern zur Prüfung gemeldet");
    } else {
      t.status = "done"; t.completedAt = global.REMK_BRIDGE.nowIso(); t.completedBy = u.id;
    }
    app.commit();
  }

  function approve(id) {
    var app = global.REMK_APP;
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (t) t.status = "done";
    app.closeSheet(true);
    app.commit("Aufgabe abgenommen");
  }

  function remove(id) {
    var app = global.REMK_APP;
    app.state.aufgaben = app.state.aufgaben.filter(function (x) { return x.id !== id; });
    app.closeSheet(true);
    app.commit("Aufgabe gelöscht");
  }

  global.REMK_MOD_AUFGABEN = {
    getVisibleTasks: getVisibleTasks, renderTaskRow: renderTaskRow, render: render,
    openDetail: openDetail, toggleCheckStep: toggleCheckStep, addCheckStep: addCheckStep,
    openForm: openForm, saveForm: saveForm,
    openRundgaenge: openRundgaenge, startRundgang: startRundgang, openNewRundgang: openNewRundgang, saveNewRundgang: saveNewRundgang,
    toggle: toggle, approve: approve, remove: remove,
    setStatusTab: function (st) { uiFilter.statusTab = st; uiFilter.showDone = (st === "done"); global.REMK_APP.render(); },
    setPerson: function (p) { uiFilter.person = p; global.REMK_APP.render(); },
    toggleShowDone: function () { uiFilter.showDone = !uiFilter.showDone; global.REMK_APP.render(); }
  };
})(window);
