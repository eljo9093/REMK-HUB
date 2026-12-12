/* ============================================================================
   RE:MK Modularsystem v3.6 — Dynamisches RE:MK-Rad, Floating Touch-Orb
   & frei wählbare Start-Seite pro Profil
   ============================================================================ */
(function (global) {
  "use strict";

  // Zentraler Modul-Katalog (neue Module künftig einfach hier ergänzen)
  var WHEEL_CATALOG = [
    { key: "aufgaben",  flag: null,        label: "Aufgaben", sub: "Aufgaben, Routinen & SOPs", icon: "check", color: "#38bdf8", roles: ["admin","parent","child","grandparent"], action: function () { global.REMK_APP.openModule("aufgaben"); } },
    { key: "kalender",  flag: null,        label: "Kalender", sub: "Termine & Schichtplan",     icon: "cal",   color: "#a78bfa", roles: ["admin","parent","child","grandparent"], action: function () { global.REMK_APP.openModule("kalender"); } },
    { key: "lager",     flag: null,        label: "Einkauf",  sub: "Einkaufsliste & Vorrat",    icon: "cart",  color: "#10b981", roles: ["admin","parent","child"],               action: function () { global.REMK_APP.openModule("lager"); } },
    { key: "haus",      flag: "hausAny",   label: "Haus/DMS", sub: "Objekte, DMS & Zähler",     icon: "haus",  color: "#ff5e00", roles: ["admin","parent"],                       action: function () { global.REMK_APP.openModule("haus", "objekte"); } },
    { key: "finanzen",  flag: "finanzen",  label: "Finanzen", sub: "Budget, Fixkosten & Radar", icon: "euro",  color: "#f59e0b", roles: ["admin","parent"],                       action: function () { global.REMK_APP.openModule("finanzen"); } },
    { key: "remkStudy", flag: "remkStudy", label: "Study",    sub: "Lernraum & Prüfungen",      icon: "book",  color: "#f472b6", roles: ["admin","parent","child"],               action: function () { global.REMK_APP.launchSubApp("study"); } },
    { key: "personen",  flag: "personen",  label: "Personen", sub: "Schule, Wettkampf & Notfall", icon: "person", color: "#34d399", roles: ["admin","parent","child","grandparent"], action: function () { global.REMK_APP.openModule("personen"); } },
    { key: "medien",    flag: "bilder",    label: "Bilder",   sub: "Familien-Alben & Fotos",    icon: "photo", color: "#22d3ee", roles: ["admin","parent","child","grandparent"], action: function () { global.REMK_APP.openModule("medien", "bilder"); } }
  ];

  var _lastNon360 = { type: "hub", key: null };
  var _activeArea = { type: "hub", key: null };
  var _radialOpen = false;

  function isFlagActive(app, flag) {
    if (!flag) return true;
    if (flag === "hausAny") {
      return app.isModEnabled("objekte") || app.isModEnabled("zaehler") || app.isModEnabled("verleih");
    }
    return app.isModEnabled(flag);
  }

  function getActiveSegments(app) {
    var u = app.getActiveUser();
    return WHEEL_CATALOG.filter(function (m) {
      if (!isFlagActive(app, m.flag)) return false;
      if (m.roles.indexOf(u.role) < 0) return false;
      if (u.role === "child" && m.key === "lager" && u.teenAllowShop === false) return false;
      return true;
    });
  }

  function canAccess360(app) {
    var u = app.getActiveUser();
    if (!app.isModEnabled("remk360")) return false;
    if (u.role === "admin" || u.role === "parent") return true;
    if (u.role === "child" && u.teenMode && u.teenAllow360) return true;
    return false;
  }

  function get360RingStatus(app) {
    var B = global.REMK_BRIDGE;
    try {
      var water = parseFloat(localStorage.getItem("remk_drank_liters_today") || "0") || 0;
      var metaRaw = localStorage.getItem("remk_last_plan_meta");
      var meta = metaRaw ? JSON.parse(metaRaw) : null;
      var eco = B && B.readLiveEcosystemSnapshot ? B.readLiveEcosystemSnapshot(app.state.ecosystem) : null;
      var pct = water > 0 ? Math.min(100, Math.round((water / 2.5) * 100)) : 28;
      var sub = (meta && meta.splitName)
        ? meta.splitName
        : (water > 0 ? (water.toFixed(1) + " L heute") : (eco && eco.remk360WorkoutToday ? eco.remk360WorkoutToday : "Training & Food"));
      return { pct: pct, sub: sub };
    } catch (e) {
      return { pct: 28, sub: "Training & Food" };
    }
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    var rad = (angleDeg - 90) * Math.PI / 180;
    return { x: cx + (r * Math.cos(rad)), y: cy + (r * Math.sin(rad)) };
  }

  function describeSector(cx, cy, rInner, rOuter, startAngle, endAngle) {
    var p1 = polarToCartesian(cx, cy, rOuter, endAngle);
    var p2 = polarToCartesian(cx, cy, rOuter, startAngle);
    var p3 = polarToCartesian(cx, cy, rInner, startAngle);
    var p4 = polarToCartesian(cx, cy, rInner, endAngle);
    var largeArc = (endAngle - startAngle) <= 180 ? "0" : "1";
    return [
      "M", p1.x.toFixed(2), p1.y.toFixed(2),
      "A", rOuter, rOuter, 0, largeArc, 0, p2.x.toFixed(2), p2.y.toFixed(2),
      "L", p3.x.toFixed(2), p3.y.toFixed(2),
      "A", rInner, rInner, 0, largeArc, 1, p4.x.toFixed(2), p4.y.toFixed(2),
      "Z"
    ].join(" ");
  }

  function renderWheel(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var allSegs = getActiveSegments(app);
    var ringSegs = allSegs.slice(0, 6);
    var extraSegs = allSegs.slice(6);
    var has360 = canAccess360(app);
    var s360 = get360RingStatus(app);

    var cx = 170, cy = 170, rInner = 68, rOuter = 156;
    var count = ringSegs.length;
    var gap = count > 1 ? 3.4 : 0;
    var sliceDeg = count > 0 ? (360 / count) : 360;

    var sectorsSvg = ringSegs.map(function (seg, idx) {
      var a1 = idx * sliceDeg + gap / 2;
      var a2 = (idx + 1) * sliceDeg - gap / 2;
      var mid = (a1 + a2) / 2;
      var lblPos = polarToCartesian(cx, cy, (rInner + rOuter) / 2 + 2, mid);
      var pathD = count === 1
        ? describeSector(cx, cy, rInner, rOuter, 0, 359.5)
        : describeSector(cx, cy, rInner, rOuter, a1, a2);

      return (
        '<g class="rw-sector" onclick="REMK_WHEEL.go(\'' + seg.key + '\')">' +
          '<path d="' + pathD + '" fill="var(--rw-seg-bg)" stroke="' + seg.color + '" stroke-opacity="0.48" stroke-width="1.5" />' +
          '<foreignObject x="' + (lblPos.x - 38).toFixed(1) + '" y="' + (lblPos.y - 25).toFixed(1) + '" width="76" height="50" style="pointer-events:none;">' +
            '<div xmlns="http://www.w3.org/1999/xhtml" class="rw-label">' +
              '<span class="rw-ico" style="color:' + seg.color + '">' + (B.ICONS[seg.icon] || "") + '</span>' +
              '<span class="rw-txt">' + esc(seg.label) + '</span>' +
            '</div>' +
          '</foreignObject>' +
        '</g>'
      );
    }).join("");

    var circ = 2 * Math.PI * 56;
    var dashOff = circ * (1 - (s360.pct / 100));

    var centerHtml = has360
      ? '<button type="button" class="rw-center" onclick="REMK_WHEEL.go(\'360\')" aria-label="RE:MK 360° öffnen">' +
          '<svg class="rw-ring" viewBox="0 0 124 124">' +
            '<circle cx="62" cy="62" r="56" fill="none" stroke="rgba(255,94,0,0.20)" stroke-width="4" />' +
            '<circle cx="62" cy="62" r="56" fill="none" stroke="#ff5e00" stroke-width="4" stroke-linecap="round" ' +
              'stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOff.toFixed(1) + '" transform="rotate(-90 62 62)" />' +
          '</svg>' +
          '<span class="rw-core-brand">RE<span>:</span>MK</span>' +
          '<span class="rw-core-360">360°</span>' +
          '<span class="rw-core-sub">' + esc(s360.sub) + '</span>' +
        '</button>'
      : '<button type="button" class="rw-center" onclick="REMK_APP.openLauncherMoreSheet()" aria-label="RE:MK Menü">' +
          '<span class="rw-core-brand">RE<span>:</span>MK</span>' +
          '<span class="rw-core-360">HUB</span>' +
          '<span class="rw-core-sub">Mehr & Infos</span>' +
        '</button>';

    var extraHtml = extraSegs.length
      ? '<div class="rw-extra-row">' + extraSegs.map(function (seg) {
          return '<button type="button" class="pill-btn" onclick="REMK_WHEEL.go(\'' + seg.key + '\')">' +
            '<span style="color:' + seg.color + ';display:inline-flex;">' + (B.ICONS[seg.icon] || "") + '</span> ' + esc(seg.label) +
          '</button>';
        }).join("") + '</div>'
      : '';

    var utilRow =
      '<div class="rw-util-row">' +
        '<button type="button" class="rw-mini-btn" onclick="REMK_APP.toggleHubViewMode()">Kachel-Ansicht</button>' +
        '<button type="button" class="rw-mini-btn" onclick="REMK_APP.openStartPageSheet()">Start-Seite</button><button type="button" class="rw-mini-btn" onclick="REMK_APP.openMyAreaConfigSheet()">⚙ Mein Bereich</button>' +
        '<button type="button" class="rw-mini-btn" onclick="REMK_APP.openLauncherMoreSheet()">Mehr & Tools</button>' +
      '</div>';

    return (
      '<section class="rw-stage">' +
        '<div class="rw-wheel-wrap">' +
          '<svg class="rw-svg" viewBox="0 0 340 340" role="navigation" aria-label="RE:MK Modulares Rad">' +
            sectorsSvg +
          '</svg>' +
          centerHtml +
        '</div>' +
        extraHtml +
        utilRow +
      '</section>'
    );
  }

  function go(key) {
    var app = global.REMK_APP;
    if (!app) return;
    closeRadial();

    // v3.6: Offene Sheets vor jedem Bereichswechsel sauber schließen
    if (app._sheetOpen && typeof app.closeAllSheets === "function") {
      app.closeAllSheets(true);
    }

    if (key === "hub") {
      if (app.activeSubApp) app.closeSubApp(true);
      if (app.activeModule) app.closeModule(true);
      _activeArea = { type: "hub", key: null };
      _lastNon360 = { type: "hub", key: null };
      updateOrbVisual();
      return;
    }

    if (key === "360") {
      if (!canAccess360(app)) {
        app.toast("RE:MK 360° ist für dieses Profil deaktiviert");
        return;
      }
      if (_activeArea.type !== "360") _lastNon360 = { type: _activeArea.type, key: _activeArea.key };
      app.launchSubApp("360");
      _activeArea = { type: "360", key: "360" };
      updateOrbVisual();
      return;
    }

    if (key === "study" || key === "remkStudy") {
      if (!app.isModEnabled("remkStudy")) return;
      if (app.activeModule) app.closeModule(true);
      app.launchSubApp("study");
      _activeArea = { type: "study", key: "remkStudy" };
      _lastNon360 = { type: "study", key: "remkStudy" };
      updateOrbVisual();
      return;
    }

    var item = WHEEL_CATALOG.find(function (m) { return m.key === key; });
    if (!item || !isFlagActive(app, item.flag)) return;
    if (app.activeSubApp) app.closeSubApp(true);
    item.action();
    _activeArea = { type: "mod", key: key };
    _lastNon360 = { type: "mod", key: key };
    updateOrbVisual();
  }

  function quickToggle() {
    var app = global.REMK_APP;
    if (!app) return;
    if (!canAccess360(app)) {
      openRadial();
      return;
    }
    if (_activeArea.type === "360") {
      if (_lastNon360.key && _lastNon360.key !== "360") go(_lastNon360.key);
      else go("hub");
    } else {
      go("360");
    }
  }

  function openRadial() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    if (!app) return;
    var segs = getActiveSegments(app);
    var host = document.getElementById("remk-orb-menu");
    if (!host) return;

    var chips = [];
    if (canAccess360(app)) {
      chips.push(
        '<button type="button" class="orb-chip core" onclick="REMK_WHEEL.go(\'360\')">' +
          '<span style="font-size:0.95rem;font-weight:900;">360°</span><span>RE:MK 360°</span>' +
        '</button>'
      );
    }
    chips.push(
      '<button type="button" class="orb-chip" onclick="REMK_WHEEL.go(\'hub\')">' +
        B.ICONS.hub + '<span>RE:MK-Rad</span>' +
      '</button>'
    );
    segs.forEach(function (s) {
      var activeCls = (_activeArea.key === s.key) ? " active" : "";
      chips.push(
        '<button type="button" class="orb-chip' + activeCls + '" onclick="REMK_WHEEL.go(\'' + s.key + '\')">' +
          '<span style="color:' + s.color + ';display:inline-flex;">' + (B.ICONS[s.icon] || "") + '</span>' +
          '<span>' + esc(s.label) + '</span>' +
        '</button>'
      );
    });

    host.innerHTML =
      '<div class="orb-backdrop" onclick="REMK_WHEEL.closeRadial()"></div>' +
      '<div class="orb-panel">' +
        '<div class="orb-panel-head">' +
          '<span>Direkt wechseln</span>' +
          '<button type="button" class="btn sm" onclick="REMK_WHEEL.closeRadial()">Schließen</button>' +
        '</div>' +
        '<div class="orb-grid">' + chips.join("") + '</div>' +
        '<div class="orb-panel-tip">Kurz-Tipp = 360°-Wechsel · Gedrückt halten = Alle Bereiche</div>' +
      '</div>';
    host.classList.add("open");
    _radialOpen = true;
  }

  function closeRadial() {
    var host = document.getElementById("remk-orb-menu");
    if (host) host.classList.remove("open");
    _radialOpen = false;
  }

  function updateOrbVisual() {
    var app = global.REMK_APP;
    var orb = document.getElementById("remk-fab-orb");
    if (!orb || !app || !app.state) return;
    var enabled = app.state.orbEnabled !== false;
    orb.style.display = enabled ? "flex" : "none";
    var in360 = _activeArea.type === "360";
    var has360 = canAccess360(app);
    orb.innerHTML = in360
      ? '<span class="orb-txt">RAD</span>'
      : (has360 ? '<span class="orb-txt">360°</span>' : '<span class="orb-txt">HUB</span>');
    orb.classList.toggle("in-360", in360);
  }

  function mountOrb() {
    if (document.getElementById("remk-fab-orb")) {
      updateOrbVisual();
      return;
    }

    var orb = document.createElement("button");
    orb.id = "remk-fab-orb";
    orb.type = "button";
    orb.className = "remk-fab-orb";
    orb.setAttribute("aria-label", "RE:MK Schnellwechsler: Tippen für 360°, gedrückt halten für alle Bereiche");

    var menu = document.createElement("div");
    menu.id = "remk-orb-menu";
    menu.className = "remk-orb-menu";

    document.body.appendChild(menu);
    document.body.appendChild(orb);

    try {
      var saved = JSON.parse(localStorage.getItem("remk_orb_pos_v35") || "null");
      if (saved && typeof saved.top === "number") {
        var clampedTop = Math.max(66, Math.min(window.innerHeight - 130, saved.top));
        orb.style.top = clampedTop + "px";
        orb.style.left = saved.side === "left" ? "12px" : "auto";
        orb.style.right = saved.side === "left" ? "auto" : "12px";
      }
    } catch (e) {}

    var startX = 0, startY = 0, startTop = 0, startLeft = 0;
    var moved = false, longPressed = false, holdTimer = null;

    orb.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      try { orb.setPointerCapture(e.pointerId); } catch (err) {}
      var rect = orb.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startTop = rect.top;
      startLeft = rect.left;
      moved = false;
      longPressed = false;

      holdTimer = setTimeout(function () {
        if (!moved) {
          longPressed = true;
          if (navigator.vibrate) try { navigator.vibrate(16); } catch (v) {}
          openRadial();
        }
      }, 340);
    });

    orb.addEventListener("pointermove", function (e) {
      var captured = orb.hasPointerCapture ? orb.hasPointerCapture(e.pointerId) : false;
      if (!captured) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 9 || Math.abs(dy) > 9) {
        moved = true;
        clearTimeout(holdTimer);
        var ny = Math.max(66, Math.min(window.innerHeight - 130, startTop + dy));
        var nx = Math.max(8, Math.min(window.innerWidth - 62, startLeft + dx));
        orb.style.top = ny + "px";
        orb.style.left = nx + "px";
        orb.style.right = "auto";
      }
    });

    orb.addEventListener("pointerup", function (e) {
      clearTimeout(holdTimer);
      try { if (orb.hasPointerCapture && orb.hasPointerCapture(e.pointerId)) orb.releasePointerCapture(e.pointerId); } catch (err) {}

      if (moved) {
        var rect = orb.getBoundingClientRect();
        var side = (rect.left + rect.width / 2) < (window.innerWidth / 2) ? "left" : "right";
        orb.style.left = side === "left" ? "12px" : "auto";
        orb.style.right = side === "left" ? "auto" : "12px";
        try { localStorage.setItem("remk_orb_pos_v35", JSON.stringify({ top: Math.round(rect.top), side: side })); } catch (err) {}
        return;
      }

      if (!longPressed) {
        if (_radialOpen) closeRadial();
        else quickToggle();
      }
    });

    orb.addEventListener("pointercancel", function () {
      clearTimeout(holdTimer);
    });

    // v3.6: Orb bei Bildschirm-Drehung / Tastatur-Resize im sichtbaren Bereich halten
    window.addEventListener("resize", function () {
      try {
        var r = orb.getBoundingClientRect();
        var clamped = Math.max(66, Math.min(Math.max(66, window.innerHeight - 130), r.top));
        orb.style.top = clamped + "px";
      } catch (err) {}
    });

    updateOrbVisual();
  }

  function getStartPageOptions(app) {
    var opts = [
      { key: "hub", label: "RE:MK-Rad (Start-HUB)", sub: "Modulare Übersicht mit 360° im Zentrum" }
    ];
    if (canAccess360(app)) {
      opts.push({ key: "360", label: "RE:MK 360°", sub: "Direkt in Training, Ernährung & Coaching starten" });
    }
    getActiveSegments(app).forEach(function (s) {
      opts.push({ key: s.key, label: s.label, sub: s.sub });
    });
    return opts;
  }

  function getStartPageLabel(app, userId) {
    var pages = (app.state && app.state.startPages) || {};
    var key = pages[userId || app.getActiveUser().id] || "hub";
    var opts = getStartPageOptions(app);
    var found = opts.find(function (o) { return o.key === key; });
    return found ? found.label : "RE:MK-Rad (Start-HUB)";
  }

  function applyStartPage(app) {
    if (!app || !app.state) return;
    var u = app.getActiveUser();
    var pages = app.state.startPages || {};
    var key = (pages && pages[u.id]) ? pages[u.id] : "360";
    if (!key || key === "hub") return;

    if (window.location.protocol === "content:" && (key === "360" || key === "remkStudy" || key === "study")) {
      return;
    }

    var opts = getStartPageOptions(app);
    if (!opts.some(function (o) { return o.key === key; })) return;
    setTimeout(function () {
      if (!app._widgetNavigated) go(key);
    }, 60);
  }

  global.REMK_WHEEL = {
    renderWheel: renderWheel,
    mountOrb: mountOrb,
    updateOrbVisual: updateOrbVisual,
    go: go,
    quickToggle: quickToggle,
    openRadial: openRadial,
    closeRadial: closeRadial,
    isRadialOpen: function () { return _radialOpen; },
    syncArea: function (type, key) {
      _activeArea = { type: type, key: key || null };
      if (type !== "360") _lastNon360 = { type: type, key: key || null };
      updateOrbVisual();
    },
    getStartPageOptions: getStartPageOptions,
    getStartPageLabel: getStartPageLabel,
    applyStartPage: applyStartPage
  };
})(window);
