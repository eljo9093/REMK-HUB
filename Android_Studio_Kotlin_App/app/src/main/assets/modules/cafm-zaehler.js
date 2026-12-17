/* ============================================================================
   RE:MK Modul: Zählerstände & Energie v44.6.0 (Ablese-Erinnerung & Kontext)
   ============================================================================ */
(function (global) {
  "use strict";

  var METER_ICONS = {
    strom: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
    wasser: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    gas: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-3-2.5-5.5-2-8.5 2.5 2 5 5.5 5 9.5a9 9 0 1 1-18 0c0-4 2.5-7.5 5-9.5z"/></svg>',
    other: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  function iconForMeter(m) {
    var s = ((m.name || "") + " " + (m.unit || "")).toLowerCase();
    if (s.indexOf("strom") >= 0 || s.indexOf("kwh") >= 0 || s.indexOf("pv") >= 0) return METER_ICONS.strom;
    if (s.indexOf("wasser") >= 0) return METER_ICONS.wasser;
    if (s.indexOf("gas") >= 0 || s.indexOf("heiz") >= 0 || s.indexOf("öl") >= 0) return METER_ICONS.gas;
    return METER_ICONS.other;
  }

  function addDaysIso(iso, days) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    var dt = new Date(iso + "T12:00:00");
    dt.setDate(dt.getDate() + (parseInt(days, 10) || 0));
    var y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, "0"), d = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getNextReadingDue(m) {
    if (!m) return "";
    var days = parseInt(m.remindDays || 0, 10) || 0;
    if (days <= 0) return "";
    var r = (m.readings || []).slice().sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); });
    var baseDate = r.length ? r[r.length - 1].date : global.REMK_BRIDGE.todayIso(0);
    return addDaysIso(baseDate, days);
  }

  function getDueMeters(state) {
    var list = (state && state.zaehler) || [];
    var today = global.REMK_BRIDGE.todayIso(0);
    var out = [];
    list.forEach(function (m) {
      var nextIso = getNextReadingDue(m);
      if (!nextIso) return;
      var diff = Math.round((new Date(nextIso + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86400000);
      if (diff <= 3) {
        out.push({
          id: m.id,
          name: m.name,
          unit: m.unit || "",
          nextIso: nextIso,
          diffDays: diff,
          overdue: diff < 0,
          label: diff < 0 ? ("Ablesung " + Math.abs(diff) + " T. überfällig") : (diff === 0 ? "Heute ablesen" : ("Ablesen in " + diff + " T."))
        });
      }
    });
    out.sort(function (a, b) { return a.diffDays - b.diffDays; });
    return out;
  }

  function calcStats(m) {
    var r = (m.readings || []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    if (!r.length) return { latest: 0, lastDate: "—", perDay: 0, monthlyEur: 0, diffPct: 0, status: "Neu", warn: false };
    var lat = r[r.length - 1];
    if (r.length < 2) return { latest: lat.value, lastDate: lat.date, perDay: 0, monthlyEur: 0, diffPct: 0, status: "1 Stand", warn: false };
    var prev = r[r.length - 2];
    var days = Math.max(1, Math.round((new Date(lat.date) - new Date(prev.date)) / 86400000));
    var perDay = Math.max(0, lat.value - prev.value) / days;
    var monthlyEur = perDay * 30.4 * (m.pricePerUnit || 0);
    var diffPct = m.monthlyAdvance > 0 ? Math.round(((monthlyEur - m.monthlyAdvance) / m.monthlyAdvance) * 100) : 0;
    var warn = m.monthlyAdvance > 0 && diffPct > 5;
    var status = warn ? ("+" + diffPct + " % Trend") : (m.monthlyAdvance > 0 ? "Im Plan" : "Normal");
    return { latest: lat.value, lastDate: lat.date, perDay: perDay, monthlyEur: monthlyEur, diffPct: diffPct, status: status, warn: warn };
  }

  function renderRemindOptions(selectedDays) {
    var cur = parseInt(selectedDays || 0, 10) || 0;
    return [
      { v: 0, l: "Keine Erinnerung" },
      { v: 30, l: "Monatlich (alle 30 Tage)" },
      { v: 90, l: "Quartalsweise (alle 90 Tage)" },
      { v: 180, l: "Halbjährlich (alle 180 Tage)" },
      { v: 365, l: "Jährlich (alle 365 Tage)" }
    ].map(function (o) {
      return '<option value="' + o.v + '" ' + (cur === o.v ? "selected" : "") + '>' + o.l + '</option>';
    }).join("");
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var list = app.state.zaehler || [];
    var today = B.todayIso(0);
    var totalAdv = 0, totalEst = 0, anyWarn = false;
    var cards = list.map(function (m) {
      var st = calcStats(m);
      if (m.monthlyAdvance > 0) { totalAdv += m.monthlyAdvance; totalEst += st.monthlyEur; }
      if (st.warn) anyWarn = true;
      var pctBar = m.monthlyAdvance > 0 ? Math.max(12, Math.min(100, Math.round((st.monthlyEur / Math.max(1, m.monthlyAdvance)) * 68))) : 45;
      var shortDate = st.lastDate && st.lastDate.length >= 10 ? (st.lastDate.slice(8, 10) + "." + st.lastDate.slice(5, 7) + ".") : st.lastDate;
      var nextIso = getNextReadingDue(m);
      var dueNow = nextIso && nextIso <= today;
      var remTxt = nextIso ? (' · ' + (dueNow ? 'Ablesung fällig' : ('Nächste: ' + nextIso.slice(8, 10) + '.' + nextIso.slice(5, 7) + '.'))) : '';
      var ctxB = B.renderContextSummaryBadges ? B.renderContextSummaryBadges(m, "zaehler") : "";
      return (
        '<div class="meter-card" onclick="REMK_MOD_ZAEHLER.openReading(\'' + m.id + '\')">' +
          '<div class="meter-card-top">' +
            '<div class="meter-name-wrap"><span class="row-ico">' + iconForMeter(m) + '</span><span>' + esc(m.name) + ctxB + '</span></div>' +
            '<span class="tag ' + (dueNow ? "red" : (st.warn ? "orange" : "emerald")) + '">' + esc(dueNow ? "Ablesen fällig" : st.status) + '</span>' +
          '</div>' +
          '<div class="meter-val">' + st.latest.toLocaleString("de-DE") + ' ' + esc(m.unit) + '</div>' +
          '<div class="meter-sub">' + st.perDay.toFixed(1).replace(".", ",") + ' ' + esc(m.unit) + ' / Tag · Abgelesen ' + esc(shortDate) + (m.monthlyAdvance > 0 ? ' · ~' + Math.round(st.monthlyEur) + ' €/M' : '') + esc(remTxt) + '</div>' +
          '<div class="prog-track"><div class="prog-fill ' + (st.warn || dueNow ? "orange" : "") + '" style="width:' + pctBar + '%;"></div></div>' +
        '</div>'
      );
    }).join("");

    var diffEur = Math.round(totalEst - totalAdv);
    var bannerTitle = anyWarn ? "Abschlag im Blick behalten" : "Abschlag im grünen Bereich";
    var bannerSub = totalAdv > 0
      ? (diffEur <= 0 ? ("Hochrechnung " + diffEur + " € Guthaben / Monat") : ("Hochrechnung +" + diffEur + " € / Monat über Abschlag"))
      : "Tippe auf einen Zähler zum schnellen Ablesen";

    var banner =
      '<div class="meter-status-banner">' +
        '<span class="dot" style="width:10px;height:10px;background:' + (anyWarn ? "var(--orange)" : "var(--emerald)") + ';"></span>' +
        '<div><div class="row-title">' + bannerTitle + '</div><div class="row-sub">' + esc(bannerSub) + '</div></div>' +
      '</div>';

    var cta =
      '<div class="mod-bottom-cta">' +
        '<button class="cta-orange-full" onclick="REMK_APP.openKiSheet()">' +
          B.ICONS.photo + '<span>Zähler per Foto scannen</span>' +
        '</button>' +
      '</div>';

    return banner + (cards || '<div class="calm-card"><div class="empty-state">Noch keine Zähler erfasst.</div></div>') + cta;
  }

  function openReading(id) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var m = app.state.zaehler.find(function (x) { return x.id === id; });
    if (!m) return;
    var st = calcStats(m);
    var hist = (m.readings || []).slice(-4).reverse().map(function (r) {
      return '<div style="display:flex;justify-content:space-between;font-size:0.8rem;padding:5px 0;color:var(--text-2);"><span>' + esc(r.date) + '</span><strong>' + r.value.toLocaleString("de-DE") + ' ' + esc(m.unit) + '</strong></div>';
    }).join("");

    var body =
      '<div class="f-grid">' +
        '<div class="field"><label>Neuer Stand (' + esc(m.unit) + ')</label><input type="number" step="0.1" class="input" id="f_z_v" value="' + st.latest + '"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_z_d" value="' + global.REMK_BRIDGE.todayIso(0) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Ablese-Erinnerung (Mein Tag &amp; Fristen)</label><select id="f_z_rem">' + renderRemindOptions(m.remindDays || 0) + '</select></div>' +
      '<div style="margin-top:8px;padding:12px;border-radius:14px;background:var(--surface-2);"><div class="sec-title" style="margin-bottom:6px;">Letzte Ablesungen</div>' + hist + '</div>' +
      global.REMK_BRIDGE.renderContextBar(app.state, "zaehler", m.id) +
      '<div class="action-bar">' +
        '<button class="btn sm danger" onclick="REMK_MOD_ZAEHLER.delMeter(\'' + m.id + '\')">Löschen</button>' +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_ZAEHLER.saveReading(\'' + m.id + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(m.name, body);
  }

  function saveReading(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var m = app.state.zaehler.find(function (x) { return x.id === id; });
    var v = parseFloat(document.getElementById("f_z_v").value);
    if (!m || isNaN(v)) return;
    var remEl = document.getElementById("f_z_rem");
    if (remEl) m.remindDays = parseInt(remEl.value, 10) || 0;
    var dt = document.getElementById("f_z_d").value || global.REMK_BRIDGE.todayIso(0);
    var st = calcStats(m);
    if (v !== st.latest || dt !== st.lastDate) {
      m.readings.push({ date: dt, value: v });
    }
    app.closeSheet(true);
    app.commit("Zählerstand gespeichert");
  }

  function openNewMeter() {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var body =
      '<div class="field"><label>Zählername</label><input class="input" id="f_zm_n" placeholder="z. B. Strom Hauptzähler, Wasser, Gas, PV, Tacho"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Einheit</label><input class="input" id="f_zm_u" value="kWh" placeholder="kWh, m³, km"></div>' +
        '<div class="field"><label>Startwert</label><input type="number" step="0.1" class="input" id="f_zm_v" value="0"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Preis/Einheit (€)</label><input type="number" step="0.01" class="input" id="f_zm_p" value="0.32"></div>' +
        '<div class="field"><label>Abschlag (€/Monat)</label><input type="number" step="0.01" class="input" id="f_zm_a" value="0"></div>' +
      '</div>' +
      '<div class="field"><label>Ablese-Erinnerung</label><select id="f_zm_rem">' + renderRemindOptions(30) + '</select></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_ZAEHLER.saveNewMeter()">Anlegen</button></div>';
    app.openSheet("Neuer Zähler", body);
  }

  function saveNewMeter() {
    var app = global.REMK_APP;
    var n = (document.getElementById("f_zm_n").value || "").trim();
    if (!n) { app.toast("Bitte Name eingeben."); return; }
    var remEl = document.getElementById("f_zm_rem");
    app.state.zaehler.push({
      id: global.REMK_BRIDGE.uid("z"),
      name: n,
      unit: (document.getElementById("f_zm_u").value || "kWh").trim(),
      pricePerUnit: parseFloat(document.getElementById("f_zm_p").value) || 0,
      monthlyAdvance: parseFloat(document.getElementById("f_zm_a").value) || 0,
      remindDays: remEl ? (parseInt(remEl.value, 10) || 0) : 30,
      readings: [{ date: global.REMK_BRIDGE.todayIso(0), value: parseFloat(document.getElementById("f_zm_v").value) || 0 }]
    });
    app.closeSheet(true);
    app.commit("Zähler angelegt");
  }

  function delMeter(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var list = app.state.zaehler || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.zaehler = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Zähler entfernt", function () {
      var arr = app.state.zaehler || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.zaehler = arr;
      app.commit("Zähler wiederhergestellt");
    });
  }

  global.REMK_MOD_ZAEHLER = {
    render: render, openReading: openReading, saveReading: saveReading,
    openNewMeter: openNewMeter, saveNewMeter: saveNewMeter, delMeter: delMeter,
    getNextReadingDue: getNextReadingDue, getDueMeters: getDueMeters
  };
})(window);
