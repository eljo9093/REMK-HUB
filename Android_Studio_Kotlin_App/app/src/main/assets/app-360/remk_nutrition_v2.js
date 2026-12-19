/* ============================================================================
   RE:MK v45.0 — NUTRITION ENGINE v2 (Phase 1)
   - Kanonisches JSON-Modell (remk_nutrition_plan_v2 + nutrition_diary_days)
   - EU-Supabase Anbindung: food_catalog, nutrition_plans, nutrition_diary_days,
     user_recent_foods + RPCs (search_food_catalog, upsert_cached_barcode_food,
     copy_nutrition_day)
   - 3-Stufen-Suche & Barcode-Cache (Offline -> Supabase -> OpenFoodFacts)
   - Yazio-Karten mit 3 klaren Aktionen (✓ Abhaken | Rezept | ⋯ Mehr-Sheet)
   - 1-Tap "Gestern kopieren", Zuletzt gegessen, Portions-Chips (1 Scheibe, 1 Becher)
   - Optionaler KI-Nährwerttabellen-Scan (nutrition_label) & Teller-Foto (meal_photo)
   ============================================================================ */
(function initRemkNutritionEngineV2() {
  "use strict";

  var DEFAULT_SB_URL = "https://ppbdltveyvxvpcqtymid.supabase.co";
  var DEFAULT_SB_KEY = "sb_publishable_mAPmSPukh1KXVe6bsZbJ_g_c16GEREi";
  var SB_SESSION_KEY = "remk_sb_session_v1";
  var HUB_STATE_KEY  = "remk_touch_cafm_v3_state";

  var K_PLAN_V2      = "remk_v45_nutrition_plan_v2";
  var K_RECENT_V2    = "remk_v45_recent_foods_v1";
  var K_FOOD_CACHE   = "remk_v45_food_catalog_cache_v1";
  var K_DAY_PREF     = "remk_v390_nutri_day_";

  var _planSyncTimer = null;
  var _diarySyncTimers = {};
  var _searchDebounce = null;
  var _lastSearchResults = [];
  var _activeServingItem = null;
  var _pendingLabelScan = null;

  var OFFLINE_CURATED_FOODS = [
    { id: "bls_ei_m", name: "Hühnerei (Größe M)", brand: "Basis", category: "Eier & Milch", base_unit: "g", kcal_100: 143, prot_100: 12.6, carbs_100: 0.7, fat_100: 9.5, servings: [{ label: "1 Stück (M)", grams: 60 }, { label: "2 Stück (M)", grams: 120 }, { label: "3 Stück (M)", grams: 180 }], source: "bls_curated" },
    { id: "bls_hafer", name: "Haferflocken (zart / kernig)", brand: "Basis", category: "Getreide", base_unit: "g", kcal_100: 372, prot_100: 13.5, carbs_100: 58.7, fat_100: 7.0, servings: [{ label: "1 EL", grams: 10 }, { label: "1 Portion", grams: 60 }, { label: "1 Tasse", grams: 100 }], source: "bls_curated" },
    { id: "bls_skyr", name: "Skyr Natur", brand: "Basis", category: "Milchprodukte", base_unit: "g", kcal_100: 63, prot_100: 11.0, carbs_100: 4.0, fat_100: 0.2, servings: [{ label: "1 EL gehäuft", grams: 25 }, { label: "1/2 Becher", grams: 225 }, { label: "1 Becher", grams: 450 }], source: "bls_curated" },
    { id: "bls_quark", name: "Magerquark (0,2 % Fett)", brand: "Basis", category: "Milchprodukte", base_unit: "g", kcal_100: 68, prot_100: 12.0, carbs_100: 4.1, fat_100: 0.2, servings: [{ label: "1/2 Packung", grams: 250 }, { label: "1 Packung", grams: 500 }], source: "bls_curated" },
    { id: "bls_brot", name: "Vollkornbrot / Roggenmischbrot", brand: "Basis", category: "Brot & Gebäck", base_unit: "g", kcal_100: 218, prot_100: 7.2, carbs_100: 41.0, fat_100: 1.3, servings: [{ label: "1 Scheibe dünn", grams: 45 }, { label: "1 Scheibe normal", grams: 60 }, { label: "2 Scheiben", grams: 120 }], source: "bls_curated" },
    { id: "bls_huhn", name: "Hähnchenbrustfilet (roh)", brand: "Basis", category: "Fleisch & Fisch", base_unit: "g", kcal_100: 110, prot_100: 23.0, carbs_100: 0.0, fat_100: 1.5, servings: [{ label: "1 kleines Filet", grams: 150 }, { label: "1 großes Filet", grams: 200 }], source: "bls_curated" },
    { id: "bls_reis", name: "Basmatireis (roh)", brand: "Basis", category: "Getreide", base_unit: "g", kcal_100: 350, prot_100: 7.5, carbs_100: 78.0, fat_100: 0.6, servings: [{ label: "1 kleine Portion", grams: 60 }, { label: "1 Portion", grams: 80 }, { label: "1 Tasse", grams: 100 }], source: "bls_curated" },
    { id: "bls_banane", name: "Banane (geschält)", brand: "Basis", category: "Obst", base_unit: "g", kcal_100: 89, prot_100: 1.1, carbs_100: 20.0, fat_100: 0.3, servings: [{ label: "1 kleine", grams: 100 }, { label: "1 mittlere", grams: 120 }], source: "bls_curated" },
    { id: "bls_whey", name: "Whey Protein (Konzentrat / Isolat)", brand: "Basis", category: "Supplemente", base_unit: "g", kcal_100: 385, prot_100: 78.0, carbs_100: 6.0, fat_100: 5.0, servings: [{ label: "1 Scoop", grams: 30 }, { label: "1,5 Scoops", grams: 45 }], source: "bls_curated" },
    { id: "bls_milch35", name: "Vollmilch (3,5 % Fett)", brand: "Basis", category: "Milchprodukte", base_unit: "ml", kcal_100: 64, prot_100: 3.3, carbs_100: 4.8, fat_100: 3.5, servings: [{ label: "1 Schuss", grams: 50 }, { label: "1 Glas", grams: 200 }, { label: "1 Tasse", grams: 250 }], source: "bls_curated" }
  ];

  function safeJson(raw, fb) { try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; } }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function toast(msg) {
    if (typeof window.showV351Toast === "function") window.showV351Toast(msg);
  }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDaysIso(iso, delta) {
    var p = String(iso || todayIso()).split("-").map(Number);
    var d = new Date(p[0], (p[1] || 1) - 1, (p[2] || 1) + delta);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function activeProfileSlot() {
    return (typeof window.getActiveTrainingPartnerSlot === "function" && window.getActiveTrainingPartnerSlot() === "p2") ? "p2" : "p1";
  }
  function cleanFoodName(rawName, ean) {
    var s = String(rawName || "").trim();
    if (!s) return "";
    if (ean) {
      var ed = String(ean).replace(/\D+/g, "");
      if (ed.length >= 8) s = s.split(ed).join(" ");
    }
    return s.replace(/\b\d{8,14}\b/g, " ").replace(/\s+/g, " ").trim();
  }

  // ==========================================================================
  // 1. SUPABASE BRIDGE (JWT Auto-Refresh & Safe Fallback)
  // ==========================================================================
  function getSbCtx() {
    var sess = safeJson(localStorage.getItem(SB_SESSION_KEY), null);
    var hub  = safeJson(localStorage.getItem(HUB_STATE_KEY), null);
    var cfg  = (hub && hub.syncConfig) || {};
    var url  = String(cfg.supabaseUrl || DEFAULT_SB_URL).replace(/\/+$/, "");
    var key  = String(cfg.supabaseAnonKey || DEFAULT_SB_KEY).trim();
    var hhId = cfg.householdId || null;
    return { sess: sess, url: url, key: key, hhId: hhId };
  }

  function isCloudReady() {
    var ctx = getSbCtx();
    return !!(ctx.sess && ctx.sess.access_token && ctx.sess.user && ctx.sess.user.id);
  }

  async function ensureToken(ctx) {
    if (!ctx.sess || !ctx.sess.access_token) return null;
    if (ctx.sess.expires_at && ctx.sess.refresh_token && Date.now() > (ctx.sess.expires_at * 1000 - 45000)) {
      try {
        var r = await fetch(ctx.url + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": ctx.key },
          body: JSON.stringify({ refresh_token: ctx.sess.refresh_token })
        });
        if (r.ok) {
          var d = await r.json();
          if (d && d.access_token) {
            ctx.sess = Object.assign({}, ctx.sess, d);
            localStorage.setItem(SB_SESSION_KEY, JSON.stringify(ctx.sess));
          }
        }
      } catch (e) {}
    }
    return ctx.sess;
  }

  async function sbFetch(path, opts) {
    opts = opts || {};
    var ctx = getSbCtx();
    var sess = await ensureToken(ctx);
    if (!sess || !sess.access_token) return { ok: false, offline: true, error: "Nicht in der EU-Cloud angemeldet" };
    var headers = Object.assign({
      "apikey": ctx.key,
      "Authorization": "Bearer " + sess.access_token,
      "Content-Type": "application/json"
    }, opts.headers || {});
    try {
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var tId = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (eA) {} }, opts.timeoutMs || 8000) : null;
      var resp = await fetch(ctx.url + path, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tId) clearTimeout(tId);
      var txt = await resp.text();
      var data = null;
      try { data = txt ? JSON.parse(txt) : null; } catch (eP) { data = txt; }
      return { ok: resp.ok, status: resp.status, data: data, error: !resp.ok ? ((data && (data.error || data.message)) || ("HTTP " + resp.status)) : "" };
    } catch (err) {
      return { ok: false, offline: true, error: String((err && err.message) || err) };
    }
  }

  // ==========================================================================
  // 2. KANONISCHES JSON-PLAN-MODELL (nutrition_plans) & TAGEBUCH (nutrition_diary_days)
  // ==========================================================================
  function loadActivePlanJson() {
    return safeJson(localStorage.getItem(K_PLAN_V2), null);
  }

  function extractCanonicalPlanJsonFromDom() {
    var groups = Array.from(document.querySelectorAll("#result-box .remk-nutrition-day-group"));
    if (!groups.length) return null;

    var sh = (typeof window.computeExactHouseholdBreakdownV228 === "function")
      ? window.computeExactHouseholdBreakdownV228()
      : (window.householdShares || { athleteCals: 2400, partnerCals: 0, kidsCals: 0, totalCals: 2400 });
    var totalPot = sh.fullFamilyPotCals || sh.totalCals || sh.athleteCals || 2400;
    var athCals  = sh.athleteCals || 2400;
    var famOn    = (typeof window.isFamilyCookingActiveV292 === "function") ? window.isFamilyCookingActiveV292() : (totalPot > athCals + 250);
    var ratio    = (famOn && totalPot > athCals + 200) ? Math.max(0.12, Math.min(1, athCals / totalPot)) : 1.0;
    var mpDays   = parseInt((document.getElementById("meal_prep_days") && document.getElementById("meal_prep_days").value) || "1", 10) || 1;
    var slotKeys = ["breakfast", "lunch", "snack", "dinner", "late"];

    var days = groups.map(function (grp, dIdx) {
      var items = Array.from(grp.querySelectorAll(".recipe-item"));
      var slots = {};
      items.forEach(function (li, mIdx) {
        var metaTxt = (li.querySelector(".recipe-meta") && li.querySelector(".recipe-meta").innerText) || "";
        var lowM = metaTxt.toLowerCase();
        var sKey = lowM.indexOf("früh") >= 0 ? "breakfast"
          : (lowM.indexOf("mittag") >= 0 ? "lunch"
          : (lowM.indexOf("abend") >= 0 ? "dinner"
          : (lowM.indexOf("snack") >= 0 ? "snack" : (slotKeys[mIdx] || ("meal_" + mIdx)))));

        var title = ((li.querySelector("h4") && li.querySelector("h4").innerText) || ("Mahlzeit " + (mIdx + 1))).trim();
        var macroTxt = (li.querySelector(".macros") && li.querySelector(".macros").innerText) || "";
        var prepEl = li.querySelector("[data-prep-mult]");
        var prepMult = Math.max(1, parseInt((prepEl && prepEl.getAttribute("data-prep-mult")) || "1", 10) || 1);
        var isCook = prepMult > 1 || /KOCHTAG|VORKOCHEN/i.test(metaTxt);
        var isReheat = !isCook && /PORTION VON TAG|Bereits vorgekocht|0 Min\./i.test(metaTxt);
        var cookDayM = metaTxt.match(/TAG\s*(\d+)/i);
        var ings = Array.from(li.querySelectorAll(".recipe-details-content ul li")).map(function (el) { return el.innerText.trim(); });
        var steps = Array.from(li.querySelectorAll(".recipe-details-content ol li")).map(function (el) { return el.innerText.trim(); });

        var fbPot = {
          cals: parseInt((macroTxt.match(/(\d+)\s*kcal/i) || [])[1] || "550", 10),
          prot: parseInt((macroTxt.match(/EW:\s*(\d+)/i) || [])[1] || "40", 10),
          carbs: parseInt((macroTxt.match(/KH:\s*(\d+)/i) || [])[1] || "60", 10),
          fat: parseInt((macroTxt.match(/Fett:\s*(\d+)/i) || [])[1] || "16", 10)
        };
        var calc = (typeof window.remkComputeMealDisplayMacrosV4471 === "function")
          ? window.remkComputeMealDisplayMacrosV4471(ings, ratio, prepMult, fbPot)
          : { kcal: Math.round((fbPot.cals / prepMult) * ratio), prot: Math.round((fbPot.prot / prepMult) * ratio), carbs: Math.round((fbPot.carbs / prepMult) * ratio), fat: Math.round((fbPot.fat / prepMult) * ratio), potKcal: fbPot.cals, potProt: fbPot.prot, potCarbs: fbPot.carbs, potFat: fbPot.fat };

        slots[sKey] = {
          title: title,
          prepState: isCook ? "cook" : (isReheat ? "reheat" : "fresh"),
          prepMult: prepMult,
          cookDayNum: cookDayM ? parseInt(cookDayM[1], 10) : (dIdx + 1),
          kcal: calc.kcal, prot: calc.prot, carbs: calc.carbs, fat: calc.fat,
          potKcal: calc.potKcal, potProt: calc.potProt, potCarbs: calc.potCarbs, potFat: calc.potFat,
          ingredients: ings,
          steps: steps
        };
      });
      return { dayNum: dIdx + 1, slots: slots };
    });

    var kidsAges = (typeof window.getSavedKidsAgesArrayV235 === "function") ? window.getSavedKidsAgesArrayV235() : [];
    return {
      schema: "remk_nutrition_plan_v2",
      updatedAt: new Date().toISOString(),
      startDateIso: localStorage.getItem("remk_v436_nutri_plan_start_iso") || todayIso(),
      durationDays: days.length,
      mealPrepDays: mpDays,
      familyMode: famOn ? "shared" : "solo",
      householdShares: {
        athleteCals: Math.round(athCals),
        partnerCals: Math.round(sh.partnerCals || 0),
        kidsAges: kidsAges,
        kidsCals: Math.round(sh.kidsCals || 0),
        totalPotCals: Math.round(totalPot),
        athleteRatio: Math.round(ratio * 10000) / 10000
      },
      days: days
    };
  }

  function saveAndSyncActivePlanV2(delayMs) {
    var plan = extractCanonicalPlanJsonFromDom();
    if (!plan || !plan.days || !plan.days.length) return null;
    try { localStorage.setItem(K_PLAN_V2, JSON.stringify(plan)); } catch (e) {}

    clearTimeout(_planSyncTimer);
    _planSyncTimer = setTimeout(async function () {
      var ctx = getSbCtx();
      if (!ctx.sess || !ctx.sess.user || !ctx.sess.user.id || !ctx.hhId) return;
      var payload = {
        household_id: ctx.hhId,
        owner_user_id: ctx.sess.user.id,
        profile_slot: activeProfileSlot(),
        is_shared_family: plan.familyMode === "shared",
        schema_version: "v45.0",
        plan_json: plan,
        shopping_json: [],
        updated_at: new Date().toISOString()
      };
      await sbFetch("/rest/v1/nutrition_plans?on_conflict=household_id,owner_user_id,profile_slot", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
        body: payload
      });
    }, delayMs || 900);
    return plan;
  }

  async function pullPlanFromSupabaseV2() {
    var ctx = getSbCtx();
    if (!ctx.sess || !ctx.sess.user || !ctx.hhId) return null;
    var res = await sbFetch("/rest/v1/nutrition_plans?household_id=eq." + encodeURIComponent(ctx.hhId) + "&profile_slot=eq." + encodeURIComponent(activeProfileSlot()) + "&order=updated_at.desc&limit=1");
    if (res.ok && Array.isArray(res.data) && res.data[0] && res.data[0].plan_json) {
      var rem = res.data[0].plan_json;
      var loc = loadActivePlanJson();
      if (!loc || String(rem.updatedAt || "") > String(loc.updatedAt || "")) {
        try { localStorage.setItem(K_PLAN_V2, JSON.stringify(rem)); } catch (e) {}
      }
      return rem;
    }
    return null;
  }

  function syncDiaryDayV2(iso, summaryOpt) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    clearTimeout(_diarySyncTimers[iso]);
    _diarySyncTimers[iso] = setTimeout(async function () {
      var ctx = getSbCtx();
      if (!ctx.sess || !ctx.sess.user || !ctx.sess.user.id) return;
      var dayObj = safeJson(localStorage.getItem(K_DAY_PREF + iso), { slots: {} });
      var sum = summaryOpt || {};
      var waterMl = Math.round((parseFloat(localStorage.getItem("remk_drank_liters_today") || "0") || 0) * 1000);
      var payload = {
        user_id: ctx.sess.user.id,
        day_date: iso,
        profile_slot: activeProfileSlot(),
        diary_json: Object.assign({ date: iso }, dayObj),
        eaten_kcal: Math.round(sum.eatenKcal || 0),
        eaten_prot: Math.round(sum.eatenProt || 0),
        eaten_carbs: Math.round(sum.eatenCarbs || 0),
        eaten_fat: Math.round(sum.eatenFat || 0),
        target_kcal: Math.round(sum.targetKcal || 0),
        water_ml: iso === todayIso() ? waterMl : 0,
        updated_at: new Date().toISOString()
      };
      await sbFetch("/rest/v1/nutrition_diary_days?on_conflict=user_id,day_date,profile_slot", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
        body: payload
      });
    }, 650);
  }

  async function pullDiaryDayFromSupabaseV2(iso) {
    var ctx = getSbCtx();
    if (!ctx.sess || !ctx.sess.user || !iso) return null;
    var res = await sbFetch("/rest/v1/nutrition_diary_days?user_id=eq." + encodeURIComponent(ctx.sess.user.id) + "&day_date=eq." + encodeURIComponent(iso) + "&profile_slot=eq." + encodeURIComponent(activeProfileSlot()) + "&limit=1");
    if (res.ok && Array.isArray(res.data) && res.data[0] && res.data[0].diary_json) {
      var loc = safeJson(localStorage.getItem(K_DAY_PREF + iso), null);
      if (!loc || !loc.slots || Object.keys(loc.slots).length === 0) {
        try { localStorage.setItem(K_DAY_PREF + iso, JSON.stringify(res.data[0].diary_json)); } catch (e) {}
        return res.data[0].diary_json;
      }
    }
    return null;
  }

  // ==========================================================================
  // 3. ZULETZT GEGESSEN (user_recent_foods) & 1-TAP "GESTERN KOPIEREN"
  // ==========================================================================
  function loadLocalRecentFoods() {
    var arr = safeJson(localStorage.getItem(K_RECENT_V2), []);
    return Array.isArray(arr) ? arr : [];
  }

  function recordRecentFoodV2(item) {
    if (!item || !item.title) return;
    var refKey = String(item.refKey || item.ean || item.title).toLowerCase().slice(0, 80);
    var inferredUnit = item.base_unit === "ml" || /\bml\b/i.test(String(item.serving || "") + " " + String(item.title || "")) ? "ml" : "g";
    var gramsMatch = String(item.title || "").match(/\((\d+(?:[.,]\d+)?)\s*(g|ml)\)/i);
    var resolvedGrams = Number(item.grams || 0) || (gramsMatch ? parseFloat(gramsMatch[1].replace(",", ".")) : 100) || 100;
    if (gramsMatch && gramsMatch[2]) inferredUnit = gramsMatch[2].toLowerCase() === "ml" ? "ml" : "g";
    var entry = {
      ref_key: refKey,
      item_kind: item.item_kind || "food",
      title: String(item.title).slice(0, 75),
      kcal: Math.round(Number(item.kcal || 0)),
      prot: Math.round(Number(item.prot || 0)),
      carbs: Math.round(Number(item.carbs || 0)),
      fat: Math.round(Number(item.fat || 0)),
      default_grams: Math.max(1, Math.round(resolvedGrams)),
      base_unit: inferredUnit,
      default_serving: String(item.serving || (Math.round(resolvedGrams) + " " + inferredUnit)),
      last_used_at: new Date().toISOString()
    };
    var list = loadLocalRecentFoods().filter(function (x) { return x && x.ref_key !== refKey; });
    list.unshift(entry);
    try { localStorage.setItem(K_RECENT_V2, JSON.stringify(list.slice(0, 24))); } catch (e) {}

    if (isCloudReady()) {
      var ctx = getSbCtx();
      sbFetch("/rest/v1/user_recent_foods?on_conflict=user_id,item_kind,ref_key", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
        body: {
          user_id: ctx.sess.user.id,
          item_kind: entry.item_kind,
          ref_key: entry.ref_key,
          title: entry.title,
          default_grams: entry.default_grams,
          default_serving: entry.default_serving,
          snapshot_json: { kcal: entry.kcal, prot: entry.prot, carbs: entry.carbs, fat: entry.fat },
          last_used_at: entry.last_used_at
        }
      }).catch(function () {});
    }
  }

  async function pullRecentFoodsFromSupabaseV2() {
    if (!isCloudReady()) return;
    var ctx = getSbCtx();
    var res = await sbFetch("/rest/v1/user_recent_foods?user_id=eq." + encodeURIComponent(ctx.sess.user.id) + "&order=is_favorite.desc,last_used_at.desc&limit=20");
    if (res.ok && Array.isArray(res.data) && res.data.length) {
      var mapped = res.data.map(function (r) {
        var sn = r.snapshot_json || {};
        return {
          ref_key: r.ref_key, item_kind: r.item_kind, title: r.title,
          kcal: Math.round(Number(sn.kcal || 0)), prot: Math.round(Number(sn.prot || 0)),
          carbs: Math.round(Number(sn.carbs || 0)), fat: Math.round(Number(sn.fat || 0)),
          default_grams: Number(r.default_grams || 100), default_serving: r.default_serving || "1 Portion",
          last_used_at: r.last_used_at
        };
      });
      var local = loadLocalRecentFoods();
      var seen = {};
      var merged = [];
      local.concat(mapped).forEach(function (it) {
        if (!it || !it.ref_key || seen[it.ref_key]) return;
        seen[it.ref_key] = true;
        merged.push(it);
      });
      try { localStorage.setItem(K_RECENT_V2, JSON.stringify(merged.slice(0, 24))); } catch (e) {}
    }
  }

  async function copyYesterdayFullDay(targetIso) {
    var iso = targetIso || todayIso();
    var yIso = addDaysIso(iso, -1);
    var yLocal = safeJson(localStorage.getItem(K_DAY_PREF + yIso), null);

    if ((!yLocal || !yLocal.slots || !Object.keys(yLocal.slots).length) && isCloudReady()) {
      var rpcRes = await sbFetch("/rest/v1/rpc/copy_nutrition_day", {
        method: "POST",
        body: { p_from_date: yIso, p_to_date: iso, p_profile_slot: activeProfileSlot() }
      });
      if (rpcRes.ok && rpcRes.data && rpcRes.data.diary_json) {
        try { localStorage.setItem(K_DAY_PREF + iso, JSON.stringify(rpcRes.data.diary_json)); } catch (e) {}
        if (typeof window.renderV345NutritionCleanPanel === "function") window.renderV345NutritionCleanPanel();
        toast("Gestern komplett in den heutigen Tag kopiert");
        return true;
      }
      toast("Gestern wurden noch keine eigenen Einträge gespeichert.");
      return false;
    }

    if (!yLocal || !yLocal.slots || !Object.keys(yLocal.slots).length) {
      toast("Gestern wurden noch keine Einträge zum Kopieren gespeichert.");
      return false;
    }

    var cloned = JSON.parse(JSON.stringify(yLocal));
    cloned.date = iso;
    Object.keys(cloned.slots || {}).forEach(function (sk) {
      if (cloned.slots[sk]) {
        cloned.slots[sk].primaryEaten = false;
        if (cloned.slots[sk].primary) cloned.slots[sk].primary.eaten = false;
      }
    });
    try { localStorage.setItem(K_DAY_PREF + iso, JSON.stringify(cloned)); } catch (e) {}
    syncDiaryDayV2(iso, {});
    if (typeof window.renderV345NutritionCleanPanel === "function") window.renderV345NutritionCleanPanel();
    toast("Mahlzeiten von gestern übernommen");
    return true;
  }

  // ==========================================================================
  // 4. 3-STUFEN-LEBENSMITTELSUCHE & SUPABASE BARCODE-CACHE (food_catalog)
  // ==========================================================================
  function loadLocalFoodCache() {
    var arr = safeJson(localStorage.getItem(K_FOOD_CACHE), []);
    return Array.isArray(arr) ? arr : [];
  }

  function rememberFoodLocally(item) {
    if (!item || !item.name) return;
    var key = String(item.ean || item.name).toLowerCase();
    var arr = loadLocalFoodCache().filter(function (x) { return x && String(x.ean || x.name).toLowerCase() !== key; });
    arr.unshift(item);
    try { localStorage.setItem(K_FOOD_CACHE, JSON.stringify(arr.slice(0, 60))); } catch (e) {}
  }

  async function upsertBarcodeFoodToSupabase(prod) {
    if (!prod || !prod.ean || !prod.name || !isCloudReady()) return null;
    var cleanEan = String(prod.ean).replace(/\D+/g, "");
    if (cleanEan.length < 8 || cleanEan.length > 14) return null;
    var kcal = Math.max(0, Number(prod.kcal_100 != null ? prod.kcal_100 : prod.kcal) || 0);
    var prot = Math.max(0, Number(prod.prot_100 != null ? prod.prot_100 : prod.prot) || 0);
    var carb = Math.max(0, Number(prod.carbs_100 != null ? prod.carbs_100 : prod.carbs) || 0);
    var fat  = Math.max(0, Number(prod.fat_100 != null ? prod.fat_100 : prod.fat) || 0);
    if (kcal > 950 || (prot + carb + fat) > 105) return null;

    var res = await sbFetch("/rest/v1/rpc/upsert_cached_barcode_food", {
      method: "POST",
      body: {
        p_ean: cleanEan,
        p_name: cleanFoodName(prod.name, cleanEan),
        p_brand: String(prod.brand || "").trim(),
        p_category: String(prod.category || "Sonstiges").trim(),
        p_base_unit: prod.base_unit === "ml" ? "ml" : "g",
        p_kcal_100: Math.round(kcal * 10) / 10,
        p_prot_100: Math.round(prot * 10) / 10,
        p_carbs_100: Math.round(carb * 10) / 10,
        p_fat_100: Math.round(fat * 10) / 10,
        p_servings: Array.isArray(prod.servings) ? prod.servings : [],
        p_source: prod.source || "off_cached"
      }
    });
    if (res.ok && res.data) {
      rememberFoodLocally(res.data);
      return res.data;
    }
    return null;
  }

  async function searchFoodCatalog3Stage(rawQuery) {
    var q = String(rawQuery || "").trim();
    var qLow = q.toLowerCase();
    var digits = q.replace(/\D+/g, "");
    var results = [];
    var seen = {};

    function pushUnique(f) {
      if (!f || !f.name) return;
      var k = String(f.ean || (f.name + "|" + (f.brand || ""))).toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      results.push({
        id: f.id || k,
        ean: f.ean || "",
        name: cleanFoodName(f.name, f.ean),
        brand: String(f.brand || ""),
        category: String(f.category || "Sonstiges"),
        base_unit: f.base_unit === "ml" ? "ml" : "g",
        kcal_100: Number(f.kcal_100 || 0),
        prot_100: Number(f.prot_100 || 0),
        carbs_100: Number(f.carbs_100 || 0),
        fat_100: Number(f.fat_100 || 0),
        servings: Array.isArray(f.servings) && f.servings.length ? f.servings : [{ label: "100 " + (f.base_unit === "ml" ? "ml" : "g"), grams: 100 }],
        source: f.source || "bls_curated"
      });
    }

    loadLocalFoodCache().concat(OFFLINE_CURATED_FOODS).forEach(function (f) {
      if (!qLow || (digits.length >= 8 && f.ean === digits) || (String(f.name + " " + (f.brand || "")).toLowerCase().indexOf(qLow) >= 0)) {
        pushUnique(f);
      }
    });

    if (q.length >= 2 && isCloudReady()) {
      var sbRes = await sbFetch("/rest/v1/rpc/search_food_catalog", {
        method: "POST",
        body: { p_query: q, p_limit: 20 },
        timeoutMs: 4000
      });
      if (sbRes.ok && Array.isArray(sbRes.data)) {
        sbRes.data.forEach(function (row) {
          pushUnique(row);
          rememberFoodLocally(row);
        });
      }
    }

    if (q.length >= 3 && results.length < 5) {
      try {
        var resp = await fetch("https://de.openfoodfacts.org/cgi/search.pl?search_terms=" + encodeURIComponent(q) + "&search_simple=1&action=process&json=1&page_size=6");
        if (resp.ok) {
          var js = await resp.json();
          var prods = (js && Array.isArray(js.products)) ? js.products : [];
          prods.forEach(function (p) {
            if (!p || !p.nutriments) return;
            var ean = String(p.code || "").replace(/\D+/g, "");
            var rawN = p.product_name_de || p.product_name || "";
            var brand = String(p.brands || "").split(",")[0].trim();
            var nm = cleanFoodName(rawN, ean);
            if (!nm) return;
            var n = p.nutriments;
            var kcal = Number(n["energy-kcal_100g"] || n["energy-kcal"] || 0);
            if (!kcal && n.energy_100g) kcal = Number(n.energy_100g) / 4.184;
            var prot = Number(n.proteins_100g || 0);
            var carb = Number(n.carbohydrates_100g || 0);
            var fat  = Number(n.fat_100g || 0);
            if (kcal <= 0 || kcal > 950 || (prot + carb + fat) > 105) return;
            var svs = [{ label: "100 g", grams: 100 }];
            var sg = parseFloat(p.serving_quantity || "0");
            if (sg >= 10 && sg <= 600) svs.unshift({ label: String(p.serving_size || ("1 Portion (" + Math.round(sg) + " g)")).slice(0, 26), grams: Math.round(sg) });
            var obj = { ean: ean, name: nm, brand: brand, category: "Markenprodukt", base_unit: "g", kcal_100: Math.round(kcal * 10) / 10, prot_100: Math.round(prot * 10) / 10, carbs_100: Math.round(carb * 10) / 10, fat_100: Math.round(fat * 10) / 10, servings: svs, source: "off_cached" };
            pushUnique(obj);
            if (ean.length >= 8) upsertBarcodeFoodToSupabase(obj).catch(function () {});
          });
        }
      } catch (eOff) {}
    }

    _lastSearchResults = results.slice(0, 25);
    return _lastSearchResults;
  }

  // ==========================================================================
  // 5. PORTIONS-WÄHLER (YAZIO-CHIPS: 1 Scheibe, 1 Becher, 100 g, Eigene Gramm)
  // ==========================================================================
  function openServingPicker(foodObj, targetIso, targetSlotKey, targetMode) {
    if (!foodObj) return;
    _activeServingItem = {
      food: foodObj,
      iso: targetIso || (window.REMK_V390 && window.REMK_V390.getActiveDateIso ? window.REMK_V390.getActiveDateIso() : todayIso()),
      slotKey: targetSlotKey || "lunch",
      mode: targetMode || "add"
    };
    var svList = Array.isArray(foodObj.servings) && foodObj.servings.length ? foodObj.servings : [{ label: "100 " + (foodObj.base_unit || "g"), grams: 100 }];
    var initG = Number(svList[0].grams || 100) || 100;
    var unit = foodObj.base_unit === "ml" ? "ml" : "g";

    var bd = document.getElementById("remk-v390-sheet-backdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "remk-v390-sheet-backdrop";
      document.body.appendChild(bd);
    }
    var srcBadge = foodObj.source === "bls_curated" ? "DACH-Basis"
      : (foodObj.source === "ai_label_scan" ? "KI-Etikett" : "EU-Katalog");

    var chipsHtml = svList.map(function (sv, idx) {
      return '<button type="button" class="v45-serving-chip' + (idx === 0 ? ' active' : '') + '" onclick="window.REMK_NUTRITION_V2.setServingGrams(' + Number(sv.grams || 100) + ', this)">' +
        esc(sv.label) + ' <span>(' + Math.round(sv.grams || 100) + ' ' + unit + ')</span>' +
      '</button>';
    }).join("") +
      '<button type="button" class="v45-serving-chip" onclick="window.REMK_NUTRITION_V2.setServingGrams(100, this)">100 ' + unit + '</button>';

    bd.innerHTML =
      '<div class="v390-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">' +
          '<div><h3 style="margin:0;font-size:1.06rem;font-weight:900;">' + esc(foodObj.name) + '</h3>' +
          '<div style="font-size:0.74rem;color:#94a3b8;margin-top:2px;">' + esc(foodObj.brand || "RE:MK Katalog") + ' · ' + srcBadge + ' · ' + Math.round(foodObj.kcal_100) + ' kcal / 100 ' + unit + '</div></div>' +
          '<button type="button" onclick="window.REMK_V390.closeSheet()" style="border:none;background:rgba(148,163,184,0.18);color:inherit;width:32px;height:32px;border-radius:999px;font-size:1.05rem;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div style="font-size:0.72rem;font-weight:800;color:#94a3b8;margin-bottom:6px;">Portion wählen</div>' +
        '<div class="v45-serving-row">' + chipsHtml + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:end;margin:10px 0 12px 0;">' +
          '<div><label for="v45_sv_grams" style="display:block;font-size:0.72rem;font-weight:800;color:#94a3b8;margin-bottom:4px;">Menge (' + unit + ')</label>' +
          '<input id="v45_sv_grams" type="number" inputmode="decimal" min="1" max="5000" value="' + Math.round(initG) + '" oninput="window.REMK_NUTRITION_V2.updateServingPreview()" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1.5px solid #FF5E00;background:var(--v34-card-soft,#181f2e);color:var(--v34-text,#f8fafc);font-size:0.95rem;font-weight:900;"></div>' +
          '<div id="v45_sv_preview" style="padding:10px;border-radius:12px;background:rgba(255,94,0,0.10);border:1px solid rgba(255,94,0,0.28);font-size:0.76rem;font-weight:800;line-height:1.4;"></div>' +
        '</div>' +
        '<button type="button" class="v34-primary-cta" onclick="window.REMK_NUTRITION_V2.confirmServingPick()" style="margin-bottom:0;">✓ Übernehmen</button>' +
      '</div>';
    bd.classList.add("open");
    updateServingPreview();
  }

  function setServingGrams(grams, btnEl) {
    var inp = document.getElementById("v45_sv_grams");
    if (inp) inp.value = String(Math.round(grams));
    if (btnEl && btnEl.parentNode) {
      btnEl.parentNode.querySelectorAll(".v45-serving-chip").forEach(function (b) { b.classList.remove("active"); });
      btnEl.classList.add("active");
    }
    updateServingPreview();
  }

  function updateServingPreview() {
    if (!_activeServingItem) return;
    var f = _activeServingItem.food;
    var g = Math.max(1, parseFloat((document.getElementById("v45_sv_grams") || {}).value || "100") || 100);
    var kcal = Math.round((f.kcal_100 || 0) * g / 100);
    var prot = Math.round((f.prot_100 || 0) * g / 100);
    var carb = Math.round((f.carbs_100 || 0) * g / 100);
    var fat  = Math.round((f.fat_100 || 0) * g / 100);
    var box = document.getElementById("v45_sv_preview");
    if (box) {
      box.innerHTML = '<div style="font-size:0.95rem;font-weight:900;color:#FF5E00;">' + kcal + ' kcal</div>' +
        '<div>' + prot + 'g EW · ' + carb + 'g KH · ' + fat + 'g Fett</div>';
    }
  }

  function confirmServingPick() {
    if (!_activeServingItem || !window.REMK_V390) return;
    var f = _activeServingItem.food;
    var g = Math.max(1, parseFloat((document.getElementById("v45_sv_grams") || {}).value || "100") || 100);
    var unit = f.base_unit === "ml" ? "ml" : "g";
    var kcal = Math.round((f.kcal_100 || 0) * g / 100);
    var prot = Math.round((f.prot_100 || 0) * g / 100);
    var carb = Math.round((f.carbs_100 || 0) * g / 100);
    var fat  = Math.round((f.fat_100 || 0) * g / 100);
    var title = f.name + " (" + Math.round(g) + " " + unit + ")";

    recordRecentFoodV2({ refKey: f.ean || f.name, title: title, kcal: kcal, prot: prot, carbs: carb, fat: fat, grams: g, base_unit: unit, serving: Math.round(g) + " " + unit, item_kind: "food" });

    window.__v390BarcodeTarget = { iso: _activeServingItem.iso, slotKey: _activeServingItem.slotKey, mode: _activeServingItem.mode };
    if (typeof window.REMK_V390.commitBarcodeProduct === "function") {
      window.REMK_V390.commitBarcodeProduct({ name: f.name, kcal: f.kcal_100, prot: f.prot_100, carbs: f.carbs_100, fat: f.fat_100 }, g);
    }
    _activeServingItem = null;
  }

  // ==========================================================================
  // 6. KI-NÄHRWERTTABELLEN-SCAN (nutrition_label) & TELLER-FOTO (meal_photo)
  // ==========================================================================
  function compressPhotoToDataUrl(file, maxDim) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Bild konnte nicht gelesen werden")); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error("Bildformat ungültig")); };
        img.onload = function () {
          var w = img.width, h = img.height, lim = maxDim || 1024;
          if (w > lim || h > lim) {
            if (w > h) { h = Math.round(h * lim / w); w = lim; }
            else { w = Math.round(w * lim / h); h = lim; }
          }
          var c = document.createElement("canvas");
          c.width = Math.max(1, w); c.height = Math.max(1, h);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function ensureAiPhotoInput(id, onChangeFn) {
    var inp = document.getElementById(id);
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file";
      inp.id = id;
      inp.accept = "image/*";
      inp.setAttribute("capture", "environment");
      inp.style.display = "none";
      inp.addEventListener("change", function () {
        var f = inp.files && inp.files[0];
        inp.value = "";
        if (f) onChangeFn(f);
      });
      document.body.appendChild(inp);
    }
    inp.click();
  }

  var _aiScanBusyV4511 = false;
  var _aiScanTimerV4511 = null;

  function showAiScanLoadingSheetV4511(title, subtitle) {
    var bd = document.getElementById("remk-v4511-busy-sheet");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "remk-v4511-busy-sheet";
      bd.className = "v45-sheet-backdrop";
      document.body.appendChild(bd);
    }
    var startMs = Date.now();
    bd.innerHTML =
      '<div class="v45-sheet-panel" style="text-align:center;padding:24px 18px calc(26px + env(safe-area-inset-bottom,0px)) 18px;">' +
        '<div class="v4511-spinner-360" aria-hidden="true"></div>' +
        '<h3 style="margin:14px 0 4px 0;font-size:1.02rem;font-weight:900;">' + esc(title || "Foto-KI analysiert…") + '</h3>' +
        '<div style="font-size:0.8rem;color:#94a3b8;font-weight:700;">' + esc(subtitle || "Bitte kurz warten und nicht erneut tippen.") + '</div>' +
        '<div id="v4511_360_elapsed" style="font-size:0.74rem;color:#FF5E00;font-weight:800;margin-top:8px;">Läuft seit 1 Sek. · Dauert meist 4–12 Sek.</div>' +
      '</div>';
    bd.classList.add("open");
    clearInterval(_aiScanTimerV4511);
    _aiScanTimerV4511 = setInterval(function () {
      var el = document.getElementById("v4511_360_elapsed");
      if (!el) { clearInterval(_aiScanTimerV4511); _aiScanTimerV4511 = null; return; }
      var s = Math.max(1, Math.round((Date.now() - startMs) / 1000));
      el.textContent = "Läuft seit " + s + " Sek. · Bitte kurz warten…";
    }, 1000);
  }

  function hideAiScanLoadingSheetV4511() {
    clearInterval(_aiScanTimerV4511);
    _aiScanTimerV4511 = null;
    var bd = document.getElementById("remk-v4511-busy-sheet");
    if (bd) bd.classList.remove("open");
  }

  function triggerNutritionLabelScan(iso, slotKey, modeAction) {
    if (_aiScanBusyV4511) { toast("Foto-KI analysiert bereits — bitte kurz warten."); return; }
    if (!isCloudReady()) { toast("Für KI-Etiketten-Scan bitte in der EU-Cloud anmelden."); return; }
    if (typeof window.remk360RequireProV443 === "function" && !window.remk360RequireProV443("360_mealprep")) return;
    _pendingLabelScan = { iso: iso, slotKey: slotKey || "lunch", mode: modeAction || "add" };
    ensureAiPhotoInput("remk-v45-label-scan-inp", async function (file) {
      if (_aiScanBusyV4511) return;
      _aiScanBusyV4511 = true;
      showAiScanLoadingSheetV4511("Nährwerttabelle wird gelesen…", "Foto-KI liest kcal & Makros pro 100 g aus — bitte nicht erneut tippen.");
      try {
        var dataUrl = await compressPhotoToDataUrl(file, 1024);
        var res = await sbFetch("/functions/v1/photo-scan", {
          method: "POST",
          body: { kind: "nutrition_label", dataUrl: dataUrl, todayIso: todayIso(), contextHint: "Deutsche Nährwerttabelle pro 100g/100ml" },
          timeoutMs: 38000
        });
        hideAiScanLoadingSheetV4511();
        if (!res.ok || !res.data || !res.data.ok || !res.data.data) {
          toast((res.data && res.data.error) || res.error || "Nährwerttabelle nicht erkannt — bitte deutlicher fotografieren.");
          return;
        }
        openLabelReviewSheet(res.data.data);
      } catch (err) {
        hideAiScanLoadingSheetV4511();
        toast((err && err.message) || "Fehler beim Etiketten-Scan.");
      } finally {
        _aiScanBusyV4511 = false;
      }
    });
  }

  function openLabelReviewSheet(d) {
    var bd = document.getElementById("remk-v390-sheet-backdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "remk-v390-sheet-backdrop";
      document.body.appendChild(bd);
    }
    bd.innerHTML =
      '<div class="v390-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<h3 style="margin:0;font-size:1.05rem;font-weight:900;">Nährwerttabelle prüfen &amp; speichern</h3>' +
          '<button type="button" onclick="window.REMK_V390.closeSheet()" style="border:none;background:rgba(148,163,184,0.18);color:inherit;width:32px;height:32px;border-radius:999px;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div style="font-size:0.74rem;color:#94a3b8;margin-bottom:10px;">Werte pro 100 g / 100 ml kurz prüfen — das Produkt wird im EU-Katalog gespeichert und direkt geloggt.</div>' +
        '<label style="display:block;font-size:0.71rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">Produktname</label>' +
        '<input id="v45_lbl_name" class="v45-inp" value="' + esc(d.name || "") + '" placeholder="z. B. Skyr Natur">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">' +
          '<div><label style="display:block;font-size:0.71rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">Marke</label><input id="v45_lbl_brand" class="v45-inp" value="' + esc(d.brand || "") + '" placeholder="z. B. Milbona"></div>' +
          '<div><label style="display:block;font-size:0.71rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">EAN (optional)</label><input id="v45_lbl_ean" class="v45-inp" value="' + esc(d.ean || "") + '" placeholder="Barcode"></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px;">' +
          '<div><label style="display:block;font-size:0.68rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">kcal/100</label><input id="v45_lbl_k" type="number" class="v45-inp" value="' + Math.round(Number(d.kcal_100 || 0)) + '"></div>' +
          '<div><label style="display:block;font-size:0.68rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">EW (g)</label><input id="v45_lbl_p" type="number" step="0.1" class="v45-inp" value="' + (Number(d.prot_100 || 0)) + '"></div>' +
          '<div><label style="display:block;font-size:0.68rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">KH (g)</label><input id="v45_lbl_c" type="number" step="0.1" class="v45-inp" value="' + (Number(d.carbs_100 || 0)) + '"></div>' +
          '<div><label style="display:block;font-size:0.68rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">Fett (g)</label><input id="v45_lbl_f" type="number" step="0.1" class="v45-inp" value="' + (Number(d.fat_100 || 0)) + '"></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;margin-bottom:12px;">' +
          '<div><label style="display:block;font-size:0.71rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">Portions-Name</label><input id="v45_lbl_svl" class="v45-inp" value="' + esc(d.serving_label || "1 Portion") + '"></div>' +
          '<div><label style="display:block;font-size:0.71rem;font-weight:800;color:#94a3b8;margin-bottom:3px;">Gegessene Menge (g/ml)</label><input id="v45_lbl_svg" type="number" class="v45-inp" value="' + Math.round(Number(d.serving_grams || 100) || 100) + '"></div>' +
        '</div>' +
        '<button type="button" class="v34-primary-cta" onclick="window.REMK_NUTRITION_V2.saveScannedLabelAndLog()" style="margin-bottom:0;">✓ In Katalog speichern &amp; eintragen</button>' +
      '</div>';
    bd.classList.add("open");
  }

  async function saveScannedLabelAndLog() {
    var name  = String((document.getElementById("v45_lbl_name") || {}).value || "").trim();
    var brand = String((document.getElementById("v45_lbl_brand") || {}).value || "").trim();
    var ean   = String((document.getElementById("v45_lbl_ean") || {}).value || "").replace(/\D+/g, "");
    var k100  = parseFloat((document.getElementById("v45_lbl_k") || {}).value || "0") || 0;
    var p100  = parseFloat((document.getElementById("v45_lbl_p") || {}).value || "0") || 0;
    var c100  = parseFloat((document.getElementById("v45_lbl_c") || {}).value || "0") || 0;
    var f100  = parseFloat((document.getElementById("v45_lbl_f") || {}).value || "0") || 0;
    var svLbl = String((document.getElementById("v45_lbl_svl") || {}).value || "1 Portion").trim();
    var svG   = Math.max(1, parseFloat((document.getElementById("v45_lbl_svg") || {}).value || "100") || 100);
    if (!name) { toast("Bitte Produktname eingeben."); return; }

    var prod = {
      ean: ean, name: name, brand: brand, category: "Etiketten-Scan", base_unit: "g",
      kcal_100: k100, prot_100: p100, carbs_100: c100, fat_100: f100,
      servings: [{ label: svLbl, grams: Math.round(svG) }, { label: "100 g", grams: 100 }],
      source: "ai_label_scan"
    };
    rememberFoodLocally(prod);
    if (ean.length >= 8) await upsertBarcodeFoodToSupabase(prod);

    var tgt = _pendingLabelScan || { iso: todayIso(), slotKey: "lunch", mode: "add" };
    recordRecentFoodV2({ refKey: ean || name, title: name + " (" + Math.round(svG) + " g)", kcal: Math.round(k100 * svG / 100), prot: Math.round(p100 * svG / 100), carbs: Math.round(c100 * svG / 100), fat: Math.round(f100 * svG / 100), grams: svG, serving: svLbl });

    window.__v390BarcodeTarget = { iso: tgt.iso, slotKey: tgt.slotKey, mode: tgt.mode };
    if (window.REMK_V390 && typeof window.REMK_V390.commitBarcodeProduct === "function") {
      window.REMK_V390.commitBarcodeProduct({ name: name, kcal: k100, prot: p100, carbs: c100, fat: f100 }, svG);
    }
    _pendingLabelScan = null;
  }

  function triggerMealPhotoAiScan() {
    if (_aiScanBusyV4511) { toast("Foto-KI analysiert bereits — bitte kurz warten."); return; }
    if (!isCloudReady()) { toast("Für KI-Teller-Scan bitte in der EU-Cloud anmelden."); return; }
    if (typeof window.remk360RequireProV443 === "function" && !window.remk360RequireProV443("360_mealprep")) return;
    ensureAiPhotoInput("remk-v45-meal-photo-inp", async function (file) {
      if (_aiScanBusyV4511) return;
      _aiScanBusyV4511 = true;
      showAiScanLoadingSheetV4511("Teller wird analysiert…", "Foto-KI schätzt Kalorien & Makros — bitte kurz warten und nicht erneut tippen.");
      try {
        var dataUrl = await compressPhotoToDataUrl(file, 1024);
        var res = await sbFetch("/functions/v1/photo-scan", {
          method: "POST",
          body: { kind: "meal_photo", dataUrl: dataUrl, todayIso: todayIso(), contextHint: "Fertiger Teller / Mahlzeit schätzen" },
          timeoutMs: 38000
        });
        hideAiScanLoadingSheetV4511();
        if (res.ok && res.data && res.data.ok && res.data.data) {
          var d = res.data.data;
          var setV = function (id, v) { var el = document.getElementById(id); if (el && v != null && v !== "") el.value = String(v); };
          setV("v390_qa_name", d.title || "Teller-Mahlzeit");
          setV("v390_qa_kcal", Math.round(Number(d.kcal || 0)));
          setV("v390_qa_prot", Math.round(Number(d.prot || 0)));
          setV("v390_qa_carb", Math.round(Number(d.carbs || 0)));
          setV("v390_qa_fat",  Math.round(Number(d.fat || 0)));
          toast("Teller-Schätzung eingetragen — bitte kurz prüfen & übernehmen");
        } else {
          toast((res.data && res.data.error) || res.error || "Teller konnte nicht eindeutig erkannt werden.");
        }
      } catch (err) {
        hideAiScanLoadingSheetV4511();
        toast((err && err.message) || "Fehler bei Teller-Analyse.");
      } finally {
        _aiScanBusyV4511 = false;
      }
    });
  }

  // ==========================================================================
  // 7. YAZIO-KARTEN-UPGRADE (3 KLARE AKTIONEN + ⋯ MEHR-SHEET) & PICKER-ENHANCER
  // ==========================================================================
  function openCardMoreSheet(iso, slotKey, mealTitle) {
    var bd = document.getElementById("remk-v390-sheet-backdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "remk-v390-sheet-backdrop";
      document.body.appendChild(bd);
    }
    var safeIso = esc(iso), safeSlot = esc(slotKey);
    bd.innerHTML =
      '<div class="v390-sheet-panel v45-more-sheet">' +
        '<div class="v390-handle"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<div style="min-width:0;"><div style="font-size:0.7rem;font-weight:800;color:#94a3b8;text-transform:uppercase;">Mahlzeit verwalten</div>' +
          '<h3 style="margin:2px 0 0 0;font-size:1.02rem;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(mealTitle || "Mahlzeit") + '</h3></div>' +
          '<button type="button" onclick="window.REMK_V390.closeSheet()" style="border:none;background:rgba(148,163,184,0.18);color:inherit;width:32px;height:32px;border-radius:999px;cursor:pointer;flex-shrink:0;">✕</button>' +
        '</div>' +
        '<div class="v45-more-list">' +
          '<button type="button" class="v45-more-row" onclick="window.REMK_V390.openMealPicker(\'' + safeIso + '\',\'' + safeSlot + '\',\'replace\')"><span>Gericht tauschen</span><span>›</span></button>' +
          '<button type="button" class="v45-more-row" onclick="window.REMK_V390.openMealPicker(\'' + safeIso + '\',\'' + safeSlot + '\',\'add\')"><span>+ Weiteres Produkt / Beilage ergänzen</span><span>›</span></button>' +
          '<button type="button" class="v45-more-row" onclick="window.REMK_V390.closeSheet();if(typeof window.remk360AddSingleRecipeToShopV436===\'function\')window.remk360AddSingleRecipeToShopV436(\'' + safeIso + '\',\'' + safeSlot + '\',this)"><span>Zutaten auf Einkaufsliste setzen</span><span>›</span></button>' +
          '<button type="button" class="v45-more-row" onclick="if(window.REMK_V393&&window.REMK_V393.openRepeatPinSheet)window.REMK_V393.openRepeatPinSheet(\'' + safeIso + '\',\'' + safeSlot + '\')"><span>Wiederholen oder als Standard anpinnen</span><span>›</span></button>' +
          '<button type="button" class="v45-more-row" onclick="window.REMK_NUTRITION_V2.triggerNutritionLabelScan(\'' + safeIso + '\',\'' + safeSlot + '\',\'add\')"><span>Nährwerttabelle abfotografieren (KI)</span><span>›</span></button>' +
          '<button type="button" class="v45-more-row is-danger" onclick="window.REMK_V390.closeSheet();window.REMK_V390.deletePrimaryMeal(\'' + safeIso + '\',\'' + safeSlot + '\')"><span>Gericht aus diesem Tag entfernen</span><span>✕</span></button>' +
        '</div>' +
      '</div>';
    bd.classList.add("open");
  }

  function enhanceYazioNutritionPanel() {
    var panel = document.getElementById("remk-v34-nutri-clean-panel");
    if (!panel || !window.v34State || (window.v34State.nutriSubTab !== "tracker" && window.v34State.nutriSubTab !== "plan")) return;

    var dateBtn = panel.querySelector("#v393-hdr-date-btn");
    if (dateBtn && dateBtn.parentNode && !panel.querySelector("#v45-copy-yday-btn")) {
      var activeIso = (window.REMK_V390 && typeof window.REMK_V390.getActiveDateIso === "function") ? window.REMK_V390.getActiveDateIso() : todayIso();
      var cpBtn = document.createElement("button");
      cpBtn.id = "v45-copy-yday-btn";
      cpBtn.type = "button";
      cpBtn.className = "v390-act-btn";
      cpBtn.style.cssText = "height:32px;padding:0 10px;font-size:0.72rem;white-space:nowrap;flex-shrink:0;";
      cpBtn.textContent = "Gestern kopieren";
      cpBtn.onclick = function () { copyYesterdayFullDay(activeIso); };
      dateBtn.parentNode.appendChild(cpBtn);
    }

    panel.querySelectorAll(".v390-slot-card").forEach(function (card) {
      if (card.getAttribute("data-v45-yazio-card") === "1") return;
      var checkBtn = card.querySelector("button[onclick*='togglePrimaryEaten']");
      var recBtn   = card.querySelector("button[onclick*='openSlotRecipe']");
      if (!checkBtn || !recBtn) return;

      var ocCheck = checkBtn.getAttribute("onclick") || "";
      var mArgs = ocCheck.match(/togglePrimaryEaten\('([^']+)','([^']+)'\)/);
      if (!mArgs) return;
      var iso = mArgs[1], slotKey = mArgs[2];
      var isEaten = checkBtn.classList.contains("ok-on");
      var titleEl = card.querySelector("div[style*='font-size:0.95rem']");
      var mealTitle = titleEl ? titleEl.textContent.trim() : "Mahlzeit";

      var actionBar = checkBtn.closest("div[style*='border-top']");
      if (!actionBar) return;
      actionBar.className = "v45-card-actions";
      actionBar.removeAttribute("style");
      actionBar.innerHTML =
        '<button type="button" class="v45-act-main' + (isEaten ? ' is-done' : '') + '" onclick="window.REMK_V390.togglePrimaryEaten(\'' + esc(iso) + '\',\'' + esc(slotKey) + '\')">' +
          (isEaten ? '✓ Gegessen' : '✓ Abhaken') +
        '</button>' +
        '<button type="button" class="v45-act-sec" onclick="window.REMK_V390.openSlotRecipe(\'' + esc(iso) + '\',\'' + esc(slotKey) + '\')">Rezept</button>' +
        '<button type="button" class="v45-act-more" aria-label="Weitere Aktionen" onclick="window.REMK_NUTRITION_V2.openCardMoreSheet(\'' + esc(iso) + '\',\'' + esc(slotKey) + '\',\'' + esc(mealTitle).replace(/&#39;/g, "") + '\')">⋯</button>';
      card.setAttribute("data-v45-yazio-card", "1");
    });

    try {
      var curIso = (window.REMK_V390 && typeof window.REMK_V390.getActiveDateIso === "function") ? window.REMK_V390.getActiveDateIso() : todayIso();
      if (window.REMK_V393 && typeof window.REMK_V393.getTodayNutritionWatchSummary === "function" && curIso === todayIso()) {
        var ws = window.REMK_V393.getTodayNutritionWatchSummary();
        if (ws) syncDiaryDayV2(curIso, { eatenKcal: ws.eatenKcal, eatenProt: ws.eatenProt, eatenCarbs: ws.eatenCarbs, eatenFat: ws.eatenFat, targetKcal: ws.targetKcal });
      }
    } catch (eD) {}
  }

  function enhanceMealPickerDom() {
    var bd = document.getElementById("remk-v390-sheet-backdrop");
    if (!bd || !bd.classList.contains("open")) return;
    var searchInp = bd.querySelector("#v390_picker_search");
    if (!searchInp) return;

    if (!bd.querySelector("#v45-picker-bar")) {
      var recent = loadLocalRecentFoods().slice(0, 6);
      var bar = document.createElement("div");
      bar.id = "v45-picker-bar";
      bar.style.margin = "8px 0 4px 0";
      var recentHtml = recent.length
        ? '<div style="font-size:0.7rem;font-weight:800;color:#94a3b8;margin-bottom:4px;">Zuletzt gegessen (1-Tap)</div>' +
          '<div class="v45-recent-strip">' +
            recent.map(function (r, idxR) {
              return '<button type="button" class="v45-recent-chip" onclick="window.REMK_NUTRITION_V2.pickRecentFood(' + idxR + ')">' +
                esc(r.title.slice(0, 24)) + ' · ' + r.kcal + ' kcal' +
              '</button>';
            }).join("") +
          '</div>'
        : '';
      bar.innerHTML = recentHtml + '<div id="v45-catalog-live-box"></div>';
      searchInp.parentNode.insertBefore(bar, searchInp.nextSibling);
    }

    if (!searchInp.getAttribute("data-v45-bound")) {
      searchInp.setAttribute("data-v45-bound", "1");
      searchInp.addEventListener("input", function () {
        var q = String(searchInp.value || "").trim();
        clearTimeout(_searchDebounce);
        var host = document.getElementById("v45-catalog-live-box");
        if (q.length < 2) { if (host) host.innerHTML = ""; return; }
        _searchDebounce = setTimeout(async function () {
          var hits = await searchFoodCatalog3Stage(q);
          var box = document.getElementById("v45-catalog-live-box");
          if (!box) return;
          if (!hits.length) {
            box.innerHTML =
              '<div style="padding:8px 10px;border-radius:12px;background:rgba(255,94,0,0.08);border:1px solid rgba(255,94,0,0.28);margin:6px 0;font-size:0.74rem;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                '<span>Kein Treffer für „' + esc(q) + '“</span>' +
                '<button type="button" class="v390-act-btn" style="height:28px;color:#FF5E00;border-color:rgba(255,94,0,0.5);" onclick="window.REMK_NUTRITION_V2.triggerNutritionLabelScanFromPicker()">Etikett scannen (KI)</button>' +
              '</div>';
            return;
          }
          box.innerHTML =
            '<div style="font-size:0.7rem;font-weight:800;color:#FF5E00;margin:6px 0 4px 0;">EU-Lebensmittelkatalog (' + hits.length + ' · mit Portionen)</div>' +
            hits.slice(0, 6).map(function (f, idxF) {
              var sv0 = (f.servings && f.servings[0]) ? (f.servings[0].label + " = " + Math.round(f.kcal_100 * (f.servings[0].grams || 100) / 100) + " kcal") : (Math.round(f.kcal_100) + " kcal / 100g");
              return '<div class="v390-pick-row" style="cursor:pointer;" onclick="window.REMK_NUTRITION_V2.pickCatalogItem(' + idxF + ')">' +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-size:0.83rem;font-weight:800;">' + esc(f.name) + (f.brand && f.brand !== "Basis" ? (' <span style="color:#94a3b8;font-weight:600;">· ' + esc(f.brand) + '</span>') : '') + '</div>' +
                  '<div style="font-size:0.7rem;color:#94a3b8;">' + esc(sv0) + ' · ' + Math.round(f.prot_100) + 'g EW/100' + f.base_unit + '</div>' +
                '</div>' +
                '<span class="v390-plus-round" style="display:inline-flex;align-items:center;justify-content:center;">+</span>' +
              '</div>';
            }).join("");
        }, 220);
      });
    }

    var photoBtn = bd.querySelector("button[onclick*='triggerPhotoMealInput']");
    if (photoBtn && !bd.querySelector("#v45-ai-scan-row")) {
      var aiRow = document.createElement("div");
      aiRow.id = "v45-ai-scan-row";
      aiRow.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:10px;";
      aiRow.innerHTML =
        '<button type="button" class="v34-btn-soft" onclick="window.REMK_NUTRITION_V2.triggerNutritionLabelScanFromPicker()" style="padding:9px 8px;border-radius:12px;font-weight:800;font-size:0.75rem;border-color:rgba(255,94,0,0.45);color:#FF5E00;">Etikett scannen (KI)</button>' +
        '<button type="button" class="v34-btn-soft" onclick="window.REMK_NUTRITION_V2.triggerMealPhotoAiScan()" style="padding:9px 8px;border-radius:12px;font-weight:800;font-size:0.75rem;border-color:rgba(0,212,255,0.45);color:#38bdf8;">Teller schätzen (KI)</button>';
      photoBtn.parentNode.replaceChild(aiRow, photoBtn);
    }
  }

  function getActivePickerTarget() {
    var iso = (window.REMK_V390 && typeof window.REMK_V390.getActiveDateIso === "function") ? window.REMK_V390.getActiveDateIso() : todayIso();
    var slotKey = window.__v45LastPickerSlot || "lunch";
    var mode = window.__v45LastPickerMode || "add";
    return { iso: iso, slotKey: slotKey, mode: mode };
  }

  function pickCatalogItem(idx) {
    var item = _lastSearchResults[idx];
    if (!item) return;
    var tgt = getActivePickerTarget();
    openServingPicker(item, tgt.iso, tgt.slotKey, tgt.mode);
  }

  function pickRecentFood(idx) {
    var item = loadLocalRecentFoods()[idx];
    if (!item || !window.REMK_V390) return;
    var tgt = getActivePickerTarget();
    var mAmt = String(item.title || "").match(/\((\d+(?:[.,]\d+)?)\s*(g|ml)\)/i);
    var grams = Math.max(1, Math.round(Number(item.default_grams || 0) || (mAmt ? parseFloat(mAmt[1].replace(",", ".")) : 100) || 100));
    var unit = item.base_unit === "ml" || (mAmt && mAmt[2] && mAmt[2].toLowerCase() === "ml") || /\bml\b/i.test(String(item.default_serving || "")) ? "ml" : "g";
    window.__v390BarcodeTarget = { iso: tgt.iso, slotKey: tgt.slotKey, mode: tgt.mode };
    if (typeof window.REMK_V390.commitBarcodeProduct === "function") {
      window.REMK_V390.commitBarcodeProduct({
        name: item.title.replace(/\s*\(\d+(?:[.,]\d+)?\s*(?:g|ml)\)\s*$/i, "").trim(),
        kcal: item.kcal, prot: item.prot, carbs: item.carbs, fat: item.fat,
        unit: unit,
        exactTotals: true
      }, grams);
    }
  }

  function triggerNutritionLabelScanFromPicker() {
    var tgt = getActivePickerTarget();
    triggerNutritionLabelScan(tgt.iso, tgt.slotKey, tgt.mode);
  }

  // ==========================================================================
  // 8. HOOKS IN BESTEHENDE 360°-PIPELINE (NULL-REGRESSION, AUTO-SYNC)
  // ==========================================================================
  function installHooks() {
    if (typeof window.renderV345NutritionCleanPanel === "function" && !window.__remkV45NutriHooked) {
      window.__remkV45NutriHooked = true;
      var origRenderN = window.renderV345NutritionCleanPanel;
      window.renderV345NutritionCleanPanel = function () {
        var r = origRenderN.apply(this, arguments);
        setTimeout(enhanceYazioNutritionPanel, 24);
        return r;
      };
    }

    if (window.REMK_V390 && !window.REMK_V390.__v45Hooked) {
      window.REMK_V390.__v45Hooked = true;
      var origOmp = window.REMK_V390.openMealPicker;
      if (typeof origOmp === "function") {
        window.REMK_V390.openMealPicker = function (iso, slotKey, modeAction) {
          window.__v45LastPickerSlot = slotKey || "lunch";
          window.__v45LastPickerMode = modeAction || "replace";
          var r = origOmp.apply(this, arguments);
          setTimeout(enhanceMealPickerDom, 15);
          return r;
        };
      }
      var origSub = window.REMK_V390.setPickerSub;
      if (typeof origSub === "function") {
        window.REMK_V390.setPickerSub = function () {
          var r = origSub.apply(this, arguments);
          setTimeout(enhanceMealPickerDom, 15);
          return r;
        };
      }
      var origSelDate = window.REMK_V390.selectNutriDate;
      if (typeof origSelDate === "function") {
        window.REMK_V390.selectNutriDate = function (iso) {
          var r = origSelDate.apply(this, arguments);
          pullDiaryDayFromSupabaseV2(iso).then(function (pulled) {
            if (pulled && typeof window.renderV345NutritionCleanPanel === "function") window.renderV345NutritionCleanPanel();
          }).catch(function () {});
          return r;
        };
      }
    }

    if (typeof window.generateMasterPlan === "function" && !window.__remkV45GenHooked) {
      window.__remkV45GenHooked = true;
      var origGen = window.generateMasterPlan;
      window.generateMasterPlan = function () {
        var r = origGen.apply(this, arguments);
        setTimeout(function () { saveAndSyncActivePlanV2(600); }, 250);
        return r;
      };
    }

    setTimeout(function () {
      if (isCloudReady()) {
        pullRecentFoodsFromSupabaseV2().catch(function () {});
        pullPlanFromSupabaseV2().catch(function () {});
      }
    }, 1800);
  }

  window.REMK_NUTRITION_V2_ACTIVE = true;
  window.REMK_NUTRITION_V2 = {
    version: "45.0.0",
    loadActivePlanJson: loadActivePlanJson,
    extractCanonicalPlanJsonFromDom: extractCanonicalPlanJsonFromDom,
    saveAndSyncActivePlanV2: saveAndSyncActivePlanV2,
    pullPlanFromSupabaseV2: pullPlanFromSupabaseV2,
    syncDiaryDayV2: syncDiaryDayV2,
    pullDiaryDayFromSupabaseV2: pullDiaryDayFromSupabaseV2,
    recordRecentFoodV2: recordRecentFoodV2,
    copyYesterdayFullDay: copyYesterdayFullDay,
    searchFoodCatalog3Stage: searchFoodCatalog3Stage,
    upsertBarcodeFoodToSupabase: upsertBarcodeFoodToSupabase,
    openServingPicker: openServingPicker,
    setServingGrams: setServingGrams,
    updateServingPreview: updateServingPreview,
    confirmServingPick: confirmServingPick,
    pickCatalogItem: pickCatalogItem,
    pickRecentFood: pickRecentFood,
    openCardMoreSheet: openCardMoreSheet,
    triggerNutritionLabelScan: triggerNutritionLabelScan,
    triggerNutritionLabelScanFromPicker: triggerNutritionLabelScanFromPicker,
    saveScannedLabelAndLog: saveScannedLabelAndLog,
    triggerMealPhotoAiScan: triggerMealPhotoAiScan
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installHooks);
  } else {
    installHooks();
  }
})();

