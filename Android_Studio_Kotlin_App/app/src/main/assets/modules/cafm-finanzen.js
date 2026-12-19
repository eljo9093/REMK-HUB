/* ============================================================================
   RE:MK Modul: Finanzen v2 (v42.3)
   - Monats- & Jahres-Navigation (echte Monatsberechnung mit Turnus-Logik)
   - 4 Tabs: Übersicht | Verlauf (SVG-Chart & Suche) | Planung (12M + 1/12-Rücklage) | Verträge & Ziele
   - Direkter Cloud-Beleg-Upload (Foto/KI-Scan + PDF/Office) mit FIFO-Überlauf
   - Excel-CSV-Export (UTF-8 BOM, Semikolon, deutsches Komma)
   ============================================================================ */
(function (global) {
  "use strict";

  var subTab = "overview";      // overview | history | plan | contracts
  var periodMode = "month";     // month | year
  var selectedYm = "";          // "YYYY-MM"
  var planHorizon = 12;         // 6 | 12
  var histQuery = "";
  var histKind = "all";         // all | ausgabe | einnahme | fix
  var histOnlyReceipt = false;
  var _txPendingAtt = null;
  var _activePreviewAtt = null;

  var MONTH_NAMES = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  var REC_LABELS = {
    monthly: "Monatlich",
    quarterly: "Vierteljährlich",
    semiannual: "Halbjährlich",
    yearly: "Jährlich",
    once: "Einmalig"
  };

  function getCurrentMonthPrefix() {
    return global.REMK_BRIDGE.todayIso(0).slice(0, 7);
  }

  function ensureYm() {
    if (!selectedYm || !/^\d{4}-\d{2}$/.test(selectedYm)) {
      selectedYm = getCurrentMonthPrefix();
    }
    return selectedYm;
  }

  function shiftYmStr(ym, deltaMonths) {
    var p = String(ym || getCurrentMonthPrefix()).split("-");
    var y = parseInt(p[0], 10) || new Date().getFullYear();
    var m = (parseInt(p[1], 10) || 1) - 1 + deltaMonths;
    var d = new Date(y, m, 1, 12, 0, 0);
    var mm = String(d.getMonth() + 1);
    if (mm.length < 2) mm = "0" + mm;
    return d.getFullYear() + "-" + mm;
  }

  function formatYmLabel(ym) {
    var p = String(ym || getCurrentMonthPrefix()).split("-");
    var mIdx = Math.max(0, Math.min(11, (parseInt(p[1], 10) || 1) - 1));
    return MONTH_NAMES[mIdx] + " " + p[0];
  }

  function fmtEur(n) {
    var v = parseFloat(n) || 0;
    return v.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function assetName(state, assetId) {
    if (!assetId) return "";
    var o = (state.objekte || []).find(function (x) { return x.id === assetId; });
    return o ? o.name : "";
  }

  function isRecurringDueInMonth(item, ym) {
    if (!item) return false;
    var amt = parseFloat(item.amount) || 0;
    if (amt <= 0) return false;
    if (item.startDate && String(item.startDate).slice(0, 7) >ym) return false;
    if (item.endDate && String(item.endDate).slice(0, 7) < ym) return false;
    var rec = item.recurrence || "monthly";
    if (rec === "monthly") return true;
    var mNum = parseInt(String(ym).slice(5, 7), 10) || 1;
    if (rec === "once") {
      var refYm = String(item.date || item.startDate || getCurrentMonthPrefix()).slice(0, 7);
      return refYm === ym;
    }
    var anchorMonth = parseInt(item.dueMonth, 10) || parseInt(String(item.date || item.startDate || "2026-01-01").slice(5, 7), 10) || 1;
    if (rec === "yearly") return mNum === anchorMonth;
    if (rec === "semiannual") return ((mNum - anchorMonth + 12) % 6) === 0;
    if (rec === "quarterly") return ((mNum - anchorMonth + 12) % 3) === 0;
    return true;
  }

  function calcFinanceForMonth(state, ym) {
    var f = (state && state.finanzen) || { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [], geplantePosten: [] };
    var targetYm = ym || getCurrentMonthPrefix();
    var incList = (f.einnahmen || []).filter(function (x) { return isRecurringDueInMonth(x, targetYm); });
    var fixList = (f.fixkosten || []).filter(function (x) { return isRecurringDueInMonth(x, targetYm); });
    var expList = (f.ausgaben || []).filter(function (x) {
      if (!x) return false;
      var dt = String(x.date || "").slice(0, 7);
      return dt ? (dt === targetYm) : (targetYm === getCurrentMonthPrefix());
    });
    var planList = (f.geplantePosten || []).filter(function (p) { return p && String(p.month || "").slice(0, 7) === targetYm; });

    var inc = incList.reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var fix = fixList.reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var exp = expList.reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var planInc = planList.filter(function (p) { return p.kind === "income"; }).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);
    var planExp = planList.filter(function (p) { return p.kind !== "income"; }).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0);

    var totalInc = inc + planInc;
    var totalOut = fix + exp + planExp;
    var free = totalInc - totalOut;
    var savingsRate = totalInc >0 ? Math.round((free / totalInc) * 100) : 0;

    return {
      ym: targetYm, inc: totalInc, baseInc: inc, fix: fix, exp: exp,
      planInc: planInc, planExp: planExp, out: totalOut, free: free,
      savingsRate: savingsRate, incList: incList, fixList: fixList, expList: expList, planList: planList
    };
  }

  // Abwärtskompatible Hauptfunktion (von HUB-Startkachel & Modulen genutzt)
  function calcFinance(state) {
    return calcFinanceForMonth(state, getCurrentMonthPrefix());
  }

  function calcFinanceForYear(state, yearStr) {
    var y = String(yearStr || getCurrentMonthPrefix().slice(0, 4));
    var months = [];
    var inc = 0, fix = 0, exp = 0, planExp = 0;
    for (var m = 1; m <= 12; m++) {
      var mm = m < 10 ? "0" + m : "" + m;
      var c = calcFinanceForMonth(state, y + "-" + mm);
      months.push(c);
      inc += c.inc; fix += c.fix; exp += c.exp; planExp += c.planExp;
    }
    var out = fix + exp + planExp;
    return { year: y, inc: inc, fix: fix, exp: exp, planExp: planExp, out: out, free: inc - out, months: months };
  }

  function getCategorySpentInMonth(state, categoryName, ym) {
    var f = (state && state.finanzen) || {};
    var monthPfx = ym || getCurrentMonthPrefix();
    var target = String(categoryName || "").toLowerCase().trim();
    if (!target) return 0;
    return (f.ausgaben || []).reduce(function (sum, e) {
      if (!e) return sum;
      var cat = String(e.category || "").toLowerCase().trim();
      if (cat !== target) return sum;
      var dt = String(e.date || "").slice(0, 7);
      if (dt && dt !== monthPfx) return sum;
      return sum + (parseFloat(e.amount) || 0);
    }, 0);
  }

  function getCategoryBudgetStatus(state, categoryName, ym) {
    var budgets = (state && state.finanzen && Array.isArray(state.finanzen.budgets)) ? state.finanzen.budgets : [];
    var target = String(categoryName || "").toLowerCase().trim();
    var b = budgets.find(function (x) { return x && String(x.category || "").toLowerCase().trim() === target; });
    if (!b || !(parseFloat(b.limitEur) >0)) return null;
    var limit = parseFloat(b.limitEur) || 0;
    var spent = Math.round(getCategorySpentInMonth(state, b.category, ym) * 100) / 100;
    var pct = limit >0 ? Math.round((spent / limit) * 100) : 0;
    var level = pct >= 100 ? "red" : (pct >= 80 ? "amber" : "emerald");
    return { category: b.category, limitEur: limit, spentEur: spent, remainingEur: Math.round((limit - spent) * 100) / 100, pct: pct, level: level };
  }

  function calcNonMonthlyReserve(state) {
    var f = (state && state.finanzen) || {};
    var annualSum = 0;
    var items = [];
    (f.fixkosten || []).forEach(function (fx) {
      if (!fx) return;
      var amt = parseFloat(fx.amount) || 0;
      if (amt <= 0) return;
      var rec = fx.recurrence || "monthly";
      var factor = rec === "yearly" ? 1 : (rec === "semiannual" ? 2 : (rec === "quarterly" ? 4 : 0));
      if (factor >0) {
        var yr = amt * factor;
        annualSum += yr;
        items.push({ title: fx.title, rec: REC_LABELS[rec] || rec, amount: amt, annual: yr, monthlyReserve: yr / 12 });
      }
    });
    return { annualSum: annualSum, monthlyReserve: annualSum / 12, items: items };
  }

  function renderAttachmentBadge(tx) {
    if (!tx) return "";
    var att = tx.attachment;
    if (att && att.mediaId) {
      if (att.cloudSynced) return ' <span class="tag emerald" style="font-size:0.65rem;">Beleg</span>';
      if (att.cloudState === "quota_queued") return ' <span class="tag orange" style="font-size:0.65rem;">Beleg (Warteschl.)</span>';
      return ' <span class="tag cyan" style="font-size:0.65rem;">Beleg</span>';
    }
    if (tx.receiptMediaId) return ' <span class="tag cyan" style="font-size:0.65rem;">Bon</span>';
    return "";
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var ym = ensureYm();
    var curYm = getCurrentMonthPrefix();
    var f = app.state.finanzen || { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [], geplantePosten: [] };
    if (!Array.isArray(f.geplantePosten)) f.geplantePosten = [];

    var mData = calcFinanceForMonth(app.state, ym);
    var yData = calcFinanceForYear(app.state, ym.slice(0, 4));
    var heroData = periodMode === "year" ? yData : mData;
    var pct = heroData.inc >0 ? Math.max(0, Math.min(100, Math.round((heroData.free / heroData.inc) * 100))) : 0;

    // Aufgeräumte Zeitraum-Leiste (zentriert + CSV oben rechts)
    var uFin = app.getActiveUser();
    var activeBank = B.getUserBankingApp ? B.getUserBankingApp(uFin) : null;
    var bankLabel = activeBank ? (esc(activeBank.name) + " öffnen ↗") : "Banking-App verbinden ↗";

    var periodNav =
      '<div class="fin-v2-head">' +
        '<div class="fin-v2-month-row">' +
          '<button type="button" class="fin-v2-arrow" onclick="REMK_MOD_FINANZEN.shiftPeriod(-1)">‹</button>' +
          '<strong class="fin-v2-month-lbl">' + (periodMode === "year" ? yData.year : formatYmLabel(ym)) + '</strong>' +
          '<button type="button" class="fin-v2-arrow" onclick="REMK_MOD_FINANZEN.shiftPeriod(1)">›</button>' +
          (ym !== curYm ? '<button type="button" class="fin-v2-today" onclick="REMK_MOD_FINANZEN.jumpToday()">Heute</button>' : '') +
        '</div>' +
        '<div class="fin-v2-subrow">' +
          '<div class="fin-v2-toggle">' +
            '<button type="button" class="' + (periodMode === "month" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setPeriodMode(\'month\')">Monat</button>' +
            '<button type="button" class="' + (periodMode === "year" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setPeriodMode(\'year\')">Jahr</button>' +
          '</div>' +
          '<button type="button" class="fin-v2-csv" onclick="REMK_MOD_FINANZEN.openCsvExportSheet()">CSV ↗</button>' +
        '</div>' +
      '</div>';

    // 3-Segment-Balken (Einnahmen / Fix / Variabel)
    var sumBar = Math.max(1, heroData.inc + heroData.fix + heroData.exp + (heroData.planExp || 0));
    var wInc = Math.round((heroData.inc / sumBar) * 100);
    var wFix = Math.round((heroData.fix / sumBar) * 100);
    var wVar = Math.max(0, 100 - wInc - wFix);

    var hero =
      '<div class="calm-card fin-hero-v425">' +
        '<div class="fin-hero-label">' + (periodMode === "year" ? ("Jahres-Überschuss " + yData.year) : ("Frei im " + formatYmLabel(ym))) + '</div>' +
        '<div class="fin-hero-amount ' + (heroData.free < 0 ? "neg" : "") + '">' + fmtEur(heroData.free) + ' €</div>' +
        '<div class="fin-seg-bar">' +
          (wInc >0 ? '<span style="width:' + wInc + '%;background:#10b981;"></span>' : '') +
          (wFix >0 ? '<span style="width:' + wFix + '%;background:#94a3b8;"></span>' : '') +
          (wVar >0 ? '<span style="width:' + wVar + '%;background:#FF5E00;"></span>' : '') +
        '</div>' +
        '<div class="fin-hero-legend">' +
          '<span><i style="background:#10b981;"></i>Einnahmen <strong>' + fmtEur(heroData.inc) + ' €</strong></span>' +
          '<span><i style="background:#94a3b8;"></i>Fix <strong>' + fmtEur(heroData.fix) + ' €</strong></span>' +
          '<span><i style="background:#FF5E00;"></i>Variabel <strong>' + fmtEur(heroData.exp + (heroData.planExp || 0)) + ' €</strong></span>' +
        '</div>' +
        '<button type="button" class="fin-hero-bank-btn" onclick="REMK_MOD_FINANZEN.openBankingApp()">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18"/><path d="M5 10v8"/><path d="M9 10v8"/><path d="M15 10v8"/><path d="M19 10v8"/><path d="M2 18h20"/><path d="M12 2L2 7h20L12 2z"/></svg>' +
          '<span>' + bankLabel + '</span>' +
        '</button>' +
      '</div>';

    var tabsHtml =
      '<div class="fin-ul-tabs">' +
        '<button type="button" class="' + (subTab === "overview" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setSub(\'overview\')">Übersicht</button>' +
        '<button type="button" class="' + (subTab === "history" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setSub(\'history\')">Verlauf</button>' +
        '<button type="button" class="' + (subTab === "plan" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setSub(\'plan\')">Planung</button>' +
        '<button type="button" class="' + (subTab === "contracts" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setSub(\'contracts\')">Verträge</button>' +
      '</div>';

    var bodyHtml = "";

    if (subTab === "overview") {
      var budgets = Array.isArray(f.budgets) ? f.budgets : [];
      var budgetRows = budgets.map(function (b) {
        var st = getCategoryBudgetStatus(app.state, b.category, ym);
        if (!st) return "";
        var barW = Math.min(100, st.pct);
        var barCls = st.level === "red" ? "red" : (st.level === "amber" ? "amber" : "emerald");
        return '<div class="calm-row budget-mini-row" onclick="REMK_MOD_FINANZEN.openBudgetForm(\'' + b.id + '\')">' +
          '<div class="budget-mini-top"><span class="budget-mini-name">' + esc(b.category) + '</span>' +
            '<span class="budget-mini-vals"><strong>' + fmtEur(st.spentEur) + ' €</strong> / ' + fmtEur(st.limitEur) + ' € ' +
              '<span class="tag ' + barCls + '" style="margin-left:4px;">' + (st.remainingEur >= 0 ? (fmtEur(st.remainingEur) + ' € frei') : ('+' + fmtEur(Math.abs(st.remainingEur)) + ' €')) + '</span>' +
            '</span></div>' +
          '<div class="prog-track" style="height:6px;margin-top:6px;"><div class="prog-fill ' + barCls + '" style="width:' + barW + '%;"></div></div>' +
        '</div>';
      }).join("");

      var expRows = mData.expList.slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }).map(function (e) {
        var objN = assetName(app.state, e.assetId);
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\',\'' + e.id + '\')">' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(e.title) + renderAttachmentBadge(e) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(e, "finanzen.ausgaben") : "") + '</div>' +
            '<div class="row-sub">' + esc(e.date || "") + ' · ' + esc(e.category || "Allgemein") + (objN ? ' · ' + esc(objN) : '') + '</div>' +
          '</div>' +
          '<div class="row-right" style="color:var(--orange);font-weight:700;">−' + fmtEur(e.amount) + ' €</div>' +
        '</div>';
      }).join("");

      var fixRows = mData.fixList.map(function (fx) {
        var objN = assetName(app.state, fx.assetId);
        var recLbl = REC_LABELS[fx.recurrence || "monthly"] || "Monatlich";
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'fix\',\'' + fx.id + '\')">' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(fx.title) + renderAttachmentBadge(fx) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(fx, "finanzen.fixkosten") : "") + '</div>' +
            '<div class="row-sub">' + esc(recLbl) + (fx.dueDay ? (' · am ' + fx.dueDay + '.') : '') + (objN ? ' · ' + esc(objN) : '') + '</div>' +
          '</div>' +
          '<div class="row-right">−' + fmtEur(fx.amount) + ' €</div>' +
        '</div>';
      }).join("");

      var incRows = mData.incList.map(function (i) {
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'einnahme\',\'' + i.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(i.title) + renderAttachmentBadge(i) + '</div>' +
            '<div class="row-sub">' + esc(REC_LABELS[i.recurrence || "monthly"] || "Monatlich") + '</div></div>' +
          '<div class="row-right" style="color:var(--emerald);font-weight:700;">+' + fmtEur(i.amount) + ' €</div>' +
        '</div>';
      }).join("");

      bodyHtml =
        '<div class="sec-head"><span class="sec-title">Monats-Budgets (' + formatYmLabel(ym) + ')</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openBudgetForm()">+ Budget</button></div>' +
        '<div class="calm-card">' + (budgetRows || '<div class="empty-state">Noch keine Monats-Budgets gesetzt.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Ausgaben (' + mData.expList.length + ')</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\')">+ Ausgabe</button></div>' +
        '<div class="calm-card">' + (expRows || '<div class="empty-state">Keine variablen Ausgaben im ' + formatYmLabel(ym) + '.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Fällige Fixkosten (' + mData.fixList.length + ')</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'fix\')">+ Fixkosten</button></div>' +
        '<div class="calm-card">' + (fixRows || '<div class="empty-state">Keine Fixkosten fällig.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Einnahmen (' + mData.incList.length + ')</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openTxForm(\'einnahme\')">+ Einnahme</button></div>' +
        '<div class="calm-card">' + (incRows || '<div class="empty-state">Keine Einnahmen im gewählten Monat.</div>') + '</div>';

    } else if (subTab === "history") {
      // 12-Monats-Chart (Inline-SVG)
      var chartMonths = [];
      for (var k = -11; k <= 0; k++) {
        chartMonths.push(calcFinanceForMonth(app.state, shiftYmStr(ym, k)));
      }
      var maxVal = chartMonths.reduce(function (mx, c) { return Math.max(mx, c.inc, c.out, 100); }, 100);
      var barsSvg = chartMonths.map(function (c, idx) {
        var x = idx * 28 + 6;
        var hInc = Math.max(3, Math.round((c.inc / maxVal) * 76));
        var hOut = Math.max(3, Math.round((c.out / maxVal) * 76));
        var mLbl = MONTH_NAMES[(parseInt(c.ym.slice(5, 7), 10) || 1) - 1];
        var isSel = c.ym === ym;
        return '<g style="cursor:pointer;" onclick="REMK_MOD_FINANZEN.selectMonth(\'' + c.ym + '\')">' +
          '<rect x="' + x + '" y="' + (84 - hInc) + '" width="8" height="' + hInc + '" rx="2" fill="#10b981" opacity="' + (isSel ? "1" : "0.6") + '"/>' +
          '<rect x="' + (x + 10) + '" y="' + (84 - hOut) + '" width="8" height="' + hOut + '" rx="2" fill="' + (c.free < 0 ? "#ef4444" : "#ff6b1a") + '" opacity="' + (isSel ? "1" : "0.65") + '"/>' +
          '<text x="' + (x + 9) + '" y="98" text-anchor="middle" font-size="7.5" fill="' + (isSel ? "#f8fafc" : "#94a3b8") + '" font-weight="' + (isSel ? "700" : "400") + '">' + mLbl + '</text>' +
        '</g>';
      }).join("");

      var chartCard =
        '<div class="calm-card" style="padding:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.78rem;">' +
            '<strong>12-Monats-Verlauf (Antippen wechselt Monat)</strong>' +
            '<span style="font-size:0.7rem;color:var(--text-muted);"><span style="color:#10b981;">■</span> Ein · <span style="color:#ff6b1a;">■</span> Aus</span>' +
          '</div>' +
          '<svg viewBox="0 0 344 104" style="width:100%;height:112px;display:block;">' + barsSvg + '</svg>' +
        '</div>';

      // Kategorie-Auswertung (gewählter Monat oder Jahr)
      var catTotals = {};
      var catSrc = (f.ausgaben || []).filter(function (e) {
        if (!e) return false;
        var dt = String(e.date || "");
        return periodMode === "year" ? dt.slice(0, 4) === ym.slice(0, 4) : dt.slice(0, 7) === ym;
      });
      var catSumAll = 0;
      catSrc.forEach(function (e) {
        var cName = (e.category || "Allgemein").trim();
        var v = parseFloat(e.amount) || 0;
        catTotals[cName] = (catTotals[cName] || 0) + v;
        catSumAll += v;
      });
      var catRows = Object.keys(catTotals).sort(function (a, b) { return catTotals[b] - catTotals[a]; }).slice(0, 8).map(function (cName) {
        var v = catTotals[cName];
        var p = catSumAll >0 ? Math.round((v / catSumAll) * 100) : 0;
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.setHistQuery(\'' + esc(cName) + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(cName) + '</div>' +
            '<div class="prog-track" style="height:5px;margin-top:4px;"><div class="prog-fill" style="width:' + p + '%;"></div></div></div>' +
          '<div class="row-right"><strong>' + fmtEur(v) + ' €</strong> <span style="font-size:0.7rem;color:var(--text-muted);">(' + p + '%)</span></div>' +
        '</div>';
      }).join("");

      // Volltext-Historie über alle Buchungen
      var allEntries = [];
      (f.ausgaben || []).forEach(function (e) { allEntries.push({ kind: "ausgabe", sign: "−", col: "var(--orange)", item: e }); });
      (f.einnahmen || []).forEach(function (i) { allEntries.push({ kind: "einnahme", sign: "+", col: "var(--emerald)", item: i }); });
      (f.fixkosten || []).forEach(function (fx) { allEntries.push({ kind: "fix", sign: "−", col: "var(--text)", item: fx }); });
      var qLow = histQuery.toLowerCase().trim();
      var filteredHist = allEntries.filter(function (en) {
        if (histKind !== "all" && en.kind !== histKind) return false;
        var it = en.item;
        if (histOnlyReceipt && !(it.attachment && it.attachment.mediaId) && !it.receiptMediaId) return false;
        if (!qLow) return true;
        var hay = [it.title, it.category, it.date, assetName(app.state, it.assetId), it.note].join(" ").toLowerCase();
        return hay.indexOf(qLow) >= 0;
      }).sort(function (a, b) {
        return String(b.item.date || "9999").localeCompare(String(a.item.date || "9999"));
      });

      var histRows = filteredHist.slice(0, 60).map(function (en) {
        var it = en.item;
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openTxForm(\'' + en.kind + '\',\'' + it.id + '\')">' +
          '<div class="row-body">' +
            '<div class="row-title">' + esc(it.title) + renderAttachmentBadge(it) + '</div>' +
            '<div class="row-sub">' + esc(it.date || REC_LABELS[it.recurrence || "monthly"] || "Fix") + ' · ' + esc(it.category || en.kind) + '</div>' +
          '</div>' +
          '<div class="row-right" style="color:' + en.col + ';font-weight:700;">' + en.sign + fmtEur(it.amount) + ' €</div>' +
        '</div>';
      }).join("");

      bodyHtml =
        chartCard +
        '<div class="sec-head" style="margin-top:10px;"><span class="sec-title">Kategorien (' + (periodMode === "year" ? yData.year : formatYmLabel(ym)) + ')</span></div>' +
        '<div class="calm-card">' + (catRows || '<div class="empty-state">Noch keine Kategorien im Zeitraum.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Kompletter Verlauf (' + filteredHist.length + ')</span></div>' +
        '<div class="calm-card" style="padding:10px;">' +
          '<input class="input" placeholder="Verlauf durchsuchen (Titel, Kategorie, Objekt, Datum)…" value="' + esc(histQuery) + '" oninput="REMK_MOD_FINANZEN.setHistQuery(this.value)" style="margin-bottom:8px;">' +
          '<div class="h-strip" style="margin-bottom:6px;">' +
            '<button type="button" class="pill-btn ' + (histKind === "all" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setHistKind(\'all\')">Alle</button>' +
            '<button type="button" class="pill-btn ' + (histKind === "ausgabe" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setHistKind(\'ausgabe\')">Ausgaben</button>' +
            '<button type="button" class="pill-btn ' + (histKind === "fix" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setHistKind(\'fix\')">Fixkosten</button>' +
            '<button type="button" class="pill-btn ' + (histKind === "einnahme" ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.setHistKind(\'einnahme\')">Einnahmen</button>' +
            '<button type="button" class="pill-btn ' + (histOnlyReceipt ? "active" : "") + '" onclick="REMK_MOD_FINANZEN.toggleHistReceipt()">Nur Belege</button>' +
          '</div>' +
          (histRows || '<div class="empty-state">Keine passenden Buchungen gefunden.</div>') +
        '</div>';

    } else if (subTab === "plan") {
      var resv = calcNonMonthlyReserve(app.state);
      var reserveCard =
        '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<div><div style="font-size:0.84rem;font-weight:800;">1/12-Rücklage für Jahres-/Quartalskosten</div>' +
            '<div style="font-size:0.74rem;color:var(--text-muted);">' + (resv.items.length ? (resv.items.length + ' nicht-monatliche Posten · ' + fmtEur(resv.annualSum) + ' €/Jahr') : 'Alle Fixkosten sind monatlich — quartalsweise/jährliche Fixkosten erscheinen hier automatisch.') + '</div></div>' +
            '<span class="tag cyan" style="font-size:0.82rem;">' + fmtEur(resv.monthlyReserve) + ' €/M</span>' +
          '</div>' +
        '</div>';

      var horizonBar =
        '<div class="sec-head"><span class="sec-title">Cashflow-Vorausplanung</span>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="pill-btn ' + (planHorizon === 6 ? "active" : "") + '" style="min-height:26px;padding:2px 8px;font-size:0.7rem;" onclick="REMK_MOD_FINANZEN.setPlanHorizon(6)">6 Mon.</button>' +
            '<button type="button" class="pill-btn ' + (planHorizon === 12 ? "active" : "") + '" style="min-height:26px;padding:2px 8px;font-size:0.7rem;" onclick="REMK_MOD_FINANZEN.setPlanHorizon(12)">12 Mon.</button>' +
          '</div>' +
        '</div>';

      var forecastRows = "";
      var runningCum = 0;
      for (var step = 0; step < planHorizon; step++) {
        var fYm = shiftYmStr(curYm, step);
        var fc = calcFinanceForMonth(app.state, fYm);
        runningCum += fc.free;
        var warn = fc.free < 0 ? '<span class="tag red">Spitze!</span>' : (fc.planExp >0 ? '<span class="tag orange">Geplant −' + fmtEur(fc.planExp) + ' €</span>' : '');
        forecastRows +=
          '<div class="calm-row" onclick="REMK_MOD_FINANZEN.selectMonth(\'' + fYm + '\');REMK_MOD_FINANZEN.setSub(\'overview\');">' +
            '<div class="row-body">' +
              '<div class="row-title">' + formatYmLabel(fYm) + ' ' + warn + '</div>' +
              '<div class="row-sub">+' + fmtEur(fc.inc) + ' € Ein · −' + fmtEur(fc.out) + ' € Aus · Kumuliert ' + fmtEur(runningCum) + ' €</div>' +
            '</div>' +
            '<div class="row-right" style="color:' + (fc.free >= 0 ? "var(--emerald)" : "var(--red,#ef4444)") + ';font-weight:800;">' + (fc.free >= 0 ? "+" : "") + fmtEur(fc.free) + ' €</div>' +
          '</div>';
      }

      var plannedList = (f.geplantePosten || []).slice().sort(function (a, b) { return String(a.month || "").localeCompare(String(b.month || "")); });
      var plannedRows = plannedList.map(function (p) {
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openPlannedForm(\'' + p.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(p.title) + '</div>' +
            '<div class="row-sub">' + formatYmLabel(p.month) + ' · ' + esc(p.category || "Planung") + '</div></div>' +
          '<div class="row-right" style="color:' + (p.kind === "income" ? "var(--emerald)" : "var(--orange)") + ';font-weight:700;">' + (p.kind === "income" ? "+" : "−") + fmtEur(p.amount) + ' €</div>' +
        '</div>';
      }).join("");

      bodyHtml =
        reserveCard +
        horizonBar +
        '<div class="calm-card">' + forecastRows + '</div>' +
        '<div class="sec-head"><span class="sec-title">Geplante Sonderposten (' + plannedList.length + ')</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openPlannedForm()">+ Geplanter Posten</button></div>' +
        '<div class="calm-card">' + (plannedRows || '<div class="empty-state">Noch keine zukünftigen Sonderposten (z. B. Urlaub, TÜV, Weihnachtsgeld) geplant.</div>') + '</div>';

    } else {
      // Verträge & Sparziele
      var conRows = (f.vertraege || []).map(function (v) {
        var objN = assetName(app.state, v.assetId);
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openContractForm(\'' + v.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(v.title) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(v, "finanzen.vertraege") : "") + '</div>' +
            '<div class="row-sub">Kündigen bis ' + esc(v.cancelDeadline) + (objN ? ' · ' + esc(objN) : '') + '</div></div>' +
          '<div class="row-right">' + fmtEur(v.monthlyEur) + ' €/M</div>' +
        '</div>';
      }).join("");

      var goalRows = (f.sparziele || []).map(function (g) {
        var p = g.target >0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
        return '<div class="calm-row" onclick="REMK_MOD_FINANZEN.openGoalForm(\'' + g.id + '\')">' +
          '<div class="row-body"><div class="row-title">' + esc(g.title) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(g, "finanzen.sparziele") : "") + '</div>' +
            '<div class="row-sub">' + fmtEur(g.current) + ' / ' + fmtEur(g.target) + ' € · bis ' + esc(g.targetDate) + '</div>' +
            '<div class="prog-track" style="margin-top:6px;"><div class="prog-fill" style="width:' + p + '%;"></div></div></div>' +
          '<div class="row-right"><span class="tag cyan">' + p + '%</span></div>' +
        '</div>';
      }).join("");

      bodyHtml =
        '<div class="sec-head"><span class="sec-title">Vertrags- & Kündigungsradar</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openContractForm()">+ Vertrag</button></div>' +
        '<div class="calm-card">' + (conRows || '<div class="empty-state">Keine Verträge hinterlegt.</div>') + '</div>' +
        '<div class="sec-head"><span class="sec-title">Sparziele</span><button class="sec-link" onclick="REMK_MOD_FINANZEN.openGoalForm()">+ Sparziel</button></div>' +
        '<div class="calm-card">' + (goalRows || '<div class="empty-state">Keine Sparziele hinterlegt.</div>') + '</div>';
    }

    var finCta =
      '<div class="mod-bottom-cta">' +
        '<button type="button" class="cta-orange-full" onclick="REMK_MOD_FINANZEN.openTxForm(\'ausgabe\')">+ Buchung oder Cloud-Beleg erfassen</button>' +
      '</div>';

    return periodNav + hero + tabsHtml + bodyHtml + finCta;
  }

  // ---- BUDGETS ----
  function openBudgetForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var budgets = (app.state.finanzen && app.state.finanzen.budgets) || [];
    var b = editId ? budgets.find(function (x) { return x.id === editId; }) : null;
    var body =
      '<div class="field"><label>Kategorie</label>' + B.renderTermPicker(app.state, "finCat", "f_bg_c", b ? b.category : "Lebensmittel", "z. B. Lebensmittel, Tanken, Freizeit") + '</div>' +
      '<div class="field"><label>Monatslimit (€)</label><input type="number" step="10" inputmode="decimal" class="input" id="f_bg_l" value="' + (b ? b.limitEur : 450) + '"></div>' +
      '<div class="action-bar">' +
        (b ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_FINANZEN.delBudget(\'' + b.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_FINANZEN.saveBudget(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(b ? "Budget bearbeiten" : "Neues Monats-Budget", body);
  }

  function saveBudget(editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var cat = B.learnTerm(app.state, "finCat", document.getElementById("f_bg_c").value) || "";
    var lim = parseFloat(String(document.getElementById("f_bg_l").value || "0").replace(",", "."));
    if (!cat || isNaN(lim) || lim <= 0) { app.toast("Bitte Kategorie & Monatslimit eingeben."); return; }
    app.state.finanzen.budgets = app.state.finanzen.budgets || [];
    if (editId) {
      var ex = app.state.finanzen.budgets.find(function (x) { return x.id === editId; });
      if (ex) { ex.category = cat; ex.limitEur = Math.round(lim * 100) / 100; }
    } else {
      var dup = app.state.finanzen.budgets.find(function (x) { return x && x.category.toLowerCase() === cat.toLowerCase(); });
      if (dup) dup.limitEur = Math.round(lim * 100) / 100;
      else app.state.finanzen.budgets.push({ id: B.uid("bg"), category: cat, limitEur: Math.round(lim * 100) / 100, visibility: "parents" });
    }
    app.closeSheet(true);
    app.commit("Monats-Budget gespeichert");
  }

  function delBudget(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP;
    var list = app.state.finanzen.budgets || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.finanzen.budgets = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Budget entfernt", function () {
      var arr = app.state.finanzen.budgets || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.finanzen.budgets = arr;
      app.commit("Budget wiederhergestellt");
    });
  }

  // ---- BUCHUNGEN + DIREKTER CLOUD-BELEG-UPLOAD ----
  function openTxForm(kind, editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var f = app.state.finanzen;
    var listKey = kind === "einnahme" ? "einnahmen" : (kind === "fix" ? "fixkosten" : "ausgaben");
    var item = editId ? (f[listKey] || []).find(function (x) { return x.id === editId; }) : null;
    _txPendingAtt = item && item.attachment ? Object.assign({}, item.attachment) : null;

    var assetOpts = '<option value="">Allgemein</option>' + (app.state.objekte || []).map(function (o) {
      return '<option value="' + o.id + '" ' + (item && item.assetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
    }).join("");
    var defaultDate = (item && item.date) ? item.date : (ensureYm() === getCurrentMonthPrefix() ? B.todayIso(0) : (ensureYm() + "-01"));
    var curRec = (item && item.recurrence) ? item.recurrence : (kind === "ausgabe" ? "once" : "monthly");
    var curDueMonth = (item && item.dueMonth) ? item.dueMonth : (parseInt(defaultDate.slice(5, 7), 10) || 1);
    var curDueDay = (item && item.dueDay) ? item.dueDay : 1;

    var hasAtt = !!(_txPendingAtt && _txPendingAtt.mediaId) || !!(item && item.receiptMediaId);
    var existingPreview = "";
    if (hasAtt) {
      var mid = (_txPendingAtt && _txPendingAtt.mediaId) || (item && item.receiptMediaId);
      var fname = (_txPendingAtt && _txPendingAtt.fileName) || "Beleg";
      var stTxt = (_txPendingAtt && _txPendingAtt.cloudSynced) ? " In EU-Cloud" : ((_txPendingAtt && _txPendingAtt.cloudState === "quota_queued") ? " Lokal (Warteschlange)" : " Gespeichert");
      existingPreview =
        '<div id="f_tx_att_box" class="calm-card" style="padding:10px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
          '<div style="min-width:0;"><div style="font-size:0.82rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"> ' + esc(fname) + '</div>' +
          '<div style="font-size:0.7rem;color:var(--text-muted);">' + stTxt + '</div></div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn sm cyan" onclick="REMK_MOD_FINANZEN.openTxAttachment(\'' + listKey + '\',\'' + (editId || "") + '\')">Öffnen</button>' +
            '<button type="button" class="btn sm danger" onclick="REMK_MOD_FINANZEN.clearTxAttachment()">✕</button>' +
          '</div>' +
        '</div>';
    } else {
      existingPreview = '<div id="f_tx_att_box" style="margin-bottom:8px;"></div>';
    }

    var body =
      '<div class="field"><label>Art</label><select id="f_tx_k" onchange="REMK_MOD_FINANZEN.onTxKindChange()">' +
        '<option value="ausgabe" ' + (kind === "ausgabe" ? "selected" : "") + '>Variable Ausgabe</option>' +
        '<option value="fix" ' + (kind === "fix" ? "selected" : "") + '>Fixkosten / Dauerauftrag</option>' +
        '<option value="einnahme" ' + (kind === "einnahme" ? "selected" : "") + '>Einnahme</option>' +
      '</select></div>' +
      '<div class="field"><label>Bezeichnung</label><input class="input" id="f_tx_t" value="' + esc(item ? item.title : "") + '" placeholder="z. B. Wocheneinkauf, KFZ-Versicherung"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Betrag (€)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_tx_a" value="' + (item ? item.amount : "") + '" placeholder="0.00"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_tx_d" value="' + esc(defaultDate) + '"></div>' +
      '</div>' +
      '<div id="f_tx_rec_wrap" style="display:' + (kind === "ausgabe" ? "none" : "block") + ';">' +
        '<div class="f-grid">' +
          '<div class="field"><label>Turnus</label><select id="f_tx_rec">' +
            '<option value="monthly" ' + (curRec === "monthly" ? "selected" : "") + '>Monatlich</option>' +
            '<option value="quarterly" ' + (curRec === "quarterly" ? "selected" : "") + '>Vierteljährlich</option>' +
            '<option value="semiannual" ' + (curRec === "semiannual" ? "selected" : "") + '>Halbjährlich</option>' +
            '<option value="yearly" ' + (curRec === "yearly" ? "selected" : "") + '>Jährlich</option>' +
            '<option value="once" ' + (curRec === "once" ? "selected" : "") + '>Einmalig</option>' +
          '</select></div>' +
          '<div class="field"><label>Fälligkeitsmonat (1–12)</label><input type="number" min="1" max="12" class="input" id="f_tx_dm" value="' + curDueMonth + '"></div>' +
        '</div>' +
        '<div class="f-grid">' +
          '<div class="field"><label>Abbuchungstag (1–28)</label><input type="number" min="1" max="28" class="input" id="f_tx_dd" value="' + curDueDay + '"></div>' +
          '<div class="field"><label>Enddatum (optional)</label><input type="date" class="input" id="f_tx_end" value="' + esc(item && item.endDate ? item.endDate : "") + '"></div>' +
        '</div>' +
      '</div>' +
      '<div class="field"><label>Kategorie</label>' + B.renderTermPicker(app.state, "finCat", "f_tx_c", item ? (item.category || "Allgemein") : "Lebensmittel", "z. B. Lebensmittel, Tanken, Wohnen") + '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Objekt (optional)</label><select id="f_tx_o">' + assetOpts + '</select></div>' +
        '<div class="field"><label>Sichtbarkeit</label><select id="f_tx_v"><option value="parents" ' + (!item || item.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option><option value="private" ' + (item && item.visibility === "private" ? "selected" : "") + '>Nur ich (Privat)</option></select></div>' +
      '</div>' +
      '<div class="field"><label>Beleg / Rechnung (EU-Cloud + Offline-Cache)</label>' +
        existingPreview +
        '<div style="display:flex;gap:8px;">' +
          '<input type="file" id="f_tx_file_cam" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_FINANZEN.onTxFilePicked(this,true)">' +
          '<input type="file" id="f_tx_file_doc" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" style="display:none;" onchange="REMK_MOD_FINANZEN.onTxFilePicked(this,false)">' +
          '<button type="button" class="btn sm cyan" style="flex:1;" onclick="document.getElementById(\'f_tx_file_cam\').click()">Foto / Scan</button>' +
          '<button type="button" class="btn sm" style="flex:1;" onclick="document.getElementById(\'f_tx_file_doc\').click()">Datei anhängen</button>' +
        '</div>' +
      '</div>' +
      B.renderContextBar(app.state, "finanzen." + listKey, item ? item.id : "") +
      '<div class="action-bar">' +
        (item ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_FINANZEN.delTx(\'' + listKey + '\',\'' + item.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_FINANZEN.saveTx(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';

    app.openSheet(item ? "Buchung bearbeiten" : "Neue Buchung", body);
  }

  function onTxKindChange() {
    var k = document.getElementById("f_tx_k");
    var w = document.getElementById("f_tx_rec_wrap");
    if (k && w) w.style.display = k.value === "ausgabe" ? "none" : "block";
  }

  async function onTxFilePicked(inp, tryAiScan) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var file = inp && inp.files && inp.files[0];
    if (!file) return;
    try {
      app.toast("Speichere Beleg…");
      var saved = await B.saveFileToMedia(file);
      _txPendingAtt = {
        mediaId: saved.mediaId,
        fileName: saved.fileName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        storagePath: "",
        cloudSynced: false,
        cloudState: saved.cloudState,
        moduleKey: "finanzen",
        uploadedAt: saved.uploadedAt
      };
      var box = document.getElementById("f_tx_att_box");
      if (box) {
        box.innerHTML = '<div class="calm-card" style="padding:8px 10px;font-size:0.78rem;display:flex;justify-content:space-between;align-items:center;"><span> ' + esc(saved.fileName) + '</span><span class="tag cyan">Bereit zum Upload</span></div>';
      }
      if (tryAiScan && /^image\//i.test(saved.mimeType) && app.canUsePhotoAiV447 && app.canUsePhotoAiV447() && typeof B.sbScanPhotoWithAi === "function") {
        app.toast("Foto-KI liest Beleg aus…");
        B.sbScanPhotoWithAi(app.state, saved.dataUrl, "receipt", "Kassenbon oder Rechnung für Haushaltsbuch").then(function (res) {
          if (res && res.ok && res.data) {
            var aEl = document.getElementById("f_tx_a");
            var tEl = document.getElementById("f_tx_t");
            var dEl = document.getElementById("f_tx_d");
            var cEl = document.getElementById("f_tx_c");
            var amtV = Number(res.data.amount || res.data.totalEur || 0);
            var titleV = String(res.data.title || res.data.store || "").trim();
            if (aEl && amtV > 0) aEl.value = amtV.toFixed(2);
            if (tEl && !tEl.value && titleV) tEl.value = titleV;
            if (dEl && res.data.date && /^\d{4}-\d{2}-\d{2}$/.test(res.data.date)) dEl.value = res.data.date;
            if (cEl && res.data.category) cEl.value = String(res.data.category);
            app.toast("Beleg-Werte aus Foto erkannt — bitte kurz prüfen");
          }
        }).catch(function () {});
      }
    } catch (e) {
      app.toast((e && e.message) || "Beleg konnte nicht gelesen werden.");
    }
    inp.value = "";
  }

  function clearTxAttachment() {
    _txPendingAtt = null;
    var box = document.getElementById("f_tx_att_box");
    if (box) box.innerHTML = "";
  }

  function shareActiveAttachment() {
    if (!_activePreviewAtt || !_activePreviewAtt.dataUrl) return;
    global.REMK_BRIDGE.openMediaFileSmart(_activePreviewAtt.fileName, _activePreviewAtt.mimeType, _activePreviewAtt.dataUrl, false);
  }

  async function openTxAttachment(listKey, editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var item = editId ? ((app.state.finanzen[listKey] || []).find(function (x) { return x.id === editId; })) : null;
    var meta = _txPendingAtt || (item && item.attachment) || (item && item.receiptMediaId ? { mediaId: item.receiptMediaId, fileName: "Beleg.jpg", mimeType: "image/jpeg" } : null);
    if (!meta) return;
    app.toast("Lade Beleg…");
    var dataUrl = await B.loadMediaOrFetch(app.state, meta);
    if (!dataUrl) {
      app.toast(meta.cloudState === "quota_queued" ? "Beleg liegt noch in der lokalen Warteschlange auf dem anderen Gerät." : "Beleg nicht verfügbar.");
      return;
    }
    _activePreviewAtt = {
      fileName: meta.fileName || "Beleg.jpg",
      mimeType: meta.mimeType || "image/jpeg",
      dataUrl: dataUrl
    };
    if (/^image\//i.test(meta.mimeType || "")) {
      app.openSheet(
        meta.fileName || "Beleg",
        '<img src="' + dataUrl + '" style="width:100%;max-height:65vh;object-fit:contain;border-radius:12px;">' +
        '<div class="action-bar">' +
          '<button type="button" class="btn cyan" onclick="REMK_MOD_FINANZEN.shareActiveAttachment()">Teilen ↗</button>' +
          '<button type="button" class="btn primary" onclick="REMK_APP.closeSheet()">Schließen</button>' +
        '</div>',
        { replace: false }
      );
    } else {
      B.openMediaFileSmart(meta.fileName || "Beleg.pdf", meta.mimeType || "application/pdf", dataUrl, true);
    }
  }

  async function saveTx(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var kind = document.getElementById("f_tx_k").value;
    var listKey = kind === "einnahme" ? "einnahmen" : (kind === "fix" ? "fixkosten" : "ausgaben");
    var amt = parseFloat(String(document.getElementById("f_tx_a").value || "").replace(",", "."));
    var title = (document.getElementById("f_tx_t").value || "").trim();
    if (!title || isNaN(amt) || amt <= 0) { app.toast("Bitte Bezeichnung & Betrag prüfen."); return; }
    var dateVal = (document.getElementById("f_tx_d").value || "").trim() || B.todayIso(0);
    var vis = (document.getElementById("f_tx_v") && document.getElementById("f_tx_v").value) || "parents";
    var data = {
      title: title,
      amount: Math.round(amt * 100) / 100,
      date: dateVal,
      category: B.learnTerm(app.state, "finCat", document.getElementById("f_tx_c").value) || "Allgemein",
      assetId: document.getElementById("f_tx_o").value || "",
      visibility: vis
    };
    if (kind !== "ausgabe") {
      data.recurrence = (document.getElementById("f_tx_rec") && document.getElementById("f_tx_rec").value) || "monthly";
      data.dueMonth = parseInt((document.getElementById("f_tx_dm") && document.getElementById("f_tx_dm").value) || "1", 10) || 1;
      data.dueDay = parseInt((document.getElementById("f_tx_dd") && document.getElementById("f_tx_dd").value) || "1", 10) || 1;
      data.endDate = (document.getElementById("f_tx_end") && document.getElementById("f_tx_end").value) || "";
    }
    if (_txPendingAtt && _txPendingAtt.mediaId) {
      _txPendingAtt.visibility = vis;
      _txPendingAtt.moduleKey = "finanzen";
      data.attachment = _txPendingAtt;
      data.receiptMediaId = _txPendingAtt.mediaId;
    }

    var targetItem = null;
    app.state.finanzen[listKey] = app.state.finanzen[listKey] || [];
    if (editId) {
      var ex = app.state.finanzen[listKey].find(function (x) { return x.id === editId; });
      if (ex) { Object.assign(ex, data); targetItem = ex; }
    } else {
      targetItem = Object.assign({ id: B.uid(kind.slice(0, 3)) }, data);
      app.state.finanzen[listKey].unshift(targetItem);
    }
    _txPendingAtt = null;
    selectedYm = dateVal.slice(0, 7);
    app.closeSheet(true);
    app.commit("Buchung gespeichert");

    if (targetItem && targetItem.attachment && !targetItem.attachment.cloudSynced && typeof B.sbUploadMediaFile === "function") {
      var up = await B.sbUploadMediaFile(app.state, targetItem.attachment);
      if (up && up.ok) {
        app.commit("Beleg in EU-Cloud gesichert ");
      } else if (up && up.reason === "quota_full") {
        app.commit("Beleg lokal gespeichert (Cloud-Warteschlange)");
      }
    }
  }

  function delTx(listKey, id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var list = app.state.finanzen[listKey] || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.finanzen[listKey] = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Buchung gelöscht", function () {
      var arr = app.state.finanzen[listKey] || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.finanzen[listKey] = arr;
      app.commit("Buchung wiederhergestellt");
    }, function () {
      if (removed && removed.attachment) B.sbDeleteMediaFile(app.state, removed.attachment);
      else if (removed && removed.receiptMediaId) B.deleteMedia(removed.receiptMediaId);
    });
  }

  // ---- GEPLANTE SONDERPOSTEN (Vorausplanung) ----
  function openPlannedForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var list = (app.state.finanzen && app.state.finanzen.geplantePosten) || [];
    var p = editId ? list.find(function (x) { return x.id === editId; }) : null;
    var defMonth = p ? p.month : shiftYmStr(getCurrentMonthPrefix(), 1);
    var body =
      '<div class="field"><label>Art</label><select id="f_pl_k"><option value="expense" ' + (!p || p.kind !== "income" ? "selected" : "") + '>Geplante Ausgabe</option><option value="income" ' + (p && p.kind === "income" ? "selected" : "") + '>Geplante Einnahme (z. B. Bonus)</option></select></div>' +
      '<div class="field"><label>Bezeichnung</label><input class="input" id="f_pl_t" value="' + esc(p ? p.title : "") + '" placeholder="z. B. Sommerurlaub, TÜV & Reifen"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Betrag (€)</label><input type="number" step="10" inputmode="decimal" class="input" id="f_pl_a" value="' + (p ? p.amount : "") + '"></div>' +
        '<div class="field"><label>Monat</label><input type="month" class="input" id="f_pl_m" value="' + esc(defMonth) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Kategorie</label>' + B.renderTermPicker(app.state, "finCat", "f_pl_c", p ? (p.category || "Planung") : "Planung", "z. B. Urlaub, Auto, Haus") + '</div>' +
      '<div class="action-bar">' +
        (p ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_FINANZEN.delPlanned(\'' + p.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_FINANZEN.savePlanned(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(p ? "Geplanten Posten bearbeiten" : "Sonderposten planen", body);
  }

  function savePlanned(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_pl_t").value || "").trim();
    var amt = parseFloat(String(document.getElementById("f_pl_a").value || "").replace(",", "."));
    var month = (document.getElementById("f_pl_m").value || "").slice(0, 7);
    if (!title || isNaN(amt) || amt <= 0 || !month) { app.toast("Bitte Bezeichnung, Betrag & Monat prüfen."); return; }
    app.state.finanzen.geplantePosten = app.state.finanzen.geplantePosten || [];
    var data = {
      kind: document.getElementById("f_pl_k").value === "income" ? "income" : "expense",
      title: title,
      amount: Math.round(amt * 100) / 100,
      month: month,
      category: B.learnTerm(app.state, "finCat", document.getElementById("f_pl_c").value) || "Planung",
      visibility: "parents"
    };
    if (editId) {
      var ex = app.state.finanzen.geplantePosten.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else {
      app.state.finanzen.geplantePosten.push(Object.assign({ id: B.uid("pl") }, data));
    }
    app.closeSheet(true);
    app.commit("Vorausplanung aktualisiert");
  }

  function delPlanned(id) {
    global.REMK_APP.state.finanzen.geplantePosten = (global.REMK_APP.state.finanzen.geplantePosten || []).filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Geplanter Posten entfernt");
  }

  // ---- VERTRÄGE & SPARZIELE ----
  function openContractForm(editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var v = editId ? (app.state.finanzen.vertraege || []).find(function (x) { return x.id === editId; }) : null;
    var assetOpts = '<option value="">Allgemein</option>' + (app.state.objekte || []).map(function (o) {
      return '<option value="' + o.id + '" ' + (v && v.assetId === o.id ? "selected" : "") + '>' + esc(o.name) + '</option>';
    }).join("");
    var body =
      '<div class="field"><label>Vertrag / Anbieter</label><input class="input" id="f_cn_t" value="' + esc(v ? v.title : "") + '" placeholder="z. B. KFZ-Versicherung"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Monatskosten (€)</label><input type="number" step="0.01" class="input" id="f_cn_m" value="' + (v ? v.monthlyEur : "") + '"></div>' +
        '<div class="field"><label>Kündigungsfrist</label><input type="date" class="input" id="f_cn_d" value="' + esc(v ? v.cancelDeadline : global.REMK_BRIDGE.todayIso(60)) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Objekt</label><select id="f_cn_o">' + assetOpts + '</select></div>' +
      global.REMK_BRIDGE.renderContextBar(app.state, "finanzen.vertraege", v ? v.id : "") +
      '<div class="action-bar">' +
        (v ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delContract(\'' + v.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveContract(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(v ? "Vertrag bearbeiten" : "Neuer Vertrag", body);
  }

  function saveContract(editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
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
      app.state.finanzen.vertraege.push(Object.assign({ id: global.REMK_BRIDGE.uid("ct") }, data));
    }
    app.closeSheet(true);
    app.commit("Vertrag gespeichert");
  }

  function delContract(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP;
    var list = app.state.finanzen.vertraege || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.finanzen.vertraege = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Vertrag gelöscht", function () {
      var arr = app.state.finanzen.vertraege || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.finanzen.vertraege = arr;
      app.commit("Vertrag wiederhergestellt");
    });
  }

  function openGoalForm(editId, replace) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var g = editId ? (app.state.finanzen.sparziele || []).find(function (x) { return x.id === editId; }) : null;
    var pct = (g && g.target > 0) ? Math.min(100, Math.round(((Number(g.current) || 0) / g.target) * 100)) : 0;
    var moveBox = g
      ? '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><strong style="font-size:0.84rem;">Einzahlen oder entnehmen</strong><span class="tag cyan">' + fmtEur(g.current) + ' / ' + fmtEur(g.target) + ' € (' + pct + ' %)</span></div>' +
          '<div class="prog-track" style="margin-bottom:10px;"><div class="prog-fill" style="width:' + pct + '%;"></div></div>' +
          '<div class="f-grid" style="margin-bottom:8px;">' +
            '<input type="number" step="0.5" inputmode="decimal" class="input" id="f_g_delta" placeholder="Betrag (€, z. B. 50)">' +
            '<input class="input" id="f_g_dnote" placeholder="Grund (z. B. Urlaubsrate, Anzahlung)">' +
          '</div>' +
          '<div class="f-grid" style="gap:8px;">' +
            '<button type="button" class="btn sm primary" onclick="REMK_MOD_FINANZEN.adjustGoalAmount(\'' + g.id + '\',1)">+ Einzahlen</button>' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_FINANZEN.adjustGoalAmount(\'' + g.id + '\',-1)">− Entnehmen</button>' +
          '</div>' +
        '</div>'
      : '';
    var histBox = (g && Array.isArray(g.history) && g.history.length)
      ? '<div class="ios-sec-lbl">Verlauf</div><div class="calm-card" style="padding:0;overflow:hidden;margin-bottom:10px;">' +
          g.history.slice(0, 8).map(function (h) {
            var pos = Number(h.amount || 0) >= 0;
            return '<div class="calm-row"><div class="row-body"><div class="row-title">' + esc(h.note || (pos ? "Einzahlung" : "Entnahme")) + '</div><div class="row-sub">' + esc(h.date || "") + '</div></div><strong style="color:' + (pos ? "var(--emerald)" : "var(--red)") + ';">' + (pos ? "+" : "") + fmtEur(h.amount) + ' €</strong></div>';
          }).join("") +
        '</div>'
      : '';

    var body =
      moveBox +
      '<div class="field"><label>Sparziel</label><input class="input" id="f_g_t" value="' + esc(g ? g.title : "") + '" placeholder="z. B. Familienurlaub"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Aktueller Stand (€)</label><input type="number" step="0.01" class="input" id="f_g_c" value="' + (g ? g.current : 0) + '"></div>' +
        '<div class="field"><label>Zielbetrag (€)</label><input type="number" step="0.01" class="input" id="f_g_tg" value="' + (g ? g.target : 1000) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Zieldatum</label><input type="date" class="input" id="f_g_d" value="' + esc(g ? g.targetDate : global.REMK_BRIDGE.todayIso(180)) + '"></div>' +
      histBox +
      global.REMK_BRIDGE.renderContextBar(app.state, "finanzen.sparziele", g ? g.id : "") +
      '<div class="action-bar">' +
        (g ? '<button class="btn sm danger" onclick="REMK_MOD_FINANZEN.delGoal(\'' + g.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_FINANZEN.saveGoal(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(g ? "Sparziel · " + g.title : "Neues Sparziel", body, { replace: !!replace });
  }

  function adjustGoalAmount(id, sign) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var g = (app.state.finanzen && app.state.finanzen.sparziele || []).find(function (x) { return x && x.id === id; });
    if (!g) return;
    var amt = parseFloat(String((document.getElementById("f_g_delta") || {}).value || "").replace(",", "."));
    if (isNaN(amt) || amt <= 0) { app.toast("Bitte Betrag eingeben."); return; }
    var cur = Number(g.current || 0);
    if (sign < 0 && amt > cur) { app.toast("Maximal " + fmtEur(cur) + " € verfügbar."); return; }
    var note = String((document.getElementById("f_g_dnote") || {}).value || "").trim() || (sign > 0 ? "Einzahlung" : "Entnahme");
    var delta = Math.round(amt * sign * 100) / 100;
    g.current = Math.max(0, Math.round((cur + delta) * 100) / 100);
    g.history = Array.isArray(g.history) ? g.history : [];
    g.history.unshift({ amount: delta, note: note, date: B.todayIso(0) });
    g.history = g.history.slice(0, 30);
    g.updatedAt = B.nowIso();
    app.commit(sign > 0 ? ("+" + fmtEur(amt) + " € eingezahlt") : ("−" + fmtEur(amt) + " € entnommen"));
    openGoalForm(id, true);
  }

  function saveGoal(editId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP;
    var title = (document.getElementById("f_g_t").value || "").trim();
    if (!title) return;
    var data = {
      title: title,
      current: parseFloat(document.getElementById("f_g_c").value) || 0,
      target: parseFloat(document.getElementById("f_g_tg").value) || 100,
      targetDate: document.getElementById("f_g_d").value || global.REMK_BRIDGE.todayIso(180),
      visibility: "parents"
    };
    if (editId) {
      var ex = app.state.finanzen.sparziele.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else {
      app.state.finanzen.sparziele.push(Object.assign({ id: global.REMK_BRIDGE.uid("sp") }, data));
    }
    app.closeSheet(true);
    app.commit("Sparziel gespeichert");
  }

  function delGoal(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("finanzen_write")) return;
    var app = global.REMK_APP;
    var list = app.state.finanzen.sparziele || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.finanzen.sparziele = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Sparziel gelöscht", function () {
      var arr = app.state.finanzen.sparziele || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.finanzen.sparziele = arr;
      app.commit("Sparziel wiederhergestellt");
    });
  }

  // ---- EXCEL-CSV-EXPORT (UTF-8 BOM, Semikolon, deutsches Komma) ----
  function openCsvExportSheet() {
    var ym = ensureYm();
    var body =
      '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">Exportiert deine Buchungen als Excel-kompatible CSV-Datei (UTF-8 mit Semikolon &amp; deutschem Komma).</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button type="button" class="btn primary" onclick="REMK_MOD_FINANZEN.exportFinancesCsv(\'month\')">Gewählter Monat (' + formatYmLabel(ym) + ')</button>' +
        '<button type="button" class="btn cyan" onclick="REMK_MOD_FINANZEN.exportFinancesCsv(\'year\')">Gewähltes Jahr (' + ym.slice(0, 4) + ')</button>' +
        '<button type="button" class="btn" onclick="REMK_MOD_FINANZEN.exportFinancesCsv(\'all\')">Kompletter Verlauf (alle Buchungen)</button>' +
        '<button type="button" class="btn sm" style="margin-top:6px;" onclick="REMK_APP.openAppShortcutsSheet(\'banking\',true)">Banking-App wählen / ändern</button>' +
      '</div>';
    global.REMK_APP.openSheet("Finanzen als CSV exportieren", body);
  }

  function csvEsc(v) {
    var s = String(v == null ? "" : v).replace(/\r?\n/g, " ");
    if (s.indexOf(";") >= 0 || s.indexOf('"') >= 0) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportFinancesCsv(scope) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ym = ensureYm();
    var yr = ym.slice(0, 4);
    var f = app.state.finanzen || {};
    var lines = ["Datum;Typ;Bezeichnung;Kategorie;Betrag_EUR;Turnus;Objekt;Sichtbarkeit;Beleg_Datei"];

    function pushRow(date, typ, title, cat, amt, rec, assetId, vis, att) {
      var numStr = (parseFloat(amt) || 0).toFixed(2).replace(".", ",");
      var fName = (att && att.fileName) ? att.fileName : "";
      lines.push([date, typ, title, cat, numStr, rec, assetName(app.state, assetId), vis || "parents", fName].map(csvEsc).join(";"));
    }

    (f.ausgaben || []).forEach(function (e) {
      var dt = String(e.date || "");
      if (scope === "month" && dt.slice(0, 7) !== ym) return;
      if (scope === "year" && dt.slice(0, 4) !== yr) return;
      pushRow(dt, "Ausgabe", e.title, e.category || "Allgemein", -(parseFloat(e.amount) || 0), "Einmalig", e.assetId, e.visibility, e.attachment);
    });
    (f.fixkosten || []).forEach(function (fx) {
      if (scope === "month" && !isRecurringDueInMonth(fx, ym)) return;
      pushRow(fx.date || (ym + "-01"), "Fixkosten", fx.title, fx.category || "Fixkosten", -(parseFloat(fx.amount) || 0), REC_LABELS[fx.recurrence || "monthly"] || "Monatlich", fx.assetId, fx.visibility, fx.attachment);
    });
    (f.einnahmen || []).forEach(function (i) {
      if (scope === "month" && !isRecurringDueInMonth(i, ym)) return;
      pushRow(i.date || (ym + "-01"), "Einnahme", i.title, i.category || "Einnahme", parseFloat(i.amount) || 0, REC_LABELS[i.recurrence || "monthly"] || "Monatlich", i.assetId, i.visibility, i.attachment);
    });
    (f.geplantePosten || []).forEach(function (p) {
      if (scope === "month" && String(p.month || "") !== ym) return;
      if (scope === "year" && String(p.month || "").slice(0, 4) !== yr) return;
      pushRow((p.month || ym) + "-01", p.kind === "income" ? "Geplante Einnahme" : "Geplante Ausgabe", p.title, p.category || "Planung", p.kind === "income" ? p.amount : -p.amount, "Geplant", "", "parents", null);
    });

    var csvText = "\uFEFF" + lines.join("\r\n");
    var fileName = "REMK_Finanzen_" + (scope === "month" ? ym : (scope === "year" ? yr : "Gesamt")) + ".csv";
    var b64 = btoa(unescape(encodeURIComponent(csvText)));
    var dataUrl = "data:text/csv;charset=utf-8;base64," + b64;
    B.openMediaFileSmart(fileName, "text/csv", dataUrl, false);
    app.closeSheet(true);
    app.toast("CSV-Export erstellt (" + (lines.length - 1) + " Zeilen)");
  }


  function openBankingApp() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var u = app.getActiveUser();
    var bank = B.getUserBankingApp ? B.getUserBankingApp(u) : null;
    if (!bank) {
      app.openAppShortcutsSheet("banking");
      return;
    }
    var ok = B.openExternalAppShortcut(bank);
    if (!ok) {
      app.toast("Banking-Link konnte nicht geöffnet werden — bitte App-Einstellung prüfen.");
      app.openAppShortcutsSheet("banking");
    }
  }

  global.REMK_MOD_FINANZEN = {
    openBankingApp: openBankingApp,
    render: render,
    calcFinance: calcFinance,
    calcFinanceForMonth: calcFinanceForMonth,
    getCategoryBudgetStatus: getCategoryBudgetStatus,
    setSub: function (t) { subTab = t; global.REMK_APP.render(); },
    setPeriodMode: function (m) { periodMode = m; global.REMK_APP.render(); },
    shiftPeriod: function (d) { selectedYm = shiftYmStr(ensureYm(), periodMode === "year" ? d * 12 : d); global.REMK_APP.render(); },
    selectMonth: function (ym) { selectedYm = ym; periodMode = "month"; global.REMK_APP.render(); },
    jumpToday: function () { selectedYm = getCurrentMonthPrefix(); global.REMK_APP.render(); },
    setPlanHorizon: function (h) { planHorizon = h; global.REMK_APP.render(); },
    setHistQuery: function (q) { histQuery = q || ""; global.REMK_APP.render(); },
    setHistKind: function (k) { histKind = k; global.REMK_APP.render(); },
    toggleHistReceipt: function () { histOnlyReceipt = !histOnlyReceipt; global.REMK_APP.render(); },
    openBudgetForm: openBudgetForm, saveBudget: saveBudget, delBudget: delBudget,
    openTxForm: openTxForm, onTxKindChange: onTxKindChange, onTxFilePicked: onTxFilePicked, clearTxAttachment: clearTxAttachment, openTxAttachment: openTxAttachment, shareActiveAttachment: shareActiveAttachment, saveTx: saveTx, delTx: delTx,
    openPlannedForm: openPlannedForm, savePlanned: savePlanned, delPlanned: delPlanned,
    openContractForm: openContractForm, saveContract: saveContract, delContract: delContract,
    openGoalForm: openGoalForm, adjustGoalAmount: adjustGoalAmount, saveGoal: saveGoal, delGoal: delGoal,
    openCsvExportSheet: openCsvExportSheet, exportFinancesCsv: exportFinancesCsv
  };
})(window);
