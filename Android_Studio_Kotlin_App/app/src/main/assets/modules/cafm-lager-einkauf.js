/* ============================================================================
   RE:MK Modul: Einkauf & Vorrat v3.7 (Smart-Warenkorb, Preisbuch & Kassen-Check)
   - Selbstlernendes Preisbuch (state.priceBook) mit Angebots-Regel (promoLow)
   - 3-Zonen-Zeile (Links: Check · Mitte: Edit · Rechts: Daumen-Preis-Popup)
   - Sticky Live-Warenkorb + Monats-Budget-Balken (nur Eltern/Admin)
   - Markt-Filter, Laufweg-Gruppierung, einklappbarer "Im Wagen"-Bereich
   - "Nur bei Angebot"-Merkliste, 1-Tap-Stammartikel, Vorrat-Match & Wake Lock
   - 1-Screen-Kassen-Check mit optionalem Bon-Foto / KI-Scan & 1-Tap-Finanzbuchung
   ============================================================================ */
(function (global) {
  "use strict";

  var subView = "shop";     // shop | stock
  var locFilter = "all";
  var storeFilter = "all";
  var cartExpanded = false;
  var promoExpanded = true;

  var _storeListCache = [];
  var _locListCache = [];
  var _stapleCache = [];

  // Screen Wake Lock
  var _wakeLock = null;
  var _wakeActive = false;

  // Daumen-Mini-Popup temporärer Zustand
  var _qpState = { id: "", isPromo: false, priceMode: "unit" };

  // Kassen-Check temporärer Bon-Foto-Zustand
  var _checkoutState = { receiptDataUrl: "", scanning: false, aiNote: "" };

  var DEPT_WALK_ORDER = [
    "Obst & Gemüse", "Gemüse", "Backwaren", "Bäcker", "Kühlregal",
    "Fleisch & Fisch", "Fleisch", "Vorrat", "Trockenware", "TK",
    "Getränke", "Drogerie", "Haushalt", "RE:MK 360°", "Baumarkt", "Auto", "Allgemein"
  ];

  function mhdDays(iso) {
    if (!iso) return null;
    return Math.ceil((new Date(iso + "T00:00:00") - new Date()) / 86400000);
  }

  function fmtEur(v) {
    var n = parseFloat(v);
    if (isNaN(n)) return "0,00";
    return n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function isParentOrAdmin(app) {
    var u = app && app.getActiveUser ? app.getActiveUser() : null;
    return !!(u && (u.role === "admin" || u.role === "parent"));
  }

  function resolveItemMeta(state, item) {
    var B = global.REMK_BRIDGE;
    var parsed = B.parseAmountParts(item.amount);
    var qty = (typeof item.qty === "number" && item.qty > 0) ? item.qty : parsed.qty;
    var unit = item.unit || parsed.unit || "Stk";
    var pb = B.getPriceEntry(state, item.name);
    var priceMode = item.priceMode || (pb && pb.priceMode) || "unit";
    var basePrice = (pb && pb.basePrice > 0) ? pb.basePrice : null;
    var promoLow = (pb && pb.promoLow > 0) ? pb.promoLow : null;
    var estPrice = (item.estPrice !== null && typeof item.estPrice !== "undefined" && item.estPrice !== "" && parseFloat(item.estPrice) > 0)
      ? parseFloat(item.estPrice)
      : basePrice;
    var actualPrice = (item.actualPrice !== null && typeof item.actualPrice !== "undefined" && item.actualPrice !== "" && parseFloat(item.actualPrice) > 0)
      ? parseFloat(item.actualPrice)
      : null;
    var effectiveUnitPrice = actualPrice !== null ? actualPrice : estPrice;
    var mult = (priceMode === "total") ? 1 : qty;
    var lineTotal = effectiveUnitPrice !== null ? Math.round(effectiveUnitPrice * mult * 100) / 100 : null;
    var saving = 0;
    if (item.isPromo && actualPrice !== null && basePrice !== null && basePrice > actualPrice) {
      saving = Math.round((basePrice - actualPrice) * mult * 100) / 100;
    }
    var store = item.store || (pb && pb.lastStore) || (item.origin === "asset" ? "Baumarkt" : "Supermarkt");
    return {
      qty: qty,
      unit: unit,
      qtyText: B.formatAmountParts(qty, unit),
      store: store,
      priceMode: priceMode,
      basePrice: basePrice,
      promoLow: promoLow,
      estPrice: estPrice,
      actualPrice: actualPrice,
      effectiveUnitPrice: effectiveUnitPrice,
      lineTotal: lineTotal,
      hasPrice: lineTotal !== null,
      saving: saving
    };
  }

  var _nativePinActive = false;

  function releaseWakeLock(silent) {
    _wakeActive = false;
    if (_nativePinActive) {
      _nativePinActive = false;
      if (global.RemkAndroidBridge && typeof global.RemkAndroidBridge.unpinLockscreenFeature === "function") {
        try { global.RemkAndroidBridge.unpinLockscreenFeature(); } catch (e) {}
      }
    }
    if (_wakeLock) {
      try { _wakeLock.release(); } catch (e) {}
      _wakeLock = null;
    }
    if (!silent && global.REMK_APP && global.REMK_APP.activeModule === "lager") {
      global.REMK_APP.render();
    }
  }

  function toggleWakeLock() {
    var app = global.REMK_APP;
    if (_wakeActive) {
      releaseWakeLock(false);
      app.toast("🔓 Display-Sperre wieder normal");
      return;
    }
    // v42.1: In der nativen Android-App gezielt 45 Min. über Sperrbildschirm anheften (1-Tap-Pin)
    if (global.RemkAndroidBridge && typeof global.RemkAndroidBridge.pinLockscreenFeature === "function") {
      try {
        global.RemkAndroidBridge.pinLockscreenFeature("shopping", 45);
        _wakeActive = true;
        _nativePinActive = true;
        app.toast("📌 Einkauf 45 Min. auf Sperrbildschirm angeheftet");
        app.render();
        return;
      } catch (e) {}
    }
    if (!navigator.wakeLock || typeof navigator.wakeLock.request !== "function") {
      app.toast("Wake Lock wird von diesem Browser nicht unterstützt");
      return;
    }
    navigator.wakeLock.request("screen").then(function (sentinel) {
      _wakeLock = sentinel;
      _wakeActive = true;
      sentinel.addEventListener("release", function () {
        _wakeLock = null;
        _wakeActive = false;
        if (global.REMK_APP && global.REMK_APP.activeModule === "lager") global.REMK_APP.render();
      });
      app.toast("Display bleibt im Laden wach");
      app.render();
    }).catch(function () {
      _wakeActive = false;
      app.toast("Display-Wachhalten im aktuellen Modus nicht verfügbar");
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && _wakeActive && !_nativePinActive) releaseWakeLock(true);
    });
  }

  function renderPricePill(item, meta) {
    var cls = "price-pill";
    var label = "? €";
    if (item.isPromo && meta.lineTotal !== null) {
      cls += " promo";
      label = "🏷️ " + fmtEur(meta.lineTotal) + " €";
    } else if (meta.actualPrice !== null && meta.lineTotal !== null) {
      cls += " actual";
      label = fmtEur(meta.lineTotal) + " €";
    } else if (meta.estPrice !== null && meta.lineTotal !== null) {
      cls += " est";
      label = "~" + fmtEur(meta.lineTotal) + " €";
    } else {
      cls += " missing";
    }
    return '<button type="button" class="' + cls + '" onclick="event.stopPropagation();REMK_MOD_LAGER.openQuickPrice(\'' + item.id + '\')" title="Preis, Menge & Angebot">' + label + '</button>';
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var s = app.state;
    var isParent = isParentOrAdmin(app);
    var sync360 = !!(s.syncConfig && s.syncConfig.syncShoppingWith360);
    var allItems = Array.isArray(s.einkauf) ? s.einkauf : [];
    var activeItems = allItems.filter(function (x) { return x && !x.promoOnly; });
    var openCountTotal = activeItems.filter(function (x) { return !x.checked; }).length;

    var bar =
      '<div class="seg-tabs cols-2">' +
        '<button type="button" class="seg-tab ' + (subView === "shop" ? "active" : "") + '" onclick="REMK_MOD_LAGER.setSub(\'shop\')">Einkauf (' + openCountTotal + ')</button>' +
        '<button type="button" class="seg-tab ' + (subView === "stock" ? "active" : "") + '" onclick="REMK_MOD_LAGER.setSub(\'stock\')">Vorrat (' + (s.lager || []).length + ')</button>' +
      '</div>';

    if (subView === "shop") {
      // Markt-Filter dynamisch aufbauen (nur aktive Märkte + Kern-Märkte)
      var storeSet = {};
      var storeList = ["all"];
      activeItems.forEach(function (it) {
        var m = resolveItemMeta(s, it);
        if (m.store && !storeSet[m.store]) { storeSet[m.store] = true; storeList.push(m.store); }
      });
      ["Supermarkt", "Drogerie", "Baumarkt"].forEach(function (st) {
        if (!storeSet[st]) { storeSet[st] = true; storeList.push(st); }
      });
      if (storeFilter !== "all" && !storeSet[storeFilter]) storeFilter = "all";
      _storeListCache = storeList;

      // Gefilterte Artikel für Live-Warenkorb & Ansicht
      var filteredActive = activeItems.filter(function (it) {
        if (storeFilter === "all") return true;
        return resolveItemMeta(s, it).store === storeFilter;
      });
      var openItems = filteredActive.filter(function (x) { return !x.checked; });
      var cartItems = filteredActive.filter(function (x) { return x.checked; });
      var promoWatchItems = allItems.filter(function (x) {
        if (!x || !x.promoOnly) return false;
        if (storeFilter === "all") return true;
        return resolveItemMeta(s, x).store === storeFilter;
      });

      // Live-Summen berechnen
      var inCartTotal = 0, inCartSavings = 0, openTotal = 0, missingPrice = 0;
      cartItems.forEach(function (it) {
        var m = resolveItemMeta(s, it);
        if (m.hasPrice) inCartTotal += m.lineTotal;
        else missingPrice++;
        inCartSavings += m.saving;
      });
      openItems.forEach(function (it) {
        var m = resolveItemMeta(s, it);
        if (m.hasPrice) openTotal += m.lineTotal;
        else missingPrice++;
      });
      inCartTotal = Math.round(inCartTotal * 100) / 100;
      inCartSavings = Math.round(inCartSavings * 100) / 100;
      openTotal = Math.round(openTotal * 100) / 100;
      var forecastTotal = Math.round((inCartTotal + openTotal) * 100) / 100;

      // Budget-Balken (strikt nur Eltern/Admin + Finanzen aktiv)
      var budgetHtml = "";
      if (isParent && app.isModEnabled("finanzen") && global.REMK_MOD_FINANZEN && typeof global.REMK_MOD_FINANZEN.getCategoryBudgetStatus === "function") {
        var bSt = global.REMK_MOD_FINANZEN.getCategoryBudgetStatus(s, "Lebensmittel");
        if (bSt) {
          var projSpent = Math.round((bSt.spentEur + inCartTotal) * 100) / 100;
          var projPct = Math.max(0, Math.round((projSpent / Math.max(1, bSt.limitEur)) * 100));
          var barCls = projPct >= 100 ? "red" : (projPct >= 80 ? "amber" : "emerald");
          var restAfter = Math.round((bSt.limitEur - projSpent) * 100) / 100;
          budgetHtml =
            '<div class="shop-budget-wrap">' +
              '<div class="shop-budget-head">' +
                '<span>Monatsbudget Lebensmittel</span>' +
                '<span><strong>' + fmtEur(projSpent) + ' €</strong> / ' + fmtEur(bSt.limitEur) + ' € · ' +
                  (restAfter >= 0 ? (fmtEur(restAfter) + ' € frei') : ('+' + fmtEur(Math.abs(restAfter)) + ' € drüber')) +
                '</span>' +
              '</div>' +
              '<div class="prog-track" style="height:5px;"><div class="prog-fill ' + barCls + '" style="width:' + Math.min(100, projPct) + '%;"></div></div>' +
            '</div>';
        }
      }

      var stickyBar =
        '<div class="shop-sticky-bar">' +
          '<div class="shop-kpi-row">' +
            '<div class="shop-kpi">' +
              '<span class="shop-kpi-lbl">Im Wagen (' + cartItems.length + ')</span>' +
              '<span class="shop-kpi-val cart">' + fmtEur(inCartTotal) + ' €' +
                (inCartSavings > 0 ? ' <span class="shop-save-pill">−' + fmtEur(inCartSavings) + ' €</span>' : '') +
              '</span>' +
            '</div>' +
            '<div class="shop-kpi right">' +
              '<span class="shop-kpi-lbl">Prognose' + (storeFilter !== "all" ? ' · ' + esc(storeFilter) : '') + '</span>' +
              '<span class="shop-kpi-val">~' + fmtEur(forecastTotal) + ' €</span>' +
            '</div>' +
          '</div>' +
          '<div class="shop-kpi-sub">' +
            '<span>Restliste: + ~' + fmtEur(openTotal) + ' €</span>' +
            (missingPrice > 0 ? '<span class="shop-missing-hint">+' + missingPrice + ' ohne Preis</span>' : '<span>Alle Artikel bepreist</span>') +
          '</div>' +
          budgetHtml +
        '</div>';

      // Markt-Filter Pills (Index-basiert, 100% apostroph-sicher)
      var storeBar = '<div class="h-strip" style="margin-bottom:8px;">' + storeList.map(function (st, idx) {
        return '<button type="button" class="pill-btn ' + (storeFilter === st ? "active" : "") + '" onclick="REMK_MOD_LAGER.setStoreIdx(' + idx + ')">' + (st === "all" ? "Alle Märkte" : esc(st)) + '</button>';
      }).join("") + '</div>';

      // Utility-Zeile: 360°-Sync + Display wach halten
      var utilLine =
        '<div class="shop-util-row">' +
          (app.isModEnabled("remk360")
            ? '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.syncNow360()">' +
                '<span class="dot" style="background:' + (sync360 ? "var(--emerald)" : "var(--text-muted)") + ';"></span> 360° Sync' +
              '</button>'
            : '<span></span>') +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<button type="button" class="pill-btn active" onclick="REMK_MOD_LAGER.openBarcodeScanner()">📷 Scan</button>' +
            '<button type="button" class="pill-btn wake-pill ' + (_wakeActive ? "active" : "") + '" onclick="REMK_MOD_LAGER.toggleWakeLock()">📌 ' + (_wakeActive ? "Pin: AN" : "Pin") + '</button>' +
          '</div>' +
        '</div>';

      // Laufweg-Gruppierung der offenen Artikel
      var groups = {};
      var groupKeys = [];
      openItems.forEach(function (item) {
        var g = (item.dept || "Allgemein").trim() || "Allgemein";
        if (!groups[g]) { groups[g] = []; groupKeys.push(g); }
        groups[g].push(item);
      });
      groupKeys.sort(function (a, b) {
        var ia = DEPT_WALK_ORDER.indexOf(a);
        var ib = DEPT_WALK_ORDER.indexOf(b);
        if (ia < 0 && ib < 0) return a.localeCompare(b, "de");
        if (ia < 0) return 1;
        if (ib < 0) return -1;
        return ia - ib;
      });

      var groupedHtml = groupKeys.length
        ? groupKeys.map(function (g) {
            var rows = groups[g].map(function (item) {
              var m = resolveItemMeta(s, item);
              var stockHit = B.findStockMatch(s, item.name);
              var originTxt = item.origin === "360" ? "RE:MK 360°"
                : (item.origin === "min_stock" ? "Knapp im Vorrat"
                : (item.origin === "asset" ? "Ersatzteil" : (item.targetLocation || "Vorrat")));
              var subParts = [m.qtyText];
              if (storeFilter === "all" && m.store) subParts.push(m.store);
              subParts.push(originTxt);
              var stockBadge = stockHit
                ? ' <span class="stock-hint-badge">Im Vorrat: ' + esc(String(stockHit.qty)) + ' ' + esc(stockHit.unit || "") + '</span>'
                : '';

              return (
                '<div class="calm-row shop-3zone" onclick="REMK_MOD_LAGER.openShopEdit(\'' + item.id + '\')">' +
                  '<button type="button" class="check-btn" onclick="event.stopPropagation();REMK_MOD_LAGER.toggleShop(\'' + item.id + '\')" aria-label="In den Wagen"></button>' +
                  '<div class="row-body">' +
                    '<div class="row-title">' + esc(item.name) + '</div>' +
                    '<div class="row-sub">' + esc(subParts.join(" · ")) + stockBadge + '</div>' +
                  '</div>' +
                  '<div class="row-right">' + renderPricePill(item, m) + '</div>' +
                '</div>'
              );
            }).join("");
            return '<div class="sec-head"><span class="sec-title">' + esc(g) + '</span><span class="sec-meta">' + groups[g].length + '</span></div><div class="calm-card">' + rows + '</div>';
          }).join("")
        : '<div class="calm-card"><div class="empty-state">' + (cartItems.length ? 'Alles im Wagen! Unten an der Kasse abschließen.' : 'Einkaufsliste ist leer.') + '</div></div>';

      // Einklappbarer "Im Wagen"-Bereich
      var cartSection = "";
      if (cartItems.length > 0) {
        var showCartBody = cartExpanded || openItems.length === 0;
        var cartRows = showCartBody
          ? cartItems.map(function (item) {
              var m = resolveItemMeta(s, item);
              return (
                '<div class="calm-row done shop-3zone" onclick="REMK_MOD_LAGER.openShopEdit(\'' + item.id + '\')">' +
                  '<button type="button" class="check-btn done" onclick="event.stopPropagation();REMK_MOD_LAGER.toggleShop(\'' + item.id + '\')" aria-label="Aus Wagen nehmen">✓</button>' +
                  '<div class="row-body">' +
                    '<div class="row-title">' + esc(item.name) + '</div>' +
                    '<div class="row-sub">' + esc(m.qtyText) + (m.store ? ' · ' + esc(m.store) : '') + '</div>' +
                  '</div>' +
                  '<div class="row-right">' + renderPricePill(item, m) + '</div>' +
                '</div>'
              );
            }).join("")
          : "";
        cartSection =
          '<div class="calm-card" style="margin-top:12px;">' +
            '<div class="cart-collapse-head" onclick="REMK_MOD_LAGER.toggleCartSection()">' +
              '<span><strong>Im Wagen (' + cartItems.length + ')</strong> · ' + fmtEur(inCartTotal) + ' €</span>' +
              '<span class="tag emerald">' + (showCartBody ? "Einklappen ▴" : "Anzeigen ▾") + '</span>' +
            '</div>' +
            cartRows +
          '</div>';
      }

      // "Nur bei Angebot"-Merkblock ganz unten (zählt NICHT ins Budget)
      var promoSection = "";
      if (promoWatchItems.length > 0) {
        var promoRows = promoExpanded
          ? promoWatchItems.map(function (item) {
              var m = resolveItemMeta(s, item);
              var refParts = [];
              if (m.basePrice !== null) refParts.push("Normal: " + fmtEur(m.basePrice) + " €");
              if (m.promoLow !== null) refParts.push("Bestpreis: " + fmtEur(m.promoLow) + " €");
              if (!refParts.length) refParts.push("Noch kein Richtpreis");
              return (
                '<div class="calm-row" onclick="REMK_MOD_LAGER.openShopEdit(\'' + item.id + '\')">' +
                  '<div class="row-body">' +
                    '<div class="row-title">🏷️ ' + esc(item.name) + '</div>' +
                    '<div class="row-sub">' + esc(refParts.join(" · ")) + '</div>' +
                  '</div>' +
                  '<div class="row-right">' +
                    '<button type="button" class="btn sm cyan" onclick="event.stopPropagation();REMK_MOD_LAGER.activatePromoWatch(\'' + item.id + '\')">+ In Liste</button>' +
                  '</div>' +
                '</div>'
              );
            }).join("")
          : "";
        promoSection =
          '<div class="calm-card promo-watch-card" style="margin-top:12px;">' +
            '<div class="cart-collapse-head" onclick="REMK_MOD_LAGER.togglePromoSection()">' +
              '<span><strong>Nur bei Angebot merken (' + promoWatchItems.length + ')</strong></span>' +
              '<span class="tag amber">' + (promoExpanded ? "Ausblenden ▴" : "Zeigen ▾") + '</span>' +
            '</div>' +
            promoRows +
          '</div>';
      }

      var totalCheckedAll = activeItems.filter(function (x) { return x.checked; }).length;
      var cta =
        '<div class="mod-bottom-cta">' +
          (totalCheckedAll > 0
            ? '<button type="button" class="cta-orange-full" onclick="REMK_MOD_LAGER.finishShopping()">Kassen-Check · ' + totalCheckedAll + ' Art. (' + fmtEur(inCartTotal) + ' €)</button>'
            : '<button type="button" class="cta-orange-full" onclick="REMK_MOD_LAGER.openShopEdit()">+ Artikel auf Einkaufsliste</button>') +
        '</div>';

      return bar + stickyBar + storeBar + utilLine + groupedHtml + cartSection + promoSection + cta;
    }

    // VORRAT-TAB
    var locs = ["all"].concat(B.getTerms(s, "stockLoc"));
    _locListCache = locs;
    if (locFilter !== "all" && locs.indexOf(locFilter) < 0) locFilter = "all";
    var locBar = '<div class="h-strip">' + locs.map(function (l, idx) {
      return '<button type="button" class="pill-btn ' + (locFilter === l ? "active" : "") + '" onclick="REMK_MOD_LAGER.setLocIdx(' + idx + ')">' + (l === "all" ? "Alle Orte" : esc(l)) + '</button>';
    }).join("") + '</div>';

    var list = (s.lager || []).filter(function (i) { return locFilter === "all" || i.location === locFilter; });
    var sRows = list.length
      ? list.map(function (i) {
          var low = i.minQty > 0 && i.qty < i.minQty;
          var md = mhdDays(i.mhd);
          var badge = low ? '<span class="tag amber">Knapp</span>' : (md !== null && md <= 5 ? '<span class="tag red">MHD ' + Math.max(0, md) + ' T.</span>' : '');
          return (
            '<div class="calm-row" onclick="REMK_MOD_LAGER.openStockEdit(\'' + i.id + '\')">' +
              '<div class="row-body">' +
                '<div class="row-title">' + esc(i.name) + '</div>' +
                '<div class="row-sub">' + esc(i.location) + (i.minQty > 0 ? ' · Min: ' + i.minQty : '') + (i.autoRelist ? ' · Auto-Liste' : '') + '</div>' +
              '</div>' +
              '<div class="row-right">' +
                badge +
                '<button type="button" class="btn sm" onclick="event.stopPropagation();REMK_MOD_LAGER.changeQty(\'' + i.id + '\',-1)">−</button>' +
                '<span style="min-width:42px;text-align:center;">' + i.qty + ' ' + esc(i.unit) + '</span>' +
                '<button type="button" class="btn sm" onclick="event.stopPropagation();REMK_MOD_LAGER.changeQty(\'' + i.id + '\',1)">+</button>' +
              '</div>' +
            '</div>'
          );
        }).join("")
      : '<div class="empty-state">Kein Vorrat in diesem Ort.</div>';

    var stockCta = '<div class="mod-bottom-cta"><button type="button" class="cta-orange-full" onclick="REMK_MOD_LAGER.openStockEdit()">+ Vorrats-Artikel anlegen</button></div>';
    return bar + locBar + '<div class="calm-card">' + sRows + '</div>' + stockCta;
  }

  function toggleShop(id) {
    var app = global.REMK_APP;
    var it = (app.state.einkauf || []).find(function (x) { return x.id === id; });
    if (it) {
      it.checked = !it.checked;
      it._localTouchAt = Date.now();
      if (it.checked) it.promoOnly = false;
      if (global.REMK_BRIDGE && typeof global.REMK_BRIDGE.sbToggleShoppingItem === "function") {
        global.REMK_BRIDGE.sbToggleShoppingItem(app.state, it);
      }
    }
    app.commit();
  }

  function activatePromoWatch(id) {
    var app = global.REMK_APP;
    var it = (app.state.einkauf || []).find(function (x) { return x.id === id; });
    if (!it) return;
    it.promoOnly = false;
    it.isPromo = true;
    app.commit(it.name + " als Angebot aktiv");
    openQuickPrice(id);
  }

  // =========================================================================
  // DAUMEN-MINI-POPUP (Preis, +/- Menge, 1-Tap Angebot)
  // =========================================================================
  function openQuickPrice(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var it = (app.state.einkauf || []).find(function (x) { return x.id === id; });
    if (!it) return;
    var m = resolveItemMeta(app.state, it);
    _qpState = { id: id, isPromo: !!it.isPromo, priceMode: m.priceMode || "unit" };

    var refText = [];
    if (m.basePrice !== null) refText.push("Normal: " + fmtEur(m.basePrice) + " €");
    if (m.promoLow !== null) refText.push("Bestpreis: " + fmtEur(m.promoLow) + " €");
    var refLine = refText.length ? refText.join(" · ") : "Noch kein Richtpreis gespeichert";
    var preVal = m.effectiveUnitPrice !== null ? m.effectiveUnitPrice.toFixed(2) : "";

    var body =
      '<div class="qp-ref-bar">' +
        '<span>' + esc(it.name) + '</span>' +
        '<span class="qp-ref-sub">' + esc(refLine) + '</span>' +
      '</div>' +
      '<div class="f-grid" style="align-items:end;">' +
        '<div class="field">' +
          '<label id="qp_price_lbl">' + (_qpState.priceMode === "total" ? "Gesamtpreis (€)" : "Stückpreis (€)") + '</label>' +
          '<input type="number" step="0.01" inputmode="decimal" class="input" id="f_qp_p" value="' + esc(preVal) + '" placeholder="z. B. 1.49">' +
        '</div>' +
        '<div class="field">' +
          '<label>Menge (' + esc(m.unit) + ')</label>' +
          '<div class="qty-stepper">' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepQuickQty(-1)">−</button>' +
            '<input type="number" step="0.5" inputmode="decimal" class="input" id="f_qp_q" value="' + m.qty + '" style="text-align:center;padding:8px 4px;">' +
            '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepQuickQty(1)">+</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="qp-chip-row">' +
        '<button type="button" id="f_qp_promo_btn" class="pill-btn ' + (_qpState.isPromo ? "active" : "") + '" onclick="REMK_MOD_LAGER.toggleQuickPromo()">🏷️ Angebot</button>' +
        '<button type="button" id="f_qp_mode_btn" class="pill-btn" onclick="REMK_MOD_LAGER.toggleQuickMode()">' + (_qpState.priceMode === "total" ? "Modus: Gesamtpreis" : "Modus: Pro Stück") + '</button>' +
      '</div>' +
      '<div id="f_qp_hint" style="font-size:0.74rem;color:var(--text-muted);margin:6px 0 12px;">' +
        (_qpState.isPromo ? "Angebots-Schutz aktiv: Normalpreis bleibt unberührt, Bestpreis wird gemerkt." : "Neuer Normalpreis wird beim Abschluss automatisch fürs nächste Mal gelernt.") +
      '</div>' +
      '<div class="action-bar">' +
        '<button type="button" class="btn" onclick="REMK_APP.closeSheet(true)">Abbrechen</button>' +
        '<div class="action-bar-right">' +
          '<button type="button" class="btn" onclick="REMK_MOD_LAGER.saveQuickPrice(\'' + id + '\',false)">Speichern</button>' +
          (!it.checked ? '<button type="button" class="btn primary" onclick="REMK_MOD_LAGER.saveQuickPrice(\'' + id + '\',true)">✓ In Wagen</button>' : '') +
        '</div>' +
      '</div>';

    app.openSheet("Schnellpreis & Menge", body, { lockBackdrop: true, confirmDirty: false });
  }

  function stepQuickQty(delta) {
    var el = document.getElementById("f_qp_q");
    if (!el) return;
    var cur = parseFloat(String(el.value).replace(",", ".")) || 1;
    var step = (cur < 1 || delta < 0 && cur <= 1) ? 0.5 : 1;
    var next = Math.max(0.5, Math.round((cur + (delta > 0 ? step : -step)) * 100) / 100);
    el.value = next;
  }

  function toggleQuickPromo() {
    _qpState.isPromo = !_qpState.isPromo;
    var btn = document.getElementById("f_qp_promo_btn");
    var hint = document.getElementById("f_qp_hint");
    if (btn) btn.classList.toggle("active", _qpState.isPromo);
    if (hint) {
      hint.textContent = _qpState.isPromo
        ? "Angebots-Schutz aktiv: Normalpreis bleibt unberührt, Bestpreis wird gemerkt."
        : "Neuer Normalpreis wird beim Abschluss automatisch fürs nächste Mal gelernt.";
    }
  }

  function toggleQuickMode() {
    _qpState.priceMode = _qpState.priceMode === "total" ? "unit" : "total";
    var btn = document.getElementById("f_qp_mode_btn");
    var lbl = document.getElementById("qp_price_lbl");
    if (btn) btn.textContent = _qpState.priceMode === "total" ? "Modus: Gesamtpreis" : "Modus: Pro Stück";
    if (lbl) lbl.textContent = _qpState.priceMode === "total" ? "Gesamtpreis (€)" : "Stückpreis (€)";
  }

  function saveQuickPrice(id, checkAndMove) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var it = (app.state.einkauf || []).find(function (x) { return x.id === id; });
    if (!it) { app.closeSheet(true); return; }
    var pRaw = (document.getElementById("f_qp_p").value || "").replace(",", ".").trim();
    var qRaw = (document.getElementById("f_qp_q").value || "").replace(",", ".").trim();
    var qty = parseFloat(qRaw);
    if (isNaN(qty) || qty <= 0) qty = 1;
    var m = resolveItemMeta(app.state, it);
    it.qty = Math.round(qty * 100) / 100;
    it.unit = m.unit;
    it.amount = B.formatAmountParts(it.qty, it.unit);
    it.priceMode = _qpState.priceMode;
    it.isPromo = !!_qpState.isPromo;

    if (pRaw !== "") {
      var pVal = parseFloat(pRaw);
      if (!isNaN(pVal) && pVal > 0) {
        it.actualPrice = Math.round(pVal * 100) / 100;
        if (!it.isPromo) it.estPrice = it.actualPrice;
        B.updatePriceBook(app.state, it.name, {
        ean: it.ean || "",
          price: it.actualPrice,
          isPromo: it.isPromo,
          priceMode: it.priceMode,
          unit: it.unit,
          store: it.store || m.store,
          dept: it.dept,
          targetLocation: it.targetLocation,
          incCount: false
        });
      }
    }
    if (checkAndMove) {
      it.checked = true;
      it.promoOnly = false;
    }
    app.closeSheet(true);
    app.commit(checkAndMove ? "In den Wagen gelegt" : "Preis aktualisiert");
  }

  // =========================================================================
  // 1-SCREEN-KASSEN-CHECK (inkl. Bon-Foto / optionalem KI-Scan & Finanz-Brücke)
  // =========================================================================
  function finishShopping() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var done = (app.state.einkauf || []).filter(function (x) { return x && !x.promoOnly && x.checked; });
    if (!done.length) return;

    _checkoutState = { receiptDataUrl: "", scanning: false, aiNote: "" };

    var total = 0, savings = 0, storeCounts = {};
    done.forEach(function (it) {
      var m = resolveItemMeta(app.state, it);
      if (m.hasPrice) total += m.lineTotal;
      savings += m.saving;
      if (m.store) storeCounts[m.store] = (storeCounts[m.store] || 0) + 1;
    });
    total = Math.round(total * 100) / 100;
    savings = Math.round(savings * 100) / 100;

    var dominantStore = storeFilter !== "all" ? storeFilter : "Supermarkt";
    if (storeFilter === "all") {
      var bestCnt = 0;
      Object.keys(storeCounts).forEach(function (k) {
        if (storeCounts[k] > bestCnt) { bestCnt = storeCounts[k]; dominantStore = k; }
      });
    }

    var isParent = isParentOrAdmin(app);
    var canFinance = isParent && app.isModEnabled("finanzen");

    var body =
      '<div class="qp-ref-bar" style="margin-bottom:12px;">' +
        '<span><strong>' + done.length + ' Artikel</strong> im Wagen</span>' +
        '<span class="qp-ref-sub">' + (total > 0 ? ("Warenkorb: " + fmtEur(total) + " €") : "Ohne Einzelpreise — Endbetrag frei eintippbar") +
          (savings > 0 ? (" · −" + fmtEur(savings) + " € gespart") : "") +
        '</span>' +
      '</div>' +
      (canFinance
        ? '<div class="f-grid">' +
            '<div class="field"><label>Endbetrag Kassenbon (€)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_chk_eur" value="' + (total > 0 ? total.toFixed(2) : "") + '" placeholder="z. B. 64.50"></div>' +
            '<div class="field"><label>Datum</label><input type="date" class="input" id="f_chk_date" value="' + esc(B.todayIso(0)) + '"></div>' +
          '</div>'
        : '') +
      '<div class="field"><label>Markt</label>' + B.renderTermPicker(app.state, "shopStore", "f_chk_store", dominantStore, "Markt wählen oder neu tippen…") + '</div>' +
      (canFinance
        ? '<div class="field">' +
            '<label>Kassenbon-Foto / KI-Scan (optional)</label>' +
            '<input type="file" id="f_chk_bon_file" accept="image/*" style="display:none;" onchange="REMK_MOD_LAGER.onReceiptPicked(this)">' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="btn sm cyan" onclick="document.getElementById(\'f_chk_bon_file\').click()">📷 Bon fotografieren / scannen</button>' +
              '<span id="f_chk_bon_status" style="font-size:0.75rem;color:var(--text-muted);">Speichert Foto offline an der Buchung</span>' +
            '</div>' +
            '<div id="f_chk_bon_prev" style="margin-top:8px;"></div>' +
          '</div>'
        : '') +
      '<div class="calm-card" style="padding:10px 12px;margin-bottom:12px;">' +
        '<label class="chk-line"><input type="checkbox" id="f_chk_stock" checked> <span><strong>' + done.length + ' Artikel</strong> ins Vorratslager buchen</span></label>' +
        (canFinance
          ? '<label class="chk-line" style="margin-top:8px;"><input type="checkbox" id="f_chk_fin" checked> <span>Als Ausgabe in <strong>Finanzen</strong> buchen (Lebensmittel)</span></label>'
          : '') +
      '</div>' +
      '<div class="action-bar">' +
        '<button type="button" class="btn" onclick="REMK_APP.closeSheet(true)">Abbrechen</button>' +
        '<button type="button" class="btn primary" onclick="REMK_MOD_LAGER.confirmCheckout()">Abschließen & buchen</button>' +
      '</div>';

    app.openSheet("Kassen-Check", body, { lockBackdrop: true, confirmDirty: false });
  }

  function onReceiptPicked(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var f = inp && inp.files && inp.files[0];
    if (!f) return;
    var stEl = document.getElementById("f_chk_bon_status");
    var pvEl = document.getElementById("f_chk_bon_prev");
    if (stEl) stEl.textContent = "Komprimiere Bon-Foto…";
    B.compressImageAsync(f, 1400, 0.78).then(function (dataUrl) {
      _checkoutState.receiptDataUrl = dataUrl;
      if (pvEl) {
        pvEl.innerHTML = '<img src="' + dataUrl + '" alt="Bon-Vorschau" style="max-height:110px;border-radius:10px;border:1px solid var(--border);" />';
      }
      if (app.state.syncConfig && app.state.syncConfig.apiUrl) {
        if (stEl) stEl.textContent = "KI liest Markt & Endbetrag aus…";
        B.analyzeCafmPhoto(app.state, dataUrl, "receipt").then(function (res) {
          var st2 = document.getElementById("f_chk_bon_status");
          if (res && res.ok) {
            if (res.totalEur > 0 && document.getElementById("f_chk_eur")) {
              document.getElementById("f_chk_eur").value = Number(res.totalEur).toFixed(2);
            }
            if (res.store && document.getElementById("f_chk_store")) {
              document.getElementById("f_chk_store").value = res.store;
            }
            if (res.date && document.getElementById("f_chk_date")) {
              document.getElementById("f_chk_date").value = res.date;
            }
            if (st2) st2.textContent = "KI-Bon erkannt" + (res.pfandEur ? (" (inkl. Pfand " + fmtEur(res.pfandEur) + " €)") : "") + " · Bitte kurz prüfen";
          } else {
            if (st2) st2.textContent = "Bon-Foto gespeichert (Offline / manueller Betrag)";
          }
        });
      } else {
        if (stEl) stEl.textContent = "Bon-Foto offline bereit (wird an Buchung gehängt)";
      }
    }).catch(function () {
      if (stEl) stEl.textContent = "Foto konnte nicht gelesen werden";
    });
  }

  function confirmCheckout() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var done = (app.state.einkauf || []).filter(function (x) { return x && !x.promoOnly && x.checked; });
    if (!done.length) { app.closeSheet(true); return; }

    var storeInp = document.getElementById("f_chk_store");
    var storeVal = B.learnTerm(app.state, "shopStore", storeInp ? storeInp.value : "") || "Supermarkt";
    var doStock = !document.getElementById("f_chk_stock") || document.getElementById("f_chk_stock").checked;
    var finCb = document.getElementById("f_chk_fin");
    var doFin = !!(finCb && finCb.checked && isParentOrAdmin(app) && app.isModEnabled("finanzen"));

    // 1. Preisbuch lernen + ins Lager buchen
    done.forEach(function (sh) {
      var m = resolveItemMeta(app.state, sh);
      B.updatePriceBook(app.state, sh.name, {
        price: sh.actualPrice !== null && sh.actualPrice > 0 ? sh.actualPrice : (m.basePrice ? null : sh.estPrice),
        isPromo: !!sh.isPromo,
        priceMode: m.priceMode,
        unit: m.unit,
        store: storeVal,
        dept: sh.dept || "Vorrat",
        targetLocation: sh.targetLocation || "Vorrat",
        incCount: true
      });
      if (doStock) {
        var ex = (app.state.lager || []).find(function (l) { return B.normPriceKey(l.name) === B.normPriceKey(sh.name); });
        if (ex) {
          ex.qty = Math.round(((parseFloat(ex.qty) || 0) + m.qty) * 10) / 10;
        } else {
          app.state.lager.unshift({
            id: B.uid("st"),
            name: sh.name,
            location: sh.targetLocation || "Vorrat",
            qty: m.qty,
            unit: m.unit || "Stk",
            minQty: 0,
            mhd: "",
            dept: sh.dept || "Vorrat",
            autoRelist: true
          });
        }
      }
    });

    // 2. Optional in Finanzen buchen (inkl. Bon-Foto in IndexedDB)
    var bookedFin = false;
    if (doFin && app.state.finanzen) {
      var eurEl = document.getElementById("f_chk_eur");
      var dtEl = document.getElementById("f_chk_date");
      var eur = eurEl ? parseFloat(String(eurEl.value).replace(",", ".")) : 0;
      if (!isNaN(eur) && eur > 0) {
        var mediaId = "";
        if (_checkoutState.receiptDataUrl) {
          mediaId = B.uid("bon");
          B.saveMedia(mediaId, _checkoutState.receiptDataUrl);
        }
        app.state.finanzen.ausgaben = app.state.finanzen.ausgaben || [];
        app.state.finanzen.ausgaben.unshift({
          id: B.uid("exp"),
          title: "Einkauf " + storeVal + " (" + done.length + " Art.)",
          amount: Math.round(eur * 100) / 100,
          date: (dtEl && dtEl.value) ? dtEl.value : B.todayIso(0),
          category: "Lebensmittel",
          assetId: "",
          receiptMediaId: mediaId,
          visibility: "parents"
        });
        bookedFin = true;
      }
    }

    // 3. Abgehakte Artikel aus Liste entfernen
    app.state.einkauf = (app.state.einkauf || []).filter(function (x) { return !(x && !x.promoOnly && x.checked); });
    _checkoutState = { receiptDataUrl: "", scanning: false, aiNote: "" };
    B.pushShoppingTo360(app.state);
    app.closeSheet(true);

    var msgParts = [];
    if (doStock) msgParts.push(done.length + " ins Lager");
    if (bookedFin) msgParts.push("in Finanzen gebucht");
    app.commit(msgParts.length ? ("Einkauf fertig: " + msgParts.join(" · ")) : "Einkauf abgeschlossen");
  }

  // Legacy-Alias erhalten (falls irgendwo referenziert)
  function bookShopBudget() { confirmCheckout(); }

  // =========================================================================
  // VORRAT +/- & AUTO-RELIST INKL. RICHTPREIS
  // =========================================================================
  function changeQty(id, delta) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var it = (app.state.lager || []).find(function (x) { return x.id === id; });
    if (!it) return;
    it.qty = Math.max(0, Math.round((it.qty + delta) * 10) / 10);
    if (it.autoRelist && it.minQty > 0 && it.qty < it.minQty) {
      var exists = (app.state.einkauf || []).find(function (s) { return !s.promoOnly && B.normPriceKey(s.name) === B.normPriceKey(it.name); });
      if (!exists) {
        var pb = B.getPriceEntry(app.state, it.name);
        var relistQty = Math.max(1, it.minQty);
        var unit = it.unit || (pb && pb.unit) || "Stk";
        app.state.einkauf.unshift({
          id: B.uid("sh"),
          name: it.name,
          amount: B.formatAmountParts(relistQty, unit),
          qty: relistQty,
          unit: unit,
          store: (pb && pb.lastStore) || "Supermarkt",
          dept: it.dept || (pb && pb.lastDept) || "Vorrat",
          estPrice: (pb && pb.basePrice > 0) ? pb.basePrice : null,
          actualPrice: null,
          isPromo: false,
          priceMode: (pb && pb.priceMode) || "unit",
          promoOnly: false,
          checked: false,
          origin: "min_stock",
          targetLocation: it.location || "Vorrat"
        });
        app.toast(it.name + " automatisch auf Einkaufsliste");
      }
    }
    app.commit();
  }

  // =========================================================================
  // ARTIKEL ANLEGEN / BEARBEITEN + 1-TAP-STAMMARTIKEL ("Oft gekauft")
  // =========================================================================
  function getTopStaples(state) {
    var B = global.REMK_BRIDGE;
    var pb = (state && state.priceBook) || {};
    var openKeys = {};
    (state.einkauf || []).forEach(function (x) {
      if (x && !x.checked && !x.promoOnly) openKeys[B.normPriceKey(x.name)] = true;
    });
    return Object.keys(pb).map(function (k) { return pb[k]; }).filter(function (e) {
      return e && e.name && !openKeys[B.normPriceKey(e.name)];
    }).sort(function (a, b) {
      return (b.count || 0) - (a.count || 0);
    }).slice(0, 10);
  }

  function quickAddStaple(idx) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var st = _stapleCache[idx];
    if (!st) return;
    var unit = st.unit || "Stk";
    app.state.einkauf.unshift({
      id: B.uid("sh"),
      name: st.name,
      amount: B.formatAmountParts(1, unit),
      qty: 1,
      unit: unit,
      store: st.lastStore || "Supermarkt",
      dept: st.lastDept || "Vorrat",
      estPrice: st.basePrice > 0 ? st.basePrice : null,
      actualPrice: null,
      isPromo: false,
      priceMode: st.priceMode || "unit",
      promoOnly: false,
      checked: false,
      origin: "hub",
      targetLocation: st.lastLoc || "Vorrat"
    });
    B.pushShoppingTo360(app.state);
    app.commit(st.name + " hinzugefügt");
    openShopEdit(null, true);
  }

  function onShopNameBlur() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var nEl = document.getElementById("f_sh_n");
    if (!nEl) return;
    var pb = B.getPriceEntry(app.state, nEl.value);
    if (!pb) return;
    var pEl = document.getElementById("f_sh_p");
    if (pEl && !pEl.value && pb.basePrice > 0) pEl.value = pb.basePrice.toFixed(2);
    var uEl = document.getElementById("f_sh_u");
    if (uEl && (!uEl.value || uEl.value === "Stk") && pb.unit) uEl.value = pb.unit;
    var sEl = document.getElementById("f_sh_s");
    if (sEl && pb.lastStore) sEl.value = pb.lastStore;
    var dEl = document.getElementById("f_sh_d");
    if (dEl && pb.lastDept) dEl.value = pb.lastDept;
    var lEl = document.getElementById("f_sh_l");
    if (lEl && pb.lastLoc) lEl.value = pb.lastLoc;
  }

  function openShopEdit(editId, replaceSheet) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var it = editId ? (app.state.einkauf || []).find(function (x) { return x.id === editId; }) : null;
    var m = it ? resolveItemMeta(app.state, it) : null;

    var staplesHtml = "";
    if (!it) {
      var staples = getTopStaples(app.state);
      _stapleCache = staples;
      if (staples.length) {
        staplesHtml =
          '<div class="field">' +
            '<label>Oft gekauft (1-Tap hinzufügen)</label>' +
            '<div class="quick-staples-wrap">' +
              staples.map(function (st, idx) {
                var pTxt = st.basePrice > 0 ? (' · ~' + fmtEur(st.basePrice) + ' €') : '';
                return '<button type="button" class="staple-chip" onclick="REMK_MOD_LAGER.quickAddStaple(' + idx + ')">+ ' + esc(st.name) + '<span class="staple-price">' + pTxt + '</span></button>';
              }).join("") +
            '</div>' +
          '</div>';
      }
    }

    var defStore = it ? m.store : (storeFilter !== "all" ? storeFilter : "Supermarkt");
    var prePrice = it ? (m.actualPrice !== null ? m.actualPrice.toFixed(2) : (m.estPrice !== null ? m.estPrice.toFixed(2) : "")) : "";

    var body =
      (!it ? '<button type="button" class="btn cyan sm" style="width:100%;margin-bottom:10px;" onclick="REMK_MOD_LAGER.openBarcodeScanner()">📷 Barcode scannen (EAN / Preisbuch)</button>' : '') +
      staplesHtml +
      '<div class="field"><label>Artikel</label><input class="input" id="f_sh_n" value="' + esc(it ? it.name : "") + '" placeholder="z. B. Kaffee, Äpfel, Hafermilch" onblur="REMK_MOD_LAGER.onShopNameBlur()"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Menge</label><input type="number" step="0.5" inputmode="decimal" class="input" id="f_sh_q" value="' + (it ? m.qty : 1) + '"></div>' +
        '<div class="field"><label>Einheit</label><input class="input" id="f_sh_u" value="' + esc(it ? m.unit : "Pack") + '" placeholder="Stk, Pack, L, kg"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Richtpreis (€, optional)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_sh_p" value="' + esc(prePrice) + '" placeholder="z. B. 1.49"></div>' +
        '<div class="field"><label>Preis gilt für</label><select id="f_sh_pm">' +
          '<option value="unit" ' + (!it || m.priceMode !== "total" ? "selected" : "") + '>Pro Stück / Pack</option>' +
          '<option value="total" ' + (it && m.priceMode === "total" ? "selected" : "") + '>Gesamtpreis (lose)</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="field"><label>Markt</label>' + B.renderTermPicker(app.state, "shopStore", "f_sh_s", defStore, "Markt wählen oder neu tippen…") + '</div>' +
      '<div class="field"><label>Abteilung (Laufweg)</label>' + B.renderTermPicker(app.state, "shopDept", "f_sh_d", it ? (it.dept || "Kühlregal") : "Kühlregal", "Abteilung wählen oder neu tippen…") + '</div>' +
      '<div class="field"><label>Ziel-Lagerort</label>' + B.renderTermPicker(app.state, "stockLoc", "f_sh_l", it ? (it.targetLocation || "Kühlschrank") : "Kühlschrank", "Lagerort wählen oder neu tippen…") + '</div>' +
      '<div class="calm-card" style="padding:10px 12px;margin-bottom:12px;">' +
        '<label class="chk-line"><input type="checkbox" id="f_sh_po" ' + (it && it.promoOnly ? "checked" : "") + '> <span>🏷️ <strong>Nur bei Angebot</strong> merken (zählt nicht ins aktuelle Budget)</span></label>' +
      '</div>' +
      '<div class="action-bar">' +
        (it ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_LAGER.delShop(\'' + it.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_LAGER.saveShop(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';

    app.openSheet(it ? "Artikel bearbeiten" : "Auf Einkaufsliste", body, { replace: !!replaceSheet });
  }

  function saveShop(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var name = (document.getElementById("f_sh_n").value || "").trim();
    if (!name) { app.toast("Bitte Artikelnamen eingeben."); return; }
    var qty = parseFloat(String(document.getElementById("f_sh_q").value || "1").replace(",", "."));
    if (isNaN(qty) || qty <= 0) qty = 1;
    qty = Math.round(qty * 100) / 100;
    var unit = (document.getElementById("f_sh_u").value || "").trim() || "Stk";
    var storeVal = B.learnTerm(app.state, "shopStore", document.getElementById("f_sh_s").value) || "Supermarkt";
    var deptVal = B.learnTerm(app.state, "shopDept", document.getElementById("f_sh_d").value) || "Vorrat";
    var locVal = B.learnTerm(app.state, "stockLoc", document.getElementById("f_sh_l").value) || "Vorrat";
    var pmVal = document.getElementById("f_sh_pm").value === "total" ? "total" : "unit";
    var promoOnly = !!(document.getElementById("f_sh_po") && document.getElementById("f_sh_po").checked);
    var pRaw = String(document.getElementById("f_sh_p").value || "").replace(",", ".").trim();
    var pVal = pRaw !== "" ? parseFloat(pRaw) : null;
    if (pVal !== null && (isNaN(pVal) || pVal <= 0)) pVal = null;

    var pb = B.getPriceEntry(app.state, name);
    var estPrice = pVal !== null ? Math.round(pVal * 100) / 100 : (pb && pb.basePrice > 0 ? pb.basePrice : null);

    var data = {
      name: name,
      amount: B.formatAmountParts(qty, unit),
      qty: qty,
      unit: unit,
      store: storeVal,
      dept: deptVal,
      targetLocation: locVal,
      priceMode: pmVal,
      estPrice: estPrice,
      promoOnly: promoOnly
    };
    if (pVal !== null) {
      B.updatePriceBook(app.state, name, {
        ean: (editId && ((app.state.einkauf || []).find(function (x) { return x.id === editId; }) || {}).ean) || "",
        price: estPrice,
        isPromo: false,
        priceMode: pmVal,
        unit: unit,
        store: storeVal,
        dept: deptVal,
        targetLocation: locVal,
        incCount: false
      });
    }

    if (editId) {
      var ex = (app.state.einkauf || []).find(function (x) { return x.id === editId; });
      if (ex) {
        Object.assign(ex, data);
        if (pVal !== null && ex.actualPrice !== null) ex.actualPrice = estPrice;
        if (promoOnly) ex.checked = false;
      }
    } else {
      app.state.einkauf.unshift(Object.assign({
        id: B.uid("sh"),
        actualPrice: null,
        isPromo: false,
        checked: false,
        origin: "hub"
      }, data));
    }
    B.pushShoppingTo360(app.state);
    app.closeSheet(true);
    app.commit("Einkaufsliste gespeichert");
  }

  function delShop(id) {
    var target = (global.REMK_APP.state.einkauf || []).find(function (x) { return x.id === id; });
    global.REMK_APP.state.einkauf = (global.REMK_APP.state.einkauf || []).filter(function (x) { return x.id !== id; });
    if (target && global.REMK_BRIDGE && typeof global.REMK_BRIDGE.sbDeleteShoppingItem === "function") {
      global.REMK_BRIDGE.sbDeleteShoppingItem(global.REMK_APP.state, target);
    }
    global.REMK_BRIDGE.pushShoppingTo360(global.REMK_APP.state);
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Artikel entfernt");
  }

  function openStockEdit(editId) {
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var it = editId ? (app.state.lager || []).find(function (x) { return x.id === editId; }) : null;
    var body =
      '<div class="f-grid">' +
        '<div class="field"><label>Artikel</label><input class="input" id="f_st_n" value="' + esc(it ? it.name : "") + '"></div>' +
      '</div>' +
      '<div class="field"><label>Lagerort</label>' + global.REMK_BRIDGE.renderTermPicker(app.state, "stockLoc", "f_st_l", it ? (it.location || "Vorrat") : "Vorrat", "Lagerort wählen oder neu tippen…") + '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Bestand</label><input type="number" step="0.1" class="input" id="f_st_q" value="' + (it ? it.qty : 1) + '"></div>' +
        '<div class="field"><label>Einheit</label><input class="input" id="f_st_u" value="' + esc(it ? it.unit : "Stk") + '"></div>' +
        '<div class="field"><label>Mindestbestand</label><input type="number" step="0.1" class="input" id="f_st_m" value="' + (it ? it.minQty : 1) + '"></div>' +
        '<div class="field"><label>MHD (optional)</label><input type="date" class="input" id="f_st_d" value="' + esc(it ? it.mhd : "") + '"></div>' +
      '</div>' +
      '<div class="calm-card" style="padding:10px 12px;margin-bottom:12px;">' +
        '<label class="chk-line"><input type="checkbox" id="f_st_ar" ' + (!it || it.autoRelist !== false ? "checked" : "") + '> <span>Bei Unterschreiten automatisch auf Einkaufsliste setzen</span></label>' +
      '</div>' +
      '<div class="action-bar">' +
        (it ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_LAGER.delStock(\'' + it.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_LAGER.saveStock(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(it ? "Vorrat bearbeiten" : "Neuer Vorrats-Artikel", body);
  }

  function saveStock(editId) {
    var app = global.REMK_APP;
    var name = (document.getElementById("f_st_n").value || "").trim();
    if (!name) return;
    var data = {
      name: name,
      location: global.REMK_BRIDGE.learnTerm(app.state, "stockLoc", document.getElementById("f_st_l").value) || "Vorrat",
      qty: parseFloat(document.getElementById("f_st_q").value) || 0,
      unit: document.getElementById("f_st_u").value || "Stk",
      minQty: parseFloat(document.getElementById("f_st_m").value) || 0,
      mhd: document.getElementById("f_st_d").value || "",
      autoRelist: !!(document.getElementById("f_st_ar") && document.getElementById("f_st_ar").checked)
    };
    if (editId) {
      var ex = app.state.lager.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else app.state.lager.unshift(Object.assign({ id: global.REMK_BRIDGE.uid("st"), dept: "Vorrat" }, data));
    app.closeSheet(true);
    app.commit("Vorrat gespeichert");
  }

  function delStock(id) {
    global.REMK_APP.state.lager = (global.REMK_APP.state.lager || []).filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Vorrat entfernt");
  }


  // v42.2 BARCODE-SCANNER + PREISBUCH-KOPPLUNG
  var _scanState = { stream: null, rafId: 0, active: false, torchOn: false, continuous: false, lastEan: "", qty: 1, itemData: null };

  function mapOffCategoryToDept(prod) {
    var raw = String((prod && (prod.categories_tags || []).join(" ")) || "") + " " +
              String((prod && (prod.categories || "")) || "") + " " +
              String((prod && (prod.product_name_de || prod.product_name || "")) || "");
    var low = raw.toLowerCase();
    if (/milch|joghurt|käse|kaese|butter|quark|sahne|fleisch|wurst|fisch|schinken|tofu|dairy|cheese|meat|refrigerated/.test(low)) return "Kühlregal";
    if (/wasser|saft|cola|bier|wein|limo|tee|kaffee|drink|beverage|soda|juice|water/.test(low)) return "Getränke";
    if (/apfel|banane|obst|gemüse|gemuese|salat|tomate|kartoffel|fruit|vegetable|produce/.test(low)) return "Obst & Gemüse";
    if (/shampoo|seife|waschmittel|spül|reiniger|papier|zahnpasta|windel|hygiene|cosmetic|household|cleaning/.test(low)) return "Drogerie/Haushalt";
    if (/tiefkühl|tiefkuehl|eis|pizza|frozen/.test(low)) return "Tiefkühl";
    if (/brot|brötchen|gebäck|kuchen|bakery|bread/.test(low)) return "Bäckerei";
    return "Vorrat";
  }

  function mapDeptToTargetLoc(dept) {
    if (dept === "Kühlregal" || dept === "Obst & Gemüse") return "Kühlschrank";
    if (dept === "Tiefkühl") return "Tiefkühler";
    if (dept === "Drogerie/Haushalt") return "Haushalt";
    if (dept === "Getränke") return "Keller";
    return "Vorrat";
  }

  function stopBarcodeScanner() {
    _scanState.active = false;
    _scanState.torchOn = false;
    if (_scanState.rafId) { try { cancelAnimationFrame(_scanState.rafId); } catch (e) {} _scanState.rafId = 0; }
    if (_scanState.stream) {
      try { _scanState.stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      _scanState.stream = null;
    }
    var ov = document.getElementById("remk-scan-overlay");
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function toggleScanTorch() {
    try {
      if (!_scanState.stream) return;
      var track = _scanState.stream.getVideoTracks()[0];
      if (!track || typeof track.applyConstraints !== "function") {
        global.REMK_APP.toast("Taschenlampe wird auf diesem Gerät nicht unterstützt.");
        return;
      }
      _scanState.torchOn = !_scanState.torchOn;
      track.applyConstraints({ advanced: [{ torch: _scanState.torchOn }] }).then(function () {
        var btn = document.getElementById("remk-scan-torch-btn");
        if (btn) btn.classList.toggle("active", _scanState.torchOn);
      }).catch(function () {
        _scanState.torchOn = false;
        global.REMK_APP.toast("Licht konnte nicht geschaltet werden.");
      });
    } catch (e) {}
  }

  function openBarcodeScanner() {
    var app = global.REMK_APP;
    stopBarcodeScanner();
    try { app.closeSheet(true); } catch (e) {}
    var ov = document.createElement("div");
    ov.id = "remk-scan-overlay";
    ov.className = "scan-overlay";
    ov.innerHTML =
      '<div class="scan-head"><strong style="font-size:0.95rem;">📷 Barcode-Scanner</strong>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="remk-scan-torch-btn" class="pill-btn" onclick="REMK_MOD_LAGER.toggleScanTorch()">🔦 Licht</button>' +
          '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.stopBarcodeScanner()">✕</button>' +
        '</div></div>' +
      '<div class="scan-viewport"><video id="remk-scan-video" autoplay playsinline muted></video>' +
        '<div class="scan-reticle"><div class="scan-laser"></div></div>' +
        '<div id="remk-scan-status" class="scan-status">Kamera startet… Barcode in den Rahmen halten</div></div>' +
      '<div class="scan-manual-bar">' +
        '<input type="tel" inputmode="numeric" id="remk-scan-manual-ean" class="input" placeholder="EAN manuell eingeben (z. B. 4001724819806)">' +
        '<button type="button" class="btn primary sm" onclick="REMK_MOD_LAGER.submitManualEan()">Prüfen</button></div>';
    document.body.appendChild(ov);
    _scanState.active = true;
    var videoEl = document.getElementById("remk-scan-video");
    var statusEl = document.getElementById("remk-scan-status");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusEl) statusEl.textContent = "Kamera nicht verfügbar — bitte EAN unten eingeben.";
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(function (stream) {
        if (!_scanState.active) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        _scanState.stream = stream;
        if (videoEl) { videoEl.srcObject = stream; videoEl.play().catch(function () {}); }
        if (typeof global.BarcodeDetector !== "function") {
          if (statusEl) statusEl.textContent = "Live-Erkennung nicht unterstützt — bitte EAN unten eintippen.";
          return;
        }
        var detector = null;
        try { detector = new global.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"] }); }
        catch (e) { detector = new global.BarcodeDetector(); }
        if (statusEl) statusEl.textContent = "Bereit — Barcode ins Zielfeld halten";
        var lastCheck = 0;
        function scanLoop(ts) {
          if (!_scanState.active) return;
          if (ts - lastCheck > 180 && videoEl && videoEl.readyState >= 2) {
            lastCheck = ts;
            detector.detect(videoEl).then(function (codes) {
              if (!_scanState.active || !codes || !codes.length) return;
              var raw = String(codes[0].rawValue || "").replace(/[^0-9]/g, "");
              if (raw.length >= 6) {
                try { if (navigator.vibrate) navigator.vibrate(45); } catch (e) {}
                stopBarcodeScanner();
                resolveScannedEan(raw);
              }
            }).catch(function () {});
          }
          _scanState.rafId = requestAnimationFrame(scanLoop);
        }
        _scanState.rafId = requestAnimationFrame(scanLoop);
      }).catch(function () {
        if (statusEl) statusEl.textContent = "Kamera-Zugriff verweigert — EAN manuell eingeben.";
      });
  }

  function submitManualEan() {
    var inp = document.getElementById("remk-scan-manual-ean");
    var raw = String((inp && inp.value) || "").replace(/[^0-9]/g, "");
    if (raw.length < 6) { global.REMK_APP.toast("Bitte gültige EAN (mind. 6 Ziffern) eingeben."); return; }
    stopBarcodeScanner();
    resolveScannedEan(raw);
  }

  function resolveScannedEan(ean) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    _scanState.lastEan = ean;
    _scanState.qty = 1;
    var pbHit = typeof B.findPriceEntryByEan === "function" ? B.findPriceEntryByEan(app.state, ean) : null;
    if (pbHit) {
      openScanConfirmSheet({
        ean: ean, source: "priceBook", name: pbHit.name || "",
        dept: pbHit.lastDept || pbHit.dept || "Vorrat",
        targetLocation: pbHit.lastLoc || pbHit.targetLocation || mapDeptToTargetLoc(pbHit.lastDept || "Vorrat"),
        store: pbHit.lastStore || pbHit.store || (storeFilter !== "all" ? storeFilter : "Supermarkt"),
        unit: pbHit.unit || "Pack",
        price: pbHit.basePrice > 0 ? pbHit.basePrice : (pbHit.promoLow > 0 ? pbHit.promoLow : null)
      });
      return;
    }
    var defStore = storeFilter !== "all" ? storeFilter : "Supermarkt";
    if (navigator.onLine !== false) {
      app.toast("Suche Produkt zu EAN " + ean + "…");
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var tId = ctrl ? setTimeout(function () { ctrl.abort(); }, 4500) : 0;
      fetch("https://world.openfoodfacts.org/api/v0/product/" + encodeURIComponent(ean) + ".json", ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) { return r.json(); })
        .then(function (json) {
          if (tId) clearTimeout(tId);
          if (json && json.status === 1 && json.product) {
            var p = json.product;
            var pName = String(p.product_name_de || p.product_name || "").trim();
            var brand = String(p.brands || "").split(",")[0].trim();
            var qtyTxt = String(p.quantity || "").trim();
            var fullName = pName || brand || "";
            if (fullName && qtyTxt && fullName.toLowerCase().indexOf(qtyTxt.toLowerCase()) < 0) fullName = fullName + " " + qtyTxt;
            var dept = mapOffCategoryToDept(p);
            openScanConfirmSheet({ ean: ean, source: "off", name: fullName, dept: dept, targetLocation: mapDeptToTargetLoc(dept), store: defStore, unit: "Pack", price: null });
            return;
          }
          openScanConfirmSheet({ ean: ean, source: "manual", name: "", dept: "Vorrat", targetLocation: "Vorrat", store: defStore, unit: "Pack", price: null });
        }).catch(function () {
          if (tId) clearTimeout(tId);
          openScanConfirmSheet({ ean: ean, source: "offline", name: "", dept: "Vorrat", targetLocation: "Vorrat", store: defStore, unit: "Pack", price: null });
        });
    } else {
      openScanConfirmSheet({ ean: ean, source: "offline", name: "", dept: "Vorrat", targetLocation: "Vorrat", store: defStore, unit: "Pack", price: null });
    }
  }

  function openScanConfirmSheet(info) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var canFinance = isParentOrAdmin(app);
    _scanState.itemData = info;
    _scanState.qty = 1;
    var srcBadge = info.source === "priceBook" ? '<span class="tag emerald">⚡ Preisbuch (offline)</span>'
      : (info.source === "off" ? '<span class="tag cyan">🌐 OpenFoodFacts</span>' : '<span class="tag orange">✏️ Neu anlegen</span>');
    var stockHit = info.name ? B.findStockMatch(app.state, info.name) : null;
    var stockHint = stockHit ? '<div class="tag emerald" style="margin-bottom:10px;display:inline-flex;">📦 Im Vorrat: ' + esc(String(stockHit.qty) + " " + (stockHit.unit || "")) + '</div>' : '';
    var qtyChips = [1, 2, 3, 4, 6].map(function (n) {
      return '<button type="button" class="pill-btn scan-qty-chip ' + (n === 1 ? "active" : "") + '" data-q="' + n + '" onclick="REMK_MOD_LAGER.setScanQty(' + n + ')">' + n + '×</button>';
    }).join("");
    var priceHtml = canFinance
      ? '<div class="field"><label>Einzelpreis (€, optional — später über Preis-Pill nachtragbar)</label>' +
          '<input type="number" step="0.01" inputmode="decimal" class="input" id="f_sc_price" value="' + (info.price ? Number(info.price).toFixed(2) : "") + '" placeholder="z. B. 1.49"></div>' : '';
    var body =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' + srcBadge +
        '<span style="font-size:0.74rem;color:var(--text-muted);font-family:monospace;">EAN ' + esc(info.ean) + '</span></div>' +
      stockHint +
      '<div class="field"><label>Produktname</label><input class="input" id="f_sc_name" value="' + esc(info.name || "") + '" placeholder="Produktname eingeben…"></div>' +
      '<div class="field"><label>Menge</label><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + qtyChips +
        '<div style="display:flex;gap:4px;margin-left:auto;align-items:center;">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepScanQty(-1)">−</button>' +
          '<strong id="f_sc_qty_lbl" style="min-width:26px;text-align:center;">1×</strong>' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepScanQty(1)">+</button></div></div></div>' +
      '<div class="field"><label>Abteilung</label>' + B.renderTermPicker(app.state, "shopDept", "f_sc_dept", info.dept || "Vorrat", "Abteilung wählen…") + '</div>' +
      priceHtml +
      '<label class="chk-line" style="margin:6px 0 12px;"><input type="checkbox" id="f_sc_cont" ' + (_scanState.continuous ? "checked" : "") + ' onchange="REMK_MOD_LAGER.toggleScanCont(this.checked)"> <span>🔄 Weiter scannen (Dauer-Modus)</span></label>' +
      '<div class="f-grid" style="gap:8px;">' +
        '<button type="button" class="btn" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedItem(false)">+ Auf Liste</button>' +
        '<button type="button" class="btn primary" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedItem(true)">✓ Direkt in den Wagen</button></div>';
    app.openSheet("Gescanntes Produkt", body, { replace: true });
    if (!info.name) setTimeout(function () { var el = document.getElementById("f_sc_name"); if (el) el.focus(); }, 160);
  }

  function setScanQty(n) {
    _scanState.qty = Math.max(1, parseInt(n, 10) || 1);
    var lbl = document.getElementById("f_sc_qty_lbl");
    if (lbl) lbl.textContent = _scanState.qty + "×";
    document.querySelectorAll(".scan-qty-chip").forEach(function (b) { b.classList.toggle("active", parseInt(b.getAttribute("data-q"), 10) === _scanState.qty); });
  }
  function stepScanQty(delta) { setScanQty((_scanState.qty || 1) + delta); }
  function toggleScanCont(on) { _scanState.continuous = !!on; }

  function commitScannedItem(directToCart) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, info = _scanState.itemData || {};
    var name = String((document.getElementById("f_sc_name") && document.getElementById("f_sc_name").value) || "").trim();
    if (!name) { app.toast("Bitte Produktnamen eingeben."); return; }
    var dept = B.learnTerm(app.state, "shopDept", (document.getElementById("f_sc_dept") && document.getElementById("f_sc_dept").value) || info.dept || "Vorrat") || "Vorrat";
    var qty = Math.max(1, parseInt(_scanState.qty, 10) || 1);
    var unit = info.unit || "Pack";
    var storeVal = info.store || (storeFilter !== "all" ? storeFilter : "Supermarkt");
    var locVal = info.targetLocation || mapDeptToTargetLoc(dept);
    var ean = info.ean || _scanState.lastEan || "";
    var priceEl = document.getElementById("f_sc_price");
    var pRaw = priceEl ? String(priceEl.value || "").replace(",", ".").trim() : "";
    var pVal = pRaw !== "" ? parseFloat(pRaw) : null;
    if (pVal !== null && (isNaN(pVal) || pVal <= 0)) pVal = null;

    if (typeof B.linkEanToPriceBook === "function") {
      B.linkEanToPriceBook(app.state, name, ean, { price: pVal, isPromo: false, priceMode: "unit", unit: unit, store: storeVal, dept: dept, targetLocation: locVal, incCount: true });
    }

    var normKey = B.normPriceKey(name);
    var existing = (app.state.einkauf || []).find(function (x) {
      if (!x || x.promoOnly) return false;
      if (ean && x.ean && String(x.ean) === String(ean)) return true;
      return B.normPriceKey(x.name) === normKey;
    });

    var msg = "";
    if (existing) {
      var curQty = parseFloat(existing.qty) || B.parseAmountParts(existing.amount).qty || 1;
      var nextQty = Math.round((curQty + qty) * 100) / 100;
      existing.qty = nextQty;
      existing.unit = existing.unit || unit;
      existing.amount = B.formatAmountParts(nextQty, existing.unit);
      if (ean) existing.ean = ean;
      if (pVal !== null) { existing.estPrice = Math.round(pVal * 100) / 100; if (directToCart) existing.actualPrice = existing.estPrice; }
      if (directToCart) existing.checked = true;
      msg = name + " auf " + nextQty + "× erhöht" + (directToCart ? " (im Wagen)" : "");
    } else {
      var estP = pVal !== null ? Math.round(pVal * 100) / 100 : (info.price || null);
      app.state.einkauf.unshift({
        id: B.uid("sh"), name: name, ean: ean, qty: qty, unit: unit, amount: B.formatAmountParts(qty, unit),
        dept: dept, store: storeVal, targetLocation: locVal, priceMode: "unit",
        estPrice: estP, actualPrice: directToCart && pVal !== null ? estP : null,
        isPromo: false, checked: !!directToCart, origin: "hub_scan"
      });
      msg = qty + "× " + name + (directToCart ? " direkt in den Wagen" : " auf Einkaufsliste");
    }
    B.pushShoppingTo360(app.state);
    app.closeSheet(true);
    app.commit(msg);
    if (_scanState.continuous) setTimeout(function () { openBarcodeScanner(); }, 280);
  }

  global.REMK_MOD_LAGER = {
    openBarcodeScanner: openBarcodeScanner, stopBarcodeScanner: stopBarcodeScanner, toggleScanTorch: toggleScanTorch, submitManualEan: submitManualEan, setScanQty: setScanQty, stepScanQty: stepScanQty, toggleScanCont: toggleScanCont, commitScannedItem: commitScannedItem,
    render: render,
    setSub: function (v) { subView = v; global.REMK_APP.render(); },
    setLoc: function (l) { locFilter = l; global.REMK_APP.render(); },
    setLocIdx: function (idx) { locFilter = _locListCache[idx] || "all"; global.REMK_APP.render(); },
    setStoreIdx: function (idx) { storeFilter = _storeListCache[idx] || "all"; global.REMK_APP.render(); },
    toggleCartSection: function () { cartExpanded = !cartExpanded; global.REMK_APP.render(); },
    togglePromoSection: function () { promoExpanded = !promoExpanded; global.REMK_APP.render(); },
    toggleWakeLock: toggleWakeLock,
    releaseWakeLock: releaseWakeLock,
    toggle360: function () {
      var app = global.REMK_APP;
      app.state.syncConfig.syncShoppingWith360 = !app.state.syncConfig.syncShoppingWith360;
      if (app.state.syncConfig.syncShoppingWith360) global.REMK_BRIDGE.pullShoppingFrom360(app.state);
      app.commit("360° Sync umgeschaltet");
    },
    syncNow360: function () {
      var app = global.REMK_APP;
      var n = global.REMK_BRIDGE.pullShoppingFrom360(app.state);
      global.REMK_BRIDGE.pushShoppingTo360(app.state);
      app.commit(n > 0 ? (n + " Artikel aus RE:MK 360° übernommen") : "Mit RE:MK 360° abgeglichen");
    },
    toggleShop: toggleShop,
    activatePromoWatch: activatePromoWatch,
    openQuickPrice: openQuickPrice,
    stepQuickQty: stepQuickQty,
    toggleQuickPromo: toggleQuickPromo,
    toggleQuickMode: toggleQuickMode,
    saveQuickPrice: saveQuickPrice,
    finishShopping: finishShopping,
    onReceiptPicked: onReceiptPicked,
    confirmCheckout: confirmCheckout,
    bookShopBudget: bookShopBudget,
    changeQty: changeQty,
    quickAddStaple: quickAddStaple,
    onShopNameBlur: onShopNameBlur,
    openShopEdit: openShopEdit,
    saveShop: saveShop,
    delShop: delShop,
    openStockEdit: openStockEdit,
    saveStock: saveStock,
    delStock: delStock
  };
})(window);
