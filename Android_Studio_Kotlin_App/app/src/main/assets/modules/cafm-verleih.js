/* ============================================================================
   RE:MK Modul: Schlüssel- & Verleih-Register v44.6.0 (Rückgabedatum & Kontext)
   ============================================================================ */
(function (global) {
  "use strict";

  var subTab = "active"; // active | returned

  var WRENCH_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';

  function daysSince(iso) {
    if (!iso) return 0;
    return Math.max(0, Math.floor((Date.now() - new Date(iso + "T00:00:00").getTime()) / 86400000));
  }

  function daysUntil(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    var today = global.REMK_BRIDGE.todayIso(0);
    return Math.round((new Date(iso + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86400000);
  }

  function fmtShort(iso) {
    return iso && iso.length >= 10 ? (iso.slice(8, 10) + "." + iso.slice(5, 7) + ".") : (iso || "—");
  }

  function getDueLoans(state) {
    var list = (state && state.verleih) || [];
    var out = [];
    list.forEach(function (v) {
      if (!v || v.returned) return;
      if (v.returnDue) {
        var du = daysUntil(v.returnDue);
        if (du !== null && du <= 3) {
          out.push({
            id: v.id,
            item: v.item,
            person: v.person || "Unbekannt",
            diffDays: du,
            overdue: du < 0,
            label: du < 0 ? ("Rückgabe " + Math.abs(du) + " T. überfällig") : (du === 0 ? "Rückgabe heute" : ("Rückgabe in " + du + " T."))
          });
        }
      } else if (v.kind !== "Schlüssel") {
        var ds = daysSince(v.since);
        if (ds >= 14) {
          out.push({
            id: v.id,
            item: v.item,
            person: v.person || "Unbekannt",
            diffDays: 0,
            overdue: false,
            label: "Seit " + ds + " Tagen verliehen"
          });
        }
      }
    });
    out.sort(function (a, b) { return a.diffDays - b.diffDays; });
    return out;
  }

  function renderRow(v, esc, keyIco) {
    var B = global.REMK_BRIDGE;
    var d = daysSince(v.since);
    var du = v.returnDue ? daysUntil(v.returnDue) : null;
    var shortDate = fmtShort(v.since);
    var dueSub = (!v.returned && v.returnDue) ? (" · Rückgabe bis " + fmtShort(v.returnDue)) : "";
    var ctxB = B.renderContextSummaryBadges ? B.renderContextSummaryBadges(v, "verleih") : "";

    var btnCls = "";
    var btnTxt = "Zurück ✓";
    if (!v.returned) {
      if (du !== null && du < 0) {
        btnCls = "red";
        btnTxt = "Überfällig";
      } else if (du !== null && du <= 3) {
        btnCls = "orange";
        btnTxt = du === 0 ? "Heute fällig" : ("In " + du + " T.");
      } else if (v.kind === "Schlüssel" && d > 60) {
        btnCls = "emerald";
        btnTxt = "Dauer";
      } else {
        btnCls = v.kind === "Schlüssel" ? "emerald" : "orange";
        btnTxt = d > 0 ? (d + " Tage") : "Zurück ✓";
      }
    }

    return (
      '<div class="calm-row ' + (v.returned ? "done" : "") + '" onclick="REMK_MOD_VERLEIH.openForm(\'' + v.id + '\')">' +
        '<span class="row-ico">' + (v.kind === "Schlüssel" ? keyIco : WRENCH_ICO) + '</span>' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(v.item) + ctxB + '</div>' +
          '<div class="row-sub">' + (v.kind === "Schlüssel" ? "Bei " : "An ") + esc(v.person) + ' · Seit ' + esc(shortDate) + esc(dueSub) + '</div>' +
        '</div>' +
        '<div class="row-right">' +
          '<button class="tag ' + btnCls + '" style="cursor:pointer;" onclick="event.stopPropagation();REMK_MOD_VERLEIH.toggle(\'' + v.id + '\')" title="Status umschalten">' +
            btnTxt +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var all = app.state.verleih || [];
    var activeItems = all.filter(function (x) { return !x.returned; });
    var retItems = all.filter(function (x) { return !!x.returned; });

    var seg =
      '<div class="seg-tabs cols-2">' +
        '<button type="button" class="seg-tab ' + (subTab === "active" ? "active" : "") + '" onclick="REMK_MOD_VERLEIH.setTab(\'active\')">Aktuell weg (' + activeItems.length + ')</button>' +
        '<button type="button" class="seg-tab ' + (subTab === "returned" ? "active" : "") + '" onclick="REMK_MOD_VERLEIH.setTab(\'returned\')">Zurück (' + retItems.length + ')</button>' +
      '</div>';

    var list = subTab === "active" ? activeItems : retItems;
    var keys = list.filter(function (x) { return x.kind === "Schlüssel"; });
    var tools = list.filter(function (x) { return x.kind !== "Schlüssel"; });

    var html = "";
    if (keys.length) {
      html += '<div class="sec-head"><span class="sec-title">Ersatzschlüssel</span></div>' +
        '<div class="calm-card">' + keys.map(function (v) { return renderRow(v, esc, B.ICONS.key); }).join("") + '</div>';
    }
    if (tools.length) {
      html += '<div class="sec-head"><span class="sec-title">Verliehene Geräte</span></div>' +
        '<div class="calm-card">' + tools.map(function (v) { return renderRow(v, esc, B.ICONS.key); }).join("") + '</div>';
    }
    if (!keys.length && !tools.length) {
      html = '<div class="calm-card"><div class="empty-state">' + (subTab === "active" ? "Aktuell nichts verliehen." : "Noch keine Rückgaben erfasst.") + '</div></div>';
    }

    var cta = '<div class="mod-bottom-cta"><button class="cta-orange-full" onclick="REMK_MOD_VERLEIH.openForm()">+ Schlüssel oder Verleih eintragen</button></div>';
    return seg + html + cta;
  }

  function openForm(editId) {
    if (!editId && global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var v = editId ? (app.state.verleih || []).find(function (x) { return x.id === editId; }) : null;
    var body =
      '<div class="field"><label>Was? (Pflichtfeld)</label><input class="input" id="f_vl_i" value="' + esc(v ? v.item : "") + '" placeholder="z. B. Haustürschlüssel Ersatz, Bosch Bohrhammer"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Bei wem?</label><input class="input" id="f_vl_p" value="' + esc(v ? v.person : "") + '" placeholder="z. B. Oma & Opa, Nachbar"></div>' +
        '<div class="field"><label>Typ</label><select id="f_vl_k">' +
          '<option value="Verliehen" ' + (!v || v.kind === "Verliehen" ? "selected" : "") + '>Verliehen</option>' +
          '<option value="Schlüssel" ' + (v && v.kind === "Schlüssel" ? "selected" : "") + '>Schlüssel</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Seit wann</label><input type="date" class="input" id="f_vl_s" value="' + esc(v ? v.since : global.REMK_BRIDGE.todayIso(0)) + '"></div>' +
        '<div class="field"><label>Rückgabe bis (Erinnerung)</label><input type="date" class="input" id="f_vl_rd" value="' + esc(v && v.returnDue ? v.returnDue : "") + '"></div>' +
      '</div>' +
      '<div class="field"><label>Notiz (optional)</label><input class="input" id="f_vl_n" value="' + esc(v ? v.note : "") + '" placeholder="z. B. Koffer + 2 Akkus dabei"></div>' +
      global.REMK_BRIDGE.renderContextBar(app.state, "verleih", v ? v.id : "") +
      '<div class="action-bar">' +
        (v ? '<button class="btn sm danger" onclick="REMK_MOD_VERLEIH.remove(\'' + v.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_VERLEIH.save(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(v ? "Eintrag bearbeiten" : "Schlüssel / Verleih erfassen", body);
  }

  function save(editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var item = (document.getElementById("f_vl_i").value || "").trim();
    if (!item) { app.toast("Bitte Gegenstand angeben."); return; }
    var rdEl = document.getElementById("f_vl_rd");
    var data = {
      item: item,
      person: (document.getElementById("f_vl_p").value || "Unbekannt").trim(),
      kind: document.getElementById("f_vl_k").value,
      since: document.getElementById("f_vl_s").value || global.REMK_BRIDGE.todayIso(0),
      returnDue: rdEl ? (rdEl.value || "").trim() : "",
      note: (document.getElementById("f_vl_n").value || "").trim()
    };
    app.state.verleih = app.state.verleih || [];
    if (editId) {
      var ex = app.state.verleih.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else app.state.verleih.unshift(Object.assign({ id: global.REMK_BRIDGE.uid("vl"), returned: false }, data));
    app.closeSheet(true);
    app.commit("Eintrag gespeichert");
  }

  function toggle(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var v = (global.REMK_APP.state.verleih || []).find(function (x) { return x.id === id; });
    if (v) v.returned = !v.returned;
    global.REMK_APP.commit(v && v.returned ? "Als zurückgegeben markiert" : "Wieder aktiv");
  }

  function remove(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var list = app.state.verleih || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.verleih = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Eintrag gelöscht", function () {
      var arr = app.state.verleih || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.verleih = arr;
      app.commit("Eintrag wiederhergestellt");
    });
  }

  global.REMK_MOD_VERLEIH = {
    render: render, setTab: function (t) { subTab = t; global.REMK_APP.render(); },
    openForm: openForm, save: save, toggle: toggle, remove: remove,
    getDueLoans: getDueLoans
  };
})(window);
