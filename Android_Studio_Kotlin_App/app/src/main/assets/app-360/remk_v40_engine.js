// ============================================================================
// RE:MK 360° – v40.3 Offline-First Engine (remk_v40_engine.js)
// Vollständiges Komplett-Modul (100% extern geladen, Light- & Dark-Mode nativ):
//   1. Wiederverdrahteter Resttag-Ausgleich in der Tagesansicht (Auto & Original-Undo)
//   2. Aufklappbare Nährstoff-Details (erw. Makros + Top-6-Mikros + DACH-% + Badges)
//      inkl. automatischer Anreicherung aller 466+ Rezepte beim Start
//   3. 3-Tab Offline-Hub (Coach mit p1/p2-Trennung · Kombi-Gerichte · .remk-Backup)
//   4. Stiller Cloudflare db_meta.json Versions-Check im Hintergrund
// ============================================================================
(function initRemkV40Suite() {
  "use strict";

  const V40_VERSION = "40.3";
  const UNDO_KEY = "remk_v40_undo_snapshot_v1";
  const KOMBI_KEY = "remk_v40_kombi_meals_v1";
  const DB_META_KEY = "remk_v40_db_meta_cache_v1";
  const K_DAYS = "remk_v390_nutri_days_v1";
  const K_AUTO = "remk_v397_auto_rebalance_v1";
  const K_CAL  = "remk_v390_cal_events_v1";
  const IDB_NAME = "remk_v40_media";
  const IDB_STORE = "photos";

  const SLOTS = [
    { key: "breakfast", label: "Frühstück" },
    { key: "lunch",     label: "Mittagessen" },
    { key: "dinner",    label: "Abendessen" },
    { key: "snack",     label: "Snacks" }
  ];

  const DEFAULT_DACH = {
    fiber: 30, sugar: 50, satFat: 20, salt: 6,
    iron: 14, ca: 1000, mg: 350, k: 4000, vitC: 100, o3: 1.5
  };

  function getDachRef() {
    return (window.REMK_BLS_DB_META && window.REMK_BLS_DB_META.dachRef) || DEFAULT_DACH;
  }

  function safeParse(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function num(v, d) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (d || 0);
  }

  function round1(v) { return Math.round(num(v) * 10) / 10; }
  function round2(v) { return Math.round(num(v) * 100) / 100; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function todayIso() {
    const d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function getActiveIso() { return window.__v390NutriDate || todayIso(); }

  function getPartnerSlot() {
    try {
      if (typeof window.getActiveTrainingPartnerSlot === "function") {
        const s = window.getActiveTrainingPartnerSlot();
        if (s === "p2") return "p2";
      }
      if (localStorage.getItem("remk_active_partner_slot") === "p2") return "p2";
    } catch (e) {}
    return "p1";
  }

  function toast(msg) {
    if (typeof window.showV351Toast === "function") { try { window.showV351Toast(msg); return; } catch (e) {} }
    if (typeof window.showToast === "function") { try { window.showToast(msg); } catch (e) {} }
  }

  function getAllRecipesPool() {
    if (typeof window.getV350AllRecipes === "function") {
      try { return window.getV350AllRecipes() || []; } catch (e) {}
    }
    if (typeof window.getSafeRecipeDB === "function") {
      try { return window.getSafeRecipeDB() || []; } catch (e) {}
    }
    if (typeof recipeDB !== "undefined" && Array.isArray(recipeDB)) return recipeDB;
    if (Array.isArray(window.recipeDB)) return window.recipeDB;
    return [];
  }

  function loadAllDays() { return safeParse(localStorage.getItem(K_DAYS), {}); }
  function loadDayData(iso) {
    const all = loadAllDays();
    const d = all[iso];
    if (d && typeof d === "object" && d.slots) return d;
    return { slots: {} };
  }
  function saveDayData(iso, obj) {
    const all = loadAllDays();
    all[iso] = obj;
    try { localStorage.setItem(K_DAYS, JSON.stringify(all)); } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // ADAPTIVES THEME-STYLESHEET (ARCTIC CERAMIC LIGHT-MODE + OBSIDIAN DARK-MODE)
  // --------------------------------------------------------------------------
  function injectV40ThemeCss() {
    if (document.getElementById("remk-v40-theme-css")) return;
    const st = document.createElement("style");
    st.id = "remk-v40-theme-css";
    st.textContent = [
      ".v40-nutri-details{margin-top:9px;padding:9px 11px;border-radius:13px;background:var(--v34-card-soft,#e8f0f8);border:1px solid var(--v34-border,rgba(2,132,199,0.22));text-align:left;color:var(--v34-text,#0f172a);}",
      ".v40-nutri-summary{cursor:pointer;font-weight:800;font-size:0.78rem;color:var(--v34-text,#0f172a);display:flex;justify-content:space-between;align-items:center;list-style:none;}",
      ".v40-nutri-summary::-webkit-details-marker{display:none;}",
      ".v40-nutri-row-head{display:flex;justify-content:space-between;font-size:0.73rem;color:var(--v34-text,#0f172a);}",
      ".v40-nutri-muted{color:var(--v34-muted,#475569);font-weight:600;}",
      ".v40-nutri-track{height:5px;background:rgba(148,163,184,0.24);border-radius:99px;overflow:hidden;margin-top:3px;}",
      ".v40-badge{font-size:0.69rem;font-weight:800;padding:3px 8px;border-radius:99px;background:rgba(2,132,199,0.12);color:var(--v34-cyan,#0284c7);border:1px solid rgba(2,132,199,0.28);}",
      ".v40-rebal-bar{margin-top:9px;padding:8px 10px;border-radius:12px;background:rgba(16,185,129,0.11);border:1px solid rgba(16,185,129,0.38);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}",
      ".v40-rebal-txt{font-size:0.72rem;font-weight:800;color:var(--v34-emerald,#059669);line-height:1.3;flex:1;min-width:155px;}",
      ".v40-rebal-btn{border:none;background:var(--v34-emerald,#059669);color:#ffffff;border-radius:9px;padding:5px 9px;font-size:0.71rem;font-weight:900;cursor:pointer;}",
      ".v40-rebal-soft{border:1px solid var(--v34-border,rgba(2,132,199,0.25));background:var(--v34-card,#ffffff);color:var(--v34-text,#0f172a);border-radius:9px;padding:5px 8px;font-size:0.70rem;font-weight:800;cursor:pointer;}",
      ".v40-rebal-auto-on{border:1px solid var(--v34-cyan,#0284c7);background:rgba(2,132,199,0.14);color:var(--v34-cyan,#0284c7);border-radius:9px;padding:5px 8px;font-size:0.69rem;font-weight:800;cursor:pointer;}",
      ".v40-quick-bar{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;}",
      ".v40-quick-btn{flex:1;min-width:96px;padding:7px 9px;border-radius:10px;border:1px solid var(--v34-border,rgba(2,132,199,0.22));background:var(--v34-card,#ffffff);color:var(--v34-text,#0f172a);font-size:0.71rem;font-weight:800;cursor:pointer;box-shadow:0 1px 2px rgba(15,23,42,0.05);}",
      ".v40-quick-btn.is-cyan{border-color:rgba(2,132,199,0.38);color:var(--v34-cyan,#0284c7);background:rgba(2,132,199,0.08);}",
      ".v40-quick-btn.is-green{border-color:rgba(16,185,129,0.38);color:var(--v34-emerald,#059669);background:rgba(16,185,129,0.09);}",
      "#remk-v40-hub-modal{position:fixed;inset:0;z-index:2000900;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,0.62);backdrop-filter:blur(8px);padding:14px;}",
      ".v40-modal-card{width:100%;max-width:460px;max-height:88vh;overflow:auto;background:var(--v34-card,#ffffff);color:var(--v34-text,#0f172a);border:1px solid var(--v34-border,rgba(2,132,199,0.25));border-radius:22px;padding:16px;box-shadow:var(--v34-shadow,0 20px 50px rgba(15,23,42,0.25));font-family:system-ui,-apple-system,sans-serif;}",
      ".v40-close-btn{background:var(--v34-card-soft,#e8f0f8);color:var(--v34-text,#0f172a);border:1px solid var(--v34-border,rgba(2,132,199,0.2));border-radius:10px;padding:6px 11px;font-weight:800;cursor:pointer;}",
      ".v40-tab-btn{padding:8px 6px;border-radius:11px;border:1px solid var(--v34-border,rgba(2,132,199,0.22));background:var(--v34-card-soft,#e8f0f8);color:var(--v34-muted,#475569);font-size:12px;font-weight:800;cursor:pointer;}",
      ".v40-tab-btn.active{background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;border-color:#0284c7;}",
      ".v40-box{padding:12px;border-radius:13px;background:var(--v34-card-soft,#e8f0f8);border:1px solid var(--v34-border,rgba(2,132,199,0.22));margin-bottom:10px;}",
      ".v40-box.is-cyan{background:rgba(2,132,199,0.10);border-color:rgba(2,132,199,0.34);}",
      ".v40-box.is-warn{background:rgba(245,158,11,0.11);border-color:rgba(245,158,11,0.36);}",
      ".v40-inp{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid var(--v34-border,rgba(2,132,199,0.25));background:var(--v34-card,#ffffff);color:var(--v34-text,#0f172a);font-size:12.5px;}",
      ".v40-action-btn{padding:10px 8px;border-radius:11px;border:1px solid var(--v34-border,rgba(2,132,199,0.25));background:var(--v34-card,#ffffff);color:var(--v34-text,#0f172a);font-size:12px;font-weight:700;cursor:pointer;}",
      ".v40-action-btn.primary{background:#0284c7;border-color:#0284c7;color:#ffffff;font-weight:800;}",
      ".v40-action-btn.undo{background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.45);color:#b45309;font-weight:800;}",
      "html.remk-v34-dark-html .v40-action-btn.undo,body.remk-v34-dark .v40-action-btn.undo{color:#fde68a;}",
      ".v40-kombi-card{display:flex;gap:10px;align-items:center;padding:9px;border-radius:12px;background:var(--v34-card,#ffffff);border:1px solid var(--v34-border,rgba(2,132,199,0.22));}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  // --------------------------------------------------------------------------
  // TEIL A: WIEDERVERDRAHTETER RESTTAG-AUSGLEICH
  // --------------------------------------------------------------------------
  function isAutoRebalEnabled() { return localStorage.getItem(K_AUTO) === "1"; }
  function setAutoRebalEnabled(val) { try { localStorage.setItem(K_AUTO, val ? "1" : "0"); } catch (e) {} }

  function getTargetMacrosForDate() {
    let kcal = 2200, prot = 160, carbs = 220, fat = 70;
    let personalKcalKnown = 0;
    try {
      if (typeof window.getPersonalAthleteTargetCaloriesV291 === "function") {
        const pk = Math.round(Number(window.getPersonalAthleteTargetCaloriesV291()) || 0);
        if (pk >= 1200 && pk <= 5500) personalKcalKnown = pk;
      }
      if (!personalKcalKnown && window.householdShares && window.householdShares.athleteCals >= 1200) {
        personalKcalKnown = Math.round(window.householdShares.athleteCals);
      }
      if (personalKcalKnown > 0) kcal = personalKcalKnown;
      const mEl = document.getElementById("mifflin_live_readout");
      if (!personalKcalKnown && mEl) {
        const km = mEl.innerText.match(/Tagesziel[^0-9]*([0-9][0-9.,]*)\s*kcal/i);
        if (km) kcal = parseInt(km[1].replace(/[.,]/g, ""), 10) || kcal;
      }
      const pEl = document.getElementById("macro_prot_val");
      const cEl = document.getElementById("macro_carb_val");
      const fEl = document.getElementById("macro_fat_val");
      if (pEl && parseInt(pEl.innerText, 10) > 20) prot = parseInt(pEl.innerText, 10);
      if (cEl && parseInt(cEl.innerText, 10) > 20) carbs = parseInt(cEl.innerText, 10);
      if (fEl && parseInt(fEl.innerText, 10) > 15) fat = parseInt(fEl.innerText, 10);
    } catch (e) {}
    try {
      const hero = document.querySelector("#remk-v34-nutri-clean-panel .v390-macro-hero");
      if (hero) {
        const txt = hero.innerText || "";
        const mGoal = txt.match(/von\s+([0-9][0-9.,]*)\s*kcal\s*Ziel/i);
        if (mGoal) {
          const parsedGoal = parseInt(mGoal[1].replace(/[.,]/g, ""), 10) || 0;
          if (parsedGoal >= 1200 && (!personalKcalKnown || parsedGoal <= personalKcalKnown + 600)) {
            kcal = parsedGoal;
          }
        }
        const mP = txt.match(/Protein\s*\d+\s*\/\s*(\d+)g/i);
        const mC = txt.match(/Carbs\s*\d+\s*\/\s*(\d+)g/i);
        const mF = txt.match(/Fett\s*\d+\s*\/\s*(\d+)g/i);
        if (mP) prot = parseInt(mP[1], 10) || prot;
        if (mC) carbs = parseInt(mC[1], 10) || carbs;
        if (mF) fat = parseInt(mF[1], 10) || fat;
      }
    } catch (e) {}
    return { kcal: Math.max(1200, kcal), prot: Math.max(40, prot), carbs: Math.max(40, carbs), fat: Math.max(25, fat) };
  }

  function resolveDaySlotsSafe(iso) {
    const dayData = loadDayData(iso);
    const out = {};
    SLOTS.forEach(function (sl) {
      let box = null;
      if (window.REMK_V393 && typeof window.REMK_V393.resolveSlotForRecipe === "function") {
        try { box = window.REMK_V393.resolveSlotForRecipe(iso, sl.key); } catch (e) {}
      }
      if (!box) {
        const ov = dayData.slots[sl.key] || {};
        box = {
          primary: ov.deleted ? null : (ov.primary || null),
          extras: Array.isArray(ov.extras) ? ov.extras : []
        };
      }
      out[sl.key] = box;
    });
    return out;
  }

  function computeDayRebalanceState(iso) {
    const targets = getTargetMacrosForDate();
    const resolved = resolveDaySlotsSafe(iso);
    const calEvs = safeParse(localStorage.getItem(K_CAL), {});
    const dayEv = calEvs[iso] || null;

    let eatenKcal = 0, eatenProt = 0, eatenCarbs = 0, eatenFat = 0;
    let openKcal = 0, openOrigKcal = 0;
    const openSlots = [];
    let hasRebalanced = false;

    SLOTS.forEach(function (sl) {
      const box = resolved[sl.key];
      if (!box) return;
      if (box.primary) {
        const m = box.primary;
        if (m._rebalPct && m._rebalPct !== 100) hasRebalanced = true;
        if (m.eaten) {
          eatenKcal  += num(m.kcal);
          eatenProt  += num(m.prot);
          eatenCarbs += num(m.carbs);
          eatenFat   += num(m.fat);
        } else {
          const ok = num(m._origKcal !== undefined ? m._origKcal : m.kcal);
          openKcal += num(m.kcal);
          openOrigKcal += ok;
          openSlots.push({ key: sl.key, label: sl.label, meal: m });
        }
      }
      (box.extras || []).forEach(function (ex) {
        if (ex && ex.eaten !== false) {
          eatenKcal  += num(ex.kcal);
          eatenProt  += num(ex.prot);
          eatenCarbs += num(ex.carbs);
          eatenFat   += num(ex.fat);
        }
      });
    });

    if (dayEv && Array.isArray(dayEv.meals)) {
      dayEv.meals.forEach(function (em) {
        if (em && em.eaten) {
          eatenKcal += num(em.kcal);
          eatenProt += num(em.prot);
        }
      });
    }

    return {
      iso: iso,
      targets: targets,
      eatenKcal: Math.round(eatenKcal),
      openKcal: Math.round(openKcal),
      openOrigKcal: Math.round(openOrigKcal),
      remKcal: Math.max(0, Math.round(targets.kcal - eatenKcal)),
      remProt: Math.max(0, Math.round(targets.prot - eatenProt)),
      remCarbs: Math.max(0, Math.round(targets.carbs - eatenCarbs)),
      remFat: Math.max(0, Math.round(targets.fat - eatenFat)),
      plannedDeltaKcal: Math.round((eatenKcal + openKcal) - targets.kcal),
      openSlots: openSlots,
      hasRebalanced: hasRebalanced
    };
  }

  function rebalanceRestOfDay(iso, silent) {
    const targetIso = iso || getActiveIso();
    const st = computeDayRebalanceState(targetIso);
    if (!st.openSlots.length || st.openOrigKcal <= 0) {
      if (!silent) toast("ℹ️ Keine offenen Mahlzeiten für den Resttag vorhanden.");
      return false;
    }

    const factor = Math.max(0.45, Math.min(1.65, st.remKcal / Math.max(1, st.openOrigKcal)));
    const pct = Math.round(factor * 100);

    let sumOrigP = 0, sumOrigC = 0, sumOrigF = 0;
    st.openSlots.forEach(function (s) {
      const m = s.meal;
      sumOrigP += num(m._origProt  !== undefined ? m._origProt  : m.prot);
      sumOrigC += num(m._origCarbs !== undefined ? m._origCarbs : m.carbs);
      sumOrigF += num(m._origFat   !== undefined ? m._origFat   : m.fat);
    });
    const fP = sumOrigP > 0 ? Math.max(factor * 0.85, Math.min(factor * 1.18, st.remProt  / sumOrigP)) : factor;
    const fC = sumOrigC > 0 ? Math.max(factor * 0.80, Math.min(factor * 1.20, st.remCarbs / sumOrigC)) : factor;
    const fF = sumOrigF > 0 ? Math.max(factor * 0.80, Math.min(factor * 1.18, st.remFat   / sumOrigF)) : factor;

    const dayData = loadDayData(targetIso);
    st.openSlots.forEach(function (s) {
      const m = s.meal;
      const origK = num(m._origKcal  !== undefined ? m._origKcal  : m.kcal);
      const origP = num(m._origProt  !== undefined ? m._origProt  : m.prot);
      const origC = num(m._origCarbs !== undefined ? m._origCarbs : m.carbs);
      const origF = num(m._origFat   !== undefined ? m._origFat   : m.fat);

      const newP = Math.max(0, Math.round(origP * fP));
      const newC = Math.max(0, Math.round(origC * fC));
      const newF = Math.max(0, Math.round(origF * fF));
      const macroK = (newP * 4) + (newC * 4) + (newF * 9);
      const targetSlotK = Math.max(50, Math.round(origK * factor));
      const blendedK = Math.max(50, Math.round((targetSlotK * 0.65) + (macroK * 0.35)));

      if (!dayData.slots[s.key]) dayData.slots[s.key] = {};
      dayData.slots[s.key].deleted = false;
      dayData.slots[s.key].primary = Object.assign({}, m, {
        kcal: blendedK,
        prot: newP,
        carbs: newC,
        fat: newF,
        eaten: false,
        _origKcal: origK,
        _origProt: origP,
        _origCarbs: origC,
        _origFat: origF,
        _rebalPct: pct
      });
    });

    saveDayData(targetIso, dayData);
    if (window.REMK_V390 && typeof window.REMK_V390.refreshNutri === "function") {
      window.REMK_V390.refreshNutri();
    }
    if (typeof window.pushCleanUiStateToWatchV359 === "function") {
      try { window.pushCleanUiStateToWatchV359(false); } catch (e) {}
    }
    if (!silent) {
      toast("⚖️ Resttag ausgeglichen: " + st.openSlots.length + " offene Mahlzeit" + (st.openSlots.length > 1 ? "en" : "") + " auf ~" + pct + " % Portion angepasst!");
    }
    return true;
  }

  function resetRebalanceForDay(iso, silent) {
    const targetIso = iso || getActiveIso();
    const dayData = loadDayData(targetIso);
    let changed = false;
    SLOTS.forEach(function (sl) {
      const ov = dayData.slots[sl.key];
      if (ov && ov.primary && ov.primary._origKcal !== undefined) {
        ov.primary.kcal  = ov.primary._origKcal;
        ov.primary.prot  = ov.primary._origProt;
        ov.primary.carbs = ov.primary._origCarbs;
        ov.primary.fat   = ov.primary._origFat;
        delete ov.primary._origKcal;
        delete ov.primary._origProt;
        delete ov.primary._origCarbs;
        delete ov.primary._origFat;
        delete ov.primary._rebalPct;
        changed = true;
      }
    });
    if (changed) {
      saveDayData(targetIso, dayData);
      if (window.REMK_V390 && typeof window.REMK_V390.refreshNutri === "function") {
        window.REMK_V390.refreshNutri();
      }
      if (typeof window.pushCleanUiStateToWatchV359 === "function") {
        try { window.pushCleanUiStateToWatchV359(false); } catch (e) {}
      }
      if (!silent) toast("↩️ Original-Portionen für heute wiederhergestellt.");
    }
  }

  function toggleAutoRebalance(iso) {
    const next = !isAutoRebalEnabled();
    setAutoRebalEnabled(next);
    toast(next ? "⚖️ Auto-Resttag-Ausgleich: AN" : "⚖️ Auto-Resttag-Ausgleich: AUS");
    if (next) {
      rebalanceRestOfDay(iso || getActiveIso(), true);
    } else if (window.REMK_V390 && typeof window.REMK_V390.refreshNutri === "function") {
      window.REMK_V390.refreshNutri();
    }
  }

  // --------------------------------------------------------------------------
  // TEIL B: NÄHRSTOFF-DETAILS + AUTO-ANREICHERUNG ALLER 466+ REZEPTE
  // --------------------------------------------------------------------------
  function emptyExt() {
    return { fiber: 0, sugar: 0, satFat: 0, salt: 0, iron: 0, ca: 0, mg: 0, k: 0, vitC: 0, o3: 0 };
  }

  function findMatchingSourceForTitle(titleStr) {
    const raw = String(titleStr || "").trim();
    if (!raw) return null;
    const clean = raw.replace(/\s*\(\d+\s*g\)\s*$/i, "").trim().toLowerCase();
    const gMatch = raw.match(/\((\d+)\s*g\)/i);
    const grams = gMatch ? parseInt(gMatch[1], 10) : null;

    const recs = getAllRecipesPool();
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i];
      if (r && r.name && r.name.toLowerCase() === clean) return { kind: "recipe", obj: r, grams: null };
    }
    const bls = Array.isArray(window.REMK_LOCAL_BLS_FOOD_DB) ? window.REMK_LOCAL_BLS_FOOD_DB : [];
    for (let i = 0; i < bls.length; i++) {
      const b = bls[i];
      if (!b || !b.name) continue;
      const bn = b.name.toLowerCase();
      if (bn === clean || bn.indexOf(clean) === 0 || (clean.length >= 5 && bn.indexOf(clean) !== -1)) {
        return { kind: "bls", obj: b, grams: grams || b.defaultG || 100 };
      }
    }
    if (clean.length >= 5) {
      for (let i = 0; i < recs.length; i++) {
        const r = recs[i];
        if (r && r.name && r.name.toLowerCase().indexOf(clean) !== -1) return { kind: "recipe", obj: r, grams: null };
      }
    }
    return null;
  }

  function estimateExtFromRecipeFields(r) {
    const ingStr = Array.isArray(r.ingredients)
      ? r.ingredients.map(function (x) { return typeof x === "string" ? x : String(x && x.name || ""); }).join(" ").toLowerCase()
      : String(r.name || "").toLowerCase();
    const kcal = num(r.cals || r.kcal, 500);
    const carbs = num(r.carbs, Math.round(kcal * 0.11));
    const fat = num(r.fat, Math.round(kcal * 0.03));

    let fiber = 1.5;
    if (/chia|leinsamen|flohsamen/.test(ingStr)) fiber += 6.0;
    if (/hafer|vollkorn|roggen|knäcke|dinkel|quinoa|buchweizen|hirse/.test(ingStr)) fiber += 4.2;
    if (/linse|bohne|kichererbse|erbse|edamame|hummus/.test(ingStr)) fiber += 5.5;
    if (/beere|himbeer|brombeer|apfel|birne|banane|kiwi|orange|avocado/.test(ingStr)) fiber += 3.0;
    if (/brokkoli|spinat|paprika|zucchini|karotte|möhre|tomate|gurke|kohl|salat|pilz|champignon|kürbis|spargel|blumenkohl|fenchel|aubergine/.test(ingStr)) fiber += 3.4;
    if (/mandel|walnuss|cashew|erdnuss|kürbiskern|sonnenblumenkern|kokos/.test(ingStr)) fiber += 2.0;
    fiber = round1(Math.min(22, Math.max(1.0, fiber)));

    const sugar = /honig|ahorn|agave|marmelade|dattel|rosine|banane|mango|ananas|traube|apfel|beere/.test(ingStr)
      ? round1(Math.min(carbs, Math.max(4.0, carbs * 0.40)))
      : (/skyr|quark|joghurt|milch|kefir/.test(ingStr) ? round1(Math.min(carbs, Math.max(3.0, carbs * 0.25))) : round1(Math.min(carbs, Math.max(1.0, carbs * 0.14))));

    const satFat = /kokos|butter|käse|feta|mozzarella|parmesan|gouda|schmand|sahne|mascarpone|bacon|speck|salami|schokolade/.test(ingStr)
      ? round1(Math.min(fat, fat * 0.46))
      : round1(Math.min(fat, fat * 0.22));

    const salt = /schinken|räucherlachs|forelle|matjes|feta|harzer|käse|parmesan|sojasauce|olive|kaper|gewürzgurke|brühe|senf|brezel|brot|wrap|thunfisch/.test(ingStr) ? 1.65 : 0.85;
    const iron = round1(1.2 + (/rind|tatar|spinat|linse|bohne|kichererbse|tofu|tempeh|hafer|kürbiskern|chia|leinsamen|ei|eier/.test(ingStr) ? 2.4 : 0.4));
    const ca = Math.round(75 + (/skyr|quark|joghurt|milch|käse|feta|mozzarella|parmesan|chia|sesam|tahini|brokkoli|grünkohl|tofu|mandel/.test(ingStr) ? 195 : 25));
    const mg = Math.round(45 + (/hafer|spinat|banane|mandel|cashew|walnuss|kürbiskern|chia|leinsamen|quinoa|linse|bohne|avocado|kakao/.test(ingStr) ? 75 : 15));
    const k = Math.round(380 + (/kartoffel|süßkartoffel|banane|spinat|tomate|avocado|lachs|linse|bohne|kürbis|champignon|fenchel|joghurt|skyr/.test(ingStr) ? 320 : 80));
    const vitC = Math.round(8 + (/paprika|brokkoli|kiwi|erdbeer|orange|zitrone|limette|grünkohl|rosenkohl|kohlrabi|tomate|spinat|petersilie|beere/.test(ingStr) ? 34 : 4));
    const o3 = round2(0.15 + (/lachs|makrele|hering|forelle|sardine|leinöl|leinsamen|chia|walnuss|hanf|rapsöl/.test(ingStr) ? 1.25 : 0.05));

    return { fiber: fiber, sugar: sugar, satFat: satFat, salt: salt, iron: iron, ca: ca, mg: mg, k: k, vitC: vitC, o3: o3 };
  }

  function enrichAllRecipesOnce() {
    const pools = [];
    if (typeof window.getSafeRecipeDB === "function") {
      try { pools.push(window.getSafeRecipeDB()); } catch (e) {}
    }
    if (typeof recipeDB !== "undefined" && Array.isArray(recipeDB)) pools.push(recipeDB);
    if (Array.isArray(window.recipeDB)) pools.push(window.recipeDB);

    pools.forEach(function (arr) {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const r = arr[i];
        if (!r || typeof r !== "object" || r.fiber !== undefined) continue;
        const ext = estimateExtFromRecipeFields(r);
        r.fiber = ext.fiber; r.sugar = ext.sugar; r.satFat = ext.satFat; r.salt = ext.salt;
        r.iron = ext.iron; r.ca = ext.ca; r.mg = ext.mg; r.k = ext.k; r.vitC = ext.vitC; r.o3 = ext.o3;
      }
    });
  }

  function extractExtendedNutrients(item, factor) {
    const f = num(factor, 1);
    const t = emptyExt();
    if (!item) return t;

    if (item.fiber !== undefined || item.iron !== undefined || item.vitC !== undefined) {
      return {
        fiber: round1(num(item.fiber) * f),
        sugar: round1(num(item.sugar) * f),
        satFat: round1(num(item.satFat) * f),
        salt: round2(num(item.salt) * f),
        iron: round1(num(item.iron) * f),
        ca: Math.round(num(item.ca) * f),
        mg: Math.round(num(item.mg) * f),
        k: Math.round(num(item.k) * f),
        vitC: Math.round(num(item.vitC) * f),
        o3: round2(num(item.o3) * f)
      };
    }

    const hit = findMatchingSourceForTitle(item.title || item.name || "");
    if (hit && hit.kind === "recipe") {
      if (hit.obj.fiber === undefined) {
        const est = estimateExtFromRecipeFields(hit.obj);
        Object.assign(hit.obj, est);
      }
      const scaleK = (item.kcal && hit.obj.cals) ? (num(item.kcal) / Math.max(1, num(hit.obj.cals))) : 1;
      return extractExtendedNutrients(hit.obj, f * scaleK);
    }
    if (hit && hit.kind === "bls") {
      return extractExtendedNutrients(hit.obj, (hit.grams / 100) * f);
    }

    const ingLines = Array.isArray(item.ingredients)
      ? item.ingredients.map(function (ing) {
          if (typeof ing === "string") return ing;
          return (ing.amount || "") + " " + (ing.unit || "") + " " + (ing.name || "");
        }).join("\n")
      : (Array.isArray(item.ings) ? item.ings.join("\n") : "");

    if (ingLines && typeof window.REMK_OFFLINE_INGREDIENT_CALC === "function") {
      const calc = window.REMK_OFFLINE_INGREDIENT_CALC(ingLines);
      if (calc && calc.totals && calc.items && calc.items.length > 0) {
        return extractExtendedNutrients(calc.totals, f);
      }
    }

    const kcal = num(item.kcal || item.cals, 0);
    const carbs = num(item.carbs, 0);
    const fat = num(item.fat, 0);
    if (kcal > 0) {
      return {
        fiber: round1(Math.min(12, carbs * 0.12) * f),
        sugar: round1(Math.min(carbs, carbs * 0.22) * f),
        satFat: round1(Math.min(fat, fat * 0.30) * f),
        salt: round2(Math.min(2.4, (kcal / 500) * 1.1) * f),
        iron: round1((kcal / 500) * 1.6 * f),
        ca: Math.round((kcal / 500) * 110 * f),
        mg: Math.round((kcal / 500) * 55 * f),
        k: Math.round((kcal / 500) * 420 * f),
        vitC: Math.round((kcal / 500) * 14 * f),
        o3: round2((fat / 20) * 0.25 * f)
      };
    }
    return t;
  }

  function getNutrientBadges(ext, isDaily) {
    const badges = [];
    const m = isDaily ? 2.2 : 1.0;
    if (ext.fiber >= 8 * m) badges.push("🌾 Ballaststoff-Boost");
    if (ext.iron >= 3.2 * m) badges.push("🩸 Eisenreich");
    if (ext.o3 >= 0.7 * m) badges.push("🐟 Omega-3");
    if (ext.vitC >= 32 * m) badges.push("🍊 Vitamin-C-Stark");
    if (ext.ca >= 240 * m) badges.push("🦴 Kalziumreich");
    if (ext.mg >= 95 * m) badges.push("⚡ Magnesium");
    return badges;
  }

  function renderNutrientDetailsHTML(itemOrTotals, title, isDaily) {
    const ext = extractExtendedNutrients(itemOrTotals, 1);
    const ref = getDachRef();
    const badges = getNutrientBadges(ext, Boolean(isDaily));

    const rows = [
      { label: "Ballaststoffe", val: ext.fiber, unit: "g", ref: ref.fiber, limit: false },
      { label: "Zucker", val: ext.sugar, unit: "g", ref: ref.sugar, limit: true },
      { label: "Gesättigte Fette", val: ext.satFat, unit: "g", ref: ref.satFat, limit: true },
      { label: "Salz", val: ext.salt, unit: "g", ref: ref.salt, limit: true },
      { label: "Eisen", val: ext.iron, unit: "mg", ref: ref.iron, limit: false },
      { label: "Kalzium", val: ext.ca, unit: "mg", ref: ref.ca, limit: false },
      { label: "Magnesium", val: ext.mg, unit: "mg", ref: ref.mg, limit: false },
      { label: "Kalium", val: ext.k, unit: "mg", ref: ref.k, limit: false },
      { label: "Vitamin C", val: ext.vitC, unit: "mg", ref: ref.vitC, limit: false },
      { label: "Omega-3", val: ext.o3, unit: "g", ref: ref.o3, limit: false }
    ];

    const barsHTML = rows.map(function (r) {
      const pct = Math.min(100, Math.round((num(r.val) / Math.max(0.1, r.ref)) * 100));
      const color = r.limit
        ? (pct > 85 ? "#ef4444" : (pct > 60 ? "#f59e0b" : "#10b981"))
        : (pct >= 30 ? "#0284c7" : "#64748b");
      return (
        '<div style="margin-bottom:6px;">' +
          '<div class="v40-nutri-row-head">' +
            '<span>' + r.label + '</span>' +
            '<span><b>' + r.val + ' ' + r.unit + '</b> <span class="v40-nutri-muted">(' + pct + '% · ' + (r.limit ? 'max. ' : '') + r.ref + r.unit + ')</span></span>' +
          '</div>' +
          '<div class="v40-nutri-track"><div style="height:100%;width:' + pct + '%;background:' + color + ';border-radius:99px;"></div></div>' +
        '</div>'
      );
    }).join("");

    const badgeHTML = badges.length
      ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px;">' +
          badges.map(function (b) { return '<span class="v40-badge">' + b + '</span>'; }).join("") +
        '</div>'
      : "";

    return (
      '<details class="remk-v40-nutrients v40-nutri-details">' +
        '<summary class="v40-nutri-summary">' +
          '<span>🔬 ' + esc(title || "Nährstoff-Details (DACH)") + '</span>' +
          '<span style="font-weight:700;font-size:0.70rem;color:var(--v34-cyan,#0284c7);">aufklappen ▾</span>' +
        '</summary>' +
        '<div style="margin-top:9px;">' +
          badgeHTML +
          barsHTML +
        '</div>' +
      '</details>'
    );
  }

  function computeTodayExtendedTotals(iso) {
    const resolved = resolveDaySlotsSafe(iso || getActiveIso());
    const totals = emptyExt();
    let count = 0;

    function addMeal(m) {
      if (!m || !m.eaten) return;
      const ext = extractExtendedNutrients(m, 1);
      Object.keys(totals).forEach(function (k) { totals[k] += num(ext[k]); });
      count++;
    }

    SLOTS.forEach(function (sl) {
      const box = resolved[sl.key];
      if (!box) return;
      if (box.primary && box.primary.eaten) addMeal(box.primary);
      (box.extras || []).forEach(function (ex) { if (ex && ex.eaten !== false) addMeal(ex); });
    });

    totals.fiber = round1(totals.fiber);
    totals.sugar = round1(totals.sugar);
    totals.satFat = round1(totals.satFat);
    totals.salt = round2(totals.salt);
    totals.iron = round1(totals.iron);
    totals.ca = Math.round(totals.ca);
    totals.mg = Math.round(totals.mg);
    totals.k = Math.round(totals.k);
    totals.vitC = Math.round(totals.vitC);
    totals.o3 = round2(totals.o3);
    return { totals: totals, count: count };
  }

  // --------------------------------------------------------------------------
  // TEIL C: UNIVERSAL .REMK KOMPLETT- & TEIL-BACKUP (+ 1-KLICK-UNDO)
  // --------------------------------------------------------------------------
  function collectRemkStorage(scope) {
    const sc = scope || "full";
    const data = {};
    const matchers = {
      plans: function (k) { return /plan|split|workout|routine|cardio|stretch|athlet|weekday/i.test(k); },
      recipes: function (k) { return /rezept|recipe|kombi|food|barcode|pin|shop/i.test(k); },
      profile: function (k) { return /profile|user|setting|ziel|goal|anamnese|body|weight/i.test(k); }
    };
    const fn = matchers[sc];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k === UNDO_KEY) continue;
      if (!k.startsWith("remk_") && !k.startsWith("REMK_")) continue;
      if (sc !== "full" && fn && !fn(k)) continue;
      data[k] = localStorage.getItem(k);
    }
    return data;
  }

  function createUndoSnapshot() {
    try {
      const raw = JSON.stringify({ createdAt: new Date().toISOString(), data: collectRemkStorage("full") });
      const packed = (window.LZString && typeof window.LZString.compressToUTF16 === "function")
        ? "LZ16:" + window.LZString.compressToUTF16(raw)
        : raw;
      localStorage.setItem(UNDO_KEY, packed);
      return true;
    } catch (e) { return false; }
  }

  function restoreUndoSnapshot() {
    const packed = localStorage.getItem(UNDO_KEY);
    if (!packed) return { ok: false, msg: "Kein Wiederherstellungspunkt vorhanden." };
    const raw = (packed.indexOf("LZ16:") === 0 && window.LZString && typeof window.LZString.decompressFromUTF16 === "function")
      ? window.LZString.decompressFromUTF16(packed.slice(5))
      : packed;
    const snap = safeParse(raw, null);
    if (!snap || !snap.data) return { ok: false, msg: "Wiederherstellungspunkt konnte nicht gelesen werden." };

    Object.keys(collectRemkStorage("full")).forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(snap.data).forEach(function (k) { localStorage.setItem(k, snap.data[k]); });
    return { ok: true, msg: "Stand vom " + new Date(snap.createdAt).toLocaleString("de-DE") + " wiederhergestellt." };
  }

  function exportRemkFile(scope) {
    const sc = scope || "full";
    const entries = collectRemkStorage(sc);
    const payload = {
      format: "REMK_BACKUP_V40",
      version: V40_VERSION,
      scope: sc,
      exportedAt: new Date().toISOString(),
      entries: entries
    };
    const json = JSON.stringify(payload);
    const body = (window.LZString && typeof window.LZString.compressToEncodedURIComponent === "function")
      ? "REMK40LZ:" + window.LZString.compressToEncodedURIComponent(json)
      : json;
    const fname = "REMK_360_" + sc + "_" + todayIso() + ".remk";

    if (window.AndroidNativeBridge && typeof window.AndroidNativeBridge.saveTextFile === "function") {
      try { window.AndroidNativeBridge.saveTextFile(fname, body); return Object.keys(entries).length; } catch (e) {}
    }
    const blob = new Blob([body], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return Object.keys(entries).length;
  }

  function importRemkText(rawText, mode) {
    const impMode = mode || "merge";
    if (!rawText) return { ok: false, msg: "Leere Datei." };
    const trimmed = String(rawText).trim();
    const decoded = (trimmed.indexOf("REMK40LZ:") === 0 && window.LZString && typeof window.LZString.decompressFromEncodedURIComponent === "function")
      ? window.LZString.decompressFromEncodedURIComponent(trimmed.slice(9))
      : trimmed;
    const payload = safeParse(decoded, null);
    if (!payload || payload.format !== "REMK_BACKUP_V40" || !payload.entries) {
      return { ok: false, msg: "Ungültige .remk-Datei." };
    }

    createUndoSnapshot();
    if (impMode === "replace") {
      Object.keys(collectRemkStorage(payload.scope || "full")).forEach(function (k) { localStorage.removeItem(k); });
    }

    let cnt = 0;
    Object.keys(payload.entries).forEach(function (k) {
      const v = payload.entries[k];
      if (impMode === "merge") {
        const cur = safeParse(localStorage.getItem(k), null);
        const inc = safeParse(v, null);
        if (Array.isArray(cur) && Array.isArray(inc)) {
          const seen = new Set(cur.map(function (x) { return JSON.stringify(x); }));
          const merged = cur.concat(inc.filter(function (x) { return !seen.has(JSON.stringify(x)); }));
          localStorage.setItem(k, JSON.stringify(merged));
        } else if (cur && inc && typeof cur === "object" && typeof inc === "object" && !Array.isArray(cur)) {
          localStorage.setItem(k, JSON.stringify(Object.assign({}, cur, inc)));
        } else {
          localStorage.setItem(k, v);
        }
      } else {
        localStorage.setItem(k, v);
      }
      cnt++;
    });

    return { ok: true, count: cnt, msg: cnt + " Datenbereiche (" + (impMode === "merge" ? "zusammengeführt" : "ersetzt") + ") importiert. 1-Klick-Undo aktiv." };
  }

  // --------------------------------------------------------------------------
  // TEIL D: 100-%-OFFLINE-COACH-ENGINE (MIT PARTNER-TRENNUNG p1 / p2)
  // --------------------------------------------------------------------------
  function readLocalCoachSamples() {
    const slot = getPartnerSlot();
    const isP2 = (slot === "p2");
    const p2Suf = isP2 ? "_p2" : "";
    const weights = [];
    const calories = [];
    const sessions = [];

    const weightKeys = isP2
      ? ["remk_anamnese_checkins_p2", "remk_body_measurements_p2"]
      : ["remk_anamnese_checkins", "remk_body_measurements", "remk_body_measurements_p1"];

    weightKeys.forEach(function (key) {
      const arr = safeParse(localStorage.getItem(key), []);
      if (Array.isArray(arr)) {
        arr.forEach(function (it) {
          if (!it || typeof it !== "object") return;
          const w = num(it.weight || it.kg || it.gewicht);
          const dt = it.date || it.iso || (it.ts ? new Date(it.ts).toISOString().slice(0, 10) : "");
          if (w > 30 && w < 250 && dt) weights.push({ date: String(dt).slice(0, 10), kg: w });
        });
      }
    });

    const allDays = loadAllDays();
    Object.keys(allDays || {}).forEach(function (iso) {
      const day = allDays[iso];
      if (!day || !day.slots) return;
      let sumK = 0;
      SLOTS.forEach(function (sl) {
        const ov = day.slots[sl.key];
        if (!ov) return;
        if (ov.primary && ov.primary.eaten) sumK += num(ov.primary.kcal);
        if (Array.isArray(ov.extras)) ov.extras.forEach(function (ex) { if (ex && ex.eaten !== false) sumK += num(ex.kcal); });
      });
      if (sumK >= 600) calories.push({ date: iso, kcal: Math.round(sumK) });
    });

    const histKeys = [
      "remk_v354_unified_ex_history_v1" + p2Suf,
      "remk_v34_workout_history_v1" + p2Suf,
      "remk_v34_history_v1" + p2Suf,
      "remk_workout_history_v354_" + slot
    ];

    histKeys.forEach(function (key) {
      const raw = safeParse(localStorage.getItem(key), null);
      if (!raw) return;
      if (Array.isArray(raw)) {
        raw.forEach(function (h) {
          if (!h) return;
          const dt = h.date || (h.ts ? new Date(h.ts).toISOString().slice(0, 10) : "");
          if (h.exercise && num(h.weight) > 0 && num(h.reps) > 0) {
            sessions.push({ date: dt, exercise: h.exercise, weight: num(h.weight), reps: num(h.reps) });
          } else if (Array.isArray(h.exercises)) {
            h.exercises.forEach(function (ex) {
              const nm = ex.name || ex.title;
              if (!nm || !Array.isArray(ex.sets)) return;
              let best = null;
              ex.sets.forEach(function (s) {
                const w = num(s.kg || s.weight);
                const r = num(s.reps);
                if (w > 0 && r > 0) {
                  const e1 = w * (1 + r / 30);
                  if (!best || e1 > best.e1) best = { date: dt, exercise: nm, weight: w, reps: r, e1: e1 };
                }
              });
              if (best) sessions.push(best);
            });
          }
        });
      } else if (typeof raw === "object") {
        Object.keys(raw).forEach(function (exName) {
          const list = raw[exName];
          if (!Array.isArray(list)) return;
          list.forEach(function (e) {
            const w = num(e.kg || e.weight || e.bestKg);
            const r = num(e.reps || e.bestReps);
            if (w > 0 && r > 0) sessions.push({ date: e.date || "", exercise: exName, weight: w, reps: r });
          });
        });
      }
    });

    return { slot: slot, weights: weights, calories: calories, sessions: sessions };
  }

  function runAdaptiveMetabolicCheck(opts) {
    const o = opts || {};
    const weights = Array.isArray(o.weights) ? o.weights : [];
    const calories = Array.isArray(o.calories) ? o.calories : [];
    const goalDelta = num(o.targetWeeklyDeltaKg, -0.35);

    if (weights.length < 4 || calories.length < 4) {
      return {
        ready: false,
        headline: "Sammle noch Daten für den adaptiven Stoffwechsel-Check",
        detail: "Tracke mindestens 4 Wiege- und Kalorientage innerhalb der letzten 14 Tage — dann berechnet RE:MK deinen echten Verbrauch zu 100 % offline."
      };
    }

    const sortedW = weights.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(-14);
    const mid = Math.max(1, Math.floor(sortedW.length / 2));
    const avgW1 = sortedW.slice(0, mid).reduce(function (s, x) { return s + num(x.kg); }, 0) / mid;
    const avgW2 = sortedW.slice(mid).reduce(function (s, x) { return s + num(x.kg); }, 0) / Math.max(1, sortedW.length - mid);
    const weeklyDeltaKg = round1(avgW2 - avgW1);

    const recentCals = calories.slice(-14);
    const avgIntake = Math.round(recentCals.reduce(function (s, x) { return s + num(x.kcal); }, 0) / recentCals.length);
    const estimatedTDEE = Math.max(1200, Math.round(avgIntake - (weeklyDeltaKg * 1100)));
    const diffToGoal = weeklyDeltaKg - goalDelta;
    let kcalAdjust = 0;
    if (Math.abs(diffToGoal) >= 0.15) {
      kcalAdjust = Math.round(-diffToGoal * 650);
      kcalAdjust = Math.max(-200, Math.min(200, Math.round(kcalAdjust / 25) * 25));
    }

    return {
      ready: true,
      avgIntake: avgIntake,
      weeklyDeltaKg: weeklyDeltaKg,
      estimatedTDEE: estimatedTDEE,
      kcalAdjust: kcalAdjust,
      headline: kcalAdjust === 0
        ? "Dein Kurs sitzt exakt im Zielkorridor"
        : ("Empfehlung: " + (kcalAdjust > 0 ? "+" : "") + kcalAdjust + " kcal/Tag anpassen"),
      detail: "Trend: " + (weeklyDeltaKg > 0 ? "+" : "") + weeklyDeltaKg + " kg/Woche bei Ø " + avgIntake.toLocaleString("de-DE") + " kcal/Tag → geschätzter Real-Verbrauch ca. " + estimatedTDEE.toLocaleString("de-DE") + " kcal/Tag."
    };
  }

  function detectTrainingPlateaus(sessions) {
    const byEx = {};
    (sessions || []).forEach(function (s) {
      const name = String(s.exercise || "").trim();
      if (!name || num(s.reps) <= 0 || num(s.weight) <= 0) return;
      const e1rm = round1(num(s.weight) * (1 + num(s.reps) / 30));
      if (!byEx[name]) byEx[name] = [];
      byEx[name].push({ date: s.date || "", e1rm: e1rm });
    });

    const out = [];
    Object.keys(byEx).forEach(function (ex) {
      const list = byEx[ex];
      if (list.length < 3) return;
      const last3 = list.slice(-3);
      if ((last3[2].e1rm - last3[0].e1rm) <= 0.5) {
        out.push({
          exercise: ex,
          lastE1RM: last3[2].e1rm,
          options: [
            "1 Woche Deload (−10 % Gewicht, Fokus Technik)",
            "Wdh.-Bereich wechseln (z. B. 6–8 statt 10–12 Wdh.)",
            "Übungsvariante für 4 Wochen aus der RE:MK-Bibliothek tauschen"
          ]
        });
      }
    });
    return out.slice(0, 5);
  }

  // --------------------------------------------------------------------------
  // TEIL E: KOMBI-MAHLZEITEN + WEBP-FOTO IN INDEXEDDB + 1-TAP LOG
  // --------------------------------------------------------------------------
  function openMediaDB() {
    return new Promise(function (resolve, reject) {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function compressImageToWebP(file, maxWidth, quality) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, (maxWidth || 640) / bmp.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return new Promise(function (res) { canvas.toBlob(function (b) { res(b); }, "image/webp", quality || 0.72); });
  }

  async function saveKombiPhoto(id, file) {
    const webp = await compressImageToWebP(file, 640, 0.72);
    const db = await openMediaDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(webp, id);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  }

  async function loadKombiPhotoURL(id) {
    try {
      const db = await openMediaDB();
      return new Promise(function (resolve) {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = function () { resolve(req.result ? URL.createObjectURL(req.result) : null); };
        req.onerror = function () { resolve(null); };
      });
    } catch (e) { return null; }
  }

  function getKombiMeals() { return safeParse(localStorage.getItem(KOMBI_KEY), []); }

  function saveKombiMeal(meal) {
    const list = getKombiMeals();
    const id = meal.id || ("kombi_" + Date.now());
    const entry = Object.assign({ id: id, createdAt: new Date().toISOString() }, meal);
    const idx = list.findIndex(function (x) { return x.id === id; });
    if (idx >= 0) list[idx] = entry; else list.unshift(entry);
    localStorage.setItem(KOMBI_KEY, JSON.stringify(list));
    return entry;
  }

  function logKombiToToday(kombiId, slotKey) {
    const item = getKombiMeals().find(function (x) { return x.id === kombiId; });
    if (!item) return false;
    const iso = getActiveIso();
    const sk = slotKey || "snack";
    const dayData = loadDayData(iso);
    if (!dayData.slots[sk]) dayData.slots[sk] = {};
    const ov = dayData.slots[sk];
    const clean = {
      id: "m_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      title: String(item.name || "Kombi-Gericht").slice(0, 70),
      kcal: Math.round(num(item.kcal)),
      prot: Math.round(num(item.prot)),
      carbs: Math.round(num(item.carbs)),
      fat: Math.round(num(item.fat)),
      fiber: item.fiber, sugar: item.sugar, satFat: item.satFat, salt: item.salt,
      iron: item.iron, ca: item.ca, mg: item.mg, k: item.k, vitC: item.vitC, o3: item.o3,
      eaten: true,
      source: "kombi_v40"
    };
    if (!ov.primary || ov.deleted) {
      ov.deleted = false;
      ov.primary = clean;
    } else {
      if (!Array.isArray(ov.extras)) ov.extras = [];
      ov.extras.push(clean);
    }
    saveDayData(iso, dayData);
    if (window.REMK_V390 && typeof window.REMK_V390.refreshNutri === "function") {
      window.REMK_V390.refreshNutri();
    }
    if (typeof window.pushCleanUiStateToWatchV359 === "function") {
      try { window.pushCleanUiStateToWatchV359(false); } catch (e) {}
    }
    toast("✅ " + clean.title + " für heute geloggt (" + clean.kcal + " kcal)");
    return true;
  }

  async function checkCloudflareDbMeta(metaUrl) {
    if (!navigator.onLine) return { checked: false, reason: "offline" };
    try {
      const res = await fetch(metaUrl || "./db_meta.json", { cache: "no-store" });
      if (!res.ok) return { checked: false, reason: "http_" + res.status };
      const remote = await res.json();
      const cached = safeParse(localStorage.getItem(DB_META_KEY), null);
      const hasUpdate = !cached || cached.bls_version !== remote.bls_version;
      localStorage.setItem(DB_META_KEY, JSON.stringify(remote));
      return { checked: true, hasUpdate: hasUpdate, remote: remote };
    } catch (e) {
      return { checked: false, reason: "network" };
    }
  }

  // --------------------------------------------------------------------------
  // TEIL F: 3-TAB ADAPTIVER OFFLINE-HUB (COACH · KOMBIS · .REMK BACKUP)
  // --------------------------------------------------------------------------
  function ensureHubModal() {
    injectV40ThemeCss();
    let modal = document.getElementById("remk-v40-hub-modal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "remk-v40-hub-modal";
    modal.innerHTML =
      '<div class="v40-modal-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<div>' +
            '<div style="font-size:15px;font-weight:900;letter-spacing:0.01em;">⚡ RE:MK 360° · Coach &amp; Backup</div>' +
            '<div style="font-size:11px;color:var(--v34-muted,#475569);">100 % offline · Alle Daten bleiben auf deinem Gerät</div>' +
          '</div>' +
          '<button type="button" id="remk-v40-close" class="v40-close-btn">✕</button>' +
        '</div>' +
        '<div id="remk-v40-hub-body"></div>' +
      '</div>';
    modal.addEventListener("click", function (ev) { if (ev.target === modal) modal.style.display = "none"; });
    document.body.appendChild(modal);
    modal.querySelector("#remk-v40-close").onclick = function () { modal.style.display = "none"; };
    return modal;
  }

  function renderCoachTab(container) {
    const samples = readLocalCoachSamples();
    const meta = runAdaptiveMetabolicCheck(samples);
    const plateaus = detectTrainingPlateaus(samples.sessions);
    const dbCount = Array.isArray(window.REMK_LOCAL_BLS_FOOD_DB) ? window.REMK_LOCAL_BLS_FOOD_DB.length : 0;
    const recCount = getAllRecipesPool().length;
    const profLabel = samples.slot === "p2" ? "Partner/in" : "Hauptprofil";

    const plateauHtml = plateaus.length
      ? plateaus.map(function (p) {
          return (
            '<div class="v40-box is-warn" style="margin-bottom:8px;padding:10px;">' +
              '<div style="font-size:12px;font-weight:800;">⚠️ ' + esc(p.exercise) + ' (e1RM ~' + p.lastE1RM + ' kg)</div>' +
              '<ul style="margin:6px 0 0 16px;padding:0;font-size:11.5px;color:var(--v34-muted,#475569);line-height:1.45;">' +
                p.options.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join("") +
              '</ul>' +
            '</div>'
          );
        }).join("")
      : '<div style="font-size:12px;color:var(--v34-muted,#475569);">Keine Trainings-Plateaus in den letzten 3 Einheiten erkannt. Weiter stark bleiben!</div>';

    container.innerHTML =
      '<div class="v40-box is-cyan">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
          '<span style="font-size:10.5px;font-weight:800;letter-spacing:0.04em;color:var(--v34-cyan,#0284c7);">📊 ADAPTIVER STOFFWECHSEL-CHECK (14 TAGE)</span>' +
          '<span class="v40-badge">' + profLabel + '</span>' +
        '</div>' +
        '<div style="font-size:14px;font-weight:800;margin:5px 0 3px 0;">' + esc(meta.headline) + '</div>' +
        '<div style="font-size:12px;color:var(--v34-muted,#475569);line-height:1.4;">' + esc(meta.detail) + '</div>' +
      '</div>' +
      '<div class="v40-box">' +
        '<div style="font-size:12px;font-weight:800;margin-bottom:7px;">🏋️ Aktiver Plateau-Berater</div>' +
        plateauHtml +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--v34-muted,#475569);padding:2px 4px;">' +
        '<span>📦 Offline-DB: <b>' + dbCount.toLocaleString("de-DE") + '</b> Lebensmittel · <b>' + recCount + '</b> Rezepte</span>' +
        '<span>100 % lokal</span>' +
      '</div>';
  }

  async function renderKombiTab(container) {
    const list = getKombiMeals();
    let lastCalcExt = null;
    container.innerHTML =
      '<div class="v40-box" style="margin-bottom:12px;">' +
        '<div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">➕ Neues Kombi-Gericht speichern (0 ms offline)</div>' +
        '<input id="v40-k-name" class="v40-inp" placeholder="z. B. Skyr-Hafer-Banane-Schüssel" style="margin-bottom:6px;">' +
        '<textarea id="v40-k-ing" class="v40-inp" rows="2" placeholder="Zutaten für Offline-Rechner: z. B. 250g Skyr, 60g Haferflocken, 100g Banane" style="margin-bottom:6px;font-size:12px;"></textarea>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px;">' +
          '<input id="v40-k-kcal" class="v40-inp" type="number" placeholder="kcal" style="padding:6px;font-size:12px;">' +
          '<input id="v40-k-ew" class="v40-inp" type="number" placeholder="EW g" style="padding:6px;font-size:12px;">' +
          '<input id="v40-k-kh" class="v40-inp" type="number" placeholder="KH g" style="padding:6px;font-size:12px;">' +
          '<input id="v40-k-f" class="v40-inp" type="number" placeholder="Fett g" style="padding:6px;font-size:12px;">' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">' +
          '<input id="v40-k-photo" type="file" accept="image/*" style="font-size:11px;max-width:190px;color:var(--v34-muted,#475569);">' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" id="v40-k-calc" class="v40-rebal-auto-on" style="padding:7px 10px;font-size:11.5px;">🧮 Berechnen</button>' +
            '<button type="button" id="v40-k-save" class="v40-rebal-btn" style="padding:7px 12px;font-size:11.5px;">💾 Speichern</button>' +
          '</div>' +
        '</div>' +
        '<div id="v40-k-msg" style="font-size:11.5px;color:var(--v34-cyan,#0284c7);font-weight:700;margin-top:6px;"></div>' +
      '</div>' +
      '<div id="v40-k-list" style="display:flex;flex-direction:column;gap:8px;">' +
        (list.length ? "" : '<div style="font-size:12px;color:var(--v34-muted,#475569);">Noch keine eigenen Kombi-Gerichte gespeichert.</div>') +
      '</div>';

    container.querySelector("#v40-k-calc").onclick = function () {
      const txt = container.querySelector("#v40-k-ing").value;
      if (typeof window.REMK_OFFLINE_INGREDIENT_CALC === "function") {
        const res = window.REMK_OFFLINE_INGREDIENT_CALC(txt);
        if (res && res.totals && res.items && res.items.length > 0) {
          lastCalcExt = res.totals;
          container.querySelector("#v40-k-kcal").value = Math.round(res.totals.kcal || 0);
          container.querySelector("#v40-k-ew").value = Math.round(res.totals.prot || 0);
          container.querySelector("#v40-k-kh").value = Math.round(res.totals.carbs || 0);
          container.querySelector("#v40-k-f").value = Math.round(res.totals.fat || 0);
          const unm = res.unmatched && res.unmatched.length ? (" · offen: " + res.unmatched.join(", ")) : "";
          container.querySelector("#v40-k-msg").textContent = "✅ " + res.items.length + " Zutat(en) offline inkl. Mikros berechnet" + unm;
          return;
        }
      }
      container.querySelector("#v40-k-msg").textContent = "⚠️ Keine bekannten Zutaten erkannt (z. B. '250g Skyr, 60g Haferflocken').";
    };

    container.querySelector("#v40-k-save").onclick = async function () {
      const name = container.querySelector("#v40-k-name").value.trim();
      if (!name) { container.querySelector("#v40-k-msg").textContent = "Bitte gib einen Namen ein."; return; }
      const mealObj = Object.assign({
        name: name,
        ingredientsText: container.querySelector("#v40-k-ing").value.trim(),
        kcal: num(container.querySelector("#v40-k-kcal").value),
        prot: num(container.querySelector("#v40-k-ew").value),
        carbs: num(container.querySelector("#v40-k-kh").value),
        fat: num(container.querySelector("#v40-k-f").value)
      }, lastCalcExt ? {
        fiber: lastCalcExt.fiber, sugar: lastCalcExt.sugar, satFat: lastCalcExt.satFat, salt: lastCalcExt.salt,
        iron: lastCalcExt.iron, ca: lastCalcExt.ca, mg: lastCalcExt.mg, k: lastCalcExt.k, vitC: lastCalcExt.vitC, o3: lastCalcExt.o3
      } : {});
      const saved = saveKombiMeal(mealObj);
      const fi = container.querySelector("#v40-k-photo");
      if (fi && fi.files && fi.files[0]) {
        try { await saveKombiPhoto(saved.id, fi.files[0]); } catch (e) {}
      }
      toast("✅ Kombi-Gericht gespeichert!");
      renderKombiTab(container);
    };

    const listEl = container.querySelector("#v40-k-list");
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const photoUrl = await loadKombiPhotoURL(item.id);
      const card = document.createElement("div");
      card.className = "v40-kombi-card";
      card.innerHTML =
        (photoUrl
          ? '<img src="' + photoUrl + '" style="width:48px;height:48px;object-fit:cover;border-radius:10px;flex-shrink:0;">'
          : '<div style="width:48px;height:48px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#0284c7);display:flex;align-items:center;justify-content:center;font-size:21px;flex-shrink:0;">🍲</div>') +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(item.name) + '</div>' +
          '<div style="font-size:11px;color:var(--v34-muted,#475569);">' + Math.round(num(item.kcal)) + ' kcal · ' + Math.round(num(item.prot)) + 'g EW · ' + Math.round(num(item.carbs)) + 'g KH · ' + Math.round(num(item.fat)) + 'g F</div>' +
        '</div>' +
        '<button type="button" data-log="' + esc(item.id) + '" style="background:#0284c7;color:#fff;border:none;border-radius:8px;padding:6px 8px;font-size:11px;font-weight:800;cursor:pointer;">+ Heute</button>' +
        '<button type="button" data-del="' + esc(item.id) + '" style="background:rgba(239,68,68,0.14);color:#ef4444;border:none;border-radius:8px;padding:6px 8px;font-size:11px;cursor:pointer;">🗑️</button>';
      card.querySelector("[data-log]").onclick = function () { logKombiToToday(item.id, "snack"); };
      card.querySelector("[data-del]").onclick = function () {
        const next = getKombiMeals().filter(function (x) { return x.id !== item.id; });
        localStorage.setItem(KOMBI_KEY, JSON.stringify(next));
        renderKombiTab(container);
      };
      listEl.appendChild(card);
    }
  }

  function renderBackupTab(container) {
    const hasUndo = Boolean(localStorage.getItem(UNDO_KEY));
    container.innerHTML =
      '<div style="font-size:12px;color:var(--v34-muted,#475569);margin-bottom:10px;line-height:1.4;">Sichere alle RE:MK-Daten lokal als kompakte <code>.remk</code>-Datei (Gerätewechsel, iOS-Safari-Schutz, DSGVO) oder exportiere gezielt Pläne &amp; Rezepte.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
        '<button type="button" id="v40-exp-full" class="v40-action-btn primary">📤 Komplett (.remk)</button>' +
        '<button type="button" id="v40-exp-plans" class="v40-action-btn">📋 Nur Pläne</button>' +
        '<button type="button" id="v40-exp-recipes" class="v40-action-btn">🍲 Rezepte &amp; Kombis</button>' +
        '<button type="button" id="v40-undo-btn" class="v40-action-btn undo" ' + (hasUndo ? "" : "disabled") + ' style="opacity:' + (hasUndo ? "1" : "0.45") + ';">↩️ 1-Klick-Undo</button>' +
      '</div>' +
      '<div class="v40-box" style="margin-bottom:0;">' +
        '<div style="font-size:12.5px;font-weight:800;margin-bottom:7px;">📥 .remk-Datei importieren</div>' +
        '<div style="display:flex;gap:14px;font-size:12px;margin-bottom:8px;">' +
          '<label style="cursor:pointer;"><input type="radio" name="v40-imp-mode" value="merge" checked> Zusammenführen</label>' +
          '<label style="cursor:pointer;"><input type="radio" name="v40-imp-mode" value="replace"> Komplett ersetzen</label>' +
        '</div>' +
        '<input id="v40-imp-file" type="file" accept=".remk,.json,.txt" style="width:100%;font-size:12px;">' +
        '<div id="v40-imp-status" style="margin-top:8px;font-size:12px;color:var(--v34-cyan,#0284c7);font-weight:700;"></div>' +
      '</div>';

    container.querySelector("#v40-exp-full").onclick = function () {
      const n = exportRemkFile("full");
      container.querySelector("#v40-imp-status").textContent = "✅ Komplett-Backup (" + n + " Bereiche) erstellt.";
    };
    container.querySelector("#v40-exp-plans").onclick = function () {
      const n = exportRemkFile("plans");
      container.querySelector("#v40-imp-status").textContent = "✅ Plan-Export (" + n + " Bereiche) erstellt.";
    };
    container.querySelector("#v40-exp-recipes").onclick = function () {
      const n = exportRemkFile("recipes");
      container.querySelector("#v40-imp-status").textContent = "✅ Rezept-Export (" + n + " Bereiche) erstellt.";
    };
    container.querySelector("#v40-undo-btn").onclick = function () {
      const res = restoreUndoSnapshot();
      container.querySelector("#v40-imp-status").textContent = (res.ok ? "✅ " : "⚠️ ") + res.msg;
      if (res.ok) setTimeout(function () { location.reload(); }, 900);
    };
    container.querySelector("#v40-imp-file").onchange = async function (ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const mode = container.querySelector('input[name="v40-imp-mode"]:checked').value;
      const res = importRemkText(await file.text(), mode);
      container.querySelector("#v40-imp-status").textContent = (res.ok ? "✅ " : "⚠️ ") + res.msg;
      if (res.ok) setTimeout(function () { location.reload(); }, 1100);
    };
  }

  function openHub(initialTab) {
    const modal = ensureHubModal();
    const body = modal.querySelector("#remk-v40-hub-body");
    body.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;">' +
        '<button type="button" data-tab="coach" class="v40-tab-btn">🧠 Coach</button>' +
        '<button type="button" data-tab="kombi" class="v40-tab-btn">🍲 Kombis</button>' +
        '<button type="button" data-tab="backup" class="v40-tab-btn">💾 Backup</button>' +
      '</div>' +
      '<div id="remk-v40-tab-content"></div>';
    modal.style.display = "flex";

    const content = body.querySelector("#remk-v40-tab-content");
    function switchTab(tab) {
      body.querySelectorAll("[data-tab]").forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
      });
      if (tab === "coach") renderCoachTab(content);
      else if (tab === "kombi") renderKombiTab(content);
      else renderBackupTab(content);
    }
    body.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.onclick = function () { switchTab(btn.getAttribute("data-tab")); };
    });
    switchTab(initialTab || "coach");
  }

  // --------------------------------------------------------------------------
  // TEIL G: SINGLE-PASS DOM MOUNTING (LIGHT- & DARK-MODE ADAPTIV)
  // --------------------------------------------------------------------------
  function mountAllV40Widgets() {
    injectV40ThemeCss();
    const panel = document.getElementById("remk-v34-nutri-clean-panel");
    if (panel) {
      const hero = panel.querySelector(".v390-macro-hero");
      if (hero && hero.getAttribute("data-v40-mounted") !== "1") {
        hero.setAttribute("data-v40-mounted", "1");
        const iso = getActiveIso();

        const st = computeDayRebalanceState(iso);
        const autoOn = isAutoRebalEnabled();
        if (st.openSlots.length > 0 && (Math.abs(st.plannedDeltaKcal) >= 60 || st.hasRebalanced || autoOn)) {
          const sign = st.plannedDeltaKcal > 0 ? "+" : "";
          const statusText = st.hasRebalanced
            ? ("⚖️ Resttag ausgeglichen (" + st.openSlots.length + " offen · " + st.remKcal + " kcal Ziel)")
            : ("⚖️ Resttag-Abweichung: " + sign + st.plannedDeltaKcal + " kcal (" + st.openSlots.length + " offen)");
          const bar = document.createElement("div");
          bar.id = "remk-v397-rebalance-bar";
          bar.className = "v40-rebal-bar";
          bar.innerHTML =
            '<div class="v40-rebal-txt">' + statusText + '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="v40-rebal-btn" onclick="window.REMK_V397_REBALANCE.apply(\'' + iso + '\')">⚖️ Ausgleichen</button>' +
              (st.hasRebalanced ? '<button type="button" class="v40-rebal-soft" onclick="window.REMK_V397_REBALANCE.reset(\'' + iso + '\')">↩️ Original</button>' : '') +
              '<button type="button" class="' + (autoOn ? 'v40-rebal-auto-on' : 'v40-rebal-soft') + '" onclick="window.REMK_V397_REBALANCE.toggleAuto(\'' + iso + '\')">Auto: ' + (autoOn ? 'AN' : 'AUS') + '</button>' +
            '</div>';
          hero.appendChild(bar);
        }

        const dayData = loadDayData(iso);
        SLOTS.forEach(function (sl) {
          const ov = dayData.slots[sl.key];
          if (!ov || !ov.primary || !ov.primary._rebalPct || ov.primary._rebalPct === 100 || ov.primary.eaten) return;
          const btn = panel.querySelector("button[onclick*=\"togglePrimaryEaten('" + iso + "','" + sl.key + "')\"]");
          const card = btn ? btn.closest(".v390-slot-card") : null;
          if (card && !card.querySelector(".v397-rebal-pill")) {
            const pill = document.createElement("div");
            pill.className = "v397-rebal-pill";
            pill.style.cssText = "display:inline-flex;align-items:center;gap:4px;margin-top:6px;padding:3px 8px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.38);color:var(--v34-emerald,#059669);font-size:0.69rem;font-weight:800;";
            pill.textContent = "⚖️ " + ov.primary._rebalPct + " % Portion (Resttag-Ausgleich)";
            const firstRow = card.firstElementChild;
            if (firstRow && firstRow.parentNode) firstRow.parentNode.insertBefore(pill, firstRow.nextSibling);
          }
        });

        const daily = computeTodayExtendedTotals(iso);
        const host = document.createElement("div");
        host.id = "remk-v40-daily-nutrients-host";
        host.innerHTML =
          renderNutrientDetailsHTML(daily.totals, "Nährstoff-Details heute (DACH)", true) +
          '<div class="v40-quick-bar">' +
            '<button type="button" class="v40-quick-btn is-cyan" onclick="window.REMK_V40.openHub(\'coach\')">🧠 Coach</button>' +
            '<button type="button" class="v40-quick-btn is-green" onclick="window.REMK_V40.openHub(\'kombi\')">🍲 Kombis</button>' +
            '<button type="button" class="v40-quick-btn" onclick="window.REMK_V40.openHub(\'backup\')">💾 .remk</button>' +
          '</div>';
        hero.appendChild(host);
      }
    }

    const recModal = document.getElementById("remk-v34-recipe-modal");
    if (recModal && recModal.style.display !== "none" && !recModal.querySelector("#remk-v40-rec-nutrients-host")) {
      const h2 = recModal.querySelector("h2");
      if (h2 && h2.textContent) {
        const hostR = document.createElement("div");
        hostR.id = "remk-v40-rec-nutrients-host";
        hostR.style.marginBottom = "12px";
        hostR.innerHTML = renderNutrientDetailsHTML({ title: h2.textContent.trim() }, "Nährstoff-Details (DACH)", false);
        if (h2.nextSibling && h2.parentNode) {
          h2.parentNode.insertBefore(hostR, h2.nextSibling.nextSibling || h2.nextSibling);
        }
      }
    }
  }

  let _mountTimer = null;
  let _isAutoRunning = false;
  function scheduleMount() {
    clearTimeout(_mountTimer);
    _mountTimer = setTimeout(mountAllV40Widgets, 75);
  }

  function triggerAutoRebalIfEnabled(iso) {
    if (!isAutoRebalEnabled() || _isAutoRunning) return;
    _isAutoRunning = true;
    setTimeout(function () {
      try {
        const st = computeDayRebalanceState(iso || getActiveIso());
        if (st.openSlots.length > 0 && Math.abs(st.plannedDeltaKcal) >= 50) {
          rebalanceRestOfDay(iso || getActiveIso(), true);
        }
      } finally {
        _isAutoRunning = false;
      }
    }, 90);
  }

  function wireV390Hooks() {
    if (window.REMK_V390 && !window.REMK_V390._v40Wired) {
      window.REMK_V390._v40Wired = true;
      const origRefresh = window.REMK_V390.refreshNutri;
      if (typeof origRefresh === "function") {
        window.REMK_V390.refreshNutri = function () {
          const res = origRefresh.apply(this, arguments);
          scheduleMount();
          return res;
        };
      }
      ["togglePrimaryEaten", "deletePrimaryMeal", "deleteExtraItem", "pickQuickItem", "pickOnlineItem", "pickRemkRecipe", "pickCustomRecipe", "commitBarcodeProduct"].forEach(function (fnName) {
        const origFn = window.REMK_V390[fnName];
        if (typeof origFn === "function") {
          window.REMK_V390[fnName] = function () {
            const res = origFn.apply(this, arguments);
            scheduleMount();
            triggerAutoRebalIfEnabled(getActiveIso());
            return res;
          };
        }
      });
    }
  }

  window.REMK_V397_REBALANCE = {
    version: V40_VERSION,
    apply: rebalanceRestOfDay,
    reset: resetRebalanceForDay,
    toggleAuto: toggleAutoRebalance,
    refresh: scheduleMount
  };

  window.REMK_V40 = {
    version: V40_VERSION,
    extractExtendedNutrients: extractExtendedNutrients,
    getNutrientBadges: getNutrientBadges,
    renderNutrientDetailsHTML: renderNutrientDetailsHTML,
    enrichAllRecipesOnce: enrichAllRecipesOnce,
    exportRemkFile: exportRemkFile,
    importRemkText: importRemkText,
    restoreUndoSnapshot: restoreUndoSnapshot,
    runAdaptiveMetabolicCheck: runAdaptiveMetabolicCheck,
    detectTrainingPlateaus: detectTrainingPlateaus,
    getKombiMeals: getKombiMeals,
    saveKombiMeal: saveKombiMeal,
    saveKombiPhoto: saveKombiPhoto,
    loadKombiPhotoURL: loadKombiPhotoURL,
    logKombiToToday: logKombiToToday,
    checkCloudflareDbMeta: checkCloudflareDbMeta,
    openHub: openHub,
    openBackupModal: function () { openHub("backup"); }
  };

  function bootV40() {
    injectV40ThemeCss();
    enrichAllRecipesOnce();
    wireV390Hooks();
    if (typeof MutationObserver !== "undefined" && document.body) {
      const mo = new MutationObserver(function () {
        const panel = document.getElementById("remk-v34-nutri-clean-panel");
        const hero = panel ? panel.querySelector(".v390-macro-hero") : null;
        const recModal = document.getElementById("remk-v34-recipe-modal");
        if ((hero && hero.getAttribute("data-v40-mounted") !== "1") ||
            (recModal && recModal.style.display !== "none" && !recModal.querySelector("#remk-v40-rec-nutrients-host"))) {
          scheduleMount();
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    scheduleMount();
    setTimeout(function () {
      enrichAllRecipesOnce();
      wireV390Hooks();
      checkCloudflareDbMeta("./db_meta.json");
    }, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(bootV40, 200); });
  } else {
    setTimeout(bootV40, 200);
  }
})();
