/* ============================================================================
   RE:MK v41.0 — ZENTRALER CROSS-APP KOMMUNIKATIONS-BUS (modules/remk-bus.js)
   - Verbindet HUB <->RE:MK 360° <->RE:MK Study in Echtzeit ohne Neuladen
   - Nativer Kotlin-Callback-Router mit automatischer Replay-Queue
   - Bidirektionaler Key-Abgleich: Wasser, Schritte, Einkauf, Theme, Telemetrie
   ============================================================================ */
(function (global) {
  "use strict";

  var CHANNEL_NAME = "remk_ecosystem_bus_v41";
  var bc = null;
  try {
    if (typeof BroadcastChannel !== "undefined") bc = new BroadcastChannel(CHANNEL_NAME);
  } catch (e) {}

  var _queues = { "360": [], "study": [], "hub": [] };
  var _ready = { "360": false, "study": false, "hub": true };
  var _syncLock = false;
  var _debTimers = {};

  function safeJson(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function getApp() { return global.REMK_APP || null; }
  function getBridge() { return global.REMK_BRIDGE || null; }

  function getFrameWindow(target) {
    var f = document.getElementById("subapp-frame-" + target);
    if (!f) return null;
    try {
      var cw = f.contentWindow;
      if (cw && cw.location && cw.location.href && cw.location.href !== "about:blank") return cw;
    } catch (e) {}
    return null;
  }

  function execInWindow(win, jsCode) {
    if (!win || !jsCode) return false;
    try {
      if (typeof win.eval === "function") {
        win.eval(jsCode);
        return true;
      }
    } catch (e) {}
    return false;
  }

  // ---- 1. NATIVER CALLBACK-ROUTER (KOTLIN ->HUB / 360° / STUDY) ----
  function dispatchFromNative(target, jsCode, opts) {
    opts = opts || {};
    var t = (target === "360" || target === "study") ? target : "hub";
    if (t === "hub") {
      return execInWindow(global, jsCode);
    }
    var app = getApp();
    if (opts.autoLaunch && app && app.activeSubApp !== t) {
      app.launchSubApp(t);
    }
    var cw = getFrameWindow(t);
    if (_ready[t] && cw) {
      return execInWindow(cw, jsCode);
    }
    _queues[t].push(jsCode);
    if (_queues[t].length >40) _queues[t].shift();
    return false;
  }

  function flushQueue(target) {
    var cw = getFrameWindow(target);
    if (!cw) return;
    _ready[target] = true;
    // Inject native bridges immediately if present
    try {
      if (global.RemkAndroidBridge && !cw.RemkAndroidBridge) cw.RemkAndroidBridge = global.RemkAndroidBridge;
      if (global.OtlAndroidBridge && !cw.OtlAndroidBridge) cw.OtlAndroidBridge = global.OtlAndroidBridge;
    } catch (e) {}
    var q = _queues[target] || [];
    _queues[target] = [];
    for (var i = 0; i < q.length; i++) {
      execInWindow(cw, q[i]);
    }
  }

  function onFrameReady(target) {
    if (target !== "360" && target !== "study") return;
    flushQueue(target);
    // Sync current theme immediately into newly loaded frame
    var app = getApp();
    if (app && app.state) {
      broadcastTheme(app.state.theme || "dark", "hub");
    }
  }

  function resetFrameReady(target) {
    if (target === "360" || target === "study") _ready[target] = false;
  }

  // ---- 2. BIDIREKTIONALER KEY-ABGLEICH (WASSER, SCHRITTE, EINKAUF, THEME) ----
  function syncWaterAndSteps(source) {
    if (_syncLock) return;
    _syncLock = true;
    try {
      var today = (getBridge() && getBridge().todayIso) ? getBridge().todayIso(0) : new Date().toISOString().slice(0, 10);
      if (source === "360") {
        var liters = parseFloat(localStorage.getItem("remk_drank_liters_today") || "0");
        if (!isNaN(liters) && liters >= 0) {
          localStorage.setItem("remk_water_today_ml", String(Math.round(liters * 1000)));
        }
        var s360 = parseInt(localStorage.getItem("remk_daily_steps_count") || "0", 10);
        if (!isNaN(s360) && s360 >= 0) {
          localStorage.setItem("remk_steps_today", String(s360));
        }
      } else if (source === "hub") {
        var ml = parseInt(localStorage.getItem("remk_water_today_ml") || "0", 10);
        if (!isNaN(ml) && ml >= 0) {
          localStorage.setItem("remk_drank_liters_today", (ml / 1000).toFixed(2));
          localStorage.setItem("remk_drank_liters_date", today);
        }
        var sHub = parseInt(localStorage.getItem("remk_steps_today") || "0", 10);
        if (!isNaN(sHub) && sHub >0) {
          localStorage.setItem("remk_daily_steps_count", String(sHub));
        }
      } else {
        // Bidirectional reconcile on boot (take freshest non-zero value)
        var l360 = parseFloat(localStorage.getItem("remk_drank_liters_today") || "0") || 0;
        var mHub = parseInt(localStorage.getItem("remk_water_today_ml") || "0", 10) || 0;
        if (l360 >0) {
          localStorage.setItem("remk_water_today_ml", String(Math.round(l360 * 1000)));
        } else if (mHub >0) {
          localStorage.setItem("remk_drank_liters_today", (mHub / 1000).toFixed(2));
        }
        var st360 = parseInt(localStorage.getItem("remk_daily_steps_count") || "0", 10) || 0;
        var stHub = parseInt(localStorage.getItem("remk_steps_today") || "0", 10) || 0;
        var bestSteps = Math.max(st360, stHub);
        if (bestSteps >0) {
          localStorage.setItem("remk_daily_steps_count", String(bestSteps));
          localStorage.setItem("remk_steps_today", String(bestSteps));
        }
      }
    } catch (e) {}
    _syncLock = false;
  }

  function broadcastTheme(theme, origin) {
    var isDark = theme !== "light";
    var mode = isDark ? "dark" : "light";
    var B = getBridge();
    if (B && typeof B.syncThemeAcrossApps === "function") {
      B.syncThemeAcrossApps(mode);
    }
    if (origin !== "hub") {
      var app = getApp();
      if (app && app.state && app.state.theme !== mode) {
        app.state.theme = mode;
        document.body.classList.toggle("remk-light", !isDark);
        if (B) B.saveState(app.state);
      }
    }
    // Live-update open iframes without reload
    if (origin !== "360") {
      var w360 = getFrameWindow("360");
      if (w360) {
        try {
          if (typeof w360.syncV345ThemeState === "function") w360.syncV345ThemeState();
          else {
            w360.document.documentElement.classList.toggle("remk-v34-dark-html", isDark);
            w360.document.documentElement.classList.toggle("remk-light-html", !isDark);
            w360.document.body.classList.toggle("remk-v34-dark", isDark);
            w360.document.body.classList.toggle("remk-light-mode", !isDark);
          }
        } catch (e) {}
      }
    }
    if (origin !== "study") {
      var wSt = getFrameWindow("study");
      if (wSt) {
        try {
          if (wSt.STATE && typeof wSt.STATE === "object") wSt.STATE.theme = mode;
          if (typeof wSt.applyTheme === "function") wSt.applyTheme();
          else wSt.document.body.classList.toggle("dark", isDark);
        } catch (e) {}
      }
    }
    if (bc) {
      try { bc.postMessage({ type: "THEME_CHANGED", theme: mode, origin: origin || "hub" }); } catch (e) {}
    }
  }

  function broadcastShopping(origin) {
    var app = getApp(), B = getBridge();
    if (!app || !app.state || !B) return;
    if (origin === "360") {
      var added = B.pullShoppingFrom360(app.state);
      if (added >0) {
        B.saveState(app.state);
        app.render();
      }
    } else if (origin === "hub") {
      B.pushShoppingTo360(app.state);
      var w360 = getFrameWindow("360");
      if (w360) {
        try {
          if (typeof w360.renderV345NutritionCleanPanel === "function" && w360.document.body.classList.contains("remk-v34-in-nutrition")) {
            w360.renderV345NutritionCleanPanel();
          }
        } catch (e) {}
      }
    }
    if (bc) {
      try { bc.postMessage({ type: "SHOPPING_UPDATED", origin: origin || "hub" }); } catch (e) {}
    }
  }

  // Called by iframe shims when localStorage changes inside 360° or Study
  function notifySubAppChange(source, key) {
    if (_syncLock || !key) return;
    var debKey = source + ":" + (key.indexOf("shop") >= 0 ? "shop" : (key.indexOf("theme") >= 0 ? "theme" : "meta"));
    clearTimeout(_debTimers[debKey]);
    _debTimers[debKey] = setTimeout(function () {
      var app = getApp(), B = getBridge();
      if (!app || !app.state) return;
      if (key === "remk_theme_mode") {
        var m = localStorage.getItem("remk_theme_mode");
        if (m === "light" || m === "dark") broadcastTheme(m, source);
        return;
      }
      if (key === "remk_study_v4_multi_state" || key.indexOf("remk_study_v43_") === 0) {
        var st = safeJson(localStorage.getItem(key), null);
        if (st && st.courseProgress) {
          var cid = st.activeCourseId || "";
          var cp = st.courseProgress[cid];
          if (cp && cp.cards) {
            var due = 0, now = Date.now();
            Object.keys(cp.cards).forEach(function (ck) {
              var c = cp.cards[ck];
              if (c && (!c.nextDue || c.nextDue <= now)) due++;
            });
            localStorage.setItem("remk_study_due_count", String(due));
          }
        }
        if (B && typeof B.isCloudConnected === "function" && B.isCloudConnected(app.state) && typeof B.scheduleCloudPush === "function") {
          B.scheduleCloudPush(app.state);
        }
        app.render();
        app.syncNativeWidgets();
        return;
      }
      if (key === "remk_v351_custom_shop_items" || key === "remk_v216_custom_shop_items") {
        broadcastShopping("360");
        app.syncNativeWidgets();
        return;
      }
      if (key === "remk_drank_liters_today" || key === "remk_daily_steps_count") {
        syncWaterAndSteps("360");
        app.render();
        app.syncNativeWidgets();
        return;
      }
      if (key.indexOf("remk_last_plan_meta") === 0 || key.indexOf("remk_v365_lvl_") === 0) {
        app.render();
        app.syncNativeWidgets();
      }
    }, 180);
  }

  // ---- 3. CROSS-APP NAVIGATION & WIDGET DEEP-LINKS ----
  function routeNativeWidget360(widgetMode, sportSubMode) {
    var app = getApp();
    if (!app) return;
    app._widgetNavigated = true;
    app.launchSubApp("360");
    var js =
      "window.__pendingNativeWidgetMode=" + JSON.stringify(String(widgetMode || "")) + ";" +
      "window.__pendingNativeSportMode=" + JSON.stringify(String(sportSubMode || "")) + ";" +
      "if(typeof window.launchFromNativeWidgetV266==='function'){window.launchFromNativeWidgetV266(" +
        JSON.stringify(String(widgetMode || "")) + "," + JSON.stringify(String(sportSubMode || "")) + ");}" +
      "else if(typeof window.launchFromNativeWidgetV247==='function'){window.launchFromNativeWidgetV247(" +
        JSON.stringify(String(widgetMode || "")) + "," + JSON.stringify(String(sportSubMode || "")) + ");}";
    dispatchFromNative("360", js, { autoLaunch: true });
    setTimeout(function () { dispatchFromNative("360", js); }, 420);
  }

  function routeNativeWidgetStudy() {
    var app = getApp();
    if (!app) return;
    app._widgetNavigated = true;
    app.launchSubApp("study");
    var js = "if(typeof window.onNativeWidgetStartDaily==='function'){window.onNativeWidgetStartDaily();}";
    dispatchFromNative("study", js, { autoLaunch: true });
    setTimeout(function () { dispatchFromNative("study", js); }, 450);
  }

  function flushAllSubAppsOnPause() {
    var w360 = getFrameWindow("360");
    if (w360) {
      try {
        if (typeof w360.flushRemkStateImmediateV280 === "function") w360.flushRemkStateImmediateV280();
        else if (typeof w360.saveFormState === "function") w360.saveFormState();
      } catch (e) {}
    }
    var app = getApp(), B = getBridge();
    if (app && app.state && B) {
      syncWaterAndSteps("360");
      B.saveState(app.state);
    }
  }

  // Listen to BroadcastChannel from sub-apps
  if (bc) {
    bc.onmessage = function (ev) {
      var d = ev && ev.data;
      if (!d || !d.type) return;
      if (d.type === "SUBAPP_KEY_CHANGED" && d.source && d.key) {
        notifySubAppChange(d.source, d.key);
      } else if (d.type === "OPEN_HUB_MODULE" && d.module) {
        var app = getApp();
        if (app) {
          if (app.activeSubApp) app.closeSubApp(false);
          if (d.module === "hub") app.closeModule(false);
          else app.openModule(d.module, d.sub);
        }
      } else if (d.type === "STUDY_XP_EARNED") {
        var appS = getApp();
        if (appS && typeof appS.awardStudyStarV443 === "function") {
          appS.awardStudyStarV443(d.stars || 1, d.title || "Study-Runde");
        }
      } else if (d.type === "REQUEST_PRO_PAYWALL" && d.featureKey) {
        var appP = getApp();
        if (appP && typeof appP.openPaywallSheet === "function") {
          if (appP.activeSubApp) appP.closeSubApp(false);
          appP.openPaywallSheet(d.featureKey);
        }
      }
    };
  }

  function broadcastActiveUser(member) {
    if (!member) return;
    var payload = {
      type: "ACTIVE_USER_CHANGED",
      id: member.id || "",
      name: member.name || "",
      role: member.role || "parent",
      teenMode: !!member.teenMode
    };
    if (bc) {
      try { bc.postMessage(payload); } catch (e) {}
    }
    var wSt = getFrameWindow("study");
    if (wSt && typeof wSt.onHubActiveUserChangedV443 === "function") {
      try { wSt.onHubActiveUserChangedV443(payload); } catch (e) {}
    }
    var w360 = getFrameWindow("360");
    if (w360 && typeof w360.onHubActiveUserChangedV443 === "function") {
      try { w360.onHubActiveUserChangedV443(payload); } catch (e) {}
    }
  }

  function broadcastStudyBackupRestored(memberId) {
    var payload = { type: "STUDY_BACKUP_RESTORED", memberId: memberId || "" };
    if (bc) {
      try { bc.postMessage(payload); } catch (e) {}
    }
    var wSt = getFrameWindow("study");
    if (wSt && typeof wSt.onHubStudyBackupRestoredV44310 === "function") {
      try { wSt.onHubStudyBackupRestoredV44310(payload); } catch (e) {}
    }
  }

  global.REMK_BUS = {
    version: "44.3.10",
    broadcastActiveUser: broadcastActiveUser,
    broadcastStudyBackupRestored: broadcastStudyBackupRestored,
    dispatchFromNative: dispatchFromNative,
    onFrameReady: onFrameReady,
    resetFrameReady: resetFrameReady,
    syncWaterAndSteps: syncWaterAndSteps,
    broadcastTheme: broadcastTheme,
    broadcastShopping: broadcastShopping,
    notifySubAppChange: notifySubAppChange,
    routeNativeWidget360: routeNativeWidget360,
    routeNativeWidgetStudy: routeNativeWidgetStudy,
    flushAllSubAppsOnPause: flushAllSubAppsOnPause
  };
})(window);