/* ============================================================================
   RE:MK v45.0.1 — PHASE 2: SPORT, VEREIN/TSV & MOBILITY/KURSE ENGINE v2
   Anbindung an EU-Supabase Tabellen (v45.0 All-in-One SQL):
   - Krafttraining: training_plans, workout_sessions, exercise_logs,
                    RPC log_workout_session_v2, RPC get_exercise_pr_history
   - Verein / TSV:  team_plans, team_plan_completions, RPC get_team_load_summary
   - Mobility/Kurse: mobility_plans, mobility_completions, group_courses
   ============================================================================ */
(function initRemkSportEngineV2() {
  "use strict";

  var DEFAULT_SB_URL = "https://ppbdltveyvxvpcqtymid.supabase.co";
  var DEFAULT_SB_KEY = "sb_publishable_mAPmSPukh1KXVe6bsZbJ_g_c16GEREi";
  var SB_SESSION_KEY = "remk_sb_session_v1";
  var HUB_STATE_KEY  = "remk_touch_cafm_v3_state";

  var K_TPLAN_V2     = "remk_v45_training_plan_v2";
  var K_PENDING_WKS  = "remk_v45_pending_workout_sessions_v1";
  var K_MOB_PLAN_V2  = "remk_v45_mobility_plan_v2";
  var K_MOB_LOG_V2   = "remk_v45_mobility_log_v1";
  var K_COURSES_V2   = "remk_v45_group_courses_cache_v1";

  var _tPlanTimer = null;
  var _mobPlanTimer = null;
  var _cachedClubPools = null;
  var _teamHubState = { tab: "plans", days: 7, poolId: "", isTrainer: false, plans: [], summary: null };

  function safeJson(raw, fb) { try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; } }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function toast(msg) {
    if (typeof window.showV351Toast === "function") window.showV351Toast(msg);
  }
  function todayIso() {
    if (typeof window.remkLocalIsoDate === "function") return window.remkLocalIsoDate();
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function activeProfileSlot() {
    return (typeof window.getActiveTrainingPartnerSlot === "function" && window.getActiveTrainingPartnerSlot() === "p2") ? "p2" : "p1";
  }
  function getSbCtx() {
    var sess = safeJson(localStorage.getItem(SB_SESSION_KEY), null);
    var hub  = safeJson(localStorage.getItem(HUB_STATE_KEY), null);
    var cfg  = (hub && hub.syncConfig) || {};
    return {
      sess: sess,
      url: String(cfg.supabaseUrl || DEFAULT_SB_URL).replace(/\/+$/, ""),
      key: String(cfg.supabaseAnonKey || DEFAULT_SB_KEY).trim(),
      hhId: cfg.householdId || null
    };
  }
  function isCloudReady() {
    var ctx = getSbCtx();
    return !!(ctx.sess && ctx.sess.access_token && ctx.sess.user && ctx.sess.user.id);
  }
  async function ensureToken(ctx) {
    if (!ctx.sess || !ctx.sess.access_token) return null;
    if (ctx.sess.expires_at && ctx.sess.refresh_token && Date.now() > (ctx.sess.expires_at * 1000 - 45000)) {
      try {
        var r = await fetch(ctx.url + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": ctx.key },
          body: JSON.stringify({ refresh_token: ctx.sess.refresh_token })
        });
        if (r.ok) {
          var d = await r.json();
          if (d && d.access_token) {
            ctx.sess = Object.assign({}, ctx.sess, d);
            localStorage.setItem(SB_SESSION_KEY, JSON.stringify(ctx.sess));
          }
        }
      } catch (e) {}
    }
    return ctx.sess;
  }
  async function sbFetch(path, opts) {
    opts = opts || {};
    var ctx = getSbCtx();
    var sess = await ensureToken(ctx);
    if (!sess || !sess.access_token) return { ok: false, offline: true, error: "Nicht in der EU-Cloud angemeldet" };
    var headers = Object.assign({
      "apikey": ctx.key,
      "Authorization": "Bearer " + sess.access_token,
      "Content-Type": "application/json"
    }, opts.headers || {});
    try {
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var tId = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (eA) {} }, opts.timeoutMs || 8500) : null;
      var resp = await fetch(ctx.url + path, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tId) clearTimeout(tId);
      var txt = await resp.text();
      var data = null;
      try { data = txt ? JSON.parse(txt) : null; } catch (eP) { data = txt; }
      return { ok: resp.ok, status: resp.status, data: data, error: !resp.ok ? ((data && (data.error || data.message)) || ("HTTP " + resp.status)) : "" };
    } catch (err) {
      return { ok: false, offline: true, error: String((err && err.message) || err) };
    }
  }

  function ensureSportSheet() {
    var bd = document.getElementById("remk-v45-sport-sheet");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "remk-v45-sport-sheet";
      bd.className = "v45-sheet-backdrop";
      bd.addEventListener("click", function (ev) { if (ev.target === bd) closeSportSheet(); });
      document.body.appendChild(bd);
    }
    return bd;
  }
  function closeSportSheet() {
    var bd = document.getElementById("remk-v45-sport-sheet");
    if (bd) bd.classList.remove("open");
  }

  // ==========================================================================
  // A. KRAFTTRAINING v2: training_plans, workout_sessions, exercise_logs & 1RM
  // ==========================================================================
  function extractCanonicalTrainingPlanV2() {
    var resBox = document.getElementById("result-box");
    var tables = resBox ? Array.from(resBox.querySelectorAll("table.plan-table")) : [];
    // Skip stretching/athletik tables (which have data-stretch-id)
    var wTables = tables.filter(function (t) { return !t.querySelector("tr[data-stretch-id]"); });
    if (!wTables.length) return null;

    var days = wTables.map(function (tbl, dIdx) {
      var title = tbl.getAttribute("data-day-title") || ("Trainingstag " + (dIdx + 1));
      var prev = tbl.previousElementSibling;
      while (prev && !tbl.getAttribute("data-day-title")) {
        if (prev.tagName === "H4" || prev.tagName === "H3") { title = prev.innerText.trim(); break; }
        prev = prev.previousElementSibling;
      }
      var exercises = Array.from(tbl.querySelectorAll("tbody tr")).map(function (tr, eIdx) {
        var nameEl = tr.querySelector(".exercise-name, strong");
        var name = (nameEl ? nameEl.innerText : ("Übung " + (eIdx + 1))).replace(/\s+/g, " ").trim();
        var mEl = tr.querySelector(".muscle-badge");
        var muscle = mEl ? mEl.innerText.replace(/🎯\s*Zielbereich:\s*/i, "").trim() : "";
        var setsTxt = tr.children[1] ? tr.children[1].innerText.trim() : "3";
        var repsTxt = tr.children[2] ? tr.children[2].innerText.trim() : "8-12";
        return {
          exercise_key: name.toLowerCase().replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim(),
          name: name,
          muscle_group: muscle,
          sets_target: parseInt(setsTxt, 10) || 3,
          reps_target: repsTxt
        };
      }).filter(function (x) { return x && x.name; });
      return { dayIndex: dIdx, title: title, exercises: exercises };
    });

    var wp1 = (document.getElementById("weak_point") && document.getElementById("weak_point").value) || "";
    var wp2 = (document.getElementById("weak_point_2") && document.getElementById("weak_point_2").value) || "";
    var weakPoints = [wp1, wp2].filter(function (w) { return w && w !== "none" && w !== "keine"; });

    return {
      schema: "remk_training_plan_v2",
      updatedAt: new Date().toISOString(),
      goal: (document.getElementById("goal") && document.getElementById("goal").value) || "hypertrophie",
      split_type: (document.getElementById("split_type") && document.getElementById("split_type").value) || "auto",
      meso_weeks: Math.max(1, Math.min(16, parseInt((document.getElementById("meso_weeks") && document.getElementById("meso_weeks").value) || "8", 10) || 8)),
      active_week: Math.max(1, Math.min(16, parseInt(localStorage.getItem("remk_active_week") || "1", 10) || 1)),
      deload_mode: (document.getElementById("deload_mode") && document.getElementById("deload_mode").value) || "auto",
      weak_points: weakPoints,
      days: days
    };
  }

  function saveAndSyncTrainingPlanV2(delayMs) {
    var plan = extractCanonicalTrainingPlanV2();
    if (!plan || !plan.days || !plan.days.length) return null;
    try { localStorage.setItem(K_TPLAN_V2, JSON.stringify(plan)); } catch (e) {}

    clearTimeout(_tPlanTimer);
    _tPlanTimer = setTimeout(async function () {
      var ctx = getSbCtx();
      if (!ctx.sess || !ctx.sess.user || !ctx.sess.user.id) return;
      await sbFetch("/rest/v1/training_plans?on_conflict=user_id,profile_slot", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
        body: {
          user_id: ctx.sess.user.id,
          profile_slot: activeProfileSlot(),
          title: "RE:MK Trainingsplan (" + plan.days.length + " Tage)",
          goal: plan.goal,
          split_type: plan.split_type,
          meso_weeks: plan.meso_weeks,
          active_week: plan.active_week,
          deload_mode: plan.deload_mode,
          weak_points: plan.weak_points,
          plan_json: plan,
          is_active: true,
          updated_at: new Date().toISOString()
        }
      });
    }, delayMs || 800);
    return plan;
  }

  function buildWorkoutSessionRpcPayload(finRecord, curDay) {
    var exList = (curDay && Array.isArray(curDay.exercises))
      ? curDay.exercises.map(function (ex) {
          var sets = Array.isArray(ex.sets) ? ex.sets : [];
          var done = sets.filter(function (s) { return s && s.done; });
          var topKg = 0, topReps = 0, vol = 0, rirSum = 0, rirCnt = 0, best1rm = 0;
          var cleanSets = done.map(function (s, idxS) {
            var kg = Math.max(0, parseFloat(s.kg) || 0);
            var rp = Math.max(0, parseInt(s.reps, 10) || 0);
            vol += kg * rp;
            var e1 = (kg > 0 && rp > 0) ? Math.round(kg * (1 + Math.min(rp, 20) / 30) * 10) / 10 : 0;
            if (e1 > best1rm) best1rm = e1;
            if (kg > topKg || (kg === topKg && rp > topReps)) { topKg = kg; topReps = rp; }
            if (s.rir !== undefined && s.rir !== null && s.rir !== "" && !isNaN(Number(s.rir))) {
              rirSum += Number(s.rir); rirCnt++;
            }
            return { idx: idxS + 1, kg: kg, reps: rp, rir: s.rir != null ? Number(s.rir) : null, type: s.type || "N" };
          });
          var cleanName = String(ex.name || "Übung").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
          return {
            exercise_key: cleanName.toLowerCase(),
            exercise_name: cleanName,
            muscle_group: String(ex.musclePrimary || ex.muscle || "").split("(")[0].trim(),
            studio_id: localStorage.getItem("remk_active_studio_id") || "default",
            sets_done: done.length,
            top_weight_kg: topKg,
            top_reps: topReps,
            avg_rir: rirCnt > 0 ? Math.round((rirSum / rirCnt) * 10) / 10 : null,
            est_1rm_kg: best1rm,
            volume_kg: Math.round(vol * 10) / 10,
            sets: cleanSets
          };
        }).filter(function (x) { return x.sets_done > 0; })
      : (Array.isArray(finRecord && finRecord.exercises) ? finRecord.exercises.map(function (e) {
          var nm = String(e.name || "Übung").trim();
          var kg = Number(e.topKg || 0), rp = parseInt(e.topReps || 0, 10) || 0;
          return {
            exercise_key: nm.toLowerCase(), exercise_name: nm, muscle_group: "",
            studio_id: "default", sets_done: e.doneSets || 0, top_weight_kg: kg, top_reps: rp,
            avg_rir: null, est_1rm_kg: (kg > 0 && rp > 0) ? Math.round(kg * (1 + Math.min(rp, 20) / 30) * 10) / 10 : 0,
            volume_kg: Math.round(kg * rp * (e.doneSets || 1)), sets: []
          };
        }).filter(function (x) { return x.sets_done > 0; }) : []);

    return {
      p_client_session_id: String((finRecord && finRecord.id) || ("wk_" + Date.now())),
      p_session_date: (finRecord && finRecord.date) || todayIso(),
      p_day_title: (finRecord && finRecord.dayTitle) || (curDay && curDay.title) || "Training",
      p_profile_slot: activeProfileSlot(),
      p_plan_id: null,
      p_week_num: parseInt((finRecord && finRecord.weekNum) || localStorage.getItem("remk_active_week") || "1", 10) || 1,
      p_day_index: parseInt((finRecord && finRecord.dayIdx) || 0, 10) || 0,
      p_duration_min: Math.max(1, parseInt((finRecord && finRecord.durationMin) || 35, 10) || 35),
      p_srpe: (finRecord && finRecord.srpe) ? parseInt(finRecord.srpe, 10) : null,
      p_source: "app",
      p_notes: "",
      p_session_json: { prCount: (finRecord && finRecord.prCount) || 0, strXp: (finRecord && finRecord.strXp) || 0 },
      p_exercises: exList
    };
  }

  async function syncWorkoutSessionV2(finRecord, curDay) {
    var payload = buildWorkoutSessionRpcPayload(finRecord, curDay);
    if (!payload.p_exercises.length) return { ok: false, skipped: true };

    // Remember last trained muscle groups for smart Mobility recommendation!
    try {
      var muscles = Array.from(new Set(payload.p_exercises.map(function (e) { return e.muscle_group; }).filter(Boolean)));
      if (muscles.length) localStorage.setItem("remk_v45_last_trained_muscles", JSON.stringify({ date: payload.p_session_date, muscles: muscles }));
    } catch (eM) {}

    if (!isCloudReady()) {
      queuePendingWorkoutSession(payload);
      return { ok: false, queued: true };
    }
    var res = await sbFetch("/rest/v1/rpc/log_workout_session_v2", { method: "POST", body: payload });
    if (!res.ok) {
      queuePendingWorkoutSession(payload);
      return { ok: false, queued: true, error: res.error };
    }
    return { ok: true, data: res.data };
  }

  function queuePendingWorkoutSession(payload) {
    var q = safeJson(localStorage.getItem(K_PENDING_WKS), []);
    if (!Array.isArray(q)) q = [];
    q = q.filter(function (x) { return x && x.p_client_session_id !== payload.p_client_session_id; });
    q.push(payload);
    try { localStorage.setItem(K_PENDING_WKS, JSON.stringify(q.slice(-20))); } catch (e) {}
  }

  async function flushPendingWorkoutSessionsV2() {
    if (!isCloudReady()) return;
    var q = safeJson(localStorage.getItem(K_PENDING_WKS), []);
    if (!Array.isArray(q) || !q.length) return;
    var remaining = [];
    for (var i = 0; i < q.length; i++) {
      var res = await sbFetch("/rest/v1/rpc/log_workout_session_v2", { method: "POST", body: q[i] });
      if (!res.ok) remaining.push(q[i]);
    }
    try { localStorage.setItem(K_PENDING_WKS, JSON.stringify(remaining)); } catch (e) {}
  }

  function buildInline1RmSvg(points) {
    if (!points || points.length < 2) return "";
    var W = 340, H = 128, padX = 28, padY = 16;
    var vals = points.map(function (p) { return Number(p.est_1rm_kg || 0); });
    var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals);
    if (maxV - minV < 2) { minV = Math.max(0, minV - 2); maxV = maxV + 2; }
    var coords = points.map(function (p, i) {
      var x = padX + (i / Math.max(1, points.length - 1)) * (W - padX * 2);
      var y = H - padY - ((Number(p.est_1rm_kg || 0) - minV) / (maxV - minV)) * (H - padY * 2);
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, v: Number(p.est_1rm_kg || 0), d: p.session_date };
    });
    var poly = coords.map(function (c) { return c.x + "," + c.y; }).join(" ");
    var dots = coords.map(function (c) {
      return '<circle cx="' + c.x + '" cy="' + c.y + '" r="3.6" fill="#FF5E00" stroke="#0F172A" stroke-width="1.2"/>';
    }).join("");
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:130px;display:block;">' +
      '<line x1="' + padX + '" y1="' + (H - padY) + '" x2="' + (W - padX) + '" y2="' + (H - padY) + '" stroke="rgba(148,163,184,0.25)" stroke-width="1"/>' +
      '<polyline fill="none" stroke="#FF5E00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="' + poly + '"/>' +
      dots +
      '<text x="' + padX + '" y="12" fill="#94a3b8" font-size="10" font-weight="700">Max: ' + maxV.toFixed(1) + ' kg e1RM</text>' +
      '<text x="' + (W - padX) + '" y="12" text-anchor="end" fill="#94a3b8" font-size="10" font-weight="700">' + points.length + ' Sessions</text>' +
    '</svg>';
  }

  async function openCloudPrHistoryModal(rawExerciseName) {
    var exName = String(rawExerciseName || "").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
    if (!exName) { toast("Bitte zuerst eine Übung öffnen."); return; }
    var exKey = exName.toLowerCase();
    var bd = ensureSportSheet();
    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Krafttraining v2 · EU-Cloud 1RM</div><h3>' + esc(exName) + '</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        '<div style="padding:18px 0;font-size:0.82rem;color:#94a3b8;">Lade 1RM-Verlauf aus Supabase…</div>' +
      '</div>';
    bd.classList.add("open");

    var rows = [];
    if (isCloudReady()) {
      var res = await sbFetch("/rest/v1/rpc/get_exercise_pr_history", {
        method: "POST",
        body: { p_exercise_key: exKey, p_profile_slot: activeProfileSlot(), p_limit: 30 }
      });
      if (res.ok && Array.isArray(res.data)) rows = res.data;
    }

    // Fallback to local workout history if cloud has no rows yet
    if (!rows.length) {
      var locHist = safeJson(localStorage.getItem("remk_v345_workout_history"), []);
      (Array.isArray(locHist) ? locHist : []).forEach(function (wk) {
        (wk && wk.exercises || []).forEach(function (e) {
          if (String(e.name || "").toLowerCase().indexOf(exKey) >= 0 && Number(e.topKg) > 0) {
            var e1 = Math.round(Number(e.topKg) * (1 + Math.min(Number(e.topReps || 1), 20) / 30) * 10) / 10;
            rows.push({ session_date: wk.date, top_weight_kg: Number(e.topKg), top_reps: Number(e.topReps || 0), est_1rm_kg: e1, volume_kg: Math.round(Number(e.topKg) * Number(e.topReps || 1) * Number(e.doneSets || 1)), avg_rir: null });
          }
        });
      });
      rows.sort(function (a, b) { return String(b.session_date || "").localeCompare(String(a.session_date || "")); });
    }

    var chrono = rows.slice().reverse();
    var best1rm = rows.reduce(function (m, r) { return Math.max(m, Number(r.est_1rm_kg || 0)); }, 0);
    var latest = rows[0] || null;
    var trendTxt = "Starte deine erste geloggte Session für die Trend-Analyse.";
    if (chrono.length >= 2) {
      var delta = Number(chrono[chrono.length - 1].est_1rm_kg || 0) - Number(chrono[0].est_1rm_kg || 0);
      trendTxt = delta > 0.5 ? ("Fortschritt: +" + delta.toFixed(1) + " kg e1RM über " + chrono.length + " Einheiten")
        : (delta < -0.5 ? ("Aktuell " + delta.toFixed(1) + " kg unter Startwert — Erholung / Deload prüfen") : "Stabiler Kraftbereich (Plateau-Prüfung aktiv)");
    }

    var listHtml = rows.length
      ? rows.slice(0, 12).map(function (r) {
          return '<div class="v45-log-row">' +
            '<div><strong>' + esc(r.session_date) + '</strong><div class="v45-sub">' + Number(r.top_weight_kg || 0) + ' kg × ' + (r.top_reps || 0) + ' Wdh.' + (r.avg_rir != null ? (' · Ø RIR ' + r.avg_rir) : '') + '</div></div>' +
            '<div style="text-align:right;"><strong style="color:#FF5E00;">' + Number(r.est_1rm_kg || 0).toFixed(1) + ' kg</strong><div class="v45-sub">Vol: ' + Math.round(Number(r.volume_kg || 0)) + ' kg</div></div>' +
          '</div>';
        }).join("")
      : '<div style="padding:14px;text-align:center;font-size:0.8rem;color:#94a3b8;">Noch keine abgeschlossenen Sätze für diese Übung gespeichert. Schließe ein Training ab — es landet automatisch in deiner Cloud-Historie.</div>';

    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Krafttraining v2 · 1RM &amp; PR-Historie</div><h3>' + esc(exName) + '</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        '<div class="v45-kpi-grid">' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Bestes e1RM</div><div class="v45-kpi-val" style="color:#FF5E00;">' + (best1rm > 0 ? best1rm.toFixed(1) + ' kg' : '–') + '</div></div>' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Letzter Top-Satz</div><div class="v45-kpi-val">' + (latest ? (Number(latest.top_weight_kg) + '×' + latest.top_reps) : '–') + '</div></div>' +
        '</div>' +
        '<div style="font-size:0.75rem;color:#94a3b8;margin-bottom:8px;font-weight:700;">' + esc(trendTxt) + '</div>' +
        (chrono.length >= 2 ? '<div class="v45-chart-box">' + buildInline1RmSvg(chrono) + '</div>' : '') +
        '<div class="v45-log-list">' + listHtml + '</div>' +
      '</div>';
  }

  // ==========================================================================
  // B. VEREIN / TSV v2: team_plans (Kader-Push), team_plan_completions & Load-Radar
  // ==========================================================================
  async function resolveMyClubPoolsV2(forceRefresh) {
    if (_cachedClubPools && !forceRefresh) return _cachedClubPools;
    var ctx = getSbCtx();
    if (!ctx.sess || !ctx.sess.user || !ctx.sess.user.id) return [];
    var uid = ctx.sess.user.id;
    var pools = [];
    var seen = {};

    var ownRes = await sbFetch("/rest/v1/license_pools?owner_user_id=eq." + encodeURIComponent(uid) + "&select=id,plan_code,status,owner_user_id");
    if (ownRes.ok && Array.isArray(ownRes.data)) {
      ownRes.data.forEach(function (p) {
        if (!p || !p.id || seen[p.id]) return;
        seen[p.id] = true;
        pools.push({ poolId: p.id, role: "owner", isTrainer: true, planCode: p.plan_code || "club_b2b" });
      });
    }

    var memRes = await sbFetch("/rest/v1/club_pool_members?user_id=eq." + encodeURIComponent(uid) + "&select=pool_id,role");
    if (memRes.ok && Array.isArray(memRes.data)) {
      memRes.data.forEach(function (m) {
        if (!m || !m.pool_id || seen[m.pool_id]) return;
        seen[m.pool_id] = true;
        var rLow = String(m.role || "member").toLowerCase();
        var isTr = rLow === "admin" || rLow === "owner" || rLow === "trainer" || rLow === "coach";
        pools.push({ poolId: m.pool_id, role: rLow, isTrainer: isTr, planCode: "club_b2b" });
      });
    }
    _cachedClubPools = pools;
    return pools;
  }

  function extractAthletikPlanJsonV2() {
    var rb = document.getElementById("result-box");
    if (!rb) return null;
    var cards = Array.from(rb.querySelectorAll(".circuit-card, .speed-drill-card, table.plan-table tbody tr"));
    var stations = cards.slice(0, 24).map(function (el, idx) {
      var titleEl = el.querySelector(".station-title, h4, .exercise-name, strong");
      var nm = (titleEl ? titleEl.innerText : ("Station " + (idx + 1))).replace(/\s+/g, " ").trim();
      var detail = el.innerText.replace(nm, "").replace(/\s+/g, " ").trim().slice(0, 180);
      return { idx: idx + 1, name: nm, detail: detail };
    }).filter(function (s) { return s && s.name; });
    var sport = (document.getElementById("ath_sport_input") && document.getElementById("ath_sport_input").value) || "Fußball";
    var age   = (document.getElementById("ath_age_group") && document.getElementById("ath_age_group").value) || "Erwachsene";
    var h3    = rb.querySelector("h3");
    return {
      schema: "remk_team_plan_v2",
      title: (h3 ? h3.innerText.trim() : ("Team-Athletik (" + sport + ")")).slice(0, 90),
      sport_type: sport,
      age_group: age,
      stations: stations,
      htmlFallback: rb.innerHTML.slice(0, 48000)
    };
  }

  async function openTeamPushModal() {
    if (!isCloudReady()) { toast("Für Kader-Push bitte zuerst in der EU-Cloud anmelden."); return; }
    var pools = await resolveMyClubPoolsV2(true);
    var trainerPool = pools.find(function (p) { return p.isTrainer; });
    if (!trainerPool) {
      toast("Kein Club-/Trainer-Pool aktiv (license_pools / club_pool_members).");
      return;
    }
    var plan = extractAthletikPlanJsonV2();
    var bd = ensureSportSheet();
    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Verein / TSV v2 · 1-Klick-Kader-Push</div><h3>An Kader veröffentlichen</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        '<label class="v45-lbl">Plan-Titel für die Spieler</label>' +
        '<input id="v45_tp_title" class="v45-inp" value="' + esc((plan && plan.title) || "Athletik-Einheit") + '">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">' +
          '<div><label class="v45-lbl">Matchday-Tag</label><select id="v45_tp_md" class="v45-inp">' +
            ["MD-4", "MD-3", "MD-2", "MD-1", "MD", "MD+1", "MD+2", "CAMP", "OFF"].map(function (m) {
              return '<option value="' + m + '" ' + (m === "MD-2" ? "selected" : "") + '>' + m + '</option>';
            }).join("") +
          '</select></div>' +
          '<div><label class="v45-lbl">Sportart</label><input id="v45_tp_sport" class="v45-inp" value="' + esc((plan && plan.sport_type) || "Fußball") + '"></div>' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;font-weight:700;margin:10px 0 14px 0;"><input id="v45_tp_pin" type="checkbox" checked style="width:18px;height:18px;accent-color:#FF5E00;"> Oben im Kader-Radar anpinnen</label>' +
        '<button type="button" class="v34-primary-cta" onclick="window.REMK_SPORT_V2.publishTeamPlanV2(\'' + esc(trainerPool.poolId) + '\')" style="margin-bottom:0;">Jetzt an alle Kader-Handys senden</button>' +
      '</div>';
    bd.classList.add("open");
  }

  async function publishTeamPlanV2(poolId) {
    var ctx = getSbCtx();
    var title = String((document.getElementById("v45_tp_title") || {}).value || "").trim() || "Athletik-Einheit";
    var md    = String((document.getElementById("v45_tp_md") || {}).value || "MD-2");
    var sport = String((document.getElementById("v45_tp_sport") || {}).value || "Fußball").trim();
    var pinned = Boolean((document.getElementById("v45_tp_pin") || {}).checked);
    var plan  = extractAthletikPlanJsonV2() || { schema: "remk_team_plan_v2", title: title, sport_type: sport, stations: [] };
    plan.title = title;
    plan.matchday_tag = md;

    var res = await sbFetch("/rest/v1/team_plans", {
      method: "POST",
      headers: { "Prefer": "return=representation" },
      body: {
        pool_id: poolId,
        created_by: ctx.sess.user.id,
        title: title,
        sport_type: sport,
        age_group: plan.age_group || "Erwachsene",
        matchday_tag: md,
        valid_from: todayIso(),
        is_published: true,
        is_pinned: pinned,
        plan_json: plan
      }
    });
    if (res.ok) {
      closeSportSheet();
      toast("Kader-Plan „" + title + "“ live an die Mannschaft gesendet!");
    } else {
      toast("Kader-Push fehlgeschlagen: " + (res.error || "Keine Trainer-Rechte"));
    }
  }

  async function openTeamHubModal(tabOpt) {
    if (!isCloudReady()) { toast("Für das Kader-Radar bitte in der EU-Cloud anmelden."); return; }
    var pools = await resolveMyClubPoolsV2(true);
    var activePool = pools.find(function (p) { return p.isTrainer; }) || pools[0];
    var bd = ensureSportSheet();
    if (!activePool) {
      bd.innerHTML =
        '<div class="v45-sheet-panel">' +
          '<div class="v390-handle"></div>' +
          '<div class="v45-sheet-head"><div><div class="v45-kicker">Verein / TSV v2</div><h3>Kader-Radar</h3></div><button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
          '<div style="font-size:0.82rem;color:#94a3b8;line-height:1.5;padding:8px 0 14px 0;">Du bist aktuell noch keinem Vereins-Pool zugeordnet. Sobald dein Trainer dich in den Club-Pool aufnimmt (oder du einen Club-Pool besitzt), erscheinen hier alle Kader-Pläne &amp; Belastungs-Rückmeldungen.</div>' +
          '<button type="button" class="v34-btn-soft" style="width:100%;padding:10px;border-radius:12px;font-weight:800;" onclick="window.REMK_SPORT_V2.closeSportSheet()">Schließen</button>' +
        '</div>';
      bd.classList.add("open");
      return;
    }

    _teamHubState.poolId = activePool.poolId;
    _teamHubState.isTrainer = activePool.isTrainer;
    if (tabOpt) _teamHubState.tab = tabOpt;

    var plansRes = await sbFetch("/rest/v1/team_plans?pool_id=eq." + encodeURIComponent(activePool.poolId) + "&order=is_pinned.desc,valid_from.desc,created_at.desc&limit=15");
    _teamHubState.plans = (plansRes.ok && Array.isArray(plansRes.data)) ? plansRes.data : [];

    if (activePool.isTrainer) {
      var sumRes = await sbFetch("/rest/v1/rpc/get_team_load_summary", {
        method: "POST",
        body: { p_pool_id: activePool.poolId, p_days: _teamHubState.days }
      });
      _teamHubState.summary = sumRes.ok ? sumRes.data : null;
    } else {
      _teamHubState.summary = null;
    }
    renderTeamHubSheet();
  }

  function renderTeamHubSheet() {
    var bd = ensureSportSheet();
    var st = _teamHubState;
    var tabsHtml = st.isTrainer
      ? '<div class="v45-seg2">' +
          '<button type="button" class="v45-seg-btn' + (st.tab === "plans" ? " active" : "") + '" onclick="window.REMK_SPORT_V2.openTeamHubModal(\'plans\')">Kader-Pläne (' + st.plans.length + ')</button>' +
          '<button type="button" class="v45-seg-btn' + (st.tab === "load" ? " active" : "") + '" onclick="window.REMK_SPORT_V2.openTeamHubModal(\'load\')">Trainer-Load-Radar</button>' +
        '</div>'
      : '';

    var bodyHtml = "";
    if (st.tab === "load" && st.isTrainer) {
      var sm = st.summary || { squad_size: 0, active_players: 0, completions_count: 0, avg_srpe: 0, avg_session_load: 0, pain_flags: 0 };
      bodyHtml =
        '<div class="v45-kpi-grid">' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Aktive Spieler (' + st.days + 'T)</div><div class="v45-kpi-val">' + (sm.active_players || 0) + ' / ' + (sm.squad_size || 0) + '</div></div>' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Abschlüsse</div><div class="v45-kpi-val" style="color:#10b981;">' + (sm.completions_count || 0) + '</div></div>' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Ø sRPE (1–10)</div><div class="v45-kpi-val" style="color:#38bdf8;">' + (sm.avg_srpe || 0) + '</div></div>' +
          '<div class="v45-kpi"><div class="v45-kpi-lbl">Schmerz-Flags</div><div class="v45-kpi-val" style="color:' + ((sm.pain_flags || 0) > 0 ? '#EF4444' : '#10b981') + ';">' + (sm.pain_flags || 0) + '</div></div>' +
        '</div>' +
        '<div style="font-size:0.75rem;color:#94a3b8;margin:4px 0 10px 0;">Ø Session-Load: <strong>' + (sm.avg_session_load || 0) + ' AU</strong> (sRPE × Minuten)</div>';
    } else {
      bodyHtml = st.plans.length
        ? st.plans.map(function (tp, idx) {
            var stCount = (tp.plan_json && Array.isArray(tp.plan_json.stations)) ? tp.plan_json.stations.length : 0;
            return '<div class="v45-plan-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                '<span class="v45-pill-orange">' + esc(tp.matchday_tag || "MD") + '</span>' +
                '<span style="font-size:0.7rem;color:#94a3b8;font-weight:700;">' + esc(tp.valid_from || "") + ' · ' + esc(tp.sport_type || "") + '</span>' +
              '</div>' +
              '<div style="font-size:0.92rem;font-weight:900;margin-bottom:4px;">' + esc(tp.title) + '</div>' +
              '<div style="font-size:0.73rem;color:#94a3b8;margin-bottom:8px;">' + (stCount ? (stCount + ' Stationen / Blöcke') : 'Veröffentlichter Kader-Plan') + '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
                '<button type="button" class="v45-act-sec" onclick="window.REMK_SPORT_V2.loadTeamPlanIntoView(' + idx + ')">Plan öffnen</button>' +
                '<button type="button" class="v45-act-main is-done" onclick="window.REMK_SPORT_V2.openTeamCompleteModal(\'' + esc(tp.id) + '\',\'' + esc(tp.pool_id) + '\',\'' + esc(tp.title).replace(/&#39;/g, "") + '\')">✓ sRPE melden</button>' +
              '</div>' +
            '</div>';
          }).join("")
        : '<div style="padding:14px;text-align:center;font-size:0.8rem;color:#94a3b8;">Noch keine Kader-Pläne veröffentlicht. Erstelle einen Athletik-Plan und tippe oben auf „Kader-Push“.</div>';
    }

    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Verein / TSV v2 · Live-Kader</div><h3>Kader-Radar</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        tabsHtml +
        '<div style="max-height:60vh;overflow-y:auto;">' + bodyHtml + '</div>' +
      '</div>';
    bd.classList.add("open");
  }

  function loadTeamPlanIntoView(idx) {
    var tp = _teamHubState.plans[idx];
    if (!tp || !tp.plan_json) return;
    var rb = document.getElementById("result-box");
    if (!rb) return;
    closeSportSheet();
    if (tp.plan_json.htmlFallback) {
      rb.innerHTML = tp.plan_json.htmlFallback;
      if (typeof window.injectSpecialStudioResultBarV4464 === "function") window.injectSpecialStudioResultBarV4464("athletik_verein");
      if (typeof window.renderProAthletikFocusPlayer === "function") setTimeout(window.renderProAthletikFocusPlayer, 60);
    }
    toast("Kader-Plan geladen: " + tp.title);
  }

  function openTeamCompleteModal(planId, poolId, title) {
    var bd = ensureSportSheet();
    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Spieler-Rückmeldung an Trainer</div><h3>' + esc(title) + '</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<div><label class="v45-lbl">Dauer (Min.)</label><input id="v45_tc_dur" type="number" min="5" max="240" value="35" class="v45-inp"></div>' +
          '<div><label class="v45-lbl">Anstrengung sRPE (1–10)</label><input id="v45_tc_srpe" type="number" min="1" max="10" value="7" class="v45-inp"></div>' +
        '</div>' +
        '<div style="margin-top:8px;"><label class="v45-lbl">Müdigkeit (1 = frisch, 5 = sehr müde)</label><input id="v45_tc_fat" type="number" min="1" max="5" value="2" class="v45-inp"></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;font-weight:700;margin:10px 0;"><input id="v45_tc_pain" type="checkbox" style="width:18px;height:18px;accent-color:#EF4444;"> Schmerz / Zwicken an Trainer melden</label>' +
        '<input id="v45_tc_note" class="v45-inp" placeholder="Kurze Notiz (optional, z. B. Oberschenkel schwer)" style="margin-bottom:12px;">' +
        '<button type="button" class="v34-primary-cta" onclick="window.REMK_SPORT_V2.submitTeamCompletionV2(\'' + esc(planId) + '\',\'' + esc(poolId) + '\')" style="margin-bottom:0;">✓ Abschluss &amp; sRPE senden</button>' +
      '</div>';
    bd.classList.add("open");
  }

  async function submitTeamCompletionV2(planId, poolId) {
    var ctx = getSbCtx();
    var dur  = Math.max(5, Math.min(240, parseInt((document.getElementById("v45_tc_dur") || {}).value || "35", 10) || 35));
    var srpe = Math.max(1, Math.min(10, parseInt((document.getElementById("v45_tc_srpe") || {}).value || "7", 10) || 7));
    var fat  = Math.max(1, Math.min(5, parseInt((document.getElementById("v45_tc_fat") || {}).value || "2", 10) || 2));
    var pain = Boolean((document.getElementById("v45_tc_pain") || {}).checked);
    var note = String((document.getElementById("v45_tc_note") || {}).value || "").trim().slice(0, 200);

    var res = await sbFetch("/rest/v1/team_plan_completions?on_conflict=team_plan_id,user_id,completed_date", {
      method: "POST",
      headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
      body: {
        team_plan_id: planId,
        pool_id: poolId,
        user_id: ctx.sess.user.id,
        completed_date: todayIso(),
        duration_min: dur,
        srpe: srpe,
        fatigue_score: fat,
        has_pain_flag: pain,
        player_note: note,
        completed_at: new Date().toISOString()
      }
    });
    if (res.ok) {
      closeSportSheet();
      toast("Rückmeldung (sRPE " + srpe + ") an Trainer gesendet!");
    } else {
      toast("Speichern fehlgeschlagen: " + (res.error || "Offline"));
    }
  }

  // ==========================================================================
  // C. YOGA, MOBILITY & GRUPPEN-KURSE v2 (mobility_plans, mobility_completions, group_courses)
  // ==========================================================================
  function extractMobilityPlanJsonV2() {
    var rb = document.getElementById("result-box");
    var tables = rb ? Array.from(rb.querySelectorAll("table.plan-table")) : [];
    var sTables = tables.filter(function (t) { return !!t.querySelector("tr[data-stretch-id]"); });
    if (!sTables.length) return null;

    var flows = sTables.map(function (tbl, idx) {
      var prev = tbl.previousElementSibling;
      var title = (prev && prev.innerText) ? prev.innerText.trim() : ("Flow " + (idx + 1));
      var zones = {};
      var exercises = Array.from(tbl.querySelectorAll("tbody tr[data-stretch-id]")).map(function (tr) {
        var nm = (tr.querySelector(".exercise-name") && tr.querySelector(".exercise-name").innerText.trim()) || "Dehnübung";
        var z  = (tr.querySelector(".muscle-badge") && tr.querySelector(".muscle-badge").innerText.replace(/🎯\s*Zielbereich:\s*/i, "").trim()) || "Mobility";
        zones[z] = true;
        return { id: tr.getAttribute("data-stretch-id") || "", name: nm, zone: z, duration: (tr.children[1] && tr.children[1].innerText.trim()) || "2x 45 Sek." };
      });
      return { flowIndex: idx, title: title, targetZones: Object.keys(zones), exercises: exercises };
    });

    return {
      schema: "remk_mobility_plan_v2",
      updatedAt: new Date().toISOString(),
      focus_mode: (document.getElementById("stretch_mode_type") && document.getElementById("stretch_mode_type").value) || "sync_kraft",
      body_focus: (document.getElementById("stretch_body_focus") && document.getElementById("stretch_body_focus").value) || "fullbody",
      duration_min: parseInt((document.getElementById("stretch_duration") && document.getElementById("stretch_duration").value) || "20", 10) || 20,
      flows: flows
    };
  }

  function saveAndSyncMobilityPlanV2(delayMs) {
    var plan = extractMobilityPlanJsonV2();
    if (!plan || !plan.flows.length) return null;
    try { localStorage.setItem(K_MOB_PLAN_V2, JSON.stringify(plan)); } catch (e) {}

    clearTimeout(_mobPlanTimer);
    _mobPlanTimer = setTimeout(async function () {
      var ctx = getSbCtx();
      if (!ctx.sess || !ctx.sess.user || !ctx.sess.user.id) return;
      await sbFetch("/rest/v1/mobility_plans?on_conflict=user_id,profile_slot", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
        body: {
          user_id: ctx.sess.user.id,
          profile_slot: activeProfileSlot(),
          title: "Mobility & Sports-Yoga (" + plan.flows.length + " Flows)",
          focus_mode: plan.focus_mode,
          body_focus: plan.body_focus,
          duration_min: plan.duration_min,
          plan_json: plan,
          updated_at: new Date().toISOString()
        }
      });
    }, delayMs || 800);
    return plan;
  }

  function openMobilityCompleteModal() {
    var plan = extractMobilityPlanJsonV2() || safeJson(localStorage.getItem(K_MOB_PLAN_V2), null);
    var flowIdx = parseInt(window.activeStretchSessionIdx || "0", 10) || 0;
    var activeFlow = (plan && plan.flows && plan.flows[flowIdx]) ? plan.flows[flowIdx] : { title: "Mobility-Flow", targetZones: ["Ganzkörper"] };
    var lastMusc = safeJson(localStorage.getItem("remk_v45_last_trained_muscles"), null);
    var hintHtml = (lastMusc && Array.isArray(lastMusc.muscles) && lastMusc.muscles.length)
      ? '<div style="font-size:0.74rem;padding:8px 10px;border-radius:11px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);margin-bottom:10px;">Regenerations-Tipp nach deinem letzten Krafttraining (' + esc(lastMusc.date) + '): <strong>' + esc(lastMusc.muscles.slice(0, 3).join(", ")) + '</strong></div>'
      : '';

    var bd = ensureSportSheet();
    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Yoga &amp; Mobility v2</div><h3>Flow abschließen</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        hintHtml +
        '<div style="font-size:0.9rem;font-weight:900;margin-bottom:8px;">' + esc(activeFlow.title) + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
          '<div><label class="v45-lbl">Dauer (Min.)</label><input id="v45_mc_dur" type="number" min="5" max="90" value="' + ((plan && plan.duration_min) || 20) + '" class="v45-inp"></div>' +
          '<div><label class="v45-lbl">Körpergefühl (1–5)</label><select id="v45_mc_feel" class="v45-inp">' +
            '<option value="5" selected>5 – Sehr locker</option><option value="4">4 – Deutlich besser</option><option value="3">3 – Okay</option><option value="2">2 – Noch steif</option><option value="1">1 – Sehr verspannt</option>' +
          '</select></div>' +
        '</div>' +
        '<button type="button" class="v34-primary-cta" onclick="window.REMK_SPORT_V2.submitMobilityCompletionV2()" style="margin-bottom:0;">✓ Flow speichern &amp; synchronisieren</button>' +
      '</div>';
    bd.classList.add("open");
  }

  async function submitMobilityCompletionV2() {
    var plan = extractMobilityPlanJsonV2() || safeJson(localStorage.getItem(K_MOB_PLAN_V2), null);
    var flowIdx = parseInt(window.activeStretchSessionIdx || "0", 10) || 0;
    var activeFlow = (plan && plan.flows && plan.flows[flowIdx]) ? plan.flows[flowIdx] : { title: "Mobility-Flow", targetZones: ["Ganzkörper"] };
    var dur  = Math.max(5, Math.min(90, parseInt((document.getElementById("v45_mc_dur") || {}).value || "20", 10) || 20));
    var feel = Math.max(1, Math.min(5, parseInt((document.getElementById("v45_mc_feel") || {}).value || "5", 10) || 5));

    var rec = {
      completed_date: todayIso(),
      flow_index: flowIdx,
      flow_title: activeFlow.title || "Mobility-Flow",
      target_zones: activeFlow.targetZones || [],
      duration_min: dur,
      feel_score: feel
    };
    var log = safeJson(localStorage.getItem(K_MOB_LOG_V2), []);
    if (!Array.isArray(log)) log = [];
    log.unshift(rec);
    try { localStorage.setItem(K_MOB_LOG_V2, JSON.stringify(log.slice(0, 60))); } catch (e) {}

    if (isCloudReady()) {
      var ctx = getSbCtx();
      await sbFetch("/rest/v1/mobility_completions", {
        method: "POST",
        headers: { "Prefer": "return=minimal" },
        body: Object.assign({ user_id: ctx.sess.user.id, profile_slot: activeProfileSlot() }, rec)
      });
    }
    closeSportSheet();
    toast("Mobility-Flow gespeichert (" + dur + " Min. · Gefühl " + feel + "/5)!");
  }

  // Gruppen-Kurs-Bibliothek (public.group_courses)
  async function saveCurrentCourseToCloudV2() {
    var course = (window.REMK_COURSE_CLUB && typeof window.REMK_COURSE_CLUB.getGeneratedCourse === "function")
      ? window.REMK_COURSE_CLUB.getGeneratedCourse() : null;
    if (!course) { toast("Bitte zuerst einen Gruppen-Kurs generieren."); return; }

    var pools = isCloudReady() ? await resolveMyClubPoolsV2(false) : [];
    var trainerPool = pools.find(function (p) { return p.isTrainer; });

    var item = {
      id: "gc_" + Date.now(),
      title: String(course.title || "Gruppen-Kurs") + " (" + (course.matchday || "Std") + ")",
      course_type: "zirkel",
      age_group: course.ageGroup || "all",
      duration_min: course.durationMin || 45,
      timer_config_json: { warmupMin: course.warmupMin, mainMin: course.mainMin, finisherMin: course.finisherMin, cooldownMin: course.cooldownMin, workSec: course.workSec, restSec: course.restSec, rounds: course.rounds, matchday: course.matchday },
      stations_json: Array.isArray(course.stations) ? course.stations : [],
      is_shared_in_pool: Boolean(trainerPool),
      updated_at: new Date().toISOString()
    };

    var loc = safeJson(localStorage.getItem(K_COURSES_V2), []);
    if (!Array.isArray(loc)) loc = [];
    loc.unshift(item);
    try { localStorage.setItem(K_COURSES_V2, JSON.stringify(loc.slice(0, 30))); } catch (e) {}

    if (isCloudReady()) {
      var ctx = getSbCtx();
      var res = await sbFetch("/rest/v1/group_courses", {
        method: "POST",
        headers: { "Prefer": "return=representation" },
        body: {
          owner_user_id: ctx.sess.user.id,
          pool_id: trainerPool ? trainerPool.poolId : null,
          title: item.title,
          course_type: item.course_type,
          age_group: item.age_group,
          duration_min: item.duration_min,
          timer_config_json: item.timer_config_json,
          stations_json: item.stations_json,
          is_shared_in_pool: item.is_shared_in_pool
        }
      });
      if (res.ok) {
        toast("Kurs in EU-Cloud-Bibliothek gespeichert" + (trainerPool ? " (im Trainer-Pool geteilt)!" : "!"));
        return;
      }
    }
    toast("Kurs lokal in deiner Kurs-Bibliothek gespeichert!");
  }

  async function openGroupCoursesLibraryModal() {
    var list = safeJson(localStorage.getItem(K_COURSES_V2), []);
    if (!Array.isArray(list)) list = [];

    if (isCloudReady()) {
      var res = await sbFetch("/rest/v1/group_courses?order=updated_at.desc&limit=30");
      if (res.ok && Array.isArray(res.data) && res.data.length) {
        list = res.data;
        try { localStorage.setItem(K_COURSES_V2, JSON.stringify(list.slice(0, 30))); } catch (e) {}
      }
    }
    window.__v45GroupCoursesPool = list;

    var rowsHtml = list.length
      ? list.map(function (c, i) {
          var tc = c.timer_config_json || {};
          var stLen = Array.isArray(c.stations_json) ? c.stations_json.length : 0;
          return '<div class="v45-plan-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
              '<strong style="font-size:0.9rem;">' + esc(c.title) + '</strong>' +
              '<span class="v45-pill-orange">' + (c.duration_min || 45) + ' Min.</span>' +
            '</div>' +
            '<div style="font-size:0.73rem;color:#94a3b8;margin-bottom:8px;">' + stLen + ' Stationen · ' + (tc.rounds || 3) + '× ' + (tc.workSec || 40) + 's/' + (tc.restSec || 20) + 's' + (c.is_shared_in_pool ? ' · Im Verein geteilt' : '') + '</div>' +
            '<button type="button" class="v45-act-main is-done" style="width:100%;" onclick="window.REMK_SPORT_V2.loadSavedGroupCourse(' + i + ')">Kurs &amp; Live-Timer laden</button>' +
          '</div>';
        }).join("")
      : '<div style="padding:14px;text-align:center;font-size:0.8rem;color:#94a3b8;">Noch keine gespeicherten Kurse. Tippe im Kursgenerator auf „In Bibliothek speichern“.</div>';

    var bd = ensureSportSheet();
    bd.innerHTML =
      '<div class="v45-sheet-panel">' +
        '<div class="v390-handle"></div>' +
        '<div class="v45-sheet-head"><div><div class="v45-kicker">Gruppen-Kurse v2 · EU-Bibliothek</div><h3>Gespeicherte Kurse (' + list.length + ')</h3></div>' +
        '<button type="button" class="v45-close-x" onclick="window.REMK_SPORT_V2.closeSportSheet()">✕</button></div>' +
        '<div style="max-height:60vh;overflow-y:auto;">' + rowsHtml + '</div>' +
      '</div>';
    bd.classList.add("open");
  }

  function loadSavedGroupCourse(idx) {
    var list = window.__v45GroupCoursesPool || [];
    var c = list[idx];
    if (!c) return;
    closeSportSheet();
    if (window.REMK_COURSE_CLUB && typeof window.REMK_COURSE_CLUB.applySavedCourseObj === "function") {
      window.REMK_COURSE_CLUB.applySavedCourseObj(c);
      toast("Kurs geladen: " + c.title);
    }
  }

  // ==========================================================================
  // D. HOOKS IN GENERATORS & RESULT BARS (NULL-REGRESSION)
  // ==========================================================================
  function installPhase2Hooks() {
    if (typeof window.generateMasterPlan === "function" && !window.__remkV45TrainPlanHooked) {
      window.__remkV45TrainPlanHooked = true;
      var origGenT = window.generateMasterPlan;
      window.generateMasterPlan = function () {
        var r = origGenT.apply(this, arguments);
        setTimeout(function () { saveAndSyncTrainingPlanV2(700); }, 320);
        return r;
      };
    }

    if (typeof window.generateStretchingPlan === "function" && !window.__remkV45MobHooked) {
      window.__remkV45MobHooked = true;
      var origMob = window.generateStretchingPlan;
      window.generateStretchingPlan = function () {
        var r = origMob.apply(this, arguments);
        setTimeout(function () { saveAndSyncMobilityPlanV2(700); }, 300);
        return r;
      };
    }

    // Enhance Special Studio Result Bars (Verein -> Kader-Push & Kader-Radar; Mobility -> Flow abschließen)
    if (typeof window.injectSpecialStudioResultBarV4464 === "function" && !window.__remkV45SpecBarHooked) {
      window.__remkV45SpecBarHooked = true;
      var origSpecBar = window.injectSpecialStudioResultBarV4464;
      window.injectSpecialStudioResultBarV4464 = function (mode) {
        var r = origSpecBar.apply(this, arguments);
        try {
          var bar = document.getElementById("r360-spec-result-bar-v4464");
          var btns = bar && bar.querySelector(".r360-spec-result-btns");
          if (btns && !btns.querySelector("[data-v45-spec-act]")) {
            if (mode === "athletik_verein") {
              var bPush = document.createElement("button");
              bPush.type = "button"; bPush.className = "r360-spec-mini-btn";
              bPush.setAttribute("data-v45-spec-act", "push");
              bPush.textContent = "Kader-Push";
              bPush.onclick = function () { openTeamPushModal(); };
              var bRad = document.createElement("button");
              bRad.type = "button"; bRad.className = "r360-spec-mini-btn";
              bRad.setAttribute("data-v45-spec-act", "radar");
              bRad.textContent = "Kader-Radar";
              bRad.onclick = function () { openTeamHubModal("plans"); };
              btns.insertBefore(bRad, btns.firstChild);
              btns.insertBefore(bPush, btns.firstChild);
            } else {
              var bMob = document.createElement("button");
              bMob.type = "button"; bMob.className = "r360-spec-mini-btn";
              bMob.setAttribute("data-v45-spec-act", "mob");
              bMob.textContent = "✓ Flow loggen";
              bMob.onclick = function () { openMobilityCompleteModal(); };
              btns.insertBefore(bMob, btns.firstChild);
            }
          }
        } catch (eBar) {}
        return r;
      };
    }

    // Flush offline queued workout sessions quietly on startup
    setTimeout(function () { flushPendingWorkoutSessionsV2().catch(function () {}); }, 2600);
  }

  window.REMK_SPORT_V2 = {
    version: "45.0.1",
    closeSportSheet: closeSportSheet,
    extractCanonicalTrainingPlanV2: extractCanonicalTrainingPlanV2,
    saveAndSyncTrainingPlanV2: saveAndSyncTrainingPlanV2,
    syncWorkoutSessionV2: syncWorkoutSessionV2,
    flushPendingWorkoutSessionsV2: flushPendingWorkoutSessionsV2,
    openCloudPrHistoryModal: openCloudPrHistoryModal,
    resolveMyClubPoolsV2: resolveMyClubPoolsV2,
    openTeamPushModal: openTeamPushModal,
    publishTeamPlanV2: publishTeamPlanV2,
    openTeamHubModal: openTeamHubModal,
    loadTeamPlanIntoView: loadTeamPlanIntoView,
    openTeamCompleteModal: openTeamCompleteModal,
    submitTeamCompletionV2: submitTeamCompletionV2,
    saveAndSyncMobilityPlanV2: saveAndSyncMobilityPlanV2,
    openMobilityCompleteModal: openMobilityCompleteModal,
    submitMobilityCompletionV2: submitMobilityCompletionV2,
    saveCurrentCourseToCloudV2: saveCurrentCourseToCloudV2,
    openGroupCoursesLibraryModal: openGroupCoursesLibraryModal,
    loadSavedGroupCourse: loadSavedGroupCourse
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installPhase2Hooks);
  } else {
    installPhase2Hooks();
  }
})();
