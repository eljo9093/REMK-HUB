/* ============================================================================
   RE:MK Modul: Aufgaben v41.8
   - Standard-Ansicht: "Meine" offenen Aufgaben (1-Tap Umschalter Meine | Alle)
   - Echte Auftragsserien mit Wunsch-Intervall (alle X Tage/Wochen/Monate/Jahre)
   - Echtzeit-Push & Ersteller-Rückmeldungen (Neu, Gestartet, Zur Prüfung,
     Erledigt, Rückfrage/Kommentar)
   - Manuelles 👋 Anstupsen (Eltern/Ersteller, 30-Min.-Cooldown)
   - Zeitgesteuerte Auto-Stupser (einmalig oder Intervall, max. 3×, Ruhezeit)
   ============================================================================ */
(function (global) {
  "use strict";

  var uiFilter = { person: "mine", statusTab: "open", showDone: false };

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
    if (t.nudgeMode === "once_delay") return "Stupser nach " + hStr;
    if (t.nudgeMode === "once_due") return "Stupser am Fälligkeitstag";
    if (t.nudgeMode === "interval") return "Auto-Stupser alle " + hStr + " (max. " + (t.nudgeMaxCount || 3) + "×)";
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
    var mode = (t.recMode === "completion") ? "completion" : "fixed";
    return { every: every, unit: unit, mode: mode };
  }

  function formatSeriesLabel(t) {
    var sm = getSeriesMeta(t);
    if (!sm) return "";
    var map1 = { days: "Täglich", weeks: "Wöchentlich", months: "Monatlich", years: "Jährlich" };
    var mapN = { days: "Tage", weeks: "Wochen", months: "Monate", years: "Jahre" };
    var base = sm.every === 1 ? (map1[sm.unit] || "Serie") : ("Alle " + sm.every + " " + (mapN[sm.unit] || "Tage"));
    return base + (sm.mode === "completion" ? " (ab Erl.)" : "");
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

  function spawnNextSeriesOccurrence(app, t) {
    var sm = getSeriesMeta(t);
    if (!sm || t._nextSpawned) return null;
    var B = global.REMK_BRIDGE;
    var today = B.todayIso(0);
    var anchor = (sm.mode === "completion") ? today : (t.dueAt || today);
    var nextDue = addIntervalToIso(anchor, sm.every, sm.unit);
    if (sm.mode === "fixed" && nextDue <= today) {
      var guard = 0;
      while (nextDue <= today && guard < 48) {
        nextDue = addIntervalToIso(nextDue, sm.every, sm.unit);
        guard++;
      }
    }
    t._nextSpawned = true;
    var freshChecklist = normChecklist(t.checklist).map(function (c) { return { text: c.text, done: false }; });
    var nextTask = {
      id: nextTaskId(app.state),
      seriesId: t.seriesId || t.id,
      type: t.type || "task",
      title: t.title,
      checklist: freshChecklist,
      comments: [],
      assignees: (t.assignees || []).slice(),
      teamRule: t.teamRule || "one_enough",
      priority: t.priority || "normal",
      status: "open",
      createdAt: B.nowIso(),
      createdBy: t.createdBy || app.getActiveUser().id,
      dueAt: nextDue,
      completedAt: "",
      completedBy: "",
      recurrence: t.recurrence,
      recEvery: sm.every,
      recUnit: sm.unit,
      recMode: sm.mode,
      nudgeMode: t.nudgeMode || "none",
      nudgeIntervalMin: t.nudgeIntervalMin || 120,
      nudgeMaxCount: t.nudgeMaxCount || 3,
      requiresReview: !!t.requiresReview,
      assetId: t.assetId || "",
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
    var serLbl = formatSeriesLabel(t);
    var serInfo = serLbl ? " · ↻ " + serLbl : "";
    var commInfo = (t.comments && t.comments.length) ? (" · 💬 " + t.comments.length) : "";

    var checkCls = t.status === "done" ? "done" : (t.status === "pending_review" ? "pending" : "");
    var checkTxt = t.status === "done" ? "✓" : (t.status === "pending_review" ? "!" : "");

    var rightTag = "";
    if (t.status === "pending_review") rightTag = '<span class="tag amber">Prüfen</span>';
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
          '<div class="row-title">' + esc(t.title) + '</div>' +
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

    var personStrip = "";
    if (!isChild) {
      var others = (app.state.members || []).filter(function (m) { return m.id !== u.id; });
      personStrip = '<div class="h-strip">' +
        '<button class="pill-btn ' + (uiFilter.person === "mine" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'mine\')"><span class="dot" style="background:' + u.color + '"></span>Meine (' + myOpenCnt + ')</button>' +
        '<button class="pill-btn ' + (uiFilter.person === "all" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'all\')">Alle (' + allOpenCnt + ')</button>' +
        others.map(function (m) {
          var mOpen = allVis.filter(function (t) { return t.status !== "done" && isTaskMine(t, m.id); }).length;
          return '<button class="pill-btn ' + (uiFilter.person === m.id ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setPerson(\'' + m.id + '\')"><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + (mOpen ? ' ' + mOpen : '') + '</button>';
        }).join("") +
      '</div>';
    }

    var tabPills =
      '<div class="h-strip" style="' + (personStrip ? 'padding-top:0;' : '') + '">' +
        '<button class="pill-btn ' + (uiFilter.statusTab === "open" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'open\')">Offen ' + openCnt + '</button>' +
        (!isChild ? '<button class="pill-btn ' + (uiFilter.statusTab === "review" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'review\')">Prüfen ' + revCnt + '</button>' : '') +
        '<button class="pill-btn ' + (uiFilter.statusTab === "done" ? "active" : "") + '" onclick="REMK_MOD_AUFGABEN.setStatusTab(\'done\')">Erledigt' + (doneCntAll ? ' ' + doneCntAll : '') + '</button>' +
      '</div>';

    var filtered = allVis.filter(function (t) {
      if (uiFilter.statusTab === "open" && t.status === "done") return false;
      if (uiFilter.statusTab === "review") return t.status === "pending_review";
      if (uiFilter.statusTab === "done" && t.status !== "done") return false;
      if (uiFilter.person === "mine" && !isTaskMine(t, u.id)) return false;
      if (uiFilter.person !== "all" && uiFilter.person !== "mine" && (t.assignees || []).indexOf(uiFilter.person) < 0) return false;
      return true;
    });

    var prioOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
    filtered.sort(function (a, b) {
      if (a.status === "pending_review" && b.status !== "pending_review") return -1;
      if (a.status !== "pending_review" && b.status === "pending_review") return 1;
      if (a.type === "issue" && b.type !== "issue") return -1;
      if (a.type !== "issue" && b.type === "issue") return 1;
      if (a.dueAt && b.dueAt && a.dueAt !== b.dueAt) return a.dueAt < b.dueAt ? -1 : 1;
      if (a.type === "pin" && b.type !== "pin") return -1;
      if (a.type !== "pin" && b.type === "pin") return 1;
      return (prioOrder[a.priority] || 2) - (prioOrder[b.priority] || 2);
    });

    var emptyMsg = (uiFilter.person === "mine" && uiFilter.statusTab === "open" && allOpenCnt > 0)
      ? 'Bei dir ist alles erledigt! (' + allOpenCnt + ' offene Aufgaben bei anderen — oben auf „Alle“ tippen.)'
      : 'Alles erledigt.';

    var rows = filtered.length
      ? filtered.map(function (t) { return renderTaskRow(app, t); }).join("")
      : '<div class="empty-state">' + emptyMsg + '</div>';

    var cta = '<div class="mod-bottom-cta"><button class="cta-orange-pill" onclick="REMK_MOD_AUFGABEN.openForm()">+ Neue Aufgabe</button></div>';

    return childBar + personStrip + tabPills + '<div class="calm-card">' + rows + '</div>' + cta;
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
            ? '<button type="button" class="btn sm" style="flex:1;" ' + (cooldownRestMin > 0 ? 'disabled' : '') + ' onclick="REMK_MOD_AUFGABEN.sendManualNudge(\'' + t.id + '\')">' +
                (cooldownRestMin > 0 ? ('👋 Angestupst (in ' + cooldownRestMin + ' Min.)') : '👋 Freundlich anstupsen') +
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
        (nudgeLbl ? '<span class="tag orange">🔔 ' + esc(nudgeLbl) + '</span>' : '') +
        (asset ? '<span class="tag cyan" style="cursor:pointer;" onclick="REMK_MOD_OBJEKTE.openDetail(\'' + asset.id + '\')">' + esc(assetPath) + '</span>' : '') +
        (t.costEur > 0 ? '<span class="tag amber">' + t.costEur + ' €</span>' : '') +
      '</div>' +
      '<div style="font-size:0.83rem;color:var(--text-2);line-height:1.6;">' +
        '<div><strong>Zuständig:</strong> ' + esc(names) + ((t.assignees || []).length > 1 ? ' (' + (t.teamRule === "each" ? "Jeder einzeln" : "Einer reicht") + ')' : '') + '</div>' +
        '<div><strong>Fällig:</strong> ' + esc(t.dueAt || "Kein Datum") + (creatorObj ? (' · <strong>Erstellt von:</strong> ' + esc(creatorObj.name)) : '') + '</div>' +
        (t.startedAt ? '<div><strong>Gestartet am:</strong> ' + esc(t.startedAt.slice(0, 16).replace("T", " ")) + '</div>' : '') +
        (t.completedAt ? '<div><strong>Erledigt am:</strong> ' + esc(t.completedAt.slice(0, 16).replace("T", " ")) + '</div>' : '') +
      '</div>' +
      liveActionsHtml +
      chkHtml +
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
      app.commit(res.sent > 0 ? "👋 Stupser gesendet!" : "👋 Gespeichert (Empfänger hat noch kein Push-Token)");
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

  function onRecChange() {
    var sel = document.getElementById("f_t_rec");
    var box = document.getElementById("f_t_rec_box");
    var everyEl = document.getElementById("f_t_rec_every");
    var unitEl = document.getElementById("f_t_rec_unit");
    if (!sel || !box) return;
    var v = sel.value;
    box.style.display = (v === "once") ? "none" : "block";
    if (v === "daily" && unitEl && everyEl) { everyEl.value = 1; unitEl.value = "days"; }
    else if (v === "weekly" && unitEl && everyEl) { everyEl.value = 1; unitEl.value = "weeks"; }
    else if (v === "monthly" && unitEl && everyEl) { everyEl.value = 1; unitEl.value = "months"; }
    else if (v === "yearly" && unitEl && everyEl) { everyEl.value = 1; unitEl.value = "years"; }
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

  function openForm(editId, presetType, presetAssetId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var t = editId ? app.state.aufgaben.find(function (x) { return x.id === editId; }) : null;
    var u = app.getActiveUser();
    var assignIds = t ? (t.assignees || []) : [u.id];
    var curType = t ? t.type : (presetType || "task");
    var selAssetId = t ? (t.assetId || "") : (presetAssetId || "");
    var sm = getSeriesMeta(t);
    var curRec = t ? (t.recurrence || "once") : "once";
    var curNudge = t ? (t.nudgeMode || "none") : "none";
    var curNudgeMin = t ? (parseInt(t.nudgeIntervalMin || 120, 10) || 120) : 120;
    var curNudgeMax = t ? (parseInt(t.nudgeMaxCount || 3, 10) || 3) : 3;

    var assignBoxes = app.state.members.map(function (m) {
      var chk = assignIds.indexOf(m.id) >= 0 ? "checked" : "";
      return '<label class="pill-btn" style="cursor:pointer;"><input type="checkbox" name="t_assign" value="' + m.id + '" ' + chk + '><span class="dot" style="background:' + m.color + '"></span>' + esc(m.name) + '</label>';
    }).join("");

    var assetOpts = '<option value="">Kein Objekt</option>' +
      (app.state.objekte || []).map(function (o) {
        var lbl = (global.REMK_MOD_OBJEKTE && global.REMK_MOD_OBJEKTE.getFullPathLabel)
          ? global.REMK_MOD_OBJEKTE.getFullPathLabel(app.state.objekte || [], o.id)
          : o.name;
        return '<option value="' + o.id + '" ' + (selAssetId === o.id ? "selected" : "") + '>' + esc(lbl) + '</option>';
      }).join("");

    var chkStr = t ? normChecklist(t.checklist).map(function (c) { return c.text; }).join(", ") : "";

    var body =
      '<div class="field"><label>' + (curType === "issue" ? "Was ist defekt / auffällig?" : "Aufgabe") + '</label><input class="input" id="f_t_title" value="' + esc(t ? t.title : "") + '" placeholder="' + (curType === "issue" ? "z. B. Wasserhahn Bad tropft" : "z. B. Müll rausbringen, Zimmer aufräumen") + '"></div>' +
      '<div class="field"><label>Wer? (erhält sofort Push-Benachrichtigung)</label><div class="h-strip" style="margin-bottom:4px;">' + assignBoxes + '</div></div>' +
      (curType === "issue" ? '<div class="field"><label>Beleg-/Schadensfoto (optional)</label><input type="file" accept="image/*" class="input" id="f_t_photo"></div>' : '') +
      '<div class="f-grid">' +
        '<div class="field"><label>Fällig bis</label><input type="date" class="input" id="f_t_due" value="' + esc(t ? t.dueAt : global.REMK_BRIDGE.todayIso(0)) + '"></div>' +
        '<div class="field"><label>Priorität</label><select id="f_t_prio">' +
          '<option value="normal" ' + (!t || t.priority === "normal" ? "selected" : "") + '>Normal</option>' +
          '<option value="high" ' + ((t && t.priority === "high") || (!t && curType === "issue") ? "selected" : "") + '>Hoch</option>' +
          '<option value="urgent" ' + (t && t.priority === "urgent" ? "selected" : "") + '>Sofort</option>' +
          '<option value="low" ' + (t && t.priority === "low" ? "selected" : "") + '>Niedrig</option>' +
        '</select></div>' +
        '<div class="field"><label>Auftragsserie / Intervall</label><select id="f_t_rec" onchange="REMK_MOD_AUFGABEN.onRecChange()">' +
          '<option value="once" ' + (curRec === "once" ? "selected" : "") + '>Einmalig</option>' +
          '<option value="daily" ' + (curRec === "daily" ? "selected" : "") + '>Täglich</option>' +
          '<option value="weekly" ' + (curRec === "weekly" ? "selected" : "") + '>Wöchentlich</option>' +
          '<option value="monthly" ' + (curRec === "monthly" ? "selected" : "") + '>Monatlich</option>' +
          '<option value="yearly" ' + (curRec === "yearly" ? "selected" : "") + '>Jährlich</option>' +
          '<option value="custom" ' + (curRec === "custom" ? "selected" : "") + '>Eigenes Wunsch-Intervall…</option>' +
        '</select></div>' +
        '<div class="field"><label>👋 Auto-Stupser</label><select id="f_t_nudge" onchange="REMK_MOD_AUFGABEN.onNudgeChange()">' +
          '<option value="none" ' + (curNudge === "none" ? "selected" : "") + '>Aus (nur bei Zuweisung)</option>' +
          '<option value="once_delay" ' + (curNudge === "once_delay" ? "selected" : "") + '>Einmalig nach Zeitraum</option>' +
          '<option value="once_due" ' + (curNudge === "once_due" ? "selected" : "") + '>Am Fälligkeitstag (16:00)</option>' +
          '<option value="interval" ' + (curNudge === "interval" ? "selected" : "") + '>Regelmäßig bis erledigt</option>' +
        '</select></div>' +
      '</div>' +
      '<div id="f_t_nudge_box" class="calm-card" style="padding:10px 12px;margin-bottom:10px;display:' + (curNudge === "none" ? "none" : "block") + ';">' +
        '<div style="font-size:0.74rem;font-weight:700;color:var(--orange);margin-bottom:8px;">👋 Auto-Stupser (Ruhezeit 20:30–07:30 Uhr aktiv · danach Info an Ersteller)</div>' +
        '<div class="f-grid">' +
          '<div class="field" id="f_t_nudge_int_wrap" style="display:' + (curNudge === "once_due" ? "none" : "block") + ';"><label>Zeitraum / Intervall</label><select id="f_t_nudge_min">' +
            '<option value="30" ' + (curNudgeMin === 30 ? "selected" : "") + '>Nach 30 Minuten</option>' +
            '<option value="60" ' + (curNudgeMin === 60 ? "selected" : "") + '>Nach 1 Stunde</option>' +
            '<option value="120" ' + (curNudgeMin === 120 ? "selected" : "") + '>Alle / nach 2 Stunden</option>' +
            '<option value="240" ' + (curNudgeMin === 240 ? "selected" : "") + '>Alle / nach 4 Stunden</option>' +
            '<option value="1440" ' + (curNudgeMin === 1440 ? "selected" : "") + '>Nach 1 Tag (24 Std.)</option>' +
          '</select></div>' +
          '<div class="field" id="f_t_nudge_max_wrap" style="display:' + (curNudge === "interval" ? "block" : "none") + ';"><label>Max. Stupser</label><select id="f_t_nudge_max">' +
            '<option value="2" ' + (curNudgeMax === 2 ? "selected" : "") + '>Max. 2× (dann Info an mich)</option>' +
            '<option value="3" ' + (curNudgeMax === 3 ? "selected" : "") + '>Max. 3× (empfohlen)</option>' +
            '<option value="5" ' + (curNudgeMax === 5 ? "selected" : "") + '>Max. 5×</option>' +
          '</select></div>' +
        '</div>' +
      '</div>' +
      '<div id="f_t_rec_box" class="calm-card" style="padding:10px 12px;margin-bottom:10px;display:' + (curRec === "once" ? "none" : "block") + ';">' +
        '<div style="font-size:0.74rem;font-weight:700;color:var(--emerald);margin-bottom:8px;">↻ Automatische Auftragsserie (erzeugt Nachfolger beim Abhaken)</div>' +
        '<div class="f-grid">' +
          '<div class="field"><label>Alle (Anzahl)</label><input type="number" min="1" max="365" class="input" id="f_t_rec_every" value="' + (sm ? sm.every : 1) + '"></div>' +
          '<div class="field"><label>Einheit</label><select id="f_t_rec_unit">' +
            '<option value="days" ' + (!sm || sm.unit === "days" ? "selected" : "") + '>Tage</option>' +
            '<option value="weeks" ' + (sm && sm.unit === "weeks" ? "selected" : "") + '>Wochen</option>' +
            '<option value="months" ' + (sm && sm.unit === "months" ? "selected" : "") + '>Monate</option>' +
            '<option value="years" ' + (sm && sm.unit === "years" ? "selected" : "") + '>Jahre</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;"><label>Wann zählt das nächste Intervall?</label><select id="f_t_rec_mode">' +
          '<option value="fixed" ' + (!sm || sm.mode === "fixed" ? "selected" : "") + '>Fester Rhythmus (ab Fälligkeitsdatum)</option>' +
          '<option value="completion" ' + (sm && sm.mode === "completion" ? "selected" : "") + '>Ab Erledigung (ab dem Tag des Abhakens)</option>' +
        '</select></div>' +
      '</div>' +
      '<details class="fold" ' + (curType === "issue" || selAssetId ? "open" : "") + '><summary>Erweitert (Objekt, Sichtbarkeit, Typ, Checkliste, Abnahme)</summary>' +
        '<div class="f-grid" style="margin-top:10px;">' +
          '<div class="field"><label>CAFM-Objekt / Raum</label><select id="f_t_asset">' + assetOpts + '</select></div>' +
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
        '<div class="field"><label>Checkliste (kommagetrennt)</label><input class="input" id="f_t_chk" value="' + esc(chkStr) + '" placeholder="Punkt 1, Punkt 2"></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;"><input type="checkbox" id="f_t_rev" ' + (t && t.requiresReview ? "checked" : "") + '> Eltern-Abnahme fürs Kind aktivieren</label>' +
      '</details>' +
      '<div class="action-bar">' +
        '<button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button>' +
        '<button class="btn primary" onclick="REMK_MOD_AUFGABEN.saveForm(\'' + (editId || "") + '\')">Speichern</button>' +
      '</div>';

    app.openSheet(t ? "Aufgabe bearbeiten" : (curType === "issue" ? "Störung melden" : "Neue Aufgabe / Serie"), body);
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
    var recMode = (document.getElementById("f_t_rec_mode") && document.getElementById("f_t_rec_mode").value) || "fixed";
    if (recVal !== "once" && recEvery > 1) recVal = "custom";

    var nudgeMode = (document.getElementById("f_t_nudge") && document.getElementById("f_t_nudge").value) || "none";
    var nudgeIntervalMin = parseInt((document.getElementById("f_t_nudge_min") && document.getElementById("f_t_nudge_min").value) || "120", 10) || 120;
    var nudgeMaxCount = parseInt((document.getElementById("f_t_nudge_max") && document.getElementById("f_t_nudge_max").value) || "3", 10) || 3;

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
      nudgeIntervalMin: nudgeIntervalMin,
      nudgeMaxCount: nudgeMaxCount,
      assetId: document.getElementById("f_t_asset").value,
      costEur: parseFloat(document.getElementById("f_t_cost").value) || 0,
      checklist: checklist,
      requiresReview: document.getElementById("f_t_rev").checked
    };

    function finishSave(photoId) {
      if (photoId) data.photoId = photoId;
      var savedTask = null;
      if (editId) {
        var existing = app.state.aufgaben.find(function (x) { return x.id === editId; });
        if (existing) { Object.assign(existing, data); savedTask = existing; }
        app.commit("Aufgabe aktualisiert");
      } else {
        savedTask = Object.assign({
          id: nextTaskId(app.state), status: "open", photoId: photoId || "",
          comments: [],
          createdAt: B.nowIso(), createdBy: u.id,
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
        B.saveMedia(pid, dataUrl, function () { finishSave(pid); });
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

  function toggle(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    if (!t) return;
    var toastMsg = "";
    if (t.status === "done") {
      t.status = "open"; t.completedAt = ""; t.completedBy = "";
    } else if (u.role === "child" && t.requiresReview && t.status !== "pending_review") {
      t.status = "pending_review"; t.completedAt = B.nowIso(); t.completedBy = u.id;
      toastMsg = "An Eltern zur Prüfung gemeldet";
      var revTargets = t.createdBy ? [t.createdBy] : [];
      firePushSafe(app, "task_review", t, revTargets);
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
    } else {
      t.status = "done"; t.completedAt = B.nowIso(); t.completedBy = u.id;
      if (t.createdBy && t.createdBy !== u.id) {
        firePushSafe(app, "task_done", t, [t.createdBy]);
      }
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
      var nxt = spawnNextSeriesOccurrence(app, t);
      if (nxt) {
        var dFmt = nxt.dueAt.slice(8, 10) + "." + nxt.dueAt.slice(5, 7) + "." + nxt.dueAt.slice(0, 4);
        toastMsg = "Erledigt · Nächste Serie am " + dFmt;
      }
    }
    app.commit(toastMsg || undefined);
  }

  function approve(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, u = app.getActiveUser();
    var t = app.state.aufgaben.find(function (x) { return x.id === id; });
    var msg = "Aufgabe abgenommen";
    if (t) {
      t.status = "done";
      if (B.sbCancelTaskNudge) B.sbCancelTaskNudge(app.state, t.id, "completed");
      var targets = (t.assignees || []).filter(function (aid) { return aid !== u.id; });
      if (targets.length) firePushSafe(app, "task_done", t, targets);
      var nxt = spawnNextSeriesOccurrence(app, t);
      if (nxt) {
        var dFmt = nxt.dueAt.slice(8, 10) + "." + nxt.dueAt.slice(5, 7) + "." + nxt.dueAt.slice(0, 4);
        msg = "Abgenommen · Nächste Serie am " + dFmt;
      }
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

  global.REMK_MOD_AUFGABEN = {
    getVisibleTasks: getVisibleTasks, isTaskMine: isTaskMine, formatSeriesLabel: formatSeriesLabel,
    renderTaskRow: renderTaskRow, render: render,
    openDetail: openDetail, markStarted: markStarted, sendManualNudge: sendManualNudge, saveComment: saveComment,
    toggleCheckStep: toggleCheckStep, addCheckStep: addCheckStep,
    openForm: openForm, saveForm: saveForm, onRecChange: onRecChange, onNudgeChange: onNudgeChange,
    openRundgaenge: openRundgaenge, startRundgang: startRundgang, openNewRundgang: openNewRundgang, saveNewRundgang: saveNewRundgang,
    toggle: toggle, approve: approve, remove: remove,
    setStatusTab: function (st) { uiFilter.statusTab = st; uiFilter.showDone = (st === "done"); global.REMK_APP.render(); },
    setPerson: function (p) { uiFilter.person = p; global.REMK_APP.render(); },
    toggleShowDone: function () { uiFilter.showDone = !uiFilter.showDone; global.REMK_APP.render(); }
  };
})(window);
