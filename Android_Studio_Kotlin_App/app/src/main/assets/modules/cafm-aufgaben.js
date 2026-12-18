/* ============================================================================
   RE:MK Modul: Aufgaben v41.8
   - Standard-Ansicht: "Meine" offenen Aufgaben (1-Tap Umschalter Meine | Alle)
   - Echte Auftragsserien mit Wunsch-Intervall (alle X Tage/Wochen/Monate/Jahre)
   - Echtzeit-Push & Ersteller-Rückmeldungen (Neu, Gestartet, Zur Prüfung,
     Erledigt, Rückfrage/Kommentar)
   - Manuelles  Anstupsen (Eltern/Ersteller, 30-Min.-Cooldown)
   - Zeitgesteuerte Auto-Stupser (einmalig oder Intervall, max. 3×, Ruhezeit)
   ============================================================================ */
(function (global) {
  "use strict";

  var uiFilter = { person: "mine", statusTab: "open", showDone: false, sortBy: "due" };

  var _batchDetailFilter = "all"; // all | open | done

  function normChecklist(list) {
    return (list || []).map(function (c, i) {
      if (typeof c === "string") return { id: "ci_" + i, text: c, done: false, assetId: "", lastDoneAt: "", lastDoneBy: "", nextDueAt: "" };
      return {
        id: c.id || ("ci_" + i),
        text: c.text || "",
        done: !!c.done,
        assetId: c.assetId || "",
        lastDoneAt: c.lastDoneAt || "",
        lastDoneBy: c.lastDoneBy || "",
        nextDueAt: c.nextDueAt || ""
      };
    });
  }

  function rolloverBatchCycleItems(app) {
    if (!app || !app.state || !Array.isArray(app.state.aufgaben)) return false;
    var today = global.REMK_BRIDGE.todayIso(0);
    var changed = false;
    app.state.aufgaben.forEach(function (t) {
      if (!t || !t.batchCycle || !Array.isArray(t.checklist) || !t.checklist.length) return;
      var anyReopened = false;
      t.checklist = normChecklist(t.checklist);
      t.checklist.forEach(function (c) {
        if (c.done && c.nextDueAt && String(c.nextDueAt).slice(0, 10) <= today) {
          c.done = false;
          anyReopened = true;
          changed = true;
        }
      });
      if (anyReopened && t.status === "done") {
        t.status = "open";
        t.dueAt = today;
        t.updatedAt = global.REMK_BRIDGE.nowIso();
      }
    });
    if (changed) global.REMK_BRIDGE.saveState(app.state);
    return changed;
  }

  function getVisibleTasks(app) {
    rolloverDailyFreshSeries(app);
    rolloverBatchCycleItems(app);
    var s = app.state, u = app.getActiveUser();
    var isChild = u.role === "child";
    return (s.aufgaben || []).filter(function (t) {
      if (!t || t.status === "missed") return false;
      if (!global.REMK_BRIDGE.canUserSee(u, t.visibility, t.assignees, t.createdBy)) return false;
      if (isChild && u.widgetLockOwnOnly) {
        var mine = (t.assignees || []).indexOf(u.id) >= 0;
        if (!mine && t.type !== "pin") return false;
      }
      return true;
    });
  }

  function isTaskMine(t, userId) {
    if (!t || !userId) return false;
    var a = t.assignees || [];
    return a.indexOf(userId) >= 0;
  }

  function resolveCloudIds(state, memberIds) {
    var out = [];
    var members = (state && state.members) || [];
    (memberIds || []).forEach(function (mid) {
      var m = members.find(function (x) { return x && (x.id === mid || x.cloudUserId === mid); });
      if (m && m.cloudUserId && out.indexOf(m.cloudUserId) < 0) out.push(m.cloudUserId);
    });
    return out;
  }

  function firePushSafe(app, eventType, t, targetMemberIds, commentText) {
    var B = global.REMK_BRIDGE;
    if (!app || !B || !B.isCloudConnected(app.state) || typeof B.sbSendTaskPush !== "function") return Promise.resolve({ ok: false });
    var u = app.getActiveUser();
    var targetUids = resolveCloudIds(app.state, targetMemberIds);
    return B.sbSendTaskPush(app.state, {
      eventType: eventType,
      taskId: t.id,
      taskTitle: t.title,
      actorName: u ? u.name : "Familie",
      visibility: t.visibility || "family",
      targetUserIds: targetUids,
      commentText: commentText || ""
    }).catch(function () { return { ok: false }; });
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

  function formatNudgeLabel(t) {
    if (!t || !t.nudgeMode || t.nudgeMode === "none") return "";
    var mins = parseInt(t.nudgeIntervalMin || 120, 10) || 120;
    var hStr = mins >= 60 ? ((mins / 60) + " Std.") : (mins + " Min.");
    var tm = /^\d{2}:\d{2}$/.test(String(t.nudgeTime || "")) ? String(t.nudgeTime) : "14:30";
    if (t.nudgeMode === "once_delay") return "Erinnerung nach " + hStr + " (ab " + tm + ")";
    if (t.nudgeMode === "once_due") return "Erinnerung um " + tm + " Uhr";
    if (t.nudgeMode === "interval") return "Erinnerung alle " + hStr + " ab " + tm + " (max. " + (t.nudgeMaxCount || 3) + "×)";
    return "";
  }

  function getSeriesMeta(t) {
    if (!t || !t.recurrence || t.recurrence === "once") return null;
    var every = Math.max(1, parseInt(t.recEvery || 1, 10) || 1);
    var unit = t.recUnit || "";
    if (!unit) {
      if (t.recurrence === "daily") unit = "days";
      else if (t.recurrence === "weekly") unit = "weeks";
      else if (t.recurrence === "monthly") unit = "months";
      else if (t.recurrence === "yearly") unit = "years";
      else unit = "days";
    }
    var defaultMode = (unit === "days" && every === 1) ? "fixed" : "completion";
    var mode = (t.recMode === "completion" || t.recMode === "fixed") ? t.recMode : defaultMode;
    return { every: every, unit: unit, mode: mode, maxOpen: 1 };
  }

  function buildSeriesInstanceId(seriesId, dueIso) {
    var cleanSid = String(seriesId || "s").replace(/[^a-zA-Z0-9_-]/g, "");
    var cleanDue = String(dueIso || global.REMK_BRIDGE.todayIso(0)).slice(0, 10);
    return "ser_" + cleanSid + "_" + cleanDue;
  }

  function formatSeriesLabel(t) {
    var sm = getSeriesMeta(t);
    if (!sm) return "";
    var map1 = { days: "Täglich", weeks: "Wöchentlich", months: "Monatlich", years: "Jährlich" };
    var mapN = { days: "Tage", weeks: "Wochen", months: "Monate", years: "Jahre" };
    var base = sm.every === 1 ? (map1[sm.unit] || "Serie") : ("Alle " + sm.every + " " + (mapN[sm.unit] || "Tage"));
    return base + (sm.mode === "completion" ? " (ab Erl.)" : " (frisch)");
  }

  function addIntervalToIso(isoStr, every, unit) {
    var base = (isoStr && /^\d{4}-\d{2}-\d{2}$/.test(isoStr)) ? isoStr : global.REMK_BRIDGE.todayIso(0);
    var p = base.split("-").map(function (x) { return parseInt(x, 10); });
    var y = p[0], m = p[1] - 1, d = p[2];
    var dt = new Date(y, m, d, 12, 0, 0);
    if (unit === "days") {
      dt.setDate(dt.getDate() + every);
    } else if (unit === "weeks") {
      dt.setDate(dt.getDate() + every * 7);
    } else if (unit === "months") {
      var targetMonth = m + every;
      var lastDay = new Date(y, targetMonth + 1, 0, 12, 0, 0).getDate();
      dt = new Date(y, targetMonth, Math.min(d, lastDay), 12, 0, 0);
    } else if (unit === "years") {
      var targetYear = y + every;
      var lastDayY = new Date(targetYear, m + 1, 0, 12, 0, 0).getDate();
      dt = new Date(targetYear, m, Math.min(d, lastDayY), 12, 0, 0);
    }
    var mm = String(dt.getMonth() + 1); if (mm.length < 2) mm = "0" + mm;
    var dd = String(dt.getDate()); if (dd.length < 2) dd = "0" + dd;
    return dt.getFullYear() + "-" + mm + "-" + dd;
  }

  function nextTaskId(state) {
    var maxN = 0;
    (state.aufgaben || []).forEach(function (x) {
      var m = String(x.id || "").match(/A-(\d+)/);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    var num = String(maxN + 1);
    while (num.length < 3) num = "0" + num;
    return "A-" + num;
  }

  function hasOpenSeriesInstance(state, seriesId, excludeId) {
    return (state.aufgaben || []).some(function (x) {
      if (!x || x.id === excludeId) return false;
      var xSid = x.seriesId || "";
      if (!xSid || xSid !== seriesId) return false;
      return x.status === "open" || x.status === "in_progress" || x.status === "pending_review";
    });
  }

  function spawnNextSeriesOccurrence(app, t, forcedDueIso) {
    var sm = getSeriesMeta(t);
    if (!sm || (!forcedDueIso && t._nextSpawned)) return null;
    var B = global.REMK_BRIDGE;
    var today = B.todayIso(0);
    var seriesId = t.seriesId || t.id;
    t.seriesId = seriesId;

    if (hasOpenSeriesInstance(app.state, seriesId, t.id)) {
      t._nextSpawned = true;
      return null;
    }

    var nextDue = forcedDueIso;
    if (!nextDue) {
      var anchor = (sm.mode === "completion") ? today : (t.dueAt || today);
      nextDue = addIntervalToIso(anchor, sm.every, sm.unit);
      if (sm.mode === "fixed" && nextDue <= today) {
        var guard = 0;
        while (nextDue <= today && guard < 48) {
          nextDue = addIntervalToIso(nextDue, sm.every, sm.unit);
          guard++;
        }
      }
    }

    var detId = buildSeriesInstanceId(seriesId, nextDue);
    var alreadyExists = (app.state.aufgaben || []).some(function (x) {
      return x && (x.id === detId || (x.seriesId === seriesId && String(x.dueAt || "").slice(0, 10) === nextDue));
    });
    t._nextSpawned = true;
    if (alreadyExists) return null;

    var freshChecklist = normChecklist(t.checklist).map(function (c) { return { text: c.text, done: false }; });
    var nextTask = {
      id: detId,
      seriesId: seriesId,
      maxOpen: 1,
      type: t.type || "task",
      title: t.title,
      checklist: freshChecklist,
      comments: [],
      assignees: (t.assignees || []).slice(),
      teamRule: t.teamRule || "one_enough",
      priority: t.priority || "normal",
      status: "open",
      createdAt: B.nowIso(),
      updatedAt: B.nowIso(),
      createdBy: t.createdBy || app.getActiveUser().id,
      dueAt: nextDue,
      completedAt: "",
      completedBy: "",
      recurrence: t.recurrence,
      recEvery: sm.every,
      recUnit: sm.unit,
      recMode: sm.mode,
      nudgeMode: t.nudgeMode || "none",
      nudgeTime: t.nudgeTime || "14:30",
      nudgeIntervalMin: t.nudgeIntervalMin || 120,
      nudgeMaxCount: t.nudgeMaxCount || 3,
      requiresReview: !!t.requiresReview,
      assetId: t.assetId || "",
      partId: t.partId || "",
      autoConsumeOnDone: !!t.autoConsumeOnDone,
      _partConsumed: false,
      visibility: t.visibility || "family",
      costEur: t.costEur || 0,
      photoId: ""
    };
    app.state.aufgaben.unshift(nextTask);
    if (nextTask.nudgeMode && nextTask.nudgeMode !== "none" && B.sbSyncTaskNudge) {
      var targetUids = resolveCloudIds(app.state, nextTask.assignees);
      B.sbSyncTaskNudge(app.state, nextTask, app.getActiveUser().name, targetUids);
    }
    return nextTask;
  }

  function rolloverDailyFreshSeries(app) {
    if (!app || !app.state || !Array.isArray(app.state.aufgaben)) return false;
    var B = global.REMK_BRIDGE;
    var today = B.todayIso(0);
    var changed = false;
    var list = app.state.aufgaben.slice();

    // 1. Liegengebliebene offene tägliche (frisch) Aufgaben von gestern abräumen & heute neu starten
    list.forEach(function (t) {
      if (!t || t.status === "done" || t.status === "missed") return;
      var sm = getSeriesMeta(t);
      if (!sm || sm.mode !== "fixed" || sm.unit !== "days" || sm.every !== 1) return;
      var due = String(t.dueAt || "").slice(0, 10);
      if (!due || due >= today) return;
      t.status = "missed";
      t.updatedAt = B.nowIso();
      t._nextSpawned = false;
      spawnNextSeriesOccurrence(app, t, today);
      changed = true;
    });

    // 2. Selbstheilung (v42.9): Für jede aktive tägliche (frisch) Serie sicherstellen,
    //    dass HEUTE eine offene Instanz existiert (sofern sie nicht bereits HEUTE erledigt wurde).
    var bySeries = {};
    (app.state.aufgaben || []).forEach(function (t) {
      if (!t) return;
      var sm = getSeriesMeta(t);
      if (!sm || sm.mode !== "fixed" || sm.unit !== "days" || sm.every !== 1) return;
      var sid = String(t.seriesId || t.id || "").trim();
      if (!sid) return;
      if (!t.seriesId) t.seriesId = sid;
      if (!bySeries[sid]) bySeries[sid] = [];
      bySeries[sid].push(t);
    });

    Object.keys(bySeries).forEach(function (sid) {
      var group = bySeries[sid];
      var hasOpen = group.some(function (x) {
        return x.status === "open" || x.status === "in_progress" || x.status === "pending_review";
      });
      if (hasOpen) return;

      var toLocDate = function (iso) {
        return (typeof B.isoToLocalDate === "function") ? B.isoToLocalDate(iso) : String(iso || "").slice(0, 10);
      };
      // Wurde diese Serie heute (in Ortszeit!) bereits wirklich erledigt?
      var doneToday = group.some(function (x) {
        return x.status === "done" && toLocDate(x.completedAt) === today;
      });
      if (doneToday) return;

      // Sonderfall: Aufgabe für HEUTE wurde bereits GESTERN abgehakt/umgestellt -> sauber für HEUTE wieder öffnen
      var prematureToday = group.find(function (x) {
        var cDay = toLocDate(x.completedAt);
        return x.status === "done" && String(x.dueAt || "").slice(0, 10) === today && (!cDay || cDay < today);
      });
      if (prematureToday) {
        prematureToday.status = "open";
        prematureToday.completedAt = "";
        prematureToday.completedBy = "";
        prematureToday._nextSpawned = false;
        prematureToday.updatedAt = B.nowIso();
        prematureToday.checklist = normChecklist(prematureToday.checklist).map(function (c) { return { text: c.text, done: false }; });
        changed = true;
        return;
      }

      // Neueste Vorlage dieser Serie finden und für HEUTE frisch erstellen
      group.sort(function (a, b) {
        var da = String(a.dueAt || a.completedAt || a.createdAt || "");
        var db = String(b.dueAt || b.completedAt || b.createdAt || "");
        return db.localeCompare(da);
      });
      var template = group[0];
      if (template && String(template.dueAt || "").slice(0, 10) < today) {
        template._nextSpawned = false;
        var spawned = spawnNextSeriesOccurrence(app, template, today);
        if (spawned) changed = true;
      }
    });

    if (changed) {
      if (typeof B.dedupeSeriesTasksV422 === "function") B.dedupeSeriesTasksV422(app.state);
      B.saveState(app.state);
    }
    return changed;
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
    var chkDoneN = chk.filter(function (c) { return c.done; }).length;
    var chkInfo = chk.length ? (t.batchCycle ? (" · Sammelauftrag " + chkDoneN + "/" + chk.length + " erledigt") : (" · " + chkDoneN + "/" + chk.length)) : "";
    var serLbl = formatSeriesLabel(t);
    var serInfo = serLbl ? " · ↻ " + serLbl : "";
    var commInfo = (t.comments && t.comments.length) ? (" ·  " + t.comments.length) : "";

    var checkCls = t.status === "done" ? "done" : (t.status === "pending_review" ? "pending" : "");
    var checkTxt = t.status === "done" ? "✓" : (t.status === "pending_review" ? "!" : "");

    var rightTag = "";
    if (t.status === "done") {
      var doneIsoR = String(t.completedAt || t.updatedAt || "").slice(0, 10);
      var doneShortR = doneIsoR.length === 10 ? (doneIsoR.slice(8, 10) + "." + doneIsoR.slice(5, 7) + ".") : "Fertig";
      var doneByM = t.completedBy ? members.find(function (x) { return x.id === t.completedBy; }) : null;
      rightTag = '<span class="tag emerald">' + esc(doneShortR + (doneByM ? (" · " + doneByM.name) : "")) + '</span>';
    } else if (t.status === "pending_review") rightTag = '<span class="tag amber">Prüfen</span>';
    else if (t.status === "in_progress") rightTag = '<span class="tag cyan">▶ Läuft</span>';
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
          '<div class="row-title">' + esc(t.title) + (global.REMK_BRIDGE.renderContextSummaryBadges ? global.REMK_BRIDGE.renderContextSummaryBadges(t, "aufgaben") : "") + '</div>' +
          '<div class="row-sub"><span class="dot-group">' + dots + '</span><span>' + esc(names) + chkInfo + serInfo + commInfo + '</span></div>' +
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

    var scopeTasks = allVis.filter(function (t) {
      if (uiFilter.person === "all") return true;
      if (uiFilter.person === "mine") return isTaskMine(t, u.id);
      return (t.assignees || []).indexOf(uiFilter.person) >= 0;
    });

    var openCnt = scopeTasks.filter(function (t) { return t.status !== "done"; }).length;
    var revCnt = allVis.filter(function (t) { return t.status === "pending_review"; }).length;
    var doneCntAll = scopeTasks.filter(function (t) { return t.status === "done"; }).length;
    var myOpenCnt = allVis.filter(function (t) { return t.status !== "done" && isTaskMine(t, u.id); }).length;
    var allOpenCnt = allVis.filter(function (t) { return t.status !== "done"; }).length;

    var childBar = "";
    if (isChild) {
      var own = allVis.filter(function (t) { return t.type !== "pin" && isTaskMine(t, u.id); });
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

    // v42.0 Clean & Calm: Eine einzige schlanke Filter-Kopfzeile (Meine | Alle + Status)
    var others = !isChild ? (app.state.members || []).filter(function (m) { return m.id !== u.id; }) : [];
    var personSelectHtml = (!isChild && others.length >0)
      ? '<select class="mini-filter-sel" aria-label="Person wählen" onchange="REMK_MOD_AUFGABEN.setPerson(this.value)">' +
          '<option value="mine" ' + (uiFilter.person === "mine" ? "selected" : "") + '>Meine (' + myOpenCnt + ')</option>' +
          '<option value="all" ' + (uiFilter.person === "all" ? "selected" : "") + '>Alle (' + allOpenCnt + ')</option>' +
          others.map(function (m) {
            var mOpen = allVis.filter(function (t) { return t.status !== "done" && isTaskMine(t, m.id); }).length;
            return '<option value="' + m.id + '" ' + (uiFilter.person === m.id ? "selected" : "") + '>' + esc(m.name) + (mOpen ? ' (' + mOpen + ')' : '') + '</option>';
          }).join("") +
        '</select>'
      : '';

    var personStrip = '<div class="task-filter-row">' +
      (!isChild
        ? '<div class="seg-mini">' +
            '<button type="button" class="' + (uiFilter.person === "mine" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'mine\')">Meine ' + myOpenCnt + '</button>' +
            '<button type="button" class="' + (uiFilter.person === "all" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'all\')">Alle ' + allOpenCnt + '</button>' +
          '</div>' + (others.length >1 ? personSelectHtml : '')
        : '') +
      '<div class="seg-mini">' +
        '<button type="button" class="' + (uiFilter.statusTab === "open" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'open\')">Offen ' + openCnt + '</button>' +
        (!isChild && revCnt >0 ? '<button type="button" class="' + (uiFilter.statusTab === "review" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'review\')">Prüfen ' + revCnt + '</button>' : '') +
        '<button type="button" class="' + (uiFilter.statusTab === "done" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'done\')">Fertig ' + doneCntAll + '</button>' +
      '</div>' +
      (uiFilter.statusTab === "open"
        ? '<select class="task-sort-sel" aria-label="Sortierung" onchange="REMK_MOD_AUFGABEN.setSort(this.value)">' +
            '<option value="due" ' + (uiFilter.sortBy === "due" ? "selected" : "") + '>Termin</option>' +
            '<option value="prio" ' + (uiFilter.sortBy === "prio" ? "selected" : "") + '>Priorität</option>' +
            '<option value="newest" ' + (uiFilter.sortBy === "newest" ? "selected" : "") + '>Neueste</option>' +
          '</select>'
        : '') +
    '</div>';
    var tabPills = '';

    var filtered = allVis.filter(function (t) {
      if (uiFilter.statusTab === "open" && t.status === "done") return false;
      if (uiFilter.statusTab === "review") return t.status === "pending_review";
      if (uiFilter.statusTab === "done" && t.status !== "done") return false;
      if (uiFilter.person === "mine" && !isTaskMine(t, u.id)) return false;
      if (uiFilter.person !== "all" && uiFilter.person !== "mine" && (t.assignees || []).indexOf(uiFilter.person) < 0) return false;
      return true;
    });

    var prioOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
    var todayIso = global.REMK_BRIDGE.todayIso(0);
    var yestIso = global.REMK_BRIDGE.todayIso(-1);
    var weekAgoIso = global.REMK_BRIDGE.todayIso(-7);

    function cmpOpenTasks(a, b) {
      if (uiFilter.sortBy === "newest") {
        var ca = String(a.createdAt || a.updatedAt || "");
        var cb = String(b.createdAt || b.updatedAt || "");
        if (ca !== cb) return cb.localeCompare(ca);
      } else if (uiFilter.sortBy === "prio") {
        var pa = (prioOrder[a.priority] !== undefined ? prioOrder[a.priority] : 2);
        var pb = (prioOrder[b.priority] !== undefined ? prioOrder[b.priority] : 2);
        if (pa !== pb) return pa - pb;
      }
      if (a.status === "pending_review" && b.status !== "pending_review") return -1;
      if (a.status !== "pending_review" && b.status === "pending_review") return 1;
      if (a.type === "issue" && b.type !== "issue") return -1;
      if (a.type !== "issue" && b.type === "issue") return 1;
      if (a.dueAt && b.dueAt && a.dueAt !== b.dueAt) return a.dueAt < b.dueAt ? -1 : 1;
      if (a.dueAt && !b.dueAt) return -1;
      if (!a.dueAt && b.dueAt) return 1;
      if (a.type === "pin" && b.type !== "pin") return -1;
      if (a.type !== "pin" && b.type === "pin") return 1;
      return (prioOrder[a.priority] || 2) - (prioOrder[b.priority] || 2);
    }

    if (uiFilter.statusTab === "done") {
      filtered.sort(function (a, b) {
        var da = String(a.completedAt || a.updatedAt || a.createdAt || "");
        var db = String(b.completedAt || b.updatedAt || b.createdAt || "");
        return db.localeCompare(da);
      });
    } else {
      filtered.sort(cmpOpenTasks);
    }

    var emptyMsg = (uiFilter.person === "mine" && uiFilter.statusTab === "open" && allOpenCnt >0)
      ? 'Bei dir ist alles erledigt! (' + allOpenCnt + ' offene Aufgaben bei anderen — oben auf „Alle“ tippen.)'
      : (uiFilter.statusTab === "done" ? 'Noch keine erledigten Aufgaben.' : 'Alles erledigt.');

    function renderGroupSection(title, list, cls, tagCls) {
      if (!list.length) return "";
      return '<div class="task-grp-head ' + (cls || "") + '"><span>' + esc(title) + '</span><span class="tag ' + (tagCls || "") + '">' + list.length + '</span></div>' +
        '<div class="calm-card">' + list.map(function (t) { return renderTaskRow(app, t); }).join("") + '</div>';
    }

    var mainCardHtml = "";
    var upcomingHtml = "";
    if (uiFilter.statusTab === "open") {
      if (!filtered.length) {
        mainCardHtml = '<div class="calm-card"><div class="empty-state">' + emptyMsg + '</div></div>';
      } else if (uiFilter.sortBy === "due") {
        var overdueList = [];
        var todayList = [];
        var futureList = [];
        var noDateList = [];
        filtered.forEach(function (t) {
          var d = t.dueAt ? String(t.dueAt).slice(0, 10) : "";
          if (d && d < todayIso && t.status !== "done") overdueList.push(t);
          else if (d === todayIso || t.type === "issue" || t.type === "pin" || t.status === "pending_review") todayList.push(t);
          else if (d && d > todayIso) futureList.push(t);
          else noDateList.push(t);
        });
        mainCardHtml =
          renderGroupSection("Überfällig", overdueList, "overdue", "red") +
          renderGroupSection("Heute & Wichtig", todayList, "today", "orange") +
          renderGroupSection("Demnächst (ab morgen)", futureList, "", "") +
          renderGroupSection("Ohne Termin", noDateList, "", "");
      } else {
        var sLbl = uiFilter.sortBy === "newest" ? "Neueste zuerst" : "Nach Priorität";
        mainCardHtml = renderGroupSection(sLbl, filtered, "", "cyan");
      }
    } else if (uiFilter.statusTab === "done") {
      if (!filtered.length) {
        mainCardHtml = '<div class="calm-card"><div class="empty-state">' + emptyMsg + '</div></div>';
      } else {
        var dToday = [], dYest = [], dWeek = [], dOlder = [];
        filtered.forEach(function (t) {
          var dIso = String(t.completedAt || t.updatedAt || t.createdAt || "").slice(0, 10);
          if (dIso >= todayIso) dToday.push(t);
          else if (dIso === yestIso) dYest.push(t);
          else if (dIso >= weekAgoIso) dWeek.push(t);
          else dOlder.push(t);
        });
        mainCardHtml =
          renderGroupSection("Heute erledigt", dToday, "today", "emerald") +
          renderGroupSection("Gestern erledigt", dYest, "", "") +
          renderGroupSection("Diese Woche", dWeek, "", "") +
          renderGroupSection("Älter", dOlder, "", "");
      }
    } else {
      var rows = filtered.length
        ? filtered.map(function (t) { return renderTaskRow(app, t); }).join("")
        : '<div class="empty-state">' + emptyMsg + '</div>';
      mainCardHtml = '<div class="calm-card">' + rows + '</div>';
    }

    var cta = '<div class="mod-bottom-cta"><button class="cta-orange-pill" onclick="REMK_MOD_AUFGABEN.openForm()">+ Neue Aufgabe</button></div>';

    return childBar + personStrip + tabPills + mainCardHtml + upcomingHtml + cta;
  }

  function openDetail(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    t.checklist = normChecklist(t.checklist);
    t.comments = Array.isArray(t.comments) ? t.comments : [];

    var asset = (app.state.objekte || []).find(function (o) { return o.id === t.assetId; });
    var assetPath = (asset && global.REMK_MOD_OBJEKTE && global.REMK_MOD_OBJEKTE.getFullPathLabel)
      ? global.REMK_MOD_OBJEKTE.getFullPathLabel(app.state.objekte || [], asset.id)
      : (asset ? asset.name : "");
    var names = (t.assignees || []).map(function (aid) {
      var m = app.state.members.find(function (x) { return x.id === aid; });
      return m ? m.name : "";
    }).filter(Boolean).join(", ");
    var creatorObj = (app.state.members || []).find(function (x) { return x.id === t.createdBy; });
    var isParent = u.role === "admin" || u.role === "parent";

    var photoSrc = t.photoId ? B.getMedia(t.photoId) : "";
    var photoHtml = photoSrc
      ? '<div class="remk-photo-card">' +
          '<div class="remk-photo-stage" onclick="REMK_MOD_AUFGABEN.openTaskPhotoLightbox(\'' + t.id + '\')">' +
            '<img src="' + photoSrc + '" alt="' + esc(t.title) + '">' +
          '</div>' +
          '<div class="remk-photo-bar">' +
            '<span class="remk-photo-bar-left">Aufgabenfoto</span>' +
            '<div class="remk-photo-bar-acts">' +
              '<button type="button" class="btn sm" onclick="REMK_MOD_AUFGABEN.openTaskPhotoLightbox(\'' + t.id + '\')">Vollbild</button>' +
              '<button type="button" class="btn sm danger" onclick="REMK_MOD_AUFGABEN.confirmDeleteTaskPhoto(\'' + t.id + '\')">Löschen</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      : '';

    var doneSteps = t.checklist.filter(function (c) { return c.done; }).length;
    var openSteps = t.checklist.length - doneSteps;
    var chkHtml = "";
    if (t.batchCycle) {
      var pctB = t.checklist.length ? Math.round((doneSteps / t.checklist.length) * 100) : 0;
      var serLblB = formatSeriesLabel(t);
      var fMode = _batchDetailFilter || "all";
      var filteredItems = t.checklist.map(function (c, idx) { return { c: c, idx: idx }; }).filter(function (x) {
        if (fMode === "open") return !x.c.done;
        if (fMode === "done") return !!x.c.done;
        return true;
      });
      var batchRows = filteredItems.map(function (item) {
        var c = item.c, idx = item.idx;
        var aObj = c.assetId ? (app.state.objekte || []).find(function (o) { return o.id === c.assetId; }) : null;
        var subParts = [];
        if (aObj && aObj.location) subParts.push(aObj.location);
        if (c.done && c.lastDoneAt) subParts.push("Erledigt " + B.formatDateDe(c.lastDoneAt) + (c.lastDoneBy ? (" (" + c.lastDoneBy + ")") : ""));
        if (c.done && c.nextDueAt) subParts.push("Nächster Termin: " + B.formatDateDe(c.nextDueAt));
        if (!c.done) subParts.push("Offen · Tippen zum Abhaken");
        return '<div class="batch-item-row ' + (c.done ? "" : "is-open") + '" onclick="REMK_MOD_AUFGABEN.toggleCheckStep(\'' + t.id + '\',' + idx + ')">' +
          '<span class="check-btn ' + (c.done ? "done" : "") + '" style="width:22px;height:22px;font-size:0.72rem;flex-shrink:0;">' + (c.done ? "✓" : "") + '</span>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:0.86rem;font-weight:800;' + (c.done ? 'color:var(--text-2);' : '') + '">' + esc(c.text) + '</div>' +
            '<div class="batch-item-sub">' + esc(subParts.join(" · ")) + '</div>' +
          '</div>' +
          (c.done ? '<span class="tag emerald">Fertig</span>' : '<span class="tag orange">Offen</span>') +
        '</div>';
      }).join("");
      chkHtml =
        '<div class="batch-hero">' +
          '<div class="batch-hero-top">' +
            '<span class="tag orange">Sammelauftrag · Einzel-Zyklus</span>' +
            (serLblB ? '<span style="font-size:0.74rem;font-weight:700;color:var(--text-muted);">↻ ' + esc(serLblB) + '</span>' : '') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;font-size:0.84rem;font-weight:800;">' +
            '<span>' + doneSteps + ' von ' + t.checklist.length + ' erledigt</span>' +
            '<span style="color:var(--orange);">' + openSteps + ' offen</span>' +
          '</div>' +
          '<div class="batch-progress-track"><div class="batch-progress-fill" style="width:' + pctB + '%;"></div></div>' +
          '<div style="font-size:0.72rem;color:var(--text-muted);">Jeder Punkt startet beim Abhaken seinen eigenen Zyklus &amp; Objekt-Verlauf.</div>' +
        '</div>' +
        '<div class="batch-filter-bar">' +
          '<button type="button" class="pill-btn ' + (fMode === "all" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setBatchFilter(\'' + t.id + '\',\'all\')">Alle (' + t.checklist.length + ')</button>' +
          '<button type="button" class="pill-btn ' + (fMode === "open" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setBatchFilter(\'' + t.id + '\',\'open\')">Offen (' + openSteps + ')</button>' +
          '<button type="button" class="pill-btn ' + (fMode === "done" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setBatchFilter(\'' + t.id + '\',\'done\')">Erledigt (' + doneSteps + ')</button>' +
        '</div>' +
        '<div class="calm-card" style="padding:0;overflow:hidden;margin-bottom:10px;">' +
          (batchRows || '<div class="empty-msg">Keine Einträge in diesem Filter.</div>') +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
          '<button type="button" class="btn sm" style="flex:1;" onclick="REMK_MOD_AUFGABEN.openAssetPickerForBatch(\'' + t.id + '\')">+ Objekt / Raum hinzufügen</button>' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_AUFGABEN.addCheckStep(\'' + t.id + '\')">+ Freier Punkt</button>' +
        '</div>';
    } else {
      chkHtml =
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
    }

    var canStart = (t.status === "open");
    var hasRemoteAssignees = (t.assignees || []).some(function (aid) { return aid !== u.id; });
    var canNudge = isParent && (t.status === "open" || t.status === "in_progress") && hasRemoteAssignees;
    var cooldownRestMin = 0;
    if (t.lastManualNudgeAt) {
      var diffMs = Date.now() - Date.parse(t.lastManualNudgeAt);
      if (diffMs < 30 * 60 * 1000) cooldownRestMin = Math.ceil((30 * 60 * 1000 - diffMs) / 60000);
    }

    var liveActionsHtml = "";
    if (canStart || canNudge) {
      liveActionsHtml =
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;">' +
          (canStart ? '<button type="button" class="btn sm cyan" style="flex:1;" onclick="REMK_MOD_AUFGABEN.markStarted(\'' + t.id + '\')">▶ Ich fang an (Rückmeldung)</button>' : '') +
          (canNudge
            ? '<button type="button" class="btn sm" style="flex:1;" ' + (cooldownRestMin >0 ? 'disabled' : '') + ' onclick="REMK_MOD_AUFGABEN.sendManualNudge(\'' + t.id + '\')">' +
                (cooldownRestMin >0 ? (' Angestupst (in ' + cooldownRestMin + ' Min.)') : ' Freundlich anstupsen') +
              '</button>'
            : '') +
        '</div>';
    }

    var commRows = t.comments.map(function (c) {
      return '<div style="padding:8px 10px;border-radius:10px;background:var(--surface-2);font-size:0.8rem;margin-bottom:6px;"><strong>' + esc(c.author) + ':</strong> ' + esc(c.text) + ' <span style="color:var(--text-muted);font-size:0.7rem;">(' + esc(c.ts) + ')</span></div>';
    }).join("");

    var commHtml =
      '<div style="margin:12px 0;">' +
        '<div class="sec-title" style="margin-bottom:6px;">Rückmeldungen &amp; Fragen (' + t.comments.length + ')</div>' +
        (commRows || '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;">Noch keine Rückmeldungen.</div>') +
        '<div style="display:flex;gap:6px;margin-top:6px;">' +
          '<input class="input" id="f_t_new_comm" placeholder="Kurze Rückmeldung oder Frage…">' +
          '<button type="button" class="btn primary sm" onclick="REMK_MOD_AUFGABEN.saveComment(\'' + t.id + '\')">Senden</button>' +
        '</div>' +
      '</div>';

    var primaryAction = (isParent && t.status === "pending_review")
      ? '<button class="btn emerald" onclick="REMK_MOD_AUFGABEN.approve(\'' + t.id + '\')">Abnehmen ✓</button>'
      : '<button class="btn primary" onclick="REMK_MOD_AUFGABEN.toggle(\'' + t.id + '\');REMK_APP.closeSheet();">' + (t.status === "done" ? "Öffnen" : "Erledigen") + '</button>';

    var serLbl = formatSeriesLabel(t);
    var nudgeLbl = formatNudgeLabel(t);

    var body =
      photoHtml +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
        '<span class="tag ' + (t.priority === "urgent" ? "red" : (t.priority === "high" ? "orange" : "cyan")) + '">' + B.labelOf("prio", t.priority) + '</span>' +
        (t.status === "in_progress" ? '<span class="tag cyan">▶ In Arbeit</span>' : '') +
        '<span class="tag">' + B.labelOf("vis", t.visibility) + '</span>' +
        (serLbl ? '<span class="tag emerald">↻ ' + esc(serLbl) + '</span>' : '') +
        (nudgeLbl ? '<span class="tag orange"> ' + esc(nudgeLbl) + '</span>' : '') +
        (asset ? '<span class="tag cyan" style="cursor:pointer;" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + asset.id + '\')">' + esc(assetPath) + '</span>' : '') +
        (t.costEur >0 ? '<span class="tag amber">' + t.costEur + ' €</span>' + (isParent && !t.bookedFinanceId ? '<button type="button" class="pill-btn" style="min-height:24px;padding:2px 8px;font-size:0.7rem;" onclick="REMK_MOD_AUFGABEN.bookTaskCostToFinance(\'' + t.id + '\')">In Finanzen buchen</button>' : (t.bookedFinanceId ? '<span class="tag emerald">✓ Gebucht</span>' : '')) : '') +
      '</div>' +
      '<div class="calm-card" style="padding:10px 12px;margin-bottom:8px;font-size:0.8rem;color:var(--text-2);line-height:1.5;">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<span><strong>Wer:</strong> ' + esc(names) + ((t.assignees || []).length >1 ? ' (' + (t.teamRule === "each" ? "Jeder" : "Einer reicht") + ')' : '') + '</span>' +
          '<span><strong>Bis:</strong> ' + esc(t.dueAt || "Offen") + '</span>' +
        '</div>' +
        ((creatorObj || t.startedAt || t.completedAt)
          ? '<div style="font-size:0.74rem;color:var(--text-muted);margin-top:4px;">' +
              [
                creatorObj ? ('Von ' + esc(creatorObj.name)) : '',
                t.startedAt ? ('Start ' + esc(t.startedAt.slice(5, 16).replace("T", " "))) : '',
                t.completedAt ? ('Erledigt ' + esc(t.completedAt.slice(5, 16).replace("T", " "))) : ''
              ].filter(Boolean).join(" · ") +
            '</div>'
          : '') +
      '</div>' +
      liveActionsHtml +
      chkHtml +
      B.renderContextBar(app.state, "aufgaben", t.id, { readOnly: !isParent && u.role === "grandparent" }) +
      commHtml +
      '<div class="action-bar">' +
        '<div style="display:flex;gap:6px;">' +
          (isParent ? '<button class="btn sm" onclick="REMK_MOD_AUFGABEN.openForm(\'' + t.id + '\')">Bearbeiten</button>' : '') +
          (isParent ? '<button class="btn sm danger" onclick="REMK_MOD_AUFGABEN.remove(\'' + t.id + '\')">Löschen</button>' : '') +
        '</div>' +
        '<div class="action-bar-right">' + primaryAction + '</div>' +
      '</div>';

    app.openSheet(t.title, body, { lockBackdrop: false, confirmDirty: false, replace: !!arguments[1], onRestore: function () { openDetail(id, true); } });
  }

  function markStarted(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    t.status = "in_progress";
    t.startedAt = B.nowIso();
    t.startedBy = u.id;
    app.commit("▶ Gestartet — Ersteller informiert");
    if (t.createdBy && t.createdBy !== u.id) {
      firePushSafe(app, "task_started", t, [t.createdBy]);
    }
    openDetail(id, true);
  }

  async function sendManualNudge(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    if (t.lastManualNudgeAt && (Date.now() - Date.parse(t.lastManualNudgeAt)) < 30 * 60 * 1000) {
      var rest = Math.ceil((30 * 60 * 1000 - (Date.now() - Date.parse(t.lastManualNudgeAt))) / 60000);
      app.toast("Gerade erst angestupst — in " + rest + " Min. wieder möglich.");
      return;
    }
    var targets = (t.assignees || []).filter(function (aid) { return aid !== u.id; });
    if (!targets.length) { app.toast("Kein anderer Empfänger zugewiesen."); return; }
    app.toast("Stupse freundlich an…");
    var res = await firePushSafe(app, "task_nudge", t, targets);
    if (res && res.ok) {
      t.lastManualNudgeAt = B.nowIso();
      app.commit(res.sent >0 ? " Stupser gesendet!" : " Gespeichert (Empfänger hat noch kein Push-Token)");
      openDetail(id, true);
    } else if (res && res.data && res.data.cooldown) {
      app.toast(res.data.error || "Cooldown aktiv (30 Min.)");
    } else {
      app.toast((res && res.message) || "Push noch nicht aktiv (EU-Cloud / Firebase prüfen)");
    }
  }

  function saveComment(id) {
    var app = global.REMK_APP, u = app.getActiveUser();
    var inp = document.getElementById("f_t_new_comm");
    var txt = (inp && inp.value || "").trim();
    if (!txt) return;
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    t.comments = Array.isArray(t.comments) ? t.comments : [];
    t.comments.push({ author: u.name, text: txt, ts: new Date().toTimeString().slice(0, 5) });
    app.commit("Rückmeldung gesendet");
    var targets = (t.assignees || []).concat(t.createdBy ? [t.createdBy] : []).filter(function (x) { return x && x !== u.id; });
    if (targets.length) firePushSafe(app, "task_comment", t, targets, txt);
    openDetail(id, true);
  }

  function setBatchFilter(taskId, mode) {
    _batchDetailFilter = mode || "all";
    openDetail(taskId, true);
  }

  function deleteTaskPhoto(taskId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var t = (app.state.aufgaben || []).find(function (x) { return x.id === taskId; });
    if (!t || !t.photoId) return;
    var oldId = t.photoId;
    t.photoId = "";
    t.updatedAt = B.nowIso();
    if (B.deleteMedia) B.deleteMedia(oldId);
    app.commit("Foto gelöscht");
    openDetail(taskId, true);
  }

  function confirmDeleteTaskPhoto(taskId) {
    global.REMK_APP.openConfirmSheet("Aufgabenfoto löschen?", "Das Foto wird dauerhaft entfernt.", function () {
      deleteTaskPhoto(taskId);
    }, { confirmText: "Löschen", danger: true });
  }

  function openTaskPhotoLightbox(taskId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var t = (app.state.aufgaben || []).find(function (x) { return x.id === taskId; });
    if (!t || !t.photoId) return;
    var src = B.getMedia(t.photoId);
    if (!src) return;
    app.openPhotoLightbox(src, t.title + " · Foto", {
      onDelete: function () { deleteTaskPhoto(taskId); }
    });
  }

  function toggleCheckStep(taskId, idx) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var t = app.state.aufgaben.find(function (x) { return x.id === taskId; });
    if (!t) return;
    t.checklist = normChecklist(t.checklist);
    var item = t.checklist[idx];
    if (!item) return;
    item.done = !item.done;
    var toastMsg = "";
    if (t.batchCycle) {
      var today = B.todayIso(0);
      var me = app.getActiveUser();
      if (item.done) {
        item.lastDoneAt = today;
        item.lastDoneBy = me ? me.name : "";
        var sm = getSeriesMeta(t);
        item.nextDueAt = sm ? addIntervalToIso(today, sm.every, sm.unit) : "";
        if (item.assetId) {
          var aObj = (app.state.objekte || []).find(function (o) { return o.id === item.assetId; });
          if (aObj) {
            aObj.notes = aObj.notes || [];
            aObj.notes.unshift({ text: t.title + " erledigt (" + (me ? me.name : "Familie") + ")", date: today });
          }
        }
        toastMsg = item.text + " erledigt" + (item.nextDueAt ? (" · nächster Termin: " + B.formatDateDe(item.nextDueAt)) : "");
      } else {
        item.nextDueAt = "";
        toastMsg = item.text + " wieder offen";
      }
      var allDone = t.checklist.length > 0 && t.checklist.every(function (c) { return c.done; });
      t.status = allDone ? "done" : "open";
      t.updatedAt = B.nowIso();
    }
    app.commit(toastMsg || undefined);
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

  function onRecChange() {
    var rec = document.getElementById("f_t_rec");
    var box = document.getElementById("f_t_rec_box");
    var every = document.getElementById("f_t_rec_every");
    var unit = document.getElementById("f_t_rec_unit");
    var modeEl = document.getElementById("f_t_rec_mode");
    if (!rec || !box) return;
    box.style.display = rec.value === "once" ? "none" : "block";
    if (rec.value === "daily") {
      if (every) every.value = "1";
      if (unit) unit.value = "days";
      if (modeEl) modeEl.value = "fixed";
    } else if (rec.value === "weekly") {
      if (every) every.value = "1";
      if (unit) unit.value = "weeks";
      if (modeEl) modeEl.value = "completion";
    } else if (rec.value === "monthly") {
      if (every) every.value = "1";
      if (unit) unit.value = "months";
      if (modeEl) modeEl.value = "completion";
    } else if (rec.value === "yearly") {
      if (every) every.value = "1";
      if (unit) unit.value = "years";
      if (modeEl) modeEl.value = "completion";
    } else if (rec.value === "custom") {
      if (every && (!every.value || every.value === "1") && unit && unit.value === "days") {
        every.value = "2";
        unit.value = "weeks";
      }
      if (modeEl) modeEl.value = "completion";
    }
  }

  function onRecIntervalChange() {
    var every = document.getElementById("f_t_rec_every");
    var unit = document.getElementById("f_t_rec_unit");
    var modeEl = document.getElementById("f_t_rec_mode");
    if (!every || !unit || !modeEl) return;
    var ev = Math.max(1, parseInt(every.value || "1", 10) || 1);
    if (ev > 1 || unit.value !== "days") {
      modeEl.value = "completion";
    }
  }

  function onNudgeChange() {
    var sel = document.getElementById("f_t_nudge");
    var box = document.getElementById("f_t_nudge_box");
    var maxWrap = document.getElementById("f_t_nudge_max_wrap");
    var intWrap = document.getElementById("f_t_nudge_int_wrap");
    if (!sel || !box) return;
    var v = sel.value;
    box.style.display = (v === "none") ? "none" : "block";
    if (intWrap) intWrap.style.display = (v === "once_due") ? "none" : "block";
    if (maxWrap) maxWrap.style.display = (v === "interval") ? "block" : "none";
  }

  function setNudgePreset(hhmm) {
    var sel = document.getElementById("f_t_nudge");
    var tmEl = document.getElementById("f_t_nudge_time");
    if (hhmm === "none") {
      if (sel) sel.value = "none";
      onNudgeChange();
      return;
    }
    if (tmEl) tmEl.value = hhmm;
    if (sel && sel.value === "none") sel.value = "once_due";
    onNudgeChange();
    ["07:30", "14:30", "18:30"].forEach(function (p) {
      var b = document.getElementById("f_nt_btn_" + p.replace(":", ""));
      if (b) b.classList.toggle("active", p === hhmm);
    });
  }

  function openForm(editId, presetType, presetAssetId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var t = editId ? app.state.aufgaben.find(function (x) { return x.id === editId; }) : null;
    var u = app.getActiveUser();
    var assignIds = t ? (t.assignees || []) : [u.id];
    var isBatchPreset = (presetType === "batch") || !!(t && t.batchCycle);
    var curType = t ? t.type : ((presetType && presetType !== "batch") ? presetType : "task");
    var selAssetId = t ? (t.assetId || "") : (presetAssetId || "");
    var sm = getSeriesMeta(t);
    var curRec = t ? (t.recurrence || "once") : "once";
    var curNudge = t ? (t.nudgeMode || "none") : "none";
    var curNudgeMin = t ? (parseInt(t.nudgeIntervalMin || 120, 10) || 120) : 120;
    var curNudgeMax = t ? (parseInt(t.nudgeMaxCount || 3, 10) || 3) : 3;
    var curNudgeTime = (t && /^\d{2}:\d{2}$/.test(String(t.nudgeTime || ""))) ? String(t.nudgeTime) : "14:30";

    var assignBoxes = app.state.members.map(function (m) {
      var chk = assignIds.indexOf(m.id) >= 0 ? "checked" : "";
      return '<label class="pill-btn" style="cursor:pointer;"><input type="checkbox" name="t_assign" value="' + m.id + '" ' + chk + '><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</label>';
    }).join("");

    var selAssetObj = selAssetId ? (app.state.objekte || []).find(function (o) { return o.id === selAssetId; }) : null;
    var selAssetPath = selAssetObj
      ? ((global.REMK_MOD_OBJEKTE && global.REMK_MOD_OBJEKTE.getFullPathLabel)
          ? global.REMK_MOD_OBJEKTE.getFullPathLabel(app.state.objekte || [], selAssetObj.id)
          : selAssetObj.name)
      : "";
    var assetOpts = '<option value="">Kein Objekt</option>' +
      (app.state.objekte || []).map(function (o) {
        var lbl = (global.REMK_MOD_OBJEKTE && global.REMK_MOD_OBJEKTE.getFullPathLabel)
          ? global.REMK_MOD_OBJEKTE.getFullPathLabel(app.state.objekte || [], o.id)
          : o.name;
        return '<option value="' + o.id + '" ' + (selAssetId === o.id ? "selected" : "") + '>' + esc(lbl) + '</option>';
      }).join("");

    var chkStr = t ? normChecklist(t.checklist).map(function (c) { return c.text; }).join(", ") : "";

    // v42.0 Apple-Erinnerungen-Prinzip: Titel, Wer, Heute/Morgen/Datum — Extras hinter 1-Tap-Symbol-Chips
    var todayStr = global.REMK_BRIDGE.todayIso(0);
    var tomStr = global.REMK_BRIDGE.todayIso(1);
    var curDue = t ? (t.dueAt || todayStr) : todayStr;
    var hasSer = curRec !== "once";
    var hasNudge = curNudge !== "none";
    var hasChk = !!chkStr;
    var hasObj = !!selAssetId;
    var hasMore = curType !== "task" || (t && (t.priority !== "normal" || t.visibility !== "family" || t.requiresReview || (t.costEur || 0) >0 || t.teamRule === "each"));

    var body =
      '<div class="task-mode-seg">' +
        '<button type="button" id="f_mode_single" class="task-mode-btn ' + (!isBatchPreset ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setFormBatchMode(false)">Einzelaufgabe</button>' +
        '<button type="button" id="f_mode_batch" class="task-mode-btn ' + (isBatchPreset ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setFormBatchMode(true)">Sammelauftrag</button>' +
      '</div>' +
      '<div id="f_batch_banner" class="ctx-tip-banner" style="display:' + (isBatchPreset ? "flex" : "none") + ';margin-bottom:10px;">' +
        '<span class="ctx-tip-ico">' + global.REMK_BRIDGE.ICONS.check + '</span>' +
        '<div class="ctx-tip-txt"><strong>Einzel-Zyklus aktiv:</strong> Jeder abgehakte Raum/Punkt startet sofort seinen eigenen Wiederholungs-Timer.</div>' +
      '</div>' +
      '<div class="field"><label>Was ist zu tun?</label><input class="input" id="f_t_title" value="' + esc(t ? t.title : "") + '" placeholder="' + (isBatchPreset ? "z. B. Fenster putzen, Heizkörper entlüften…" : "z. B. Müll rausbringen, Einkauf wegpacken…") + '"></div>' +
      '<div class="field"><label>Wer?</label><div class="h-strip" style="margin-bottom:2px;padding:0;">' + assignBoxes + '</div></div>' +
      (curType === "issue" ? '<div class="field"><label>Schadensfoto (optional)</label><input type="file" accept="image/*" class="input" id="f_t_photo"></div>' : '') +
      '<div class="field"><label>Wann?</label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" id="f_due_btn_0" class="pill-btn ' + (curDue === todayStr ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setQuickDue(0)">Heute</button>' +
          '<button type="button" id="f_due_btn_1" class="pill-btn ' + (curDue === tomStr ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setQuickDue(1)">Morgen</button>' +
          '<button type="button" id="f_due_btn_7" class="pill-btn" onclick="REMK_MOD_AUFGABEN.setQuickDue(7)">+7 T.</button>' +
          '<input type="date" class="input" id="f_t_due" style="flex:1;min-width:130px;padding:7px 10px;" value="' + esc(curDue) + '" onchange="REMK_MOD_AUFGABEN.syncQuickDueBtns()">' +
        '</div>' +
      '</div>' +
      '<div class="opt-chip-row">' +
        '<button type="button" id="f_chip_rec" class="opt-chip ' + (hasSer ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleFormOpt(\'rec\')">↻ Serie</button>' +
        '<button type="button" id="f_chip_nudge" class="opt-chip ' + (hasNudge ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleFormOpt(\'nudge\')">Stupser</button>' +
        '<button type="button" id="f_chip_chk" class="opt-chip ' + (hasChk ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleFormOpt(\'chk\')">☑ Checkliste</button>' +
        '<button type="button" id="f_chip_obj" class="opt-chip ' + (hasObj ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleFormOpt(\'obj\')">Objekt</button>' +
        '<button type="button" id="f_chip_more" class="opt-chip ' + (hasMore ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.toggleFormOpt(\'more\')">Mehr</button>' +
      '</div>' +
      '<div id="f_opt_rec" class="opt-panel" style="display:' + (hasSer ? "block" : "none") + ';">' +
        '<div class="field"><label>Auftragsserie / Intervall</label><select id="f_t_rec" onchange="REMK_MOD_AUFGABEN.onRecChange()">' +
          '<option value="once" ' + (curRec === "once" ? "selected" : "") + '>Einmalig</option>' +
          '<option value="daily" ' + (curRec === "daily" ? "selected" : "") + '>Täglich</option>' +
          '<option value="weekly" ' + (curRec === "weekly" ? "selected" : "") + '>Wöchentlich</option>' +
          '<option value="monthly" ' + (curRec === "monthly" ? "selected" : "") + '>Monatlich</option>' +
          '<option value="yearly" ' + (curRec === "yearly" ? "selected" : "") + '>Jährlich</option>' +
          '<option value="custom" ' + (curRec === "custom" ? "selected" : "") + '>Eigenes Wunsch-Intervall…</option>' +
        '</select></div>' +
        '<div id="f_t_rec_box" style="display:' + (curRec === "once" ? "none" : "block") + ';">' +
          '<div class="f-grid">' +
            '<div class="field"><label>Alle (Anzahl)</label><input type="number" min="1" max="365" class="input" id="f_t_rec_every" onchange="REMK_MOD_AUFGABEN.onRecIntervalChange()" value="' + (sm ? sm.every : 1) + '"></div>' +
            '<div class="field"><label>Einheit</label><select id="f_t_rec_unit" onchange="REMK_MOD_AUFGABEN.onRecIntervalChange()">' +
              '<option value="days" ' + (!sm || sm.unit === "days" ? "selected" : "") + '>Tage</option>' +
              '<option value="weeks" ' + (sm && sm.unit === "weeks" ? "selected" : "") + '>Wochen</option>' +
              '<option value="months" ' + (sm && sm.unit === "months" ? "selected" : "") + '>Monate</option>' +
              '<option value="years" ' + (sm && sm.unit === "years" ? "selected" : "") + '>Jahre</option>' +
            '</select></div>' +
          '</div>' +
          '<div class="field" style="margin-bottom:0;"><label>Serien-Verhalten (max. 1 offen)</label><select id="f_t_rec_mode">' +
            '<option value="fixed" ' + (!sm || sm.mode === "fixed" ? "selected" : "") + '>Jeden Tag 1× neu (Vortag ersetzen)</option>' +
            '<option value="completion" ' + (sm && sm.mode === "completion" ? "selected" : "") + '>Erst nach Abhaken neu (bleibt bis erledigt)</option>' +
          '</select></div>' +
        '</div>' +
      '</div>' +
      '<div id="f_opt_nudge" class="opt-panel" style="display:' + (hasNudge ? "block" : "none") + ';">' +
        '<div class="field"><label>Erinnerungs-Uhrzeit (Aufgabe erscheint still um 00:00 · Ruhezeit 20:30–07:30)</label>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<button type="button" class="pill-btn ' + (curNudge === "none" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setNudgePreset(\'none\')">Still</button>' +
            '<button type="button" id="f_nt_btn_0730" class="pill-btn ' + (curNudge !== "none" && curNudgeTime === "07:30" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setNudgePreset(\'07:30\')">07:30 Morgens</button>' +
            '<button type="button" id="f_nt_btn_1430" class="pill-btn ' + (curNudge !== "none" && curNudgeTime === "14:30" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setNudgePreset(\'14:30\')">14:30 Schule</button>' +
            '<button type="button" id="f_nt_btn_1830" class="pill-btn ' + (curNudge !== "none" && curNudgeTime === "18:30" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setNudgePreset(\'18:30\')">18:30 Abends</button>' +
          '</div>' +
          '<select id="f_t_nudge" onchange="REMK_MOD_AUFGABEN.onNudgeChange()">' +
            '<option value="none" ' + (curNudge === "none" ? "selected" : "") + '>Still (kein Push, nur in Liste &amp; Widget)</option>' +
            '<option value="once_due" ' + (curNudge === "once_due" ? "selected" : "") + '>Einmalig zur gewählten Uhrzeit</option>' +
            '<option value="once_delay" ' + (curNudge === "once_delay" ? "selected" : "") + '>Einmalig nach Zeitraum</option>' +
            '<option value="interval" ' + (curNudge === "interval" ? "selected" : "") + '>Regelmäßig ab Uhrzeit bis erledigt</option>' +
          '</select>' +
        '</div>' +
        '<div id="f_t_nudge_box" style="display:' + (curNudge === "none" ? "none" : "block") + ';">' +
          '<div class="field"><label>Eigene Erinnerungs-Uhrzeit (HH:MM)</label><input type="time" class="input" id="f_t_nudge_time" value="' + esc(curNudgeTime) + '"></div>' +
          '<div class="f-grid">' +
            '<div class="field" id="f_t_nudge_int_wrap" style="display:' + (curNudge === "once_due" ? "none" : "block") + ';"><label>Zeitraum / Intervall</label><select id="f_t_nudge_min">' +
              '<option value="30" ' + (curNudgeMin === 30 ? "selected" : "") + '>Nach 30 Min.</option>' +
              '<option value="60" ' + (curNudgeMin === 60 ? "selected" : "") + '>Nach 1 Std.</option>' +
              '<option value="120" ' + (curNudgeMin === 120 ? "selected" : "") + '>Alle / nach 2 Std.</option>' +
              '<option value="240" ' + (curNudgeMin === 240 ? "selected" : "") + '>Alle / nach 4 Std.</option>' +
              '<option value="1440" ' + (curNudgeMin === 1440 ? "selected" : "") + '>Nach 1 Tag</option>' +
            '</select></div>' +
            '<div class="field" id="f_t_nudge_max_wrap" style="display:' + (curNudge === "interval" ? "block" : "none") + ';"><label>Max. Stupser</label><select id="f_t_nudge_max">' +
              '<option value="2" ' + (curNudgeMax === 2 ? "selected" : "") + '>Max. 2×</option>' +
              '<option value="3" ' + (curNudgeMax === 3 ? "selected" : "") + '>Max. 3×</option>' +
              '<option value="5" ' + (curNudgeMax === 5 ? "selected" : "") + '>Max. 5×</option>' +
            '</select></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="f_opt_chk" class="opt-panel" style="display:' + (hasChk || isBatchPreset ? "block" : "none") + ';">' +
        '<div id="f_batch_quick_int" style="display:' + (isBatchPreset ? "block" : "none") + ';margin-bottom:10px;">' +
          '<div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);margin-bottom:6px;">Einzel-Zyklus pro Punkt</div>' +
          '<div class="h-strip" style="padding:0;">' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_AUFGABEN.setBatchIntervalPreset(1,\'months\')">Monatlich</button>' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_AUFGABEN.setBatchIntervalPreset(3,\'months\')">Alle 3 Mon.</button>' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_AUFGABEN.setBatchIntervalPreset(6,\'months\')">Alle 6 Mon.</button>' +
            '<button type="button" class="pill-btn" onclick="REMK_MOD_AUFGABEN.setBatchIntervalPreset(1,\'years\')">Jährlich</button>' +
          '</div>' +
        '</div>' +
        '<div class="field"><label>Punkte / Räume (kommagetrennt)</label>' +
          '<input class="input" id="f_t_chk" value="' + esc(chkStr) + '" placeholder="z. B. Fenster Wohnzimmer, Fenster Küche, Dachfenster">' +
        '</div>' +
        '<button type="button" class="btn sm cyan" style="width:100%;margin-bottom:8px;" onclick="REMK_MOD_AUFGABEN.openAssetPickerForFormBatch()">+ Objekt / Raum aus Haus hinzufügen</button>' +
        '<input type="checkbox" id="f_t_batch" style="display:none;" ' + (isBatchPreset ? "checked" : "") + '>' +
      '</div>' +
      '<div id="f_opt_obj" class="opt-panel" style="display:' + (hasObj ? "block" : "none") + ';">' +
        '<div class="field" style="margin-bottom:0;"><label>Objekt / Raum</label>' +
          '<input type="hidden" id="f_t_asset" value="' + esc(selAssetId) + '">' +
          '<button type="button" class="asset-pick-trigger" id="f_t_asset_btn" onclick="REMK_MOD_AUFGABEN.openAssetPicker()">' +
            '<span><span id="f_t_asset_lbl">' + esc(selAssetObj ? selAssetObj.name : "Objekt oder Raum wählen…") + '</span>' +
            '<span class="apt-sub" id="f_t_asset_sub">' + esc(selAssetPath || "Tippen zum Suchen & Filtern") + '</span></span>' +
            '<span style="color:var(--text-muted);font-weight:800;">›</span>' +
          '</button>' +
        '</div>' +
        '<div id="f_t_part_wrap" style="display:none;"></div>' +
      '</div>' +
      '<div id="f_opt_more" class="opt-panel" style="display:' + (hasMore ? "block" : "none") + ';">' +
        '<div class="f-grid">' +
          '<div class="field"><label>Priorität</label><select id="f_t_prio">' +
            '<option value="normal" ' + (!t || t.priority === "normal" ? "selected" : "") + '>Normal</option>' +
            '<option value="high" ' + ((t && t.priority === "high") || (!t && curType === "issue") ? "selected" : "") + '>Hoch</option>' +
            '<option value="urgent" ' + (t && t.priority === "urgent" ? "selected" : "") + '>Sofort</option>' +
            '<option value="low" ' + (t && t.priority === "low" ? "selected" : "") + '>Niedrig</option>' +
          '</select></div>' +
          '<div class="field"><label>Sichtbarkeit</label><select id="f_t_vis">' +
            '<option value="family" ' + (!t || t.visibility === "family" ? "selected" : "") + '>Familie</option>' +
            '<option value="parents" ' + (t && t.visibility === "parents" ? "selected" : "") + '>Nur Eltern</option>' +
            '<option value="private" ' + (t && t.visibility === "private" ? "selected" : "") + '>Nur ich (Privat)</option>' +
            '<option value="extended" ' + (t && t.visibility === "extended" ? "selected" : "") + '>Großfamilie</option>' +
          '</select></div>' +
          '<div class="field"><label>Typ</label><select id="f_t_type">' +
            '<option value="task" ' + (curType === "task" ? "selected" : "") + '>Aufgabe</option>' +
            '<option value="issue" ' + (curType === "issue" ? "selected" : "") + '>Störungsmeldung</option>' +
            '<option value="pin" ' + (curType === "pin" ? "selected" : "") + '>Pinboard-Notiz</option>' +
          '</select></div>' +
          '<div class="field"><label>Team-Regel</label><select id="f_t_team">' +
            '<option value="one_enough" ' + (!t || t.teamRule === "one_enough" ? "selected" : "") + '>Einer reicht</option>' +
            '<option value="each" ' + (t && t.teamRule === "each" ? "selected" : "") + '>Jeder einzeln</option>' +
          '</select></div>' +
          '<div class="field"><label>Kosten (€)</label><input type="number" class="input" id="f_t_cost" value="' + (t ? (t.costEur || 0) : 0) + '"></div>' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;"><input type="checkbox" id="f_t_rev" ' + (t && t.requiresReview ? "checked" : "") + '>Eltern-Abnahme fürs Kind aktivieren</label>' +
      '</div>' +
      '<div class="action-bar">' +
        '<button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button>' +
        '<button class="btn primary" onclick="REMK_MOD_AUFGABEN.saveForm(\'' + (editId || "") + '\')">Speichern</button>' +
      '</div>';

    app.openSheet(t ? "Aufgabe bearbeiten" : (curType === "issue" ? "Störung melden" : "Neue Aufgabe"), body);
  }

  function saveForm(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var title = (document.getElementById("f_t_title").value || "").trim();
    if (!title) { app.toast("Bitte Titel eingeben."); return; }
    var assignees = Array.from(document.querySelectorAll('input[name="t_assign"]:checked')).map(function (el) { return el.value; });
    if (!assignees.length) assignees = [u.id];
    var chkRaw = (document.getElementById("f_t_chk").value || "").trim();
    var checklist = chkRaw ? chkRaw.split(",").map(function (s) { return { text: s.trim(), done: false }; }).filter(function (c) { return c.text; }) : [];

    var recVal = document.getElementById("f_t_rec").value;
    var recEvery = Math.max(1, parseInt((document.getElementById("f_t_rec_every") && document.getElementById("f_t_rec_every").value) || "1", 10) || 1);
    var recUnit = (document.getElementById("f_t_rec_unit") && document.getElementById("f_t_rec_unit").value) || "days";
    var recMode = (document.getElementById("f_t_rec_mode") && document.getElementById("f_t_rec_mode").value) || "completion";
    if (recVal !== "once" && recEvery > 1) recVal = "custom";
    if (recVal !== "once" && (recEvery > 1 || recUnit !== "days")) recMode = "completion";

    var nudgeMode = (document.getElementById("f_t_nudge") && document.getElementById("f_t_nudge").value) || "none";
    var nudgeIntervalMin = parseInt((document.getElementById("f_t_nudge_min") && document.getElementById("f_t_nudge_min").value) || "120", 10) || 120;
    var nudgeMaxCount = parseInt((document.getElementById("f_t_nudge_max") && document.getElementById("f_t_nudge_max").value) || "3", 10) || 3;
    var nudgeTime = (document.getElementById("f_t_nudge_time") && document.getElementById("f_t_nudge_time").value) || "14:30";

    var data = {
      title: title,
      type: document.getElementById("f_t_type").value,
      assignees: assignees,
      teamRule: document.getElementById("f_t_team").value,
      priority: document.getElementById("f_t_prio").value,
      dueAt: document.getElementById("f_t_due").value,
      visibility: document.getElementById("f_t_vis").value,
      recurrence: recVal,
      recEvery: recVal === "once" ? 1 : recEvery,
      recUnit: recVal === "once" ? "" : recUnit,
      recMode: recVal === "once" ? "fixed" : recMode,
      nudgeMode: nudgeMode,
      nudgeTime: nudgeTime,
      nudgeIntervalMin: nudgeIntervalMin,
      nudgeMaxCount: nudgeMaxCount,
      assetId: document.getElementById("f_t_asset").value,
      partId: (document.getElementById("f_t_part_id") && document.getElementById("f_t_part_id").value) || "",
      autoConsumeOnDone: !!(document.getElementById("f_t_part_id") && document.getElementById("f_t_part_id").value && document.getElementById("f_t_part_auto") && document.getElementById("f_t_part_auto").checked),
      costEur: parseFloat(document.getElementById("f_t_cost").value) || 0,
      batchCycle: !!(document.getElementById("f_t_batch") && document.getElementById("f_t_batch").checked),
      checklist: checklist,
      requiresReview: document.getElementById("f_t_rev").checked
    };

    function finishSave(photoId) {
      if (photoId) data.photoId = photoId;
      var savedTask = null;
      if (editId) {
        var existing = app.state.aufgaben.find(function (x) { return x.id === editId; });
        if (existing) {
          var wasDone = existing.status === "done";
          Object.assign(existing, data);
          if (data.recurrence !== "once") {
            if (!existing.seriesId) existing.seriesId = B.uid("s");
            existing.maxOpen = 1;
            if (wasDone && data.dueAt && data.dueAt >= B.todayIso(0)) {
              existing.status = "open";
              existing.completedAt = "";
              existing.completedBy = "";
              existing._nextSpawned = false;
              existing.updatedAt = B.nowIso();
            }
          }
          savedTask = existing;
        }
        if (typeof B.dedupeSeriesTasksV422 === "function") B.dedupeSeriesTasksV422(app.state);
        app.commit("Aufgabe aktualisiert");
      } else {
        var newSeriesId = data.recurrence !== "once" ? B.uid("s") : "";
        var newId = data.recurrence !== "once"
          ? buildSeriesInstanceId(newSeriesId, data.dueAt || B.todayIso(0))
          : nextTaskId(app.state);
        savedTask = Object.assign({
          id: newId,
          seriesId: newSeriesId || undefined,
          maxOpen: data.recurrence !== "once" ? 1 : undefined,
          status: "open", photoId: photoId || "",
          comments: [],
          createdAt: B.nowIso(), updatedAt: B.nowIso(), createdBy: u.id,
          completedAt: "", completedBy: ""
        }, data);
        app.state.aufgaben.unshift(savedTask);
        app.commit(data.recurrence !== "once" ? "Auftragsserie gestartet" : (data.type === "issue" ? "Störung gemeldet" : "Aufgabe erstellt"));
        var remoteTargets = assignees.filter(function (aid) { return aid !== u.id; });
        if (remoteTargets.length) firePushSafe(app, "task_assigned", savedTask, remoteTargets);
      }
      if (savedTask && B.isCloudConnected(app.state) && typeof B.sbSyncTaskNudge === "function") {
        var nudgeTargets = resolveCloudIds(app.state, savedTask.assignees);
        B.sbSyncTaskNudge(app.state, savedTask, u.name, nudgeTargets);
      }
      app.closeSheet(true);
    }

    var fileEl = document.getElementById("f_t_photo");
    if (fileEl && fileEl.files && fileEl.files[0]) {
      B.compressImageFile(fileEl.files[0], 1024, function (dataUrl) {
        var pid = B.uid("iss");
        B.saveMedia(pid, dataUrl, function () {
          data.attachment = { mediaId: pid, fileName: "Aufgabe_" + pid + ".jpg", mimeType: "image/jpeg", sizeBytes: Math.round(dataUrl.length * 0.75), visibility: data.visibility || "family", moduleKey: "aufgaben", storagePath: "", cloudSynced: false, cloudState: "queued", uploadedAt: B.nowIso() };
          finishSave(pid);
          if (typeof B.sbUploadMediaFile === "function") B.sbUploadMediaFile(app.state, data.attachment, dataUrl);
        });
      });
    } else {
      finishSave("");
    }
  }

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
    var newId = nextTaskId(app.state);
    app.state.aufgaben.unshift({
      id: newId, type: "task", title: sop.title,
      checklist: (sop.steps || []).map(function (st) { return { text: st, done: false }; }),
      comments: [],
      assignees: [app.getActiveUser().id], teamRule: "one_enough", priority: "normal",
      status: "open", createdAt: B.nowIso(), createdBy: app.getActiveUser().id,
      dueAt: B.todayIso(3), completedAt: "", completedBy: "",
      recurrence: "once", nudgeMode: "none", requiresReview: false, assetId: sop.assetId || "", visibility: "parents", costEur: 0, photoId: ""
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
      '<div class="field"><label>Prüfschritte (eine Zeile pro Schritt)</label><textarea id="f_sop_s" rows="4" placeholder="Schritt 1&#10;Schritt 2&#10;Schritt 3"></textarea></div>' +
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


  function consumeLinkedPartOnTaskDone(app, t) {
    var B = global.REMK_BRIDGE;
    if (!app || !t || !t.assetId || !t.partId || !t.autoConsumeOnDone || t._partConsumed) return "";
    var o = (app.state.objekte || []).find(function (x) { return x && x.id === t.assetId; });
    if (!o || !Array.isArray(o.consumables)) return "";
    var pt = o.consumables.find(function (c) { return c && c.id === t.partId; });
    if (!pt) return "";
    t._partConsumed = true;
    var curQty = (pt.qty == null || pt.qty === "") ? 0 : (parseFloat(pt.qty) || 0);
    pt.qty = Math.max(0, Math.round((curQty - 1) * 10) / 10);
    var msg = "1× " + pt.name + " ausgebucht (Rest: " + pt.qty + ")";
    if (pt.minQty > 0 && pt.qty < pt.minQty) {
      app.state.einkauf = app.state.einkauf || [];
      var fullName = pt.name + (pt.spec ? (" (" + pt.spec + ")") : "");
      var exists = app.state.einkauf.find(function (s) {
        return s && !s.promoOnly && (s.partId === pt.id || B.normPriceKey(s.name) === B.normPriceKey(fullName));
      });
      if (!exists) {
        var relistQty = Math.max(1, pt.minQty);
        app.state.einkauf.unshift({
          id: B.uid("sh"),
          name: fullName,
          ean: pt.ean || "",
          amount: B.formatAmountParts(relistQty, pt.unit || "Stk"),
          qty: relistQty,
          unit: pt.unit || "Stk",
          store: pt.dept || "Baumarkt",
          dept: pt.dept || "Baumarkt",
          targetLocation: o.name || "Werkstatt",
          estPrice: pt.priceEur > 0 ? pt.priceEur : null,
          actualPrice: null,
          checked: false,
          source: "assetPart",
          assetId: o.id,
          assetName: o.name,
          partId: pt.id
        });
        msg += " · Nachkauf auf Einkaufsliste";
      }
    }
    return msg;
  }

  function renderContextualPartBox(assetId, selectedPartId, autoOn) {
    var box = document.getElementById("f_t_part_wrap");
    if (!box) return;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var o = assetId ? (app.state.objekte || []).find(function (x) { return x && x.id === assetId; }) : null;
    var parts = (o && Array.isArray(o.consumables)) ? o.consumables : [];
    if (!parts.length) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }
    box.style.display = "block";
    box.innerHTML =
      '<div class="field" style="margin-top:8px;margin-bottom:6px;"><label>Ersatzteil bei Erledigung ausbuchen (optional)</label>' +
        '<select id="f_t_part_id" class="input">' +
          '<option value="">Kein Teil verknüpfen</option>' +
          parts.map(function (pt) {
            return '<option value="' + esc(pt.id) + '" ' + (selectedPartId === pt.id ? "selected" : "") + '>' + esc(pt.name) + (pt.qty != null ? (" · Bestand: " + pt.qty) : "") + '</option>';
          }).join("") +
        '</select>' +
      '</div>' +
      '<label class="chk-line" style="font-size:0.78rem;"><input type="checkbox" id="f_t_part_auto" ' + (autoOn ? "checked" : "") + '> <span>Beim Abhaken automatisch 1 Stk. ausbuchen (&amp; bei Knappheit auf Einkaufsliste)</span></label>';
  }

  function toggle(id, opts) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return false;
    var now = B.nowIso();
    var toastMsg = "";
    if (t.status === "done") {
      t.status = "open"; t.completedAt = ""; t.completedBy = ""; t.updatedAt = now;
    } else if (u.role === "child" && t.requiresReview && t.status !== "pending_review") {
      t.status = "pending_review"; t.completedAt = now; t.completedBy = u.id; t.updatedAt = now;
      toastMsg = "An Eltern zur Prüfung gemeldet";
      var revTargets = t.createdBy ? [t.createdBy] : [];
      firePushSafe(app, "task_review", t, revTargets);
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
      (t.assignees || []).forEach(function (aid) {
        var mChild = (app.state.members || []).find(function (x) { return x && x.id === aid && x.role === "child" && x.starsEnabled; });
        if (mChild) {
          mChild.starsCount = (parseInt(mChild.starsCount || 0, 10) || 0) + 1;
          if (!toastMsg) toastMsg = "+1 Stern für " + mChild.name + "!";
        }
      });
    } else {
      t.status = "done";
      if (!t.completedAt) t.completedAt = now;
      if (!t.completedBy) t.completedBy = u.id;
      t.updatedAt = now;
      if (t.createdBy && t.createdBy !== u.id) {
        firePushSafe(app, "task_done", t, [t.createdBy]);
      }
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
      var partMsg = consumeLinkedPartOnTaskDone(app, t);
      var nxt = spawnNextSeriesOccurrence(app, t);
      if (nxt) {
        var dFmt = nxt.dueAt.slice(8, 10) + "." + nxt.dueAt.slice(5, 7) + "." + nxt.dueAt.slice(0, 4);
        toastMsg = "Erledigt · Nächste Serie am " + dFmt + (partMsg ? (" · " + partMsg) : "");
      } else if (partMsg) {
        toastMsg = partMsg;
      }
      if (typeof B.dedupeSeriesTasksV422 === "function") B.dedupeSeriesTasksV422(app.state);
    }
    if (!(opts && opts.noCommit)) {
      app.commit(toastMsg || undefined);
    }
    return true;
  }

  function approve(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    var msg = "Aufgabe abgenommen";
    if (t) {
      var now = B.nowIso();
      t.status = "done";
      if (!t.completedAt) t.completedAt = now;
      t.updatedAt = now;
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
      var targets = (t.assignees || []).filter(function (aid) { return aid !== u.id; });
      if (targets.length) firePushSafe(app, "task_done", t, targets);
      var nxt = spawnNextSeriesOccurrence(app, t);
      if (nxt) {
        var dFmt = nxt.dueAt.slice(8, 10) + "." + nxt.dueAt.slice(5, 7) + "." + nxt.dueAt.slice(0, 4);
        msg = "Abgenommen · Nächste Serie am " + dFmt;
      }
      if (typeof B.dedupeSeriesTasksV422 === "function") B.dedupeSeriesTasksV422(app.state);
    }
    app.closeSheet(true);
    app.commit(msg);
  }

  function remove(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    app.state.aufgaben = app.state.aufgaben.filter(function (x) { return x.id !== id; });
    if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, id, "cancelled");
    app.closeSheet(true);
    app.commit("Aufgabe gelöscht");
  }

  function setQuickDue(daysOffset) {
    var iso = global.REMK_BRIDGE.todayIso(daysOffset || 0);
    var inp = document.getElementById("f_t_due");
    if (inp) inp.value = iso;
    syncQuickDueBtns();
    renderContextualPartBox(selAssetId, t ? (t.partId || "") : "", !!(t && t.autoConsumeOnDone));
  }

  function syncQuickDueBtns() {
    var inp = document.getElementById("f_t_due");
    var v = inp ? inp.value : "";
    var map = { 0: global.REMK_BRIDGE.todayIso(0), 1: global.REMK_BRIDGE.todayIso(1), 7: global.REMK_BRIDGE.todayIso(7) };
    [0, 1, 7].forEach(function (d) {
      var b = document.getElementById("f_due_btn_" + d);
      if (b) b.classList.toggle("active", v === map[d]);
    });
  }

  function toggleFormOpt(key) {
    var box = document.getElementById("f_opt_" + key);
    var chip = document.getElementById("f_chip_" + key);
    if (!box) return;
    var show = box.style.display === "none";
    box.style.display = show ? "block" : "none";
    if (chip) chip.classList.toggle("active", show);
  }


  function bookTaskCostToFinance(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var t = (app.state.aufgaben || []).find(function (x) { return x.id === id; });
    if (!t || !(parseFloat(t.costEur) >0)) return;
    if (t.bookedFinanceId) { app.toast("Bereits in Finanzen gebucht."); return; }
    app.state.finanzen = app.state.finanzen || {};
    app.state.finanzen.ausgaben = app.state.finanzen.ausgaben || [];
    var txId = B.uid("aus");
    app.state.finanzen.ausgaben.unshift({
      id: txId, title: t.title, amount: Math.round(parseFloat(t.costEur) * 100) / 100,
      date: B.todayIso(0), category: t.assetId ? "Haus & Wartung" : "Aufgaben",
      assetId: t.assetId || "", sourceTaskId: t.id, visibility: "parents"
    });
    t.bookedFinanceId = txId;
    app.commit("Aufgaben-Kosten (" + t.costEur + " €) in Finanzen gebucht");
    openDetail(id, true);
  }


  var _apAreaFilter = "Alle";

  function getRecentAssetIds() {
    try {
      var raw = localStorage.getItem("remk_recent_assets_v435");
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function rememberRecentAsset(id) {
    if (!id) return;
    try {
      var list = getRecentAssetIds().filter(function (x) { return x !== id; });
      list.unshift(id);
      localStorage.setItem("remk_recent_assets_v435", JSON.stringify(list.slice(0, 6)));
    } catch (e) {}
  }

  function isAssetAreaOrRoom(list, obj) {
    if (!obj) return false;
    if (obj.nodeType === "area" || obj.nodeType === "room") return true;
    if (obj.nodeType === "device") {
      return (list || []).some(function (x) { return x && x.parentId === obj.id; });
    }
    var cat = String(obj.category || "").toLowerCase();
    if (/^(haus|wohnung|garten|gebäude|gebaeude|etage|geschoss|raum|zimmer|bereich)$/.test(cat)) return true;
    return (list || []).some(function (x) { return x && x.parentId === obj.id; });
  }

  function getAssetPathParts(list, obj) {
    var full = (global.REMK_MOD_OBJEKTE && global.REMK_MOD_OBJEKTE.getFullPathLabel)
      ? global.REMK_MOD_OBJEKTE.getFullPathLabel(list, obj.id)
      : (obj.name || "");
    var parts = String(full).split("›").map(function (s) { return s.trim(); }).filter(Boolean);
    var parentPath = parts.length > 1 ? parts.slice(0, -1).join(" · ") : (obj.category || "Objekt");

    // Nur echte Räume/Bereiche (oder Knoten mit Unterobjekten) als Bereichs-Filter nutzen
    var area = "";
    var cur = obj;
    var guard = 0;
    while (cur && guard < 10) {
      if (isAssetAreaOrRoom(list, cur)) {
        area = cur.name || "";
        break;
      }
      cur = cur.parentId ? (list || []).find(function (x) { return x && x.id === cur.parentId; }) : null;
      guard++;
    }
    if (!area) area = parts[0] || "Sonstiges";
    return { full: full, area: area, parentPath: parentPath };
  }

  var _apBatchTaskId = "";
  var _apFormBatchMode = false;
  var _apBatchPickedIds = [];

  function isAssetPickerMultiMode() {
    return !!(_apFormBatchMode || _apBatchTaskId);
  }

  function closeAssetPicker() {
    var m = document.getElementById("remk-asset-picker-modal");
    if (m) m.classList.remove("open");
    _apFormBatchMode = false;
    _apBatchTaskId = "";
    _apBatchPickedIds = [];
  }

  function setFormBatchMode(on) {
    if (on && global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("batch_tasks")) return;
    var cb = document.getElementById("f_t_batch");
    if (cb) cb.checked = !!on;
    var bS = document.getElementById("f_mode_single");
    var bB = document.getElementById("f_mode_batch");
    if (bS) bS.classList.toggle("active", !on);
    if (bB) bB.classList.toggle("active", !!on);
    var ban = document.getElementById("f_batch_banner");
    if (ban) ban.style.display = on ? "flex" : "none";
    var qi = document.getElementById("f_batch_quick_int");
    if (qi) qi.style.display = on ? "block" : "none";
    var chkPan = document.getElementById("f_opt_chk");
    if (chkPan && on) chkPan.style.display = "block";
    var chkChip = document.getElementById("f_chip_chk");
    if (chkChip && on) chkChip.classList.add("active");
    if (on) {
      var recEl = document.getElementById("f_t_rec");
      if (recEl && recEl.value === "once") setBatchIntervalPreset(3, "months");
    }
  }

  function setBatchIntervalPreset(every, unit) {
    var recEl = document.getElementById("f_t_rec");
    var evEl = document.getElementById("f_t_rec_every");
    var unEl = document.getElementById("f_t_rec_unit");
    var recBox = document.getElementById("f_t_rec_box");
    if (recEl) recEl.value = "custom";
    if (evEl) evEl.value = String(every || 3);
    if (unEl) unEl.value = unit || "months";
    if (recBox) recBox.style.display = "block";
    global.REMK_APP.toast("Einzel-Zyklus gesetzt: alle " + every + " " + (unit === "years" ? "Jahr(e)" : "Monat(e)"));
  }

  function openAssetPickerForFormBatch() {
    _apFormBatchMode = true;
    _apBatchTaskId = "";
    _apBatchPickedIds = [];
    openAssetPicker();
  }

  function openAssetPickerForBatch(taskId) {
    _apFormBatchMode = false;
    _apBatchTaskId = taskId || "";
    _apBatchPickedIds = [];
    openAssetPicker();
  }

  function updateAssetPickerBatchCta() {
    var btn = document.getElementById("ap-batch-confirm-btn");
    if (!btn) return;
    var n = _apBatchPickedIds.length;
    btn.textContent = n > 0 ? ("Übernehmen (" + n + ")") : "Fertig";
    btn.disabled = n === 0;
  }

  function confirmBatchAssetSelection() {
    var app = global.REMK_APP;
    var list = (app && app.state && app.state.objekte) || [];
    var pickedObjs = _apBatchPickedIds.map(function (id) {
      return list.find(function (o) { return o && o.id === id; });
    }).filter(Boolean);

    if (_apFormBatchMode) {
      var inpF = document.getElementById("f_t_chk");
      if (inpF && pickedObjs.length) {
        var existing = String(inpF.value || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
        var added = 0;
        pickedObjs.forEach(function (oF) {
          rememberRecentAsset(oF.id);
          if (existing.indexOf(oF.name) < 0) {
            existing.push(oF.name);
            added++;
          }
        });
        inpF.value = existing.join(", ");
        if (added > 0) app.toast(added === 1 ? (pickedObjs[0].name + " hinzugefügt") : (added + " Punkte hinzugefügt"));
      }
      closeAssetPicker();
      return;
    }

    if (_apBatchTaskId) {
      var bTid = _apBatchTaskId;
      var tB = (app.state.aufgaben || []).find(function (x) { return x.id === bTid; });
      if (tB && pickedObjs.length) {
        tB.checklist = normChecklist(tB.checklist);
        var addedN = 0;
        pickedObjs.forEach(function (oB) {
          rememberRecentAsset(oB.id);
          tB.checklist.push({ id: global.REMK_BRIDGE.uid("ci"), text: oB.name, assetId: oB.id, done: false, lastDoneAt: "", lastDoneBy: "", nextDueAt: "" });
          addedN++;
        });
        tB.status = "open";
        tB.updatedAt = global.REMK_BRIDGE.nowIso();
        app.commit(addedN === 1 ? (pickedObjs[0].name + " zum Sammelauftrag hinzugefügt") : (addedN + " Punkte zum Sammelauftrag hinzugefügt"));
      }
      closeAssetPicker();
      openDetail(bTid, true);
      return;
    }
    closeAssetPicker();
  }

  function pickAsset(assetId) {
    if (isAssetPickerMultiMode()) {
      if (!assetId) { closeAssetPicker(); return; }
      var idxM = _apBatchPickedIds.indexOf(assetId);
      if (idxM >= 0) _apBatchPickedIds.splice(idxM, 1);
      else _apBatchPickedIds.push(assetId);
      document.querySelectorAll(".ap-recent-wrap .ap-pill[data-rid]").forEach(function (p) {
        p.classList.toggle("active", _apBatchPickedIds.indexOf(p.getAttribute("data-rid")) >= 0);
      });
      renderAssetPickerList();
      updateAssetPickerBatchCta();
      return;
    }

    var app = global.REMK_APP;
    var hid = document.getElementById("f_t_asset");
    var lbl = document.getElementById("f_t_asset_lbl");
    var sub = document.getElementById("f_t_asset_sub");
    if (hid) hid.value = assetId || "";
    if (!assetId) {
      if (lbl) lbl.textContent = "Ohne Objektzuordnung";
      if (sub) sub.textContent = "Tippen zum Suchen & Filtern";
    } else {
      rememberRecentAsset(assetId);
      var list = (app && app.state && app.state.objekte) || [];
      var obj = list.find(function (o) { return o.id === assetId; });
      if (obj) {
        var info = getAssetPathParts(list, obj);
        if (lbl) lbl.textContent = obj.name;
        if (sub) sub.textContent = info.parentPath;
      }
    }
    renderContextualPartBox(assetId || "", "", true);
    closeAssetPicker();
  }

  function renderAssetPickerList() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var list = (app && app.state && app.state.objekte) || [];
    var inp = document.getElementById("ap-search-input");
    var q = inp ? String(inp.value || "").trim().toLowerCase() : "";
    var curId = (document.getElementById("f_t_asset") && document.getElementById("f_t_asset").value) || "";
    var multi = isAssetPickerMultiMode();
    var host = document.getElementById("ap-list-host");
    if (!host) return;

    var items = list.map(function (o) {
      var info = getAssetPathParts(list, o);
      return { obj: o, full: info.full, area: info.area, parentPath: info.parentPath };
    }).filter(function (it) {
      if (_apAreaFilter !== "Alle" && it.area !== _apAreaFilter) return false;
      if (!q) return true;
      return (it.obj.name + " " + it.full + " " + (it.obj.category || "")).toLowerCase().indexOf(q) !== -1;
    });

    if (!items.length) {
      host.innerHTML = '<div class="empty-msg">Kein passendes Objekt gefunden.</div>';
      return;
    }
    host.innerHTML = items.map(function (it) {
      var act = multi ? (_apBatchPickedIds.indexOf(it.obj.id) >= 0) : (it.obj.id === curId);
      return '<button type="button" class="ap-row ' + (act ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.pickAsset(\'' + esc(it.obj.id) + '\')">' +
        '<div><div class="ap-row-title">' + esc(it.obj.name) + '</div><div class="ap-row-path">' + esc(it.parentPath) + '</div></div>' +
        (act ? '<span class="ap-row-check">✓</span>' : '') +
      '</button>';
    }).join("");
  }

  function setAssetPickerArea(area) {
    _apAreaFilter = area || "Alle";
    document.querySelectorAll("#ap-area-pills .ap-pill").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-area") === _apAreaFilter);
    });
    renderAssetPickerList();
  }

  function openAssetPicker() {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var list = (app && app.state && app.state.objekte) || [];
    var multi = isAssetPickerMultiMode();
    _apAreaFilter = "Alle";

    var m = document.getElementById("remk-asset-picker-modal");
    if (!m) {
      m = document.createElement("div");
      m.id = "remk-asset-picker-modal";
      m.onclick = function (e) { if (e.target === m) closeAssetPicker(); };
      document.body.appendChild(m);
    }

    var areaSet = {};
    list.forEach(function (o) {
      if (!isAssetAreaOrRoom(list, o)) return;
      if (o.name) areaSet[o.name] = true;
    });
    var areas = ["Alle"].concat(Object.keys(areaSet).sort(function (a, b) { return a.localeCompare(b, "de"); }).slice(0, 12));
    var recentIds = getRecentAssetIds();
    var recents = recentIds.map(function (rid) { return list.find(function (o) { return o.id === rid; }); }).filter(Boolean).slice(0, 4);

    var recentHtml = recents.length
      ? '<div class="ap-recent-wrap"><div class="ios-sec-lbl" style="margin:0 0 6px 2px;">Zuletzt genutzt</div><div class="ap-pills">' +
          recents.map(function (o) {
            var rAct = multi && _apBatchPickedIds.indexOf(o.id) >= 0;
            return '<button type="button" class="ap-pill ' + (rAct ? "active" : "") + '" data-rid="' + esc(o.id) + '" onclick="REMK_MOD_AUFGABEN.pickAsset(\'' + esc(o.id) + '\')">' + esc(o.name) + '</button>';
          }).join("") +
        '</div></div>'
      : '';

    var areaHtml = areas.length > 1
      ? '<div class="ap-pills" id="ap-area-pills">' +
          areas.map(function (a) {
            return '<button type="button" class="ap-pill ' + (a === "Alle" ? "active" : "") + '" data-area="' + esc(a) + '" onclick="REMK_MOD_AUFGABEN.setAssetPickerArea(\'' + esc(a).replace(/'/g, "\\'") + '\')">' + esc(a) + '</button>';
          }).join("") +
        '</div>'
      : '';

    var footHtml = multi
      ? '<div class="ap-foot">' +
          '<button type="button" class="btn" style="flex:1;" onclick="REMK_MOD_AUFGABEN.closeAssetPicker()">Abbrechen</button>' +
          '<button type="button" id="ap-batch-confirm-btn" class="btn primary" style="flex:2;" disabled onclick="REMK_MOD_AUFGABEN.confirmBatchAssetSelection()">Fertig</button>' +
        '</div>'
      : '<div class="ap-foot"><button type="button" class="btn" style="width:100%;" onclick="REMK_MOD_AUFGABEN.pickAsset(\'\')">Ohne Objekt zuordnen</button></div>';

    m.innerHTML =
      '<div class="ap-sheet">' +
        '<div class="sheet-handle"></div>' +
        '<div class="ap-head"><h4>' + (multi ? "Objekte / Räume wählen" : "Objekt oder Raum wählen") + '</h4><button type="button" class="btn sm sheet-close-x" style="width:34px;height:34px;border-radius:50%;padding:0;" onclick="REMK_MOD_AUFGABEN.closeAssetPicker()" aria-label="Schließen">✕</button></div>' +
        '<div class="ap-search-wrap"><input type="search" id="ap-search-input" class="ap-search-inp" placeholder="Suchen (z. B. Trockner, Heizung, Auto)…" oninput="REMK_MOD_AUFGABEN.renderAssetPickerList()"></div>' +
        recentHtml +
        areaHtml +
        '<div class="ap-list" id="ap-list-host"></div>' +
        footHtml +
      '</div>';
    m.classList.add("open");
    renderAssetPickerList();
    if (multi) updateAssetPickerBatchCta();
  }

  global.REMK_MOD_AUFGABEN = {
    bookTaskCostToFinance: bookTaskCostToFinance,
    setQuickDue: setQuickDue, syncQuickDueBtns: syncQuickDueBtns, toggleFormOpt: toggleFormOpt,
    getVisibleTasks: getVisibleTasks, isTaskMine: isTaskMine, formatSeriesLabel: formatSeriesLabel, rolloverDailyFreshSeries: rolloverDailyFreshSeries,
    renderTaskRow: renderTaskRow, render: render,
    openDetail: openDetail, markStarted: markStarted, sendManualNudge: sendManualNudge, saveComment: saveComment,
    toggleCheckStep: toggleCheckStep, addCheckStep: addCheckStep,
    openForm: openForm, saveForm: saveForm, onRecChange: onRecChange, onRecIntervalChange: onRecIntervalChange, onNudgeChange: onNudgeChange, setNudgePreset: setNudgePreset, openAssetPicker: openAssetPicker, openAssetPickerForBatch: openAssetPickerForBatch, setFormBatchMode: setFormBatchMode, setBatchIntervalPreset: setBatchIntervalPreset, openAssetPickerForFormBatch: openAssetPickerForFormBatch, setBatchFilter: setBatchFilter, deleteTaskPhoto: deleteTaskPhoto, confirmDeleteTaskPhoto: confirmDeleteTaskPhoto, openTaskPhotoLightbox: openTaskPhotoLightbox, closeAssetPicker: closeAssetPicker, pickAsset: pickAsset, confirmBatchAssetSelection: confirmBatchAssetSelection, setAssetPickerArea: setAssetPickerArea, renderAssetPickerList: renderAssetPickerList,
    openRundgaenge: openRundgaenge, startRundgang: startRundgang, openNewRundgang: openNewRundgang, saveNewRundgang: saveNewRundgang,
    toggle: toggle, approve: approve, remove: remove,
    setStatusTab: function (st) { uiFilter.statusTab = st; uiFilter.showDone = (st === "done"); global.REMK_APP.render(); },
    setPerson: function (p) { uiFilter.person = p; global.REMK_APP.render(); },
    setSort: function (s) { uiFilter.sortBy = s || "due"; global.REMK_APP.render(); },
    toggleShowDone: function () { uiFilter.showDone = !uiFilter.showDone; global.REMK_APP.render(); }
  };
})(window);
