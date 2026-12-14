/* ============================================================================
   RE:MK Modul: Kalender v2 (v42.5)
   - Standard-Ansicht "Agenda" (Heute, Morgen, Diese Woche, Nächste Woche, Später) + Monat + Fristen
   - Termin-RSVP für 1 oder mehrere Personen (Zusagen / Vielleicht / Absagen + Grund)
   - Volle Bearbeitbarkeit für RE:MK-Termine & schreibbare Handy-Kalender-Termine
   - Echte Android-Kalender-Quellenwahl, Originalfarben, Endzeiten & Mehrtages-Spannen
   - Fester Schichtplan-Anker (verschiebt sich nachts nicht mehr!)
   - Automatische Einblendung persönlicher Reminder & Countdowns
   ============================================================================ */
(function (global) {
  "use strict";

  var viewMode = "agenda";         // agenda | month | deadlines
  var sourceFilter = "all";        // all | family | device | school | rsvp
  var activeLayerId = "all";       // all | layer_* | fcal_*
  var _autoSyncHookedV437 = false;
  var _lastAutoSyncMs = 0;
  var filterPerson = "all";
  var hideRoutines = false;
  var selectedDate = global.REMK_BRIDGE ? global.REMK_BRIDGE.todayIso(0) : "";
  var monthOffset = 0;
  var deadlineHorizon = 90;
  var _nativeSyncBusy = false;

  var WD_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  var MON_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function parseIsoDate(iso) {
    var s = String(iso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    return new Date(s + "T12:00:00");
  }

  function diffDays(isoA, isoB) {
    var a = parseIsoDate(isoA), b = parseIsoDate(isoB);
    if (!a || !b) return 0;
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  function addDaysToIso(iso, deltaDays) {
    var d = parseIsoDate(iso) || new Date();
    d.setDate(d.getDate() + deltaDays);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function formatDateDe(iso) {
    var d = parseIsoDate(iso);
    if (!d) return String(iso || "");
    return WD_SHORT[d.getDay()] + ", " + d.getDate() + ". " + MON_SHORT[d.getMonth()];
  }

  function formatDateDeFull(iso) {
    var d = parseIsoDate(iso);
    if (!d) return String(iso || "");
    return WD_SHORT[d.getDay()] + ", " + d.getDate() + ". " + MON_SHORT[d.getMonth()] + " " + d.getFullYear();
  }

  function formatDateSpan(ev) {
    if (!ev || !ev.endDate || ev.endDate <= ev.date) return "";
    var span = diffDays(ev.endDate, ev.date) + 1;
    return formatDateDe(ev.date) + " – " + formatDateDe(ev.endDate) + " · " + span + " Tage";
  }

  // Korrekter Schichtplan mit festem Ankerdatum (bleibt dauerhaft am richtigen Datum!)
  function getShiftForIso(state, isoDate) {
    var members = (state && state.members) || [];
    var admin = members.find(function (m) { return m && Array.isArray(m.shiftPattern) && m.shiftPattern.length >0; });
    if (!admin) return null;
    var anchor = admin.shiftAnchorDate || "2026-01-05"; // Fester Montag als deterministischer Anker
    var delta = diffDays(isoDate, anchor);
    var len = admin.shiftPattern.length;
    var idx = ((delta % len) + len) % len;
    var code = admin.shiftPattern[idx];
    var map = {
      "F": { label: "Frühschicht", short: "F", cls: "shift-f" },
      "S": { label: "Spätschicht", short: "S", cls: "shift-s" },
      "N": { label: "Nachtschicht", short: "N", cls: "shift-n" },
      "Frei": { label: "Frei", short: "Frei", cls: "shift-free" }
    };
    return map[code] || { label: String(code), short: String(code), cls: "shift-free" };
  }

  function shiftBadgeHtml(state, isoDate, fullLabel) {
    if (global.REMK_APP && global.REMK_APP.getActiveUser && global.REMK_APP.getActiveUser().role === "grandparent") return "";
    var sh = getShiftForIso(state, isoDate);
    if (!sh) return "";
    return '<span class="cal-shift-pill ' + sh.cls + '">' + (fullLabel ? sh.label : sh.short) + '</span>';
  }

  function getEventRsvpSummary(app, ev) {
    var invited = Array.isArray(ev.personIds) ? ev.personIds.filter(Boolean) : [];
    var rsvp = (ev && ev.rsvp && typeof ev.rsvp === "object") ? ev.rsvp : {};
    var u = app.getActiveUser();
    var accepted = 0, declined = 0, maybe = 0, pending = 0;
    invited.forEach(function (pid) {
      var st = rsvp[pid] && rsvp[pid].status;
      if (st === "accepted") accepted++;
      else if (st === "declined") declined++;
      else if (st === "maybe") maybe++;
      else pending++;
    });
    var myStatus = (u && rsvp[u.id] && rsvp[u.id].status) || "";
    var isInvited = !!(u && invited.indexOf(u.id) >= 0);
    var needsMyReply = !!(ev.requiresRsvp && isInvited && !myStatus && ev.createdBy !== u.id);
    var hasAnyRsvp = !!ev.requiresRsvp || Object.keys(rsvp).length >0;
    return {
      total: invited.length, accepted: accepted, declined: declined, maybe: maybe, pending: pending,
      myStatus: myStatus, isInvited: isInvited, needsMyReply: needsMyReply, hasAnyRsvp: hasAnyRsvp
    };
  }

  function buildVirtualBirthdays(app) {
    var s = app.state, B = global.REMK_BRIDGE;
    if (!s || !Array.isArray(s.members) || typeof B.formatBirthdayInYear !== "function") return [];
    var today = B.todayIso(0);
    var y0 = parseInt(today.slice(0, 4), 10);
    var out = [];
    s.members.forEach(function (m) {
      if (!m || !m.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(m.birthDate))) return;
      var by = parseInt(String(m.birthDate).slice(0, 4), 10);
      var firstName = String(m.name || "Mitglied").split(" ")[0];
      [y0, y0 + 1].forEach(function (yr) {
        var iso = B.formatBirthdayInYear(m.birthDate, yr);
        var turning = yr - by;
        if (!iso || turning < 0) return;
        out.push({
          id: "bday_" + m.id + "_" + yr,
          isVirtualBirthday: true,
          memberId: m.id,
          title: "Geburtstag: " + firstName + " (wird " + turning + ")",
          date: iso,
          time: "",
          category: "Geburtstag",
          visibility: "extended",
          personIds: [m.id],
          source: "birthday",
          description: "Automatisch aus Geburtsdatum (" + m.birthDate + ") berechnet."
        });
      });
    });
    return out;
  }

  function getFilteredEvents(app) {
    var s = app.state, u = app.getActiveUser(), B = global.REMK_BRIDGE;
    var combined = (s.kalender || []).concat(buildVirtualBirthdays(app));
    return combined.filter(function (ev) {
      if (!ev || !ev.date) return false;
      if (!B.canUserSee(u, ev.visibility, ev.personIds, ev.createdBy)) return false;
      if (activeLayerId && activeLayerId !== "all") {
        var evL = ev.layerId || (ev.friendCalId ? ev.friendCalId : (ev.source === "device" ? "layer_private" : "layer_family"));
        if (evL !== activeLayerId) return false;
      }
      if (hideRoutines && ev.isRoutine) return false;
      if (filterPerson !== "all" && (!ev.personIds || ev.personIds.indexOf(filterPerson) < 0)) return false;
      if (sourceFilter === "device" && ev.source !== "device") return false;
      if (sourceFilter === "family" && ev.source === "device") return false;
      if (sourceFilter === "school") {
        var catLow = String((ev.category || "") + " " + (ev.title || "")).toLowerCase();
        if (!/schul|arbeit|klausur|prüfung|pruefung|kita|eltern|stud/.test(catLow)) return false;
      }
      if (sourceFilter === "rsvp") {
        var rs = getEventRsvpSummary(app, ev);
        if (!rs.hasAnyRsvp && !rs.needsMyReply) return false;
      }
      return true;
    });
  }

  function getVisibleReminders(app) {
    var s = app.state, u = app.getActiveUser(), B = global.REMK_BRIDGE;
    return (s.personalReminders || []).filter(function (r) {
      if (!r || r.done || !r.date) return false;
      return B.canUserSee(u, r.visibility || "private", r.assignees || [], r.createdBy);
    });
  }

  function resolveAccentColor(ev) {
    if (ev.color) return ev.color;
    var s = global.REMK_APP && global.REMK_APP.state;
    if (s && ev.friendCalId && Array.isArray(s.friendsCalendars)) {
      var fc = s.friendsCalendars.find(function (c) { return c.id === ev.friendCalId; });
      if (fc && fc.color) return fc.color;
    }
    if (s && ev.layerId && Array.isArray(s.calendarLayers)) {
      var ly = s.calendarLayers.find(function (l) { return l.id === ev.layerId; });
      if (ly && ly.color) return ly.color;
    }
    if (ev.source === "device" && ev.calendarColor) return ev.calendarColor;
    var cat = String(ev.category || "").toLowerCase();
    if (/wart|cafm|tüv|prüf|sport/.test(cat)) return "#FF5E00";
    if (/vertr|finanz|bank/.test(cat)) return "#10B981";
    if (/schul|arbeit|prüfung|study/.test(cat)) return "#F59E0B";
    if (/geburt|feier|oma|opa/.test(cat)) return "#8B5CF6";
    return "#3B82F6";
  }

  function renderEventCard(app, ev) {
    var esc = global.REMK_BRIDGE.esc;
    var isDev = ev.source === "device";
    var accent = resolveAccentColor(ev);
    var spanTxt = formatDateSpan(ev);
    var timeTxt = spanTxt
      ? spanTxt
      : (ev.time ? (ev.time + (ev.endTime ? ("–" + ev.endTime) : "")) : "Ganztägig");

    var metaParts = [];
    if (ev.location) metaParts.push(ev.location);
    if (isDev) metaParts.push(ev.calendarName || "Handy-Kalender");
    else metaParts.push(ev.category || "Familie");

    var rs = getEventRsvpSummary(app, ev);
    var rsvpPill = "";
    if (rs.needsMyReply) {
      rsvpPill = '<span class="cal-rsvp-pill open">Antwort offen</span>';
    } else if (rs.hasAnyRsvp && rs.total >0) {
      var parts = [];
      if (rs.accepted >0) parts.push("✓ " + rs.accepted + "/" + rs.total);
      if (rs.declined >0) parts.push("✕ " + rs.declined);
      if (rs.maybe >0) parts.push("? " + rs.maybe);
      var pillCls = rs.declined >0 ? "declined" : (rs.accepted === rs.total ? "ok" : "pending");
      rsvpPill = '<span class="cal-rsvp-pill ' + pillCls + '">' + (parts.join(" · ") || ("Offen " + rs.total)) + '</span>';
    }

    var descLine = ev.description ? '<div class="cal-card-note">' + esc(ev.description.slice(0, 90)) + '</div>' : '';

    return (
      '<div class="cal-v2-card" onclick="REMK_MOD_KALENDER.openDetail(\'' + ev.id + '\')">' +
        '<span class="cal-v2-bar" style="background:' + accent + ';"></span>' +
        '<div class="cal-v2-body">' +
          '<div class="cal-v2-top">' +
            '<span class="cal-v2-time">' + esc(timeTxt) + '</span>' +
            rsvpPill +
          '</div>' +
          '<div class="cal-v2-title">' + esc(ev.title) + '</div>' +
          '<div class="cal-v2-sub">' + esc(metaParts.join(" · ")) + '</div>' +
          descLine +
        '</div>' +
      '</div>'
    );
  }

  function renderReminderCard(app, rem, todayIso) {
    var esc = global.REMK_BRIDGE.esc;
    var diff = diffDays(rem.date, todayIso);
    var cdLbl = diff === 0 ? "Heute" : (diff === 1 ? "Morgen" : (diff >1 ? ("in " + diff + " T.") : ("vor " + Math.abs(diff) + " T.")));
    var firstNote = String(rem.notes || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean)[0] || "";
    return (
      '<div class="cal-v2-card" onclick="REMK_APP.openReminderForm(\'' + rem.id + '\')">' +
        '<span class="cal-v2-bar" style="background:#FF5E00;"></span>' +
        '<div class="cal-v2-body">' +
          '<div class="cal-v2-top">' +
            '<span class="cal-v2-time">' + esc(formatDateDe(rem.date) + (rem.time ? (" · " + rem.time) : "")) + '</span>' +
            '<span class="cal-rsvp-pill open">Reminder · ' + esc(cdLbl) + '</span>' +
          '</div>' +
          '<div class="cal-v2-title">' + esc(rem.title) + '</div>' +
          (firstNote ? '<div class="cal-v2-sub">' + esc(firstNote) + '</div>' : '') +
          (rem.linkStudy ? '<div style="margin-top:6px;"><button type="button" class="cal-study-chip" onclick="event.stopPropagation();REMK_APP.launchSubApp(\'study\')">RE:MK Study ↗</button></div>' : '') +
        '</div>' +
      '</div>'
    );
  }

  // ---- ANSICHT 1: CHRONOLOGISCHE AGENDA (STANDARD) ----
  function renderAgendaView(app, visEvs) {
    var B = global.REMK_BRIDGE;
    var today = B.todayIso(0);
    var tomorrow = B.todayIso(1);
    var in7 = B.todayIso(7);
    var in14 = B.todayIso(14);

    // Offene RSVP-Anfragen ganz oben hervorheben
    var openInvites = visEvs.filter(function (ev) {
      return ev.date >= today && getEventRsvpSummary(app, ev).needsMyReply;
    });
    var inviteBanner = openInvites.length
      ? '<div class="cal-rsvp-banner" onclick="REMK_MOD_KALENDER.openDetail(\'' + openInvites[0].id + '\')">' +
          '<div><div style="font-size:0.8rem;font-weight:800;">' + openInvites.length + ' Termin-Einladung' + (openInvites.length >1 ? 'en' : '') + ' offen</div>' +
          '<div style="font-size:0.74rem;color:var(--text-muted);">' + B.esc(openInvites[0].title) + ' · ' + formatDateDe(openInvites[0].date) + '</div></div>' +
          '<span class="cal-rsvp-pill open">Antworten</span>' +
        '</div>'
      : '';

    // Kombiniere Termine + Reminder (ab heute oder laufende Mehrtages-Termine)
    var entries = [];
    visEvs.forEach(function (ev) {
      var effEnd = ev.endDate && ev.endDate >ev.date ? ev.endDate : ev.date;
      if (effEnd < today) return;
      var sortDate = ev.date < today ? today : ev.date;
      entries.push({ kind: "event", date: sortDate, time: ev.time || "00:00", obj: ev });
    });
    if (sourceFilter === "all" || sourceFilter === "school") {
      getVisibleReminders(app).forEach(function (rem) {
        if (rem.date < today) return;
        entries.push({ kind: "reminder", date: rem.date, time: rem.time || "08:00", obj: rem });
      });
    }
    entries.sort(function (a, b) {
      var dc = String(a.date).localeCompare(String(b.date));
      return dc !== 0 ? dc : String(a.time).localeCompare(String(b.time));
    });

    // Gruppierung nach Zeitraum
    var groups = [
      { key: "today", title: "Heute · " + formatDateDe(today), shiftIso: today, items: [] },
      { key: "tomorrow", title: "Morgen · " + formatDateDe(tomorrow), shiftIso: tomorrow, items: [] },
      { key: "week", title: "Diese Woche", shiftIso: "", items: [] },
      { key: "nextweek", title: "Nächste Woche", shiftIso: "", items: [] },
      { key: "later", title: "Später", shiftIso: "", items: [] }
    ];
    entries.forEach(function (en) {
      if (en.date === today) groups[0].items.push(en);
      else if (en.date === tomorrow) groups[1].items.push(en);
      else if (en.date <= in7) groups[2].items.push(en);
      else if (en.date <= in14) groups[3].items.push(en);
      else groups[4].items.push(en);
    });

    var html = inviteBanner;
    var renderedAny = false;
    groups.forEach(function (g) {
      if (!g.items.length && g.key !== "today") return;
      renderedAny = true;
      var shiftHtml = g.shiftIso ? shiftBadgeHtml(app.state, g.shiftIso, true) : "";
      html += '<div class="cal-grp-head"><span>' + g.title + '</span>' + shiftHtml + '</div>';
      if (!g.items.length) {
        html += '<div class="cal-v2-empty">Heute keine Termine — tippe oben auf <strong>+ Neu</strong>.</div>';
      } else {
        html += g.items.map(function (en) {
          if (en.kind === "reminder") return renderReminderCard(app, en.obj, today);
          // Bei Gruppen >Morgen Datum vor die Uhrzeit stellen
          var ev = en.obj;
          if (g.key !== "today" && g.key !== "tomorrow") {
            var clone = Object.assign({}, ev);
            if (!clone.endDate) clone.time = formatDateDe(ev.date) + (ev.time ? (" · " + ev.time) : "");
            return renderEventCard(app, clone);
          }
          return renderEventCard(app, ev);
        }).join("");
      }
    });

    if (!renderedAny) {
      html += '<div class="cal-v2-empty">Keine anstehenden Termine gefunden.</div>';
    }
    return html;
  }

  // ---- ANSICHT 2: MONATSRASTER + TAGES-DETAILS ----
  function buildDotMap(app, visEvs) {
    var map = {};
    function addDot(iso, col) {
      if (!iso) return;
      var k = String(iso).slice(0, 10);
      if (!map[k]) map[k] = [];
      if (map[k].indexOf(col) < 0 && map[k].length < 3) map[k].push(col);
    }
    visEvs.forEach(function (ev) {
      var col = resolveAccentColor(ev);
      addDot(ev.date, col);
      if (ev.endDate && ev.endDate >ev.date) {
        var span = Math.min(14, diffDays(ev.endDate, ev.date));
        for (var d = 1; d <= span; d++) addDot(addDaysToIso(ev.date, d), col);
      }
    });
    getVisibleReminders(app).forEach(function (r) { addDot(r.date, "#FF5E00"); });
    return map;
  }

  function renderMonthView(app, visEvs) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var now = new Date();
    var base = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    var year = base.getFullYear(), month = base.getMonth();
    var monthLabel = base.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    var firstWeekday = (base.getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var todayIso = B.todayIso(0);
    var dots = buildDotMap(app, visEvs);

    var barMode = ((app.state.syncConfig && app.state.syncConfig.calMonthBarMode) || "bars") === "bars";
    var cells = "";
    for (var b = 0; b < firstWeekday; b++) cells += '<div class="cal-cell empty"></div>';
    for (var day = 1; day <= daysInMonth; day++) {
      var iso = year + "-" + pad2(month + 1) + "-" + pad2(day);
      var cls = "cal-cell" + (barMode ? " has-bars" : "") + (iso === selectedDate ? " selected" : "") + (iso === todayIso ? " today" : "");
      if (barMode) {
        var evsForCell = visEvs.filter(function (ev) {
          if (ev.date === iso) return true;
          return !!(ev.endDate && ev.date <= iso && ev.endDate >= iso);
        });
        var barsHtml = evsForCell.slice(0, 2).map(function (ev) {
          var col = resolveAccentColor(ev);
          return '<span class="cal-tt-bar" style="background:' + col + ';">' + esc(ev.title) + '</span>';
        }).join("") + (evsForCell.length > 2 ? '<span class="cal-tt-more">+' + (evsForCell.length - 2) + '</span>' : '');
        cells += '<button type="button" class="' + cls + '" onclick="REMK_MOD_KALENDER.selectDate(\'' + iso + '\')"><span class="cal-day-num">' + day + '</span><div class="cal-tt-stack">' + barsHtml + '</div></button>';
      } else {
        var dDots = (dots[iso] || []).map(function (c) {
          return '<span class="cal-dot" style="background:' + c + '"></span>';
        }).join("");
        cells += '<button type="button" class="' + cls + '" onclick="REMK_MOD_KALENDER.selectDate(\'' + iso + '\')"><span>' + day + '</span><div class="cal-dots">' + dDots + '</div></button>';
      }
    }

    var dayEvents = visEvs.filter(function (ev) {
      if (ev.date === selectedDate) return true;
      return !!(ev.endDate && ev.date <= selectedDate && ev.endDate >= selectedDate);
    }).sort(function (a, b) { return String(a.time || "").localeCompare(String(b.time || "")); });
    var dayRems = getVisibleReminders(app).filter(function (r) { return r.date === selectedDate; });

    var dayCards = dayEvents.map(function (ev) { return renderEventCard(app, ev); }).join("") +
      dayRems.map(function (r) { return renderReminderCard(app, r, todayIso); }).join("");

    return (
      '<div class="calm-card cal-month-card">' +
        '<div class="cal-month-nav">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftMonth(-1)">‹</button>' +
          '<strong>' + esc(monthLabel) + '</strong>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.toggleMonthBarMode()">' + (barMode ? "Punkte" : "Balken") + '</button>' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.jumpToday()">Heute</button>' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.shiftMonth(1)">›</button>' +
          '</div>' +
        '</div>' +
        '<div class="cal-weekdays"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>' +
        '<div class="cal-grid">' + cells + '</div>' +
      '</div>' +
      '<div class="cal-grp-head"><span>' + formatDateDeFull(selectedDate) + '</span>' + shiftBadgeHtml(app.state, selectedDate, true) + '</div>' +
      (dayCards || '<div class="cal-v2-empty">Keine Einträge am ' + formatDateDe(selectedDate) + '.</div>')
    );
  }

  // ---- ANSICHT 3: FRISTENRADAR ----
  function renderDeadlines(app) {
    var B = global.REMK_BRIDGE, esc = B.esc, u = app.getActiveUser();
    var today = B.todayIso(0);
    var items = [];
    function pushItem(dateIso, title, sub, col, fn) {
      if (!dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
      var diff = diffDays(dateIso, today);
      if (diff < -14 || diff >deadlineHorizon) return;
      items.push({ date: dateIso, diff: diff, title: title, sub: sub, col: col, fn: fn });
    }
    getVisibleReminders(app).forEach(function (r) {
      pushItem(r.date, r.title, "Persönlicher Reminder", "#FF5E00", "REMK_APP.openReminderForm(\'" + r.id + "\')");
    });
    (app.state.aufgaben || []).forEach(function (t) {
      if (t && t.status !== "done" && t.status !== "missed" && t.dueAt && B.canUserSee(u, t.visibility, t.assignees, t.createdBy)) {
        pushItem(t.dueAt, t.title, "Aufgabe", "#FF5E00", "REMK_MOD_AUFGABEN.openDetail(\'" + t.id + "\')");
      }
    });
    if (u.role === "admin" || u.role === "parent") {
      ((app.state.finanzen && app.state.finanzen.vertraege) || []).forEach(function (v) {
        pushItem(v.cancelDeadline, "Kündigungsfrist: " + v.title, (v.monthlyEur || 0) + " €/Monat", "#10B981", "REMK_MOD_FINANZEN.openContractForm(\'" + v.id + "\')");
      });
      (app.state.objekte || []).forEach(function (o) {
        if (o.warrantyUntil) pushItem(o.warrantyUntil, "Garantie: " + o.name, "Objekt-Akte", "#3B82F6", "REMK_MOD_OBJEKTE.openDetail(\'" + o.id + "\')");
      });
    }
    items.sort(function (a, b) { return a.diff - b.diff; });
    var horizonBar = '<div class="h-strip" style="margin-bottom:10px;">' + [30, 90, 365].map(function (d) {
      return '<button type="button" class="pill-btn ' + (deadlineHorizon === d ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setHorizon(' + d + ')">Nächste ' + d + ' T.</button>';
    }).join("") + '</div>';
    var rows = items.map(function (it) {
      var lbl = it.diff < 0 ? ("Überfällig (" + Math.abs(it.diff) + " T.)") : (it.diff === 0 ? "Heute" : ("in " + it.diff + " T."));
      return '<div class="cal-v2-card" onclick="' + it.fn + '">' +
        '<span class="cal-v2-bar" style="background:' + it.col + ';"></span>' +
        '<div class="cal-v2-body">' +
          '<div class="cal-v2-top"><span class="cal-v2-time">' + formatDateDeFull(it.date) + '</span><span class="cal-rsvp-pill ' + (it.diff <= 7 ? "open" : "pending") + '">' + lbl + '</span></div>' +
          '<div class="cal-v2-title">' + esc(it.title) + '</div>' +
          '<div class="cal-v2-sub">' + esc(it.sub) + '</div>' +
        '</div>' +
      '</div>';
    }).join("");
    return horizonBar + (rows || '<div class="cal-v2-empty">Keine Fristen in den nächsten ' + deadlineHorizon + ' Tagen.</div>');
  }

  // ---- HAUPT-RENDER ----
  function render(app) {
    var u = app.getActiveUser();
    var isGrand = u && u.role === "grandparent";
    var isKids = u && u.role === "child" && !u.teenMode;
    triggerSilentAutoSyncIfDue(app);
    if (isGrand && viewMode === "deadlines") viewMode = "agenda";
    var visEvs = getFilteredEvents(app);
    var headControls = isGrand
      ? '<div class="cal-top-bar">' +
          '<div class="cal-seg-3" style="grid-template-columns:repeat(2,1fr);">' +
            '<button type="button" class="' + (viewMode === "agenda" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'agenda\')">Übersicht</button>' +
            '<button type="button" class="' + (viewMode === "month" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'month\')">Monat</button>' +
          '</div>' +
        '</div>'
      : '<div class="cal-top-bar">' +
          '<div class="cal-seg-3">' +
            '<button type="button" class="' + (viewMode === "agenda" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'agenda\')">Agenda</button>' +
            '<button type="button" class="' + (viewMode === "month" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'month\')">Monat</button>' +
            '<button type="button" class="' + (viewMode === "deadlines" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setView(\'deadlines\')">Fristen</button>' +
          '</div>' +
          (!isKids ? '<button type="button" class="cal-gear-btn" onclick="REMK_MOD_KALENDER.openSyncSheet()" title="Kalender-Quellen &amp; Schichtplan">' + global.REMK_BRIDGE.ICONS.gear + '</button>' : '') +
          '<button type="button" class="cal-new-btn" onclick="REMK_MOD_KALENDER.openForm()">+ Neu</button>' +
        '</div>';

    var layers = Array.isArray(app.state.calendarLayers) ? app.state.calendarLayers : [];
    var fCals = Array.isArray(app.state.friendsCalendars) ? app.state.friendsCalendars : [];
    var isAdult = u && (u.role === "admin" || u.role === "parent");
    var autoOn = Boolean(app.state.syncConfig && app.state.syncConfig.calAutoSync && hasNativeCalBridge() && global.RemkAndroidBridge.hasCalendarPermission());
    var layerStripHtml = (!isGrand && !isKids)
      ? '<div class="h-strip" style="margin-bottom:8px;">' +
          '<button type="button" class="pill-btn ' + (activeLayerId === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'all\')">Alle</button>' +
          layers.map(function (ly) {
            return '<button type="button" class="pill-btn ' + (activeLayerId === ly.id ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'' + ly.id + '\')"><span class="dot" style="background:' + ly.color + '"></span>' + global.REMK_BRIDGE.esc(ly.name) + '</button>';
          }).join("") +
          fCals.map(function (fc) {
            return '<button type="button" class="pill-btn ' + (activeLayerId === fc.id ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'' + fc.id + '\')"><span class="dot" style="background:' + (fc.color || "#7C3AED") + '"></span>' + global.REMK_BRIDGE.esc(fc.title) + '</button>';
          }).join("") +
          (isAdult ? '<button type="button" class="pill-btn" style="border-color:rgba(124,58,237,0.45);color:#7C3AED;" onclick="REMK_MOD_KALENDER.openFriendsCalSheet()">Freunde-Kalender</button>' : '') +
          (autoOn ? '<span class="tag emerald" style="flex-shrink:0;">Auto-Sync</span>' : '') +
        '</div>'
      : '';
    if (viewMode === "deadlines") {
      return headControls + layerStripHtml + renderDeadlines(app);
    }

    var filterBar = isGrand
      ? '<div class="h-strip" style="margin-bottom:10px;">' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'all\')">Alle Termine</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "rsvp" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'rsvp\')">Einladungen</button>' +
        '</div>'
      : '<div class="h-strip" style="margin-bottom:10px;">' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'all\')">Alle</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "family" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'family\')">Familie</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "device" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'device\')">Handy-Sync</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "school" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'school\')">Schule</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "rsvp" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'rsvp\')">Einladungen</button>' +
        '</div>';

    var body = viewMode === "month" ? renderMonthView(app, visEvs) : renderAgendaView(app, visEvs);
    return headControls + layerStripHtml + filterBar + body;
  }

  // ---- TERMIN-DETAIL MIT MEHRPERSONEN-RSVP & SCHNELL-VERSCHIEBEN ----
  function openDetail(id, replace) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev && String(id || "").indexOf("bday_") === 0) {
      ev = buildVirtualBirthdays(app).find(function (x) { return x.id === id; });
      if (ev) {
        var mB = (app.state.members || []).find(function (x) { return x.id === ev.memberId; });
        var bHtml =
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
            '<span class="tag orange">' + esc(formatDateDeFull(ev.date)) + '</span>' +
            '<span class="tag">Automatischer Geburtstag</span>' +
          '</div>' +
          '<div style="font-size:0.84rem;color:var(--text-2);margin-bottom:12px;">' + esc(ev.description) + '</div>' +
          '<div class="action-bar">' +
            (mB && mB.role === "child" && app.getActiveUser().role !== "child"
              ? '<button type="button" class="btn sm cyan" onclick="REMK_APP.openFamilyWishesSheet(\'' + esc(mB.id) + '\',true)">Wünsche ansehen</button>'
              : '<span></span>') +
            '<button type="button" class="btn sm primary" onclick="REMK_APP.openMembersSheet(true)">Mitwachs-Modus ↗</button>' +
          '</div>';
        app.openSheet(ev.title, bHtml, { lockBackdrop: false, confirmDirty: false, replace: !!replace });
        return;
      }
    }
    if (!ev) return;
    var u = app.getActiveUser();
    var isDev = ev.source === "device";
    var canEdit = !isDev || !!ev.writable;
    var invited = Array.isArray(ev.personIds) ? ev.personIds : [];
    var rsvp = (ev.rsvp && typeof ev.rsvp === "object") ? ev.rsvp : {};
    var myResp = rsvp[u.id] || {};
    var spanTxt = formatDateSpan(ev);
    var dateLine = spanTxt ? spanTxt : (formatDateDeFull(ev.date) + " · " + (ev.time ? (ev.time + (ev.endTime ? "–" + ev.endTime : "")) : "Ganztägig"));

    // RSVP-Block (für 1 oder mehrere Personen — inkl. Großeltern/Mutter!)
    var rsvpBlock = "";
    if (!isDev && (ev.requiresRsvp || invited.length >0)) {
      var participantRows = invited.map(function (pid) {
        var m = (app.state.members || []).find(function (x) { return x.id === pid; });
        var name = m ? m.name : "Mitglied";
        var st = rsvp[pid] || {};
        var stBadge = st.status === "accepted"
          ? '<span class="cal-rsvp-pill ok">✓ Zugesagt</span>'
          : (st.status === "declined"
              ? '<span class="cal-rsvp-pill declined">✕ Abgesagt</span>'
              : (st.status === "maybe"
                  ? '<span class="cal-rsvp-pill open">? Vielleicht</span>'
                  : '<span class="cal-rsvp-pill pending">Offen</span>'));
        return '<div class="cal-rsvp-row">' +
          '<div style="min-width:0;"><div style="font-size:0.82rem;font-weight:700;">' + esc(name) + '</div>' +
          (st.note ? '<div style="font-size:0.74rem;color:var(--text-muted);">„' + esc(st.note) + '“</div>' : '') + '</div>' +
          stBadge +
        '</div>';
      }).join("");

      var myReplyUi =
        '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">' +
          '<div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);margin-bottom:6px;">Deine Rückmeldung (' + esc(u.name) + '):</div>' +
          '<input class="input" id="f_rsvp_note" value="' + esc(myResp.note || "") + '" placeholder="Optionaler Grund (z. B. Bin einkaufen, Komme 10 Min. später…)" style="margin-bottom:8px;">' +
          '<div class="cal-rsvp-actions">' +
            '<button type="button" class="btn sm ' + (myResp.status === "accepted" ? "emerald" : "") + '" onclick="REMK_MOD_KALENDER.respondRsvp(\'' + ev.id + '\',\'accepted\')">✓ Zusagen</button>' +
            '<button type="button" class="btn sm ' + (myResp.status === "maybe" ? "cyan" : "") + '" onclick="REMK_MOD_KALENDER.respondRsvp(\'' + ev.id + '\',\'maybe\')">? Vielleicht</button>' +
            '<button type="button" class="btn sm ' + (myResp.status === "declined" ? "danger" : "") + '" onclick="REMK_MOD_KALENDER.respondRsvp(\'' + ev.id + '\',\'declined\')">✕ Absagen</button>' +
          '</div>' +
        '</div>';

      rsvpBlock =
        '<div class="calm-card" style="padding:12px;margin-bottom:12px;">' +
          '<div style="font-size:0.78rem;font-weight:800;margin-bottom:6px;">Teilnahme &amp; Zusagen (' + invited.length + ')</div>' +
          (participantRows || '<div style="font-size:0.76rem;color:var(--text-muted);">Noch keine Teilnehmer gewählt.</div>') +
          myReplyUi +
        '</div>';
    }

    var comms = (ev.comments || []).map(function (c) {
      return '<div style="padding:8px 10px;border-radius:10px;background:var(--surface-2);font-size:0.8rem;margin-bottom:6px;"><strong>' + esc(c.author) + ':</strong> ' + esc(c.text) + ' <span style="color:var(--text-muted);font-size:0.7rem;">(' + esc(c.ts) + ')</span></div>';
    }).join("");

    var body =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<span class="tag orange">' + esc(dateLine) + '</span>' +
        '<span class="tag">' + esc(isDev ? (ev.calendarName || "Handy-Kalender") : (ev.category || "Familie")) + '</span>' +
        (!isDev ? '<span class="tag">' + B.labelOf("vis", ev.visibility) + '</span>' : '') +
      '</div>' +
      (ev.location ? '<div style="font-size:0.82rem;color:var(--text-2);margin-bottom:6px;"><strong>Ort:</strong> ' + esc(ev.location) + '</div>' : '') +
      (ev.description ? '<div style="font-size:0.82rem;color:var(--text-2);margin-bottom:10px;white-space:pre-line;">' + esc(ev.description) + '</div>' : '') +
      rsvpBlock +
      (!isDev
        ? '<div class="sec-title" style="margin-bottom:6px;">Absprachen am Termin</div>' +
          (comms || '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">Noch keine Notizen.</div>') +
          '<div style="display:flex;gap:6px;margin-bottom:10px;"><input class="input" id="f_ev_new_comm" placeholder="Notiz (z. B. Wer holt ab?)"><button type="button" class="btn primary sm" onclick="REMK_MOD_KALENDER.saveComment(\'' + ev.id + '\')">Senden</button></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'today\')">→ Heute</button>' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus1\')">→ +1 Tag</button>' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_KALENDER.quickMoveEvent(\'' + ev.id + '\',\'plus7\')">→ +1 Woche</button>' +
          '</div>'
        : '') +
      '<div class="action-bar">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          (canEdit ? '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.openForm(\'' + ev.id + '\')">Bearbeiten</button>' : '<button type="button" class="btn sm cyan" onclick="REMK_MOD_KALENDER.copyDeviceToHub(\'' + ev.id + '\')">In RE:MK übernehmen</button>') +
          (canEdit ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_KALENDER.remove(\'' + ev.id + '\')">Löschen</button>' : '') +
        '</div>' +
        '<button type="button" class="btn sm cyan" onclick="REMK_MOD_KALENDER.exportIcs(\'' + ev.id + '\')">.ics</button>' +
      '</div>';

    app.openSheet(ev.title, body, { lockBackdrop: false, confirmDirty: false, replace: !!replace });
  }

  function respondRsvp(eventId, status) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === eventId; });
    if (!ev) return;
    var u = app.getActiveUser();
    var noteEl = document.getElementById("f_rsvp_note");
    var note = noteEl ? String(noteEl.value || "").trim() : "";
    ev.rsvp = (ev.rsvp && typeof ev.rsvp === "object") ? ev.rsvp : {};
    ev.personIds = Array.isArray(ev.personIds) ? ev.personIds : [];
    if (ev.personIds.indexOf(u.id) < 0) ev.personIds.push(u.id);
    ev.rsvp[u.id] = { status: status, note: note, updatedAt: B.nowIso(), name: u.name };

    var stTxt = status === "accepted" ? "zugesagt" : (status === "declined" ? "abgesagt" : "vielleicht geantwortet");
    app.commit("Termin " + stTxt);

    // Optional Push an Ersteller / übrige Teilnehmer senden
    if (B.isCloudConnected(app.state) && typeof B.sbSendTaskPush === "function") {
      var targets = (ev.personIds || []).concat(ev.createdBy ? [ev.createdBy] : []).filter(function (pid) { return pid && pid !== u.id; });
      var cloudIds = [];
      targets.forEach(function (mid) {
        var m = (app.state.members || []).find(function (x) { return x && x.id === mid && x.cloudUserId; });
        if (m && cloudIds.indexOf(m.cloudUserId) < 0) cloudIds.push(m.cloudUserId);
      });
      if (cloudIds.length) {
        B.sbSendTaskPush(app.state, {
          eventType: "task_comment",
          taskId: ev.id,
          taskTitle: ev.title,
          actorName: u.name,
          commentText: u.name + " hat " + stTxt + (note ? (": " + note) : ""),
          targetUserIds: cloudIds
        }).catch(function () {});
      }
    }
    openDetail(eventId, true);
  }

  function saveComment(id) {
    var app = global.REMK_APP;
    var inp = document.getElementById("f_ev_new_comm");
    var txt = (inp && inp.value || "").trim();
    if (!txt) return;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev) return;
    ev.comments = ev.comments || [];
    ev.comments.push({ author: app.getActiveUser().name, text: txt, ts: new Date().toTimeString().slice(0, 5) });
    app.commit("Notiz gespeichert");
    openDetail(id, true);
  }

  function quickMoveEvent(id, mode) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev || ev.source === "device") return;
    var target = mode === "today" ? B.todayIso(0) : (mode === "plus1" ? addDaysToIso(ev.date, 1) : addDaysToIso(ev.date, 7));
    if (ev.endDate && ev.endDate >ev.date) {
      var span = diffDays(ev.endDate, ev.date);
      ev.endDate = addDaysToIso(target, span);
    }
    ev.date = target;
    selectedDate = target;
    app.closeSheet(true);
    app.commit("Termin verschoben auf " + formatDateDe(target));
    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) setTimeout(function () { syncNativeCalendar(true); }, 350);
  }

  function copyDeviceToHub(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev) return;
    var u = app.getActiveUser();
    var copy = {
      id: B.uid("ev"),
      title: ev.title,
      date: ev.date,
      endDate: ev.endDate || "",
      time: ev.time || "",
      endTime: ev.endTime || "",
      location: ev.location || "",
      description: ev.description || "",
      category: "Familie",
      visibility: "family",
      personIds: [u.id],
      requiresRsvp: false,
      rsvp: {},
      createdBy: u.id,
      comments: []
    };
    app.state.kalender.push(copy);
    app.commit("Termin in RE:MK übernommen");
    openForm(copy.id);
  }

  // ---- TERMIN ANLEGEN / BEARBEITEN (INKL. RSVP, ENDZEIT, ORT, MEHRTAGES-SPANNE & DEVICE-EDIT) ----
  function openForm(editId, presetTime) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var ev = editId ? (app.state.kalender || []).find(function (x) { return x.id === editId; }) : null;
    var isDev = !!(ev && ev.source === "device");
    var u = app.getActiveUser();
    var pIds = ev ? (ev.personIds || []) : [u.id];

    var pBoxes = (app.state.members || []).map(function (m) {
      var roleHint = m.role === "grandparent" ? " (Großeltern)" : (m.role === "child" ? " (Kind)" : "");
      return '<label class="pill-btn" style="cursor:pointer;"><input type="checkbox" name="ev_p" value="' + m.id + '" ' + (pIds.indexOf(m.id) >= 0 ? "checked" : "") + '><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name + roleHint) + '</label>';
    }).join("");

    var allLayers = (app.state.calendarLayers || []).map(function (l) { return { id: l.id, name: l.name, isFriend: false }; })
      .concat((app.state.friendsCalendars || []).map(function (fc) { return { id: fc.id, name: "Freunde: " + fc.title, isFriend: true }; }));
    var curLayer = ev && ev.layerId ? ev.layerId : (activeLayerId !== "all" ? activeLayerId : "layer_family");
    var layerOpts = allLayers.map(function (l) {
      return '<option value="' + esc(l.id) + '" ' + (curLayer === l.id ? "selected" : "") + '>' + esc(l.name) + '</option>';
    }).join("");
    var hubFields = !isDev
      ? '<div class="f-grid">' +
          '<div class="field"><label>Kalender-Ebene</label><select id="f_ev_layer">' + layerOpts + '</select></div>' +
          '<div class="field"><label>Kategorie</label>' + B.renderTermPicker(app.state, "calCat", "f_ev_cat", ev ? (ev.category || "Familie") : "Familie", "z. B. Familie, Arzt, Schule, Sport") + '</div>' +
        '</div>' +
        '<div class="field"><label>Teilnehmer / Eingeladene Personen (auch mehrere möglich)</label><div class="h-strip" style="margin-bottom:4px;">' + pBoxes + '</div></div>' +
        '<div class="calm-card" style="padding:10px 12px;margin-bottom:10px;">' +
          '<label class="chk-line"><input type="checkbox" id="f_ev_rsvp" ' + (!ev || ev.requiresRsvp ? "checked" : "") + '> <span><strong>Bestätigung anfragen (RSVP)</strong> — Eingeladene können zusagen oder mit Grund absagen</span></label>' +
        '</div>' +
        '<div class="field"><label>Sichtbarkeit</label><select id="f_ev_vis">' +
          '<option value="family" ' + (!ev || ev.visibility === "family" ? "selected" : "") + '>Familie</option>' +
          '<option value="extended" ' + (ev && ev.visibility === "extended" ? "selected" : "") + '>Großfamilie (inkl. Mutter / Oma &amp; Opa)</option>' +
          '<option value="parents" ' + (ev && ev.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option>' +
          '<option value="private" ' + (ev && ev.visibility === "private" ? "selected" : "") + '>Nur ich (Privat)</option>' +
        '</select></div>'
      : '<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:10px;">Änderungen werden direkt in deinem Android-Kalender (' + esc(ev.calendarName || "Gerät") + ') gespeichert.</div>';

    var body =
      '<div class="field"><label>Titel</label><input class="input" id="f_ev_title" value="' + esc(ev ? ev.title : "") + '" placeholder="z. B. Kaffee mit Mama, Kinderarzt, Urlaub"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Start-Datum</label><input type="date" class="input" id="f_ev_date" value="' + esc(ev ? ev.date : selectedDate) + '"></div>' +
        '<div class="field"><label>End-Datum (optional)</label><input type="date" class="input" id="f_ev_enddate" value="' + esc(ev && ev.endDate ? ev.endDate : "") + '"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Startzeit (leer = Ganztägig)</label><input type="time" class="input" id="f_ev_time" value="' + esc(ev ? (ev.time || "") : (presetTime || "15:00")) + '"></div>' +
        '<div class="field"><label>Endzeit (optional)</label><input type="time" class="input" id="f_ev_endtime" value="' + esc(ev && ev.endTime ? ev.endTime : "") + '"></div>' +
      '</div>' +
      '<div class="field"><label>Ort (optional)</label><input class="input" id="f_ev_loc" value="' + esc(ev && ev.location ? ev.location : "") + '" placeholder="z. B. Praxis Dr. Weber, Zuhause"></div>' +
      '<div class="field"><label>Beschreibung / Hinweise (optional)</label><textarea class="input" id="f_ev_desc" rows="2" placeholder="Wichtige Infos zum Termin…">' + esc(ev && ev.description ? ev.description : "") + '</textarea></div>' +
      hubFields +
      '<div class="action-bar"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_KALENDER.saveForm(\'' + (editId || "") + '\')">Speichern</button></div>';

    app.openSheet(ev ? "Termin bearbeiten" : "Neuer Termin", body, { replace: true });
  }

  function saveForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_ev_title").value || "").trim();
    if (!title) { app.toast("Bitte Titel eingeben."); return; }
    var dt = document.getElementById("f_ev_date").value || selectedDate;
    var endDt = (document.getElementById("f_ev_enddate") && document.getElementById("f_ev_enddate").value) || "";
    if (endDt && endDt < dt) endDt = "";
    var tm = (document.getElementById("f_ev_time").value || "").trim();
    var endTm = (document.getElementById("f_ev_endtime") && document.getElementById("f_ev_endtime").value || "").trim();
    var loc = (document.getElementById("f_ev_loc") && document.getElementById("f_ev_loc").value || "").trim();
    var desc = (document.getElementById("f_ev_desc") && document.getElementById("f_ev_desc").value || "").trim();

    var ex = editId ? (app.state.kalender || []).find(function (x) { return x.id === editId; }) : null;
    if (ex && ex.source === "device") {
      // Direkt im Android-Kalender aktualisieren
      if (hasNativeCalBridge() && typeof global.RemkAndroidBridge.updateDeviceCalendarEventNative === "function" && ex.eventId) {
        var allDay = !tm;
        var sMs = new Date(dt + "T" + (tm || "00:00") + ":00").getTime();
        var eBase = endDt || dt;
        var eMs = allDay ? (new Date(eBase + "T23:59:00").getTime() + 60000) : new Date(eBase + "T" + (endTm || tm || "10:00") + ":00").getTime();
        if (eMs <= sMs) eMs = sMs + 3600000;
        var res = JSON.parse(global.RemkAndroidBridge.updateDeviceCalendarEventNative(ex.eventId, title, sMs, eMs, allDay, loc, desc) || "{}");
        if (!res.ok) { app.toast(res.error || "Änderung im Handy-Kalender fehlgeschlagen."); return; }
      }
      ex.title = title; ex.date = dt; ex.endDate = endDt; ex.time = tm; ex.endTime = endTm; ex.location = loc; ex.description = desc;
      app.closeSheet(true);
      app.commit("Handy-Termin aktualisiert");
      return;
    }

    var u = app.getActiveUser();
    var pIds = Array.from(document.querySelectorAll('input[name="ev_p"]:checked')).map(function (e) { return e.value; });
    if (!pIds.length) pIds = [u.id];
    var vis = (document.getElementById("f_ev_vis") && document.getElementById("f_ev_vis").value) || "family";
    var layerIdVal = (document.getElementById("f_ev_layer") && document.getElementById("f_ev_layer").value) || "layer_family";
    var pickedLayer = (app.state.calendarLayers || []).find(function (l) { return l.id === layerIdVal; });
    var pickedFriendCal = (app.state.friendsCalendars || []).find(function (f) { return f.id === layerIdVal; });
    var layerColor = (pickedFriendCal && pickedFriendCal.color) || (pickedLayer && pickedLayer.color) || "#FF5E00";
    if (pickedFriendCal) vis = "parents";
    // Auto-Sichtbarkeit auf "extended" anheben, wenn Großeltern/Mutter eingeladen sind!
    var hasGrand = pIds.some(function (pid) {
      var m = (app.state.members || []).find(function (x) { return x.id === pid; });
      return m && m.role === "grandparent";
    });
    if (hasGrand && vis === "family") vis = "extended";

    var reqRsvp = !!(document.getElementById("f_ev_rsvp") && document.getElementById("f_ev_rsvp").checked) && pIds.some(function (pid) { return pid !== u.id; });
    var cat = B.learnTerm(app.state, "calCat", (document.getElementById("f_ev_cat") && document.getElementById("f_ev_cat").value) || "Familie") || "Familie";

    var data = {
      title: title, date: dt, endDate: endDt, time: tm, endTime: endTm,
      layerId: layerIdVal,
      color: layerColor,
      friendCalId: pickedFriendCal ? pickedFriendCal.id : "",
      friendCalCloudId: pickedFriendCal && pickedFriendCal.cloudId ? pickedFriendCal.cloudId : "",
      location: loc, description: desc, category: cat, visibility: vis,
      personIds: pIds, requiresRsvp: reqRsvp, createdBy: (ex && ex.createdBy) || u.id
    };

    var savedEv = null;
    if (ex) {
      Object.assign(ex, data);
      savedEv = ex;
      app.closeSheet(true);
      app.commit("Termin aktualisiert");
    } else {
      var initRsvp = {};
      if (reqRsvp && pIds.indexOf(u.id) >= 0) {
        initRsvp[u.id] = { status: "accepted", note: "", updatedAt: B.nowIso(), name: u.name };
      }
      savedEv = Object.assign({ id: B.uid("ev"), comments: [], rsvp: initRsvp }, data);
      app.state.kalender.push(savedEv);
      selectedDate = dt;
      app.closeSheet(true);
      app.commit(reqRsvp ? "Termin erstellt & Einladung gesendet" : "Termin erstellt");
    }
    if (pickedFriendCal && pickedFriendCal.cloudId && B.sbSyncFriendsCalendarEvents) {
      setTimeout(function () { B.sbSyncFriendsCalendarEvents(app.state); }, 250);
    }

    // Push-Einladung an andere eingeladene Teilnehmer
    if (reqRsvp && B.isCloudConnected(app.state) && typeof B.sbSendTaskPush === "function") {
      var targetCloudIds = [];
      pIds.forEach(function (pid) {
        if (pid === u.id) return;
        var m = (app.state.members || []).find(function (x) { return x && x.id === pid && x.cloudUserId; });
        if (m && targetCloudIds.indexOf(m.cloudUserId) < 0) targetCloudIds.push(m.cloudUserId);
      });
      if (targetCloudIds.length) {
        B.sbSendTaskPush(app.state, {
          eventType: "task_assigned",
          taskId: savedEv.id,
          taskTitle: "Termin-Einladung: " + savedEv.title + " (" + formatDateDe(savedEv.date) + ")",
          actorName: u.name,
          targetUserIds: targetCloudIds
        }).catch(function () {});
      }
    }

    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) {
      setTimeout(function () { syncNativeCalendar(true); }, 350);
    }
  }

  function remove(id) {
    var app = global.REMK_APP;
    var ex = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (ex && ex.source === "device" && ex.eventId && hasNativeCalBridge() && typeof global.RemkAndroidBridge.deleteDeviceCalendarEventNative === "function") {
      global.RemkAndroidBridge.deleteDeviceCalendarEventNative(ex.eventId);
    }
    app.state.kalender = (app.state.kalender || []).filter(function (x) { return x.id !== id; });
    app.closeSheet(true);
    app.commit("Termin gelöscht");
    if (app.state.syncConfig && app.state.syncConfig.calAutoSync) {
      setTimeout(function () { syncNativeCalendar(true); }, 350);
    }
  }

  // ---- ANDROID-KALENDER-SYNC, QUELLEN-AUSWAHL & SCHICHTPLAN-SETUP ----
  function hasNativeCalBridge() {
    var b = global.RemkAndroidBridge;
    return !!(b && typeof b.hasCalendarPermission === "function" && typeof b.syncHubCalendarEventsNative === "function");
  }

  function buildNativeExportEvents(app) {
    var out = [];
    (app.state.kalender || []).forEach(function (ev) {
      if (!ev || !ev.date || ev.source === "device") return;
      var tm = (ev.time && /^\d{2}:\d{2}$/.test(ev.time)) ? ev.time : "09:00";
      var startMs = new Date(ev.date + "T" + tm + ":00").getTime();
      if (isNaN(startMs)) return;
      var endBase = ev.endDate || ev.date;
      var endMs = (ev.endTime && /^\d{2}:\d{2}$/.test(ev.endTime))
        ? new Date(endBase + "T" + ev.endTime + ":00").getTime()
        : (startMs + 3600000);
      if (isNaN(endMs) || endMs <= startMs) endMs = startMs + 3600000;
      out.push({ uid: ev.id, title: ev.title, startMs: startMs, endMs: endMs, allDay: !ev.time, description: ev.description || "" });
    });
    return out;
  }

  function syncNativeCalendar(silent) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    if (!app || !hasNativeCalBridge()) {
      if (!silent && app) app.toast("Handy-Kalender-Sync ist nur in der Android-App verfügbar.");
      return { ok: false };
    }
    if (_nativeSyncBusy) return { ok: false };
    var b = global.RemkAndroidBridge;
    if (!b.hasCalendarPermission()) {
      if (!silent) { b.requestCalendarPermission(); app.toast("Bitte Kalender-Zugriff erlauben und erneut tippen."); }
      return { ok: false };
    }
    _nativeSyncBusy = true;
    try {
      var cfg = app.state.syncConfig || {};
      var dir = cfg.calSyncDirection || "two_way";
      var exported = 0, imported = 0;

      var expRes = JSON.parse(b.syncHubCalendarEventsNative(JSON.stringify(buildNativeExportEvents(app))) || "{}");
      if (expRes && expRes.ok) exported = expRes.syncedCount || 0;

      if (dir === "two_way") {
        var startMs = new Date(B.todayIso(-7) + "T00:00:00").getTime();
        var endMs = new Date(B.todayIso(120) + "T23:59:59").getTime();
        var allowedJson = Array.isArray(cfg.calSelectedDeviceIds) ? JSON.stringify(cfg.calSelectedDeviceIds) : "";
        var rawImp = (typeof b.readDeviceCalendarEventsFilteredNative === "function")
          ? b.readDeviceCalendarEventsFilteredNative(startMs, endMs, allowedJson)
          : b.readDeviceCalendarEventsNative(startMs, endMs);
        var impRes = JSON.parse(rawImp || "{}");
        if (impRes && impRes.ok && Array.isArray(impRes.events)) {
          var u = app.getActiveUser();
          var kept = (app.state.kalender || []).filter(function (x) { return x && x.source !== "device"; });
          impRes.events.forEach(function (de) {
            if (!de || !de.title || !de.date) return;
            kept.push({
              id: de.extId || B.uid("dev"),
              eventId: de.eventId || 0,
              source: "device",
              calendarId: de.calendarId || 0,
              calendarName: de.calendarName || "Handy-Kalender",
              calendarColor: de.calendarColor || "#10B981",
              writable: !!de.writable,
              title: de.title,
              rawTitle: de.title,
              date: de.date,
              endDate: de.endDate || "",
              time: de.allDay ? "" : (de.time || ""),
              endTime: de.allDay ? "" : (de.endTime || ""),
              location: de.location || "",
              description: de.description || "",
              category: de.calendarName || "Handy-Kalender",
              layerId: "layer_private",
              visibility: (cfg.deviceCalPrivacy === "family" ? "family" : (cfg.deviceCalPrivacy === "busy_partner" ? "parents" : "private")),
              personIds: [u.id],
              createdBy: u.id,
              comments: []
            });
            imported++;
          });
          app.state.kalender = kept;
        }
      }
      cfg.calLastSyncAt = B.nowIso();
      B.saveState(app.state);
      app.render();
      if (!silent) app.toast("Kalender synchronisiert (" + imported + " importiert, " + exported + " exportiert)");
      return { ok: true, exported: exported, imported: imported };
    } catch (e) {
      if (!silent) app.toast("Kalender-Sync fehlgeschlagen.");
      return { ok: false };
    } finally {
      _nativeSyncBusy = false;
    }
  }

  function openSyncSheet(replace) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var cfg = app.state.syncConfig = app.state.syncConfig || {};
    var hasNative = hasNativeCalBridge();
    var hasPerm = hasNative && global.RemkAndroidBridge.hasCalendarPermission();
    var dir = cfg.calSyncDirection || "two_way";

    // Android-Kalender-Checkliste laden
    var calListHtml = "";
    if (hasNative && hasPerm && typeof global.RemkAndroidBridge.listDeviceCalendarsNative === "function") {
      var calRes = JSON.parse(global.RemkAndroidBridge.listDeviceCalendarsNative() || "{}");
      var cals = (calRes && calRes.ok && Array.isArray(calRes.calendars)) ? calRes.calendars : [];
      var selIds = Array.isArray(cfg.calSelectedDeviceIds) ? cfg.calSelectedDeviceIds : null;
      if (cals.length) {
        calListHtml =
          '<div class="ios-sec-lbl">Welche Handy-Kalender importieren?</div>' +
          '<div class="calm-card" style="padding:8px 10px;margin-bottom:10px;">' +
            cals.map(function (c) {
              var checked = !selIds || !selIds.length || selIds.indexOf(c.id) >= 0;
              return '<label class="chk-line" style="padding:6px 0;"><input type="checkbox" name="cal_dev_pick" value="' + c.id + '" ' + (checked ? "checked" : "") + ' onchange="REMK_MOD_KALENDER.saveDeviceCalSelection()">' +
                '<span class="dot" style="background:' + esc(c.color || "#10B981") + ';"></span>' +
                '<span style="flex:1;"><strong>' + esc(c.name) + '</strong>' + (c.account ? ' <span style="font-size:0.7rem;color:var(--text-muted);">(' + esc(c.account) + ')</span>' : '') + '</span></label>';
            }).join("") +
          '</div>';
      }
    }

    // Schichtplan-Anker
    var admin = (app.state.members || []).find(function (m) { return m && Array.isArray(m.shiftPattern) && m.shiftPattern.length >0; }) || app.getActiveUser();
    var patStr = (admin && Array.isArray(admin.shiftPattern)) ? admin.shiftPattern.join(",") : "";
    var ancStr = (admin && admin.shiftAnchorDate) ? admin.shiftAnchorDate : B.todayIso(0);

    var body =
      '<div class="ios-sec-lbl">Eigene Kalender-Ebenen (TimeTree-Stil)</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          (app.state.calendarLayers || []).map(function (l) { return '<span class="pill-btn" style="cursor:default;"><span class="dot" style="background:' + l.color + '"></span>' + esc(l.name) + '</span>'; }).join("") +
        '</div>' +
        '<div style="display:flex;gap:6px;">' +
          '<input class="input" id="f_new_layer_name" placeholder="Neuer Kalender (z. B. Kinder, Urlaub)">' +
          '<select class="input" id="f_new_layer_col" style="max-width:110px;"><option value="#0284C7">Blau</option><option value="#059669">Grün</option><option value="#7C3AED">Violett</option><option value="#E11D48">Rot</option></select>' +
          '<button type="button" class="btn sm primary" onclick="REMK_MOD_KALENDER.addCalendarLayer()">+</button>' +
        '</div>' +
      '</div>' +
      '<div class="ios-sec-lbl">Handy-Kalender (Stiller 2-Wege-Sync)</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
        (hasNative
          ? ((!hasPerm ? '<button type="button" class="btn primary sm" style="width:100%;margin-bottom:8px;" onclick="REMK_MOD_KALENDER.requestNativePermission()">Kalender-Zugriff erlauben</button>' : '') +
            '<div class="field"><label>Privatsphäre meiner Handy-Termine in der Familie</label>' +
              '<div class="studio-seg" style="margin-bottom:6px;">' +
                '<button type="button" class="studio-seg-btn ' + (((cfg.deviceCalPrivacy || "private") === "private") ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setDeviceCalPrivacy(\'private\')">Nur ich</button>' +
                '<button type="button" class="studio-seg-btn ' + ((cfg.deviceCalPrivacy === "busy_partner") ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setDeviceCalPrivacy(\'busy_partner\')">Partner: Belegt</button>' +
                '<button type="button" class="studio-seg-btn ' + ((cfg.deviceCalPrivacy === "family") ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setDeviceCalPrivacy(\'family\')">Familie</button>' +
              '</div></div>' +
            '<div class="field"><label>Sync-Richtung</label><select id="cal_native_dir" onchange="REMK_MOD_KALENDER.setNativeDirection(this.value)">' +
              '<option value="two_way" ' + (dir === "two_way" ? "selected" : "") + '>2-Wege (RE:MK ↔ Handy-Kalender)</option>' +
              '<option value="export" ' + (dir === "export" ? "selected" : "") + '>Nur Export (RE:MK → Handy)</option>' +
            '</select></div>' +
            '<button type="button" class="btn primary sm" style="width:100%;" onclick="REMK_MOD_KALENDER.syncNativeCalendar(false)">↻ Jetzt abgleichen</button>')
          : '<div style="font-size:0.78rem;color:var(--text-muted);">Handy-Kalender-Sync ist in der installierten Android-App verfügbar.</div>') +
      '</div>' +
      calListHtml +
      '<div class="ios-sec-lbl">Schichtplan (fester Datums-Anker)</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
        '<div class="field"><label>Rhythmus (Komma-getrennt: F, S, N, Frei)</label><input class="input" id="f_sh_pat" value="' + esc(patStr) + '" placeholder="z. B. F,F,S,S,N,N,Frei,Frei"></div>' +
        '<div class="field"><label>Startdatum von Tag 1 (bleibt fest verankert)</label><input type="date" class="input" id="f_sh_anc" value="' + esc(ancStr) + '"></div>' +
        '<button type="button" class="btn sm cyan" style="width:100%;" onclick="REMK_MOD_KALENDER.saveShiftConfig()">Schichtplan speichern</button>' +
      '</div>';

    app.openSheet("Kalender-Einstellungen", body, { replace: !!replace });
  }

  function saveDeviceCalSelection() {
    var app = global.REMK_APP;
    var ids = Array.from(document.querySelectorAll('input[name="cal_dev_pick"]:checked')).map(function (el) { return parseInt(el.value, 10); }).filter(function (n) { return !isNaN(n) && n >0; });
    app.state.syncConfig = app.state.syncConfig || {};
    app.state.syncConfig.calSelectedDeviceIds = ids;
    global.REMK_BRIDGE.saveState(app.state);
  }

  function saveShiftConfig() {
    var app = global.REMK_APP;
    var raw = String((document.getElementById("f_sh_pat") && document.getElementById("f_sh_pat").value) || "").trim();
    var anc = String((document.getElementById("f_sh_anc") && document.getElementById("f_sh_anc").value) || global.REMK_BRIDGE.todayIso(0));
    var target = (app.state.members || []).find(function (m) { return m && Array.isArray(m.shiftPattern) && m.shiftPattern.length >0; }) || app.getActiveUser();
    if (!target) return;
    target.shiftPattern = raw ? raw.split(",").map(function (x) { return x.trim(); }).filter(Boolean) : [];
    target.shiftAnchorDate = anc;
    app.commit("Schichtplan mit festem Startdatum gespeichert");
  }

  function triggerSilentAutoSyncIfDue(app) {
    if (!_autoSyncHookedV437 && typeof document !== "undefined") {
      _autoSyncHookedV437 = true;
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden && global.REMK_APP) triggerSilentAutoSyncIfDue(global.REMK_APP);
      });
    }
    var cfg = app && app.state && app.state.syncConfig;
    if (!cfg || cfg.calAutoSync === false || !hasNativeCalBridge()) return;
    if (!global.RemkAndroidBridge.hasCalendarPermission()) return;
    var now = Date.now();
    if (now - _lastAutoSyncMs < 45000) return;
    _lastAutoSyncMs = now;
    setTimeout(function () {
      syncNativeCalendar(true);
      if (global.REMK_BRIDGE && global.REMK_BRIDGE.sbSyncFriendsCalendarEvents) {
        global.REMK_BRIDGE.sbSyncFriendsCalendarEvents(app.state);
      }
    }, 300);
  }

  function requestNativePermission() {
    if (!hasNativeCalBridge()) return;
    var app = global.REMK_APP;
    if (app && app.state) {
      app.state.syncConfig = app.state.syncConfig || {};
      app.state.syncConfig.calAutoSync = true;
      app.state.syncConfig.calSyncDirection = "two_way";
      global.REMK_BRIDGE.saveState(app.state);
    }
    global.RemkAndroidBridge.requestCalendarPermission();
    setTimeout(function () {
      if (hasNativeCalBridge() && global.RemkAndroidBridge.hasCalendarPermission()) {
        syncNativeCalendar(true);
        if (app) app.toast("Stiller 2-Wege-Kalender-Sync aktiv!");
      }
      openSyncSheet(true);
    }, 1800);
  }

  function setDeviceCalPrivacy(val) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    app.state.syncConfig = app.state.syncConfig || {};
    app.state.syncConfig.deviceCalPrivacy = val || "private";
    app.commit("Kalender-Privatsphäre aktualisiert");
    if (hasNativeCalBridge() && global.RemkAndroidBridge.hasCalendarPermission()) {
      syncNativeCalendar(true);
    }
    openSyncSheet(true);
  }

  function setLayer(lid) {
    activeLayerId = lid || "all";
    global.REMK_APP.render();
  }

  function toggleMonthBarMode() {
    var app = global.REMK_APP;
    app.state.syncConfig = app.state.syncConfig || {};
    app.state.syncConfig.calMonthBarMode = (app.state.syncConfig.calMonthBarMode === "dots") ? "bars" : "dots";
    app.commit();
  }

  function addCalendarLayer() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var inp = document.getElementById("f_new_layer_name");
    var col = document.getElementById("f_new_layer_col");
    var name = inp ? String(inp.value || "").trim() : "";
    if (!name) { app.toast("Bitte Kalender-Namen eingeben."); return; }
    app.state.calendarLayers = app.state.calendarLayers || [];
    app.state.calendarLayers.push({ id: B.uid("layer"), name: name, color: (col && col.value) || "#0284C7", defaultVis: "family" });
    app.commit("Kalender-Ebene „" + name + "“ erstellt");
    openSyncSheet(true);
  }

  function openFriendsCalSheet(replace) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var fCals = Array.isArray(app.state.friendsCalendars) ? app.state.friendsCalendars : [];
    var cards = fCals.length ? fCals.map(function (fc) {
      var mCount = Array.isArray(fc.members) ? fc.members.length : 1;
      return '<div class="calm-card" style="padding:12px;margin-bottom:10px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div style="display:flex;align-items:center;gap:8px;"><span class="dot" style="width:11px;height:11px;background:' + esc(fc.color || "#7C3AED") + ';"></span><div><strong>' + esc(fc.title) + '</strong><div style="font-size:0.72rem;color:var(--text-muted);">' + mCount + ' Teilnehmer · Isoliert</div></div></div>' +
          '<span class="tag emerald">Privat getrennt</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:11px;background:var(--surface-2);margin-bottom:8px;">' +
          '<strong style="font-family:monospace;font-size:0.94rem;letter-spacing:0.05em;">' + esc(fc.inviteCode) + '</strong>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn sm primary" onclick="REMK_MOD_KALENDER.shareFriendCode(\'' + esc(fc.id) + '\')">Code teilen</button>' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.exportFriendsIcs(\'' + esc(fc.id) + '\')">.ics</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join("") : '<div class="empty-msg">Noch kein separater Freunde-Kalender angelegt.</div>';

    var body =
      '<div class="ctx-tip-banner" style="margin-bottom:12px;"><span class="ctx-tip-ico">' + B.ICONS.shield + '</span><div class="ctx-tip-txt"><strong>Strikt isoliert:</strong> Freunde sehen nur Termine &amp; Chat dieses Kalenders — niemals euren Haushalt, Finanzen oder Kinder.</div></div>' +
      cards +
      '<div class="ios-sec-lbl">Neuen Freunde-Kalender erstellen</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:12px;">' +
        '<div class="f-grid" style="margin-bottom:8px;">' +
          '<input class="input" id="f_fcal_title" placeholder="z. B. Freunde &amp; Freizeit, Urlaub 2027">' +
          '<select class="input" id="f_fcal_col"><option value="#7C3AED">Violett</option><option value="#0284C7">Blau</option><option value="#059669">Grün</option><option value="#EA580C">Orange</option></select>' +
        '</div>' +
        '<button type="button" class="btn primary" style="width:100%;" onclick="REMK_MOD_KALENDER.createFriendsCal()">Freunde-Kalender &amp; F-Code erstellen</button>' +
      '</div>' +
      '<div class="ios-sec-lbl">Mit F-Code beitreten</div>' +
      '<div class="calm-card" style="padding:12px;">' +
        '<div style="display:flex;gap:8px;">' +
          '<input class="input" id="f_fcal_join" placeholder="F-XXXX-XX" style="text-transform:uppercase;font-family:monospace;">' +
          '<button type="button" class="btn cyan" onclick="REMK_MOD_KALENDER.joinFriendsCal()">Beitreten</button>' +
        '</div>' +
      '</div>';
    app.openSheet("Freunde-Kalender", body, { replace: !!replace });
  }

  async function createFriendsCal() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var title = (document.getElementById("f_fcal_title") && document.getElementById("f_fcal_title").value || "").trim() || "Freunde & Freizeit";
    var col = (document.getElementById("f_fcal_col") && document.getElementById("f_fcal_col").value) || "#7C3AED";
    var res = await B.sbCreateFriendsCalendar(app.state, title, col);
    if (res && res.ok) {
      app.toast("Freunde-Kalender erstellt · Code: " + res.calendar.inviteCode);
      openFriendsCalSheet(true);
    }
  }

  async function joinFriendsCal() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var code = (document.getElementById("f_fcal_join") && document.getElementById("f_fcal_join").value || "").trim();
    var u = app.getActiveUser();
    var res = await B.sbJoinFriendsCalendarByCode(app.state, code, u ? u.name : "Ich");
    if (res && res.ok) {
      if (B.sbSyncFriendsCalendarEvents) await B.sbSyncFriendsCalendarEvents(app.state);
      app.toast("Kalender „" + res.calendar.title + "“ verbunden!");
      openFriendsCalSheet(true);
    } else {
      app.toast((res && res.message) || "Code ungültig");
    }
  }

  function shareFriendCode(fcalId) {
    var app = global.REMK_APP;
    var fc = (app.state.friendsCalendars || []).find(function (c) { return c.id === fcalId; });
    if (!fc) return;
    var msg = "Tritt unserem separaten RE:MK Freunde-Kalender „" + fc.title + "“ bei (100 % getrennt vom Haushalt): Code " + fc.inviteCode;
    if (navigator.share) {
      navigator.share({ title: fc.title, text: msg }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(function () { app.toast("Einladungs-Code kopiert!"); });
    } else {
      app.toast("Code: " + fc.inviteCode);
    }
  }

  function exportFriendsIcs(fcalId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var fc = (app.state.friendsCalendars || []).find(function (c) { return c.id === fcalId; });
    if (!fc) return;
    var evs = (app.state.kalender || []).filter(function (e) { return e && e.friendCalId === fcalId; });
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//REMK//FREUNDE//DE", "X-WR-CALNAME:" + fc.title];
    evs.forEach(function (ev) {
      var d = String(ev.date || "").replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + ev.id + "@remk.eu", "DTSTART;VALUE=DATE:" + d, "SUMMARY:" + ev.title, "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    var b64 = btoa(unescape(encodeURIComponent(lines.join("\r\n"))));
    B.openMediaFileSmart("REMK_Freunde_" + fc.inviteCode + ".ics", "text/calendar", "data:text/calendar;base64," + b64, false);
    app.toast(".ics-Kalenderdatei für Freunde ohne App erstellt");
  }

  function setNativeDirection(dir) {
    global.REMK_APP.state.syncConfig = global.REMK_APP.state.syncConfig || {};
    global.REMK_APP.state.syncConfig.calSyncDirection = dir === "export" ? "export" : "two_way";
    global.REMK_APP.commit("Sync-Richtung gespeichert");
  }

  function exportIcs(id) {
    var app = global.REMK_APP;
    var ev = (app.state.kalender || []).find(function (x) { return x.id === id; });
    if (!ev) return;
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//REMK//HUB//DE", "BEGIN:VEVENT",
      "UID:" + ev.id + "@remk.eu",
      "DTSTART:" + ev.date.replace(/-/g, "") + "T" + (ev.time || "09:00").replace(":", "") + "00",
      "SUMMARY:" + ev.title, "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    var b64 = btoa(unescape(encodeURIComponent(ics)));
    global.REMK_BRIDGE.openMediaFileSmart("REMK_" + ev.date + ".ics", "text/calendar", "data:text/calendar;base64," + b64, false);
    app.toast(".ics-Datei erstellt");
  }

  global.REMK_MOD_KALENDER = {
    render: render,
    renderEventRow: renderEventCard,
    getShiftForIso: getShiftForIso,
    shiftBadgeHtml: shiftBadgeHtml,
    formatDateDe: formatDateDe,
    selectDate: function (d) { selectedDate = d; global.REMK_APP.render(); },
    setSource: function (src) { sourceFilter = src; global.REMK_APP.render(); },
    setPerson: function (p) { filterPerson = p; global.REMK_APP.render(); },
    toggleRoutines: function () { hideRoutines = !hideRoutines; global.REMK_APP.render(); },
    setView: function (v) { viewMode = v; global.REMK_APP.render(); },
    setHorizon: function (d) { deadlineHorizon = d; global.REMK_APP.render(); },
    shiftMonth: function (delta) { monthOffset += delta; global.REMK_APP.render(); },
    jumpToday: function () { monthOffset = 0; selectedDate = global.REMK_BRIDGE.todayIso(0); global.REMK_APP.render(); },
    openDetail: openDetail, respondRsvp: respondRsvp, saveComment: saveComment,
    quickMoveEvent: quickMoveEvent, copyDeviceToHub: copyDeviceToHub,
    openForm: openForm, openQuickSlot: function (tm) { openForm("", tm); }, saveForm: saveForm, remove: remove,
    openSyncSheet: openSyncSheet, syncNativeCalendar: syncNativeCalendar,
    saveDeviceCalSelection: saveDeviceCalSelection, saveShiftConfig: saveShiftConfig,
    requestNativePermission: requestNativePermission, setNativeDirection: setNativeDirection,
    exportIcs: exportIcs, setLayer: setLayer, toggleMonthBarMode: toggleMonthBarMode, setDeviceCalPrivacy: setDeviceCalPrivacy, addCalendarLayer: addCalendarLayer, openFriendsCalSheet: openFriendsCalSheet, createFriendsCal: createFriendsCal, joinFriendsCal: joinFriendsCal, shareFriendCode: shareFriendCode, exportFriendsIcs: exportFriendsIcs
  };
})(window);
