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

  function getDeviceRulesKey(app) {
    var u = app && app.getActiveUser ? app.getActiveUser() : null;
    return "remk_device_cal_rules_v439_" + ((u && u.id) || "default");
  }

  function loadDeviceCalRules(app) {
    try {
      var raw = localStorage.getItem(getDeviceRulesKey(app));
      var p = raw ? JSON.parse(raw) : null;
      if (p && typeof p === "object") {
        p.byCalId = p.byCalId || {};
        return p;
      }
    } catch (e) {}
    return { configured: false, exportCalId: 0, byCalId: {} };
  }

  function saveDeviceCalRules(app, rules) {
    try { localStorage.setItem(getDeviceRulesKey(app), JSON.stringify(rules || { configured: true, exportCalId: 0, byCalId: {} })); } catch (e) {}
  }

  function getEventDisplayTitle(app, ev) {
    if (!ev) return "";
    var u = app && app.getActiveUser ? app.getActiveUser() : null;
    if (ev.source === "device" && ev.devicePrivacy === "busy_partner" && u && ev.deviceOwnerId && ev.deviceOwnerId !== u.id) {
      var owner = (app.state.members || []).find(function (m) { return m.id === ev.deviceOwnerId; });
      return "Belegt" + (owner ? (" (" + owner.name + ")") : "");
    }
    return ev.title || "";
  }

  function getFilteredEvents(app) {
    var s = app.state, u = app.getActiveUser(), B = global.REMK_BRIDGE;
    var hiddenLayers = {};
    (s.calendarLayers || []).forEach(function (l) { if (l && l.hidden) hiddenLayers[l.id] = true; });
    var combined = (s.kalender || []).concat(buildVirtualBirthdays(app));
    var seenPartnerDup = {};
    return combined.filter(function (ev) {
      if (!ev || !ev.date) return false;
      if (!B.canUserSee(u, ev.visibility, ev.personIds, ev.createdBy)) return false;
      var evL = ev.layerId || (ev.friendCalId ? ev.friendCalId : (ev.source === "device" ? "layer_private" : "layer_family"));
      if (hiddenLayers[evL] && activeLayerId !== evL) return false;
      if (activeLayerId && activeLayerId !== "all") {
        if (evL !== activeLayerId) return false;
      }
      var dupKey = ev.date + "|" + (ev.time || "") + "|" + String(ev.title || "").trim().toLowerCase();
      if (ev.source === "device" && seenPartnerDup[dupKey]) return false;
      seenPartnerDup[dupKey] = true;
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
          '<div class="cal-v2-title">' + esc(getEventDisplayTitle(app, ev)) + (global.REMK_BRIDGE.renderContextSummaryBadges ? global.REMK_BRIDGE.renderContextSummaryBadges(ev, "kalender") : "") + '</div>' +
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
          '<div class="cal-v2-title">' + esc(rem.title) + (global.REMK_BRIDGE.renderContextSummaryBadges ? global.REMK_BRIDGE.renderContextSummaryBadges(rem, "personalReminders") : "") + '</div>' +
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
          return '<span class="cal-tt-bar" style="background:' + col + ';">' + esc(getEventDisplayTitle(app, ev)) + '</span>';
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
      (app.state.verleih || []).forEach(function (v) {
        if (v && !v.returned && v.returnDue) pushItem(v.returnDue, "Rückgabe: " + v.item, "Verliehen an " + (v.person || "—"), "#F59E0B", "REMK_MOD_VERLEIH.openForm(\'" + v.id + "\')");
      });
      if (global.REMK_MOD_ZAEHLER && typeof global.REMK_MOD_ZAEHLER.getNextReadingDue === "function") {
        (app.state.zaehler || []).forEach(function (m) {
          var nextIso = global.REMK_MOD_ZAEHLER.getNextReadingDue(m);
          if (nextIso) pushItem(nextIso, "Zähler ablesen: " + m.name, "Ablese-Erinnerung", "#06B6D4", "REMK_MOD_ZAEHLER.openReading(\'" + m.id + "\')");
        });
      }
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

    if (viewMode === "deadlines") {
      return headControls + renderDeadlines(app);
    }
    if (!isGrand && sourceFilter !== "all") sourceFilter = "all";

    var layers = (Array.isArray(app.state.calendarLayers) ? app.state.calendarLayers : []).filter(function (l) { return l && !l.hidden; });
    var fCals = Array.isArray(app.state.friendsCalendars) ? app.state.friendsCalendars : [];
    var isAdult = u && (u.role === "admin" || u.role === "parent");
    var canFriendsCal = isAdult || (u && u.role === "child" && !!u.allowFriendsCal);
    var esc = global.REMK_BRIDGE.esc;

    var layerStripHtml = isGrand
      ? '<div class="h-strip" style="margin-bottom:10px;">' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'all\')">Alle Termine</button>' +
          '<button type="button" class="pill-btn ' + (sourceFilter === "rsvp" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setSource(\'rsvp\')">Einladungen</button>' +
        '</div>'
      : '<div class="h-strip" style="margin-bottom:10px;">' +
          '<button type="button" class="pill-btn ' + (activeLayerId === "all" ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'all\')">Alle</button>' +
          layers.map(function (ly) {
            return '<button type="button" class="pill-btn ' + (activeLayerId === ly.id ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'' + ly.id + '\')"><span class="dot" style="background:' + ly.color + '"></span>' + esc(ly.name) + '</button>';
          }).join("") +
          (canFriendsCal ? fCals.map(function (fc) {
            return '<button type="button" class="pill-btn ' + (activeLayerId === fc.id ? "active" : "") + '" onclick="REMK_MOD_KALENDER.setLayer(\'' + fc.id + '\')"><span class="dot" style="background:' + (fc.color || "#7C3AED") + '"></span>' + esc(fc.title) + '</button>';
          }).join("") : '') +
          (canFriendsCal ? '<button type="button" class="pill-btn" style="border-style:dashed;" onclick="REMK_MOD_KALENDER.openFriendsCalSheet()">+ Freunde</button>' : '') +
          (isKids ? '<button type="button" class="pill-btn active" onclick="REMK_MOD_KALENDER.openKidsProposalForm()">Verabredung vorschlagen</button>' : '') +
        '</div>';

    var propBanner = "";
    if (isAdult && Array.isArray(app.state.kidsProposals) && app.state.kidsProposals.length) {
      var openProps = app.state.kidsProposals.filter(function (p) { return p && p.status === "pending"; });
      if (openProps.length) {
        propBanner = '<div class="calm-card" style="padding:10px 12px;margin-bottom:10px;border-color:rgba(255,94,0,0.38);">' +
          '<div style="font-size:0.72rem;font-weight:800;color:var(--orange);text-transform:uppercase;margin-bottom:6px;">Termin-Vorschlag vom Kind (' + openProps.length + ')</div>' +
          openProps.map(function (p) {
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--border);">' +
              '<div><div style="font-size:0.84rem;font-weight:800;">' + esc(p.childName || "Kind") + ': ' + esc(p.title) + '</div>' +
              '<div style="font-size:0.72rem;color:var(--text-muted);">' + formatDateDe(p.date) + (p.time ? (' · ' + esc(p.time)) : '') + (p.note ? (' · ' + esc(p.note)) : '') + '</div></div>' +
              '<div style="display:flex;gap:4px;">' +
                '<button type="button" class="btn sm primary" onclick="REMK_MOD_KALENDER.approveKidsProposal(\'' + esc(p.id) + '\')">✓</button>' +
                '<button type="button" class="btn sm danger" onclick="REMK_MOD_KALENDER.declineKidsProposal(\'' + esc(p.id) + '\')">✕</button>' +
              '</div></div>';
          }).join("") +
        '</div>';
      }
    }

    var body = viewMode === "month" ? renderMonthView(app, visEvs) : renderAgendaView(app, visEvs);
    return headControls + layerStripHtml + propBanner + body;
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
      (!isDev ? B.renderContextBar(app.state, "kalender", ev.id, { readOnly: !canEdit }) : '') +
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
      ? '<div class="field"><label>Kalender</label><select id="f_ev_layer">' + layerOpts + '</select></div>' +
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

    var photoBtnHtml = (!isDev && app.canUsePhotoAiV447 && app.canUsePhotoAiV447())
      ? '<div class="photo-ai-strip">' +
          '<input type="file" id="f_ev_photo_ai" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_KALENDER.onEventPhotoScan(this)">' +
          '<button type="button" class="btn sm cyan" style="width:100%;" onclick="document.getElementById(\'f_ev_photo_ai\').click()">Aus Foto ausfüllen (Elternbrief / Einladung)</button>' +
        '</div>'
      : '';
    var body =
      photoBtnHtml +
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
    var cat = (pickedFriendCal && pickedFriendCal.title) || (pickedLayer && pickedLayer.name) || "Familie";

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
      var cfg = app.state.syncConfig = app.state.syncConfig || {};
      var rules = loadDeviceCalRules(app);
      var u = app.getActiveUser();
      var myUid = (u && u.id) || "u_me";
      var exported = 0, imported = 0;

      var targetExpCalId = parseInt(rules.exportCalId || 0, 10) || 0;
      if (targetExpCalId > 0) {
        var expPayload = JSON.stringify(buildNativeExportEvents(app));
        var rawExp = (typeof b.syncHubCalendarEventsToTargetNative === "function")
          ? b.syncHubCalendarEventsToTargetNative(expPayload, targetExpCalId)
          : b.syncHubCalendarEventsNative(expPayload);
        var expRes = JSON.parse(rawExp || "{}");
        if (expRes && expRes.ok) exported = expRes.syncedCount || 0;
      }

      var enabledIds = Object.keys(rules.byCalId || {}).filter(function (k) {
        return rules.byCalId[k] && rules.byCalId[k].enabled === true;
      }).map(function (k) { return parseInt(k, 10); }).filter(function (n) { return !isNaN(n) && n > 0; });

      var kept = (app.state.kalender || []).filter(function (x) {
        if (!x) return false;
        if (x.source !== "device") return true;
        return !!(x.deviceOwnerId && x.deviceOwnerId !== myUid);
      });

      if (enabledIds.length > 0) {
        var startMs = new Date(B.todayIso(-7) + "T00:00:00").getTime();
        var endMs = new Date(B.todayIso(120) + "T23:59:59").getTime();
        var rawImp = (typeof b.readDeviceCalendarEventsFilteredNative === "function")
          ? b.readDeviceCalendarEventsFilteredNative(startMs, endMs, JSON.stringify(enabledIds))
          : b.readDeviceCalendarEventsNative(startMs, endMs);
        var impRes = JSON.parse(rawImp || "{}");
        if (impRes && impRes.ok && Array.isArray(impRes.events)) {
          impRes.events.forEach(function (de) {
            if (!de || !de.title || !de.date) return;
            var cidStr = String(de.calendarId || 0);
            var rCal = (rules.byCalId && rules.byCalId[cidStr]) || null;
            if (!rCal || !rCal.enabled) return;
            var privMode = rCal.privacy || "private";
            var targetLayer = rCal.targetLayerId || "layer_private";
            var visMap = privMode === "family" ? "family" : (privMode === "busy_partner" ? "parents" : "private");
            kept.push({
              id: "dev_" + myUid + "_" + cidStr + "_" + String(de.eventId || de.extId || B.uid("d")),
              eventId: de.eventId || 0,
              source: "device",
              deviceOwnerId: myUid,
              devicePrivacy: privMode,
              calendarId: de.calendarId || 0,
              calendarName: de.calendarName || "Handy-Kalender",
              calendarColor: de.calendarColor || "#2563EB",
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
              layerId: targetLayer,
              visibility: visMap,
              personIds: [myUid],
              createdBy: myUid,
              requiresRsvp: false,
              rsvp: {},
              comments: []
            });
            imported++;
          });
        }
      }
      app.state.kalender = kept;
      cfg.calLastSyncAt = B.nowIso();
      B.saveState(app.state);
      app.render();
      if (!silent) {
        app.toast("Kalender synchronisiert (" + imported + " importiert" + (exported > 0 ? (", " + exported + " exportiert") : "") + ")");
      }
      return { ok: true, exported: exported, imported: imported };
    } catch (e) {
      if (!silent) app.toast("Kalender-Sync fehlgeschlagen");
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
    var rules = loadDeviceCalRules(app);
    var layers = Array.isArray(app.state.calendarLayers) ? app.state.calendarLayers : [];

    var layerRowsHtml = layers.map(function (l) {
      var isMain = l.id === "layer_family";
      return '<div class="cal-layer-row">' +
        '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">' +
          '<span class="dot" style="width:11px;height:11px;background:' + esc(l.color) + ';flex-shrink:0;"></span>' +
          '<span style="font-size:0.86rem;font-weight:800;' + (l.hidden ? 'opacity:0.45;text-decoration:line-through;' : '') + '">' + esc(l.name) + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.toggleLayerHidden(\'' + esc(l.id) + '\')">' + (l.hidden ? "Zeigen" : "Aus") + '</button>' +
          (!isMain ? '<button type="button" class="btn sm" onclick="REMK_MOD_KALENDER.renameCalendarLayer(\'' + esc(l.id) + '\')">Name</button>' : '') +
          (!isMain ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_KALENDER.deleteCalendarLayer(\'' + esc(l.id) + '\')">✕</button>' : '') +
        '</div>' +
      '</div>';
    }).join("");

    var devSyncHtml = "";
    if (!hasNative) {
      devSyncHtml = '<div style="font-size:0.78rem;color:var(--text-muted);">Direkter 2-Wege-Handy-Sync ist in der Android-App verfügbar. Im Browser/iPhone kannst du unten .ics-Kalender importieren.</div>';
    } else if (!hasPerm) {
      devSyncHtml =
        '<div style="font-size:0.78rem;color:var(--text-2);margin-bottom:8px;">Erlaube einmalig den Kalender-Zugriff — danach wählst du selbst gezielt aus, welche Konten (Gmail, Samsung, Outlook) synchronisiert werden.</div>' +
        '<button type="button" class="btn primary sm" style="width:100%;" onclick="REMK_MOD_KALENDER.requestNativePermission()">Kalender-Zugriff erlauben</button>';
    } else {
      var calRes = (typeof global.RemkAndroidBridge.listDeviceCalendarsNative === "function")
        ? JSON.parse(global.RemkAndroidBridge.listDeviceCalendarsNative() || "{}")
        : { ok: false, calendars: [] };
      var cals = (calRes && calRes.ok && Array.isArray(calRes.calendars)) ? calRes.calendars : [];
      var writableCals = cals.filter(function (c) { return c && c.writable !== false; });
      var expOpts = '<option value="0" ' + (!rules.exportCalId ? "selected" : "") + '>Nur lesen (RE:MK schreibt nicht zurück)</option>' +
        writableCals.map(function (c) {
          var accHint = c.account ? (" · " + c.account) : "";
          return '<option value="' + c.id + '" ' + (String(rules.exportCalId) === String(c.id) ? "selected" : "") + '>' + esc(c.name + accHint) + '</option>';
        }).join("");

      var devCards = cals.length ? cals.map(function (c) {
        var cid = String(c.id);
        var rc = (rules.byCalId && rules.byCalId[cid]) || { enabled: false, targetLayerId: "layer_private", privacy: "private" };
        var layerSelOpts = layers.map(function (ly) {
          return '<option value="' + esc(ly.id) + '" ' + ((rc.targetLayerId || "layer_private") === ly.id ? "selected" : "") + '>Ebene: ' + esc(ly.name) + '</option>';
        }).join("");
        return '<div class="cal-dev-rule-card">' +
          '<label class="studio-switch-row" style="padding:0;border:none;">' +
            '<span style="min-width:0;flex:1;"><span style="display:inline-flex;align-items:center;gap:6px;"><span class="dot" style="background:' + esc(c.color || "#2563EB") + ';"></span><strong>' + esc(c.name) + '</strong></span>' +
            (c.account ? '<div style="font-size:0.71rem;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;">' + esc(c.account) + '</div>' : '') + '</span>' +
            '<span class="studio-switch"><input type="checkbox" ' + (rc.enabled ? "checked" : "") + ' onchange="REMK_MOD_KALENDER.updateDeviceCalRule(\'' + cid + '\',\'enabled\',this.checked)"><span class="studio-switch-track"></span></span>' +
          '</label>' +
          (rc.enabled
            ? '<div class="cal-dev-rule-opts">' +
                '<select class="input" onchange="REMK_MOD_KALENDER.updateDeviceCalRule(\'' + cid + '\',\'targetLayerId\',this.value)">' + layerSelOpts + '</select>' +
                '<select class="input" onchange="REMK_MOD_KALENDER.updateDeviceCalRule(\'' + cid + '\',\'privacy\',this.value)">' +
                  '<option value="private" ' + (rc.privacy === "private" ? "selected" : "") + '>Nur ich</option>' +
                  '<option value="busy_partner" ' + (rc.privacy === "busy_partner" ? "selected" : "") + '>Partner: Belegt</option>' +
                  '<option value="family" ' + (rc.privacy === "family" ? "selected" : "") + '>Familie</option>' +
                '</select>' +
              '</div>'
            : '') +
        '</div>';
      }).join("") : '<div class="empty-msg">Keine sichtbaren Handy-Kalender gefunden.</div>';

      devSyncHtml =
        '<div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:8px;">Jede Person steuert ihre Konten lokal auf dem eigenen Gerät. Abgewählte Konten werden sofort ausgeblendet.</div>' +
        '<div class="calm-card" style="padding:0;overflow:hidden;margin-bottom:10px;">' + devCards + '</div>' +
        '<div class="field" style="margin-bottom:8px;"><label>RE:MK-Termine zurückschreiben in (Export-Ziel)</label>' +
          '<select id="cal_export_target" onchange="REMK_MOD_KALENDER.setExportTargetCal(this.value)">' + expOpts + '</select>' +
        '</div>' +
        '<label class="studio-switch-row" style="padding:6px 0;border:none;">' +
          '<span>Stiller Auto-Sync beim Öffnen</span>' +
          '<span class="studio-switch"><input type="checkbox" ' + (cfg.calAutoSync !== false ? "checked" : "") + ' onchange="REMK_MOD_KALENDER.toggleCalAutoSync(this.checked)"><span class="studio-switch-track"></span></span>' +
        '</label>' +
        '<button type="button" class="btn primary sm" style="width:100%;margin-top:8px;" onclick="REMK_MOD_KALENDER.syncNativeCalendar(false)">Jetzt synchronisieren</button>';
    }

    var admin = (app.state.members || []).find(function (m) { return m && Array.isArray(m.shiftPattern) && m.shiftPattern.length > 0; }) || app.getActiveUser();
    var patStr = (admin && Array.isArray(admin.shiftPattern)) ? admin.shiftPattern.join(",") : "";
    var ancStr = (admin && admin.shiftAnchorDate) ? admin.shiftAnchorDate : B.todayIso(0);

    var icsTargetOpts = layers.map(function (l) {
      return '<option value="' + esc(l.id) + '">' + esc(l.name) + '</option>';
    }).join("");

    var body =
      '<div class="ios-sec-lbl">Meine Kalender (Umbenennen &amp; Entfernen)</div>' +
      '<div class="calm-card" style="padding:0;overflow:hidden;margin-bottom:8px;">' + layerRowsHtml + '</div>' +
      '<div class="calm-card" style="padding:10px;margin-bottom:12px;">' +
        '<div style="display:flex;gap:6px;">' +
          '<input class="input" id="f_new_layer_name" placeholder="Neuer Kalender (z. B. Arbeit, Sport)">' +
          '<select class="input" id="f_new_layer_col" style="max-width:102px;"><option value="#2563EB">Blau</option><option value="#059669">Grün</option><option value="#7C3AED">Violett</option><option value="#EA580C">Orange</option><option value="#E11D48">Rot</option></select>' +
          '<button type="button" class="btn sm primary" onclick="REMK_MOD_KALENDER.addCalendarLayer()">+</button>' +
        '</div>' +
      '</div>' +

      '<div class="ios-sec-lbl">Handy- &amp; Gmail-Konten synchronisieren</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:12px;">' + devSyncHtml + '</div>' +

      '<div class="ios-sec-lbl">Externe .ics-Datei importieren (Verein, Müll, TimeTree)</div>' +
      '<div class="calm-card" style="padding:12px;margin-bottom:12px;">' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<select class="input" id="f_ics_target_layer" style="flex:1;">' + icsTargetOpts + '</select>' +
          '<label class="btn sm cyan" style="cursor:pointer;white-space:nowrap;">.ics wählen<input type="file" accept=".ics,text/calendar" style="display:none;" onchange="REMK_MOD_KALENDER.importIcsFile(this)"></label>' +
        '</div>' +
      '</div>' +

      '<div class="ios-sec-lbl">Schichtplan-Zyklus (optional)</div>' +
      '<div class="calm-card" style="padding:12px;">' +
        '<div class="field"><label>Schichtfolge (kommagetrennt)</label><input class="input" id="f_sh_pat" value="' + esc(patStr) + '" placeholder="F,F,S,S,N,N,Frei"></div>' +
        '<div class="field"><label>Startdatum (Tag 1 der Folge)</label><input type="date" class="input" id="f_sh_anc" value="' + esc(ancStr) + '"></div>' +
        '<button type="button" class="btn sm" style="width:100%;" onclick="REMK_MOD_KALENDER.saveShiftConfig()">Schichtplan speichern</button>' +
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

  function updateDeviceCalRule(calIdStr, field, val) {
    var app = global.REMK_APP;
    var rules = loadDeviceCalRules(app);
    rules.configured = true;
    rules.byCalId[calIdStr] = Object.assign({ enabled: false, targetLayerId: "layer_private", privacy: "private" }, rules.byCalId[calIdStr] || {});
    rules.byCalId[calIdStr][field] = val;
    saveDeviceCalRules(app, rules);
    syncNativeCalendar(true);
    openSyncSheet(true);
  }

  function setExportTargetCal(val) {
    var app = global.REMK_APP;
    var rules = loadDeviceCalRules(app);
    rules.configured = true;
    rules.exportCalId = parseInt(val || "0", 10) || 0;
    saveDeviceCalRules(app, rules);
    if (rules.exportCalId > 0) syncNativeCalendar(true);
    app.toast(rules.exportCalId > 0 ? "Export-Zielkalender gespeichert" : "Nur-Lesen aktiv (kein Rückschreiben)");
  }

  function toggleCalAutoSync(on) {
    var app = global.REMK_APP;
    app.state.syncConfig = app.state.syncConfig || {};
    app.state.syncConfig.calAutoSync = !!on;
    app.commit(on ? "Stiller Auto-Sync aktiv" : "Auto-Sync pausiert");
  }

  function toggleLayerHidden(lid) {
    var app = global.REMK_APP;
    var l = (app.state.calendarLayers || []).find(function (x) { return x.id === lid; });
    if (!l) return;
    l.hidden = !l.hidden;
    if (l.hidden && activeLayerId === lid) activeLayerId = "all";
    app.commit(l.hidden ? (l.name + " ausgeblendet") : (l.name + " eingeblendet"));
    openSyncSheet(true);
  }

  function renameCalendarLayer(lid) {
    var app = global.REMK_APP;
    var l = (app.state.calendarLayers || []).find(function (x) { return x.id === lid; });
    if (!l) return;
    app.openPromptSheet("Kalender umbenennen", "Neuer Name", l.name, "z. B. Arbeit, Sport", function (val) {
      if (!val || !val.trim()) return;
      l.name = val.trim();
      app.commit("Kalender umbenannt");
      openSyncSheet(true);
    }, { confirmText: "Speichern" });
  }

  function deleteCalendarLayer(lid) {
    var app = global.REMK_APP;
    if (lid === "layer_family") return;
    var l = (app.state.calendarLayers || []).find(function (x) { return x.id === lid; });
    if (!l) return;
    app.openConfirmSheet("Kalender „" + l.name + "“ entfernen?", "Bestehende Termine bleiben erhalten und werden dem Hauptkalender zugeordnet.", function () {
      app.state.calendarLayers = (app.state.calendarLayers || []).filter(function (x) { return x.id !== lid; });
      (app.state.kalender || []).forEach(function (ev) { if (ev && ev.layerId === lid) ev.layerId = "layer_family"; });
      if (activeLayerId === lid) activeLayerId = "all";
      app.commit("Kalender entfernt");
      openSyncSheet(true);
    }, { confirmText: "Entfernen", danger: true });
  }

  function deleteFriendsCal(fcalId) {
    var app = global.REMK_APP;
    var fc = (app.state.friendsCalendars || []).find(function (c) { return c.id === fcalId; });
    if (!fc) return;
    app.openConfirmSheet("Freunde-Kalender verlassen?", "„" + fc.title + "“ wird aus deiner Ansicht entfernt.", function () {
      app.state.friendsCalendars = (app.state.friendsCalendars || []).filter(function (c) { return c.id !== fcalId; });
      app.state.kalender = (app.state.kalender || []).filter(function (e) { return !e || e.friendCalId !== fcalId; });
      if (activeLayerId === fcalId) activeLayerId = "all";
      app.commit("Freunde-Kalender entfernt");
      openFriendsCalSheet(true);
    }, { confirmText: "Entfernen", danger: true });
  }

  function importIcsFile(inputEl) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    var layerId = (document.getElementById("f_ics_target_layer") && document.getElementById("f_ics_target_layer").value) || "layer_family";
    var layerObj = (app.state.calendarLayers || []).find(function (l) { return l.id === layerId; });
    var reader = new FileReader();
    reader.onload = function (ev) {
      var text = String(ev.target.result || "").replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
      var blocks = text.split(/BEGIN:VEVENT/i).slice(1);
      var added = 0;
      var u = app.getActiveUser();
      blocks.forEach(function (blk) {
        var sumM = blk.match(/SUMMARY[^:]*:([^\r\n]+)/i);
        var dtM = blk.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/i);
        if (!sumM || !dtM) return;
        var title = sumM[1].replace(/\\,/g, ",").replace(/\\n/g, " ").trim();
        var dateIso = dtM[1] + "-" + dtM[2] + "-" + dtM[3];
        var timeStr = (dtM[4] && dtM[5]) ? (dtM[4] + ":" + dtM[5]) : "";
        var exists = (app.state.kalender || []).some(function (x) { return x && x.date === dateIso && x.title === title; });
        if (exists) return;
        app.state.kalender.push({
          id: B.uid("ics"),
          title: title,
          date: dateIso,
          endDate: "",
          time: timeStr,
          endTime: "",
          location: "",
          description: "Importiert (.ics)",
          layerId: layerId,
          color: (layerObj && layerObj.color) || "#FF5E00",
          category: (layerObj && layerObj.name) || "Import",
          visibility: (layerObj && layerObj.defaultVis) || "family",
          personIds: [u.id],
          createdBy: u.id,
          requiresRsvp: false,
          rsvp: {},
          comments: []
        });
        added++;
      });
      app.commit(added > 0 ? (added + " Termine aus .ics importiert!") : "Keine neuen Termine in .ics gefunden");
      if (inputEl) inputEl.value = "";
    };
    reader.readAsText(file);
  }

  function openKidsProposalForm() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var body =
      '<div style="font-size:0.82rem;color:var(--text-2);margin-bottom:10px;">Schlage Mama &amp; Papa eine Verabredung vor — sie können sie mit einem Tipp bestätigen!</div>' +
      '<div class="field"><label>Was möchtest du machen?</label><input class="input" id="f_kp_title" placeholder="z. B. Spielen bei Leo, Eis essen"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Wann?</label><input type="date" class="input" id="f_kp_date" value="' + B.todayIso(1) + '"></div>' +
        '<div class="field"><label>Uhrzeit</label><input type="time" class="input" id="f_kp_time" value="15:00"></div>' +
      '</div>' +
      '<div class="field"><label>Kurze Nachricht (optional)</label><input class="input" id="f_kp_note" placeholder="z. B. Mama von Leo holt uns ab"></div>' +
      '<button type="button" class="btn primary" style="width:100%;" onclick="REMK_MOD_KALENDER.saveKidsProposal()">An Eltern senden</button>';
    app.openSheet("Verabredung vorschlagen", body);
  }

  function saveKidsProposal() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var title = (document.getElementById("f_kp_title") && document.getElementById("f_kp_title").value || "").trim();
    if (!title) { app.toast("Bitte kurz schreiben, was du vorhast."); return; }
    var date = (document.getElementById("f_kp_date") && document.getElementById("f_kp_date").value) || B.todayIso(1);
    var time = (document.getElementById("f_kp_time") && document.getElementById("f_kp_time").value) || "";
    var note = (document.getElementById("f_kp_note") && document.getElementById("f_kp_note").value || "").trim();
    app.state.kidsProposals = app.state.kidsProposals || [];
    app.state.kidsProposals.unshift({
      id: B.uid("kp"), childId: u.id, childName: u.name,
      title: title, date: date, time: time, note: note, status: "pending", createdAt: B.nowIso()
    });
    app.closeSheet(true);
    app.commit("Vorschlag an Eltern gesendet!");
  }

  function approveKidsProposal(propId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var p = (app.state.kidsProposals || []).find(function (x) { return x && x.id === propId; });
    if (!p) return;
    p.status = "approved";
    app.state.kalender = app.state.kalender || [];
    app.state.kalender.push({
      id: B.uid("ev"), title: (p.childName ? (p.childName + ": ") : "") + p.title,
      date: p.date, endDate: "", time: p.time || "", endTime: "",
      location: "", description: p.note || "",
      layerId: "layer_family", color: "#FF5E00", category: "Familie",
      visibility: "family", personIds: [p.childId], createdBy: app.getActiveUser().id,
      requiresRsvp: false, rsvp: {}, comments: []
    });
    app.commit("Verabredung bestätigt & im Familienkalender!");
  }

  function declineKidsProposal(propId) {
    var app = global.REMK_APP;
    var p = (app.state.kidsProposals || []).find(function (x) { return x && x.id === propId; });
    if (p) p.status = "declined";
    app.commit("Vorschlag abgelehnt");
  }

  function addCalendarLayer() {
    var curLayers = (global.REMK_APP && global.REMK_APP.state && global.REMK_APP.state.calendarLayers) || [];
    if (curLayers.length >= 2 && global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("calendar_unlimited")) return;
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
            '<button type="button" class="btn sm danger" onclick="REMK_MOD_KALENDER.deleteFriendsCal(\'' + esc(fc.id) + '\')">✕</button>' +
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

  async function onEventPhotoScan(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var file = inp && inp.files && inp.files[0];
    if (!file) return;
    try {
      app.toast("Foto-KI liest Termin aus…");
      var saved = await B.saveFileToMedia(file);
      var res = await B.sbScanPhotoWithAi(app.state, saved.dataUrl, "event", "Elternbrief, Einladung oder Arzttermin");
      if (res && res.ok && res.data) {
        var d = res.data;
        var setV = function (id, val) { var el = document.getElementById(id); if (el && val) el.value = String(val); };
        setV("f_ev_title", d.title);
        if (d.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) setV("f_ev_date", d.date);
        if (d.endDate && /^\d{4}-\d{2}-\d{2}$/.test(d.endDate)) setV("f_ev_enddate", d.endDate);
        if (d.time && /^\d{2}:\d{2}$/.test(d.time)) setV("f_ev_time", d.time);
        if (d.endTime && /^\d{2}:\d{2}$/.test(d.endTime)) setV("f_ev_endtime", d.endTime);
        setV("f_ev_loc", d.location);
        setV("f_ev_desc", d.description);
        app.toast("Termin-Felder aus Foto erkannt — bitte kurz prüfen");
      } else {
        app.toast((res && res.message) || "Kein Termin im Foto erkannt.");
      }
    } catch (e) {
      app.toast((e && e.message) || "Foto konnte nicht gelesen werden.");
    }
    inp.value = "";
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
    exportIcs: exportIcs, setLayer: setLayer, toggleMonthBarMode: toggleMonthBarMode, setDeviceCalPrivacy: setDeviceCalPrivacy, addCalendarLayer: addCalendarLayer, openFriendsCalSheet: openFriendsCalSheet, createFriendsCal: createFriendsCal, joinFriendsCal: joinFriendsCal, shareFriendCode: shareFriendCode, exportFriendsIcs: exportFriendsIcs, updateDeviceCalRule: updateDeviceCalRule, setExportTargetCal: setExportTargetCal, toggleCalAutoSync: toggleCalAutoSync, toggleLayerHidden: toggleLayerHidden, renameCalendarLayer: renameCalendarLayer, deleteCalendarLayer: deleteCalendarLayer, deleteFriendsCal: deleteFriendsCal, importIcsFile: importIcsFile, openKidsProposalForm: openKidsProposalForm, saveKidsProposal: saveKidsProposal, approveKidsProposal: approveKidsProposal, declineKidsProposal: declineKidsProposal, onEventPhotoScan: onEventPhotoScan
  };
})(window);
