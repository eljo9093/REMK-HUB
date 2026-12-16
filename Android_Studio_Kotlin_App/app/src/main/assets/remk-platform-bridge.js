/* ============================================================================
   RE:MK v44.1 — Unified Platform Bridge (Android Kotlin + RevenueCat | iOS WKWebView | Web PWA)
   Kapselt Android/iOS-SDKs hinter 12 plattformneutralen Kern-APIs inkl. Async-Promise-Bridge.
   ============================================================================ */
(function (global) {
  "use strict";

  var _pendingBilling = {};
  var _reqSeq = 0;

  function getAndroid() {
    return (global.RemkAndroidBridge && typeof global.RemkAndroidBridge === "object") ? global.RemkAndroidBridge : null;
  }

  function getIosHandler() {
    return (global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.remkIos)
      ? global.webkit.messageHandlers.remkIos : null;
  }

  function getCapacitor() {
    return (global.Capacitor && typeof global.Capacitor.isNativePlatform === "function" && global.Capacitor.isNativePlatform())
      ? global.Capacitor : null;
  }

  function getPlatform() {
    if (getAndroid()) return "android";
    if (getIosHandler()) return "ios";
    var cap = getCapacitor();
    if (cap && typeof cap.getPlatform === "function") return cap.getPlatform();
    if (/iPad|iPhone|iPod/.test(navigator.userAgent || "")) return "ios_web";
    return "web";
  }

  function isNativeApp() {
    var p = getPlatform();
    return p === "android" || p === "ios";
  }

  function safeParse(str, fb) {
    try { return str ? JSON.parse(str) : fb; } catch (e) { return fb; }
  }

  function createNativePromise(invokeFn, fallbackObj, timeoutMs) {
    return new Promise(function (resolve) {
      var reqId = "rc_" + (++_reqSeq) + "_" + Date.now();
      var timer = setTimeout(function () {
        if (_pendingBilling[reqId]) {
          delete _pendingBilling[reqId];
          resolve(Object.assign({ ok: false, timeout: true, message: "Zeitüberschreitung beim Store-Abruf" }, fallbackObj || {}));
        }
      }, timeoutMs || 45000);
      _pendingBilling[reqId] = function (payload) {
        clearTimeout(timer);
        resolve(payload);
      };
      try {
        var syncRet = invokeFn(reqId);
        if (syncRet && typeof syncRet === "string") {
          var parsed = safeParse(syncRet, null);
          if (parsed && !parsed.pending && _pendingBilling[reqId]) {
            var fn = _pendingBilling[reqId];
            delete _pendingBilling[reqId];
            fn(parsed);
          }
        }
      } catch (e) {
        clearTimeout(timer);
        delete _pendingBilling[reqId];
        resolve(Object.assign({ ok: false, message: String(e && e.message || e) }, fallbackObj || {}));
      }
    });
  }

  function _resolveNativeBilling(reqId, payloadStr) {
    var fn = _pendingBilling[reqId];
    if (!fn) return;
    delete _pendingBilling[reqId];
    var parsed = (typeof payloadStr === "string") ? safeParse(payloadStr, { ok: false }) : payloadStr;
    fn(parsed || { ok: false });
  }

  // ---- 1. BILLING / REVENUECAT BRIDGE ----
  function billingGetStatus() {
    var a = getAndroid();
    if (a && typeof a.billingGetStatusNative === "function") {
      return safeParse(a.billingGetStatusNative(), { ok: true, sdk: "revenuecat", configured: false });
    }
    return { ok: true, sdk: getPlatform(), configured: false };
  }

  function billingIdentify(supabaseUserId) {
    var uid = String(supabaseUserId || "").trim();
    if (!uid) return { ok: false };
    var a = getAndroid();
    if (a && typeof a.billingIdentifyNative === "function") {
      try { return safeParse(a.billingIdentifyNative(uid), { ok: true }); } catch (e) {}
    }
    var ios = getIosHandler();
    if (ios) {
      try { ios.postMessage({ action: "billingIdentify", userId: uid }); return { ok: true, async: true }; } catch (e) {}
    }
    return { ok: true, mode: "web_entitlements", userId: uid };
  }

  var FALLBACK_PACKAGES = [
    { id: "remk_pro_family_monthly", period: "monthly", priceString: "4,99 €", trialDays: 14, entitlement: "pro_family" },
    { id: "remk_pro_family_yearly", period: "yearly", priceString: "44,90 €", trialDays: 14, savingsLabel: "25 % sparen", entitlement: "pro_family" }
  ];

  async function billingGetOfferings() {
    var a = getAndroid();
    if (a && typeof a.billingGetOfferingsNative === "function") {
      var res = await createNativePromise(function (reqId) {
        return a.billingGetOfferingsNative(reqId);
      }, { ok: false, packages: FALLBACK_PACKAGES }, 12000);
      if (res && res.ok && Array.isArray(res.packages) && res.packages.length) return res;
    }
    return { ok: true, configured: false, source: "catalog_fallback", packages: FALLBACK_PACKAGES };
  }

  async function billingPurchase(packageId) {
    var pkg = String(packageId || "remk_pro_family_yearly");
    var a = getAndroid();
    if (a && typeof a.billingPurchasePackageNative === "function") {
      return await createNativePromise(function (reqId) {
        return a.billingPurchasePackageNative(pkg, reqId);
      }, { ok: false, packageId: pkg }, 90000);
    }
    var ios = getIosHandler();
    if (ios) {
      return await createNativePromise(function (reqId) {
        ios.postMessage({ action: "billingPurchase", packageId: pkg, reqId: reqId });
        return null;
      }, { ok: false, platform: "ios" }, 90000);
    }
    return {
      ok: false,
      storePending: true,
      platform: getPlatform(),
      packageId: pkg,
      message: "In-App-Kauf läuft in der Android-/iOS-App über Google Play / App Store. Unter System & Backup kannst du Free, Pro und Club lokal testen."
    };
  }

  async function billingRestore() {
    var a = getAndroid();
    if (a && typeof a.billingRestorePurchasesNative === "function") {
      return await createNativePromise(function (reqId) {
        return a.billingRestorePurchasesNative(reqId);
      }, { ok: true, mode: "cloud_sync" }, 20000);
    }
    var ios = getIosHandler();
    if (ios) {
      return await createNativePromise(function (reqId) {
        ios.postMessage({ action: "billingRestore", reqId: reqId });
        return null;
      }, { ok: true, mode: "cloud_sync" }, 20000);
    }
    return { ok: true, mode: "cloud_sync" };
  }

  function openManageSubscription() {
    var p = getPlatform();
    var url = (p === "ios" || p === "ios_web")
      ? "https://apps.apple.com/account/subscriptions"
      : "https://play.google.com/store/account/subscriptions";
    try { window.open(url, "_blank", "noopener"); } catch (e) {}
    return url;
  }

  // ---- 2. CALENDAR BRIDGE ----
  function hasCalendarPermission() {
    var a = getAndroid();
    if (a && typeof a.hasCalendarPermission === "function") return !!a.hasCalendarPermission();
    return false;
  }

  function requestCalendarPermission() {
    var a = getAndroid();
    if (a && typeof a.requestCalendarPermission === "function") { a.requestCalendarPermission(); return true; }
    var ios = getIosHandler();
    if (ios) { ios.postMessage({ action: "requestCalendarPermission" }); return true; }
    return false;
  }

  function listDeviceCalendars() {
    var a = getAndroid();
    if (a && typeof a.listDeviceCalendarsNative === "function") {
      return safeParse(a.listDeviceCalendarsNative(), { ok: false, calendars: [] });
    }
    return { ok: false, calendars: [] };
  }

  // ---- 3. HEALTH, PUSH, HAPTICS & TTS ----
  function getHealthStatus() {
    var a = getAndroid();
    if (a && typeof a.getHealthConnectStatus === "function") return safeParse(a.getHealthConnectStatus(), { ok: false });
    return { ok: false, platform: getPlatform() };
  }

  function getPushToken() {
    var a = getAndroid();
    if (a && typeof a.getFcmToken === "function") return String(a.getFcmToken() || "");
    return "";
  }

  function haptic(kind) {
    var a = getAndroid();
    if (a && typeof a.triggerHapticFeedback === "function") { try { a.triggerHapticFeedback(kind || "light"); return true; } catch (e) {} }
    var ios = getIosHandler();
    if (ios) { try { ios.postMessage({ action: "haptic", kind: kind || "light" }); return true; } catch (e) {} }
    if (navigator.vibrate) { try { navigator.vibrate(12); return true; } catch (e) {} }
    return false;
  }

  function speak(text) {
    var t = String(text || "").trim();
    if (!t) return false;
    var a = getAndroid();
    if (a && typeof a.speakStudyText === "function") { try { a.speakStudyText(t); return true; } catch (e) {} }
    var ios = getIosHandler();
    if (ios) { try { ios.postMessage({ action: "speak", text: t }); return true; } catch (e) {} }
    if (global.speechSynthesis) {
      try {
        global.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(t);
        u.lang = "de-DE";
        global.speechSynthesis.speak(u);
        return true;
      } catch (e) {}
    }
    return false;
  }

  global.REMK_NATIVE = {
    getPlatform: getPlatform,
    isNativeApp: isNativeApp,
    _resolveNativeBilling: _resolveNativeBilling,
    billingGetStatus: billingGetStatus,
    billingIdentify: billingIdentify,
    billingGetOfferings: billingGetOfferings,
    billingPurchase: billingPurchase,
    billingRestore: billingRestore,
    openManageSubscription: openManageSubscription,
    hasCalendarPermission: hasCalendarPermission,
    requestCalendarPermission: requestCalendarPermission,
    listDeviceCalendars: listDeviceCalendars,
    getHealthStatus: getHealthStatus,
    getPushToken: getPushToken,
    haptic: haptic,
    speak: speak
  };
})(window);
