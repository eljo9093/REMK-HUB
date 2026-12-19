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
    var qty = (typeof item.qty === "number" && item.qty >0) ? item.qty : parsed.qty;
    var unit = item.unit || parsed.unit || "Stk";
    var pb = B.getPriceEntry(state, item.name);
    var priceMode = item.priceMode || (pb && pb.priceMode) || "unit";
    var basePrice = (pb && pb.basePrice >0) ? pb.basePrice : null;
    var promoLow = (pb && pb.promoLow >0) ? pb.promoLow : null;
    var estPrice = (item.estPrice !== null && typeof item.estPrice !== "undefined" && item.estPrice !== "" && parseFloat(item.estPrice) >0)
      ? parseFloat(item.estPrice)
      : basePrice;
    var actualPrice = (item.actualPrice !== null && typeof item.actualPrice !== "undefined" && item.actualPrice !== "" && parseFloat(item.actualPrice) >0)
      ? parseFloat(item.actualPrice)
      : null;
    var effectiveUnitPrice = actualPrice !== null ? actualPrice : estPrice;
    var mult = (priceMode === "total") ? 1 : qty;
    var lineTotal = effectiveUnitPrice !== null ? Math.round(effectiveUnitPrice * mult * 100) / 100 : null;
    var saving = 0;
    if (item.isPromo && actualPrice !== null && basePrice !== null && basePrice >actualPrice) {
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
      app.toast(" Display-Sperre wieder normal");
      return;
    }
    // v42.1: In der nativen Android-App gezielt 45 Min. über Sperrbildschirm anheften (1-Tap-Pin)
    if (global.RemkAndroidBridge && typeof global.RemkAndroidBridge.pinLockscreenFeature === "function") {
      try {
        global.RemkAndroidBridge.pinLockscreenFeature("shopping", 45);
        _wakeActive = true;
        _nativePinActive = true;
        app.toast(" Einkauf 45 Min. auf Sperrbildschirm angeheftet");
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
      label = " " + fmtEur(meta.lineTotal) + " €";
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
                (inCartSavings >0 ? ' <span class="shop-save-pill">−' + fmtEur(inCartSavings) + ' €</span>' : '') +
              '</span>' +
            '</div>' +
            '<div class="shop-kpi right">' +
              '<span class="shop-kpi-lbl">Prognose' + (storeFilter !== "all" ? ' · ' + esc(storeFilter) : '') + '</span>' +
              '<span class="shop-kpi-val">~' + fmtEur(forecastTotal) + ' €</span>' +
            '</div>' +
          '</div>' +
          '<div class="shop-kpi-sub">' +
            '<span>Restliste: + ~' + fmtEur(openTotal) + ' €</span>' +
            (missingPrice >0 ? '<span class="shop-missing-hint">+' + missingPrice + ' ohne Preis</span>' : '<span>Alle Artikel bepreist</span>') +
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
            '<button type="button" class="pill-btn active" onclick="REMK_MOD_LAGER.openBarcodeScanner()">Scan</button>' +
            (app.canUsePhotoAiV447 && app.canUsePhotoAiV447() ? '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.openPhotoShopListScan()">Zettel</button>' : '') +
            '<button type="button" class="pill-btn wake-pill ' + (_wakeActive ? "active" : "") + '" onclick="REMK_MOD_LAGER.toggleWakeLock()"> ' + (_wakeActive ? "Pin: AN" : "Pin") + '</button>' +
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
                    '<div class="row-title">' + esc(item.name) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(item, "einkauf") : "") + '</div>' +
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
      if (cartItems.length >0) {
        var showCartBody = cartExpanded || openItems.length === 0;
        var cartRows = showCartBody
          ? cartItems.map(function (item) {
              var m = resolveItemMeta(s, item);
              return (
                '<div class="calm-row done shop-3zone" onclick="REMK_MOD_LAGER.openShopEdit(\'' + item.id + '\')">' +
                  '<button type="button" class="check-btn done" onclick="event.stopPropagation();REMK_MOD_LAGER.toggleShop(\'' + item.id + '\')" aria-label="Aus Wagen nehmen">✓</button>' +
                  '<div class="row-body">' +
                    '<div class="row-title">' + esc(item.name) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(item, "einkauf") : "") + '</div>' +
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
      if (promoWatchItems.length >0) {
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
                    '<div class="row-title"> ' + esc(item.name) + '</div>' +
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
          (totalCheckedAll >0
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
          var low = i.minQty >0 && i.qty < i.minQty;
          var md = mhdDays(i.mhd);
          var badge = low ? '<span class="tag amber">Knapp</span>' : (md !== null && md <= 5 ? '<span class="tag red">MHD ' + Math.max(0, md) + ' T.</span>' : '');
          return (
            '<div class="calm-row" onclick="REMK_MOD_LAGER.openStockEdit(\'' + i.id + '\')">' +
              '<div class="row-body">' +
                '<div class="row-title">' + esc(i.name) + (B.renderContextSummaryBadges ? B.renderContextSummaryBadges(i, "lager") : "") + '</div>' +
                '<div class="row-sub">' + esc(i.location) + (i.minQty >0 ? ' · Min: ' + i.minQty : '') + (i.autoRelist ? ' · Auto-Liste' : '') + '</div>' +
              '</div>' +
              '<div class="row-right">' +
                badge +
                (function () {
                  var ucRow = getSmartStockUnitConfig(i.unit, i.qty, i.packSize);
                  var stp = ucRow.quickStep || 1;
                  return '<button type="button" class="btn sm" onclick="event.stopPropagation();REMK_MOD_LAGER.changeQty(\'' + i.id + '\',' + (-stp) + ')" title="−' + fmtQtyNum(stp) + ' ' + esc(ucRow.unit) + '">−</button>' +
                    '<button type="button" class="stock-qty-pill" onclick="event.stopPropagation();REMK_MOD_LAGER.openQuickStockDeduct(\'' + i.id + '\')" title="Teilmenge wählen">' + esc(fmtQtyNum(i.qty)) + ' ' + esc(ucRow.unit) + '</button>' +
                    '<button type="button" class="btn sm" onclick="event.stopPropagation();REMK_MOD_LAGER.changeQty(\'' + i.id + '\',' + stp + ')" title="+' + fmtQtyNum(stp) + ' ' + esc(ucRow.unit) + '">+</button>';
                })() +
              '</div>' +
            '</div>'
          );
        }).join("")
      : '<div class="empty-state">Kein Vorrat in diesem Ort.</div>';

    var FREE_STOCK_LIMIT_V4444 = 10;
    var canStockPro = !B.canUseFeature || B.canUseFeature(s, "stock_unlimited");
    var stockLimitHint = !canStockPro
      ? '<div class="calm-card" style="padding:10px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;" onclick="REMK_APP.openPaywallSheet(\'stock_unlimited\')">' +
          '<div><div style="font-size:0.78rem;font-weight:800;">Vorrat: ' + (s.lager || []).length + ' / ' + FREE_STOCK_LIMIT_V4444 + ' Artikel (RE:MK Free)</div>' +
          '<div style="font-size:0.7rem;color:var(--text-muted);">Unbegrenzte Vorräte, Barcode-Scan &amp; Auto-Nachkauf mit Pro</div></div>' +
          '<span class="tag orange">Pro</span>' +
        '</div>'
      : '';
    var stockScanBar =
      '<div class="stock-scan-bar">' +
        '<button type="button" class="btn sm primary" style="flex:1;" onclick="REMK_MOD_LAGER.openBarcodeScanner(\'stock_in\')">+ Einbuchen</button>' +
        '<button type="button" class="btn sm cyan" style="flex:1;" onclick="REMK_MOD_LAGER.openBarcodeScanner(\'stock_out\')">− Ausbuchen</button>' +
      '</div>';
    var stockCta = '<div class="mod-bottom-cta"><button type="button" class="cta-orange-full" onclick="REMK_MOD_LAGER.openStockEdit()">+ Vorrats-Artikel anlegen</button></div>';
    return bar + stockLimitHint + stockScanBar + locBar + '<div class="calm-card">' + sRows + '</div>' + stockCta;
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
        '<button type="button" id="f_qp_promo_btn" class="pill-btn ' + (_qpState.isPromo ? "active" : "") + '" onclick="REMK_MOD_LAGER.toggleQuickPromo()">Angebot</button>' +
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
    var next = Math.max(0.5, Math.round((cur + (delta >0 ? step : -step)) * 100) / 100);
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
      if (!isNaN(pVal) && pVal >0) {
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
        if (storeCounts[k] >bestCnt) { bestCnt = storeCounts[k]; dominantStore = k; }
      });
    }

    var isParent = isParentOrAdmin(app);
    var canFinance = isParent && app.isModEnabled("finanzen");

    var body =
      '<div class="qp-ref-bar" style="margin-bottom:12px;">' +
        '<span><strong>' + done.length + ' Artikel</strong> im Wagen</span>' +
        '<span class="qp-ref-sub">' + (total >0 ? ("Warenkorb: " + fmtEur(total) + " €") : "Ohne Einzelpreise — Endbetrag frei eintippbar") +
          (savings >0 ? (" · −" + fmtEur(savings) + " € gespart") : "") +
        '</span>' +
      '</div>' +
      (canFinance
        ? '<div class="f-grid">' +
            '<div class="field"><label>Endbetrag Kassenbon (€)</label><input type="number" step="0.01" inputmode="decimal" class="input" id="f_chk_eur" value="' + (total >0 ? total.toFixed(2) : "") + '" placeholder="z. B. 64.50"></div>' +
            '<div class="field"><label>Datum</label><input type="date" class="input" id="f_chk_date" value="' + esc(B.todayIso(0)) + '"></div>' +
          '</div>'
        : '') +
      '<div class="field"><label>Markt</label>' + B.renderTermPicker(app.state, "shopStore", "f_chk_store", dominantStore, "Markt wählen oder neu tippen…") + '</div>' +
      (canFinance
        ? '<div class="field">' +
            '<label>Kassenbon-Foto / KI-Scan (optional)</label>' +
            '<input type="file" id="f_chk_bon_file" accept="image/*" style="display:none;" onchange="REMK_MOD_LAGER.onReceiptPicked(this)">' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="btn sm cyan" onclick="document.getElementById(\'f_chk_bon_file\').click()">Bon fotografieren / scannen</button>' +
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
            if (res.totalEur >0 && document.getElementById("f_chk_eur")) {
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
        if (stEl) stEl.textContent = "Bon-Foto komprimiert & bereit (wird direkt an Buchung gehängt)";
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
        ean: sh.ean || "",
        price: sh.actualPrice !== null && sh.actualPrice >0 ? sh.actualPrice : (m.basePrice ? null : sh.estPrice),
        isPromo: !!sh.isPromo,
        priceMode: m.priceMode,
        unit: m.unit,
        store: storeVal,
        dept: sh.dept || "Vorrat",
        targetLocation: sh.targetLocation || "Vorrat",
        incCount: true
      });
      if (doStock && sh.source === "assetPart" && sh.assetId && sh.partId) {
        var oPart = (app.state.objekte || []).find(function (o) { return o && o.id === sh.assetId; });
        var ptRef = oPart && Array.isArray(oPart.consumables) ? oPart.consumables.find(function (c) { return c && c.id === sh.partId; }) : null;
        if (ptRef) {
          ptRef.qty = Math.round(((parseFloat(ptRef.qty) || 0) + (m.qty || 1)) * 10) / 10;
          var paidUnit = (sh.actualPrice !== null && sh.actualPrice > 0) ? sh.actualPrice : (sh.estPrice > 0 ? sh.estPrice : 0);
          if (paidUnit > 0) ptRef.priceEur = paidUnit;
        }
      } else if (doStock) {
        var ex = (sh.ean ? B.findStockByEan(app.state, sh.ean) : null) || (app.state.lager || []).find(function (l) { return B.normPriceKey(l.name) === B.normPriceKey(sh.name); });
        if (ex) {
          ex.qty = roundQty2((parseFloat(ex.qty) || 0) + m.qty);
          if (sh.packSize > 0 && !ex.packSize) ex.packSize = roundQty2(sh.packSize);
          if (sh.ean && !ex.ean) ex.ean = sh.ean;
          ex.updatedAt = B.nowIso();
        } else if ((!B.canUseFeature || B.canUseFeature(app.state, "stock_unlimited")) || app.state.lager.length < 10) {
          app.state.lager.unshift({
            id: B.uid("st"),
            name: sh.name,
            ean: sh.ean || "",
            location: sh.targetLocation || "Vorrat",
            qty: roundQty2(m.qty),
            unit: normStockUnitV4437(m.unit || "Stk"),
            packSize: roundQty2(sh.packSize || m.qty) || 1,
            minQty: 0,
            mhd: "",
            dept: sh.dept || "Vorrat",
            autoRelist: true,
            updatedAt: B.nowIso()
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
      if (!isNaN(eur) && eur >0) {
        var mediaId = "";
        if (_checkoutState.receiptDataUrl) {
          mediaId = B.uid("bon");
          B.saveMedia(mediaId, _checkoutState.receiptDataUrl);
        }
        app.state.finanzen.ausgaben = app.state.finanzen.ausgaben || [];
        var partItems = done.filter(function (x) { return x && x.source === "assetPart" && x.assetId; });
        var onlyPartsAssetId = (partItems.length === done.length && partItems.length > 0) ? partItems[0].assetId : "";
        app.state.finanzen.ausgaben.unshift({
          id: B.uid("exp"),
          title: (onlyPartsAssetId ? "Ersatzteile " : "Einkauf ") + storeVal + " (" + done.length + " Art.)",
          amount: Math.round(eur * 100) / 100,
          date: (dtEl && dtEl.value) ? dtEl.value : B.todayIso(0),
          category: onlyPartsAssetId ? "Haus & Wartung" : "Lebensmittel",
          assetId: onlyPartsAssetId,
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
    var uNorm = normStockUnitV4437(it.unit || "Stk");
    it.qty = Math.max(0, roundQty2((parseFloat(it.qty) || 0) + (parseFloat(delta) || 0)));
    it.updatedAt = B.nowIso();
    var relisted = autoRelistFromStock(app, it, it.ean || "", null);
    var signTxt = delta < 0 ? ("−" + fmtQtyNum(Math.abs(delta))) : ("+" + fmtQtyNum(delta));
    app.commit(signTxt + " " + uNorm + " " + it.name + " (Rest: " + fmtQtyNum(it.qty) + " " + uNorm + ")" + (relisted ? " → auf Einkaufsliste!" : ""));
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
      estPrice: st.basePrice >0 ? st.basePrice : null,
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
    if (pEl && !pEl.value && pb.basePrice >0) pEl.value = pb.basePrice.toFixed(2);
    var uEl = document.getElementById("f_sh_u");
    if (uEl && (!uEl.value || uEl.value === "Stk") && pb.unit) uEl.value = pb.unit;
    var sEl = document.getElementById("f_sh_s");
    if (sEl && pb.lastStore) sEl.value = pb.lastStore;
    var dEl = document.getElementById("f_sh_d");
    if (dEl && pb.lastDept) dEl.value = pb.lastDept;
    var eEl = document.getElementById("f_sh_ean");
    var pbEan = pb.ean || (Array.isArray(pb.eans) && pb.eans[0]) || "";
    if (eEl && !eEl.value && pbEan) eEl.value = pbEan;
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
                var pTxt = st.basePrice >0 ? (' · ~' + fmtEur(st.basePrice) + ' €') : '';
                return '<button type="button" class="staple-chip" onclick="REMK_MOD_LAGER.quickAddStaple(' + idx + ')">+ ' + esc(st.name) + '<span class="staple-price">' + pTxt + '</span></button>';
              }).join("") +
            '</div>' +
          '</div>';
      }
    }

    var defStore = it ? m.store : (storeFilter !== "all" ? storeFilter : "Supermarkt");
    var prePrice = it ? (m.actualPrice !== null ? m.actualPrice.toFixed(2) : (m.estPrice !== null ? m.estPrice.toFixed(2) : "")) : "";

    var body =
      (!it ? '<button type="button" class="btn cyan sm" style="width:100%;margin-bottom:10px;" onclick="REMK_MOD_LAGER.openBarcodeScanner()">Barcode scannen (EAN / Preisbuch)</button>' : '') +
      staplesHtml +
      '<div class="field"><label>Artikel</label><input class="input" id="f_sh_n" value="' + esc(it ? it.name : "") + '" placeholder="z. B. Kaffee, Äpfel, Hafermilch" onblur="REMK_MOD_LAGER.onShopNameBlur()"></div>' +
      '<div class="field"><label>Barcode / EAN / QR-Code (optional)</label>' +
        '<div style="display:flex;gap:8px;">' +
          '<input class="input" id="f_sh_ean" value="' + esc(it && it.ean ? it.ean : "") + '" placeholder="Code scannen oder eintippen…">' +
          '<button type="button" class="btn sm cyan" onclick="REMK_MOD_LAGER.pickEanForInput(\'f_sh_ean\')">Scan</button>' +
        '</div>' +
      '</div>' +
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
        '<label class="chk-line"><input type="checkbox" id="f_sh_po" ' + (it && it.promoOnly ? "checked" : "") + '> <span> <strong>Nur bei Angebot</strong> merken (zählt nicht ins aktuelle Budget)</span></label>' +
      '</div>' +
      B.renderContextBar(app.state, "einkauf", it ? it.id : "") +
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
    var estPrice = pVal !== null ? Math.round(pVal * 100) / 100 : (pb && pb.basePrice >0 ? pb.basePrice : null);

    var eanInpEl = document.getElementById("f_sh_ean");
    var existingEan = (editId && ((app.state.einkauf || []).find(function (x) { return x.id === editId; }) || {}).ean) || "";
    var rawEanVal = eanInpEl ? String(eanInpEl.value || "").trim() : existingEan;
    var eanVal = rawEanVal ? (B.normBarcode(rawEanVal) || rawEanVal) : "";

    var data = {
      name: name,
      ean: eanVal,
      amount: B.formatAmountParts(qty, unit),
      qty: qty,
      unit: unit,
      store: storeVal,
      dept: deptVal,
      targetLocation: locVal,
      priceMode: pmVal,
      estPrice: estPrice,
      promoOnly: promoOnly,
      updatedAt: B.nowIso()
    };
    if (pVal !== null || eanVal) {
      B.updatePriceBook(app.state, name, {
        ean: eanVal,
        price: pVal !== null ? estPrice : null,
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
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var it = editId ? (app.state.lager || []).find(function (x) { return x.id === editId; }) : null;
    if (!it && (app.state.lager || []).length >= 10 && typeof app.requireFeature === "function" && !app.requireFeature("stock_unlimited")) return;
    var canAutoRelistPro = !B.canUseFeature || B.canUseFeature(app.state, "stock_unlimited");
    var body =
      '<div class="field"><label>Artikel</label><input class="input" id="f_st_n" value="' + esc(it ? it.name : "") + '"></div>' +
      '<div class="field"><label>Barcode / EAN / Artikel-Code (optional)</label>' +
        '<div style="display:flex;gap:8px;">' +
          '<input class="input" id="f_st_ean" value="' + esc(it && it.ean ? it.ean : "") + '" placeholder="EAN, PZN, Code39 oder QR">' +
          '<button type="button" class="btn sm cyan" onclick="REMK_MOD_LAGER.pickEanForInput(\'f_st_ean\')">Scan</button>' +
        '</div>' +
      '</div>' +
      '<div class="field"><label>Lagerort</label>' + global.REMK_BRIDGE.renderTermPicker(app.state, "stockLoc", "f_st_l", it ? (it.location || "Vorrat") : "Vorrat", "Lagerort wählen oder neu tippen…") + '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Bestand</label><input type="number" step="any" inputmode="decimal" class="input" id="f_st_q" value="' + (it ? it.qty : 1) + '"></div>' +
        '<div class="field"><label>Einheit</label><input class="input" id="f_st_u" value="' + esc(it ? it.unit : "Stk") + '" placeholder="kg, g, L, Stk, Pack"></div>' +
        '<div class="field"><label>Packungsgröße (Scan / Nachkauf)</label><input type="number" step="any" inputmode="decimal" class="input" id="f_st_pack" value="' + (it && it.packSize ? it.packSize : 1) + '"></div>' +
        '<div class="field"><label>Mindestbestand</label><input type="number" step="any" inputmode="decimal" class="input" id="f_st_m" value="' + (it ? it.minQty : 1) + '"></div>' +
        '<div class="field"><label>MHD (optional)</label><input type="date" class="input" id="f_st_d" value="' + esc(it ? it.mhd : "") + '"></div>' +
        '<div class="field"><label>Wieder auslagern am (optional)</label><input type="date" class="input" id="f_st_ret" value="' + esc(it && it.retrieveAt ? it.retrieveAt : "") + '"></div>' +
      '</div>' +
      '<div class="calm-card" style="padding:10px 12px;margin-bottom:12px;">' +
        '<label class="chk-line"><input type="checkbox" id="f_st_ar" ' + (canAutoRelistPro && (!it || it.autoRelist !== false) ? "checked" : "") + ' onchange="if(this.checked && REMK_APP.requireFeature && !REMK_APP.requireFeature(\'stock_unlimited\')){this.checked=false;}"> <span>Automatisch auf Einkaufsliste, wenn Bestand unter Mindestbestand fällt' + (canAutoRelistPro ? '' : ' (Pro)') + '</span></label>' +
      '</div>' +
      B.renderContextBar(app.state, "lager", it ? it.id : "") +
      '<div class="action-bar">' +
        (it ? '<button type="button" class="btn sm danger" onclick="REMK_MOD_LAGER.delStock(\'' + it.id + '\')">Löschen</button>' : '<span></span>') +
        '<div class="action-bar-right"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button type="button" class="btn primary" onclick="REMK_MOD_LAGER.saveStock(\'' + (editId || "") + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(it ? "Vorrat bearbeiten" : "Neuer Vorrats-Artikel", body);
  }

  function saveStock(editId) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var name = (document.getElementById("f_st_n").value || "").trim();
    if (!name) return;
    if (!editId && (app.state.lager || []).length >= 10 && typeof app.requireFeature === "function" && !app.requireFeature("stock_unlimited")) return;
    var data = {
      name: name,
      location: global.REMK_BRIDGE.learnTerm(app.state, "stockLoc", document.getElementById("f_st_l").value) || "Vorrat",
      qty: roundQty2(document.getElementById("f_st_q").value),
      unit: normStockUnitV4437(document.getElementById("f_st_u").value || "Stk"),
      packSize: roundQty2((document.getElementById("f_st_pack") && document.getElementById("f_st_pack").value) || "1") || 1,
      minQty: roundQty2(document.getElementById("f_st_m").value),
      mhd: document.getElementById("f_st_d").value || "",
      retrieveAt: (document.getElementById("f_st_ret") && document.getElementById("f_st_ret").value) || "",
      ean: (function () { var rv = String((document.getElementById("f_st_ean") && document.getElementById("f_st_ean").value) || "").trim(); return rv ? (global.REMK_BRIDGE.normBarcode(rv) || rv) : ""; })(),
      autoRelist: (!B.canUseFeature || B.canUseFeature(app.state, "stock_unlimited")) && !!(document.getElementById("f_st_ar") && document.getElementById("f_st_ar").checked),
      updatedAt: global.REMK_BRIDGE.nowIso()
    };
    if (data.ean && typeof global.REMK_BRIDGE.linkEanToPriceBook === "function") {
      global.REMK_BRIDGE.linkEanToPriceBook(app.state, data.name, data.ean, { unit: data.unit, packSize: data.packSize, targetLocation: data.location });
    }
    if (editId) {
      var ex = app.state.lager.find(function (x) { return x.id === editId; });
      if (ex) Object.assign(ex, data);
    } else app.state.lager.unshift(Object.assign({ id: global.REMK_BRIDGE.uid("st"), dept: "Vorrat" }, data));
    app.closeSheet(true);
        if (data.retrieveAt) {
      var stRefId = editId || (app.state.lager[0] && app.state.lager[0].id) || "";
      app.state.aufgaben = app.state.aufgaben || [];
      var exRet = app.state.aufgaben.find(function (t) { return t && t.sourceLagerId === stRefId && t.status !== "done"; });
      var retTitle = data.name + " aus " + data.location + " auslagern";
      if (exRet) {
        exRet.title = retTitle;
        exRet.dueAt = data.retrieveAt;
      } else {
        var uAct = app.getActiveUser();
        app.state.aufgaben.unshift({
          id: global.REMK_BRIDGE.uid("t"), type: "task", title: retTitle,
          checklist: [], assignees: [uAct.id], teamRule: "one_enough", priority: "normal",
          status: "open", createdAt: global.REMK_BRIDGE.nowIso(), createdBy: uAct.id,
          dueAt: data.retrieveAt, completedAt: "", completedBy: "",
          recurrence: "once", requiresReview: false, assetId: "", sourceLagerId: stRefId,
          visibility: "family", costEur: 0, photoId: ""
        });
      }
    }
    app.commit("Vorrat gespeichert");
  }

  function delStock(id) {
    global.REMK_APP.state.lager = (global.REMK_APP.state.lager || []).filter(function (x) { return x.id !== id; });
    global.REMK_APP.closeSheet(true);
    global.REMK_APP.commit("Vorrat entfernt");
  }


  // v42.2 BARCODE-SCANNER + PREISBUCH-KOPPLUNG
  var _scanState = {
    stream: null, rafId: 0, active: false, torchOn: false,
    continuous: false, instantDeduct: false,
    mode: "shop", onPick: null, lookupSeq: 0,
    lastEan: "", lastFormat: "", qty: 1, packSize: 1, unit: "Stk", itemData: null
  };

  // ---- RE:MK v44.3.7: PACKUNGSGRÖSSE & TEILMENGEN-HELFER ----
  function roundQty2(v) {
    var n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    if (isNaN(n) || n < 0) return 0;
    return Math.round(n * 100) / 100;
  }

  function fmtQtyNum(v) {
    var n = roundQty2(v);
    if (Math.abs(n - Math.round(n)) < 0.001) return String(Math.round(n));
    return String(n).replace(".", ",");
  }

  function normStockUnitV4437(u) {
    var raw = String(u || "").trim();
    if (!raw) return "Stk";
    var low = raw.toLowerCase().replace(/\.$/, "");
    if (low === "kg" || low === "kilo" || low === "kilogramm") return "kg";
    if (low === "g" || low === "gr" || low === "gramm") return "g";
    if (low === "l" || low === "ltr" || low === "liter") return "L";
    if (low === "ml" || low === "milliliter") return "ml";
    if (low === "cl") return "ml";
    if (low === "stk" || low === "st" || low === "stück" || low === "stueck" || low === "pcs" || low === "x") return "Stk";
    if (low === "pack" || low === "pkg" || low === "pck" || low === "packung" || low === "beutel") return "Pack";
    if (low === "fl" || low === "flasche" || low === "flaschen") return "Fl";
    if (low === "dose" || low === "dosen") return "Dose";
    if (low === "tab" || low === "tabs" || low === "kapseln" || low === "kapsel") return "Tabs";
    if (low === "rolle" || low === "rollen") return "Rollen";
    return raw.slice(0, 10);
  }

  function parsePackInfoV4437(qtyTxt, nameTxt) {
    var src = (String(qtyTxt || "") + " " + String(nameTxt || "")).trim();
    if (!src) return { packSize: 1, unit: "Stk", detected: false };

    // 1. Multipack (z. B. 12 x 85 g Katzenfutter, 6x1,5 L Wasser) -> Einzelpackungen in Stk
    var mp = src.match(/\b(\d{1,3})\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|cl|l|ltr)\b/i);
    if (mp) {
      var cnt = parseInt(mp[1], 10) || 1;
      if (cnt >= 2 && cnt <= 200) return { packSize: cnt, unit: "Stk", detected: true };
    }

    // 2. Gewicht / Volumen (z. B. 4 kg Kartoffeln, 500 g Nudeln, 1,5 L Milch)
    var wv = src.match(/\b(\d+(?:[.,]\d+)?)\s*(kg|kilo|g|gr|gramm|ml|cl|l|ltr|liter)\b/i);
    if (wv) {
      var val = roundQty2(wv[1]);
      var rawU = wv[2].toLowerCase();
      if (rawU === "cl") { val = roundQty2(val * 10); rawU = "ml"; }
      var nu = normStockUnitV4437(rawU);
      if (val > 0) return { packSize: val, unit: nu, detected: true };
    }

    // 3. Stückzahl-Packung (z. B. 100 Stk Schrauben, 40 Tabs, 8 Rollen)
    var sc = src.match(/\b(\d{1,4})\s*(stk\.?|st\.?|stück|stueck|tabs?|kapseln?|beutel|rollen?|dosen?|flaschen?|pcs)\b/i);
    if (sc) {
      var sVal = parseInt(sc[1], 10) || 1;
      if (sVal >= 1) return { packSize: sVal, unit: normStockUnitV4437(sc[2]), detected: true };
    }

    return { packSize: 1, unit: "Stk", detected: false };
  }

  function getSmartStockUnitConfig(unit, currentQty, packSize) {
    var u = normStockUnitV4437(unit);
    var cur = roundQty2(currentQty);
    var ps = roundQty2(packSize) || 1;
    var cfg = { unit: u, step: 1, quickStep: 1, chips: [{ v: 1, l: "1" }, { v: 2, l: "2" }, { v: 3, l: "3" }] };

    if (u === "kg") {
      cfg = {
        unit: "kg", step: 0.25, quickStep: 0.5,
        chips: [{ v: 0.25, l: "0,25 kg" }, { v: 0.5, l: "0,5 kg" }, { v: 1, l: "1 kg" }, { v: 2, l: "2 kg" }]
      };
    } else if (u === "g") {
      cfg = {
        unit: "g", step: 30, quickStep: 100,
        chips: [{ v: 30, l: "30 g" }, { v: 50, l: "50 g" }, { v: 100, l: "100 g" }, { v: 250, l: "250 g" }, { v: 500, l: "500 g" }]
      };
    } else if (u === "L") {
      cfg = {
        unit: "L", step: 0.25, quickStep: 0.5,
        chips: [{ v: 0.25, l: "0,25 L" }, { v: 0.5, l: "0,5 L" }, { v: 1, l: "1 L" }]
      };
    } else if (u === "ml") {
      cfg = {
        unit: "ml", step: 50, quickStep: 100,
        chips: [{ v: 50, l: "50 ml" }, { v: 100, l: "100 ml" }, { v: 250, l: "250 ml" }, { v: 500, l: "500 ml" }]
      };
    } else if (u === "Pack" || u === "Fl") {
      if (cur > 0 && cur <= 2 && ps <= 1) {
        cfg = {
          unit: u, step: 0.25, quickStep: 0.5,
          chips: [{ v: 0.25, l: "¼ " + u }, { v: 0.5, l: "½ " + u }, { v: 1, l: "1 " + u }]
        };
      } else {
        cfg = {
          unit: u, step: 0.5, quickStep: 1,
          chips: [{ v: 0.5, l: "½ " + u }, { v: 1, l: "1 " + u }, { v: 2, l: "2 " + u }]
        };
      }
    } else if (cur > 15 || ps > 15) {
      cfg = {
        unit: u, step: 1, quickStep: 5,
        chips: [{ v: 1, l: "1 " + u }, { v: 5, l: "5 " + u }, { v: 10, l: "10 " + u }, { v: 20, l: "20 " + u }]
      };
    } else {
      cfg = {
        unit: u, step: 1, quickStep: 1,
        chips: [{ v: 1, l: "1 " + u }, { v: 2, l: "2 " + u }, { v: 3, l: "3 " + u }]
      };
    }

    if (cur > 0) {
      var filtered = cfg.chips.filter(function (c) { return c.v < cur; });
      if (!filtered.length && cur >= cfg.step) filtered = [{ v: roundQty2(cur / 2), l: fmtQtyNum(cur / 2) + " " + u }];
      cfg.chips = filtered.slice(0, 4);
      if (cfg.quickStep > cur) cfg.quickStep = cur;
    }
    return cfg;
  }


  function mapOffCategoryToDept(prod, hintSource) {
    var raw = String((prod && Array.isArray(prod.categories_tags) ? prod.categories_tags.join(" ") : "") || "") + " " +
              String((prod && prod.categories) || "") + " " +
              String((prod && prod.category) || "") + " " +
              String((prod && (prod.product_name_de || prod.product_name || prod.title)) || "");
    var low = raw.toLowerCase();
    if (/schraub|dübel|duebel|bohrer|farbe|lack|kleber|werkzeug|filter|dichtung|batterie|lampe|led|kabel|säge|hardware|tool|paint|automotive|wischer|öl|motor/.test(low)) return "Baumarkt";
    if (/apotheke|tablette|salbe|pflaster|verband|medizin|pharma|vitamin|pzn/.test(low)) return "Apotheke";
    if (hintSource === "opff" || /tier|hund|katze|futter|streu|pet/.test(low)) return "Tierbedarf";
    if (/elektronik|drucker|patrone|toner|usb|akku|electronic|office|papier|ordner|stift/.test(low)) return "Büro/Technik";
    if (/milch|joghurt|käse|kaese|butter|quark|sahne|fleisch|wurst|fisch|schinken|tofu|dairy|cheese|meat|refrigerated/.test(low)) return "Kühlregal";
    if (/wasser|saft|cola|bier|wein|limo|tee|kaffee|drink|beverage|soda|juice|water/.test(low)) return "Getränke";
    if (/apfel|banane|obst|gemüse|gemuese|salat|tomate|kartoffel|fruit|vegetable|produce/.test(low)) return "Obst & Gemüse";
    if (hintSource === "obf" || /shampoo|seife|waschmittel|spül|reiniger|klopapier|toilettenpapier|zahnpasta|windel|creme|duschgel|deo|hygiene|cosmetic|beauty|household|cleaning/.test(low)) return "Drogerie/Haushalt";
    if (/tiefkühl|tiefkuehl|eis|pizza|frozen/.test(low)) return "Tiefkühl";
    if (/brot|brötchen|gebäck|kuchen|bakery|bread/.test(low)) return "Bäckerei";
    if (hintSource === "opf" || hintSource === "upc") return "Haushalt/Non-Food";
    return "Vorrat";
  }

  function mapDeptToTargetLoc(dept) {
    if (dept === "Kühlregal" || dept === "Obst & Gemüse") return "Kühlschrank";
    if (dept === "Tiefkühl") return "Tiefkühler";
    if (dept === "Drogerie/Haushalt" || dept === "Haushalt/Non-Food") return "Haushalt";
    if (dept === "Baumarkt") return "Werkstatt";
    if (dept === "Apotheke") return "Hausapotheke";
    if (dept === "Büro/Technik") return "Büro";
    if (dept === "Getränke" || dept === "Tierbedarf") return "Keller";
    return "Vorrat";
  }

  function mapDeptToStore(dept, fallbackStore) {
    if (dept === "Baumarkt") return "Baumarkt";
    if (dept === "Drogerie/Haushalt") return "Drogerie";
    if (dept === "Apotheke") return "Apotheke";
    if (dept === "Büro/Technik") return "Technik/Online";
    return fallbackStore || (storeFilter !== "all" ? storeFilter : "Supermarkt");
  }

  function stopBarcodeScanner() {
    _scanState.active = false;
    _scanState.torchOn = false;
    if (_scanState.rafId) { try { cancelAnimationFrame(_scanState.rafId); } catch (e) {} _scanState.rafId = 0; }
    if (_scanState.stream) {
      try { _scanState.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      _scanState.stream = null;
    }
    var ov = document.getElementById("remk-scan-overlay");
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function toggleScanTorch() {
    try {
      if (!_scanState.stream) return;
      var track = _scanState.stream.getVideoTracks()[0];
      if (!track || !track.applyConstraints) { global.REMK_APP.toast("Taschenlampe nicht verfügbar."); return; }
      _scanState.torchOn = !_scanState.torchOn;
      track.applyConstraints({ advanced: [{ torch: _scanState.torchOn }] }).catch(function () { _scanState.torchOn = false; });
      var b = document.getElementById("remk-scan-torch-btn");
      if (b) b.classList.toggle("active", _scanState.torchOn);
    } catch (e) {}
  }

  function setScanMode(m) {
    if (m !== "shop" && m !== "stock_in" && m !== "stock_out") return;
    _scanState.mode = m;
    document.querySelectorAll(".scan-mode-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-mode") === m);
    });
    if (_scanState.itemData && !document.getElementById("remk-scan-overlay")) {
      var nEl = document.getElementById("f_sc_name");
      if (nEl && String(nEl.value || "").trim()) _scanState.itemData.name = String(nEl.value).trim();
      var eEl = document.getElementById("f_sc_ean");
      if (eEl && String(eEl.value || "").trim()) _scanState.itemData.ean = String(eEl.value).trim();
      openScanConfirmSheet(_scanState.itemData);
    }
  }

  function pickEanForInput(inputId) {
    openBarcodeScanner("pick_ean", function (code) {
      var el = document.getElementById(inputId);
      if (el) el.value = code;
      global.REMK_APP.toast("Code übernommen: " + code);
    });
  }

  function openBarcodeScanner(mode, onPickCb) {
    var app = global.REMK_APP;
    var targetMode = mode || (subView === "stock" ? "stock_in" : "shop");
    if ((targetMode === "stock_in" || targetMode === "stock_out") && app && typeof app.requireFeature === "function" && !app.requireFeature("barcode_parts")) return;
    stopBarcodeScanner();
    _scanState.mode = targetMode;
    _scanState.onPick = (targetMode === "pick_ean" && typeof onPickCb === "function") ? onPickCb : null;
    if (targetMode !== "pick_ean") {
      try { app.closeSheet(true); } catch (e) {}
    }

    var modeBarHtml = targetMode !== "pick_ean"
      ? '<div class="scan-mode-bar">' +
          '<button type="button" class="scan-mode-btn ' + (targetMode === "shop" ? "active" : "") + '" data-mode="shop" onclick="REMK_MOD_LAGER.setScanMode(\'shop\')">Einkauf</button>' +
          '<button type="button" class="scan-mode-btn ' + (targetMode === "stock_in" ? "active" : "") + '" data-mode="stock_in" onclick="REMK_MOD_LAGER.setScanMode(\'stock_in\')">Vorrat +</button>' +
          '<button type="button" class="scan-mode-btn ' + (targetMode === "stock_out" ? "active" : "") + '" data-mode="stock_out" onclick="REMK_MOD_LAGER.setScanMode(\'stock_out\')">Vorrat −</button>' +
        '</div>'
      : '<div style="padding:6px 14px;font-size:0.76rem;color:#cbd5e1;text-align:center;background:#0f172a;">Barcode, QR-Code, DataMatrix oder Code39 scannen</div>';

    var ov = document.createElement("div");
    ov.id = "remk-scan-overlay";
    ov.className = "scan-overlay";
    ov.innerHTML =
      '<div class="scan-head"><strong style="font-size:0.95rem;">Multi-Scanner</strong>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="remk-scan-torch-btn" class="pill-btn" onclick="REMK_MOD_LAGER.toggleScanTorch()">Licht</button>' +
          '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.stopBarcodeScanner()">✕</button>' +
        '</div></div>' +
      modeBarHtml +
      '<div class="scan-viewport"><video id="remk-scan-video" autoplay playsinline muted></video>' +
        '<div class="scan-reticle"><div class="scan-laser"></div></div>' +
        '<div id="remk-scan-status" class="scan-status">Kamera startet… EAN, QR, DataMatrix oder Code39 ins Zielfeld</div></div>' +
      '<div class="scan-manual-bar">' +
        '<input type="text" id="remk-scan-manual-ean" class="input" placeholder="EAN, PZN, Code39 oder Artikel-Code…">' +
        '<button type="button" class="btn primary sm" onclick="REMK_MOD_LAGER.submitManualEan()">Prüfen</button></div>';
    document.body.appendChild(ov);
    _scanState.active = true;

    var videoEl = document.getElementById("remk-scan-video");
    var statusEl = document.getElementById("remk-scan-status");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusEl) statusEl.textContent = "Kamera nicht verfügbar — Code unten eintippen.";
      return;
    }

    var desiredFormats = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code", "data_matrix"];

    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(function (stream) {
        if (!_scanState.active) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        _scanState.stream = stream;
        if (videoEl) { videoEl.srcObject = stream; videoEl.play().catch(function () {}); }
        if (typeof global.BarcodeDetector !== "function") {
          if (statusEl) statusEl.textContent = "iOS/Safari unterstützt Live-Barcode nicht direkt — Code unten eintippen oder Etikett-Foto nutzen.";
          return;
        }
        var initDetector = (typeof global.BarcodeDetector.getSupportedFormats === "function")
          ? global.BarcodeDetector.getSupportedFormats().then(function (supported) {
              var use = desiredFormats.filter(function (f) { return supported.indexOf(f) >= 0; });
              return use.length ? new global.BarcodeDetector({ formats: use }) : new global.BarcodeDetector();
            }).catch(function () { return new global.BarcodeDetector(); })
          : Promise.resolve(new global.BarcodeDetector());

        initDetector.then(function (detector) {
          if (!_scanState.active) return;
          if (statusEl) statusEl.textContent = "Bereit — EAN, QR, DataMatrix & Code39 aktiv";
          var lastCheck = 0;
          function scanLoop(ts) {
            if (!_scanState.active) return;
            if (ts - lastCheck >180 && videoEl && videoEl.readyState >= 2) {
              lastCheck = ts;
              detector.detect(videoEl).then(function (codes) {
                if (!_scanState.active || !codes || !codes.length) return;
                var rawVal = String(codes[0].rawValue || "").trim();
                var fmt = String(codes[0].format || "");
                var norm = global.REMK_BRIDGE.normBarcode(rawVal);
                if (norm && norm.length >= 4) {
                  try { if (navigator.vibrate) navigator.vibrate(45); } catch (e) {}
                  stopBarcodeScanner();
                  handleDetectedCode(norm, fmt);
                }
              }).catch(function () {});
            }
            _scanState.rafId = requestAnimationFrame(scanLoop);
          }
          _scanState.rafId = requestAnimationFrame(scanLoop);
        });
      }).catch(function () {
        if (statusEl) statusEl.textContent = "Kamera-Zugriff verweigert — Code manuell eingeben.";
      });
  }

  function handleDetectedCode(code, fmt) {
    if (_scanState.mode === "pick_ean" && typeof _scanState.onPick === "function") {
      var cb = _scanState.onPick;
      _scanState.onPick = null;
      cb(code, fmt || "");
      return;
    }
    resolveScannedEan(code, fmt || "");
  }

  function submitManualEan() {
    var inp = document.getElementById("remk-scan-manual-ean");
    var norm = global.REMK_BRIDGE.normBarcode((inp && inp.value) || "");
    if (!norm || norm.length < 4) { global.REMK_APP.toast("Bitte gültigen Code (mind. 4 Zeichen) eingeben."); return; }
    stopBarcodeScanner();
    handleDetectedCode(norm, "manual");
  }

  function fetchJsonTimeout(url, ms) {
    return new Promise(function (resolve) {
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var tId = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} resolve(null); }, ms || 3500) : 0;
      fetch(url, ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (tId) clearTimeout(tId); resolve(j); })
        .catch(function () { if (tId) clearTimeout(tId); resolve(null); });
    });
  }

  function cleanBarcodeProductNameV44611(rawName, ean) {
    var s = String(rawName || "").trim();
    if (!s) return "";
    // 1. Eingebettete EAN-/GTIN-Barcodes (8-14 Ziffern) sauber entfernen
    if (ean) {
      var eanDigits = String(ean).replace(/\D+/g, "");
      if (eanDigits.length >= 8) s = s.split(eanDigits).join(" ");
    }
    s = s.replace(/\b\d{8,14}\b/g, " ");
    // 2. Doppelte Wörter/Produktnamen bereinigen (z. B. "H-Vollmilch ... H-Vollmilch")
    var words = s.replace(/[|·]+/g, " ").replace(/\s+/g, " ").trim().split(" ");
    var seenLong = {};
    var out = [];
    words.forEach(function (w) {
      var low = w.toLowerCase().replace(/^[,.;:()]+|[,.;:()]+$/g, "");
      if (!low) return;
      if (low.length >= 4 && !/^\d/.test(low)) {
        if (seenLong[low]) return;
        seenLong[low] = true;
      }
      out.push(w);
    });
    return out.join(" ").replace(/\s+([,.;:])/g, "$1").replace(/\s+/g, " ").trim();
  }

  function parseOpenFactsProduct(json, sourceKey, ean, defStore) {
    if (!json || json.status !== 1 || !json.product) return null;
    var p = json.product;
    var pName = cleanBarcodeProductNameV44611(p.product_name_de || p.product_name || p.generic_name_de || p.generic_name || "", ean);
    var brand = cleanBarcodeProductNameV44611(String(p.brands || "").split(",")[0], ean);
    var qtyTxt = String(p.quantity || "").trim();
    var fullName = pName || brand || "";
    if (brand && pName && pName.toLowerCase().indexOf(brand.toLowerCase()) < 0) fullName = brand + " " + pName;
    if (fullName && qtyTxt && fullName.toLowerCase().indexOf(qtyTxt.toLowerCase()) < 0) fullName = fullName + " " + qtyTxt;
    fullName = cleanBarcodeProductNameV44611(fullName, ean);
    if (!fullName) return null;
    var dept = mapOffCategoryToDept(p, sourceKey);
    var pk = parsePackInfoV4437(qtyTxt, fullName);
    return {
      ean: ean, source: sourceKey, name: fullName, dept: dept,
      targetLocation: mapDeptToTargetLoc(dept), store: mapDeptToStore(dept, defStore),
      unit: pk.unit, packSize: pk.packSize, price: null
    };
  }

  // ---- 5-STUFEN-ERKENNUNG (0-€-Kaskade für alle Sortimente) ----
  async function resolveScannedEan(rawCode, detectedFormat) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var ean = B.normBarcode(rawCode) || String(rawCode || "").trim();
    var seq = ++_scanState.lookupSeq;
    _scanState.lastEan = ean;
    _scanState.lastFormat = detectedFormat || "";
    _scanState.qty = 1;
    var defStore = storeFilter !== "all" ? storeFilter : "Supermarkt";

    // STUFE 1A: Objekt-Ersatzteile (Haus, Auto, Geräte — 0 ms offline)
    var partHit = typeof B.findAssetPartByEan === "function" ? B.findAssetPartByEan(app.state, ean) : null;
    if (partHit && partHit.part) {
      var pt = partHit.part;
      var fullPartName = pt.name + (pt.spec ? (" (" + pt.spec + ")") : "");
      var pDept = pt.dept || "Baumarkt";
      var stMatch = B.findStockByEan(app.state, ean) || B.findStockMatch(app.state, fullPartName);
      var infoPart = {
        ean: ean, source: "assetPart", assetId: partHit.asset.id, assetName: partHit.asset.name,
        name: fullPartName, dept: pDept, targetLocation: (stMatch && stMatch.location) || mapDeptToTargetLoc(pDept),
        store: pDept, unit: (stMatch && stMatch.unit) || "Stk",
        price: pt.priceEur >0 ? pt.priceEur : null, stockHit: stMatch,
        partRef: pt, partQty: (pt.qty != null && pt.qty !== "" ? parseFloat(pt.qty) || 0 : null),
        partMinQty: parseFloat(pt.minQty) || 0
      };
      if (_scanState.mode === "stock_out" && _scanState.instantDeduct && (stMatch || infoPart.partQty !== null)) {
        executeInstantStockOut(stMatch, infoPart);
        return;
      }
      openScanConfirmSheet(infoPart);
      return;
    }

    // STUFE 1B: Vorrat / Lager (0 ms offline)
    var stHit = typeof B.findStockByEan === "function" ? B.findStockByEan(app.state, ean) : null;
    var pbHit = typeof B.findPriceEntryByEan === "function" ? B.findPriceEntryByEan(app.state, ean) : null;
    if (stHit) {
      var stDept = stHit.dept || (pbHit && pbHit.lastDept) || "Vorrat";
      var infoSt = {
        ean: ean, source: "stock", name: stHit.name || "",
        dept: stDept, targetLocation: stHit.location || mapDeptToTargetLoc(stDept),
        store: (pbHit && pbHit.lastStore) || mapDeptToStore(stDept, defStore),
        unit: stHit.unit || (pbHit && pbHit.unit) || "Stk",
        packSize: roundQty2(stHit.packSize || (pbHit && pbHit.packSize) || parsePackInfoV4437("", stHit.name).packSize) || 1,
        minQty: stHit.minQty || 1, mhd: stHit.mhd || "",
        price: pbHit && pbHit.basePrice >0 ? pbHit.basePrice : null,
        stockHit: stHit
      };
      if (_scanState.mode === "stock_out" && _scanState.instantDeduct) {
        executeInstantStockOut(stHit, infoSt);
        return;
      }
      openScanConfirmSheet(infoSt);
      return;
    }

    // STUFE 1C: Familien-Preisbuch (0 ms offline)
    if (pbHit) {
      var pbStock = pbHit.name ? B.findStockMatch(app.state, pbHit.name) : null;
      var infoPb = {
        ean: ean, source: "priceBook", name: pbHit.name || "",
        dept: pbHit.lastDept || pbHit.dept || "Vorrat",
        targetLocation: pbHit.lastLoc || pbHit.targetLocation || mapDeptToTargetLoc(pbHit.lastDept || "Vorrat"),
        store: pbHit.lastStore || pbHit.store || defStore,
        unit: pbHit.unit || "Pack",
        packSize: roundQty2((pbStock && pbStock.packSize) || pbHit.packSize || parsePackInfoV4437("", pbHit.name).packSize) || 1,
        price: pbHit.basePrice >0 ? pbHit.basePrice : (pbHit.promoLow >0 ? pbHit.promoLow : null),
        stockHit: pbStock
      };
      if (_scanState.mode === "stock_out" && _scanState.instantDeduct && pbStock) {
        executeInstantStockOut(pbStock, infoPb);
        return;
      }
      openScanConfirmSheet(infoPb);
      return;
    }

    // Online-Kaskade (Stufen 2–4) nur bei numerischer EAN/UPC/GTIN (8–14 Stellen)
    var digitsOnly = /^\d{8,14}$/.test(ean) ? ean : "";
    if (navigator.onLine !== false && digitsOnly) {
      app.toast("Suche Produkt (Lebensmittel, Drogerie, Non-Food)…");

      // STUFE 2: OpenFoodFacts (Lebensmittel)
      var offJson = await fetchJsonTimeout("https://world.openfoodfacts.org/api/v0/product/" + encodeURIComponent(digitsOnly) + ".json", 3200);
      if (seq !== _scanState.lookupSeq) return;
      var hit2 = parseOpenFactsProduct(offJson, "off", ean, defStore);
      if (hit2) { openScanConfirmSheet(hit2); return; }

      // STUFE 3: OpenPetFoodFacts (Tierfutter), OpenBeautyFacts & OpenProductsFacts parallel
      var s3 = await Promise.all([
        fetchJsonTimeout("https://world.openpetfoodfacts.org/api/v0/product/" + encodeURIComponent(digitsOnly) + ".json", 3200),
        fetchJsonTimeout("https://world.openbeautyfacts.org/api/v0/product/" + encodeURIComponent(digitsOnly) + ".json", 3200),
        fetchJsonTimeout("https://world.openproductsfacts.org/api/v0/product/" + encodeURIComponent(digitsOnly) + ".json", 3200)
      ]);
      if (seq !== _scanState.lookupSeq) return;
      var hit3 = parseOpenFactsProduct(s3[0], "opff", ean, defStore) || parseOpenFactsProduct(s3[1], "obf", ean, defStore) || parseOpenFactsProduct(s3[2], "opf", ean, defStore);
      if (hit3) { openScanConfirmSheet(hit3); return; }

      // STUFE 4: UPCitemdb Free-Tier (Baumarkt, Elektronik, Büro, Spielzeug)
      var upcJson = await fetchJsonTimeout("https://api.upcitemdb.com/prod/trial/lookup?upc=" + encodeURIComponent(digitsOnly), 3200);
      if (seq !== _scanState.lookupSeq) return;
      if (upcJson && Array.isArray(upcJson.items) && upcJson.items.length) {
        var it4 = upcJson.items[0];
        var t4 = String(it4.title || "").trim();
        var b4 = String(it4.brand || "").trim();
        var name4 = cleanBarcodeProductNameV44611(t4 || b4, ean);
        if (b4 && t4 && t4.toLowerCase().indexOf(b4.toLowerCase()) < 0) name4 = cleanBarcodeProductNameV44611(b4 + " " + t4, ean);
        if (name4) {
          var dept4 = mapOffCategoryToDept({ title: name4, category: it4.category || "" }, "upc");
          var pk4 = parsePackInfoV4437("", name4);
          openScanConfirmSheet({
            ean: ean, source: "upc", name: name4, dept: dept4,
            targetLocation: mapDeptToTargetLoc(dept4), store: mapDeptToStore(dept4, defStore),
            unit: pk4.unit, packSize: pk4.packSize, price: null
          });
          return;
        }
      }
    }

    // STUFE 5: Unbekannter Code ->Bestätigungs-Sheet mit KI-Etiketten-Foto-Fallback & Selbstlernen
    openScanConfirmSheet({
      ean: ean, source: navigator.onLine === false ? "offline" : "manual",
      name: "", dept: "Vorrat", targetLocation: "Vorrat", store: defStore, unit: "Stk", price: null
    });
  }

  function autoRelistFromStock(app, stockItem, ean, priceHint) {
    var B = global.REMK_BRIDGE;
    if (B.canUseFeature && !B.canUseFeature(app.state, "stock_unlimited")) return false;
    if (!stockItem || !(stockItem.minQty >0) || stockItem.qty >= stockItem.minQty || stockItem.autoRelist === false) return false;
    var exists = (app.state.einkauf || []).find(function (s) {
      if (!s || s.promoOnly) return false;
      if (ean && s.ean && B.barcodeMatches(s.ean, ean)) return true;
      return B.normPriceKey(s.name) === B.normPriceKey(stockItem.name);
    });
    if (exists) return false;
    var pb = B.getPriceEntry(app.state, stockItem.name);
    var unit = stockItem.unit || (pb && pb.unit) || "Stk";
    var packSz = roundQty2(stockItem.packSize || (pb && pb.packSize)) || 0;
    var deficit = Math.max(0.25, roundQty2((parseFloat(stockItem.minQty) || 1) - (parseFloat(stockItem.qty) || 0)));
    var relistQty = packSz > 0 ? roundQty2(Math.max(1, Math.ceil(deficit / packSz)) * packSz) : Math.max(1, Math.ceil(deficit));
    var dept = stockItem.dept || (pb && pb.lastDept) || "Vorrat";
    app.state.einkauf.unshift({
      id: B.uid("sh"),
      name: stockItem.name,
      ean: ean || stockItem.ean || "",
      amount: B.formatAmountParts(relistQty, unit),
      qty: relistQty,
      unit: unit,
      packSize: packSz > 0 ? packSz : 1,
      store: (pb && pb.lastStore) || mapDeptToStore(dept, "Supermarkt"),
      dept: dept,
      estPrice: priceHint || (pb && pb.basePrice >0 ? pb.basePrice : null),
      actualPrice: null,
      isPromo: false,
      priceMode: (pb && pb.priceMode) || "unit",
      promoOnly: false,
      checked: false,
      origin: "min_stock",
      targetLocation: stockItem.location || "Vorrat"
    });
    B.pushShoppingTo360(app.state);
    return true;
  }

  function executeInstantStockOut(stHit, info) {
    var app = global.REMK_APP;
    if (stHit) {
      var uCfg = getSmartStockUnitConfig(stHit.unit || (info && info.unit) || "Stk", stHit.qty, stHit.packSize || (info && info.packSize) || 1);
      var deduct = uCfg.quickStep || 1;
      stHit.qty = Math.max(0, roundQty2((parseFloat(stHit.qty) || 0) - deduct));
      stHit.updatedAt = global.REMK_BRIDGE.nowIso();
      if (info && info.ean && !stHit.ean) stHit.ean = info.ean;
      if (info && info.partRef && info.partRef.qty != null && info.partRef.qty !== "") {
        info.partRef.qty = Math.max(0, roundQty2((parseFloat(info.partRef.qty) || 0) - deduct));
      }
      var relisted = autoRelistFromStock(app, stHit, (info && info.ean) || stHit.ean, info && info.price);
      app.commit("−" + fmtQtyNum(deduct) + " " + uCfg.unit + " " + stHit.name + " (Rest: " + fmtQtyNum(stHit.qty) + " " + uCfg.unit + ")" + (relisted ? " → auf Einkaufsliste!" : ""));
    } else if (info && info.partRef) {
      var curQ = parseFloat(info.partRef.qty) || 0;
      var newQ = Math.max(0, Math.round((curQ - 1) * 10) / 10);
      info.partRef.qty = newQ;
      var fakeStock = { name: info.name, qty: newQ, minQty: parseFloat(info.partRef.minQty) || 0, unit: info.partRef.unit || "Stk", dept: info.dept || "Baumarkt", location: "Werkstatt", autoRelist: true };
      var rel2 = autoRelistFromStock(app, fakeStock, info.ean, info.price);
      app.commit("−1× " + info.name + " (Rest: " + newQ + " Stk)" + (rel2 ? " → auf Einkaufsliste!" : ""));
    }
    if (_scanState.continuous) setTimeout(function () { openBarcodeScanner("stock_out"); }, 480);
  }

  function openScanConfirmSheet(info) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var canFinance = isParentOrAdmin(app);
    _scanState.itemData = info;
    var mode = _scanState.mode || "shop";

    var srcMap = {
      assetPart: '<span class="tag orange">Ersatzteil · ' + esc(info.assetName || "Objekt") + '</span>',
      stock: '<span class="tag emerald">Vorrat (offline)</span>',
      priceBook: '<span class="tag emerald">Preisbuch (offline)</span>',
      off: '<span class="tag cyan">OpenFoodFacts</span>',
      opff: '<span class="tag cyan">OpenPetFoodFacts</span>',
      obf: '<span class="tag cyan">OpenBeautyFacts</span>',
      opf: '<span class="tag cyan">OpenProductsFacts</span>',
      upc: '<span class="tag cyan">Non-Food-Datenbank</span>',
      offline: '<span class="tag orange">Offline · Neu</span>',
      manual: '<span class="tag orange">Neu anlegen</span>'
    };
    var srcBadge = srcMap[info.source] || srcMap.manual;

    var stockHit = info.stockHit || B.findStockByEan(app.state, info.ean) || (info.name ? B.findStockMatch(app.state, info.name) : null);
    info.stockHit = stockHit;
    var effQty = stockHit ? roundQty2(stockHit.qty) : (info.partQty !== null && info.partQty !== undefined ? roundQty2(info.partQty) : null);
    var effMin = stockHit ? roundQty2(stockHit.minQty) : roundQty2(info.partMinQty);
    var parsedPk = parsePackInfoV4437("", info.name || "");
    var effUnit = normStockUnitV4437((stockHit && stockHit.unit) || info.unit || (parsedPk.detected ? parsedPk.unit : "Stk"));
    var effPack = roundQty2((stockHit && stockHit.packSize) || info.packSize || (parsedPk.detected ? parsedPk.packSize : 1)) || 1;
    _scanState.unit = effUnit;
    _scanState.packSize = effPack;

    var uCfg = getSmartStockUnitConfig(effUnit, effQty !== null ? effQty : effPack, effPack);
    _scanState.qty = mode === "stock_out" ? (uCfg.quickStep || 1) : 1;

    var stockHint = stockHit
      ? '<div class="tag emerald" style="margin-bottom:10px;display:inline-flex;">Bestand: ' + esc(fmtQtyNum(stockHit.qty) + " " + effUnit + " · " + (stockHit.location || "Vorrat")) + (effMin > 0 ? (' · Min ' + fmtQtyNum(effMin)) : '') + (effPack > 1 ? (' · Packung ' + fmtQtyNum(effPack) + ' ' + esc(effUnit)) : '') + '</div>'
      : (info.partRef && effQty !== null
          ? '<div class="tag emerald" style="margin-bottom:10px;display:inline-flex;">Ersatzteil-Bestand: ' + esc(fmtQtyNum(effQty) + " " + effUnit + " · " + (info.assetName || "Objekt")) + (effMin > 0 ? (' · Min ' + fmtQtyNum(effMin)) : '') + '</div>'
          : (mode === "stock_out" ? '<div class="tag amber" style="margin-bottom:10px;display:inline-flex;">Noch kein Bestand hinterlegt</div>' : ''));

    var modeTabs =
      '<div class="cal-seg-3" style="margin-bottom:10px;">' +
        '<button type="button" class="' + (mode === "shop" ? "active" : "") + '" onclick="REMK_MOD_LAGER.setScanMode(\'shop\')">Einkauf</button>' +
        '<button type="button" class="' + (mode === "stock_in" ? "active" : "") + '" onclick="REMK_MOD_LAGER.setScanMode(\'stock_in\')">Vorrat +</button>' +
        '<button type="button" class="' + (mode === "stock_out" ? "active" : "") + '" onclick="REMK_MOD_LAGER.setScanMode(\'stock_out\')">Vorrat −</button>' +
      '</div>';

    var aiFallbackHtml = (!info.name || info.source === "manual" || info.source === "offline")
      ? '<div style="margin-bottom:10px;">' +
          '<input type="file" id="f_sc_label_img" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_LAGER.onScanLabelPhoto(this)">' +
          '<button type="button" class="scan-ai-btn" onclick="document.getElementById(\'f_sc_label_img\').click()">Etikett fotografieren (KI-Erkennung · lernt Code)</button>' +
        '</div>'
      : '';

    var qtyChips = "";
    var qtyLabel = mode === "stock_out" ? ("Entnahme-Menge (" + esc(effUnit) + ")") : (mode === "stock_in" ? "Anzahl Packungen / Einheiten" : "Menge (Packungen)");
    if (mode === "stock_out") {
      qtyChips = uCfg.chips.map(function (c) {
        return '<button type="button" class="pill-btn scan-qty-chip ' + (Math.abs(c.v - _scanState.qty) < 0.001 ? "active" : "") + '" data-q="' + c.v + '" onclick="REMK_MOD_LAGER.setScanQty(' + c.v + ')">−' + esc(c.l) + '</button>';
      }).join("") + (effQty > 0 ? '<button type="button" class="pill-btn scan-qty-chip ' + (Math.abs(effQty - _scanState.qty) < 0.001 ? "active" : "") + '" data-q="' + effQty + '" onclick="REMK_MOD_LAGER.setScanQty(' + effQty + ')">Alle (' + esc(fmtQtyNum(effQty)) + ')</button>' : '');
    } else {
      qtyChips = [1, 2, 4, 6].map(function (n) {
        return '<button type="button" class="pill-btn scan-qty-chip ' + (n === 1 ? "active" : "") + '" data-q="' + n + '" onclick="REMK_MOD_LAGER.setScanQty(' + n + ')">+' + n + '×</button>';
      }).join("");
    }

    var priceHtml = canFinance && mode !== "stock_out"
      ? '<div class="field"><label>Einzelpreis pro Packung (€, optional)</label>' +
          '<input type="number" step="0.01" inputmode="decimal" class="input" id="f_sc_price" value="' + (info.price ? Number(info.price).toFixed(2) : "") + '" placeholder="z. B. 2.99"></div>' : '';

    var unitOpts = ["Stk", "kg", "g", "L", "ml", "Pack", "Fl", "Dose", "Tabs", "Rollen"];
    if (unitOpts.indexOf(effUnit) < 0) unitOpts.unshift(effUnit);
    var unitSelectHtml = '<select class="input" id="f_sc_unit" onchange="REMK_MOD_LAGER.onScanPackChange()">' +
      unitOpts.map(function (uOpt) {
        return '<option value="' + esc(uOpt) + '" ' + (uOpt === effUnit ? "selected" : "") + '>' + esc(uOpt) + '</option>';
      }).join("") + '</select>';

    var modeFields = "";
    var actionBtns = "";
    if (mode === "stock_in") {
      var totIn = roundQty2(_scanState.qty * effPack);
      modeFields =
        '<div class="f-grid" style="margin-bottom:6px;">' +
          '<div class="field"><label>Inhalt pro Packung</label><input type="number" step="any" inputmode="decimal" class="input" id="f_sc_pack" value="' + effPack + '" oninput="REMK_MOD_LAGER.onScanPackChange()" placeholder="z. B. 4"></div>' +
          '<div class="field"><label>Einheit im Vorrat</label>' + unitSelectHtml + '</div>' +
        '</div>' +
        '<div id="f_sc_pack_preview" class="scan-pack-preview">' +
          '<span>Einbuchung in Vorrat</span>' +
          '<strong>+' + esc(fmtQtyNum(totIn)) + ' ' + esc(effUnit) + '</strong>' +
        '</div>' +
        '<div class="field"><label>Lagerort</label>' + B.renderTermPicker(app.state, "stockLoc", "f_sc_loc", (stockHit && stockHit.location) || info.targetLocation || "Vorrat", "Lagerort wählen…") + '</div>' +
        '<div class="f-grid">' +
          '<div class="field"><label>MHD (optional)</label><input type="date" class="input" id="f_sc_mhd" value="' + esc((stockHit && stockHit.mhd) || info.mhd || "") + '"></div>' +
          '<div class="field"><label>Mindestbestand (' + esc(effUnit) + ')</label><input type="number" step="any" inputmode="decimal" class="input" id="f_sc_min" value="' + (stockHit && stockHit.minQty != null ? stockHit.minQty : (effPack >= 2 ? roundQty2(effPack * 0.25) : 1)) + '"></div>' +
        '</div>' +
        '<label class="chk-line" style="margin:2px 0 8px;"><input type="checkbox" id="f_sc_ar" ' + (!stockHit || stockHit.autoRelist !== false ? "checked" : "") + '> <span>Bei Unterschreiten automatisch auf Einkaufsliste</span></label>' +
        priceHtml;
      actionBtns =
        '<button type="button" class="btn primary" style="width:100%;min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedStockIn()">+ In Vorrat einbuchen</button>';
    } else if (mode === "stock_out") {
      var prevRem = effQty !== null ? Math.max(0, roundQty2(effQty - _scanState.qty)) : null;
      var willRelist = prevRem !== null && effMin > 0 && prevRem < effMin;
      modeFields =
        (prevRem !== null
          ? '<div id="f_sc_out_preview" class="scan-out-preview ' + (willRelist ? 'warn' : '') + '">' +
              '<span>Restbestand: <strong>' + esc(fmtQtyNum(prevRem)) + ' ' + esc(effUnit) + '</strong></span>' +
              '<span>' + (willRelist ? 'Kommt automatisch auf Einkauf' : (effMin > 0 ? 'Über Mindestbestand' : 'Bestand aktualisiert')) + '</span>' +
            '</div>'
          : '') +
        '<label class="chk-line" style="margin:4px 0 10px;"><input type="checkbox" id="f_sc_inst" ' + (_scanState.instantDeduct ? "checked" : "") + ' onchange="REMK_MOD_LAGER.toggleScanInstant(this.checked)"> <span>Sofort-Abzug (−' + esc(fmtQtyNum(uCfg.quickStep)) + ' ' + esc(effUnit) + ') im Dauer-Scan</span></label>';
      actionBtns =
        '<div class="f-grid" style="gap:8px;">' +
          '<button type="button" class="btn primary" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedStockOut()">− Aus Vorrat abziehen</button>' +
          '<button type="button" class="btn" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedItem(false)">+ Auf Einkaufsliste</button>' +
        '</div>';
    } else {
      modeFields =
        '<div class="f-grid" style="margin-bottom:6px;">' +
          '<div class="field"><label>Packungsinhalt</label><input type="number" step="any" inputmode="decimal" class="input" id="f_sc_pack" value="' + effPack + '" oninput="REMK_MOD_LAGER.onScanPackChange()"></div>' +
          '<div class="field"><label>Einheit</label>' + unitSelectHtml + '</div>' +
        '</div>' +
        '<div class="field"><label>Abteilung</label>' + B.renderTermPicker(app.state, "shopDept", "f_sc_dept", info.dept || "Vorrat", "Abteilung wählen…") + '</div>' +
        priceHtml;
      actionBtns =
        '<div class="f-grid" style="gap:8px;">' +
          '<button type="button" class="btn" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedItem(false)">+ Auf Liste</button>' +
          '<button type="button" class="btn primary" style="min-height:46px;" onclick="REMK_MOD_LAGER.commitScannedItem(true)">✓ Direkt in den Wagen</button>' +
        '</div>';
    }

    var qtyStepVal = mode === "stock_out" ? (uCfg.step || 1) : 1;
    var body =
      modeTabs +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' + srcBadge +
        '<span style="font-size:0.72rem;color:var(--text-muted);font-family:monospace;">' + esc(info.ean) + '</span></div>' +
      '<input type="hidden" id="f_sc_ean" value="' + esc(info.ean || _scanState.lastEan || "") + '">' +
      stockHint +
      aiFallbackHtml +
      '<div class="field"><label>Produkt / Teil-Name</label><input class="input" id="f_sc_name" value="' + esc(info.name || "") + '" placeholder="Name eingeben (z. B. Kartoffeln 4 kg)…"></div>' +
      '<div class="field"><label>' + qtyLabel + '</label><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + qtyChips +
        '<div style="display:flex;gap:4px;margin-left:auto;align-items:center;">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepScanQty(' + (-qtyStepVal) + ')">−</button>' +
          '<input type="number" step="any" inputmode="decimal" id="f_sc_qty_inp" class="input" value="' + _scanState.qty + '" oninput="REMK_MOD_LAGER.onScanQtyInput(this.value)" style="width:66px;min-height:34px;padding:4px 6px;text-align:center;font-weight:800;">' +
          '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.stepScanQty(' + qtyStepVal + ')">+</button></div></div></div>' +
      modeFields +
      '<label class="chk-line" style="margin:6px 0 12px;"><input type="checkbox" id="f_sc_cont" ' + (_scanState.continuous ? "checked" : "") + ' onchange="REMK_MOD_LAGER.toggleScanCont(this.checked)"> <span>Weiter scannen (Dauer-Modus)</span></label>' +
      actionBtns;

    app.openSheet(mode === "stock_in" ? "In Vorrat einbuchen" : (mode === "stock_out" ? "Aus Vorrat ausbuchen" : "Gescanntes Produkt"), body, { replace: true });
    if (!info.name) setTimeout(function () { var el = document.getElementById("f_sc_name"); if (el) el.focus(); }, 160);
  }

  async function onScanLabelPhoto(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var f = inp && inp.files && inp.files[0];
    if (!f) return;
    app.toast("Lese Etikett aus…");
    try {
      var comp = await B.compressImageAsync(f, 1280, 0.8);
      if (typeof B.analyzeCafmPhoto === "function") {
        var res = await B.analyzeCafmPhoto(app.state, comp.dataUrl, "product_label");
        if (res && res.ok) {
          var d = res.data || res;
          var guessed = String(d.productName || d.title || d.name || d.store || "").trim();
          if (guessed) {
            var nameEl = document.getElementById("f_sc_name");
            if (nameEl) nameEl.value = guessed;
            if (_scanState.itemData) _scanState.itemData.name = guessed;
          }
          var pVal = parseFloat(d.priceEur || d.totalEur || 0);
          if (pVal >0) {
            var pEl = document.getElementById("f_sc_price");
            if (pEl && !pEl.value) pEl.value = pVal.toFixed(2);
          }
          app.toast(guessed ? (" Erkannt: " + guessed) : "Kein eindeutiger Name auf dem Etikett erkannt — bitte kurz eintippen.");
        } else {
          app.toast((res && res.message) || "KI-Etiketten-Scan offline — einmal eintippen, dann merkt RE:MK den Code dauerhaft.");
        }
      }
    } catch (e) {
      app.toast("Foto konnte nicht gelesen werden.");
    }
    inp.value = "";
  }

  function refreshScanQtyUiV4437() {
    var inp = document.getElementById("f_sc_qty_inp");
    if (inp && document.activeElement !== inp) inp.value = String(_scanState.qty);
    document.querySelectorAll(".scan-qty-chip").forEach(function (b) {
      var qAttr = roundQty2(b.getAttribute("data-q"));
      b.classList.toggle("active", Math.abs(qAttr - _scanState.qty) < 0.001);
    });
    var packPrev = document.getElementById("f_sc_pack_preview");
    if (packPrev) {
      var pkEl = document.getElementById("f_sc_pack");
      var unEl = document.getElementById("f_sc_unit");
      var pk = pkEl ? (roundQty2(pkEl.value) || 1) : (_scanState.packSize || 1);
      var un = normStockUnitV4437((unEl && unEl.value) || _scanState.unit || "Stk");
      _scanState.packSize = pk;
      _scanState.unit = un;
      var tot = roundQty2(_scanState.qty * pk);
      packPrev.innerHTML = '<span>Einbuchung in Vorrat (' + global.REMK_BRIDGE.esc(fmtQtyNum(_scanState.qty)) + '× ' + global.REMK_BRIDGE.esc(fmtQtyNum(pk)) + ' ' + global.REMK_BRIDGE.esc(un) + ')</span><strong>+' + global.REMK_BRIDGE.esc(fmtQtyNum(tot)) + ' ' + global.REMK_BRIDGE.esc(un) + '</strong>';
    }
    var prevEl = document.getElementById("f_sc_out_preview");
    if (prevEl && _scanState.itemData) {
      var inf = _scanState.itemData;
      var stH = inf.stockHit;
      var baseQ = stH ? roundQty2(stH.qty) : (inf.partQty != null ? roundQty2(inf.partQty) : null);
      var minQ = stH ? roundQty2(stH.minQty) : roundQty2(inf.partMinQty);
      var unOut = normStockUnitV4437((stH && stH.unit) || inf.unit || _scanState.unit || "Stk");
      if (baseQ !== null) {
        var rem = Math.max(0, roundQty2(baseQ - _scanState.qty));
        var wr = minQ > 0 && rem < minQ;
        prevEl.className = "scan-out-preview" + (wr ? " warn" : "");
        prevEl.innerHTML = '<span>Restbestand: <strong>' + global.REMK_BRIDGE.esc(fmtQtyNum(rem)) + ' ' + global.REMK_BRIDGE.esc(unOut) + '</strong></span><span>' + (wr ? 'Kommt automatisch auf Einkauf' : (minQ > 0 ? 'Über Mindestbestand' : 'Bestand aktualisiert')) + '</span>';
      }
    }
  }

  function setScanQty(n) {
    var v = roundQty2(n);
    _scanState.qty = v > 0 ? v : 0.25;
    refreshScanQtyUiV4437();
  }
  function onScanQtyInput(raw) {
    var v = roundQty2(raw);
    if (v > 0) {
      _scanState.qty = v;
      refreshScanQtyUiV4437();
    }
  }
  function onScanPackChange() {
    refreshScanQtyUiV4437();
  }
  function stepScanQty(delta) {
    var next = roundQty2((_scanState.qty || 1) + (parseFloat(delta) || 0));
    var minV = _scanState.mode === "stock_out" ? 0.05 : 1;
    setScanQty(Math.max(minV, next));
  }
  function toggleScanCont(on) { _scanState.continuous = !!on; }
  function toggleScanInstant(on) { _scanState.instantDeduct = !!on; }

  function commitScannedStockIn() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, info = _scanState.itemData || {};
    var name = String((document.getElementById("f_sc_name") && document.getElementById("f_sc_name").value) || "").trim();
    if (!name) { app.toast("Bitte Artikelnamen eingeben."); return; }
    var loc = B.learnTerm(app.state, "stockLoc", (document.getElementById("f_sc_loc") && document.getElementById("f_sc_loc").value) || info.targetLocation || "Vorrat") || "Vorrat";
    var mhd = (document.getElementById("f_sc_mhd") && document.getElementById("f_sc_mhd").value) || "";
    var minQty = roundQty2((document.getElementById("f_sc_min") && document.getElementById("f_sc_min").value) || "1");
    var autoRelist = !!(document.getElementById("f_sc_ar") && document.getElementById("f_sc_ar").checked);
    var packs = roundQty2((document.getElementById("f_sc_qty_inp") && document.getElementById("f_sc_qty_inp").value) || _scanState.qty) || 1;
    var packSize = roundQty2((document.getElementById("f_sc_pack") && document.getElementById("f_sc_pack").value) || _scanState.packSize || info.packSize) || 1;
    var unit = normStockUnitV4437((document.getElementById("f_sc_unit") && document.getElementById("f_sc_unit").value) || _scanState.unit || info.unit || "Stk");
    var addQty = roundQty2(packs * packSize);
    var rawScanEan = String((document.getElementById("f_sc_ean") && document.getElementById("f_sc_ean").value) || info.ean || _scanState.lastEan || "").trim();
    var ean = rawScanEan ? (B.normBarcode(rawScanEan) || rawScanEan) : "";
    var dept = info.dept || "Vorrat";
    var priceEl = document.getElementById("f_sc_price");
    var pRaw = priceEl ? String(priceEl.value || "").replace(",", ".").trim() : "";
    var pVal = pRaw !== "" ? parseFloat(pRaw) : null;
    if (pVal !== null && (isNaN(pVal) || pVal <= 0)) pVal = null;

    if (ean && typeof B.linkEanToPriceBook === "function") {
      B.linkEanToPriceBook(app.state, name, ean, { price: pVal, unit: unit, packSize: packSize, store: info.store || mapDeptToStore(dept, "Supermarkt"), dept: dept, targetLocation: loc });
    }

    app.state.lager = app.state.lager || [];
    var ex = B.findStockByEan(app.state, ean) || B.findStockMatch(app.state, name);
    var msg = "";
    if (ex) {
      ex.qty = roundQty2((parseFloat(ex.qty) || 0) + addQty);
      ex.unit = unit;
      ex.packSize = packSize;
      if (ean) ex.ean = ean;
      ex.updatedAt = B.nowIso();
      ex.location = loc;
      ex.minQty = minQty;
      ex.autoRelist = autoRelist;
      if (mhd && (!ex.mhd || mhd < ex.mhd)) ex.mhd = mhd;
      msg = "+" + fmtQtyNum(addQty) + " " + unit + " " + ex.name + " eingebucht (neu: " + fmtQtyNum(ex.qty) + " " + unit + " · " + loc + ")";
    } else {
      if (app.state.lager.length >= 10 && typeof app.requireFeature === "function" && !app.requireFeature("stock_unlimited")) return;
      app.state.lager.unshift({
        id: B.uid("st"), name: name, ean: ean, location: loc,
        qty: addQty, unit: unit, packSize: packSize, minQty: minQty, mhd: mhd,
        dept: dept, autoRelist: autoRelist, updatedAt: B.nowIso()
      });
      msg = fmtQtyNum(addQty) + " " + unit + " " + name + " in Vorrat (" + loc + ") angelegt";
    }
    app.closeSheet(true);
    app.commit(msg);
    if (_scanState.continuous) setTimeout(function () { openBarcodeScanner("stock_in"); }, 280);
  }

  function commitScannedStockOut() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, info = _scanState.itemData || {};
    var name = String((document.getElementById("f_sc_name") && document.getElementById("f_sc_name").value) || "").trim();
    if (!name) { app.toast("Bitte Artikelnamen eingeben."); return; }
    var qty = roundQty2((document.getElementById("f_sc_qty_inp") && document.getElementById("f_sc_qty_inp").value) || _scanState.qty);
    if (!(qty > 0)) { app.toast("Bitte Entnahme-Menge größer 0 eingeben."); return; }
    var rawScanEan = String((document.getElementById("f_sc_ean") && document.getElementById("f_sc_ean").value) || info.ean || _scanState.lastEan || "").trim();
    var ean = rawScanEan ? (B.normBarcode(rawScanEan) || rawScanEan) : "";
    var ex = B.findStockByEan(app.state, ean) || B.findStockMatch(app.state, name);
    var msg = "";
    if (ex) {
      var uOut = normStockUnitV4437(ex.unit || info.unit || "Stk");
      ex.qty = Math.max(0, roundQty2((parseFloat(ex.qty) || 0) - qty));
      ex.updatedAt = B.nowIso();
      if (ean && !ex.ean) ex.ean = ean;
      if (info.partRef && info.partRef.qty != null && info.partRef.qty !== "") {
        info.partRef.qty = Math.max(0, roundQty2((parseFloat(info.partRef.qty) || 0) - qty));
      }
      var relisted = autoRelistFromStock(app, ex, ean, info.price);
      msg = "−" + fmtQtyNum(qty) + " " + uOut + " " + ex.name + " (Rest: " + fmtQtyNum(ex.qty) + " " + uOut + ")" + (relisted ? " → auf Einkaufsliste!" : "");
    } else if (info.partRef) {
      var curPq = parseFloat(info.partRef.qty) || 0;
      var newPq = Math.max(0, roundQty2(curPq - qty));
      info.partRef.qty = newPq;
      var pMin = parseFloat(info.partRef.minQty) || 0;
      var pUnit = normStockUnitV4437(info.partRef.unit || "Stk");
      var tempPartStock = { name: name, qty: newPq, minQty: pMin, unit: pUnit, packSize: 1, dept: info.dept || "Baumarkt", location: "Werkstatt", autoRelist: true };
      var relP = autoRelistFromStock(app, tempPartStock, ean, info.price);
      msg = "−" + fmtQtyNum(qty) + " " + pUnit + " " + name + " (Ersatzteil-Rest: " + fmtQtyNum(newPq) + " " + pUnit + ")" + (relP ? " → auf Einkaufsliste!" : "");
    } else {
      var fbUnit = normStockUnitV4437(info.unit || _scanState.unit || "Stk");
      var fbPack = roundQty2(info.packSize || _scanState.packSize) || 1;
      if (ean && typeof B.linkEanToPriceBook === "function") {
        B.linkEanToPriceBook(app.state, name, ean, { unit: fbUnit, packSize: fbPack, dept: info.dept || "Vorrat", targetLocation: info.targetLocation || "Vorrat" });
      }
      var tempStock = { name: name, qty: 0, minQty: fbPack, unit: fbUnit, packSize: fbPack, dept: info.dept || "Vorrat", location: info.targetLocation || "Vorrat", autoRelist: true };
      autoRelistFromStock(app, tempStock, ean, info.price);
      msg = name + " war nicht im Vorrat → direkt auf Einkaufsliste gesetzt";
    }
    app.closeSheet(true);
    app.commit(msg);
    if (_scanState.continuous) setTimeout(function () { openBarcodeScanner("stock_out"); }, 280);
  }

  function commitScannedItem(directToCart) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, info = _scanState.itemData || {};
    var name = String((document.getElementById("f_sc_name") && document.getElementById("f_sc_name").value) || "").trim();
    if (!name) { app.toast("Bitte Produktnamen eingeben."); return; }
    var dept = B.learnTerm(app.state, "shopDept", (document.getElementById("f_sc_dept") && document.getElementById("f_sc_dept").value) || info.dept || "Vorrat") || "Vorrat";
    var packs = roundQty2((document.getElementById("f_sc_qty_inp") && document.getElementById("f_sc_qty_inp").value) || _scanState.qty) || 1;
    var packSize = roundQty2((document.getElementById("f_sc_pack") && document.getElementById("f_sc_pack").value) || _scanState.packSize || info.packSize) || 1;
    var unit = normStockUnitV4437((document.getElementById("f_sc_unit") && document.getElementById("f_sc_unit").value) || _scanState.unit || info.unit || "Pack");
    var addShopQty = roundQty2(packs * packSize);
    var storeVal = info.store || mapDeptToStore(dept, storeFilter !== "all" ? storeFilter : "Supermarkt");
    var locVal = info.targetLocation || mapDeptToTargetLoc(dept);
    var rawScanEan = String((document.getElementById("f_sc_ean") && document.getElementById("f_sc_ean").value) || info.ean || _scanState.lastEan || "").trim();
    var ean = rawScanEan ? (B.normBarcode(rawScanEan) || rawScanEan) : "";
    var priceEl = document.getElementById("f_sc_price");
    var pRaw = priceEl ? String(priceEl.value || "").replace(",", ".").trim() : "";
    var pVal = pRaw !== "" ? parseFloat(pRaw) : null;
    if (pVal !== null && (isNaN(pVal) || pVal <= 0)) pVal = null;

    if (ean && typeof B.linkEanToPriceBook === "function") {
      B.linkEanToPriceBook(app.state, name, ean, { price: pVal, isPromo: false, priceMode: "unit", unit: unit, packSize: packSize, store: storeVal, dept: dept, targetLocation: locVal, incCount: true });
    }

    var normKey = B.normPriceKey(name);
    var existing = (app.state.einkauf || []).find(function (x) {
      if (!x || x.promoOnly) return false;
      if (ean && x.ean && B.barcodeMatches(x.ean, ean)) return true;
      return B.normPriceKey(x.name) === normKey;
    });

    var msg = "";
    if (existing) {
      var curQty = parseFloat(existing.qty) || B.parseAmountParts(existing.amount).qty || 1;
      var nextQty = roundQty2(curQty + addShopQty);
      existing.qty = nextQty;
      existing.unit = existing.unit || unit;
      existing.packSize = packSize;
      existing.amount = B.formatAmountParts(nextQty, existing.unit);
      if (ean) existing.ean = ean;
      if (pVal !== null) { existing.estPrice = Math.round(pVal * 100) / 100; if (directToCart) existing.actualPrice = existing.estPrice; }
      if (directToCart) existing.checked = true;
      msg = name + " auf " + fmtQtyNum(nextQty) + " " + existing.unit + " erhöht" + (directToCart ? " (im Wagen)" : "");
    } else {
      var estP = pVal !== null ? Math.round(pVal * 100) / 100 : (info.price || null);
      app.state.einkauf.unshift({
        id: B.uid("sh"), name: name, ean: ean, qty: addShopQty, unit: unit, packSize: packSize,
        amount: B.formatAmountParts(addShopQty, unit),
        dept: dept, store: storeVal, targetLocation: locVal, priceMode: "unit",
        estPrice: estP, actualPrice: directToCart && pVal !== null ? estP : null,
        isPromo: false, checked: !!directToCart, origin: "hub_scan"
      });
      msg = fmtQtyNum(addShopQty) + " " + unit + " " + name + (directToCart ? " direkt in den Wagen" : " auf Einkaufsliste");
    }
    B.pushShoppingTo360(app.state);
    app.closeSheet(true);
    app.commit(msg);
    if (_scanState.continuous) setTimeout(function () { openBarcodeScanner(_scanState.mode || "shop"); }, 280);
  }

  // ---- RE:MK v44.3.7: 1-TAP TEILMENGEN-SHEET DIREKT AUS DER VORRATSLISTE ----
  function openQuickStockDeduct(id) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var it = (app.state.lager || []).find(function (x) { return x && x.id === id; });
    if (!it) return;
    var cur = roundQty2(it.qty);
    var un = normStockUnitV4437(it.unit || "Stk");
    var pk = roundQty2(it.packSize || parsePackInfoV4437("", it.name).packSize) || 1;
    var uCfg = getSmartStockUnitConfig(un, cur, pk);
    var chips = uCfg.chips.map(function (c) {
      return '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.applyQuickStockDelta(\'' + esc(id) + '\',' + (-c.v) + ')">−' + esc(c.l) + '</button>';
    }).join("") + (cur > 0 ? '<button type="button" class="pill-btn" onclick="REMK_MOD_LAGER.applyQuickStockDelta(\'' + esc(id) + '\',' + (-cur) + ')">Leer (0)</button>' : '');

    var body =
      '<div class="calm-card" style="padding:12px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div><div style="font-weight:800;font-size:0.92rem;">' + esc(it.name) + '</div>' +
        '<div style="font-size:0.75rem;color:var(--text-muted);">' + esc(it.location || "Vorrat") + (it.minQty > 0 ? (' · Min: ' + fmtQtyNum(it.minQty) + ' ' + esc(un)) : '') + '</div></div>' +
        '<span class="tag emerald" style="font-size:0.86rem;">' + esc(fmtQtyNum(cur)) + ' ' + esc(un) + '</span>' +
      '</div>' +
      '<div class="field"><label>Schnell entnehmen (1 Tipp)</label><div style="display:flex;gap:6px;flex-wrap:wrap;">' + chips + '</div></div>' +
      '<div class="field"><label>Andere Teilmenge (' + esc(un) + ')</label>' +
        '<div style="display:flex;gap:8px;">' +
          '<input type="number" step="any" inputmode="decimal" class="input" id="f_qsd_val" placeholder="z. B. ' + esc(fmtQtyNum(uCfg.quickStep)) + '">' +
          '<button type="button" class="btn primary sm" onclick="REMK_MOD_LAGER.applyQuickStockInput(\'' + esc(id) + '\',-1)">− Abziehen</button>' +
          '<button type="button" class="btn sm cyan" onclick="REMK_MOD_LAGER.applyQuickStockInput(\'' + esc(id) + '\',1)">+ Dazu</button>' +
        '</div>' +
      '</div>' +
      '<div class="f-grid" style="gap:8px;margin-top:10px;">' +
        '<button type="button" class="btn sm cyan" onclick="REMK_MOD_LAGER.applyQuickStockDelta(\'' + esc(id) + '\',' + pk + ')">+ 1 Packung (' + esc(fmtQtyNum(pk)) + ' ' + esc(un) + ')</button>' +
        '<button type="button" class="btn sm" onclick="REMK_MOD_LAGER.openStockEdit(\'' + esc(id) + '\')">Bearbeiten</button>' +
      '</div>';
    app.openSheet("Teilmenge buchen", body);
  }

  function applyQuickStockDelta(id, delta) {
    global.REMK_APP.closeSheet(true);
    changeQty(id, delta);
  }

  function applyQuickStockInput(id, sign) {
    var inp = document.getElementById("f_qsd_val");
    var val = roundQty2(inp && inp.value);
    if (!(val > 0)) { global.REMK_APP.toast("Bitte Menge eingeben."); return; }
    global.REMK_APP.closeSheet(true);
    changeQty(id, val * (sign < 0 ? -1 : 1));
  }

  var _pendingPhotoShopItems = [];
  function openPhotoShopListScan() {
    var app = global.REMK_APP;
    if (!app.canUsePhotoAiV447 || !app.canUsePhotoAiV447(true)) return;
    _pendingPhotoShopItems = [];
    var body =
      '<div class="calm-card" style="padding:14px;margin-bottom:10px;">' +
        '<div style="font-size:0.86rem;font-weight:800;margin-bottom:4px;">Einkaufszettel abfotografieren (KI)</div>' +
        '<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:10px;">Fotografiere einen handgeschriebenen oder gedruckten Zettel. Alle erkannten Artikel werden dir vor dem Übernehmen zur Auswahl angezeigt.</div>' +
        '<input type="file" id="f_shop_photo_ai" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_LAGER.onPhotoShopListPicked(this)">' +
        '<button type="button" class="btn primary sm" style="width:100%;" onclick="document.getElementById(\'f_shop_photo_ai\').click()">Foto aufnehmen / wählen</button>' +
      '</div>' +
      '<div id="shop_photo_ai_list"></div>' +
      '<div class="action-bar"><button type="button" class="btn" onclick="REMK_APP.closeSheet()">Schließen</button></div>';
    app.openSheet("Einkaufszettel scannen", body);
  }

  async function onPhotoShopListPicked(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var file = inp && inp.files && inp.files[0];
    if (!file) return;
    var host = document.getElementById("shop_photo_ai_list");
    if (host) host.innerHTML = '<div class="calm-card" style="padding:12px;font-size:0.8rem;color:var(--text-muted);">Foto-KI liest Einkaufszettel aus…</div>';
    try {
      var saved = await B.saveFileToMedia(file);
      var res = await B.sbScanPhotoWithAi(app.state, saved.dataUrl, "shopping", "Einkaufszettel mit Lebensmitteln oder Haushaltsartikeln");
      var items = (res && res.ok && res.data && Array.isArray(res.data.items)) ? res.data.items : [];
      _pendingPhotoShopItems = items.filter(function (x) { return x && x.name; });
      if (!_pendingPhotoShopItems.length) {
        if (host) host.innerHTML = '<div class="calm-card" style="padding:12px;font-size:0.8rem;color:var(--orange);">' + esc((res && res.message) || "Keine Artikel erkannt — bitte deutlicher fotografieren.") + '</div>';
        return;
      }
      if (host) {
        host.innerHTML =
          '<div class="ios-sec-lbl">Erkannte Artikel (' + _pendingPhotoShopItems.length + ')</div>' +
          '<div class="calm-card" style="padding:0;overflow:hidden;margin-bottom:10px;">' +
            _pendingPhotoShopItems.map(function (it, i) {
              return '<label class="calm-row" style="cursor:pointer;"><input type="checkbox" name="ai_shop_chk" value="' + i + '" checked style="width:18px;height:18px;accent-color:var(--orange);"><div class="row-body"><div class="row-title">' + esc(it.name) + '</div><div class="row-sub">' + esc((it.qty || "1") + (it.dept ? (" · " + it.dept) : "")) + '</div></div></label>';
            }).join("") +
          '</div>' +
          '<button type="button" class="btn primary" style="width:100%;" onclick="REMK_MOD_LAGER.confirmPhotoShopList()">Ausgewählte auf Einkaufsliste übernehmen</button>';
      }
    } catch (e) {
      if (host) host.innerHTML = '<div class="calm-card" style="padding:12px;font-size:0.8rem;color:var(--red);">' + esc((e && e.message) || "Fehler beim Lesen.") + '</div>';
    }
    inp.value = "";
  }

  function confirmPhotoShopList() {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var chks = Array.from(document.querySelectorAll('input[name="ai_shop_chk"]:checked'));
    if (!chks.length) { app.toast("Keine Artikel ausgewählt."); return; }
    app.state.einkauf = app.state.einkauf || [];
    var added = 0;
    chks.forEach(function (c) {
      var it = _pendingPhotoShopItems[parseInt(c.value, 10)];
      if (!it || !it.name) return;
      app.state.einkauf.unshift({
        id: B.uid("sh"),
        name: String(it.name).trim(),
        qty: String(it.qty || "1").trim(),
        dept: String(it.dept || "Sonstiges").trim(),
        store: "Supermarkt",
        done: false,
        visibility: "family",
        updatedAt: B.nowIso()
      });
      added++;
    });
    _pendingPhotoShopItems = [];
    app.closeSheet(true);
    app.commit(added + " Artikel vom Zettel übernommen");
  }

  global.REMK_MOD_LAGER = {
    openBarcodeScanner: openBarcodeScanner, stopBarcodeScanner: stopBarcodeScanner, toggleScanTorch: toggleScanTorch, setScanMode: setScanMode, pickEanForInput: pickEanForInput, submitManualEan: submitManualEan, onScanLabelPhoto: onScanLabelPhoto, setScanQty: setScanQty, onScanQtyInput: onScanQtyInput, onScanPackChange: onScanPackChange, stepScanQty: stepScanQty, openQuickStockDeduct: openQuickStockDeduct, applyQuickStockDelta: applyQuickStockDelta, applyQuickStockInput: applyQuickStockInput, toggleScanCont: toggleScanCont, toggleScanInstant: toggleScanInstant, commitScannedStockIn: commitScannedStockIn, commitScannedStockOut: commitScannedStockOut, commitScannedItem: commitScannedItem,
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
      app.commit(n >0 ? (n + " Artikel aus RE:MK 360° übernommen") : "Mit RE:MK 360° abgeglichen");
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
    openPhotoShopListScan: openPhotoShopListScan, onPhotoShopListPicked: onPhotoShopListPicked, confirmPhotoShopList: confirmPhotoShopList, openStockEdit: openStockEdit,
    saveStock: saveStock,
    delStock: delStock
  };
})(window);
