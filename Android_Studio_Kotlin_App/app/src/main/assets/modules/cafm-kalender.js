/* ============================================================================
   RE:MK Modul: Anti-Chaos Familien- & CAFM-Kalender v41.7
   - 3-Wege-Umschalter: Monat (Split-View + Tages-Agenda) | Woche | Fristen
   - Manueller & automatischer Cloud-Sync (Supabase) + Android-Handy-Kalender
     (Export oder 2-Wege-Sync über nativen CalendarContract)
   - Lernende Termin-Kategorie-Chips, Schichtplan-Badges & .ics-Export
   ============================================================================ */
(function (global) {
  "use strict";

  var selectedDate = global.REMK_BRIDGE.todayIso(0);
  var filterPerson = "all";
  var hideRoutines = false;
  var viewMode = "month"; // "month" | "week" | "deadlines"
  var deadlineHorizon = 90; // 30 | 90 | 365
  var monthOffset = 0;
  var weekOffset = 0;
  var _nativeSyncBusy = false;

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function shiftBadge(state, dayIndex) {
    var admin = state.members.find(function (m) { return m.shiftPattern && m.shiftPattern.length; });
    if (!admin) return "";
    var len = admin.shiftPattern.length;
    var idx = ((dayIndex % len) + len) % len;
    var code = admin.shiftPattern[idx];
    var styles = {
      "F": "background:rgba(56,189,248,0.16);color:#38bdf8;",
      "S": "background:rgba(245,158,11,0.16);color:#f59e0b;",
      "N": "background:rgba(167,139,250,0.20);color:#a78bfa;",
      "Frei": "background:rgba(16,185,129,0.16);color:#10b981;"
    };
    return '<span class="w-shift" style="' + (styles[code] || "") + '">' + code + '</span>';
  }

  function getFilteredEvents(app) {
    var s = app.state, u = app.getActiveUser();
    return (s.kalender || []).filter(function (ev) {
      if (!global.REMK_BRIDGE.canUserSee(u, ev.visibility, ev.personIds, ev.createdBy)) return false;
      if (hideRoutines && ev.isRoutine) return false;
      if (filterPerson !== "all" && (ev.personIds || []).indexOf(filterPerson) < 0) return false;
      return true;
    });
  }

  function renderEventRow(app, ev) {
    var esc = global.REMK_BRIDGE.esc;
    var isDev = ev.source === "device";
    var barCls = isDev
      ? "emerald"
      : ((ev.category || "").toLowerCase().indexOf("wart") >= 0 || (ev.category || "").toLowerCase().indexOf("sport") >= 0
          ? "orange"
          : ((ev.category || "").toLowerCase().indexOf("vertr") >= 0 || (ev.category || "").toLowerCase().indexOf("finanz") >= 0 ? "emerald" : "cyan"));
    var subParts = [];
    if (isDev) subParts.push("📱 Handy-Kalender");
    else if (ev.category) subParts.push(ev.category);
    if (ev.comments && ev.comments.length) subParts.push(ev.comments[ev.comments.length - 1].text);
    return (
      '<div class="calm-row cal-event-row" onclick="REMK_MOD_KALENDER.openDetail(\'' + ev.id + '\')">' +
        '<span class="cal-accent-bar ' + barCls + '"></span>' +
        '<span class="cal-time-col">' + esc(ev.time || "Ganztägig") + '</span>' +
        '<div class="row-body">' +
          '<div class="row-title">' + esc(ev.title) + '</div>' +
          '<div class="row-sub">' + esc(subParts.join(" · ") || "Familie") + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildDotMap(app, visEvs) {
    var map = {};
    var u = app.getActiveUser();
    function addDot(iso, col) {
      if (!iso) return;
      var k = String(iso).slice(0, 10);
      if (!map[k]) map[k] = [];
      if (map[k].indexOf(col) < 0 && map[k].length < 3) map[k].push(col);
    }
    visEvs.forEach(function (ev) {
      var col = ev.source === "device" ? "#10b981" : (/wartung|cafm|prüf|tüv/i.test(ev.category || "") ? "#ff6b1a" : "#38bdf8");
      addDot(ev.date, col);
    });
    (app.state.aufgaben || []).forEach(function (t) {
      if (t.status !== "done" && t.dueAt && global.REMK_BRIDGE.canUserSee(u, t.visibility, t.assignees, t.createdBy)) {
        addDot(t.dueAt, "#ff6b1a");
      }
    });
    if (u.role === "admin" || u.role === "parent") {
      ((app.state.finanzen && app.state.finanzen.vertraege) || []).forEach(function (v) {
        if (v.cancelDeadline) addDot(v.cancelDeadline, "#10b981");
      });
    }
    return map;
  }

  function hasNativeCalBridge() {
    var b = global.RemkAndroidBridge;
    return !!(b && typeof b.syncHubCalendarEventsNative === "function" && typeof b.hasCalendarPermission === "function");
  }

  function buildNativeExportEvents(app) {
    var u = app.getActiveUser();
    var todayMs = new Date(global.REMK_BRIDGE.todayIso(-7) + "T00:00:00").getTime();
    var maxMs = new Date(global.REMK_BRIDGE.todayIso(180) + "T23:59:59").getTime();
    var out = [];
    (app.state.kalender || []).forEach(function (ev) {
      if (!ev || !ev.date || ev.source === "device") return;
      if (!global.REMK_BRIDGE.canUserSee(u, ev.visibility, ev.personIds, ev.createdBy)) return;
      var p = String(ev.date).split("-");
      if (p.length !== 3) return;
      var y = parseInt(p[0], 10), m = parseInt(p[1], 10) - 1, d = parseInt(p[2], 10);
      var allDay = !ev.time;
      var sMs, eMs;
      if (allDay) {
        sMs = Date.UTC(y, m, d, 0, 0, 0);
        eMs = sMs + 86400000;
      } else {
        var tp = String(ev.time).split(":");
        var hh = parseInt(tp[0], 10) || 9, mm = parseInt(tp[1], 10) || 0;
        sMs = new Date(y, m, d, hh, mm, 0).getTime();
        eMs = sMs + 3600000;
      }
      if (isNaN(sMs) || sMs < todayMs || sMs > maxMs) return;
      out.push({
        uid: "hub_" + ev.id,
        title: "RE:MK · " + (ev.title || "Termin"),
        description: "Kategorie: " + (ev.category || "Familie") + " (RE:MK HUB)",
        location: "",
        startMs: sMs,
        endMs: eMs,
        allDay: allDay
      });
    });
    return out;
  }

  function syncNativeCalendar(silent) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    if (!app || !hasNativeCalBridge()) {
      if (!silent && app) app.toast("Handy-Kalender-Sync ist nur in der Android-App verfügbar.");
      return { ok: false, noBridge: true };
    }
    if (_nativeSyncBusy) return { ok: false, busy: true };
    var b = global.RemkAndroidBridge;
    if (!b.hasCalendarPermission()) {
      if (!silent) {
        b.requestCalendarPermission();
        app.toast("Bitte Kalender-Zugriff erlauben und danach erneut tippen.");
      }
      return { ok: false, needPermission: true };
    }
    _nativeSyncBusy = true;
    try {
      var cfg = app.state.syncConfig || {};
      var dir = cfg.calSyncDirection || "export";
      var exported = 0, imported = 0;

      var expPayload = buildNativeExportEvents(app);
      var expRes = JSON.parse(b.syncHubCalendarEventsNative(JSON.stringify(expPayload)) || "{}");
      if (expRes && expRes.ok) exported = expRes.syncedCount || 0;

      if (dir === "two_way" && typeof b.readDeviceCalendarEventsNative === "function") {
        var startMs = new Date(B.todayIso(-7) + "T00:00:00").getTime();
        var endMs = new Date(B.todayIso(90) + "T23:59:59").getTime();
        var impRes = JSON.parse(b.readDeviceCalendarEventsNative(startMs, endMs) || "{}");
        if (impRes && impRes.ok && Array.isArray(impRes.events)) {
          var u = app.getActiveUser();
          var kept = (app.state.kalender || []).filter(function (x) { return x && x.source !== "device"; });
          impRes.events.forEach(function (de) {
            if (!de || !de.title || !de.date) return;
            kept.push({
              id: de.extId || B.uid("dev"),
              source: "device",
              title: de.title,
              date: de.date,
              time: de.allDay ? "" : (de.time || ""),
              category: "Handy-Kalender",
              visibility: "private",
              personIds: [u.id],
              createdBy: u.id,
              isRoutine: false,
              comments: de.location ? [{ author: "Ort", text: de.location, ts: "Gerät" }] : []
            });
            imported++;
          });
          app.state.kalender = kept;
        }
      }

      app.state.syncConfig.calLastSyncAt = B.nowIso();
      B.saveState(app.state);
      app.render();
      if (!silent) {
        var msg = dir === "two_way"
          ? ("Kalender abgeglichen: " + exported + " exportiert, " + imported + " vom Handy geladen")
          : ("Handy-Kalender aktualisiert (" + exported + " Termine)");
        app.toast(msg);
      }
      return { ok: true, exported: exported, imported: imported };
    } catch (e) {
      if (!silent && app) app.toast("Kalender-Sync Fehler");
      return { ok: false };
    } finally {
      _nativeSyncBusy = false;
    }
  }

  function clearNativeCalendar() {
    var app = global.REMK_APP;
    if (!hasNativeCalBridge() || typeof global.RemkAndroidBridge.clearHubCalendarEventsNative !== "function") return;
    try {
      var res = JSON.parse(global.RemkAndroidBridge.clearHubCalendarEventsNative() || "{}");
      app.state.kalender = (app.state.kalender || []).filter(function (x) { return x && x.source !== "device"; });
      app.commit("Entfernt (" + (res.deletedCount || 0) + " Termine vom Handy)");
      openSyncSheet(true);
    } catch (e) {}
  }

  async function syncAllNow() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    if (!app) return;
    var msgs = [];
    if (B.isCloudConnected(app.state)) {
      app.toast("Synchronisiere Kalender & Familie…");
      await B.syncWithCloud(app.state, "push");
      var pullR = await B.syncWithCloud(app.state, "pull");
      if (pullR && pullR.ok) msgs.push("EU-Cloud aktuell");
    }
    var cfg = app.state.syncConfig || {};
    if (hasNativeCalBridge() && (cfg.calAutoSync || global.RemkAndroidBridge.hasCalendarPermission())) {
      var nr = syncNativeCalendar(true);
      if (nr && nr.ok) msgs.push("Handy: " + nr.exported + "↑" + (cfg.calSyncDirection === "two_way" ? (" / " + nr.imported + "↓") : ""));
    }
    app.render();
    app.toast(msgs.length ? ("✓ " + msgs.join(" · ")) : "Lokal aktuell (Cloud nicht angemeldet)");
  }

  function openSyncSheet(replace) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var cfg = app.state.syncConfig || {};
    var cloudOn = B.isCloudConnected(app.state);
    var cloudAuto = cfg.cloudAutoSync !== false;
    var cloudInt = parseInt(cfg.cloudSyncIntervalSec || 45, 10) || 45;
    var hasNative = hasNativeCalBridge();
    var hasPerm = hasNative ? global.RemkAndroidBridge.hasCalendarPermission() : false;
    var calAuto = !!cfg.calAutoSync;
    var calDir = cfg.calSyncDirection || "export";
    var lastCloud = cfg.lastSyncAt ? String(cfg.lastSyncAt).replace("T", " ").slice(0, 16) : "—";
    var lastCal = cfg.calLastSyncAt ? String(cfg.calLastSyncAt).replace("T", " ").slice(0, 16) : "—";

    var body =
      '<div class="calm-card" style="padding:12px 14px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<strong style="font-size:0.9rem;">☁️ Familien-Cloud (Supabase)</strong>' +
          '<span class="tag ' + (cloudOn ? "emerald" : "") + '">' + (cloudOn ? "Verbunden" : "Offline") + '</span>' +
        '</div>' +
        '<div style="font-size:0.76rem;color:var(--text-2);margin-bottom:10px;">Letzter Abgleich: ' + esc(lastCloud) + '</div>' +
        '<div class="calm-row" style="padding:8px 0;" onclick="REMK_MOD_KALENDER.toggleCloudAutoSync()">' +
          '<div class="row-body"><div class="row-title">Auto-Sync im Hintergrund</div><div class="row-sub">Gleicht Kalender, Aufgaben &amp; Einkauf automatisch ab</div></div>' +
          '<span class="tag ' + (cloudAuto ? "emerald" : "") + '">' + (cloudAuto ? "AN" : "AUS") + '</span>' +
        '</div>' +
        '<div class="field" style="margin-top:8px;"><label>Auto-Sync Intervall</label><select id="cal_sync_int" onchange="REMK_MOD_KALENDER.setCloudSyncInterval(this.value)">' +
          '<option value="30" ' + (cloudInt === 30 ? "selected" : "") + '>Alle 30 Sekunden</option>' +
          '<option value="60" ' + (cloudInt === 60 ? "selected" : "") + '>Jede Minute</option>' +
          '<option value="300" ' + (cloudInt === 300 ? "selected" : "") + '>Alle 5 Minuten</option>' +
          '<option value="0" ' + (!cloudAuto || cloudInt === 0 ? "selected" : "") + '>Nur manuell</option>' +
        '</select></div>' +
        '<button type="button" class="btn cyan sm" style="width:100%;" onclick="REMK_MOD_KALENDER.syncAllNow()">↻ Jetzt sofort mit Familie synchronisieren</button>' +
      '</div>' +
      '<div class="calm-card" style="padding:12px 14px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<strong style="font-size:0.9rem;">📱 Android- / Google-Kalender</strong>' +
          '<span class="tag ' + (hasPerm ? "emerald" : (hasNative ? "orange" : "")) + '">' + (hasNative ? (hasPerm ? "Berechtigt" : "Freigabe nötig") : "Nur APK") + '</span>' +
        '</div>' +
        '<div style="font-size:0.76rem;color:var(--text-2);margin-bottom:10px;">Letzter Geräte-Sync: ' + esc(lastCal) + '</div>' +
        (hasNative
          ? ((!hasPerm ? '<button type="button" class="btn primary sm" style="width:100%;margin-bottom:10px;" onclick="REMK_MOD_KALENDER.requestNativePermission()">Kalender-Zugriff erlauben</button>' : '') +
            '<div class="calm-row" style="padding:8px 0;" onclick="REMK_MOD_KALENDER.toggleNativeAutoSync()">' +
              '<div class="row-body"><div class="row-title">Auto-Sync mit Handy-Kalender</div><div class="row-sub">Synchronisiert automatisch bei neuen/geänderten Terminen &amp; beim Öffnen</div></div>' +
              '<span class="tag ' + (calAuto ? "emerald" : "") + '">' + (calAuto ? "AN" : "AUS") + '</span>' +
            '</div>' +
            '<div class="field" style="margin-top:8px;"><label>Sync-Richtung</label><select id="cal_native_dir" onchange="REMK_MOD_KALENDER.setNativeDirection(this.value)">' +
              '<option value="export" ' + (calDir === "export" ? "selected" : "") + '>HUB → Handy-Kalender (Export)</option>' +
              '<option value="two_way" ' + (calDir === "two_way" ? "selected" : "") + '>2-Wege (HUB ↔ Handy lesen &amp; schreiben)</option>' +
            '</select></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="btn primary sm" style="flex:1;" onclick="REMK_MOD_KALENDER.syncNativeCalendar(false)">↻ Handy-Kalender abgleichen</button>' +
              '<button type="button" class="btn sm danger" onclick="REMK_MOD_KALENDER.clearNativeCalendar()">Trennen</button>' +
            '</div>')
          : '<div style="font-size:0.78rem;color:var(--text-muted);">Im Browser kannst du einzelne Termine über <em>.ics Export</em> in deinen Kalender übernehmen.</div>') +
      '</div>';

    app.openSheet("Kalender-Sync & Auto-Sync", body, { lockBackdrop: false, confirmDirty: false, replace: !!replace });
  }

  function requestNativePermission() {
    if (hasNativeCalBridge()) {
      global.RemkAndroidBridge.requestCalendarPermission();
      global.REMK_APP.toast("Bitte im Android-Dialog „Zulassen“ tippen.");
      setTimeout(function () { openSyncSheet(true); }, 1800);
    }
  }

  function toggleCloudAutoSync() {
    var app = global.REMK_APP;
    app.state.syncConfig.cloudAutoSync = !(app.state.syncConfig.cloudAutoSync !== false);
    if (app.state.syncConfig.cloudAutoSync && !(app.state.syncConfig.cloudSyncIntervalSec > 0)) {
      app.state.syncConfig.cloudSyncIntervalSec = 45;
    }
    global.REMK_BRIDGE.saveState(app.state);
    if (app.applyCloudAutoSyncTimer) app.applyCloudAutoSyncTimer();
    openSyncSheet(true);
  }

  function setCloudSyncInterval(val) {
    var app = global.REMK_APP;
    var sec = parseInt(val, 10) || 0;
    app.state.syncConfig.cloudSyncIntervalSec = sec;
    app.state.syncConfig.cloudAutoSync = sec > 0;
    global.REMK_BRIDGE.saveState(app.state);
    if (app.applyCloudAutoSyncTimer) app.applyCloudAutoSyncTimer();
    app.toast(sec > 0 ? ("Auto-Sync: alle " + sec + " Sek.") : "Auto-Sync auf Manuell gestellt");
  }

  function toggleNativeAutoSync() {
    var app = global.REMK_APP;
    if (hasNativeCalBridge() && !global.RemkAndroidBridge.hasCalendarPermission()) {
      requestNativePermission();
      return;
    }
    app.state.syncConfig.calAutoSync = !app.state.syncConfig.calAutoSync;
    global.REMK_BRIDGE.saveState(app.state);
    if (app.state.syncConfig.calAutoSync) syncNativeCalendar(false);
    openSyncSheet(true);
  }

  function setNativeDirection(dir) {
    var app = global.REMK_APP;
    app.state.syncConfig.calSyncDirection = (dir === "two_way") ? "two_way" : "export";
    global.REMK_BRIDGE.saveState(app.state);
    if (app.state.syncConfig.calAutoSync) syncNativeCalendar(false);
    else app.toast("Richtung gespeichert");
  }

  function renderFilterBar(app) {
    var esc = global.REMK_BRIDGE.esc, s = app.state;
    var cfg = s.syncConfig || {};
    return '<div class="h-strip">' +
      '<button class="pill-btn ' + (filterPerson === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setPerson(\'all\')">Alle</button>' +
      s.members.map(function (m) {
        return '<button class="pill-btn ' + (filterPerson === m.id ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setPerson(\'' + m.id + '\')"><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</button>';
      }).join("") +
      '<button class="pill-btn ' + (hideRoutines ? "active" : "") + '" onclick="REMK_MOD_KALENDER.toggleRoutines()">Fokus</button>' +
    '</div>';
  }

  function dayOffsetFromToday(iso) {
    var B = global.REMK_BRIDGE;
    var t0 = new Date(B.todayIso(0) + "T12:00:00");
    var t1 = new Date(String(iso || B.todayIso(0)).slice(0, 10) + "T12:00:00");
    return Math.round((t1 - t0) / 86400000);
  }
  function addDaysToIso(iso, deltaDays) {
    var d = new Date(String(iso || global.REMK_BRIDGE.todayIso(0)).slice(0, 10) + "T12:00:00");
    d.setDate(d.getDate() + deltaDays);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function quickMoveEvent(id, mode) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev || ev.source === "device") return;
    var target = mode === "today" ? B.todayIso(0) : (mode === "plus1" ? addDaysToIso(ev.date, 1) : addDaysToIso(ev.date, 7));
    ev.date = target;
    selectedDate = target;
    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) setTimeout(function () { syncNativeCalendar(true); }, 350);
    app.commit("Termin verschoben auf " + target.slice(8, 10) + "." + target.slice(5, 7) + ".");
  }
  function quickMoveTask(id, mode) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var t = (app.state.aufgaben || []).find(function (x) { return x.id === id; });
    if (!t) return;
    var baseDate = (t.dueAt && /^\d{4}-\d{2}-\d{2}$/.test(t.dueAt)) ? t.dueAt : B.todayIso(0);
    var target = mode === "today" ? B.todayIso(0) : (mode === "plus1" ? addDaysToIso(baseDate, 1) : addDaysToIso(baseDate, 7));
    t.dueAt = target; t.updatedAt = B.nowIso(); selectedDate = target;
    app.commit("Aufgabe verschoben auf " + target.slice(8, 10) + "." + target.slice(5, 7) + ".");
  }
  function openQuickSlot(timeStr) { openForm("", timeStr); }
  function renderDayAgendaCard(app, visEvs) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var dayList = visEvs.filter(function (e) { return e.date === selectedDate; }).sort(function (a, b) { return (a.time || "").localeCompare(b.time || ""); });
    var dayTasks = (global.REMK_MOD_AUFGABEN ? global.REMK_MOD_AUFGABEN.getVisibleTasks(app) : (app.state.aufgaben || [])).filter(function (t) {
      if (!t || t.status === "missed") return false;
      if (String(t.dueAt || "").slice(0, 10) !== selectedDate) return false;
      if (filterPerson !== "all" && (t.assignees || []).indexOf(filterPerson) < 0) return false;
      return true;
    });
    var shiftHtml = shiftBadge(app.state, dayOffsetFromToday(selectedDate));
    var syncStatusBtn = hasNativeCalBridge() ? '<button type="button" class="pill-btn" style="min-height:28px;padding:3px 9px;font-size:0.72rem;" onclick="REMK_MOD_KALENDER.openSyncSheet()">↻ Handy-Sync</button>' : '';
    var slotBar = '<div class="cal-quick-slots"><span style="font-size:0.7rem;color:var(--text-muted);font-weight:700;">1-Tap:</span>' +
      ['09:00', '12:00', '15:00', '18:00'].map(function (tm) { return '<button type="button" class="cal-slot-chip" onclick="REMK_MOD_KALENDER.openQuickSlot(\'' + tm + '\')">+ ' + tm + '</button>'; }).join("") +
      '<button type="button" class="cal-slot-chip accent" onclick="REMK_MOD_KALENDER.openForm()">+ Termin</button></div>';
    var evRows = dayList.map(function (ev) {
      var isDev = ev.source === "device";
      var movePills = !isDev ? '<div class="cal-move-row" onclick="event.stopPropagation();">' +
        '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'today\')">Heute</button>' +
        '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus1\')">+1 T</button>' +
        '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus7\')">+1 W</button></div>' : '';
      return '<div class="cal-agenda-item">' + renderEventRow(app, ev) + movePills + '</div>';
    }).join("");
    var taskRows = dayTasks.map(function (t) {
      var done = t.status === "done", rev = t.status === "pending_review", checkCls = done ? "done" : (rev ? "review" : "");
      return '<div class="cal-agenda-item"><div class="calm-row ' + (done ? "done" : "") + '" onclick="REMK_MOD_AUFGABEN.openDetail(\'' + t.id + '\')">' +
        '<button type="button" class="check-btn ' + checkCls + '" onclick="event.stopPropagation();REMK_MOD_AUFGABEN.toggle(\'' + t.id + '\')">' + (done ? "✓" : (rev ? "…" : "")) + '</button>' +
        '<div class="row-body"><div class="row-title">' + esc(t.title) + '</div><div class="row-sub">Aufgabe' + (rev ? ' · Zur Prüfung' : '') + '</div></div>' +
        '<div class="row-right"><span class="tag ' + (done ? "emerald" : "orange") + '">' + (done ? "Erledigt" : "Fällig") + '</span></div></div>' +
        (!done ? '<div class="cal-move-row" onclick="event.stopPropagation();">' +
          '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveTask(\'' + t.id + '\',\'today\')">Heute</button>' +
          '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveTask(\'' + t.id + '\',\'plus1\')">+1 T</button>' +
          '<button type="button" class="cal-mini-mv" onclick="REMK_MOD_KALENDER.quickMoveTask(\'' + t.id + '\',\'plus7\')">+1 W</button></div>' : '') +
      '</div>';
    }).join("");
    var combined = (evRows + taskRows) || '<div class="empty-state">Keine Termine oder Aufgaben am ' + selectedDate.slice(8, 10) + '.' + selectedDate.slice(5, 7) + '.</div>';
    return '<div class="sec-head" style="align-items:center;"><span class="sec-title" style="display:inline-flex;align-items:center;gap:6px;">Agenda · ' + selectedDate.slice(8, 10) + '.' + selectedDate.slice(5, 7) + '.' + selectedDate.slice(0, 4) + ' ' + shiftHtml + '</span>' + syncStatusBtn + '</div>' +
      slotBar + '<div class="calm-card">' + combined + '</div>';
  }

  function renderMonthSplit(app, visEvs) {
    var esc = global.REMK_BRIDGE.esc;
    var now = new Date();
    var base = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    var year = base.getFullYear(), month = base.getMonth();
    var monthLabel = base.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    var firstWeekday = (base.getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var todayIso = global.REMK_BRIDGE.todayIso(0);
    var dots = buildDotMap(app, visEvs);

    var cells = "";
    for (var b = 0; b < firstWeekday; b++) cells += '<div class="cal-cell empty"></div>';
    for (var day = 1; day <= daysInMonth; day++) {
      var iso = year + "-" + pad2(month + 1) + "-" + pad2(day);
      var dDots = (dots[iso] || []).map(function (c) {
        return '<span class="cal-dot" style="background:' + c + '"></span>';
      }).join("");
      var cls = "cal-cell" + (iso === selectedDate ? " selected" : "") + (iso === todayIso ? " today" : "");
      cells += '<button type="button" class="' + cls + '" onclick="REMK_MOD_KALENDER.selectDate(\'' + iso + '\')">' +
        '<span>' + day + '</span><div class="cal-dots">' + dDots + '</div></button>';
    }

    var legend = '<div class="cal-legend">' +
      '<span><i style="background:#38bdf8;"></i>Familie</span>' +
      '<span><i style="background:#ff6b1a;"></i>Wartung/CAFM</span>' +
      '<span><i style="background:#10b981;"></i>Verträge / Handy</span>' +
    '</div>';

    return '<div class="calm-card cal-month-card">' +
      '<div class="cal-month-nav">' +
        '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftMonth(-1)">‹</button>' +
        '<strong>' + esc(monthLabel) + '</strong>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.jumpToday()">Heute</button>' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftMonth(1)">›</button>' +
        '</div>' +
      '</div>' +
      '<div class="cal-weekdays"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      legend +
    '</div>' + renderDayAgendaCard(app, visEvs);
  }

  function renderWeekView(app, visEvs) {
    var s = app.state;
    var wdNames = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    var strip = "";
    var startOffset = weekOffset * 7;
    var firstIso = global.REMK_BRIDGE.todayIso(startOffset);
    var lastIso = global.REMK_BRIDGE.todayIso(startOffset + 6);
    for (var i = 0; i < 7; i++) {
      var off = startOffset + i;
      var iso = global.REMK_BRIDGE.todayIso(off);
      var dObj = new Date(iso + "T12:00:00");
      var dayEvs = visEvs.filter(function (e) { return e.date === iso; });
      var dots = dayEvs.slice(0, 4).map(function (ev) {
        var fp = s.members.find(function (m) { return m.id === (ev.personIds && ev.personIds[0]); });
        return '<span class="dot" style="width:5px;height:5px;background:' + (fp ? fp.color : "#38bdf8") + ';"></span>';
      }).join("");
      strip +=
        '<div class="w-day ' + (selectedDate === iso ? "active" : "") + '" onclick="REMK_MOD_KALENDER.selectDate(\'' + iso + '\')">' +
          '<div class="w-dn">' + wdNames[dObj.getDay()] + '</div>' +
          '<div class="w-num">' + iso.slice(8, 10) + '</div>' +
          shiftBadge(s, off) +
          '<div class="w-dots">' + dots + '</div>' +
        '</div>';
    }
    var weekNav =
      '<div class="cal-month-nav" style="margin-bottom:8px;">' +
        '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftWeek(-1)">‹ Woche</button>' +
        '<strong style="font-size:0.82rem;">' + firstIso.slice(8, 10) + '.' + firstIso.slice(5, 7) + '. – ' + lastIso.slice(8, 10) + '.' + lastIso.slice(5, 7) + '.</strong>' +
        '<div style="display:flex;gap:6px;">' +
          (weekOffset !== 0 ? '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.jumpToday()">Heute</button>' : '') +
          '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftWeek(1)">Woche ›</button>' +
        '</div>' +
      '</div>';
    return weekNav + '<div class="week-strip">' + strip + '</div>' + renderDayAgendaCard(app, visEvs);
  }

  function renderDeadlines(app) {
    var esc = global.REMK_BRIDGE.esc, u = app.getActiveUser();
    var today = new Date(global.REMK_BRIDGE.todayIso(0) + "T00:00:00");
    var items = [];

    function pushItem(dateIso, title, sub, colClass, onclickFn) {
      if (!dateIso) return;
      var dStr = String(dateIso).slice(0, 10);
      var dObj = new Date(dStr + "T00:00:00");
      if (isNaN(dObj.getTime())) return;
      var diff = Math.ceil((dObj - today) / 86400000);
      if (diff < -14 || diff > deadlineHorizon) return;
      items.push({ diff: diff, date: dStr, title: title, sub: sub, col: colClass, fn: onclickFn });
    }

    (app.state.aufgaben || []).forEach(function (t) {
      if (t.status !== "done" && t.dueAt && global.REMK_BRIDGE.canUserSee(u, t.visibility, t.assignees, t.createdBy)) {
        pushItem(t.dueAt, t.title, "Aufgabe / Wartung", "orange", "REMK_MOD_AUFGABEN.openDetail('" + t.id + "')");
      }
    });
    if (u.role === "admin" || u.role === "parent") {
      ((app.state.finanzen && app.state.finanzen.vertraege) || []).forEach(function (v) {
        pushItem(v.cancelDeadline, v.title, "Kündigungsfrist · " + v.monthlyEur + " €/M", "emerald", "REMK_MOD_FINANZEN.openContractForm('" + v.id + "')");
      });
      (app.state.objekte || []).forEach(function (o) {
        if (o.warrantyUntil) pushItem(o.warrantyUntil, o.name, "Garantieende", "cyan", "REMK_MOD_OBJEKTE.openDetail('" + o.id + "')");
      });
    }
    (app.state.kalender || []).forEach(function (ev) {
      if (global.REMK_BRIDGE.canUserSee(u, ev.visibility, ev.personIds, ev.createdBy) && !ev.isRoutine) {
        pushItem(ev.date, ev.title, (ev.category || "Termin") + (ev.time ? " · " + ev.time : ""), "cyan", "REMK_MOD_KALENDER.openDetail('" + ev.id + "')");
      }
    });

    items.sort(function (a, b) { return a.diff - b.diff; });

    var horizonBar = '<div class="h-strip">' + [30, 90, 365].map(function (d) {
      return '<button type="button" class="pill-btn ' + (deadlineHorizon === d ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setHorizon(' + d + ')">Nächste ' + d + ' Tage</button>';
    }).join("") + '</div>';

    var rows = items.map(function (it) {
      var dayLabel = it.diff < 0 ? (Math.abs(it.diff) + " T. überfällig") : (it.diff === 0 ? "Heute" : "in " + it.diff + " T.");
      var tagCls = it.diff <= 7 ? "orange" : it.col;
      return '<div class="calm-row" onclick="' + it.fn + '">' +
        '<div class="row-body"><div class="row-title">' + esc(it.title) + '</div><div class="row-sub">' + esc(it.date) + ' · ' + esc(it.sub) + '</div></div>' +
        '<div class="row-right"><span class="tag ' + tagCls + '">' + dayLabel + '</span></div>' +
      '</div>';
    }).join("");

    return horizonBar + '<div class="calm-card">' + (rows || '<div class="empty-state">Keine Fristen oder Termine in den nächsten ' + deadlineHorizon + ' Tagen.</div>') + '</div>';
  }

  function render(app) {
    var modeSwitcher =
      '<div class="seg-tabs cols-3">' +
        '<button type="button" class="seg-tab ' + (viewMode === "month" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'month\')">Monat</button>' +
        '<button type="button" class="seg-tab ' + (viewMode === "week" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'week\')">Woche</button>' +
        '<button type="button" class="seg-tab ' + (viewMode === "deadlines" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'deadlines\')">Fristen</button>' +
      '</div>';

    if (viewMode === "deadlines") {
      return modeSwitcher + renderDeadlines(app);
    }
    var visEvs = getFilteredEvents(app);
    var filterBar = renderFilterBar(app);
    if (viewMode === "week") {
      return modeSwitcher + filterBar + renderWeekView(app, visEvs);
    }
    return modeSwitcher + filterBar + renderMonthSplit(app, visEvs);
  }

  function openDetail(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var ev = app.state.kalender.find(function (x) { return x.id === id; });
    if (!ev) return;
    var isDev = ev.source === "device";
    var names = (ev.personIds || []).map(function (pid) {
      var m = app.state.members.find(function (x) { return x.id === pid; });
      return m ? m.name : "";
    }).filter(Boolean).join(", ");
    var comms = (ev.comments || []).map(function (c) {
      return '<div style="padding:8px 10px;border-radius:10px;background:var(--surface-2);font-size:0.8rem;margin-bottom:6px;"><strong>' + esc(c.author) + ':</strong> ' + esc(c.text) + ' <span style="color:var(--text-muted);font-size:0.7rem;">(' + esc(c.ts) + ')</span></div>';
    }).join("");

    var body =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<span class="tag orange">' + esc(ev.date) + ' · ' + esc(ev.time || "Ganztägig") + '</span>' +
        '<span class="tag">' + esc(ev.category || "Termin") + '</span>' +
        '<span class="tag">' + B.labelOf("vis", ev.visibility) + '</span>' +
        (isDev ? '<span class="tag emerald">📱 Vom Handy-Kalender</span>' : '') +
      '</div>' +
      '<div style="font-size:0.84rem;color:var(--text-2);margin-bottom:12px;"><strong>Personen:</strong> ' + esc(names) + '</div>' +
      '<div class="sec-title" style="margin-bottom:6px;">Absprachen am Termin</div>' +
      (comms || '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px;">Noch keine Notizen.</div>') +
      (!isDev
        ? '<div style="display:flex;gap:6px;margin-top:8px;"><input class="input" id="f_ev_new_comm" placeholder="Notiz (z. B. Wer holt ab?)"><button class="btn primary sm" onclick="REMK_MOD_KALENDER.saveComment(\'' + ev.id + '\')">Senden</button></div>'
        : '<div style="font-size:0.76rem;color:var(--text-muted);margin-top:8px;">Dieser Termin stammt direkt aus deinem Android-/Google-Kalender.</div>') +
      (!isDev ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 4px;">' +
        '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'today\');REMK_APP.closeSheet(true);">→ Heute</button>' +
        '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus1\');REMK_APP.closeSheet(true);">→ +1 Tag</button>' +
        '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus7\');REMK_APP.closeSheet(true);">→ +1 Woche</button>' +
      '</div>' : '') +
      '<div class="action-bar">' +
        '<div style="display:flex;gap:6px;">' +
          (!isDev ? '<button class="btn sm" onclick="REMK_MOD_KALENDER.openForm(\'' + ev.id + '\')">Bearbeiten</button>' : '') +
          (!isDev ? '<button class="btn sm danger" onclick="REMK_MOD_KALENDER.remove(\'' + ev.id + '\')">Löschen</button>' : '') +
        '</div>' +
        '<button class="btn sm cyan" onclick="REMK_MOD_KALENDER.exportIcs(\'' + ev.id + '\')">.ics Export</button>' +
      '</div>';

    app.openSheet(ev.title, body, { lockBackdrop: false, confirmDirty: false, replace: !!arguments[1], onRestore: function () { openDetail(id, true); } });
  }

  function saveComment(id) {
    var app = global.REMK_APP;
    var inp = document.getElementById("f_ev_new_comm");
    var txt = (inp && inp.value || "").trim();
    if (!txt) return;
    var ev = app.state.kalender.find(function (x) { return x.id === id; });
    if (!ev) return;
    ev.comments = ev.comments || [];
    ev.comments.push({ author: app.getActiveUser().name, text: txt, ts: new Date().toTimeString().slice(0, 5) });
    app.commit("Notiz gespeichert");
    openDetail(id, true);
  }

  function openForm(editId, presetTime) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var ev = editId ? app.state.kalender.find(function (x) { return x.id === editId; }) : null;
    var pIds = ev ? (ev.personIds || []) : [app.getActiveUser().id];
    var pBoxes = app.state.members.map(function (m) {
      return '<label class="pill-btn" style="cursor:pointer;"><input type="checkbox" name="ev_p" value="' + m.id + '" ' + (pIds.indexOf(m.id) >= 0 ? "checked" : "") + '><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</label>';
    }).join("");

    var body =
      '<div class="field"><label>Titel</label><input class="input" id="f_ev_title" value="' + esc(ev ? ev.title : "") + '" placeholder="z. B. Kinderarzt, Training, TÜV"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_ev_date" value="' + esc(ev ? ev.date : selectedDate) + '"></div>' +
        '<div class="field"><label>Uhrzeit</label><input type="time" class="input" id="f_ev_time" value="' + esc(ev ? ev.time : (presetTime || "16:00")) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Kategorie</label>' +
        B.renderTermPicker(app.state, "calCat", "f_ev_cat", ev ? (ev.category || "Termin") : "Termin", "Kategorie wählen oder neu tippen…") +
      '</div>' +
      '<div class="field"><label>Sichtbarkeit</label><select id="f_ev_vis">' +
        '<option value="family" ' + (!ev || ev.visibility === "family" ? "selected" : "") + '>Familie</option>' +
        '<option value="parents" ' + (ev && ev.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option>' +
        '<option value="private" ' + (ev && ev.visibility === "private" ? "selected" : "") + '>Nur ich (Privat)</option>' +
        '<option value="extended" ' + (ev && ev.visibility === "extended" ? "selected" : "") + '>Großfamilie (Oma &amp; Opa)</option>' +
      '</select></div>' +
      '<div class="field"><label>Personen</label><div class="h-strip" style="margin-bottom:4px;">' + pBoxes + '</div></div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;"><input type="checkbox" id="f_ev_rout" ' + (ev && ev.isRoutine ? "checked" : "") + '> Als Alltags-Routine markieren</label>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_KALENDER.saveForm(\'' + (editId || "") + '\')">Speichern</button></div>';

    app.openSheet(ev ? "Termin bearbeiten" : "Neuer Termin", body);
  }

  function saveForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_ev_title").value || "").trim();
    if (!title) { app.toast("Bitte Titel eingeben."); return; }
    var pIds = Array.from(document.querySelectorAll('input[name="ev_p"]:checked')).map(function (e) { return e.value; });
    if (!pIds.length) pIds = [app.getActiveUser().id];
    var dt = document.getElementById("f_ev_date").value || selectedDate;
    var cat = B.learnTerm(app.state, "calCat", document.getElementById("f_ev_cat").value) || "Termin";
    var data = {
      title: title, date: dt, time: document.getElementById("f_ev_time").value || "09:00",
      category: cat,
      visibility: document.getElementById("f_ev_vis").value,
      personIds: pIds, isRoutine: document.getElementById("f_ev_rout").checked,
      createdBy: app.getActiveUser().id
    };
    if (editId) {
      var ex = app.state.kalender.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
      app.closeSheet(true);
      app.commit("Termin aktualisiert");
    } else {
      app.state.kalender.push(Object.assign({ id: B.uid("ev"), comments: [] }, data));
      selectedDate = dt;
      app.closeSheet(true);
      app.commit("Termin erstellt");
    }
    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) {
      setTimeout(function () { syncNativeCalendar(true); }, 350);
    }
  }

  function remove(id) {
    var app = global.REMK_APP;
    app.state.kalender = app.state.kalender.filter(function (x) { return x.id !== id; });
    app.closeSheet(true);
    app.commit("Termin gelöscht");
    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) {
      setTimeout(function () { syncNativeCalendar(true); }, 350);
    }
  }

  function exportIcs(id) {
    var app = global.REMK_APP;
    var ev = app.state.kalender.find(function (x) { return x.id === id; });
    if (!ev) return;
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//REMK//HUB//DE", "BEGIN:VEVENT",
      "UID:" + ev.id + "@remk.eu",
      "DTSTART:" + ev.date.replace(/-/g, "") + "T" + (ev.time || "09:00").replace(":", "") + "00",
      "SUMMARY:" + ev.title, "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "REMK_" + ev.date + ".ics";
    a.click();
    app.toast(".ics-Datei erstellt");
  }

  global.REMK_MOD_KALENDER = {
    render: render, renderEventRow: renderEventRow,
    selectDate: function (d) { selectedDate = d; global.REMK_APP.render(); },
    setPerson: function (p) { filterPerson = p; global.REMK_APP.render(); },
    toggleRoutines: function () { hideRoutines = !hideRoutines; global.REMK_APP.render(); },
    toggleFocus: function () { hideRoutines = !hideRoutines; global.REMK_APP.render(); },
    isFocus: function () { return !!hideRoutines; },
    setView: function (v) { viewMode = v; global.REMK_APP.render(); },
    setHorizon: function (d) { deadlineHorizon = d; global.REMK_APP.render(); },
    shiftMonth: function (delta) { monthOffset += delta; global.REMK_APP.render(); },
    shiftWeek: function (delta) { weekOffset += delta; global.REMK_APP.render(); },
    jumpToday: function () { monthOffset = 0; weekOffset = 0; selectedDate = global.REMK_BRIDGE.todayIso(0); global.REMK_APP.render(); },
    openDetail: openDetail, saveComment: saveComment, openForm: openForm, openQuickSlot: openQuickSlot, quickMoveEvent: quickMoveEvent, quickMoveTask: quickMoveTask, saveForm: saveForm, remove: remove, exportIcs: exportIcs,
    openSyncSheet: openSyncSheet, syncAllNow: syncAllNow, syncNativeCalendar: syncNativeCalendar, clearNativeCalendar: clearNativeCalendar,
    requestNativePermission: requestNativePermission, toggleCloudAutoSync: toggleCloudAutoSync, setCloudSyncInterval: setCloudSyncInterval,
    toggleNativeAutoSync: toggleNativeAutoSync, setNativeDirection: setNativeDirection
  };
})(window);
