/* ============================================================================
   RE:MK Modul: Finanzen, Zukunfts-Saldo, Kategorie-Budgets & Verträge v3.7
   - Einnahmen & Fixkosten direkt sichtbar, anlegbar & bearbeitbar
   - Monats-Kategorie-Budgets ("Umschläge") speisen live den Einkaufs-Balken
   - Editierbares Datum, CAFM-Objekt-Verknüpfung & Kassenbon-Foto-Vorschau
   ============================================================================ */
(function (global) {
  "use strict";

  var finTab = "tx"; // tx | contracts | goals

  function calcFinance(state) {
    var f = state.finanzen || { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [] };
    var inc = (f.einnahmen || []).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var fix = (f.fixkosten || []).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var exp = (f.ausgaben || []).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    return { inc: inc, fix: fix, exp: exp, free: inc - fix - exp };
  }

  function assetName(state, assetId) {
    if (!assetId) return "";
    var o = (state.objekte || []).find(function (x) { return x.id === assetId; });
    return o ? o.name : "";
  }

  function fmtEur(n) {
    var v = parseFloat(n) || 0;
    return v.toLocaleString("de-DE", { maximumFractionDigits: 2 });
  }

  function getCurrentMonthPrefix() {
    return global.REMK_BRIDGE.todayIso(0).slice(0, 7);
  }

  function getCategorySpentThisMonth(state, categoryName) {
    var f = (state && state.finanzen) || {};
    var monthPfx = getCurrentMonthPrefix();
    var target = String(categoryName || "").toLowerCase().trim();
    if (!target) return 0;
    return (f.ausgaben || []).reduce(function (sum, e) {
      if (!e) return sum;
      var cat = String(e.category || "").toLowerCase().trim();
      if (cat !== target) return sum;
      var dt = String(e.date || "");
      if (dt && dt.slice(0, 7) !== monthPfx) return sum;
      return sum + (parseFloat(e.amount) || 0);
    }, 0);
  }

  function getCategoryBudgetStatus(state, categoryName) {
    var f = (state && state.finanzen) || {};
    var list = Array.isArray(f.budgets) ? f.budgets : [];
    var target = String(categoryName || "").toLowerCase().trim();
    var b = list.find(function (x) { return x && String(x.category || "").toLowerCase().trim() === target; });
    if (!b || !(parseFloat(b.monthlyEur) > 0)) return null;
    var limitEur = parseFloat(b.monthlyEur) || 0;
    var spentEur = Math.round(getCategorySpentThisMonth(state, b.category) * 100) / 100;
    var remainingEur = Math.round((limitEur - spentEur) * 100) / 100;
    var pct = Math.max(0, Math.round((spentEur / Math.max(1, limitEur)) * 100));
    var level = pct >= 100 ? "red" : (pct >= 80 ? "amber" : "emerald");
    return {
      id: b.id,
      category: b.category,
      limitEur: limitEur,
      spentEur: spentEur,
      remainingEur: remainingEur,
      pct: pct,
      level: level
    };
  }

  function render(app) {
    var esc = global.REMK_BRIDGE.esc;
    var f = app.state.finanzen || { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [] };
    var c = calcFinance(app.state);
    var pct = c.inc > 0 ? Math.max(0, Math.min(100, Math.round((c.free / c.inc) * 100))) : 0;

    var usedEur = c.fix + c.exp;
    var hero =
      '<div class="calm-card fin-hero-v34">' +
        '<div class="fin-hero-label">Frei bis Monatsende</div>' +
        '<div class="fin-hero-amount ' + (c.free < 0 ? "neg" : "") + '">' + fmtEur(c.free) + ' €</div>' +
        '<div class="prog-track"><div class="prog-fill ' + (c.free < 0 ? "red" : "") + '" style="width:' + pct + '%;"></div></div>' +
        '<div class="fin-hero-meta">' +
          '<span>Einnahmen <strong>' + fmtEur(c.inc) + ' €</strong></span>' +
          '<span>Fix & Ausgaben <strong>' + fmtEur(usedEur) + ' €</strong></span>' +
        '</div>' +
      '</div>';

    var budgets = Array.isArray(f.budgets) ? f.budgets : [];
    var budgetRows = budgets.map(function (b) {
      var st = getCategoryBudgetStatus(app.state, b.category);
      if (!st) return "";
      var barW = Math.min(100, st.pct);
      var barCls = st.level === "red" ? "red" : (st.level === "amber" ? "amber" : "emerald");
      return (
        '<div class="calm-row budget-mini-row" onclick="REMK_MOD_FINANZEN.openBudgetForm(\'' + b.id + '\')">' +
          '<div class="budget-mini-top">' +
            '<span class="budget-mini-name">' + esc(b.category) + '</span>' +
            '<span class="budget-mini-vals">' +
              '<strong>' + fmtEur(st.spentEur) + ' €</strong> / ' + fmtEur(st.limitEur) + ' € ' +
              '<span class="tag ' + barCls + '" style="margin-left:4px;">' + (st.remainingEur >= 0 ? (fmtEur(st.remainingEur) + ' € frei') : ('+' + fmtEur(Math.abs(st.remainingEur)) + ' €')) + '</span>' +
            '</span>' +
          '</div>' +
          '<div class="prog-track"><div class="prog-fill ' + barCls + '" style="width:' + barW + '%;"></div></div>' +
        '</div>'
      );
    }).join("");

    var expRows = (f.ausgaben || []).map(function (e) {
      var objN = assetName(app.state, e.assetId);
      var hasBon = !!(e.receiptMediaId && global.REMK_BRIDGE.getMedia(e.receiptMediaId));
      return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\',\'' + e.id + '\')">' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(e.title) + '</div>' +
          '<div class="row-sub">' + esc(e.date || "") + ' · ' + esc(e.category || "Alltag") + (objN ? ' · ' + esc(objN) : '') + (hasBon ? ' · Beleg' : '') + '</div>' +
        '</div>' +
        '<div class="row-right" style="color:var(--orange);">−' + fmtEur(e.amount) + ' €</div>' +
      '</div>';
    }).join("");

    var incRows = (f.einnahmen || []).map(function (i) {
      return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'einnahme\',\'' + i.id + '\')">' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(i.title) + '</div>' +
          '<div class="row-sub">Monatliche Einnahme' + (i.category ? ' · ' + esc(i.category) : '') + '</div>' +
        '</div>' +
        '<div class="row-right" style="color:var(--emerald);">+' + fmtEur(i.amount) + ' €</div>' +
      '</div>';
    }).join("");

    var fixRows = (f.fixkosten || []).map(function (fx) {
      var objN = assetName(app.state, fx.assetId);
      return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'fix\',\'' + fx.id + '\')">' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(fx.title) + '</div>' +
          '<div class="row-sub">Monatlich' + (objN ? ' · ' + esc(objN) : (fx.category ? ' · ' + esc(fx.category) : '')) + '</div>' +
        '</div>' +
        '<div class="row-right" style="color:var(--cyan);">−' + fmtEur(fx.amount) + ' €</div>' +
      '</div>';
    }).join("");

    var conRows = (f.vertraege || []).map(function (v) {
      var days = Math.ceil((new Date(v.cancelDeadline + "T00:00:00") - new Date()) / 86400000);
      var objN = assetName(app.state, v.assetId);
      return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openContractForm(\'' + v.id + '\')">' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(v.title) + '</div>' +
          '<div class="row-sub">' + fmtEur(v.monthlyEur) + ' €/M · Frist ' + esc(v.cancelDeadline) + (objN ? ' · ' + esc(objN) : '') + '</div>' +
        '</div>' +
        '<div class="row-right"><span class="tag ' + (days <= 35 ? "orange" : "cyan") + '">' + days + ' T.</span></div>' +
      '</div>';
    }).join("");

    var goalRows = (f.sparziele || []).map(function (g) {
      var gp = Math.min(100, Math.round((g.currentEur / Math.max(1, g.targetEur)) * 100));
      var mLeft = Math.max(1, Math.ceil((new Date(g.targetDate) - new Date()) / (86400000 * 30)));
      var pm = Math.ceil(Math.max(0, g.targetEur - g.currentEur) / mLeft);
      return '<div class="calm-row" style="flex-direction:column;align-items:stretch;gap:6px;" onclick="REMK_MOD_FINANZEN.openGoalForm(\'' + g.id + '\')">' +
        '<div style="display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;"><span>' + esc(g.title) + '</span><span>' + fmtEur(g.currentEur) + ' / ' + fmtEur(g.targetEur) + ' €</span></div>' +
        '<div class="prog-track"><div class="prog-fill" style="width:' + gp + '%;"></div></div>' +
        '<div class="row-sub">Rückwärts-Plan: ' + fmtEur(pm) + ' €/Monat</div>' +
      '</div>';
    }).join("");

    var tabsHtml =
      '<div class="seg-tabs cols-3" style="margin-top:12px;">' +
        '<button type="button" class="seg-tab ' + (finTab === "tx" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setTab(\'tx\')">Buchungen</button>' +
        '<button type="button" class="seg-tab ' + (finTab === "contracts" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setTab(\'contracts\')">Verträge (' + (f.vertraege || []).length + ')</button>' +
        '<button type="button" class="seg-tab ' + (finTab === "goals" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setTab(\'goals\')">Sparziele (' + (f.sparziele || []).length + ')</button>' +
      '</div>';

    var bodyHtml = "";
    if (finTab === "contracts") {
      bodyHtml =
        '<div class="sec-head"><span class="sec-title">Vertrags-Radar</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openContractForm()">+ Vertrag</button></div>' +
        '<div class="calm-card">' + (conRows || '<div class="empty-state">Keine Verträge hinterlegt.</div>') + '</div>';
    } else if (finTab === "goals") {
      bodyHtml =
        '<div class="sec-head"><span class="sec-title">Sparziele</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openGoalForm()">+ Ziel</button></div>' +
        '<div class="calm-card">' + (goalRows || '<div class="empty-state">Kein Sparziel angelegt.</div>') + '</div>';
    } else {
      bodyHtml =
        '<div class="sec-head"><span class="sec-title">Monats-Budgets (Umschläge)</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openBudgetForm()">+ Budget</button></div>' +
        '<div class="calm-card">' + (budgetRows || '<div class="empty-state">Noch keine Kategorie-Budgets angelegt.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Ausgaben</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\')">+ Ausgabe</button></div>' +
        '<div class="calm-card">' + (expRows || '<div class="empty-state">Noch keine Buchungen.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Einnahmen / Monat</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'einnahme\')">+ Einnahme</button></div>' +
        '<div class="calm-card">' + (incRows || '<div class="empty-state">Noch keine Einnahmen hinterlegt.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Fixkosten / Monat</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'fix\')">+ Fixkosten</button></div>' +
        '<div class="calm-card">' + (fixRows || '<div class="empty-state">Noch keine Fixkosten hinterlegt.</div>') + '</div>';
    }

    var finCta = '<div class="mod-bottom-cta"><button class="cta-orange-full" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\')">+ Buchung oder Beleg erfassen</button></div>';
    return hero + tabsHtml + bodyHtml + finCta;
  }

  function openBudgetForm(editId) {
    var app = global.REMK_APP;
    var f = app.state.finanzen;
    f.budgets = f.budgets || [];
    var b = editId ? f.budgets.find(function (x) { return x.id === editId; }) : null;
    var body =
      '<div class="field"><label>Kategorie (Umschlag)</label>' +
        global.REMK_BRIDGE.renderTermPicker(app.state, "financeCat", "f_bg_c", b ? b.category : "Lebensmittel", "z. B. Lebensmittel, Auto, Haushalt…") +
      '</div>' +
      '<div class="field"><label>Monatslimit (€)</label><input type="number" step="10" inputmode="decimal" class="input" id="f_bg_m" value="' + (b ? b.monthlyEur : 500) + '" placeholder="600"></div>' +
      '<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:12px;">Hinweis: Das Budget für <strong>Lebensmittel</strong> erscheint für Eltern automatisch als Live-Balken im Modul <strong>Einkauf</strong>.</div>' +
      '<div class="action-bar">' +
        (b ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delBudget(\'' + b.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveBudget(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(b ? "Kategorie-Budget bearbeiten" : "Neues Kategorie-Budget", body);
  }

  function saveBudget(editId) {
    var app = global.REMK_APP;
    var cat = global.REMK_BRIDGE.learnTerm(app.state, "financeCat", document.getElementById("f_bg_c").value);
    var lim = parseFloat(document.getElementById("f_bg_m").value);
    if (!cat || isNaN(lim) || lim <= 0) { app.toast("Bitte Kategorie & Monatslimit prüfen."); return; }
    app.state.finanzen.budgets = app.state.finanzen.budgets || [];
    if (editId) {
      var ex = app.state.finanzen.budgets.find(function (x) { return x.id === editId; });
      if (ex) { ex.category = cat; ex.monthlyEur = lim; }
    } else {
      var dup = app.state.finanzen.budgets.find(function (x) { return x.category.toLowerCase() === cat.toLowerCase(); });
      if (dup) dup.monthlyEur = lim;
      else app.state.finanzen.budgets.push({ id: global.REMK_BRIDGE.uid("bud"), category: cat, monthlyEur: lim, visibility: "parents" });
    }
    app.closeSheet(true);
    app.commit("Monats-Budget gespeichert");
  }

  function delBudget(id) {
    global.REMK_APP.state.finanzen.budgets = (global.REMK_APP.state.finanzen.budgets || []).filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Budget entfernt");
  }

  function openTxForm(kind, editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var f = app.state.finanzen;
    var listKey = kind === "einnahme" ? "einnahmen" : (kind === "fix" ? "fixkosten" : "ausgaben");
    var item = editId ? (f[listKey] || []).find(function (x) { return x.id === editId; }) : null;
    var assetOpts = '<option value="">Allgemein</option>' + (app.state.objekte || []).map(function (o) {
      return '<option value="' + o.id + '" ' + (item && item.assetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
    }).join("");
    var defaultDate = (item && item.date) ? item.date : global.REMK_BRIDGE.todayIso(0);
    var titleLbl = kind === "einnahme" ? (item ? "Einnahme bearbeiten" : "Neue Einnahme")
      : (kind === "fix" ? (item ? "Fixkosten bearbeiten" : "Neue Fixkosten") : (item ? "Buchung bearbeiten" : "Neue Buchung"));
    var ph = kind === "einnahme" ? "z. B. Gehalt, Kindergeld" : (kind === "fix" ? "z. B. Miete, Stromabschlag" : "z. B. Tanken, Supermarkt");

    var receiptUrl = (item && item.receiptMediaId) ? global.REMK_BRIDGE.getMedia(item.receiptMediaId) : "";
    var receiptBlock = receiptUrl
      ? '<div class="field"><label>Gespeicherter Kassenbon / Beleg</label>' +
          '<img src="' + receiptUrl + '" alt="Kassenbon" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;border:1px solid var(--border);background:var(--input-bg);" />' +
        '</div>'
      : '';

    var body =
      '<div class="f-grid">' +
        '<div class="field"><label>Art</label><select id="f_tx_k" ' + (editId ? "disabled" : "") + '>' +
          '<option value="ausgabe" ' + (kind === "ausgabe" ? "selected" : "") + '>Ausgabe (−)</option>' +
          '<option value="einnahme" ' + (kind === "einnahme" ? "selected" : "") + '>Einnahme (+)</option>' +
          '<option value="fix" ' + (kind === "fix" ? "selected" : "") + '>Fixkosten / Monat</option>' +
        '</select></div>' +
        '<div class="field"><label>Betrag (€)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_tx_a" value="' + (item ? item.amount : "") + '" placeholder="45.00"></div>' +
      '</div>' +
      '<div class="field"><label>Bezeichnung</label><input class="input" id="f_tx_t" value="' + esc(item ? item.title : "") + '" placeholder="' + ph + '"></div>' +
      '<div class="field"><label>Kategorie</label>' +
        global.REMK_BRIDGE.renderTermPicker(app.state, "financeCat", "f_tx_c", item ? (item.category || "Alltag") : "Alltag", "Kategorie wählen oder neu tippen…") +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_tx_d" value="' + esc(defaultDate) + '"></div>' +
        '<div class="field"><label>CAFM-Objekt</label><select id="f_tx_o">' + assetOpts + '</select></div>' +
      '</div>' +
      receiptBlock +
      '<div class="action-bar">' +
        (item ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delTx(\'' + listKey + '\',\'' + item.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveTx(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(titleLbl, body);
  }

  function saveTx(editId) {
    var app = global.REMK_APP;
    var kind = document.getElementById("f_tx_k").value;
    var listKey = kind === "einnahme" ? "einnahmen" : (kind === "fix" ? "fixkosten" : "ausgaben");
    var amt = parseFloat(document.getElementById("f_tx_a").value);
    var title = (document.getElementById("f_tx_t").value || "").trim();
    if (!title || isNaN(amt) || amt <= 0) { app.toast("Bitte Bezeichnung & Betrag prüfen."); return; }
    var dateVal = (document.getElementById("f_tx_d").value || "").trim() || global.REMK_BRIDGE.todayIso(0);
    var data = {
      title: title,
      amount: amt,
      date: dateVal,
      category: global.REMK_BRIDGE.learnTerm(app.state, "financeCat", document.getElementById("f_tx_c").value) || "Alltag",
      assetId: document.getElementById("f_tx_o").value || "",
      visibility: "parents"
    };
    app.state.finanzen[listKey] = app.state.finanzen[listKey] || [];
    if (editId) {
      var ex = app.state.finanzen[listKey].find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else {
      app.state.finanzen[listKey].unshift(Object.assign({ id: global.REMK_BRIDGE.uid("tx") }, data));
    }
    app.closeSheet(true);
    app.commit("Eintrag gespeichert");
  }

  function delTx(listKey, id) {
    var list = global.REMK_APP.state.finanzen[listKey] || [];
    var ex = list.find(function (x) { return x.id === id; });
    if (ex && ex.receiptMediaId) global.REMK_BRIDGE.deleteMedia(ex.receiptMediaId);
    global.REMK_APP.state.finanzen[listKey] = list.filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Eintrag gelöscht");
  }

  function openContractForm(editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var v = editId ? (app.state.finanzen.vertraege || []).find(function (x) { return x.id === editId; }) : null;
    var assetOpts = '<option value="">Allgemein</option>' + (app.state.objekte || []).map(function (o) {
      return '<option value="' + o.id + '" ' + (v && v.assetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
    }).join("");
    var body =
      '<div class="field"><label>Vertrag / Anbieter</label><input class="input" id="f_cn_t" value="' + esc(v ? v.title : "") + '" placeholder="z. B. KFZ-Versicherung"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Monatlich (€)</label><input type="number" step="0.1" class="input" id="f_cn_m" value="' + (v ? v.monthlyEur : "") + '"></div>' +
        '<div class="field"><label>Kündigungsfrist</label><input type="date" class="input" id="f_cn_d" value="' + esc(v ? v.cancelDeadline : global.REMK_BRIDGE.todayIso(60)) + '"></div>' +
      '</div>' +
      '<div class="field"><label>CAFM-Objekt (optional)</label><select id="f_cn_o">' + assetOpts + '</select></div>' +
      '<div class="action-bar">' +
        (v ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delContract(\'' + v.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveContract(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(v ? "Vertrag bearbeiten" : "Neuer Vertrag", body);
  }

  function saveContract(editId) {
    var app = global.REMK_APP;
    var title = (document.getElementById("f_cn_t").value || "").trim();
    if (!title) { app.toast("Bitte Vertragsnamen eingeben."); return; }
    var data = {
      title: title,
      monthlyEur: parseFloat(document.getElementById("f_cn_m").value) || 0,
      cancelDeadline: document.getElementById("f_cn_d").value || global.REMK_BRIDGE.todayIso(60),
      assetId: document.getElementById("f_cn_o").value || "",
      visibility: "parents"
    };
    if (editId) {
      var ex = app.state.finanzen.vertraege.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else {
      app.state.finanzen.vertraege.push(Object.assign({ id: global.REMK_BRIDGE.uid("con") }, data));
    }
    app.closeSheet(true);
    app.commit("Vertrag gespeichert");
  }

  function delContract(id) {
    global.REMK_APP.state.finanzen.vertraege = global.REMK_APP.state.finanzen.vertraege.filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Vertrag entfernt");
  }

  function openGoalForm(editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var g = editId ? app.state.finanzen.sparziele.find(function (x) { return x.id === editId; }) : null;
    var body =
      '<div class="field"><label>Sparziel</label><input class="input" id="f_gl_t" value="' + esc(g ? g.title : "") + '" placeholder="z. B. Sommerurlaub"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Aktuell (€)</label><input type="number" class="input" id="f_gl_c" value="' + (g ? g.currentEur : 0) + '"></div>' +
        '<div class="field"><label>Ziel (€)</label><input type="number" class="input" id="f_gl_z" value="' + (g ? g.targetEur : 2000) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Zieldatum</label><input type="date" class="input" id="f_gl_d" value="' + esc(g ? g.targetDate : global.REMK_BRIDGE.todayIso(180)) + '"></div>' +
      '<div class="action-bar">' +
        (g ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delGoal(\'' + g.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveGoal(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(g ? "Sparziel bearbeiten" : "Neues Sparziel", body);
  }

  function saveGoal(editId) {
    var app = global.REMK_APP;
    var title = (document.getElementById("f_gl_t").value || "").trim();
    if (!title) return;
    var data = {
      title: title,
      currentEur: parseFloat(document.getElementById("f_gl_c").value) || 0,
      targetEur: parseFloat(document.getElementById("f_gl_z").value) || 1000,
      targetDate: document.getElementById("f_gl_d").value || global.REMK_BRIDGE.todayIso(180),
      visibility: "parents"
    };
    if (editId) {
      var ex = app.state.finanzen.sparziele.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else {
      app.state.finanzen.sparziele.push(Object.assign({ id: global.REMK_BRIDGE.uid("sav") }, data));
    }
    app.closeSheet(true);
    app.commit("Sparziel gespeichert");
  }

  function delGoal(id) {
    global.REMK_APP.state.finanzen.sparziele = global.REMK_APP.state.finanzen.sparziele.filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Sparziel entfernt");
  }

  global.REMK_MOD_FINANZEN = {
    render: render, calcFinance: calcFinance, getCategoryBudgetStatus: getCategoryBudgetStatus,
    setTab: function (t) { finTab = t; global.REMK_APP.render(); },
    openBudgetForm: openBudgetForm, saveBudget: saveBudget, delBudget: delBudget,
    openTxForm: openTxForm, saveTx: saveTx, delTx: delTx,
    openContractForm: openContractForm, saveContract: saveContract, delContract: delContract,
    openGoalForm: openGoalForm, saveGoal: saveGoal, delGoal: delGoal
  };
})(window);
