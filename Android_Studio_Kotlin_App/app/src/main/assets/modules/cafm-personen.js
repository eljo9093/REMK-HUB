/* ============================================================================
   RE:MK Modul: Personen-, Schul- & Wettkampf-Akte (v41.4)
   - Einheitliche Akte für Kinder & Erwachsene (Profil-Umschalter oben)
   - Reiter 1: Bildung, Schule (gewichteter Schnitt + Study-Brücke) & Zertifikate (Fristen-Radar)
   - Reiter 2: Sport, Verein & Wettkämpfe (Archiv & Urkunden, 4-Kampf-Kurve — KEIN Trainings-Tracker!)
   - Reiter 3: Notizen, Stammdaten, Offline-Notfallkarte & Packlisten (1-Tap → Aufgaben)
   - Datenschutz: Kinder-Akte (Eltern pflegen, Kind sieht positiven Trophäen-Bereich);
                  Erwachsene Private-by-Default  + gezielte Personen-/Reiter-Freigaben
   ============================================================================ */
(function (global) {
  "use strict";

  var activePersonId = "";
  var activeTab = "education"; // education | sport | notes

  function ensureStore(state) {
    if (!state.personenAkten || typeof state.personenAkten !== "object") {
      state.personenAkten = {};
    }
    return state.personenAkten;
  }

  function getOrInitFile(state, member) {
    var store = ensureStore(state);
    var mid = member.id;
    if (!store[mid]) {
      var isChild = member.role === "child";
      store[mid] = {
        personKey: mid,
        ownerUserId: member.cloudUserId || null,
        personRole: member.role || "parent",
        shareScope: isChild ? "parents" : "private", // Private-by-Default für Erwachsene!
        childViewEnabled: true,
        deletedEduIds: [],
        deletedSportIds: [],
        shares: [], // [{ memberId, memberName, canEducation, canSport, canNotes, canEdit }]
        education: [], // [{ id, type:'school_grade'|'certificate'|'exam', subject, title, grade, weight, date, validUntil, topic, docId, docName }]
        sport: [],     // [{ id, template:'gymnastics'|'martial_arts'|'running'|'swim'|'generic', eventName, date, levelClass, scores:{sprung,barren,balken,boden}, totalScore, placement, club, startpass, notes, docId, docName }]
        notes: {
          talks: [],     // [{ id, date, title, content }]
          packlists: [], // [{ id, title, items:['Turnanzug','Schläppchen','Trinkflasche'] }]
          sizes: { kleidung: "", schuhe: "", sport: "" },
          emergency: { blutgruppe: "", allergien: "", versicherung: "", arzt: "", impfungen: "", ausweisBis: "" },
          club: { verein: "", startpass: "", trainer: "" }
        },
        updatedAt: global.REMK_BRIDGE.nowIso()
      };
    }
    return store[mid];
  }

  function getAccessForUser(app, member, file) {
    var u = app.getActiveUser();
    var isOwn = (u.id === member.id);
    var isParent = (u.role === "admin" || u.role === "parent");
    var isChildFile = (member.role === "child");

    // 1. Eigene Akte (Kind sieht nur Trophäen-/Erfolgsansicht statt rotem Noten-Druck!)
    if (isOwn) {
      if (isChildFile) {
        return {
          canView: !!file.childViewEnabled,
          canEdit: false,
          childPositiveOnly: true,
          tabs: { education: true, sport: true, notes: false }
        };
      }
      return { canView: true, canEdit: true, childPositiveOnly: false, tabs: { education: true, sport: true, notes: true } };
    }

    // 2. Kinder-Akte: Eltern & Admins sehen und pflegen immer alles
    if (isChildFile && isParent) {
      return { canView: true, canEdit: true, childPositiveOnly: false, tabs: { education: true, sport: true, notes: true } };
    }

    // 3. Explizite Einzelpersonen-Freigabe prüfen
    var share = (file.shares || []).find(function (s) { return s.memberId === u.id; });
    if (share) {
      return {
        canView: !!(share.canEducation || share.canSport || share.canNotes),
        canEdit: !!share.canEdit,
        childPositiveOnly: false,
        tabs: { education: !!share.canEducation, sport: !!share.canSport, notes: !!share.canNotes }
      };
    }

    // 4. Haushalts-Freigabestufe (private | parents | family)
    if (file.shareScope === "family") {
      return { canView: true, canEdit: false, childPositiveOnly: (u.role === "child"), tabs: { education: true, sport: true, notes: true } };
    }
    if (file.shareScope === "parents" && isParent) {
      return { canView: true, canEdit: false, childPositiveOnly: false, tabs: { education: true, sport: true, notes: true } };
    }

    return { canView: false, canEdit: false, childPositiveOnly: false, tabs: { education: false, sport: false, notes: false } };
  }

  function getAccessibleMembers(app) {
    var s = app.state;
    return (s.members || []).filter(function (m) {
      var f = getOrInitFile(s, m);
      return getAccessForUser(app, m, f).canView;
    });
  }

  function calcSubjectAverages(eduList) {
    var bySub = {};
    (eduList || []).forEach(function (r) {
      if (r.type !== "school_grade") return;
      var g = parseFloat(String(r.grade || "").replace(",", "."));
      if (isNaN(g) || g <= 0) return;
      var w = parseFloat(r.weight) || 1;
      var sub = r.subject || "Allgemein";
      if (!bySub[sub]) bySub[sub] = { sum: 0, wSum: 0, count: 0 };
      bySub[sub].sum += g * w;
      bySub[sub].wSum += w;
      bySub[sub].count += 1;
    });
    return Object.keys(bySub).sort().map(function (sub) {
      var d = bySub[sub];
      return { subject: sub, avg: (d.sum / d.wSum), count: d.count };
    });
  }

  function daysUntil(isoDate) {
    if (!isoDate) return null;
    var t = new Date(isoDate + "T00:00:00").getTime();
    if (isNaN(t)) return null;
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.round((t - now.getTime()) / 86400000);
  }

  function renderGymnasticsCurveSvg(sportList) {
    var gyms = (sportList || []).filter(function (x) {
      return x.template === "gymnastics" && parseFloat(x.totalScore) >0;
    }).slice().sort(function (a, b) {
      return String(a.date || "").localeCompare(String(b.date || ""));
    });
    if (gyms.length < 2) return "";

    var W = 280, H = 76, pad = 12;
    var vals = gyms.map(function (g) { return parseFloat(g.totalScore) || 0; });
    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    var span = Math.max(1, maxV - minV);
    var pts = gyms.map(function (g, idx) {
      var x = pad + (idx / (gyms.length - 1)) * (W - pad * 2);
      var y = (H - pad) - ((vals[idx] - minV) / span) * (H - pad * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");

    var dots = gyms.map(function (g, idx) {
      var x = pad + (idx / (gyms.length - 1)) * (W - pad * 2);
      var y = (H - pad) - ((vals[idx] - minV) / span) * (H - pad * 2);
      return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.5" fill="#10b981"/>';
    }).join("");

    return '<div class="calm-card" style="padding:12px 14px;margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<span style="font-size:0.75rem;font-weight:700;color:var(--text-2);">Entwicklungs-Kurve (Gerätturnen)</span>' +
        '<span class="tag emerald">' + vals[0].toFixed(2) + ' → ' + vals[vals.length - 1].toFixed(2) + ' Pkt.</span>' +
      '</div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:76px;display:block;">' +
        '<polyline fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '"/>' +
        dots +
      '</svg>' +
    '</div>';
  }

  function renderEducationTab(app, member, file, access) {
    var esc = global.REMK_BRIDGE.esc;
    var isChild = member.role === "child";
    var list = (file.education || []).slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    // Positiver Kind-Modus (keine roten Noten-Warnungen, aber eigene Einträge immer antippbar & löschbar!)
    if (access.childPositiveOnly) {
      var curU = app.getActiveUser();
      var certs = list.filter(function (x) {
        if (!x) return false;
        if (x.createdBy === curU.id || !x.createdBy) return true;
        return x.type === "certificate" || (parseFloat(String(x.grade || "9").replace(",", ".")) <= 2.5);
      });
      var htmlC =
        '<div class="calm-card" style="padding:14px;margin-bottom:10px;border-left:3px solid var(--emerald);">' +
          '<div style="font-weight:800;font-size:0.95rem;">Deine Erfolge, Tests &amp; Urkunden</div>' +
          '<div style="font-size:0.78rem;color:var(--text-2);margin-top:4px;">Tippe auf einen Eintrag für Details oder um einen selbst eingetragenen Test zu löschen.</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<button class="btn primary sm" onclick="REMK_MOD_PERSONEN.openEduForm(\'' + esc(member.id) + '\')">+ Note / Test eintragen</button>' +
        '</div>';
      if (!certs.length) {
        htmlC += '<div class="empty-msg">Noch keine Einträge vorhanden — weiter so!</div>';
      } else {
        htmlC += '<div class="calm-card">' + certs.map(function (c) {
          var gVal = parseFloat(String(c.grade || "9").replace(",", "."));
          var tagHtml = (c.type === "certificate" || (!isNaN(gVal) && gVal <= 2.5))
            ? '<span class="tag emerald">' + (c.grade ? ('Note ' + esc(c.grade)) : 'Stark!') + '</span>'
            : (c.grade ? '<span class="tag cyan">Note ' + esc(c.grade) + '</span>' : '<span class="tag">Test</span>');
          return '<div class="calm-row" onclick="REMK_MOD_PERSONEN.openEduDetail(\'' + esc(member.id) + '\',\'' + esc(c.id) + '\')">' +
            '<div class="row-body"><div class="row-title">' + esc(c.title || c.subject) + '</div><div class="row-sub">' + esc(c.subject || "") + (c.date ? " · " + esc(c.date) : "") + '</div></div>' +
            tagHtml +
          '</div>';
        }).join("") + '</div>';
      }
      return htmlC;
    }

    var html = "";

    // Kinder: Gewichteter Fach-Notenschnitt + Study-Brücke
    if (isChild) {
      var avgs = calcSubjectAverages(list);
      if (avgs.length) {
        html += '<div class="calm-card" style="padding:12px 14px;margin-bottom:10px;">' +
          '<div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Gewichteter Fächer-Schnitt</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          avgs.map(function (a) {
            var cls = a.avg <= 2.3 ? "emerald" : (a.avg <= 3.5 ? "cyan" : "orange");
            return '<span class="tag ' + cls + '">' + esc(a.subject) + ': Ø ' + a.avg.toFixed(2).replace(".", ",") + ' (' + a.count + ')</span>';
          }).join("") +
          '</div>' +
        '</div>';
      }
    }

    if (access.canEdit) {
      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<button class="btn primary sm" onclick="REMK_MOD_PERSONEN.openEduForm(\'' + esc(member.id) + '\')">+ ' + (isChild ? 'Note / Arbeit' : 'Zertifikat / Lizenz') + '</button>' +
        (isChild
          ? '<button class="btn cyan sm" onclick="REMK_MOD_PERSONEN.openStudyDeckPush(\'' + esc(member.id) + '\')">→ Förder-Deck an Study</button>'
          : '<button class="btn sm" onclick="REMK_APP.launchSubApp(\'study\')">RE:MK Study öffnen</button>') +
      '</div>';
    }

    if (!list.length) {
      html += '<div class="empty-msg">' + (isChild ? 'Noch keine Klassenarbeiten, Noten oder Zeugnisse hinterlegt.' : 'Noch keine Zertifikate, Lizenzen oder Weiterbildungen (z. B. Erste-Hilfe, Führerschein, Fachkurs) hinterlegt.') + '</div>';
      return html;
    }

    html += '<div class="calm-card">' + list.map(function (r) {
      var badge = "";
      if (r.type === "school_grade" && r.grade) {
        var gNum = parseFloat(String(r.grade).replace(",", "."));
        var gCls = (!isNaN(gNum) && gNum <= 2.3) ? "emerald" : ((!isNaN(gNum) && gNum <= 3.5) ? "cyan" : "orange");
        badge = '<span class="tag ' + gCls + '">Note ' + esc(r.grade) + ' (×' + esc(r.weight || 1) + ')</span>';
      } else if (r.validUntil) {
        var d = daysUntil(r.validUntil);
        var fCls = d !== null && d < 0 ? "orange" : (d !== null && d <= 60 ? "orange" : "emerald");
        var fTxt = d !== null && d < 0 ? "Abgelaufen" : (d !== null && d <= 60 ? ("In " + d + " T.") : ("Bis " + r.validUntil));
        badge = '<span class="tag ' + fCls + '">' + esc(fTxt) + '</span>';
      } else {
        badge = '<span class="tag">' + esc(r.type === "certificate" ? "Zertifikat" : "Prüfung") + '</span>';
      }
      var sub = [r.subject, r.topic, r.date, r.docName ? (" " + r.docName) : ""].filter(Boolean).join(" · ");
      return '<div class="calm-row" onclick="REMK_MOD_PERSONEN.openEduDetail(\'' + esc(member.id) + '\',\'' + esc(r.id) + '\')">' +
        '<div class="row-body"><div class="row-title">' + esc(r.title || r.subject || "Eintrag") + '</div><div class="row-sub">' + esc(sub || "Ohne Details") + '</div></div>' +
        badge +
      '</div>';
    }).join("") + '</div>';

    return html;
  }

  function renderSportTab(app, member, file, access) {
    var esc = global.REMK_BRIDGE.esc;
    var list = (file.sport || []).slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    var html =
      '<div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:10px;padding:8px 12px;border-radius:10px;background:var(--surface-2);">' +
        'Ergebnis-, Urkunden- &amp; Vereins-Chronik · Tägliches Training &amp; GPS-Tracking laufen in <strong>RE:MK 360°</strong>.' +
      '</div>';

    html += renderGymnasticsCurveSvg(list);

    if (access.canEdit) {
      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<button class="btn primary sm" onclick="REMK_MOD_PERSONEN.openSportForm(\'' + esc(member.id) + '\',\'gymnastics\')">+ Gerätturnen (4-Kampf)</button>' +
        '<button class="btn cyan sm" onclick="REMK_MOD_PERSONEN.openSportForm(\'' + esc(member.id) + '\',\'generic\')">+ Wettkampf / Gürtel / Abzeichen</button>' +
      '</div>';
    }

    if (!list.length) {
      html += '<div class="empty-msg">Noch keine Wettkämpfe, Urkunden oder Prüfungen eingetragen.</div>';
      return html;
    }

    html += '<div class="calm-card">' + list.map(function (sp) {
      var detail = "";
      if (sp.template === "gymnastics" && sp.scores) {
        var sc = sp.scores;
        detail = 'Sprung ' + (sc.sprung || "-") + ' · Barren ' + (sc.barren || "-") + ' · Balken ' + (sc.balken || "-") + ' · Boden ' + (sc.boden || "-");
      } else {
        detail = [sp.levelClass, sp.club, sp.notes].filter(Boolean).join(" · ");
      }
      var rightTag = sp.totalScore
        ? '<span class="tag emerald">' + esc(sp.totalScore) + ' Pkt.' + (sp.placement ? (' · #' + esc(sp.placement)) : '') + '</span>'
        : (sp.placement ? '<span class="tag cyan">Platz ' + esc(sp.placement) + '</span>' : '<span class="tag">' + esc(sp.date || "Archiv") + '</span>');

      return '<div class="calm-row" onclick="REMK_MOD_PERSONEN.openSportDetail(\'' + esc(member.id) + '\',\'' + esc(sp.id) + '\')">' +
        '<div class="row-body"><div class="row-title">' + esc(sp.eventName) + '</div><div class="row-sub">' + esc((sp.date ? sp.date + " · " : "") + detail) + '</div></div>' +
        rightTag +
      '</div>';
    }).join("") + '</div>';

    return html;
  }

  function renderNotesTab(app, member, file, access) {
    var esc = global.REMK_BRIDGE.esc;
    var n = file.notes || {};
    var sz = n.sizes || {};
    var em = n.emergency || {};
    var cl = n.club || {};
    var isChild = member.role === "child";

    var html = "";

    // 1. Stammdaten, Größen & Verein
    html += '<div class="calm-card" style="padding:14px;margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<strong style="font-size:0.88rem;">Stammdaten, Größen &amp; Notfallkarte</strong>' +
        (access.canEdit ? '<button class="btn sm" onclick="REMK_MOD_PERSONEN.openMetaForm(\'' + esc(member.id) + '\')">Bearbeiten</button>' : '') +
      '</div>' +
      '<div style="font-size:0.79rem;color:var(--text-2);line-height:1.6;">' +
        '<div><strong>Größen:</strong> Kleidung ' + esc(sz.kleidung || "—") + ' · Schuhe ' + esc(sz.schuhe || "—") + ' · Sport/Anzug ' + esc(sz.sport || "—") + '</div>' +
        '<div><strong>Verein / Startpass:</strong> ' + esc(cl.verein || "—") + (cl.startpass ? (' · Pass-Nr. ' + esc(cl.startpass)) : '') + '</div>' +
        '<div><strong>Notfall (offline):</strong> Blutgruppe ' + esc(em.blutgruppe || "—") + ' · Allergien ' + esc(em.allergien || "Keine") + '</div>' +
        (em.versicherung ? ('<div><strong>Versicherung / Arzt:</strong> ' + esc(em.versicherung) + (em.arzt ? (' · ' + esc(em.arzt)) : '') + '</div>') : '') +
        (em.ausweisBis ? ('<div><strong>Ausweis / Pass gültig bis:</strong> ' + esc(em.ausweisBis) + '</div>') : '') +
      '</div>' +
    '</div>';

    // 2. Wiederverwendbare Packlisten (1-Tap → Aufgaben)
    html += '<div class="calm-card" style="padding:14px;margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<strong style="font-size:0.88rem;">Packlisten (1-Tap → Aufgaben)</strong>' +
        (access.canEdit ? '<button class="btn sm cyan" onclick="REMK_MOD_PERSONEN.openPacklistForm(\'' + esc(member.id) + '\')">+ Packliste</button>' : '') +
      '</div>';
    var pls = n.packlists || [];
    if (!pls.length) {
      html += '<div style="font-size:0.78rem;color:var(--text-muted);">Noch keine Packliste angelegt (z. B. „Wettkampf-Tasche Turnen“ oder „Klassenfahrt“).</div>';
    } else {
      html += pls.map(function (pl) {
        return '<div class="calm-row">' +
          '<div class="row-body"><div class="row-title">' + esc(pl.title) + '</div><div class="row-sub">' + esc((pl.items || []).join(", ")) + '</div></div>' +
          '<button class="btn sm primary" onclick="REMK_MOD_PERSONEN.pushPacklistToTasks(\'' + esc(member.id) + '\',\'' + esc(pl.id) + '\')">→ Aufgaben</button>' +
        '</div>';
      }).join("");
    }
    html += '</div>';

    // 3. Gesprächs- & Arzt-Notizen
    html += '<div class="calm-card" style="padding:14px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<strong style="font-size:0.88rem;">' + (isChild ? 'Lehrer- &amp; Trainer-Gespräche' : 'Persönliche &amp; Arzt-Notizen') + '</strong>' +
        (access.canEdit ? '<button class="btn sm" onclick="REMK_MOD_PERSONEN.openTalkForm(\'' + esc(member.id) + '\')">+ Notiz</button>' : '') +
      '</div>';
    var talks = n.talks || [];
    if (!talks.length) {
      html += '<div style="font-size:0.78rem;color:var(--text-muted);">Noch keine Gesprächsnotizen hinterlegt.</div>';
    } else {
      html += talks.map(function (tk) {
        return '<div class="calm-row">' +
          '<div class="row-body"><div class="row-title">' + esc(tk.title) + '</div><div class="row-sub">' + esc((tk.date ? tk.date + " · " : "") + (tk.content || "")) + '</div></div>' +
          (access.canEdit ? '<button class="btn sm danger" onclick="REMK_MOD_PERSONEN.deleteTalk(\'' + esc(member.id) + '\',\'' + esc(tk.id) + '\')">✕</button>' : '') +
        '</div>';
      }).join("");
    }
    html += '</div>';

    return html;
  }



  function renderChildWishBanner(app, current) {
    var u = app.getActiveUser();
    if (!current || current.role !== "child" || u.role === "child") return "";
    var list = (app.state.kidsWishes && Array.isArray(app.state.kidsWishes[current.id])) ? app.state.kidsWishes[current.id] : [];
    var resMap = app.state.wishReservations || {};
    var resCnt = list.filter(function (w) { return resMap[w.id] && resMap[w.id].status; }).length;
    return '<div class="calm-card" style="padding:10px 12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;" onclick="REMK_APP.openFamilyWishesSheet(\'' + global.REMK_BRIDGE.esc(current.id) + '\')">' +
      '<div><div style="font-size:0.84rem;font-weight:800;">Wunschliste von ' + global.REMK_BRIDGE.esc(current.name.split(" ")[0]) + ' (' + list.length + ')</div>' +
      '<div style="font-size:0.72rem;color:var(--text-muted);">' + (resCnt ? (resCnt + ' geheim reserviert / besorgt') : 'Eltern- &amp; Großeltern-Ansicht öffnen') + '</div></div>' +
      '<span class="cal-rsvp-pill ok">Öffnen</span>' +
    '</div>';
  }

  function renderSchoolAppStrip(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    if (!B.getUserAppShortcuts) return "";
    var scs = B.getUserAppShortcuts(app.getActiveUser()).filter(function (x) { return x.cat === "school"; });
    if (!scs.length) return "";
    return '<div class="h-strip" style="margin-bottom:8px;">' +
      scs.map(function (sc) {
        return '<button type="button" class="pill-btn" onclick="REMK_APP.launchExternalShortcutById(\'' + esc(sc.id) + '\')">' + esc(sc.icon || "") + ' ' + esc(sc.name) + ' ↗</button>';
      }).join("") +
      '<button type="button" class="pill-btn" style="opacity:0.85;" onclick="REMK_APP.openAppShortcutsSheet(\'school\')">Apps anpassen</button>' +
    '</div>';
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var members = getAccessibleMembers(app);
    if (!members.length) {
      return '<div class="empty-msg">Aktuell sind keine Personen-Akten für dein Profil freigegeben.</div>';
    }

    var current = members.find(function (m) { return m.id === activePersonId; }) || members[0];
    activePersonId = current.id;
    var file = getOrInitFile(app.state, current);
    var access = getAccessForUser(app, current, file);

    // Sicherstellen, dass aktiver Reiter sichtbar ist
    if (!access.tabs[activeTab]) {
      activeTab = access.tabs.education ? "education" : (access.tabs.sport ? "sport" : "notes");
    }

    // 1. Profil-Umschalter oben (Kinder, Erwachsene, Großeltern)
    var profBar = '<div class="h-strip" style="margin-bottom:10px;">' + members.map(function (m) {
      var roleTag = m.role === "child" ? "Kind" : (m.role === "grandparent" ? "Großeltern" : "Erw.");
      return '<button class="pill-btn ' + (m.id === current.id ? "active" : "") + '" onclick="REMK_MOD_PERSONEN.selectPerson(\'' + esc(m.id) + '\')">' +
        '<span class="dot" style="background:' + esc(m.color || "#38bdf8") + '"></span>' + esc(m.name) + ' <span style="opacity:0.65;font-size:0.7rem;">(' + roleTag + ')</span>' +
      '</button>';
    }).join("") + '</div>';

    // 2. Freigabe-Statuszeile (Private-by-Default bei Erwachsenen)
    var scopeLabel = file.shareScope === "private" ? "Privat " : (file.shareScope === "parents" ? "Eltern " : "Familie ");
    var shareCount = (file.shares || []).length;
    var u = app.getActiveUser();
    var canManageShare = (u.id === current.id && current.role !== "child") || (current.role === "child" && (u.role === "admin" || u.role === "parent"));

    var privacyBar =
      '<div class="calm-card" style="padding:10px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div>' +
          '<div style="font-size:0.8rem;font-weight:700;">Akte: ' + esc(current.name) + '</div>' +
          '<div style="font-size:0.72rem;color:var(--text-muted);">Sichtbarkeit: ' + scopeLabel + (shareCount ? (' + ' + shareCount + ' Einzelfreigabe(n)') : '') + '</div>' +
        '</div>' +
        (canManageShare ? '<button class="btn sm" onclick="REMK_MOD_PERSONEN.openShareSheet(\'' + esc(current.id) + '\')">Freigaben</button>' : '') +
      '</div>';

    // 3. 3-Reiter-Leiste
    var tabs = [];
    if (access.tabs.education) tabs.push({ id: "education", lbl: current.role === "child" ? "Schule & Noten" : "Bildung & Lizenzen" });
    if (access.tabs.sport) tabs.push({ id: "sport", lbl: "Sport & Wettkampf" });
    if (access.tabs.notes) tabs.push({ id: "notes", lbl: "Notizen & Packliste" });

    var segHtml = '<div class="seg-tabs" style="margin-bottom:12px;">' + tabs.map(function (t) {
      return '<button class="seg-btn ' + (activeTab === t.id ? "active" : "") + '" onclick="REMK_MOD_PERSONEN.setTab(\'' + t.id + '\')">' + t.lbl + '</button>';
    }).join("") + '</div>';

    var bodyHtml = "";
    if (activeTab === "education") bodyHtml = renderEducationTab(app, current, file, access);
    else if (activeTab === "sport") bodyHtml = renderSportTab(app, current, file, access);
    else bodyHtml = renderNotesTab(app, current, file, access);

    var akteCtxHtml = (activeTab === "notes" && access.tabs.notes)
      ? global.REMK_BRIDGE.renderContextBar(app.state, "personenAkten", current.id, { readOnly: !access.canWrite })
      : "";
    return renderSchoolAppStrip(app) + renderChildWishBanner(app, current) + profBar + privacyBar + segHtml + bodyHtml + akteCtxHtml;
  }

  function selectPerson(id) {
    activePersonId = id;
    global.REMK_APP.render();
  }

  function setTab(t) {
    activeTab = t;
    global.REMK_APP.render();
  }

  // ---- BILDUNG / NOTEN / ZERTIFIKATE ----
  function openEduForm(memberId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var isChild = member.role === "child";
    var html =
      '<div class="field"><label>Typ</label><select id="pe_type">' +
        (isChild
          ? '<option value="school_grade">Klassenarbeit / Note</option><option value="certificate">Zeugnis / Urkunde</option>'
          : '<option value="certificate">Zertifikat / Lizenz (mit Frist)</option><option value="exam">Prüfung / Weiterbildung</option>') +
      '</select></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>' + (isChild ? 'Fach' : 'Bereich / Anbieter') + '</label><input class="input" id="pe_sub" placeholder="' + (isChild ? 'z. B. Mathe, Deutsch' : 'z. B. DRK, IHK, VHS') + '"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="pe_date" value="' + B.todayIso(0) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Titel / Bezeichnung</label><input class="input" id="pe_title" placeholder="' + (isChild ? 'z. B. 2. Klassenarbeit Bruchrechnen' : 'z. B. Erste-Hilfe-Kurs / Weiterbildung') + '"></div>' +
      (isChild
        ? '<div class="f-grid">' +
            '<div class="field"><label>Note (z. B. 2,0)</label><input class="input" id="pe_grade" placeholder="2,0"></div>' +
            '<div class="field"><label>Gewichtung</label><select id="pe_weight"><option value="2">×2 (Klassenarbeit)</option><option value="1">×1 (Test / Mündlich)</option><option value="0.5">×0,5 (Kurztest)</option></select></div>' +
          '</div>' +
          '<div class="field"><label>Thema / Schwachstelle (für Study-Brücke)</label><input class="input" id="pe_topic" placeholder="z. B. Brüche kürzen, Zeitformen"></div>'
        : '<div class="field"><label>Gültig bis / Verlängerung (Fristen-Radar)</label><input type="date" class="input" id="pe_valid"></div>') +
      '<div class="field"><label>Dokument / Foto anhängen (optional, komprimiert in IndexedDB)</label><input type="file" id="pe_file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" class="input"></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.saveEdu(\'' + esc(memberId) + '\')">Speichern</button>';
    app.openSheet(isChild ? "Note / Arbeit erfassen" : "Zertifikat / Lizenz erfassen", html);
  }

  async function saveEdu(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var title = (document.getElementById("pe_title").value || "").trim();
    var sub = (document.getElementById("pe_sub").value || "").trim();
    if (!title && !sub) { app.toast("Bitte Fach oder Titel eingeben"); return; }

    var docId = "", docName = "", docAtt = null, savedDataUrl = "";
    var fileEl = document.getElementById("pe_file");
    if (fileEl && fileEl.files && fileEl.files[0]) {
      try {
        var saved = await B.saveFileToMedia(fileEl.files[0]);
        if (saved && saved.mediaId) {
          docId = saved.mediaId;
          docName = saved.fileName || fileEl.files[0].name;
          savedDataUrl = saved.dataUrl || "";
          docAtt = {
            mediaId: saved.mediaId,
            fileName: docName,
            mimeType: saved.mimeType || "application/octet-stream",
            sizeBytes: saved.sizeBytes || 0,
            visibility: file.shareScope || (member.role === "child" ? "parents" : "private"),
            moduleKey: "personen",
            storagePath: "",
            cloudSynced: false,
            cloudState: saved.cloudState || "queued",
            uploadedAt: saved.uploadedAt || B.nowIso()
          };
        }
      } catch (e) {
        app.toast((e && e.message) || "Anhang konnte nicht gespeichert werden.");
      }
    }

    var eduEntry = {
      id: B.uid("pedu"),
      type: document.getElementById("pe_type").value || "certificate",
      subject: sub || "Allgemein",
      title: title || sub,
      date: document.getElementById("pe_date").value || B.todayIso(0),
      grade: document.getElementById("pe_grade") ? (document.getElementById("pe_grade").value || "").trim() : "",
      weight: document.getElementById("pe_weight") ? parseFloat(document.getElementById("pe_weight").value || "1") : 1,
      topic: document.getElementById("pe_topic") ? (document.getElementById("pe_topic").value || "").trim() : "",
      validUntil: document.getElementById("pe_valid") ? (document.getElementById("pe_valid").value || "") : "",
      docId: docId,
      docName: docName,
      docAttachment: docAtt,
      createdBy: (app.getActiveUser() && app.getActiveUser().id) || memberId,
      updatedAt: B.nowIso()
    };
    file.education.push(eduEntry);
    mirrorPersonEventToCalendarV443(app, member, eduEntry.id, (eduEntry.subject ? (eduEntry.subject + " – ") : "") + eduEntry.title, eduEntry.date, "Schule");
    if (docAtt && typeof B.sbUploadMediaFile === "function") {
      B.sbUploadMediaFile(app.state, docAtt, savedDataUrl).then(function (up) {
        if (up && up.ok) {
          B.saveState(app.state);
          if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
        }
      });
    }
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("In Personen-Akte gespeichert");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  function openEduDetail(memberId, recId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var access = getAccessForUser(app, member, file);
    var rec = (file.education || []).find(function (x) { return x.id === recId; });
    if (!rec) return;

    var html =
      '<div class="calm-card" style="padding:14px;margin-bottom:12px;">' +
        '<div style="font-weight:800;font-size:1rem;">' + esc(rec.title) + '</div>' +
        '<div style="font-size:0.8rem;color:var(--text-2);margin-top:6px;line-height:1.6;">' +
          '<div><strong>Fach / Bereich:</strong> ' + esc(rec.subject) + '</div>' +
          (rec.date ? '<div><strong>Datum:</strong> ' + esc(rec.date) + '</div>' : '') +
          (rec.grade ? '<div><strong>Note:</strong> ' + esc(rec.grade) + ' (Gewichtung ×' + esc(rec.weight || 1) + ')</div>' : '') +
          (rec.topic ? '<div><strong>Thema / Fokus:</strong> ' + esc(rec.topic) + '</div>' : '') +
          (rec.validUntil ? '<div><strong>Gültig bis:</strong> ' + esc(rec.validUntil) + '</div>' : '') +
          (rec.docName ? '<div><strong>Anhang:</strong> ' + esc(rec.docName) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        (rec.docId ? '<button class="btn cyan sm" onclick="REMK_MOD_PERSONEN.previewDoc(\'' + esc(rec.docId) + '\',\'' + esc(rec.docName || rec.title) + '\')">Anhang öffnen</button>' : '') +
        (access.canEdit && member.role === "child" ? '<button class="btn primary sm" onclick="REMK_MOD_PERSONEN.openStudyDeckPush(\'' + esc(memberId) + '\',\'' + esc(rec.subject) + '\',\'' + esc(rec.topic || rec.title) + '\')">→ Förder-Deck an Study</button>' : '') +
        ((access.canEdit || (app.getActiveUser().id === memberId && (!rec.createdBy || rec.createdBy === app.getActiveUser().id))) ? '<button class="btn danger sm" onclick="REMK_MOD_PERSONEN.deleteEdu(\'' + esc(memberId) + '\',\'' + esc(recId) + '\')">Löschen</button>' : '') +
      '</div>';
    html += '<button type="button" class="btn cyan sm" style="width:100%;margin-bottom:8px;" onclick="REMK_APP.closeAllSheets(true);REMK_APP.launchSubApp(\'study\')">In RE:MK Study dafür lernen ›</button>';
    app.openSheet("Eintrag Details", html, { lockBackdrop: false, confirmDirty: false });
  }

  function deleteEdu(memberId, recId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var delRec = (file.education || []).find(function (x) { return x.id === recId; });
    if (delRec && delRec.docAttachment && typeof B.sbDeleteMediaFile === "function") B.sbDeleteMediaFile(app.state, delRec.docAttachment);
    else if (delRec && delRec.docId && B.deleteMedia) B.deleteMedia(delRec.docId);
    file.education = (file.education || []).filter(function (x) { return x.id !== recId; });
    file.deletedEduIds = Array.isArray(file.deletedEduIds) ? file.deletedEduIds : [];
    if (file.deletedEduIds.indexOf(recId) < 0) file.deletedEduIds.push(recId);
    if (file.deletedEduIds.length > 120) file.deletedEduIds = file.deletedEduIds.slice(-120);
    app.state.kalender = (app.state.kalender || []).filter(function (ev) { return !(ev && ev.sourcePersonEntryId === recId); });
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Eintrag gelöscht");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  // ---- BRÜCKE ZU RE:MK STUDY (FÖRDER-DECK) ----
  function openStudyDeckPush(memberId, presetSub, presetTopic) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var html =
      '<div style="font-size:0.8rem;color:var(--text-2);margin-bottom:10px;">Erstelle ein gezieltes Übungs-Paket aus einer Klassenarbeit — es landet direkt in der <strong>RE:MK Study Inbox</strong>.</div>' +
      '<div class="field"><label>Fach</label><input class="input" id="sd_sub" value="' + esc(presetSub || "Mathematik") + '"></div>' +
      '<div class="field"><label>Deck-Titel / Thema</label><input class="input" id="sd_title" value="' + esc(presetTopic || "Übungs-Deck Klassenarbeit") + '"></div>' +
      '<div class="field"><label>Stichpunkte / Fragen (1 Zeile = Frage | Antwort)</label><textarea id="sd_cards" class="input" rows="4" placeholder="Was ist 1/2 + 1/4? | 3/4&#10;Wie kürzt man 6/8? | Durch 2 teilen → 3/4"></textarea></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.sendStudyDeck(\'' + esc(memberId) + '\')">An RE:MK Study senden</button>';
    app.openSheet("Förder-Deck an RE:MK Study", html);
  }

  async function sendStudyDeck(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var sub = (document.getElementById("sd_sub").value || "Allgemein").trim();
    var title = (document.getElementById("sd_title").value || "Förder-Deck").trim();
    var raw = (document.getElementById("sd_cards").value || "").trim();
    var cards = raw.split(/\n+/).map(function (line, i) {
      var parts = line.split("|");
      return { id: "c_" + (i + 1), front: (parts[0] || "").trim(), back: (parts[1] || "Siehe Heft / Skript").trim() };
    }).filter(function (c) { return c.front; });

    if (!cards.length) { app.toast("Bitte mindestens 1 Karte eintragen"); return; }

    var payload = { title: title, subject: sub, memberId: memberId, cards: cards, createdAt: B.nowIso() };
    var targetMember = (app.state.members || []).find(function (m) { return m.id === memberId; });
    var targetCloudUid = (targetMember && targetMember.cloudUserId) ? targetMember.cloudUserId : null;
    // Lokal zielgerichtet für Profil-Wechsel auf demselben Gerät bereitstellen (remk_study_inbox_member_<memberId>)
    try {
      var mKey = "remk_study_inbox_member_" + (memberId || "default");
      var inbox = JSON.parse(localStorage.getItem(mKey) || "[]");
      inbox.unshift(payload);
      localStorage.setItem(mKey, JSON.stringify(inbox.slice(0, 20)));
    } catch (e) {}

    if (B.sbPushStudyDeckInbox && B.isCloudConnected(app.state) && targetCloudUid) {
      await B.sbPushStudyDeckInbox(app.state, targetCloudUid, title, sub, payload);
    }
    app.closeSheet();
    app.toast("Förder-Deck (" + cards.length + " Karten) an RE:MK Study gesendet!");
  }

  // ---- SPORT, VEREIN & WETTKÄMPFE ----
  function openSportForm(memberId, tpl) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var isGym = tpl === "gymnastics";
    var html =
      '<div class="field"><label>Vorlage</label><select id="ps_tpl" onchange="REMK_MOD_PERSONEN.openSportForm(\'' + esc(memberId) + '\', this.value)">' +
        '<option value="gymnastics"' + (tpl === "gymnastics" ? " selected" : "") + '>Gerätturnen (4-Kampf)</option>' +
        '<option value="martial_arts"' + (tpl === "martial_arts" ? " selected" : "") + '>Kampfsport (Gürtelprüfung / Turnier)</option>' +
        '<option value="running"' + (tpl === "running" ? " selected" : "") + '>Lauf / Hybrid-Race</option>' +
        '<option value="swim"' + (tpl === "swim" ? " selected" : "") + '>Schwimmabzeichen</option>' +
        '<option value="generic"' + (tpl === "generic" ? " selected" : "") + '>Allgemein / Verein</option>' +
      '</select></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Wettkampf / Prüfung</label><input class="input" id="ps_name" placeholder="' + (isGym ? 'z. B. Gau-Einzelmeisterschaft' : 'z. B. Blaugurt-Prüfung / 10 km Lauf') + '"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="ps_date" value="' + B.todayIso(0) + '"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Klasse / Stufe</label><input class="input" id="ps_lvl" placeholder="' + (isGym ? 'z. B. P5 / LK4' : 'z. B. 5. Kyu / Bronze') + '"></div>' +
        '<div class="field"><label>Platzierung (optional)</label><input class="input" id="ps_place" placeholder="z. B. 2"></div>' +
      '</div>' +
      (isGym
        ? '<div class="f-grid">' +
            '<div class="field"><label>Sprung</label><input class="input" id="ps_sprung" placeholder="13,40"></div>' +
            '<div class="field"><label>Stufenbarren / Reck</label><input class="input" id="ps_barren" placeholder="12,80"></div>' +
            '<div class="field"><label>Balken</label><input class="input" id="ps_balken" placeholder="13,10"></div>' +
            '<div class="field"><label>Boden</label><input class="input" id="ps_boden" placeholder="14,00"></div>' +
          '</div>'
        : '<div class="field"><label>Ergebnis / Punkte / Zeit</label><input class="input" id="ps_total" placeholder="z. B. Bestanden / 48:15 min"></div>') +
      '<div class="field"><label>Notiz / Verein</label><input class="input" id="ps_notes" placeholder="z. B. TSV Künzelsau, super sauberer Abgang"></div>' +
      '<div class="field"><label>Urkunde / Foto (optional)</label><input type="file" id="ps_file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" class="input"></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.saveSport(\'' + esc(memberId) + '\')">In Chronik speichern</button>';
    app.openSheet("Wettkampf / Meilenstein", html, { replace: app._sheetOpen });
  }

  async function saveSport(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var tpl = document.getElementById("ps_tpl").value || "generic";
    var name = (document.getElementById("ps_name").value || "").trim();
    if (!name) { app.toast("Bitte Bezeichnung eingeben"); return; }

    var scores = null, totalScore = "";
    if (tpl === "gymnastics") {
      var sp = parseFloat(String(document.getElementById("ps_sprung").value || "0").replace(",", ".")) || 0;
      var ba = parseFloat(String(document.getElementById("ps_barren").value || "0").replace(",", ".")) || 0;
      var bl = parseFloat(String(document.getElementById("ps_balken").value || "0").replace(",", ".")) || 0;
      var bo = parseFloat(String(document.getElementById("ps_boden").value || "0").replace(",", ".")) || 0;
      scores = { sprung: sp.toFixed(2), barren: ba.toFixed(2), balken: bl.toFixed(2), boden: bo.toFixed(2) };
      var sum = sp + ba + bl + bo;
      totalScore = sum >0 ? sum.toFixed(2) : "";
    } else {
      totalScore = (document.getElementById("ps_total").value || "").trim();
    }

    var docId = "", docName = "", docAtt = null, savedDataUrl = "";
    var fileEl = document.getElementById("ps_file");
    if (fileEl && fileEl.files && fileEl.files[0]) {
      try {
        var saved = await B.saveFileToMedia(fileEl.files[0]);
        if (saved && saved.mediaId) {
          docId = saved.mediaId;
          docName = saved.fileName || fileEl.files[0].name;
          savedDataUrl = saved.dataUrl || "";
          docAtt = {
            mediaId: saved.mediaId,
            fileName: docName,
            mimeType: saved.mimeType || "application/octet-stream",
            sizeBytes: saved.sizeBytes || 0,
            visibility: file.shareScope || (member.role === "child" ? "parents" : "private"),
            moduleKey: "personen",
            storagePath: "",
            cloudSynced: false,
            cloudState: saved.cloudState || "queued",
            uploadedAt: saved.uploadedAt || B.nowIso()
          };
        }
      } catch (e) {
        app.toast((e && e.message) || "Urkunde konnte nicht gespeichert werden.");
      }
    }

    var sportEntry = {
      id: B.uid("pspt"),
      template: tpl,
      eventName: name,
      date: document.getElementById("ps_date").value || B.todayIso(0),
      levelClass: (document.getElementById("ps_lvl").value || "").trim(),
      placement: (document.getElementById("ps_place").value || "").trim(),
      scores: scores,
      totalScore: totalScore,
      notes: (document.getElementById("ps_notes").value || "").trim(),
      docId: docId,
      docName: docName,
      docAttachment: docAtt,
      createdBy: (app.getActiveUser() && app.getActiveUser().id) || memberId,
      updatedAt: B.nowIso()
    };
    file.sport.push(sportEntry);
    mirrorPersonEventToCalendarV443(app, member, sportEntry.id, sportEntry.eventName, sportEntry.date, "Sport");
    if (docAtt && typeof B.sbUploadMediaFile === "function") {
      B.sbUploadMediaFile(app.state, docAtt, savedDataUrl).then(function (up) {
        if (up && up.ok) {
          B.saveState(app.state);
          if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
        }
      });
    }
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Wettkampf-Eintrag gespeichert");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  function openSportDetail(memberId, recId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var access = getAccessForUser(app, member, file);
    var sp = (file.sport || []).find(function (x) { return x.id === recId; });
    if (!sp) return;

    var scHtml = "";
    if (sp.scores) {
      scHtml = '<div style="margin-top:6px;"><strong>4-Kampf:</strong> Sprung ' + esc(sp.scores.sprung) + ' · Barren ' + esc(sp.scores.barren) + ' · Balken ' + esc(sp.scores.balken) + ' · Boden ' + esc(sp.scores.boden) + '</div>';
    }
    var html =
      '<div class="calm-card" style="padding:14px;margin-bottom:12px;">' +
        '<div style="font-weight:800;font-size:1rem;">' + esc(sp.eventName) + '</div>' +
        '<div style="font-size:0.8rem;color:var(--text-2);margin-top:6px;line-height:1.6;">' +
          (sp.date ? '<div><strong>Datum:</strong> ' + esc(sp.date) + '</div>' : '') +
          (sp.levelClass ? '<div><strong>Stufe / Klasse:</strong> ' + esc(sp.levelClass) + '</div>' : '') +
          (sp.totalScore ? '<div><strong>Gesamt / Ergebnis:</strong> ' + esc(sp.totalScore) + '</div>' : '') +
          (sp.placement ? '<div><strong>Platzierung:</strong> Platz ' + esc(sp.placement) + '</div>' : '') +
          scHtml +
          (sp.notes ? '<div><strong>Notiz:</strong> ' + esc(sp.notes) + '</div>' : '') +
          (sp.docName ? '<div><strong>Urkunde:</strong> ' + esc(sp.docName) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        (sp.docId ? '<button class="btn cyan sm" onclick="REMK_MOD_PERSONEN.previewDoc(\'' + esc(sp.docId) + '\',\'' + esc(sp.docName || sp.eventName) + '\')">Urkunde öffnen</button>' : '') +
        ((access.canEdit || (app.getActiveUser().id === memberId && (!sp.createdBy || sp.createdBy === app.getActiveUser().id))) ? '<button class="btn danger sm" onclick="REMK_MOD_PERSONEN.deleteSport(\'' + esc(memberId) + '\',\'' + esc(recId) + '\')">Löschen</button>' : '') +
      '</div>';
    app.openSheet("Wettkampf Details", html, { lockBackdrop: false, confirmDirty: false });
  }

  function deleteSport(memberId, recId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var delSp = (file.sport || []).find(function (x) { return x.id === recId; });
    if (delSp && delSp.docAttachment && typeof B.sbDeleteMediaFile === "function") B.sbDeleteMediaFile(app.state, delSp.docAttachment);
    else if (delSp && delSp.docId && B.deleteMedia) B.deleteMedia(delSp.docId);
    file.sport = (file.sport || []).filter(function (x) { return x.id !== recId; });
    file.deletedSportIds = Array.isArray(file.deletedSportIds) ? file.deletedSportIds : [];
    if (file.deletedSportIds.indexOf(recId) < 0) file.deletedSportIds.push(recId);
    if (file.deletedSportIds.length > 120) file.deletedSportIds = file.deletedSportIds.slice(-120);
    app.state.kalender = (app.state.kalender || []).filter(function (ev) { return !(ev && ev.sourcePersonEntryId === recId); });
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Wettkampf gelöscht");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  // ---- STAMMDATEN, PACKLISTEN & NOTIZEN ----
  function openMetaForm(memberId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var n = file.notes || {};
    var sz = n.sizes || {}, em = n.emergency || {}, cl = n.club || {};
    var html =
      '<div class="f-grid">' +
        '<div class="field"><label>Kleidergröße</label><input class="input" id="pm_kl" value="' + esc(sz.kleidung || "") + '" placeholder="z. B. 146 / L"></div>' +
        '<div class="field"><label>Schuhgröße</label><input class="input" id="pm_sh" value="' + esc(sz.schuhe || "") + '" placeholder="z. B. 36 / 44"></div>' +
      '</div>' +
      '<div class="field"><label>Sport- / Turnanzug-Größe</label><input class="input" id="pm_sp" value="' + esc(sz.sport || "") + '"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Verein</label><input class="input" id="pm_ver" value="' + esc(cl.verein || "") + '"></div>' +
        '<div class="field"><label>Startpass-Nr.</label><input class="input" id="pm_pass" value="' + esc(cl.startpass || "") + '"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Blutgruppe</label><input class="input" id="pm_bg" value="' + esc(em.blutgruppe || "") + '"></div>' +
        '<div class="field"><label>Allergien</label><input class="input" id="pm_al" value="' + esc(em.allergien || "") + '"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Krankenkasse / Nr.</label><input class="input" id="pm_vs" value="' + esc(em.versicherung || "") + '"></div>' +
        '<div class="field"><label>Haus-/Kinderarzt</label><input class="input" id="pm_ar" value="' + esc(em.arzt || "") + '"></div>' +
      '</div>' +
      '<div class="field"><label>Ausweis / Reisepass gültig bis (Fristen-Radar)</label><input type="date" class="input" id="pm_aus" value="' + esc(em.ausweisBis || "") + '"></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.saveMeta(\'' + esc(memberId) + '\')">Stammdaten speichern</button>';
    app.openSheet("Stammdaten & Notfallkarte", html);
  }

  function saveMeta(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    file.notes = file.notes || {};
    file.notes.sizes = {
      kleidung: (document.getElementById("pm_kl").value || "").trim(),
      schuhe: (document.getElementById("pm_sh").value || "").trim(),
      sport: (document.getElementById("pm_sp").value || "").trim()
    };
    file.notes.club = {
      verein: (document.getElementById("pm_ver").value || "").trim(),
      startpass: (document.getElementById("pm_pass").value || "").trim()
    };
    file.notes.emergency = {
      blutgruppe: (document.getElementById("pm_bg").value || "").trim(),
      allergien: (document.getElementById("pm_al").value || "").trim(),
      versicherung: (document.getElementById("pm_vs").value || "").trim(),
      arzt: (document.getElementById("pm_ar").value || "").trim(),
      ausweisBis: document.getElementById("pm_aus").value || ""
    };
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Stammdaten aktualisiert");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  function openPacklistForm(memberId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var html =
      '<div class="field"><label>Name der Packliste</label><input class="input" id="pp_title" placeholder="z. B. Wettkampf-Tasche Turnen"></div>' +
      '<div class="field"><label>Dinge (mit Komma oder Zeilenumbruch trennen)</label><textarea id="pp_items" class="input" rows="4" placeholder="Turnanzug, Schläppchen, Haargummis, Startpass, Trinkflasche, Banane"></textarea></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.savePacklist(\'' + esc(memberId) + '\')">Packliste speichern</button>';
    app.openSheet("Neue Packliste", html);
  }

  function savePacklist(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var title = (document.getElementById("pp_title").value || "").trim();
    var items = (document.getElementById("pp_items").value || "").split(/[,\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!title || !items.length) { app.toast("Bitte Titel und mindestens 1 Punkt angeben"); return; }
    var file = getOrInitFile(app.state, member);
    file.notes.packlists = file.notes.packlists || [];
    file.notes.packlists.push({ id: B.uid("ppl"), title: title, items: items });
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Packliste angelegt");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  function pushPacklistToTasks(memberId, plId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var pl = (file.notes.packlists || []).find(function (x) { return x.id === plId; });
    if (!pl) return;

    app.state.aufgaben = app.state.aufgaben || [];
    (pl.items || []).forEach(function (it) {
      app.state.aufgaben.push({
        id: B.uid("tsk"),
        type: "task",
        title: "Packen (" + pl.title + "): " + it,
        visibility: "family",
        assignees: [member.id],
        recurrence: "once",
        requiresReview: member.role === "child",
        status: "open",
        createdAt: B.nowIso()
      });
    });
    app.commit(pl.items.length + " Pack-Punkte in Aufgaben übernommen!");
  }

  function openTalkForm(memberId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("personen_pro")) return;
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var html =
      '<div class="f-grid">' +
        '<div class="field"><label>Titel / Gespräch</label><input class="input" id="pt_title" placeholder="z. B. Elternsprechtag / Arzttermin"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="pt_date" value="' + B.todayIso(0) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Notiz</label><textarea id="pt_text" class="input" rows="4" placeholder="Wichtigste Punkte & Vereinbarungen…"></textarea></div>' +
      '<button class="btn primary" style="width:100%;" onclick="REMK_MOD_PERSONEN.saveTalk(\'' + esc(memberId) + '\')">Notiz speichern</button>';
    app.openSheet("Gesprächs-Notiz", html);
  }

  function saveTalk(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var title = (document.getElementById("pt_title").value || "").trim();
    var text = (document.getElementById("pt_text").value || "").trim();
    if (!title && !text) { app.toast("Bitte Text eingeben"); return; }
    var file = getOrInitFile(app.state, member);
    file.notes.talks = file.notes.talks || [];
    file.notes.talks.unshift({ id: B.uid("ptk"), date: document.getElementById("pt_date").value || B.todayIso(0), title: title || "Notiz", content: text });
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Notiz gespeichert");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  function deleteTalk(memberId, talkId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    file.notes.talks = (file.notes.talks || []).filter(function (x) { return x.id !== talkId; });
    file.updatedAt = B.nowIso();
    app.commit("Notiz gelöscht");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  // ---- FREIGABE-VERWALTUNG (PRIVAT / ELTERN / FAMILIE + EINZELPERSONEN) ----
  function openShareSheet(memberId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    var others = (app.state.members || []).filter(function (m) { return m.id !== member.id; });

    function mkSwitchRow(label, inputAttrs) {
      return '<label class="studio-switch-row"><span>' + label + '</span>' +
        '<span class="studio-switch"><input type="checkbox" ' + inputAttrs + '><span class="studio-switch-track"></span></span>' +
      '</label>';
    }

    var sharesHtml = others.length ? others.map(function (o) {
      var sh = (file.shares || []).find(function (x) { return x.memberId === o.id; }) || { canEducation: false, canSport: false, canNotes: false, canEdit: false };
      var roleLbl = B.labelOf ? B.labelOf("role", o.role) : o.role;
      return '<div class="calm-card" style="padding:0;margin-bottom:10px;overflow:hidden;">' +
        '<div style="padding:10px 12px;font-weight:800;font-size:0.84rem;background:var(--surface-2);border-bottom:1px solid var(--border);">' + esc(o.name) + ' <span style="font-weight:600;color:var(--text-muted);">(' + esc(roleLbl) + ')</span></div>' +
        mkSwitchRow("Bildung &amp; Schule", 'class="psh_cb" data-mid="' + esc(o.id) + '" data-k="canEducation"' + (sh.canEducation ? " checked" : "")) +
        mkSwitchRow("Sport &amp; Erfolge", 'class="psh_cb" data-mid="' + esc(o.id) + '" data-k="canSport"' + (sh.canSport ? " checked" : "")) +
        mkSwitchRow("Notizen &amp; Notfall", 'class="psh_cb" data-mid="' + esc(o.id) + '" data-k="canNotes"' + (sh.canNotes ? " checked" : "")) +
        mkSwitchRow("Darf mitbearbeiten", 'class="psh_cb" data-mid="' + esc(o.id) + '" data-k="canEdit"' + (sh.canEdit ? " checked" : "")) +
      '</div>';
    }).join("") : '<div class="empty-msg">Weitere Familienmitglieder erscheinen hier, sobald sie angelegt sind.</div>';

    var curSc = file.shareScope || "private";
    var html =
      '<div style="font-size:0.79rem;color:var(--text-2);line-height:1.5;margin-bottom:12px;">' +
        'Personen-Akten sind getrennt von Finanzen und deinem Privat-Tresor. ' +
        (member.role === "child" ? 'Eltern sehen Kinder-Akten automatisch vollständig.' : 'Erwachsenen-Akten sind standardmäßig <strong>Privat</strong>.') +
      '</div>' +
      '<div class="ios-sec-lbl" style="margin-top:0;">Standard-Sichtbarkeit</div>' +
      '<input type="hidden" id="psh_scope" value="' + esc(curSc) + '">' +
      '<div class="studio-seg" id="psh_scope_seg" style="margin-bottom:12px;">' +
        '<button type="button" class="studio-seg-btn ' + (curSc === "private" ? "active" : "") + '" data-val="private" onclick="REMK_MOD_PERSONEN.setShareScopePill(\'private\')">Privat</button>' +
        '<button type="button" class="studio-seg-btn ' + (curSc === "parents" ? "active" : "") + '" data-val="parents" onclick="REMK_MOD_PERSONEN.setShareScopePill(\'parents\')">Eltern</button>' +
        '<button type="button" class="studio-seg-btn ' + (curSc === "family" ? "active" : "") + '" data-val="family" onclick="REMK_MOD_PERSONEN.setShareScopePill(\'family\')">Familie</button>' +
      '</div>' +
      (member.role === "child"
        ? '<div class="calm-card" style="padding:0;margin-bottom:12px;overflow:hidden;">' +
            mkSwitchRow("Kind darf eigenen Erfolgs-/Urkunden-Bereich sehen", 'id="psh_childview"' + (file.childViewEnabled !== false ? " checked" : "")) +
          '</div>'
        : '') +
      '<div class="ios-sec-lbl">Gezielte Freigaben pro Person</div>' +
      sharesHtml +
      '<button class="btn primary" style="width:100%;margin-top:4px;" onclick="REMK_MOD_PERSONEN.saveShares(\'' + esc(memberId) + '\')">Freigaben speichern</button>';

    app.openSheet("Freigaben · " + member.name, html);
  }

  function setShareScopePill(val) {
    var hid = document.getElementById("psh_scope");
    if (hid) hid.value = val;
    document.querySelectorAll("#psh_scope_seg .studio-seg-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-val") === val);
    });
  }

  function saveShares(memberId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var member = (app.state.members || []).find(function (m) { return m.id === memberId; });
    if (!member) return;
    var file = getOrInitFile(app.state, member);
    file.shareScope = document.getElementById("psh_scope").value || "private";
    var cvEl = document.getElementById("psh_childview");
    if (cvEl) file.childViewEnabled = !!cvEl.checked;

    var map = {};
    document.querySelectorAll(".psh_cb").forEach(function (cb) {
      var mid = cb.getAttribute("data-mid");
      var k = cb.getAttribute("data-k");
      if (!map[mid]) map[mid] = { memberId: mid, canEducation: false, canSport: false, canNotes: false, canEdit: false };
      map[mid][k] = !!cb.checked;
    });
    file.shares = Object.keys(map).map(function (mid) { return map[mid]; }).filter(function (s) {
      return s.canEducation || s.canSport || s.canNotes;
    });
    file.updatedAt = B.nowIso();
    app.closeSheet();
    app.commit("Freigaben gespeichert");
    if (B.sbSyncPersonFiles) B.sbSyncPersonFiles(app.state, "push");
  }

  var _activePersonDoc = null;

  function findPersonDocMeta(state, mediaId, fallbackTitle) {
    var store = (state && state.personenAkten) || {};
    var keys = Object.keys(store);
    for (var i = 0; i < keys.length; i++) {
      var pf = store[keys[i]];
      if (!pf) continue;
      var lists = [pf.education || [], pf.sport || [], pf.docs || []];
      for (var l = 0; l < lists.length; l++) {
        for (var j = 0; j < lists[l].length; j++) {
          var rec = lists[l][j];
          if (!rec) continue;
          if (rec.docAttachment && rec.docAttachment.mediaId === mediaId) return rec.docAttachment;
          if (rec.mediaId === mediaId) return rec;
          if (rec.docId === mediaId) return { mediaId: mediaId, fileName: rec.docName || fallbackTitle || "Dokument", mimeType: "" };
        }
      }
    }
    return { mediaId: mediaId, fileName: fallbackTitle || "Dokument", mimeType: "" };
  }

  function openActivePersonDoc(openDirectly) {
    if (!_activePersonDoc || !_activePersonDoc.dataUrl) return;
    global.REMK_BRIDGE.openMediaFileSmart(
      _activePersonDoc.fileName,
      _activePersonDoc.mimeType,
      _activePersonDoc.dataUrl,
      openDirectly !== false
    );
  }

  async function previewDoc(mediaId, title) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    try {
      var meta = findPersonDocMeta(app.state, mediaId, title);
      var raw = B.getMedia(mediaId);
      var dataUrl = (typeof raw === "string") ? raw : (raw && raw.dataUrl ? raw.dataUrl : "");
      if (!dataUrl && meta && meta.storagePath && typeof B.loadMediaOrFetch === "function") {
        app.toast("Lade Dokument aus EU-Cloud…");
        dataUrl = await B.loadMediaOrFetch(app.state, meta);
      }
      if (!dataUrl) {
        app.toast(meta && meta.cloudState === "quota_queued" ? "Dokument wartet auf dem anderen Gerät auf freien Cloud-Speicher." : "Dokument nicht gefunden.");
        return;
      }
      var mMatch = String(dataUrl).match(/^data:([^;]+);base64,/i);
      var mime = (meta && meta.mimeType) || (mMatch && mMatch[1]) || "application/octet-stream";
      var fName = (meta && meta.fileName) || title || "Dokument";
      _activePersonDoc = { fileName: fName, mimeType: mime, dataUrl: dataUrl };

      var isImg = /^image\//i.test(mime);
      var isPdf = mime.indexOf("pdf") !== -1;
      var html = "";
      if (isImg) {
        html =
          '<img src="' + dataUrl + '" style="width:100%;max-height:64vh;object-fit:contain;border-radius:12px;display:block;margin-bottom:10px;">' +
          '<div class="action-bar">' +
            '<button type="button" class="btn cyan sm" onclick="REMK_MOD_PERSONEN.openActivePersonDoc(false)">Teilen / Speichern ↗</button>' +
            '<button type="button" class="btn primary sm" onclick="REMK_APP.closeSheet()">Schließen</button>' +
          '</div>';
      } else {
        html =
          '<div class="calm-card" style="padding:18px;text-align:center;margin-bottom:12px;">' +
            '<div style="font-size:1.05rem;font-weight:800;color:' + (isPdf ? "var(--orange)" : "var(--cyan)") + ';margin-bottom:6px;">' + (isPdf ? " PDF-Dokument" : " Anhang") + '</div>' +
            '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;">' + esc(fName) + '</div>' +
            '<button type="button" class="btn primary" onclick="REMK_MOD_PERSONEN.openActivePersonDoc(true)">Öffnen ↗</button>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn cyan sm" onclick="REMK_MOD_PERSONEN.openActivePersonDoc(false)">Teilen ↗</button>' +
            '<button type="button" class="btn sm" onclick="REMK_APP.closeSheet()">Schließen</button>' +
          '</div>';
      }
      app.openSheet(title || fName, html, { lockBackdrop: false, confirmDirty: false });
    } catch (e) {
      app.toast("Vorschau nicht möglich");
    }
  }

  // Liefert anstehende Fristen (Zertifikate & Ausweise) für HUB-Fristen-Radar
  function collectExpiringDeadlines(state) {
    var out = [];
    var store = state.personenAkten || {};
    (state.members || []).forEach(function (m) {
      var f = store[m.id];
      if (!f) return;
      (f.education || []).forEach(function (r) {
        if (r.validUntil) {
          out.push({ title: m.name + ": " + (r.title || r.subject), date: r.validUntil, kind: "Zertifikat" });
        }
      });
      if (f.notes && f.notes.emergency && f.notes.emergency.ausweisBis) {
        out.push({ title: m.name + ": Ausweis / Reisepass", date: f.notes.emergency.ausweisBis, kind: "Ausweis" });
      }
    });
    return out;
  }

  function openQuickNew() {
    var app = global.REMK_APP;
    var members = getAccessibleMembers(app);
    var cur = members.find(function (m) { return m.id === activePersonId; }) || members[0];
    if (!cur) return;
    if (activeTab === "sport") openSportForm(cur.id, "gymnastics");
    else if (activeTab === "notes") openTalkForm(cur.id);
    else openEduForm(cur.id);
  }

  global.REMK_MOD_PERSONEN = {
    render: render,
    selectPerson: selectPerson,
    setTab: setTab,
    openQuickNew: openQuickNew,
    openEduForm: openEduForm,
    saveEdu: saveEdu,
    openEduDetail: openEduDetail,
    deleteEdu: deleteEdu,
    openStudyDeckPush: openStudyDeckPush,
    sendStudyDeck: sendStudyDeck,
    openSportForm: openSportForm,
    saveSport: saveSport,
    openSportDetail: openSportDetail,
    deleteSport: deleteSport,
    openMetaForm: openMetaForm,
    saveMeta: saveMeta,
    openPacklistForm: openPacklistForm,
    savePacklist: savePacklist,
    pushPacklistToTasks: pushPacklistToTasks,
    openTalkForm: openTalkForm,
    saveTalk: saveTalk,
    deleteTalk: deleteTalk,
    openShareSheet: openShareSheet,
    saveShares: saveShares, setShareScopePill: setShareScopePill,
    previewDoc: previewDoc, openActivePersonDoc: openActivePersonDoc,
    collectExpiringDeadlines: collectExpiringDeadlines
  };
})(window);
