/* ============================================================================
   RE:MK Modularsystem v3.2 — DataBridge, Feature Flags, German Labels & Icons
   ============================================================================ */
(function (global) {
  "use strict";

  var STORAGE_KEY = "remk_touch_cafm_v3_state";
  var SB_SESSION_KEY = "remk_sb_session_v1";
  var DEFAULT_SUPABASE_URL = "https://ppbdltveyvxvpcqtymid.supabase.co";
  var DEFAULT_SUPABASE_KEY = "sb_publishable_mAPmSPukh1KXVe6bsZbJ_g_c16GEREi";
  var _cloudPushTimer = null;
  var _cloudPushBusy = false;
  var PHOTO_DB_NAME = "remk_touch_cafm_media_v3";
  var PHOTO_STORE = "media";

  var ICONS = {
    hub: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    plus: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
    home: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>',
    pulse: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    help: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    scan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>',
    bulb: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.74V17h8v-2.26A7 7 0 0 0 12 2z"/></svg>',
    book: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    users: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    repeat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    trophy: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>',
    star: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    palette: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
    target: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    box: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    tag: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    wrench: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    gear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    check: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    cart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 8H6"/></svg>',
    haus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
    euro: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M5 10h9M5 14h9"/></svg>',
    photo: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/></svg>',
    bolt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
    person: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>',
    key: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.8 12.2L21 2m-3 3l3 3m-5-1l2 2"/></svg>',
    spark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/></svg>',
    alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4m0 4h.01"/></svg>',
    phone: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.574 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    qr: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg>',
    dumbbell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>',
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    chev: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>'
  };

  // 100 % saubere deutsche Labels für alle internen Keys
  var LABELS = {
    prio: { urgent: "Sofort", high: "Hoch", normal: "Normal", low: "Niedrig" },
    vis: { private: "Privat", parents: "Nur Eltern", family: "Familie", extended: "Großfamilie" },
    rec: { once: "Einmalig", daily: "Täglich", weekly: "Wöchentlich", monthly: "Monatlich", yearly: "Jährlich", custom: "Serie" },
    role: { admin: "Admin", parent: "Eltern", child: "Kind", grandparent: "Großeltern" },
    nodeType: { area: "Standort / Wohnung", room: "Raum / Bereich", device: "Gerät / Bauteil" }
  };

  function labelOf(group, key) {
    return (LABELS[group] && LABELS[group][key]) || key || "";
  }

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function formatLocalDateObj(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function todayIso(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return formatLocalDateObj(d);
  }
  function isoToLocalDate(isoStr) {
    var s = String(isoStr || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var ts = Date.parse(s);
    if (!isNaN(ts)) return formatLocalDateObj(new Date(ts));
    return s.slice(0, 10);
  }
  function isoToLocalTime(isoStr) {
    var s = String(isoStr || "").trim();
    if (!s) return "";
    var ts = Date.parse(s);
    if (!isNaN(ts)) {
      var d = new Date(ts);
      return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }
    return s.slice(11, 16);
  }
  function nowIso() { return new Date().toISOString(); }
  function uid(prefix) { return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function buildDemoState() {
    return {
      version: "41.5.0",
      theme: "light",
      activeUserId: "u_papa",
      hubViewMode: "myarea",
      orbEnabled: false,
      workspaceMode: "family",
      startPages: {},
      // Echte Modul-Schalter (Feature Flags: ausgeschaltete Module verschwinden überall!)
      modulesEnabled: {
        objekte: true,
        zaehler: true,
        finanzen: true,
        verleih: true,
        rundgaenge: true,
        bilder: true,
        remk360: true,
        remkStudy: true,
        personen: true
      },
      syncConfig: {
        provider: "supabase",
        supabaseUrl: DEFAULT_SUPABASE_URL,
        supabaseKey: DEFAULT_SUPABASE_KEY,
        householdId: "",
        householdName: "",
        inviteCode: "",
        inviteCodes: { parent: "", child: "", grandparent: "" },
        householdsList: [],
        licenseActive: false,
        licensePool: null,
        cloudRole: "",
        apiUrl: "",
        householdCode: "FAM-REMK-01",
        pin: "",
        syncShoppingWith360: true,
        remk360LiveUrl: "https://remk.eu",
        remkStudyLiveUrl: "",
        cloudAutoSync: true,
        cloudSyncIntervalSec: 45,
        calAutoSync: true,
        calSyncDirection: "two_way",
        deviceCalPrivacy: "private",
        calMonthBarMode: "bars",
        calLastSyncAt: "",
        lastSyncAt: null
      },
      members: [
        { id: "u_papa", name: "Papa", role: "admin", color: "#ff6b1a", shiftPattern: ["F", "F", "S", "S", "N", "N", "Frei"] },
        { id: "u_mama", name: "Mama", role: "parent", color: "#38bdf8", shiftPattern: [] },
        { id: "u_kind1", name: "Kind (10 J.)", role: "child", color: "#10b981", streakDays: 4, widgetLockOwnOnly: true },
        { id: "u_oma_opa", name: "Oma & Opa", role: "grandparent", color: "#f472b6", widgetLockOwnOnly: false }
      ],
      aufgaben: [
        {
          id: "A-001", type: "task", title: "Müll rausbringen (Gelbe Tonne)",
          checklist: [
            { text: "Gelben Sack zubinden", done: true },
            { text: "An die Straße stellen", done: false }
          ],
          assignees: ["u_kind1"], teamRule: "one_enough", priority: "normal",
          status: "pending_review", createdAt: todayIso(-1) + "T18:00:00", createdBy: "u_papa",
          dueAt: todayIso(0), completedAt: todayIso(0) + "T15:10:00", completedBy: "u_kind1",
          recurrence: "daily", requiresReview: true, assetId: "obj_haus", visibility: "family", costEur: 0, photoId: ""
        },
        {
          id: "A-002", type: "task", title: "Zimmer aufräumen & Sportsachen",
          checklist: [
            { text: "Schreibtisch frei räumen", done: false },
            { text: "Fußballschuhe einpacken", done: false }
          ],
          assignees: ["u_kind1"], teamRule: "one_enough", priority: "high",
          status: "open", createdAt: todayIso(0) + "T07:00:00", createdBy: "u_mama",
          dueAt: todayIso(0), completedAt: "", completedBy: "",
          recurrence: "daily", requiresReview: true, assetId: "", visibility: "family", costEur: 0, photoId: ""
        },
        {
          id: "A-003", type: "task", title: "Auto TÜV & Ölwechsel buchen",
          checklist: [
            { text: "Stamm-Werkstatt anrufen", done: true },
            { text: "Fahrzeugschein einpacken", done: false },
            { text: "Prüfbericht im DMS ablegen", done: false }
          ],
          assignees: ["u_papa"], teamRule: "one_enough", priority: "high",
          status: "in_progress", createdAt: todayIso(-5) + "T10:00:00", createdBy: "u_papa",
          dueAt: todayIso(28), completedAt: "", completedBy: "",
          recurrence: "yearly", requiresReview: false, assetId: "obj_auto", visibility: "parents", costEur: 280, photoId: ""
        },
        {
          id: "A-004", type: "pin", title: "Freitag 15:00 Kind vom Fußball abholen",
          checklist: [], assignees: ["u_oma_opa", "u_mama"], teamRule: "one_enough",
          priority: "high", status: "open", createdAt: todayIso(-1) + "T19:30:00", createdBy: "u_mama",
          dueAt: todayIso(2), completedAt: "", completedBy: "",
          recurrence: "once", requiresReview: false, assetId: "", visibility: "extended", costEur: 0, photoId: ""
        },
        {
          id: "A-005", type: "pin", title: "WLAN-Gastzugang: Haus2026!",
          checklist: [], assignees: ["u_papa", "u_mama", "u_kind1", "u_oma_opa"], teamRule: "one_enough",
          priority: "low", status: "open", createdAt: todayIso(-10) + "T12:00:00", createdBy: "u_papa",
          dueAt: "", completedAt: "", completedBy: "",
          recurrence: "once", requiresReview: false, assetId: "obj_haus", visibility: "extended", costEur: 0, photoId: ""
        },
        {
          id: "A-000", type: "task", title: "Heizung Jahreswartung durchgeführt",
          checklist: [{ text: "Druck auf 1,6 bar geprüft", done: true }],
          assignees: ["u_papa"], teamRule: "one_enough", priority: "normal",
          status: "done", createdAt: todayIso(-60) + "T09:00:00", createdBy: "u_papa",
          dueAt: todayIso(-58), completedAt: todayIso(-58) + "T14:30:00", completedBy: "u_papa",
          recurrence: "yearly", requiresReview: false, assetId: "obj_heizung", visibility: "parents", costEur: 185, photoId: ""
        }
      ],
      // Saison- & Inspektions-Rundgänge (SOP-Vorlagen im MaintainX-Stil)
      rundgaenge: [
        {
          id: "sop_1", title: "Haus Herbst-/Winter-Check", assetId: "obj_haus",
          steps: ["Außenwasserhahn abdrehen & entleeren", "Dachrinnen prüfen", "Heizungsdruck kontrollieren (1,5–2,0 bar)", "Fensterdichtungen prüfen"]
        },
        {
          id: "sop_2", title: "Urlaubs-Abfahrt Check", assetId: "obj_haus",
          steps: ["Alle Fenster & Terrassentür verriegeln", "Hauptwasserhahn zudrehen", "Müll leeren & Kühlschrank prüfen", "Ersatzschlüssel bei Oma & Opa bestätigen"]
        },
        {
          id: "sop_3", title: "Auto Saison-Wechsel (Reifen)", assetId: "obj_auto",
          steps: ["Profiltiefe prüfen (min. 4 mm)", "Reifendruck laut Tech-Daten einstellen", "Nach 50 km Radmuttern nachziehen", "Scheibenfrostschutz auffüllen"]
        },
        {
          id: "sop_4", title: "Rauchmelder Jahres-Test", assetId: "obj_haus",
          steps: ["Testknopf Flur & Wohnzimmer", "Testknopf Kinderzimmer", "Testknopf Schlafzimmer & Keller"]
        }
      ],
      calendarLayers: [
        { id: "layer_family", name: "Familie", color: "#FF5E00", defaultVis: "family", builtin: true },
        { id: "layer_private", name: "Privat", color: "#2563EB", defaultVis: "private", builtin: false }
      ],
      friendsCalendars: [],
      deletedItemIds: { family: {}, parents: {}, private: {} },
      kidsTimetables: {},
      kidsAllowance: {},
      kidsRewards: {},
      kidsRewardLog: {},
      grandparentChildCards: {},
      kidsProposals: [],
      kidsPickupNote: {},
      kalender: [
        {
          id: "ev_1", date: todayIso(0), time: "16:30", title: "Fußballtraining",
          personIds: ["u_kind1", "u_papa"], visibility: "extended", category: "Verein", isRoutine: false,
          comments: [{ author: "Papa", text: "Ich hole direkt nach der Schicht ab.", ts: "11:15" }]
        },
        {
          id: "ev_2", date: todayIso(0), time: "18:00", title: "Gelbe Tonne rausstellen",
          personIds: ["u_kind1"], visibility: "family", category: "Routine", isRoutine: true, comments: []
        },
        {
          id: "ev_3", date: todayIso(0), time: "19:00", title: "Elternabend Grundschule",
          personIds: ["u_papa", "u_mama"], visibility: "parents", category: "Wichtig", isRoutine: false,
          comments: [{ author: "Mama", text: "Raum 104, Brief liegt in Cloud.", ts: "09:40" }]
        },
        {
          id: "ev_4", date: todayIso(2), time: "15:00", title: "Kaffee bei Oma & Opa",
          personIds: ["u_papa", "u_mama", "u_kind1", "u_oma_opa"], visibility: "extended", category: "Familie", isRoutine: false,
          comments: [{ author: "Oma & Opa", text: "Apfelkuchen ist vorbereitet!", ts: "Gestern" }]
        }
      ],
      // Erweiterte CAFM-Objekte: Standort, Ersatzteile (Link+Notiz), Tech-Daten, Objekt-Notizen & Web-Links, Handwerker, Typenschild
      objekte: [
        {
          id: "obj_haus", name: "Einfamilienhaus", category: "Haus",
          location: "Hauptgebäude · Alle Etagen",
          manufacturer: "Baujahr 2012", model: "Hauptgebäude", serialNo: "FLUR-482",
          warrantyUntil: "", visibility: "family", nameplatePhotoId: "",
          techSpecs: [
            { key: "Wohnfläche", value: "145 m²" },
            { key: "Wandfarbe Wohnzimmer", value: "Alpina Weiß RAL 9016" },
            { key: "Hauptsicherung", value: "3× 35 A (Keller links)" }
          ],
          notes: [
            { id: "n_h1", text: "Absperrhahn Gartenwasser sitzt im Heizraum hinter dem Speicher.", date: todayIso(-20) }
          ],
          links: [
            { id: "l_h1", title: "Gemeinde Müllkalender", url: "https://www.google.com" }
          ],
          contractor: { name: "Elektro Weber GmbH", phone: "07904123456", customerNo: "KD-4412", note: "Hat Hausinstallation gebaut" },
          consumables: [
            { id: "c_1", name: "Lüftungsfilter G4/F7", spec: "Set 2x Filter", dept: "Baumarkt", orderUrl: "https://www.amazon.de/s?k=lueftungsfilter+g4+f7", note: "Wechsel alle 6 Monate" },
            { id: "c_2", name: "Rauchmelder-Batterie 9V", spec: "Lithium 10J", dept: "Baumarkt", orderUrl: "https://www.amazon.de/s?k=9v+lithium+rauchmelder", note: "Reserve liegt im Kellerregal" }
          ]
        },
        {
          id: "obj_auto", name: "VW Passat Variant", category: "Auto",
          location: "Garage / Einfahrt",
          manufacturer: "Volkswagen", model: "Passat B8 2.0 TDI", serialNo: "WVWZZZ3CZ...",
          warrantyUntil: "2027-04-15", visibility: "parents", nameplatePhotoId: "",
          techSpecs: [
            { key: "HSN / TSN", value: "0603 / BQS" },
            { key: "Reifengröße", value: "215/55 R17 94W" },
            { key: "Luftdruck (beladen)", value: "2,6 / 2,8 bar" },
            { key: "Motoröl-Norm", value: "VW 507 00 (5W-30, 4,7 L)" }
          ],
          notes: [
            { id: "n_a1", text: "Felgenschloss-Adapter liegt im Kofferraum rechts in der Seitenklappe.", date: todayIso(-12) }
          ],
          links: [
            { id: "l_a1", title: "Online-Termin Stamm-Werkstatt", url: "https://www.google.com" }
          ],
          contractor: { name: "Autohaus Muster", phone: "0794098765", customerNo: "K-88210", note: "Ansprechpartner Herr Klein" },
          consumables: [
            { id: "c_3", name: "Scheibenwischer vorne", spec: "Bosch Aerotwin A863S", dept: "Auto", orderUrl: "https://www.amazon.de/s?k=Bosch+Aerotwin+A863S", note: "Passen perfekt ohne Adapter" },
            { id: "c_4", name: "Motoröl 5W-30 Longlife", spec: "VW 507 00 (1L Nachfüll)", dept: "Auto", orderUrl: "https://www.amazon.de/s?k=5w30+vw+507+00", note: "Immer 1L Reserve im Kofferraum" }
          ]
        },
        {
          id: "obj_heizung", name: "Heizung Viessmann", category: "Technik",
          location: "Keller · Technikraum",
          manufacturer: "Viessmann", model: "Vitodens 200-W", serialNo: "757123409812",
          warrantyUntil: "2029-10-10", visibility: "parents", nameplatePhotoId: "",
          techSpecs: [
            { key: "Leistung", value: "19 kW Brennwert" },
            { key: "Soll-Anlagendruck", value: "1,5 – 2,0 bar" }
          ],
          notes: [
            { id: "n_hz1", text: "Bei Druck unter 1,2 bar langsam über Füllschlauch links nachfüllen.", date: todayIso(-40) }
          ],
          links: [
            { id: "l_hz1", title: "Viessmann Bedienungsanleitung", url: "https://www.viessmann.de" }
          ],
          contractor: { name: "Heizungsbau Müller", phone: "07904556677", customerNo: "HM-901", note: "Jährliche Wartung im Oktober" },
          consumables: []
        }
      ],
      // Schlüssel- & Verleih-Register Lite (abschaltbares Modul)
      verleih: [
        { id: "v_1", kind: "Schlüssel", item: "Ersatzschlüssel Haustür", person: "Oma & Opa", since: "2025-01-10", note: "Für Notfall & Urlaub", returned: false },
        { id: "v_2", kind: "Verliehen", item: "Bosch Bohrhammer inkl. Koffer", person: "Nachbar Thomas", since: todayIso(-6), note: "Wird am Wochenende zurückgebracht", returned: false }
      ],
      dmsDokumente: [
        { id: "doc_1", assetId: "obj_auto", title: "KFZ-Police_2026.pdf", provider: "Google Drive", url: "https://drive.google.com", visibility: "parents", updatedAt: todayIso(-2) },
        { id: "doc_2", assetId: "obj_heizung", title: "Wartungsprotokoll_Heizung.pdf", provider: "Google Drive", url: "https://drive.google.com", visibility: "parents", updatedAt: todayIso(-14) },
        { id: "doc_3", assetId: "obj_haus", title: "Elternbrief_Ausflug.pdf", provider: "Google Drive", url: "https://drive.google.com", visibility: "family", updatedAt: todayIso(-1) }
      ],
      notfallKarte: [
        { id: "nf_1", label: "Kinderarzt", value: "Dr. Beispiel · 07904 / 12345" },
        { id: "nf_2", label: "Krankenkasse", value: "TK / AOK · A123456789" },
        { id: "nf_3", label: "Allergien", value: "Keine bekannten Allergien" },
        { id: "nf_4", label: "Stromzähler-Nr.", value: "1EMH0012345678" },
        { id: "nf_5", label: "Wasserzähler-Nr.", value: "W-8841209" }
      ],
      zaehler: [
        { id: "m_strom", name: "Strom (HT)", type: "Strom", unit: "kWh", assetId: "obj_haus", pricePerUnit: 0.34, monthlyAdvance: 135, readings: [{ date: todayIso(-30), value: 47835 }, { date: todayIso(0), value: 48210 }] },
        { id: "m_wasser", name: "Wasser", type: "Wasser", unit: "m³", assetId: "obj_haus", pricePerUnit: 4.20, monthlyAdvance: 48, readings: [{ date: todayIso(-30), value: 403.0 }, { date: todayIso(0), value: 412.5 }] },
        { id: "m_auto", name: "VW Passat km", type: "Auto-km", unit: "km", assetId: "obj_auto", pricePerUnit: 0.12, monthlyAdvance: 0, readings: [{ date: todayIso(-30), value: 64120 }, { date: todayIso(0), value: 65340 }] }
      ],
      lager: [
        { id: "st_1", name: "Vollmilch 3,5%", location: "Kühlschrank", qty: 1, unit: "L", minQty: 2, mhd: todayIso(3), dept: "Kühlregal", autoRelist: true },
        { id: "st_2", name: "Hähnchenbrust", location: "Kühlschrank", qty: 500, unit: "g", minQty: 0, mhd: todayIso(2), dept: "Fleisch", autoRelist: false },
        { id: "st_3", name: "Haferflocken", location: "Vorrat", qty: 3, unit: "Pack", minQty: 1, mhd: todayIso(120), dept: "Trockenware", autoRelist: true },
        { id: "st_4", name: "Spülmaschinentabs", location: "Haushalt", qty: 1, unit: "Pack", minQty: 1, mhd: "", dept: "Haushalt", autoRelist: true }
      ],
      priceBook: {
        "vollmilch 3,5%": { name: "Vollmilch 3,5%", basePrice: 1.15, promoLow: 0.95, priceMode: "unit", unit: "L", lastStore: "Supermarkt", lastDept: "Kühlregal", lastLoc: "Kühlschrank", count: 8 },
        "skyr / magerquark": { name: "Skyr / Magerquark", basePrice: 1.39, promoLow: 0.99, priceMode: "unit", unit: "Becher", lastStore: "Supermarkt", lastDept: "Kühlregal", lastLoc: "Kühlschrank", count: 10 },
        "brokkoli & paprika": { name: "Brokkoli & Paprika", basePrice: 3.49, promoLow: 2.49, priceMode: "total", unit: "kg", lastStore: "Supermarkt", lastDept: "Obst & Gemüse", lastLoc: "Kühlschrank", count: 6 },
        "vollkornbrot": { name: "Vollkornbrot", basePrice: 2.89, promoLow: 2.29, priceMode: "unit", unit: "Laib", lastStore: "Bäcker", lastDept: "Backwaren", lastLoc: "Vorrat", count: 7 },
        "haferflocken": { name: "Haferflocken", basePrice: 0.79, promoLow: 0.59, priceMode: "unit", unit: "Pack", lastStore: "Supermarkt", lastDept: "Vorrat", lastLoc: "Vorrat", count: 9 },
        "eier (10er)": { name: "Eier (10er)", basePrice: 2.99, promoLow: 2.29, priceMode: "unit", unit: "Pack", lastStore: "Supermarkt", lastDept: "Kühlregal", lastLoc: "Kühlschrank", count: 7 },
        "bananen": { name: "Bananen", basePrice: 1.79, promoLow: 1.29, priceMode: "total", unit: "kg", lastStore: "Supermarkt", lastDept: "Obst & Gemüse", lastLoc: "Vorrat", count: 6 },
        "kaffeebohnen 1 kg": { name: "Kaffeebohnen 1 kg", basePrice: 15.99, promoLow: 11.49, priceMode: "unit", unit: "Pack", lastStore: "Supermarkt", lastDept: "Vorrat", lastLoc: "Vorrat", count: 5 }
      },
      einkauf: [
        { id: "sh_1", name: "Vollmilch 3,5%", amount: "2 L", qty: 2, unit: "L", store: "Supermarkt", dept: "Kühlregal", estPrice: 1.15, actualPrice: null, isPromo: false, priceMode: "unit", promoOnly: false, checked: false, origin: "min_stock", targetLocation: "Kühlschrank" },
        { id: "sh_2", name: "Skyr / Magerquark", amount: "4 Becher", qty: 4, unit: "Becher", store: "Supermarkt", dept: "Kühlregal", estPrice: 1.39, actualPrice: null, isPromo: false, priceMode: "unit", promoOnly: false, checked: false, origin: "360", targetLocation: "Kühlschrank" },
        { id: "sh_3", name: "Brokkoli & Paprika", amount: "1 kg", qty: 1, unit: "kg", store: "Supermarkt", dept: "Obst & Gemüse", estPrice: 3.49, actualPrice: null, isPromo: false, priceMode: "total", promoOnly: false, checked: false, origin: "360", targetLocation: "Kühlschrank" },
        { id: "sh_4", name: "Vollkornbrot", amount: "1 Laib", qty: 1, unit: "Laib", store: "Bäcker", dept: "Backwaren", estPrice: 2.89, actualPrice: 2.89, isPromo: false, priceMode: "unit", promoOnly: false, checked: true, origin: "hub", targetLocation: "Vorrat" },
        { id: "sh_5", name: "Kaffeebohnen 1 kg", amount: "1 Pack", qty: 1, unit: "Pack", store: "Supermarkt", dept: "Vorrat", estPrice: 15.99, actualPrice: null, isPromo: false, priceMode: "unit", promoOnly: true, checked: false, origin: "hub", targetLocation: "Vorrat" }
      ],
      finanzen: {
        einnahmen: [
          { id: "inc_1", title: "Gehalt Hauptjob", amount: 3450, visibility: "parents" },
          { id: "inc_2", title: "Partner + Kindergeld", amount: 1400, visibility: "parents" }
        ],
        fixkosten: [
          { id: "fix_1", title: "Haus / Miete", amount: 1450, assetId: "obj_haus", visibility: "parents" },
          { id: "fix_2", title: "Energie & Wasser", amount: 340, assetId: "obj_haus", visibility: "parents" },
          { id: "fix_3", title: "Versicherungen & KFZ", amount: 420, assetId: "obj_auto", visibility: "parents" },
          { id: "fix_4", title: "Haushalt & Schule Basis", amount: 1000, assetId: "", visibility: "parents" }
        ],
        ausgaben: [
          { id: "exp_1", title: "Wocheneinkauf Supermarkt", amount: 165, date: todayIso(-3), category: "Lebensmittel", assetId: "", visibility: "parents" },
          { id: "exp_2", title: "Tanken VW Passat", amount: 82, date: todayIso(-2), category: "Auto", assetId: "obj_auto", visibility: "parents" },
          { id: "exp_3", title: "Sportschuhe Kind", amount: 68, date: todayIso(-1), category: "Kinder", assetId: "", visibility: "parents" }
        ],
        vertraege: [
          { id: "con_1", title: "KFZ-Versicherung (HUK)", monthlyEur: 62, cancelDeadline: todayIso(28), assetId: "obj_auto", visibility: "parents" },
          { id: "con_2", title: "Stromtarif", monthlyEur: 135, cancelDeadline: todayIso(112), assetId: "obj_haus", visibility: "parents" }
        ],
        sparziele: [
          { id: "sav_1", title: "Sommerurlaub Familie", currentEur: 2400, targetEur: 3500, targetDate: todayIso(150), visibility: "parents" }
        ],
        budgets: [
          { id: "bud_1", category: "Lebensmittel", monthlyEur: 600, visibility: "parents" },
          { id: "bud_2", category: "Auto", monthlyEur: 180, visibility: "parents" },
          { id: "bud_3", category: "Haushalt", monthlyEur: 120, visibility: "parents" }
        ]
      },
      bilder: {
        alben: [
          { id: "alb_1", title: "Familie 2026", visibility: "extended", externalUrl: "https://photos.google.com" },
          { id: "alb_2", title: "Sport & Verein", visibility: "extended", externalUrl: "https://photos.google.com" },
          { id: "alb_3", title: "Haus & Belege", visibility: "parents", externalUrl: "https://drive.google.com" }
        ],
        fotos: []
      },
      ecosystem: {
        remk360TodayMeal: "Hähnchen-Kartoffel-Pfanne",
        remk360WorkoutToday: "Push A · 1.420 kcal",
        studyChildSubject: "Mathe (6 Tage)",
        studyChildProgress: "15/15 Karten · Bruchrechnen 64 %"
      }
    };
  }

  function buildCleanState() {
    return {
      version: "41.4.0",
      theme: (localStorage.getItem("remk_theme_mode") === "dark") ? "dark" : "light",
      activeUserId: "u_papa",
      hubViewMode: "myarea",
      orbEnabled: false,
      workspaceMode: "family",
      startPages: {},
      modulesEnabled: {
        objekte: true,
        zaehler: true,
        finanzen: true,
        verleih: true,
        rundgaenge: true,
        bilder: true,
        remk360: true,
        remkStudy: true,
        personen: true
      },
      syncConfig: {
        provider: "supabase",
        supabaseUrl: DEFAULT_SUPABASE_URL,
        supabaseKey: DEFAULT_SUPABASE_KEY,
        householdId: "",
        householdName: "",
        inviteCode: "",
        inviteCodes: { parent: "", child: "", grandparent: "" },
        householdsList: [],
        licenseActive: false,
        licensePool: null,
        cloudRole: "",
        apiUrl: "",
        householdCode: "FAM-REMK-01",
        pin: "",
        syncShoppingWith360: true,
        remk360LiveUrl: "https://remk.eu",
        remkStudyLiveUrl: "",
        cloudAutoSync: true,
        cloudSyncIntervalSec: 45,
        calAutoSync: true,
        calSyncDirection: "two_way",
        deviceCalPrivacy: "private",
        calMonthBarMode: "bars",
        calLastSyncAt: "",
        lastSyncAt: null
      },
      members: [
        { id: "u_papa", name: "Ich", role: "admin", color: "#ff5e00", shiftPattern: [] }
      ],
      aufgaben: [],
      personenAkten: {},
      rundgaenge: [
        {
          id: "sop_1", title: "Haus Herbst-/Winter-Check", assetId: "",
          steps: ["Außenwasserhahn abdrehen & entleeren", "Dachrinnen prüfen", "Heizungsdruck kontrollieren (1,5–2,0 bar)", "Fensterdichtungen prüfen"]
        },
        {
          id: "sop_2", title: "Urlaubs-Abfahrt Check", assetId: "",
          steps: ["Alle Fenster & Terrassentür verriegeln", "Hauptwasserhahn zudrehen", "Müll leeren & Kühlschrank prüfen", "Ersatzschlüssel prüfen"]
        }
      ],
      calendarLayers: [
        { id: "layer_family", name: "Familie", color: "#FF5E00", defaultVis: "family", builtin: true },
        { id: "layer_private", name: "Privat", color: "#2563EB", defaultVis: "private", builtin: false }
      ],
      friendsCalendars: [],
      deletedItemIds: { family: {}, parents: {}, private: {} },
      kidsTimetables: {},
      kidsAllowance: {},
      kidsRewards: {},
      kidsRewardLog: {},
      grandparentChildCards: {},
      kidsProposals: [],
      kidsPickupNote: {},
      kalender: [],
      objekte: [],
      verleih: [],
      dmsDokumente: [],
      notfallKarte: [],
      zaehler: [],
      lager: [],
      einkauf: [],
      priceBook: {},
      customTerms: {},
      finanzen: {
        einnahmen: [],
        fixkosten: [],
        ausgaben: [],
        vertraege: [],
        sparziele: [],
        budgets: []
      },
      bilder: {
        alben: [{ id: "alb_1", title: "Familie & Alltag", visibility: "family", externalUrl: "" }],
        fotos: []
      },
      ecosystem: {
        remk360TodayMeal: "Bereit für Ernährungsplan",
        remk360WorkoutToday: "RE:MK 360° starten",
        studyChildSubject: "RE:MK Study",
        studyChildProgress: "Lernraum bereit"
      }
    };
  }

  function buildDefaultState() {
    return buildCleanState();
  }


  // =========================================================================
  // RE:MK v44.3.10 — HUB LÖSCH-TOMBSTONES (ANTI-ZOMBIE-SYNC) & STUDY CLOUD BACKUP
  // =========================================================================
  var _lastSavedIdsMapV44310 = null;
  var _suppressTombstoneDiffV44310 = false;
  var TOMBSTONE_MAX_AGE_MS_V44310 = 45 * 86400000;
  var TOMBSTONE_MAX_PER_BUCKET_V44310 = 400;

  function ensureDeletedItemIdsV44310(state) {
    if (!state) return { family: {}, parents: {}, private: {} };
    if (!state.deletedItemIds || typeof state.deletedItemIds !== "object") {
      state.deletedItemIds = { family: {}, parents: {}, private: {} };
    }
    ["family", "parents", "private"].forEach(function (bk) {
      if (!state.deletedItemIds[bk] || typeof state.deletedItemIds[bk] !== "object") {
        state.deletedItemIds[bk] = {};
      }
    });
    return state.deletedItemIds;
  }

  function pruneTombstoneMapV44310(mapObj, maxCount) {
    var out = {};
    if (!mapObj || typeof mapObj !== "object") return out;
    var cutoff = Date.now() - TOMBSTONE_MAX_AGE_MS_V44310;
    var entries = [];
    Object.keys(mapObj).forEach(function (id) {
      var ts = String(mapObj[id] || "");
      var ms = Date.parse(ts);
      if (isNaN(ms) || ms >= cutoff) {
        entries.push({ id: id, ts: ts || nowIso(), ms: isNaN(ms) ? Date.now() : ms });
      }
    });
    entries.sort(function (a, b) { return b.ms - a.ms; });
    entries.slice(0, maxCount || TOMBSTONE_MAX_PER_BUCKET_V44310).forEach(function (e) {
      out[e.id] = e.ts;
    });
    return out;
  }

  function collectTrackedItemBucketsV44310(state) {
    var map = {};
    if (!state || typeof state !== "object") return map;
    var listKeys = ["aufgaben", "kalender", "personalReminders", "objekte", "verleih", "dmsDokumente", "notfallKarte", "zaehler", "lager", "einkauf"];
    listKeys.forEach(function (k) {
      (Array.isArray(state[k]) ? state[k] : []).forEach(function (it) {
        if (!it || !it.id) return;
        var vis = String(it.visibility || "family");
        map[it.id] = (vis === "private") ? "private" : ((vis === "parents") ? "parents" : "family");
      });
    });
    var fin = state.finanzen || {};
    ["einnahmen", "fixkosten", "ausgaben", "vertraege", "sparziele", "budgets", "geplantePosten"].forEach(function (fk) {
      (Array.isArray(fin[fk]) ? fin[fk] : []).forEach(function (it) {
        if (!it || !it.id) return;
        map[it.id] = (String(it.visibility || "parents") === "private") ? "private" : "parents";
      });
    });
    var bil = state.bilder || {};
    ["alben", "fotos"].forEach(function (bk) {
      (Array.isArray(bil[bk]) ? bil[bk] : []).forEach(function (it) {
        if (!it || !it.id) return;
        var vis = String(it.visibility || "family");
        map[it.id] = (vis === "private") ? "private" : ((vis === "parents") ? "parents" : "family");
      });
    });
    (Array.isArray(state.friendsCalendars) ? state.friendsCalendars : []).forEach(function (fc) {
      if (fc && fc.id) map[fc.id] = "private";
    });
    var kw = state.kidsWishes || {};
    Object.keys(kw).forEach(function (kid) {
      (Array.isArray(kw[kid]) ? kw[kid] : []).forEach(function (w) {
        if (w && w.id) map[w.id] = "family";
      });
    });
    return map;
  }

  function resetTombstoneBaseline(state, clearExisting) {
    if (clearExisting && state) {
      state.deletedItemIds = { family: {}, parents: {}, private: {} };
    }
    _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(state);
  }

  function syncTombstonesOnSaveV44310(state) {
    if (!state || _suppressTombstoneDiffV44310) return;
    var del = ensureDeletedItemIdsV44310(state);
    var curMap = collectTrackedItemBucketsV44310(state);
    if (_lastSavedIdsMapV44310) {
      var ts = nowIso();
      Object.keys(_lastSavedIdsMapV44310).forEach(function (oldId) {
        if (!curMap[oldId]) {
          var bk = _lastSavedIdsMapV44310[oldId] || "family";
          del[bk][oldId] = ts;
        }
      });
      Object.keys(curMap).forEach(function (curId) {
        if (del.family[curId]) delete del.family[curId];
        if (del.parents[curId]) delete del.parents[curId];
        if (del.private[curId]) delete del.private[curId];
      });
    }
    _lastSavedIdsMapV44310 = curMap;
  }

  function safeStudyStorageKeyV44310(memberId) {
    var clean = String(memberId || "default").replace(/[^a-zA-Z0-9_-]/g, "");
    return "remk_study_v43_" + (clean || "default");
  }

  function countStudyActivityV44310(st) {
    if (!st || typeof st !== "object") return 0;
    var score = (parseInt(st.xp, 10) || 0) + (parseInt(st.streak, 10) || 0);
    if (st.dailyLog && typeof st.dailyLog === "object") score += Object.keys(st.dailyLog).length * 5;
    if (Array.isArray(st.customCourses)) score += st.customCourses.length * 10;
    if (st.courseProgress && typeof st.courseProgress === "object") {
      Object.keys(st.courseProgress).forEach(function (cid) {
        var cp = st.courseProgress[cid];
        if (!cp) return;
        if (cp.cards) score += Object.keys(cp.cards).length;
        if (Array.isArray(cp.history)) score += cp.history.length;
        if (Array.isArray(cp.customQuestions)) score += cp.customQuestions.length * 2;
      });
    }
    return score;
  }

  function buildCompactStudySnapshotV44310(rawObj, isChild) {
    if (!rawObj || typeof rawObj !== "object") return null;
    if (countStudyActivityV44310(rawObj) <= 0) return null;
    var ADULT_COURSE_IDS = { remk_grundlagen: true, otl_b_lizenz: true };
    var cpOut = {};
    var srcCp = (rawObj.courseProgress && typeof rawObj.courseProgress === "object") ? rawObj.courseProgress : {};
    Object.keys(srcCp).forEach(function (cid) {
      if (isChild && ADULT_COURSE_IDS[cid]) return;
      var cp = srcCp[cid];
      if (!cp || typeof cp !== "object") return;
      cpOut[cid] = {
        cards: cp.cards || {},
        fcStatus: cp.fcStatus || {},
        fcFsrs: cp.fcFsrs || {},
        qNotes: cp.qNotes || {},
        fcNotes: cp.fcNotes || {},
        qOverrides: cp.qOverrides || {},
        pdfBookmarks: Array.isArray(cp.pdfBookmarks) ? cp.pdfBookmarks.slice(0, 60) : [],
        history: Array.isArray(cp.history) ? cp.history.slice(0, 30) : [],
        customQuestions: Array.isArray(cp.customQuestions) ? cp.customQuestions.slice(0, 150) : [],
        examDate: cp.examDate || "",
        pdfOffset: parseInt(cp.pdfOffset || 0, 10) || 0
      };
    });
    var customOut = (Array.isArray(rawObj.customCourses) ? rawObj.customCourses : []).filter(function (c) {
      if (!c) return false;
      if (isChild && (c.requiresAdultOptIn || c.ageGroup === "adult_pro" || ADULT_COURSE_IDS[c.id])) return false;
      return true;
    }).slice(0, 30);

    var snap = {
      schema: "v44.3.10",
      version: rawObj.version || 6.3,
      xp: parseInt(rawObj.xp || 0, 10) || 0,
      streak: parseInt(rawObj.streak || 0, 10) || 0,
      lastStudyDate: rawObj.lastStudyDate || null,
      dailyLog: (rawObj.dailyLog && typeof rawObj.dailyLog === "object") ? rawObj.dailyLog : {},
      activeCourseId: (isChild && ADULT_COURSE_IDS[rawObj.activeCourseId]) ? "" : (rawObj.activeCourseId || ""),
      uiMode: rawObj.uiMode || "pro",
      audioSpeed: parseFloat(rawObj.audioSpeed || 1.0) || 1.0,
      allowAdultOtl: isChild ? false : !!rawObj.allowAdultOtl,
      archivedBuiltinIds: Array.isArray(rawObj.archivedBuiltinIds) ? rawObj.archivedBuiltinIds.slice(0, 50) : [],
      customCourses: customOut,
      courseProgress: cpOut,
      updatedAtMs: parseInt(rawObj.updatedAtMs || 0, 10) || Date.now()
    };
    try {
      var serialized = JSON.stringify(snap);
      if (serialized.length > 140000) {
        // Fallback: reduziere große benutzerdefinierte Fragen-Details, behalte immer FSRS + XP + Streak
        Object.keys(snap.courseProgress).forEach(function (cid) {
          snap.courseProgress[cid].history = (snap.courseProgress[cid].history || []).slice(0, 12);
        });
        serialized = JSON.stringify(snap);
        if (serialized.length > 180000) return null;
      }
      return snap;
    } catch (e) {
      return null;
    }
  }

  function restoreStudyBackupToLocalV44310(memberId, cloudSnap, isChild) {
    if (!memberId || !cloudSnap || typeof cloudSnap !== "object") return false;
    var sKey = safeStudyStorageKeyV44310(memberId);
    var localObj = null;
    try {
      var rawLoc = localStorage.getItem(sKey);
      if (rawLoc) localObj = JSON.parse(rawLoc);
    } catch (e) {}

    var localActivity = countStudyActivityV44310(localObj);
    var localTs = parseInt((localObj && localObj.updatedAtMs) || 0, 10) || 0;
    var cloudTs = parseInt(cloudSnap.updatedAtMs || 0, 10) || 0;
    if (localActivity > 0 && localTs >= cloudTs) return false;

    var merged = Object.assign({}, localObj || {}, {
      version: cloudSnap.version || (localObj && localObj.version) || 6.3,
      xp: Math.max(parseInt((localObj && localObj.xp) || 0, 10) || 0, parseInt(cloudSnap.xp || 0, 10) || 0),
      streak: Math.max(parseInt((localObj && localObj.streak) || 0, 10) || 0, parseInt(cloudSnap.streak || 0, 10) || 0),
      lastStudyDate: cloudSnap.lastStudyDate || (localObj && localObj.lastStudyDate) || null,
      dailyLog: Object.assign({}, (localObj && localObj.dailyLog) || {}, cloudSnap.dailyLog || {}),
      activeCourseId: cloudSnap.activeCourseId || (localObj && localObj.activeCourseId) || "",
      uiMode: cloudSnap.uiMode || (localObj && localObj.uiMode) || "pro",
      audioSpeed: cloudSnap.audioSpeed || (localObj && localObj.audioSpeed) || 1.0,
      allowAdultOtl: isChild ? false : (typeof cloudSnap.allowAdultOtl === "boolean" ? cloudSnap.allowAdultOtl : !!(localObj && localObj.allowAdultOtl)),
      archivedBuiltinIds: Array.isArray(cloudSnap.archivedBuiltinIds) ? cloudSnap.archivedBuiltinIds : ((localObj && localObj.archivedBuiltinIds) || []),
      customCourses: Array.isArray(cloudSnap.customCourses) ? cloudSnap.customCourses : ((localObj && localObj.customCourses) || []),
      updatedAtMs: Math.max(localTs, cloudTs) || Date.now()
    });
    var mergedCp = Object.assign({}, (localObj && localObj.courseProgress) || {});
    var incCp = (cloudSnap.courseProgress && typeof cloudSnap.courseProgress === "object") ? cloudSnap.courseProgress : {};
    Object.keys(incCp).forEach(function (cid) {
      var prevC = mergedCp[cid] || {};
      var newC = incCp[cid] || {};
      mergedCp[cid] = Object.assign({}, prevC, newC, {
        audioTracks: Array.isArray(prevC.audioTracks) ? prevC.audioTracks : [],
        pdfMeta: prevC.pdfMeta || null
      });
    });
    merged.courseProgress = mergedCp;

    try {
      localStorage.setItem(sKey, JSON.stringify(merged));
      if (global.REMK_BUS && typeof global.REMK_BUS.broadcastStudyBackupRestored === "function") {
        global.REMK_BUS.broadcastStudyBackupRestored(memberId);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { var def = buildDefaultState(); _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(def); saveState(def); return def; }
      var def2 = buildDefaultState();
      var parsed = JSON.parse(raw);
      parsed.modulesEnabled = Object.assign({}, def2.modulesEnabled, parsed.modulesEnabled || {});
      parsed.startPages = Object.assign({}, def2.startPages, parsed.startPages || {});
      parsed.syncConfig = Object.assign({}, def2.syncConfig, parsed.syncConfig || {});
      if (!parsed.syncConfig.supabaseUrl) parsed.syncConfig.supabaseUrl = DEFAULT_SUPABASE_URL;
      if (!parsed.syncConfig.supabaseKey) parsed.syncConfig.supabaseKey = DEFAULT_SUPABASE_KEY;
      if (!parsed.hubViewMode) parsed.hubViewMode = "myarea";
      if (!parsed.workspaceMode) parsed.workspaceMode = "family";
      if (!Array.isArray(parsed.calendarLayers) || !parsed.calendarLayers.length) {
        parsed.calendarLayers = [
          { id: "layer_family", name: "Familie", color: "#FF5E00", defaultVis: "family", builtin: true },
          { id: "layer_private", name: "Privat", color: "#2563EB", defaultVis: "private", builtin: false }
        ];
      }
      if (!Array.isArray(parsed.friendsCalendars)) parsed.friendsCalendars = [];
      if (!parsed.kidsTimetables || typeof parsed.kidsTimetables !== "object") parsed.kidsTimetables = {};
      if (!parsed.kidsAllowance || typeof parsed.kidsAllowance !== "object") parsed.kidsAllowance = {};
      if (!parsed.kidsRewards || typeof parsed.kidsRewards !== "object") parsed.kidsRewards = {};
      if (!parsed.kidsRewardLog || typeof parsed.kidsRewardLog !== "object") parsed.kidsRewardLog = {};
      if (!parsed.grandparentChildCards || typeof parsed.grandparentChildCards !== "object") parsed.grandparentChildCards = {};
      if (!Array.isArray(parsed.kidsProposals)) parsed.kidsProposals = [];
      if (!parsed.kidsPickupNote || typeof parsed.kidsPickupNote !== "object") parsed.kidsPickupNote = {};
      if (typeof parsed.orbEnabled === "undefined") parsed.orbEnabled = false;
      if (!parsed._v434StudioMigrated) {
        parsed._v434StudioMigrated = true;
        if (parsed.hubViewMode === "wheel" || parsed.hubViewMode === "grid") parsed.hubViewMode = "myarea";
        parsed.orbEnabled = false;
        if (parsed.startPages && typeof parsed.startPages === "object") {
          Object.keys(parsed.startPages).forEach(function (uidKey) {
            if (parsed.startPages[uidKey] === "360") parsed.startPages[uidKey] = "hub";
          });
        }
      }
      if (!parsed.priceBook || typeof parsed.priceBook !== "object") parsed.priceBook = Object.assign({}, def2.priceBook);
      if (dedupeSeriesTasksV422(parsed) > 0) { parsed._v432SeriesDedupedAt = nowIso(); }
      if (!parsed.syncConfig.cloudMediaMode) parsed.syncConfig.cloudMediaMode = "hybrid";
      if (parsed.finanzen && !Array.isArray(parsed.finanzen.geplantePosten)) parsed.finanzen.geplantePosten = [];
      if (!Array.isArray(parsed.personalReminders)) parsed.personalReminders = [];
      if (!parsed.kidsWishes || typeof parsed.kidsWishes !== "object") parsed.kidsWishes = {};
      if (!parsed.wishReservations || typeof parsed.wishReservations !== "object") parsed.wishReservations = {};
      if (!parsed.quickNotesByUser || typeof parsed.quickNotesByUser !== "object") parsed.quickNotesByUser = {};
      if (parsed.finanzen && !Array.isArray(parsed.finanzen.budgets)) {
        parsed.finanzen.budgets = def2.finanzen.budgets.slice();
      }
      var finalState = Object.assign(def2, parsed);
      ensureDeletedItemIdsV44310(finalState);
      _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(finalState);
      return finalState;
    } catch (e) {
      var fbDef = buildDefaultState();
      _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(fbDef);
      return fbDef;
    }
  }
  function saveState(state) {
    syncTombstonesOnSaveV44310(state);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // IndexedDB für Bilder, Typenschilder & Störungsfotos (100 % geschützt gegen content://)
  var mediaCache = {};
  function openMediaDb(cb) {
    try {
      if (!global.indexedDB) { cb(null); return; }
      var req = indexedDB.open(PHOTO_DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE, { keyPath: "id" });
      };
      req.onsuccess = function () { cb(req.result); };
      req.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }
  function saveMedia(id, dataUrl, cb) {
    mediaCache[id] = dataUrl;
    openMediaDb(function (db) {
      if (!db) { if (cb) cb(false); return; }
      try {
        var tx = db.transaction(PHOTO_STORE, "readwrite");
        tx.objectStore(PHOTO_STORE).put({ id: id, dataUrl: dataUrl });
        tx.oncomplete = function () { if (cb) cb(true); };
        tx.onerror = function () { if (cb) cb(false); };
      } catch (e) { if (cb) cb(false); }
    });
  }
  function loadAllMedia(cb) {
    openMediaDb(function (db) {
      if (!db) { if (cb) cb(mediaCache); return; }
      try {
        var tx = db.transaction(PHOTO_STORE, "readonly");
        var req = tx.objectStore(PHOTO_STORE).getAll();
        req.onsuccess = function () {
          (req.result || []).forEach(function (r) { mediaCache[r.id] = r.dataUrl; });
          if (cb) cb(mediaCache);
        };
        req.onerror = function () { if (cb) cb(mediaCache); };
      } catch (e) { if (cb) cb(mediaCache); }
    });
  }
  function deleteMedia(id, cb) {
    delete mediaCache[id];
    openMediaDb(function (db) {
      if (!db) { if (cb) cb(); return; }
      try {
        var tx = db.transaction(PHOTO_STORE, "readwrite");
        tx.objectStore(PHOTO_STORE).delete(id);
        tx.oncomplete = function () { if (cb) cb(); };
      } catch (e) { if (cb) cb(); }
    });
  }
  function getMedia(id) { return mediaCache[id] || ""; }

  function compressImageFile(file, maxDim, cb) {
    try {
      var reader = new FileReader();
      reader.onerror = function () { if (cb) cb(""); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { if (cb) cb(""); };
        img.onload = function () {
          try {
            var w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
              else { w = Math.round(w * maxDim / h); h = maxDim; }
            }
            var c = document.createElement("canvas");
            c.width = Math.max(1, w); c.height = Math.max(1, h);
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            if (cb) cb(c.toDataURL("image/jpeg", 0.80));
          } catch (e) { if (cb) cb(""); }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    } catch (e) { if (cb) cb(""); }
  }

  // v3.5: Promise-basierte Bildkompression & Multi-Dokument-Speicher (Fotos + PDFs -> IndexedDB)
  function compressImageAsync(file, maxSide, quality) {
    maxSide = maxSide || 1600;
    quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Lesefehler: " + (file && file.name || "Bild"))); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error("Bild konnte nicht geladen werden: " + (file && file.name || ""))); };
        img.onload = function () {
          var w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
            else { w = Math.round(w * maxSide / h); h = maxSide; }
          }
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve({
            dataUrl: dataUrl,
            mimeType: "image/jpeg",
            sizeBytes: Math.round(dataUrl.length * 0.75)
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  var CLOUD_STORAGE_BUCKET = "household-files";
  var CLOUD_MAX_FILE_BYTES = 8 * 1024 * 1024;   // 8 MB Beta-Limit pro Cloud-Datei
  var LOCAL_MAX_FILE_BYTES = 25 * 1024 * 1024;  // 25 MB lokales Limit
  var ALLOWED_EXT_RE = /\.(jpe?g|png|webp|gif|heic|pdf|docx?|xlsx?|ods|odt|pptx?|csv|txt|rtf|md|zip|eml|ics|vcf|m4a|mp3|ogg|wav)$/i;
  var BLOCKED_EXT_RE = /\.(apk|exe|bat|cmd|sh|js|mjs|html?|htm|msi|dll|scr|vbs)$/i;
  var _mediaQueueBusy = false;

  function guessMimeType(fileName, rawType) {
    if (rawType && rawType !== "application/octet-stream") return rawType;
    var ext = String(fileName || "").toLowerCase().split(".").pop();
    var map = {
      pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
      webp: "image/webp", gif: "image/gif", heic: "image/heic",
      doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ods: "application/vnd.oasis.opendocument.spreadsheet", odt: "application/vnd.oasis.opendocument.text",
      ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      csv: "text/csv", txt: "text/plain", rtf: "application/rtf", md: "text/markdown",
      zip: "application/zip", eml: "message/rfc822", ics: "text/calendar", vcf: "text/vcard",
      m4a: "audio/mp4", mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav"
    };
    return map[ext] || "application/octet-stream";
  }

  function sanitizeFileName(name) {
    return String(name || "datei").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_+/g, "_").slice(0, 80);
  }

  function dataUrlToBlob(dataUrl, fallbackMime) {
    var parts = String(dataUrl || "").split(",");
    var meta = parts[0] || "";
    var b64 = parts[1] || "";
    var mMatch = meta.match(/data:([^;]+);base64/i);
    var mime = (mMatch && mMatch[1]) || fallbackMime || "application/octet-stream";
    var bin = atob(b64);
    var len = bin.length;
    var arr = new Uint8Array(len);
    for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onerror = function () { reject(new Error("Blob-Lesefehler")); };
      r.onload = function (e) { resolve(e.target.result); };
      r.readAsDataURL(blob);
    });
  }

  function saveFileToMedia(file, maxBytes) {
    var localLimit = maxBytes || LOCAL_MAX_FILE_BYTES;
    var fName = (file && file.name) ? file.name : "Dokument";
    var fType = guessMimeType(fName, (file && file.type) || "");
    if (BLOCKED_EXT_RE.test(fName)) {
      return Promise.reject(new Error("Ausführbare Dateien sind aus Sicherheitsgründen blockiert: " + fName));
    }
    var isImg = /^image\//i.test(fType) || /\.(jpe?g|png|webp|gif|heic)$/i.test(fName);
    if (!isImg && !ALLOWED_EXT_RE.test(fName) && fType !== "application/pdf") {
      return Promise.reject(new Error("Dateiformat nicht unterstützt: " + fName));
    }
    if (!isImg && file.size > localLimit) {
      return Promise.reject(new Error("Datei größer als " + Math.round(localLimit / 1048576) + " MB (besser als Cloud-Link): " + fName));
    }

    var prep = isImg
      ? compressImageAsync(file, 1600, 0.82)
      : new Promise(function (resolve, reject) {
          var r = new FileReader();
          r.onerror = function () { reject(new Error("Lesefehler: " + fName)); };
          r.onload = function (e) {
            resolve({
              dataUrl: e.target.result,
              mimeType: fType,
              sizeBytes: file.size || Math.round((e.target.result || "").length * 0.75)
            });
          };
          r.readAsDataURL(file);
        });

    return prep.then(function (res) {
      var mediaId = uid("docm");
      var cloudEligible = (res.sizeBytes || 0) <= CLOUD_MAX_FILE_BYTES;
      return new Promise(function (resolve, reject) {
        saveMedia(mediaId, res.dataUrl, function (ok) {
          if (ok === false && !mediaCache[mediaId]) {
            reject(new Error("Lokaler Gerätespeicher voll: " + fName));
            return;
          }
          resolve({
            mediaId: mediaId,
            fileName: fName,
            mimeType: res.mimeType || fType,
            sizeBytes: res.sizeBytes || 0,
            dataUrl: res.dataUrl,
            storagePath: "",
            cloudSynced: false,
            cloudState: cloudEligible ? "queued" : "too_large",
            uploadedAt: nowIso()
          });
        });
      });
    });
  }

  function sbBuildStoragePath(state, visibility, moduleKey, mediaId, fileName) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    var sess = sbGetSession();
    if (!hhId || !sess || !sess.user || !sess.user.id) return "";
    var vis = (visibility === "family" || visibility === "extended" || visibility === "private") ? visibility : "parents";
    var mod = String(moduleKey || "dms").replace(/[^a-z0-9_-]/gi, "").toLowerCase() || "dms";
    var safe = sanitizeFileName(fileName || (mediaId + ".bin"));
    if (vis === "private") {
      return hhId + "/private/" + sess.user.id + "/" + mod + "/" + mediaId + "_" + safe;
    }
    return hhId + "/" + vis + "/" + mod + "/" + mediaId + "_" + safe;
  }

  async function sbGetStorageUsage(state) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !isCloudConnected(state)) {
      return { ok: false, fileCount: 0, usedBytes: 0, usedMb: 0, quotaBytes: 31457280, quotaMb: 30, remainingBytes: 31457280, usedPct: 0 };
    }
    var res = await sbRequest(state, "/rest/v1/rpc/get_household_storage_usage", {
      method: "POST",
      body: { p_household_id: hhId }
    });
    if (res && res.ok && res.data) {
      var d = res.data;
      state._lastCloudUsage = d;
      return Object.assign({ ok: true }, d);
    }
    return { ok: false, fileCount: 0, usedBytes: 0, usedMb: 0, quotaBytes: 31457280, quotaMb: 30, remainingBytes: 31457280, usedPct: 0 };
  }

  async function sbUploadMediaFile(state, meta, dataUrl) {
    if (!state || !meta || !meta.mediaId) return { ok: false, reason: "invalid" };
    if (state.syncConfig && state.syncConfig.cloudMediaMode === "local_only") {
      meta.cloudSynced = false;
      meta.cloudState = "local_only";
      return { ok: false, reason: "local_only" };
    }
    if (!canUseFeature(state, "cloud_storage")) {
      meta.cloudSynced = false;
      meta.cloudState = "local_only";
      return { ok: false, reason: "pro_required" };
    }
    var rawUrl = dataUrl || getMedia(meta.mediaId);
    if (!rawUrl) return { ok: false, reason: "no_local_data" };
    var blob = dataUrlToBlob(rawUrl, meta.mimeType);
    var sizeBytes = blob.size || meta.sizeBytes || 0;
    meta.sizeBytes = sizeBytes;

    if (sizeBytes > CLOUD_MAX_FILE_BYTES) {
      meta.cloudSynced = false;
      meta.cloudState = "too_large";
      return { ok: false, reason: "too_large" };
    }
    if (navigator.onLine === false || !isCloudConnected(state)) {
      meta.cloudSynced = false;
      meta.cloudState = "queued";
      return { ok: false, reason: "offline" };
    }

    var sess = await sbGetValidSession(state);
    var cfg = sbGetConfig(state);
    if (!sess || !sess.access_token || !cfg.url || !cfg.key || !cfg.householdId) {
      meta.cloudSynced = false;
      meta.cloudState = "queued";
      return { ok: false, reason: "no_session" };
    }

    // Quota-Vorprüfung -> bei vollem Limit kein Fehler, sondern ruhige FIFO-Überlauf-Warteschlange!
    var usage = await sbGetStorageUsage(state);
    if (usage.ok && typeof usage.remainingBytes === "number" && sizeBytes > usage.remainingBytes) {
      meta.cloudSynced = false;
      meta.cloudState = "quota_queued";
      return { ok: false, reason: "quota_full", usage: usage };
    }

    var storagePath = meta.storagePath || sbBuildStoragePath(state, meta.visibility || "parents", meta.moduleKey || "dms", meta.mediaId, meta.fileName || meta.title || "datei");
    if (!storagePath) return { ok: false, reason: "no_path" };

    try {
      var upResp = await fetch(cfg.url + "/storage/v1/object/" + CLOUD_STORAGE_BUCKET + "/" + storagePath.split("/").map(encodeURIComponent).join("/"), {
        method: "POST",
        headers: {
          "apikey": cfg.key,
          "Authorization": "Bearer " + sess.access_token,
          "Content-Type": meta.mimeType || "application/octet-stream",
          "x-upsert": "true"
        },
        body: blob
      });
      if (!upResp.ok) {
        meta.cloudSynced = false;
        meta.cloudState = (upResp.status === 403 || upResp.status === 413) ? "quota_queued" : "queued";
        return { ok: false, reason: upResp.status === 403 ? "quota_full" : "http_" + upResp.status };
      }

      // Index-Eintrag in public.household_files schreiben
      await sbRequest(state, "/rest/v1/household_files?on_conflict=storage_path", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: {
          household_id: cfg.householdId,
          storage_path: storagePath,
          media_id: meta.mediaId,
          module_key: meta.moduleKey || "dms",
          visibility: (meta.visibility === "family" || meta.visibility === "extended" || meta.visibility === "private") ? meta.visibility : "parents",
          owner_user_id: sess.user.id,
          file_name: meta.fileName || meta.title || "datei",
          mime_type: meta.mimeType || "application/octet-stream",
          size_bytes: sizeBytes
        }
      });

      meta.storagePath = storagePath;
      meta.cloudSynced = true;
      meta.cloudState = "synced";
      return { ok: true, storagePath: storagePath };
    } catch (e) {
      meta.cloudSynced = false;
      meta.cloudState = "queued";
      return { ok: false, reason: "network" };
    }
  }

  async function sbDownloadMediaFile(state, storagePath, mediaId, mimeType) {
    if (!storagePath || !isCloudConnected(state)) return "";
    var sess = await sbGetValidSession(state);
    var cfg = sbGetConfig(state);
    if (!sess || !sess.access_token || !cfg.url || !cfg.key) return "";
    try {
      var resp = await fetch(cfg.url + "/storage/v1/object/authenticated/" + CLOUD_STORAGE_BUCKET + "/" + storagePath.split("/").map(encodeURIComponent).join("/"), {
        method: "GET",
        headers: {
          "apikey": cfg.key,
          "Authorization": "Bearer " + sess.access_token
        }
      });
      if (!resp.ok) return "";
      var blob = await resp.blob();
      var dataUrl = await blobToDataUrl(blob);
      if (mediaId && dataUrl) {
        saveMedia(mediaId, dataUrl);
      }
      return dataUrl;
    } catch (e) {
      return "";
    }
  }

  async function loadMediaOrFetch(state, meta) {
    if (!meta) return "";
    var mid = meta.mediaId || meta.id;
    var local = mid ? getMedia(mid) : "";
    if (local) return local;
    if (meta.storagePath) {
      return await sbDownloadMediaFile(state, meta.storagePath, mid, meta.mimeType);
    }
    return "";
  }

  async function sbDeleteMediaFile(state, meta) {
    if (!meta) return;
    var mid = meta.mediaId || meta.id;
    if (mid) deleteMedia(mid);
    if (!meta.storagePath || !isCloudConnected(state)) return;
    var sess = await sbGetValidSession(state);
    var cfg = sbGetConfig(state);
    if (!sess || !sess.access_token || !cfg.url || !cfg.key) return;
    try {
      await fetch(cfg.url + "/storage/v1/object/" + CLOUD_STORAGE_BUCKET + "/" + meta.storagePath.split("/").map(encodeURIComponent).join("/"), {
        method: "DELETE",
        headers: { "apikey": cfg.key, "Authorization": "Bearer " + sess.access_token }
      });
      await sbRequest(state, "/rest/v1/household_files?storage_path=eq." + encodeURIComponent(meta.storagePath), { method: "DELETE" });
      // Nach Freigabe sofort FIFO-Warteschlange anstoßen!
      setTimeout(function () { syncPendingMediaQueue(state); }, 400);
    } catch (e) {}
  }

  function collectAllMediaRefs(state) {
    var refs = [];
    if (!state) return refs;
    (state.dmsDokumente || []).forEach(function (d) {
      if (d && d.mediaId) refs.push({ meta: d, moduleKey: "dms", visibility: d.visibility || "parents", ts: d.uploadedAt || d.createdAt || "" });
    });
    var fin = state.finanzen || {};
    ["ausgaben", "einnahmen", "fixkosten"].forEach(function (lk) {
      (fin[lk] || []).forEach(function (tx) {
        if (tx && tx.attachment && tx.attachment.mediaId) {
          refs.push({ meta: tx.attachment, moduleKey: "finanzen", visibility: tx.visibility || "parents", ts: tx.attachment.uploadedAt || tx.date || "" });
        } else if (tx && tx.receiptMediaId) {
          tx.attachment = { mediaId: tx.receiptMediaId, fileName: "Beleg_" + tx.id + ".jpg", mimeType: "image/jpeg", sizeBytes: 0, storagePath: "", cloudSynced: false, cloudState: "queued", uploadedAt: tx.date || nowIso() };
          refs.push({ meta: tx.attachment, moduleKey: "finanzen", visibility: tx.visibility || "parents", ts: tx.date || "" });
        }
      });
    });
    (state.aufgaben || []).forEach(function (t) {
      if (t && t.attachment && t.attachment.mediaId) {
        refs.push({ meta: t.attachment, moduleKey: "aufgaben", visibility: t.visibility || "family", ts: t.attachment.uploadedAt || t.createdAt || "" });
      } else if (t && t.photoId) {
        t.attachment = { mediaId: t.photoId, fileName: "Aufgabe_" + t.id + ".jpg", mimeType: "image/jpeg", sizeBytes: 0, storagePath: "", cloudSynced: false, cloudState: "queued", uploadedAt: t.createdAt || nowIso() };
        refs.push({ meta: t.attachment, moduleKey: "aufgaben", visibility: t.visibility || "family", ts: t.createdAt || "" });
      }
    });
    ((state.bilder && state.bilder.alben) || []).forEach(function (a) {
      if (a && a.coverAttachment && a.coverAttachment.mediaId) {
        refs.push({ meta: a.coverAttachment, moduleKey: "bilder", visibility: a.visibility || "extended", ts: a.coverAttachment.uploadedAt || "" });
      }
    });
    var pa = state.personenAkten || {};
    Object.keys(pa).forEach(function (pk) {
      var pf = pa[pk];
      if (!pf) return;
      if (Array.isArray(pf.docs)) {
        pf.docs.forEach(function (doc) {
          if (doc && doc.mediaId) refs.push({ meta: doc, moduleKey: "personen", visibility: doc.visibility || "parents", ts: doc.uploadedAt || doc.date || "" });
        });
      }
      (pf.education || []).forEach(function (rec) {
        if (rec && rec.docAttachment && rec.docAttachment.mediaId) {
          refs.push({ meta: rec.docAttachment, moduleKey: "personen", visibility: rec.docAttachment.visibility || "parents", ts: rec.docAttachment.uploadedAt || rec.date || "" });
        }
      });
      (pf.sport || []).forEach(function (sp) {
        if (sp && sp.docAttachment && sp.docAttachment.mediaId) {
          refs.push({ meta: sp.docAttachment, moduleKey: "personen", visibility: sp.docAttachment.visibility || "parents", ts: sp.docAttachment.uploadedAt || sp.date || "" });
        }
      });
    });
    return refs;
  }

  function countPendingMediaQueue(state) {
    if (!canUseFeature(state, "cloud_storage")) return 0;
    return collectAllMediaRefs(state).filter(function (r) {
      var m = r.meta;
      return m && !m.cloudSynced && (m.cloudState === "queued" || m.cloudState === "quota_queued") && !!getMedia(m.mediaId);
    }).length;
  }

  // FIFO-Überlauf-Warteschlange: lädt wartende lokale Dateien chronologisch (älteste zuerst) hoch, sobald Netz & Quota frei sind
  async function syncPendingMediaQueue(state) {
    if (_mediaQueueBusy || !state || !isCloudConnected(state) || navigator.onLine === false) return { uploaded: 0, pending: countPendingMediaQueue(state) };
    if (state.syncConfig && state.syncConfig.cloudMediaMode === "local_only") return { uploaded: 0, pending: 0 };
    if (!canUseFeature(state, "cloud_storage")) return { uploaded: 0, pending: 0, reason: "pro_required" };
    _mediaQueueBusy = true;
    var uploaded = 0;
    try {
      var queue = collectAllMediaRefs(state).filter(function (r) {
        var m = r.meta;
        return m && !m.cloudSynced && m.cloudState !== "too_large" && m.cloudState !== "local_only" && !!getMedia(m.mediaId);
      }).sort(function (a, b) {
        return String(a.ts || "").localeCompare(String(b.ts || ""));
      });

      for (var i = 0; i < queue.length; i++) {
        var item = queue[i];
        item.meta.moduleKey = item.meta.moduleKey || item.moduleKey;
        item.meta.visibility = item.meta.visibility || item.visibility;
        var res = await sbUploadMediaFile(state, item.meta);
        if (res && res.ok) {
          uploaded++;
        } else if (res && res.reason === "quota_full") {
          // Weiter prüfen falls eine spätere, kleinere Datei noch passt — sonst sauber lokal halten
          continue;
        } else if (res && (res.reason === "offline" || res.reason === "network" || res.reason === "no_session")) {
          break;
        }
      }
      if (uploaded > 0) {
        saveState(state);
        scheduleCloudPush(state);
      }
    } catch (e) {}
    _mediaQueueBusy = false;
    return { uploaded: uploaded, pending: countPendingMediaQueue(state) };
  }

  function clearSyncedLocalMediaCache(state, cb) {
    var syncedIds = {};
    collectAllMediaRefs(state).forEach(function (r) {
      if (r.meta && r.meta.cloudSynced && r.meta.storagePath && r.meta.mediaId) {
        syncedIds[r.meta.mediaId] = true;
      }
    });
    var keys = Object.keys(syncedIds);
    var cleared = 0;
    keys.forEach(function (k) {
      if (mediaCache[k]) {
        deleteMedia(k);
        cleared++;
      }
    });
    if (cb) cb(cleared);
    return cleared;
  }

  function openMediaFileSmart(fileName, mimeType, dataUrl, openDirectly) {
    try {
      var bridge = global.RemkAndroidBridge;
      if (bridge && typeof bridge.saveAndShareFile === "function" && dataUrl) {
        var b64 = String(dataUrl).indexOf(",") >= 0 ? String(dataUrl).split(",")[1] : String(dataUrl);
        var ok = bridge.saveAndShareFile(fileName || "datei", mimeType || "application/octet-stream", b64, openDirectly !== false);
        if (ok) return true;
      }
      var blob = dataUrlToBlob(dataUrl, mimeType);
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = fileName || "datei";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 2000);
      return true;
    } catch (e) {
      return false;
    }
  }

  function getStorageInfo() {
    if (!navigator.storage || !navigator.storage.estimate) {
      return Promise.resolve({ usedMb: 0, quotaMb: 0, pct: 0 });
    }
    return navigator.storage.estimate().then(function (est) {
      var used = (est.usage || 0) / (1024 * 1024);
      var quota = (est.quota || 1) / (1024 * 1024);
      return {
        usedMb: Math.round(used * 10) / 10,
        quotaMb: Math.round(quota),
        pct: Math.min(100, Math.round((used / quota) * 100))
      };
    }).catch(function () { return { usedMb: 0, quotaMb: 0, pct: 0 }; });
  }

  function canUserSee(user, visibility, assignees, createdBy) {
    if (!user) return true;
    var r = user.role, vis = visibility || "family";
    if (vis === "private") {
      if (createdBy && createdBy === user.id) return true;
      if (Array.isArray(assignees) && assignees.length > 0) return assignees.indexOf(user.id) >= 0;
      if (!createdBy) return true;
      return false;
    }
    if (r === "admin" || r === "parent") return true;
    if (r === "child") return vis !== "parents";
    if (r === "grandparent") return vis === "extended" || (Array.isArray(assignees) && assignees.indexOf(user.id) >= 0);
    return vis === "family" || vis === "extended";
  }

  // ============================================================================
  // RE:MK v41.1 SUPABASE EU-FRANKFURT AUTH & RLS BUCKET SYNC (ZERO-DEPENDENCY)
  // ============================================================================
  function sbGetConfig(state) {
    var cfg = (state && state.syncConfig) || {};
    return {
      url: String(cfg.supabaseUrl || DEFAULT_SUPABASE_URL).replace(/\/+$/, ""),
      key: String(cfg.supabaseKey || DEFAULT_SUPABASE_KEY).trim()
    };
  }

  function sbGetSession() {
    try {
      var raw = localStorage.getItem(SB_SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return (s && s.access_token && s.user && s.user.id) ? s : null;
    } catch (e) { return null; }
  }

  function notify360FrameSsoRefresh() {
    try {
      if (typeof document === "undefined") return;
      var f360 = document.getElementById("subapp-frame-360") || document.querySelector('iframe[src*="app-360"]');
      if (f360 && f360.contentWindow && typeof f360.contentWindow.applyHubSsoTo360V42 === "function") {
        f360.contentWindow.applyHubSsoTo360V42();
      }
    } catch (e) {}
  }

  function sbSaveSession(sess) {
    try {
      if (!sess || !sess.access_token) { localStorage.removeItem(SB_SESSION_KEY); return; }
      var exp = sess.expires_at;
      if (!exp && sess.expires_in) exp = Math.floor(Date.now() / 1000) + Number(sess.expires_in);
      sess.expires_at = exp || (Math.floor(Date.now() / 1000) + 3500);
      localStorage.setItem(SB_SESSION_KEY, JSON.stringify(sess));
      notify360FrameSsoRefresh();
    } catch (e) {}
  }

  function sbClearSession() {
    try { localStorage.removeItem(SB_SESSION_KEY); } catch (e) {}
  }

  function isCloudConnected(state) {
    var cfg = (state && state.syncConfig) || {};
    var sess = sbGetSession();
    if (sess && cfg.householdId) return true;
    if (cfg.apiUrl) return true;
    return false;
  }

  async function sbRefreshSession(state) {
    var sess = sbGetSession();
    if (!sess || !sess.refresh_token) return null;
    var sb = sbGetConfig(state);
    try {
      var resp = await fetch(sb.url + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: { "apikey": sb.key, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: sess.refresh_token })
      });
      var data = await resp.json().catch(function () { return null; });
      if (resp.ok && data && data.access_token) {
        sbSaveSession(data);
        return sbGetSession();
      }
      if (resp.status === 400 || resp.status === 401) sbClearSession();
      return null;
    } catch (e) {
      return sess; // Offline: Session behalten
    }
  }

  async function sbGetValidSession(state) {
    var sess = sbGetSession();
    if (!sess) return null;
    var nowSec = Math.floor(Date.now() / 1000);
    if (sess.expires_at && sess.expires_at - nowSec < 90) {
      return await sbRefreshSession(state);
    }
    return sess;
  }

  async function sbRequest(state, path, opts) {
    var sb = sbGetConfig(state);
    var sess = await sbGetValidSession(state);
    if (!sess) return { ok: false, status: 401, message: "Nicht bei Supabase angemeldet" };
    var o = opts || {};
    var headers = Object.assign({
      "apikey": sb.key,
      "Authorization": "Bearer " + sess.access_token,
      "Content-Type": "application/json"
    }, o.headers || {});
    try {
      var resp = await fetch(sb.url + path, {
        method: o.method || "GET",
        headers: headers,
        body: o.body ? (typeof o.body === "string" ? o.body : JSON.stringify(o.body)) : undefined
      });
      if (resp.status === 401) {
        var refreshed = await sbRefreshSession(state);
        if (refreshed && refreshed.access_token) {
          headers["Authorization"] = "Bearer " + refreshed.access_token;
          resp = await fetch(sb.url + path, {
            method: o.method || "GET",
            headers: headers,
            body: o.body ? (typeof o.body === "string" ? o.body : JSON.stringify(o.body)) : undefined
          });
        }
      }
      var text = await resp.text();
      var data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
      if (!resp.ok) {
        var msg = (data && (data.message || data.error_description || data.msg || data.hint)) || ("HTTP " + resp.status);
        return { ok: false, status: resp.status, data: data, message: msg };
      }
      return { ok: true, status: resp.status, data: data };
    } catch (err) {
      return { ok: false, offline: true, message: "Offline (" + err.message + ")" };
    }
  }

  async function sbSignUp(state, email, password, displayName) {
    var sb = sbGetConfig(state);
    try {
      var resp = await fetch(sb.url + "/auth/v1/signup", {
        method: "POST",
        headers: { "apikey": sb.key, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(email || "").trim(),
          password: String(password || ""),
          data: { display_name: String(displayName || "Admin").trim() }
        })
      });
      var data = await resp.json().catch(function () { return {}; });
      if (!resp.ok) {
        return { ok: false, message: data.msg || data.error_description || data.message || "Registrierung fehlgeschlagen" };
      }
      if (data && data.access_token && data.user) {
        sbSaveSession(data);
        return { ok: true, needsConfirm: false, user: data.user };
      }
      return {
        ok: true,
        needsConfirm: true,
        message: "Konto angelegt! Bitte klicke kurz auf den Bestätigungs-Link in deiner E-Mail und melde dich danach an."
      };
    } catch (err) {
      return { ok: false, offline: true, message: "Netzwerkfehler (" + err.message + ")" };
    }
  }

  async function sbSignIn(state, email, password) {
    var sb = sbGetConfig(state);
    try {
      var resp = await fetch(sb.url + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: { "apikey": sb.key, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(email || "").trim(),
          password: String(password || "")
        })
      });
      var data = await resp.json().catch(function () { return {}; });
      if (!resp.ok || !data.access_token) {
        var m = data.error_description || data.msg || data.message || "Anmeldung fehlgeschlagen";
        if (/email not confirmed/i.test(m)) m = "Bitte zuerst den Bestätigungs-Link in deiner E-Mail anklicken.";
        else if (/invalid login/i.test(m)) m = "E-Mail oder Passwort stimmt nicht.";
        return { ok: false, message: m };
      }
      sbSaveSession(data);
      try {
        var factors = (data.user && Array.isArray(data.user.factors)) ? data.user.factors : [];
        var verifiedTotp = factors.find(function (f) { return f && f.factor_type === "totp" && f.status === "verified"; });
        if (verifiedTotp && verifiedTotp.id) {
          var aalLevel = "aal1";
          try {
            var jwtParts = String(data.access_token || "").split(".");
            if (jwtParts.length >= 2) {
              var jwtPayload = JSON.parse(atob(jwtParts[1].replace(/-/g, "+").replace(/_/g, "/")));
              if (jwtPayload && jwtPayload.aal) aalLevel = jwtPayload.aal;
            }
          } catch (eJwt) {}
          if (aalLevel !== "aal2") {
            return { ok: true, requiresMfa: true, factorId: verifiedTotp.id, user: data.user };
          }
        }
      } catch (eMfa) {}
      await sbLoadMyHousehold(state);
      try { await sbRefreshEntitlements(state); } catch (eEnt) {}
      notify360FrameSsoRefresh();
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, offline: true, message: "Netzwerkfehler (" + err.message + ")" };
    }
  }

  async function sbSignOut(state) {
    var sb = sbGetConfig(state);
    var sess = sbGetSession();
    if (sess && sess.access_token) {
      try {
        await fetch(sb.url + "/auth/v1/logout", {
          method: "POST",
          headers: { "apikey": sb.key, "Authorization": "Bearer " + sess.access_token }
        });
      } catch (e) {}
    }
    sbClearSession();
    try {
      if (localStorage.getItem("remk_hub_sso_managed_v42") === "true") {
        var k = String(localStorage.getItem("remk_license_key") || "").toUpperCase();
        if (k.indexOf("HUB-SSO-") === 0) localStorage.removeItem("remk_license_key");
        localStorage.removeItem("remk_free_mode");
        localStorage.removeItem("remk_access_granted");
        localStorage.removeItem("remk_hub_sso_managed_v42");
      }
    } catch (e) {}
    if (state && state.syncConfig) {
      state.syncConfig.householdId = "";
      state.syncConfig.householdName = "";
      state.syncConfig.inviteCode = "";
      state.syncConfig.cloudRole = "";
      saveState(state);
    }
    notify360FrameSsoRefresh();
    return { ok: true };
  }

  async function sbLoadInviteCodes(state, householdId) {
    if (!householdId) return { parent: "", child: "", grandparent: "" };
    var res = await sbRequest(state, "/rest/v1/household_invites?household_id=eq." + encodeURIComponent(householdId) + "&active=eq.true&select=code,assigned_role");
    var out = { parent: "", child: "", grandparent: "" };
    if (res.ok && Array.isArray(res.data)) {
      res.data.forEach(function (r) {
        if (r && r.assigned_role && r.code) out[r.assigned_role] = r.code;
      });
    }
    return out;
  }

  async function sbLoadLicenseStatus(state) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.user) return { ok: false, active: false };
    var active = true;
    var licRes = await sbRequest(state, "/rest/v1/rpc/has_active_360_license", {
      method: "POST",
      body: { p_user_id: sess.user.id }
    });
    if (licRes.ok && typeof licRes.data === "boolean") active = licRes.data;

    var poolRes = await sbRequest(state, "/rest/v1/license_pools?owner_user_id=eq." + encodeURIComponent(sess.user.id) + "&select=id,plan_code,base_seats,extra_seats,status,valid_until&limit=1");
    var pool = (poolRes.ok && Array.isArray(poolRes.data) && poolRes.data[0]) ? poolRes.data[0] : null;

    state.syncConfig.licenseActive = active;
    state.syncConfig.licensePool = pool;
    saveState(state);
    return { ok: true, active: active, pool: pool };
  }

  async function sbSyncHouseholdMembers(state, preferredHouseholdId) {
    var sess = await sbGetValidSession(state);
    var hhId = preferredHouseholdId || (state && state.syncConfig && state.syncConfig.householdId);
    if (!sess || !sess.user || !hhId) return { ok: false, count: 0 };
    var res = await sbRequest(state, "/rest/v1/household_members?household_id=eq." + encodeURIComponent(hhId) + "&select=user_id,role,display_name,created_at&order=created_at.asc");
    if (!res.ok || !Array.isArray(res.data)) return { ok: false, count: 0 };

    var palette = ["#ff5e00", "#38bdf8", "#a78bfa", "#10b981", "#fb7185", "#facc15"];
    state.members = Array.isArray(state.members) ? state.members : [];
    var changed = false;

    res.data.forEach(function (row, idx) {
      if (!row || !row.user_id) return;
      var uidStr = String(row.user_id);
      var rRole = row.role || "parent";
      var rName = String(row.display_name || "Mitglied").trim() || "Mitglied";

      // 1. Exakter Treffer über cloudUserId
      var existing = state.members.find(function (m) { return m && m.cloudUserId === uidStr; });
      // 2. Fallback: Erster noch nicht verknüpfter Admin-Standardplatz (z. B. u_papa / "Ich")
      if (!existing && rRole === "admin") {
        existing = state.members.find(function (m) {
          return m && !m.cloudUserId && (m.id === "u_papa" || m.role === "admin");
        });
      }
      // 3. Fallback: Namens-Match eines ungebundenen Mitglieds (z. B. manuell vorab angelegt)
      if (!existing) {
        var lowName = rName.toLowerCase();
        existing = state.members.find(function (m) {
          return m && !m.cloudUserId && String(m.name || "").trim().toLowerCase() === lowName;
        });
      }

      if (existing) {
        if (existing.cloudUserId !== uidStr) { existing.cloudUserId = uidStr; changed = true; }
        if (existing.role !== rRole) { existing.role = rRole; changed = true; }
        if ((!existing.name || existing.name === "Ich" || existing.name === "Admin") && rName) {
          existing.name = rName; changed = true;
        }
        existing.widgetLockOwnOnly = (rRole === "child");
      } else {
        var detId = "u_" + uidStr.replace(/-/g, "").slice(0, 10);
        if (state.members.some(function (m) { return m && m.id === detId; })) detId = uid("u");
        state.members.push({
          id: detId,
          cloudUserId: uidStr,
          name: rName,
          role: rRole,
          color: palette[state.members.length % palette.length],
          widgetLockOwnOnly: rRole === "child",
          shiftPattern: []
        });
        changed = true;
      }
    });

    // v42.0: Entfernte Cloud-Mitglieder sauber aus lokalem State bereinigen
    var serverUidSet = {};
    res.data.forEach(function (row) { if (row && row.user_id) serverUidSet[String(row.user_id)] = true; });
    var beforeLen = state.members.length;
    state.members = state.members.filter(function (m) {
      if (!m) return false;
      if (m.cloudUserId && !serverUidSet[String(m.cloudUserId)]) return false;
      return true;
    });
    if (state.members.length !== beforeLen) changed = true;

    // Feste Account-Bindung: Eigenes Cloud-Mitglied ermitteln & aktiv setzen
    var myMember = state.members.find(function (m) { return m && m.cloudUserId === sess.user.id; });
    if (myMember) {
      if (state.syncConfig && state.syncConfig.cloudRole !== myMember.role) {
        state.syncConfig.cloudRole = myMember.role;
        changed = true;
      }
      // Auto-Purge zwischengespeicherter Eltern-Daten bei Rückstufung auf Kind/Großeltern
      if (myMember.role === "child" || myMember.role === "grandparent") {
        if (purgeParentOnlyData(state)) changed = true;
      }
      var curActive = state.members.find(function (m) { return m && m.id === state.activeUserId; });
      var allowLocalChildPreview = (myMember.role === "admin" || myMember.role === "parent") && curActive && !curActive.cloudUserId && curActive.role === "child";
      if (!allowLocalChildPreview && state.activeUserId !== myMember.id) {
        state.activeUserId = myMember.id;
        changed = true;
      }
    } else if (state.syncConfig && state.syncConfig.householdId === hhId) {
      // Eigener Account wurde aus diesem Haushalt entfernt → sauber lokal bereinigen
      state.syncConfig.householdId = "";
      state.syncConfig.householdName = "";
      state.syncConfig.cloudRole = "";
      purgeParentOnlyData(state);
      changed = true;
    }

    if (changed) saveState(state);
    return { ok: true, count: res.data.length, changed: changed, myMemberId: myMember ? myMember.id : "", removedSelf: !myMember };
  }

  function purgeParentOnlyData(state) {
    var _prevSupT = _suppressTombstoneDiffV44310; _suppressTombstoneDiffV44310 = true;
    if (!state || typeof state !== "object") return false;
    var purged = false;
    var finKeys = ["einnahmen", "fixkosten", "ausgaben", "vertraege", "sparziele", "budgets", "geplantePosten"];
    state.finanzen = state.finanzen || {};
    finKeys.forEach(function (fk) {
      if (Array.isArray(state.finanzen[fk]) && state.finanzen[fk].length) {
        state.finanzen[fk] = [];
        purged = true;
      }
    });
    var listKeys = ["aufgaben", "kalender", "personalReminders", "objekte", "verleih", "dmsDokumente", "notfallKarte", "zaehler", "lager", "einkauf"];
    listKeys.forEach(function (k) {
      if (Array.isArray(state[k])) {
        var next = state[k].filter(function (it) { return !it || it.visibility !== "parents"; });
        if (next.length !== state[k].length) {
          state[k] = next;
          purged = true;
        }
      }
    });
    if (state.bilder) {
      ["alben", "fotos"].forEach(function (bk) {
        if (Array.isArray(state.bilder[bk])) {
          var nextB = state.bilder[bk].filter(function (it) { return !it || it.visibility !== "parents"; });
          if (nextB.length !== state.bilder[bk].length) {
            state.bilder[bk] = nextB;
            purged = true;
          }
        }
      });
    }
    return purged;
    _suppressTombstoneDiffV44310 = _prevSupT;
    _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(state);
  }

  async function sbAdminUpdateMemberRole(state, targetUserId, newRole) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !targetUserId) return { ok: false, message: "Kein Cloud-Haushalt aktiv" };
    var res = await sbRequest(state, "/rest/v1/rpc/admin_update_member_role", {
      method: "POST",
      body: { p_household_id: hhId, p_target_user_id: targetUserId, p_new_role: newRole }
    });
    if (!res.ok) return res;
    try { await sbSyncHouseholdMembers(state, hhId); } catch (e) {}
    try { await sbPushState(state); } catch (e) {}
    return { ok: true, data: res.data };
  }

  async function sbAdminRemoveHouseholdMember(state, targetUserId) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !targetUserId) return { ok: false, message: "Kein Cloud-Haushalt aktiv" };
    var res = await sbRequest(state, "/rest/v1/rpc/admin_remove_household_member", {
      method: "POST",
      body: { p_household_id: hhId, p_target_user_id: targetUserId }
    });
    if (!res.ok) return res;
    state.deletedMemberIds = Array.isArray(state.deletedMemberIds) ? state.deletedMemberIds : [];
    (state.members || []).forEach(function (m) {
      if (m && m.cloudUserId === targetUserId && state.deletedMemberIds.indexOf(m.id) < 0) {
        state.deletedMemberIds.push(m.id);
      }
    });
    state.members = (state.members || []).filter(function (m) { return !m || m.cloudUserId !== targetUserId; });
    saveState(state);
    try { await sbSyncHouseholdMembers(state, hhId); } catch (e) {}
    try { await sbPushState(state); } catch (e) {}
    return { ok: true, data: res.data };
  }

  async function sbPreviewHouseholdInvite(state, inviteCode) {
    var cleanCode = String(inviteCode || "").trim().toUpperCase();
    var prefixRole = cleanCode.indexOf("K-") === 0 ? "child" : (cleanCode.indexOf("G-") === 0 ? "grandparent" : (cleanCode.indexOf("E-") === 0 ? "parent" : ""));
    if (cleanCode.length < 4) return { ok: false, valid: false, assigned_role: prefixRole };
    var res = await sbRequest(state, "/rest/v1/rpc/preview_household_invite", {
      method: "POST",
      body: { p_invite_code: cleanCode }
    });
    if (res.ok && res.data && typeof res.data === "object") {
      return Object.assign({ ok: true }, res.data);
    }
    // Fallback falls v42.0-SQL noch nicht eingespielt wurde
    if (prefixRole) {
      return { ok: true, valid: true, household_name: "", assigned_role: prefixRole, fallback: true };
    }
    return { ok: false, valid: false, message: res.message || "Code konnte nicht geprüft werden" };
  }

  async function sbLoadMyHousehold(state, preferredHouseholdId) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.user) return { ok: false, message: "Nicht angemeldet" };
    // Sortiere nach is_primary desc (wichtig für Großeltern mit Haupt- & Zweit-Haushalt)
    var memRes = await sbRequest(state, "/rest/v1/household_members?user_id=eq." + encodeURIComponent(sess.user.id) + "&select=household_id,role,display_name,is_primary&order=is_primary.desc,created_at.asc");
    if (!memRes.ok) {
      // Fallback falls is_primary noch nicht existiert
      memRes = await sbRequest(state, "/rest/v1/household_members?user_id=eq." + encodeURIComponent(sess.user.id) + "&select=household_id,role,display_name&order=created_at.asc");
    }
    if (!memRes.ok) return memRes;
    var rows = Array.isArray(memRes.data) ? memRes.data : [];
    if (!rows.length) {
      state.syncConfig.householdId = "";
      state.syncConfig.householdName = "";
      state.syncConfig.inviteCode = "";
      state.syncConfig.inviteCodes = { parent: "", child: "", grandparent: "" };
      state.syncConfig.householdsList = [];
      state.syncConfig.cloudRole = "";
      saveState(state);
      return { ok: true, hasHousehold: false };
    }

    // Alle Haushaltsnamen laden (für Multi-Haushalt-Umschalter z. B. Großeltern)
    var hhIds = rows.map(function (r) { return r.household_id; });
    var hhMap = {};
    var hhAllRes = await sbRequest(state, "/rest/v1/households?id=in.(" + hhIds.map(encodeURIComponent).join(",") + ")&select=id,name,invite_code");
    if (hhAllRes.ok && Array.isArray(hhAllRes.data)) {
      hhAllRes.data.forEach(function (h) { hhMap[h.id] = h; });
    }

    var targetId = preferredHouseholdId || state.syncConfig.householdId;
    var m = rows.find(function (r) { return r.household_id === targetId; }) || rows[0];
    var hh = hhMap[m.household_id] || null;
    var codes = await sbLoadInviteCodes(state, m.household_id);

    state.syncConfig.provider = "supabase";
    state.syncConfig.householdId = m.household_id;
    state.syncConfig.householdName = hh ? hh.name : "Mein Haushalt";
    state.syncConfig.inviteCode = codes.parent || codes.child || (hh ? hh.invite_code : "");
    state.syncConfig.inviteCodes = codes;
    state.syncConfig.cloudRole = m.role || "parent";
    state.syncConfig.householdsList = rows.map(function (r) {
      var hObj = hhMap[r.household_id];
      return {
        id: r.household_id,
        name: hObj ? hObj.name : "Haushalt",
        role: r.role || "parent",
        isPrimary: !!r.is_primary
      };
    });
    saveState(state);
    try { await sbSyncHouseholdMembers(state, m.household_id); } catch (e) {}
    await sbLoadLicenseStatus(state);
    return { ok: true, hasHousehold: true, household: hh, membership: m, households: state.syncConfig.householdsList };
  }

  async function sbSwitchHousehold(state, householdId, makePrimary) {
    if (!householdId) return { ok: false, message: "Keine Haushalts-ID" };
    if (makePrimary) {
      await sbRequest(state, "/rest/v1/rpc/set_primary_household", {
        method: "POST",
        body: { p_household_id: householdId }
      });
    }
    var ld = await sbLoadMyHousehold(state, householdId);
    if (ld.ok && ld.hasHousehold) {
      await sbPullState(state);
      await sbSyncPersonFiles(state, "pull");
      await sbSyncShoppingTable(state, "pull");
    }
    return ld;
  }

  async function sbRotateInviteCode(state, role) {
    var hhId = state.syncConfig && state.syncConfig.householdId;
    if (!hhId) return { ok: false, message: "Kein Haushalt verbunden" };
    var res = await sbRequest(state, "/rest/v1/rpc/rotate_household_invite_code", {
      method: "POST",
      body: { p_household_id: hhId, p_role: role }
    });
    if (!res.ok) return res;
    var codes = await sbLoadInviteCodes(state, hhId);
    state.syncConfig.inviteCodes = codes;
    state.syncConfig.inviteCode = codes.parent || codes.child || state.syncConfig.inviteCode;
    saveState(state);
    return { ok: true, code: res.data, codes: codes };
  }

  async function sbCreateHousehold(state, householdName, displayName) {
    var res = await sbRequest(state, "/rest/v1/rpc/create_household_with_admin", {
      method: "POST",
      body: {
        p_name: String(householdName || "Mein Haushalt").trim(),
        p_display_name: String(displayName || "Admin").trim()
      }
    });
    if (!res.ok) return res;
    var hh = res.data;
    if (displayName && state.members && state.members[0] && state.members[0].name === "Ich") {
      state.members[0].name = String(displayName).trim();
    }
    var ld = await sbLoadMyHousehold(state, hh && hh.id ? hh.id : undefined);
    if (ld.ok && ld.hasHousehold) {
      await sbPushState(state);
      await sbSyncPersonFiles(state, "push");
      await sbSyncShoppingTable(state, "push");
    }
    return ld;
  }

  // Manipulationssicher: sendet KEINE Client-Rolle mehr — der Server weist die Rolle anhand von E-/K-/G-Code zu!
  async function sbJoinHousehold(state, inviteCode, displayName) {
    var cleanCode = String(inviteCode || "").trim().toUpperCase();
    if (!cleanCode) return { ok: false, message: "Bitte Einladungscode eingeben" };
    var res = await sbRequest(state, "/rest/v1/rpc/join_household_by_code", {
      method: "POST",
      body: {
        p_invite_code: cleanCode,
        p_display_name: String(displayName || "Mitglied").trim()
      }
    });
    if (!res.ok) return res;
    var joinedHhId = (typeof res.data === "string") ? res.data : undefined;
    var ld = await sbLoadMyHousehold(state, joinedHhId);
    if (ld.ok && ld.hasHousehold) {
      await sbPullState(state);
      await sbSyncPersonFiles(state, "pull");
      await sbSyncShoppingTable(state, "pull");
    }
    return ld;
  }

  // 6-stelligen Watch-Kopplungscode erzeugen (5 Min. gültig)
  async function sbCreateWatchPairingCode(state) {
    var res = await sbRequest(state, "/rest/v1/rpc/create_watch_pairing_code", {
      method: "POST",
      body: {}
    });
    if (!res.ok) return res;
    var row = Array.isArray(res.data) ? res.data[0] : res.data;
    if (!row || !row.pairing_code) return { ok: false, message: "Kein Code erhalten" };
    return { ok: true, code: row.pairing_code, expiresAt: row.expires_at };
  }

  // Bestandskunden-Umzug (alter Google-Sheet-Key → Supabase-Lizenz)
  async function sbRedeemLegacyLicense(state, legacyKey, displayName) {
    var clean = String(legacyKey || "").trim();
    if (!clean) return { ok: false, message: "Bitte bisherigen Lizenz-Key eingeben" };
    var res = await sbRequest(state, "/rest/v1/rpc/redeem_legacy_license", {
      method: "POST",
      body: { p_legacy_key: clean, p_display_name: String(displayName || "").trim() || null }
    });
    if (!res.ok) return res;
    await sbLoadLicenseStatus(state);
    return { ok: true, license: res.data };
  }

  // Einheitliche Supabase-Einkaufsliste (household_shopping_items — HUB + 360° + Watch)
  function isUuidStr(v) {
    return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.trim());
  }

  function makeShopSourceKey(it) {
    if (it && it.sourceKey) return String(it.sourceKey);
    var org = (it && it.origin === "360") ? "remk360" : ((it && it.origin) || "hub");
    if (org !== "hub" && org !== "remk360" && org !== "watch" && org !== "ki_scan") org = "hub";
    var ph = (it && (it.phase === "mo_mi" || it.phase === "do_so")) ? it.phase : "all";
    return org + "::" + String((it && it.name) || "").toLowerCase().trim() + "::" + ph;
  }

  async function sbToggleShoppingItem(state, item) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !item || !isCloudConnected(state)) return { ok: false };
    try {
      var sess = await sbGetValidSession(state);
      if (!sess || !sess.user) return { ok: false };
      var now = nowIso();
      var patchBody = {
        checked: !!item.checked,
        checked_at: item.checked ? now : null,
        checked_by: item.checked ? sess.user.id : null,
        updated_at: now
      };
      if (item.sbId && isUuidStr(item.sbId)) {
        return await sbRequest(state, "/rest/v1/household_shopping_items?id=eq." + encodeURIComponent(item.sbId) + "&household_id=eq." + encodeURIComponent(hhId), {
          method: "PATCH",
          headers: { "Prefer": "return=minimal" },
          body: patchBody
        });
      }
      var skey = makeShopSourceKey(item);
      item.sourceKey = skey;
      return await sbRequest(state, "/rest/v1/household_shopping_items?household_id=eq." + encodeURIComponent(hhId) + "&source_key=eq." + encodeURIComponent(skey), {
        method: "PATCH",
        headers: { "Prefer": "return=minimal" },
        body: patchBody
      });
    } catch (e) {
      return { ok: false };
    }
  }

  async function sbDeleteShoppingItem(state, item) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !item || !isCloudConnected(state)) return { ok: false };
    try {
      if (item.sbId && isUuidStr(item.sbId)) {
        return await sbRequest(state, "/rest/v1/household_shopping_items?id=eq." + encodeURIComponent(item.sbId) + "&household_id=eq." + encodeURIComponent(hhId), {
          method: "DELETE",
          headers: { "Prefer": "return=minimal" }
        });
      }
      var skey = makeShopSourceKey(item);
      return await sbRequest(state, "/rest/v1/household_shopping_items?household_id=eq." + encodeURIComponent(hhId) + "&source_key=eq." + encodeURIComponent(skey), {
        method: "DELETE",
        headers: { "Prefer": "return=minimal" }
      });
    } catch (e) {
      return { ok: false };
    }
  }

  async function sbSyncShoppingTable(state, mode) {
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !isCloudConnected(state) || (state.syncConfig && state.syncConfig.cloudRole === "grandparent")) return { ok: false };
    try {
      var sess = await sbGetValidSession(state);
      if (!sess || !sess.user) return { ok: false };
      if (mode === "push") {
        var list = Array.isArray(state.einkauf) ? state.einkauf : [];
        var openItems = list.filter(function (it) { return it && it.name && !it.checked; }).map(function (it) {
          var org = (it.origin === "360") ? "remk360" : (it.origin || "hub");
          if (org !== "hub" && org !== "remk360" && org !== "watch" && org !== "ki_scan") org = "hub";
          var skey = makeShopSourceKey(it);
          it.sourceKey = skey;
          return {
            name: String(it.name).trim(),
            amount: String(it.amount || (it.qty ? (it.qty + " " + (it.unit || "Stk")) : "")),
            department: String(it.dept || it.category || "Sonstiges"),
            phase: (it.phase === "mo_mi" || it.phase === "do_so") ? it.phase : "all",
            origin: org,
            sourceKey: skey
          };
        });
        var shopTasks = [];
        if (openItems.length) {
          shopTasks.push(sbRequest(state, "/rest/v1/rpc/upsert_shopping_items_batch", {
            method: "POST",
            body: { p_household_id: hhId, p_items: openItems }
          }));
        }
        // Auch lokal abgehakte Artikel bidirektional parallel in household_shopping_items abhaken (v45.1.3)
        var checkedItems = list.filter(function (it) { return it && it.name && it.checked && (it.sbId || it.sourceKey || it._localTouchAt); });
        if (checkedItems.length) {
          checkedItems.forEach(function (cItem) {
            shopTasks.push(sbToggleShoppingItem(state, cItem).catch(function () {}));
          });
        }
        if (shopTasks.length) await Promise.all(shopTasks);
        return { ok: true };
      } else {
        var res = await sbRequest(state, "/rest/v1/household_shopping_items?household_id=eq." + encodeURIComponent(hhId) + "&order=updated_at.desc&limit=200");
        if (res.ok && Array.isArray(res.data)) {
          state.einkauf = Array.isArray(state.einkauf) ? state.einkauf : [];
          var bySbId = {}, bySkey = {}, byName = {};
          state.einkauf.forEach(function (e) {
            if (!e) return;
            if (e.sbId) bySbId[e.sbId] = e;
            if (isUuidStr(e.id)) bySbId[e.id] = e;
            if (e.sourceKey) bySkey[e.sourceKey] = e;
            if (e.name) byName[String(e.name).toLowerCase().trim()] = e;
          });
          var changed = false;
          res.data.forEach(function (row) {
            if (!row || !row.name) return;
            var key = String(row.name).toLowerCase().trim();
            var match = bySbId[row.id] || (row.source_key && bySkey[row.source_key]) || byName[key];
            var remoteTs = row.updated_at ? Date.parse(row.updated_at) : 0;
            if (match) {
              if (!match.sbId) match.sbId = row.id;
              if (!match.sourceKey && row.source_key) match.sourceKey = row.source_key;
              var localTs = match._localTouchAt || 0;
              if (remoteTs > localTs) {
                if (!!match.checked !== !!row.checked) {
                  match.checked = !!row.checked;
                  changed = true;
                }
                if (row.amount && row.amount !== match.amount) {
                  var p = parseAmountParts(row.amount);
                  match.amount = row.amount;
                  match.qty = p.qty;
                  match.unit = p.unit;
                  changed = true;
                }
                if (row.department && !match.dept) {
                  match.dept = row.department;
                  changed = true;
                }
              }
            } else if (!row.checked) {
              var parts = parseAmountParts(row.amount || "1 Stk");
              var pb = getPriceEntry(state, row.name);
              var newItem = {
                id: uid("shsb"),
                sbId: row.id,
                sourceKey: row.source_key || makeShopSourceKey({ name: row.name, origin: row.origin, phase: row.phase }),
                name: row.name,
                amount: row.amount || formatAmountParts(parts.qty, parts.unit),
                qty: parts.qty,
                unit: parts.unit,
                store: (pb && pb.lastStore) ? pb.lastStore : "Supermarkt",
                dept: row.department || (pb && pb.lastDept) || "Sonstiges",
                phase: row.phase || "all",
                estPrice: (pb && pb.basePrice > 0) ? pb.basePrice : null,
                actualPrice: null,
                isPromo: false,
                priceMode: (pb && pb.priceMode) ? pb.priceMode : "unit",
                promoOnly: false,
                checked: false,
                origin: row.origin === "remk360" ? "360" : (row.origin || "hub"),
                targetLocation: (pb && pb.lastLoc) ? pb.lastLoc : "Vorrat",
                visibility: "family"
              };
              state.einkauf.push(newItem);
              bySbId[row.id] = newItem;
              byName[key] = newItem;
              changed = true;
            }
          });
          if (changed) saveState(state);
        }
        return res;
      }
    } catch (e) {
      return { ok: false };
    }
  }

  // 1-Klick-Plan-Sharing im HUB (household_shared_plans)
  async function sbLoadSharedPlans(state) {
    var hhId = state.syncConfig && state.syncConfig.householdId;
    if (!hhId || !isCloudConnected(state)) return { ok: false, plans: [] };
    var res = await sbRequest(state, "/rest/v1/household_shared_plans?household_id=eq." + encodeURIComponent(hhId) + "&order=pinned.desc,updated_at.desc&limit=30");
    return { ok: !!res.ok, plans: (res.ok && Array.isArray(res.data)) ? res.data : [] };
  }

  async function sbSharePlanToHub(state, planMeta) {
    var sess = await sbGetValidSession(state);
    var hhId = state.syncConfig && state.syncConfig.householdId;
    if (!sess || !sess.user || !hhId) return { ok: false, message: "Bitte zuerst in der EU-Cloud anmelden" };
    return await sbRequest(state, "/rest/v1/household_shared_plans", {
      method: "POST",
      headers: { "Prefer": "return=representation" },
      body: {
        household_id: hhId,
        created_by: sess.user.id,
        creator_name: planMeta.creatorName || "Mitglied",
        plan_type: planMeta.planType || "training",
        title: planMeta.title || "Geteilter Plan",
        description: planMeta.description || "",
        audience_tag: planMeta.audienceTag || "all",
        adapt_rules: planMeta.adaptRules || { scaleCalories: true, scaleWeights: true, applyJointFilter: true, applyAgeFilter: true },
        plan_payload: planMeta.planPayload || {},
        pinned: !!planMeta.pinned
      }
    });
  }

  // RE:MK Study Förder-Deck in study_decks_inbox senden
  async function sbPushStudyDeckInbox(state, targetUserId, title, subject, deckPayload) {
    var sess = await sbGetValidSession(state);
    var hhId = state.syncConfig && state.syncConfig.householdId;
    if (!sess || !sess.user || !hhId) return { ok: false };
    return await sbRequest(state, "/rest/v1/study_decks_inbox", {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: {
        household_id: hhId,
        target_user_id: targetUserId || sess.user.id,
        created_by: sess.user.id,
        title: title,
        subject: subject || "Allgemein",
        deck_payload: deckPayload || {},
        status: "pending"
      }
    });
  }

  // Personen-Akten getrennt in person_file_buckets + person_file_shares synchronisieren (NIEMALS im Finanz-Bucket!)
  async function sbSyncPersonFiles(state, mode) {
    var sess = await sbGetValidSession(state);
    var hhId = state && state.syncConfig && state.syncConfig.householdId;
    if (!sess || !sess.user || !hhId) return { ok: false };
    try {
      if (mode === "push") {
        var akten = state.personenAkten || {};
        var keys = Object.keys(akten);
        var nowTs = nowIso();
        var batchRows = [];
        keys.forEach(function (pk) {
          var f = akten[pk];
          if (!f) return;
          var roleVal = (f.personRole === "admin" || f.personRole === "parent" || f.personRole === "child" || f.personRole === "grandparent") ? f.personRole : "adult";
          var scopeVal = (f.shareScope === "parents" || f.shareScope === "family") ? f.shareScope : "private";
          var mOwn = (state.members || []).find(function (x) { return x && x.id === pk; });
          var ownerUid = (roleVal === "child")
            ? ((mOwn && isUuidStr(mOwn.cloudUserId)) ? mOwn.cloudUserId : (isUuidStr(f.ownerUserId) ? f.ownerUserId : null))
            : (isUuidStr(f.ownerUserId) ? f.ownerUserId : sess.user.id);
          batchRows.push({
            household_id: hhId,
            person_key: pk,
            owner_user_id: ownerUid,
            person_role: roleVal,
            share_scope: scopeVal,
            child_view_enabled: f.childViewEnabled !== false,
            education_json: Array.isArray(f.education) ? f.education : [],
            sport_json: Array.isArray(f.sport) ? f.sport : [],
            notes_json: (f.notes && typeof f.notes === "object") ? f.notes : {},
            updated_by: sess.user.id,
            updated_at: nowTs
          });
        });
        if (!batchRows.length) return { ok: true };
        var upRes = await sbRequest(state, "/rest/v1/person_file_buckets?on_conflict=household_id,person_key", {
          method: "POST",
          headers: { "Prefer": "resolution=merge-duplicates,return=representation" },
          body: batchRows
        });
        var savedByKey = {};
        if (upRes.ok && Array.isArray(upRes.data)) {
          upRes.data.forEach(function (sr) { if (sr && sr.person_key && sr.id) savedByKey[sr.person_key] = sr.id; });
        }
        var allShares = [];
        keys.forEach(function (pk) {
          var f = akten[pk];
          if (!f) return;
          var fileId = savedByKey[pk] || f._sbFileId || null;
          if (!fileId) return;
          f._sbFileId = fileId;
          var shares = Array.isArray(f.shares) ? f.shares : [];
          shares.forEach(function (s) {
            if (!s) return;
            var mem = (state.members || []).find(function (m) { return m.id === s.memberId; });
            var targetUid = (mem && isUuidStr(mem.cloudUserId) && mem.cloudUserId) || (isUuidStr(s.sharedWithUserId) && s.sharedWithUserId) || (isUuidStr(s.memberId) && s.memberId) || null;
            if (!targetUid) return;
            allShares.push({
              file_id: fileId,
              household_id: hhId,
              shared_with_user_id: targetUid,
              can_education: !!s.canEducation,
              can_sport: !!s.canSport,
              can_notes: !!s.canNotes,
              can_edit: !!s.canEdit,
              created_by: sess.user.id
            });
          });
        });
        if (allShares.length) {
          await sbRequest(state, "/rest/v1/person_file_shares?on_conflict=file_id,shared_with_user_id", {
            method: "POST",
            headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
            body: allShares
          });
        }
        return { ok: true };
      } else {
        var pfPair = await Promise.all([
          sbRequest(state, "/rest/v1/person_file_buckets?household_id=eq." + encodeURIComponent(hhId)),
          sbRequest(state, "/rest/v1/person_file_shares?household_id=eq." + encodeURIComponent(hhId))
        ]);
        var res = pfPair[0];
        var shRes = pfPair[1];
        var sharesByFile = {};
        if (shRes && shRes.ok && Array.isArray(shRes.data)) {
          shRes.data.forEach(function (sr) {
            if (!sr || !sr.file_id) return;
            sharesByFile[sr.file_id] = sharesByFile[sr.file_id] || [];
            var mem = (state.members || []).find(function (m) { return m.cloudUserId === sr.shared_with_user_id || m.id === sr.shared_with_user_id; });
            sharesByFile[sr.file_id].push({
              memberId: mem ? mem.id : sr.shared_with_user_id,
              sharedWithUserId: sr.shared_with_user_id,
              memberName: mem ? mem.name : "Mitglied",
              canEducation: !!sr.can_education,
              canSport: !!sr.can_sport,
              canNotes: !!sr.can_notes,
              canEdit: !!sr.can_edit
            });
          });
        }
        if (res.ok && Array.isArray(res.data)) {
          state.personenAkten = state.personenAkten || {};
          res.data.forEach(function (row) {
            if (!row || !row.person_key) return;
            var prevFile = state.personenAkten[row.person_key] || {};
            var prevShares = prevFile.shares || [];
            var cloudShares = sharesByFile[row.id] || [];
            var delE = Array.isArray(prevFile.deletedEduIds) ? prevFile.deletedEduIds : [];
            var delS = Array.isArray(prevFile.deletedSportIds) ? prevFile.deletedSportIds : [];
            var rowEdu = Array.isArray(row.education_json) ? row.education_json : [];
            var rowSp = Array.isArray(row.sport_json) ? row.sport_json : [];
            var keepLoc = String(prevFile.updatedAt || "") > String(row.updated_at || "");
            var finalEdu = (keepLoc ? mergeById([rowEdu, prevFile.education || []]) : rowEdu).filter(function (x) { return x && delE.indexOf(x.id) < 0; });
            var finalSp = (keepLoc ? mergeById([rowSp, prevFile.sport || []]) : rowSp).filter(function (x) { return x && delS.indexOf(x.id) < 0; });
            state.personenAkten[row.person_key] = {
              _sbFileId: row.id,
              personKey: row.person_key,
              ownerUserId: row.owner_user_id || prevFile.ownerUserId || null,
              personRole: row.person_role || prevFile.personRole || "adult",
              shareScope: row.share_scope || prevFile.shareScope || "private",
              childViewEnabled: row.child_view_enabled !== false,
              shares: cloudShares.length ? cloudShares : prevShares,
              deletedEduIds: delE,
              deletedSportIds: delS,
              education: finalEdu,
              sport: finalSp,
              notes: (row.notes_json && typeof row.notes_json === "object") ? row.notes_json : { talks: [], packlists: [], sizes: {}, emergency: {}, club: {} },
              updatedAt: keepLoc ? prevFile.updatedAt : (row.updated_at || nowIso())
            };
          });
          saveState(state);
        }
        return res;
      }
    } catch (e) {
      return { ok: false };
    }
  }

  // ============================================================================
  // RE:MK v41.8 — ECHTZEIT-PUSH (FCM) & AUTO-STUPSER (Supabase RPC + Edge Function)
  // ============================================================================
  // ============================================================================
  // RE:MK v41.9 — GEMINI SPRACHSTEUERUNG (EU Edge Function + Offline-Fallback)
  // ============================================================================
  async function sbParseVoiceCommand(state, transcript, activeUserId) {
    var txt = String(transcript || "").trim();
    if (txt.length < 2) return { ok: false, message: "Sprachbefehl zu kurz" };
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token) {
      return { ok: false, offline: true, message: "Nicht in der EU-Cloud angemeldet" };
    }
    var members = (state.members || []).map(function (m) {
      return { id: m.id, name: m.name, role: m.role };
    });
    var assets = (state.objekte || []).slice(0, 40).map(function (o) {
      return { id: o.id, name: o.name };
    });
    return await sbRequest(state, "/functions/v1/voice-command", {
      method: "POST",
      body: {
        transcript: txt,
        activeUserId: activeUserId || (state && state.activeUserId) || "",
        members: members,
        assets: assets
      }
    });
  }

  var _hubPhotoAiBusyV4511 = false;
  var _hubPhotoAiTimerV4511 = null;

  function showHubPhotoAiOverlayV4511(kind) {
    try {
      var labels = {
        meter: "Zählerstand wird ausgelesen…",
        receipt: "Beleg wird ausgelesen…",
        event: "Termin wird aus Foto erkannt…",
        nameplate: "Typenschild wird ausgelesen…",
        timetable: "Stundenplan wird ausgelesen…",
        shopping: "Einkaufszettel wird erkannt…"
      };
      var el = document.getElementById("remk-v4511-hub-busy");
      if (!el) {
        el = document.createElement("div");
        el.id = "remk-v4511-hub-busy";
        el.className = "v4511-busy-backdrop";
        document.body.appendChild(el);
      }
      var startMs = Date.now();
      el.innerHTML =
        '<div class="v4511-busy-card">' +
          '<div class="v4511-spinner"></div>' +
          '<div class="v4511-busy-title">' + esc(labels[kind] || "Foto-KI analysiert…") + '</div>' +
          '<div class="v4511-busy-sub" id="remk-v4511-hub-sec">Bitte kurz warten und nicht erneut tippen (1 Sek.)</div>' +
        '</div>';
      el.classList.add("open");
      clearInterval(_hubPhotoAiTimerV4511);
      _hubPhotoAiTimerV4511 = setInterval(function () {
        var sEl = document.getElementById("remk-v4511-hub-sec");
        if (!sEl) { clearInterval(_hubPhotoAiTimerV4511); _hubPhotoAiTimerV4511 = null; return; }
        var sec = Math.max(1, Math.round((Date.now() - startMs) / 1000));
        sEl.textContent = "Bitte kurz warten und nicht erneut tippen (" + sec + " Sek.)";
      }, 1000);
    } catch (e) {}
  }

  function hideHubPhotoAiOverlayV4511() {
    clearInterval(_hubPhotoAiTimerV4511);
    _hubPhotoAiTimerV4511 = null;
    try {
      var el = document.getElementById("remk-v4511-hub-busy");
      if (el) el.classList.remove("open");
    } catch (e) {}
  }

  async function sbScanPhotoWithAi(state, dataUrl, kind, contextHint) {
    if (_hubPhotoAiBusyV4511) {
      return { ok: false, busy: true, message: "Foto-KI arbeitet bereits — bitte kurz warten." };
    }
    if (!dataUrl || String(dataUrl).indexOf("data:image/") !== 0) {
      return { ok: false, message: "Kein gültiges Bild ausgewählt." };
    }
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token) {
      return { ok: false, offline: true, message: "Für Foto-KI bitte in der EU-Cloud anmelden." };
    }
    _hubPhotoAiBusyV4511 = true;
    showHubPhotoAiOverlayV4511(kind || "auto");
    try {
      var res = await sbRequest(state, "/functions/v1/photo-scan", {
        method: "POST",
        body: {
          kind: kind || "auto",
          dataUrl: dataUrl,
          todayIso: todayIso(0),
          contextHint: String(contextHint || "").slice(0, 300)
        }
      });
      if (res && res.ok && res.data && res.data.ok) {
        return {
          ok: true,
          kind: res.data.kind || kind || "auto",
          confidence: res.data.confidence || 0.85,
          summary: res.data.summary || "Werte aus Foto erkannt",
          data: res.data.data || {}
        };
      }
      var errMsg = (res && res.data && res.data.error) || (res && res.message) || "Foto-KI aktuell nicht verfügbar";
      return { ok: false, limitReached: !!(res && res.data && res.data.limitReached), message: errMsg };
    } finally {
      _hubPhotoAiBusyV4511 = false;
      hideHubPhotoAiOverlayV4511();
    }
  }

  function parseVoiceCommandOffline(state, transcript, activeUserId) {
    var raw = String(transcript || "").trim();
    if (!raw) return { ok: false, actions: [], summary: "" };
    var members = (state && state.members) || [];
    var assets = (state && state.objekte) || [];
    var meId = activeUserId || (state && state.activeUserId) || (members[0] && members[0].id) || "u_papa";

    // Mehrfachbefehle grob an " und " trennen, wenn dahinter ein klares Stichwort folgt
    var clauses = raw.split(/\s+und\s+(?=(?:setz|pack|kauf|erinner|termin|aufgabe|notiz|alle\s+\d|einkauf))/i)
      .map(function (s) { return s.trim(); }).filter(Boolean);
    if (!clauses.length) clauses = [raw];

    function detectDate(txt) {
      var low = txt.toLowerCase();
      if (/\bübermorgen\b/.test(low)) return todayIso(2);
      if (/\bmorgen\b/.test(low)) return todayIso(1);
      if (/\bheute\b/.test(low)) return todayIso(0);
      var mIn = low.match(/\bin\s+(\d{1,2})\s+tag/);
      if (mIn) return todayIso(parseInt(mIn[1], 10) || 1);
      var wdays = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
      for (var w = 0; w < wdays.length; w++) {
        if (low.indexOf(wdays[w]) >= 0) {
          var now = new Date();
          var diff = (w - now.getDay() + 7) % 7;
          if (diff === 0) diff = 7;
          return todayIso(diff);
        }
      }
      var mDot = low.match(/\b(\d{1,2})\.(\d{1,2})\.(?:(\d{2,4}))?/);
      if (mDot) {
        var dd = mDot[1].length < 2 ? "0" + mDot[1] : mDot[1];
        var mm = mDot[2].length < 2 ? "0" + mDot[2] : mDot[2];
        var yy = mDot[3] ? (mDot[3].length === 2 ? "20" + mDot[3] : mDot[3]) : String(new Date().getFullYear());
        return yy + "-" + mm + "-" + dd;
      }
      return todayIso(0);
    }

    function detectTime(txt) {
      var m = txt.match(/\b(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr\b/i);
      if (!m) m = txt.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
      if (!m) return "";
      var hh = String(parseInt(m[1], 10)); if (hh.length < 2) hh = "0" + hh;
      var mm = m[2] ? m[2] : "00";
      return hh + ":" + mm;
    }

    function detectAssignees(txt) {
      var low = txt.toLowerCase();
      var found = [];
      members.forEach(function (m) {
        if (!m || !m.name) return;
        var nm = m.name.toLowerCase().split(" ")[0];
        if (nm.length >= 2 && low.indexOf(nm) >= 0) found.push(m.id);
      });
      if (!found.length && /\b(meine\s+frau|frau|partnerin|mama)\b/.test(low)) {
        var par = members.find(function (m) { return m.id !== meId && (m.role === "parent" || m.role === "admin"); });
        if (par) found.push(par.id);
      }
      if (!found.length && /\b(kind|kinder|sohn|tochter)\b/.test(low)) {
        var kid = members.find(function (m) { return m.role === "child"; });
        if (kid) found.push(kid.id);
      }
      return found.length ? found : [meId];
    }

    function detectAsset(txt) {
      var low = txt.toLowerCase();
      var hit = assets.find(function (a) { return a && a.name && a.name.length >= 3 && low.indexOf(a.name.toLowerCase()) >= 0; });
      return hit ? hit.id : "";
    }

    var actions = clauses.map(function (cl) {
      var low = cl.toLowerCase();
      var vis = /\b(privat|nur\s+für\s+mich)\b/.test(low) ? "private" : (/\bnur\s+eltern\b/.test(low) ? "parents" : "family");

      // 1. Einkauf erkennen
      if (/\b(einkaufsliste|einkauf|kaufen|baumarkt|supermarkt|drogerie|pack\s+.+\s+auf\s+die\s+liste|setz\s+.+\s+auf\s+den\s+einkauf)\b/.test(low)) {
        var cleanShop = cl
          .replace(/^(bitte\s+)?(setz(?:e)?|pack(?:e)?|schreib(?:e)?|tu(?:e)?|kaufe?n?|einkauf(?:sliste)?:?)\s*/i, "")
          .replace(/\s*(auf\s+die\s+einkaufsliste|auf\s+den\s+einkauf|für\s+den\s+baumarkt|im\s+baumarkt|im\s+supermarkt|einkaufen|kaufen)\s*$/i, "")
          .trim() || cl;
        var isBaumarkt = /\b(baumarkt|tapete|kleister|schraub|farbe|pinsel|dübel|filter)\b/.test(low);
        return {
          kind: "shopping",
          name: cleanShop.charAt(0).toUpperCase() + cleanShop.slice(1),
          amount: "1 Stk",
          store: isBaumarkt ? "Baumarkt" : "Supermarkt",
          dept: isBaumarkt ? "Baumarkt" : "Vorrat"
        };
      }

      var dt = detectDate(cl);
      var tm = detectTime(cl);
      var ppl = detectAssignees(cl);

      // 2. Kalender-Termin erkennen (Uhrzeit oder Stichwort Termin/Arzt/Turnen/Training)
      if (tm || /\b(termin|arzt|zahnarzt|elternabend|turnen|training|geburtstag|treffen)\b/.test(low)) {
        var cleanEv = cl
          .replace(/^(bitte\s+)?(neuer\s+)?(termin:?|erinner(?:e)?\s+\S+\s+an(?:s)?\s+|trag(?:e)?\s+ein:?)\s*/i, "")
          .replace(/\b(heute|morgen|übermorgen|um\s+\d{1,2}(?::\d{2})?\s*uhr)\b/gi, "")
          .replace(/\s{2,}/g, " ").trim() || cl;
        return {
          kind: "event",
          title: cleanEv.charAt(0).toUpperCase() + cleanEv.slice(1),
          date: dt,
          time: tm || "16:00",
          category: /\b(arzt|zahnarzt)\b/.test(low) ? "Arzt" : (/\b(turnen|training|fußball|verein)\b/.test(low) ? "Verein" : "Familie"),
          visibility: vis,
          personIds: ppl
        };
      }

      // 3. Aufgabe (inkl. Serie & Auto-Stupser)
      var rec = "once", recEvery = 1, recUnit = "days";
      var mRec = low.match(/alle\s+(\d{1,3})\s*(tag|woche|monat|jahr)/);
      if (mRec) {
        recEvery = Math.max(1, parseInt(mRec[1], 10) || 1);
        var uW = mRec[2];
        recUnit = uW.indexOf("woche") === 0 ? "weeks" : (uW.indexOf("monat") === 0 ? "months" : (uW.indexOf("jahr") === 0 ? "years" : "days"));
        rec = recEvery > 1 ? "custom" : (recUnit === "days" ? "daily" : (recUnit === "weeks" ? "weekly" : (recUnit === "months" ? "monthly" : "yearly")));
      } else if (/\btäglich\b/.test(low)) { rec = "daily"; recUnit = "days"; }
      else if (/\bwöchentlich\b/.test(low)) { rec = "weekly"; recUnit = "weeks"; }
      else if (/\bmonatlich\b/.test(low)) { rec = "monthly"; recUnit = "months"; }

      var nudgeMode = "none", nudgeMin = 120;
      if (/\b(anstupsen|stupser|erinner)\b/.test(low)) {
        nudgeMode = /\balle\s+\d+\s*(std|stund|min)\b/.test(low) ? "interval" : "once_delay";
        var mNH = low.match(/(?:alle|nach)\s+(\d{1,2})\s*(std|stund)/);
        if (mNH) nudgeMin = Math.max(30, (parseInt(mNH[1], 10) || 2) * 60);
      }

      var cleanTask = cl
        .replace(/^(bitte\s+)?(neue\s+)?(aufgabe:?|todo:?|erinner(?:e)?\s+)/i, "")
        .replace(/\b(alle\s+\d+\s*(?:tage?n?|wochen?|monate?n?|jahre?n?)|heute|morgen|übermorgen)\b/gi, "")
        .replace(/\s{2,}/g, " ").trim() || cl;

      return {
        kind: "task",
        title: cleanTask.charAt(0).toUpperCase() + cleanTask.slice(1),
        assigneeIds: ppl,
        dueAt: dt,
        priority: /\b(dringend|sofort|wichtig)\b/.test(low) ? "high" : "normal",
        visibility: vis,
        recurrence: rec,
        recEvery: recEvery,
        recUnit: rec === "once" ? "" : recUnit,
        recMode: "fixed",
        nudgeMode: nudgeMode,
        nudgeIntervalMin: nudgeMin,
        nudgeMaxCount: 3,
        assetId: detectAsset(cl),
        checklist: []
      };
    });

    return { ok: true, provider: "offline", actions: actions, summary: "Lokal erkannt (" + actions.length + " Aktion" + (actions.length === 1 ? "" : "en") + ")" };
  }

  async function sbRegisterPushToken(state, token, deviceName) {
    var tok = String(token || "").trim();
    if (tok.length < 20) return { ok: false };
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.user) return { ok: false, needsLogin: true };
    try {
      localStorage.setItem("remk_fcm_token_v418", tok);
    } catch (e) {}
    return await sbRequest(state, "/rest/v1/rpc/register_push_token", {
      method: "POST",
      body: {
        p_token: tok,
        p_platform: "android",
        p_device_name: String(deviceName || "Android HUB").slice(0, 60)
      }
    });
  }

  async function sbSendTaskPush(state, payload) {
    var sess = await sbGetValidSession(state);
    var cfg = (state && state.syncConfig) || {};
    if (!sess || !sess.access_token) return { ok: false, offline: true, message: "Nicht in der EU-Cloud angemeldet" };
    var bodyObj = Object.assign({
      householdId: cfg.householdId || ""
    }, payload || {});
    return await sbRequest(state, "/functions/v1/send-push", {
      method: "POST",
      body: bodyObj
    });
  }

  function applyQuietHoursLocal(dt) {
    if (!dt || isNaN(dt.getTime())) return dt;
    var mins = dt.getHours() * 60 + dt.getMinutes();
    if (mins >= 1230) {
      // Nach 20:30 -> auf 07:30 am nächsten Morgen verschieben
      var nxt = new Date(dt.getTime());
      nxt.setDate(nxt.getDate() + 1);
      nxt.setHours(7, 30, 0, 0);
      return nxt;
    }
    if (mins < 450) {
      // Vor 07:30 -> auf 07:30 desselben Morgens verschieben
      var morn = new Date(dt.getTime());
      morn.setHours(7, 30, 0, 0);
      return morn;
    }
    return dt;
  }

  function buildLocalDateTime(isoDate, hhmm) {
    var dStr = String(isoDate || todayIso(0)).slice(0, 10);
    var tStr = /^\d{2}:\d{2}$/.test(String(hhmm || "")) ? String(hhmm) : "14:30";
    var dp = dStr.split("-").map(function (x) { return parseInt(x, 10); });
    var tp = tStr.split(":").map(function (x) { return parseInt(x, 10); });
    return new Date(dp[0], dp[1] - 1, dp[2], tp[0], tp[1], 0, 0);
  }

  async function sbSyncTaskNudge(state, task, creatorName, targetCloudIds) {
    var cfg = (state && state.syncConfig) || {};
    if (!cfg.householdId || !task || !task.id) return { ok: false };
    var mode = task.nudgeMode || "none";
    if (mode === "none" || !Array.isArray(targetCloudIds) || !targetCloudIds.length) {
      return await sbCancelTaskNudge(state, task.id, "cancelled");
    }
    var intervalMin = Math.max(15, parseInt(task.nudgeIntervalMin || 120, 10) || 120);
    var maxCount = Math.max(1, Math.min(10, parseInt(task.nudgeMaxCount || 3, 10) || 3));
    var chosenTime = /^\d{2}:\d{2}$/.test(String(task.nudgeTime || "")) ? String(task.nudgeTime) : "14:30";
    var today = todayIso(0);
    var hasValidDue = !!(task.dueAt && /^\d{4}-\d{2}-\d{2}$/.test(String(task.dueAt).slice(0, 10)));
    var dueDate = hasValidDue ? String(task.dueAt).slice(0, 10) : today;
    var isFutureDue = hasValidDue && dueDate > today;
    var targetDt;

    if (mode === "once_due") {
      targetDt = buildLocalDateTime(dueDate, chosenTime);
      if (isNaN(targetDt.getTime()) || targetDt.getTime() < Date.now() + 300000) {
        targetDt = new Date(Date.now() + 60 * 60 * 1000);
      }
      maxCount = 1;
    } else if (isFutureDue) {
      // v43.3 Serien-Stupser-Fix: Zukünftige Folge-Aufgaben starten ERST am neuen Fälligkeitstag zur gewählten Uhrzeit!
      targetDt = buildLocalDateTime(dueDate, chosenTime);
      if (mode === "once_delay") maxCount = 1;
    } else {
      targetDt = new Date(Date.now() + intervalMin * 60 * 1000);
      if (mode === "once_delay") maxCount = 1;
    }
    targetDt = applyQuietHoursLocal(targetDt);
    var nextRunIso = targetDt.toISOString();
    return await sbRequest(state, "/rest/v1/rpc/upsert_task_nudge", {
      method: "POST",
      body: {
        p_household_id: cfg.householdId,
        p_task_id: String(task.id),
        p_task_title: String(task.title || "Aufgabe").slice(0, 120),
        p_visibility: String(task.visibility || "family"),
        p_creator_name: String(creatorName || "Familie").slice(0, 60),
        p_target_user_ids: targetCloudIds,
        p_nudge_mode: mode,
        p_interval_minutes: intervalMin,
        p_max_count: maxCount,
        p_next_run_at: nextRunIso,
        p_quiet_start_min: 1230,
        p_quiet_end_min: 450
      }
    });
  }

  async function sbCancelTaskNudge(state, taskId, reason) {
    var cfg = (state && state.syncConfig) || {};
    if (!cfg.householdId || !taskId) return { ok: false };
    return await sbRequest(state, "/rest/v1/rpc/cancel_task_nudge", {
      method: "POST",
      body: {
        p_household_id: cfg.householdId,
        p_task_id: String(taskId),
        p_reason: reason || "completed"
      }
    });
  }

  async function sbSendFeedback(state, moduleKey, message) {
    var msg = String(message || "").trim();
    if (!msg) return { ok: false, message: "Bitte Feedback-Text eingeben" };
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.user) {
      return { ok: false, needsLogin: true, message: "Ohne Cloud-Konto per E-Mail senden" };
    }
    var res = await sbRequest(state, "/rest/v1/beta_feedback", {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: {
        user_id: sess.user.id,
        module_key: String(moduleKey || "hub"),
        app_version: "v41.4",
        message: msg
      }
    });
    return res;
  }

  function bucketOfVisibility(vis, defaultBucket) {
    if (vis === "private") return "private";
    if (vis === "parents") return "parents";
    if (vis === "extended") return "extended";
    return defaultBucket || "family";
  }

  function hasGrandparentRef(state, idList) {
    if (!state || !Array.isArray(state.members) || !Array.isArray(idList) || !idList.length) return false;
    return idList.some(function (pid) {
      var m = state.members.find(function (x) { return x && x.id === pid; });
      return m && m.role === "grandparent";
    });
  }

  function splitArrayByVis(arr, defaultBucket, state, allowExtended) {
    var out = { family: [], extended: [], parents: [], private: [] };
    (arr || []).forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var vis = item.visibility;
      if (allowExtended && vis !== "private" && vis !== "parents") {
        if (vis === "extended" || hasGrandparentRef(state, item.personIds) || hasGrandparentRef(state, item.assignees)) {
          out.extended.push(item);
          return;
        }
      }
      var b = bucketOfVisibility(vis, defaultBucket);
      if (b === "extended" && !allowExtended) b = "family";
      out[b].push(item);
    });
    return out;
  }

  function buildMinimalExtendedMembers(members) {
    return (members || []).filter(Boolean).map(function (m) {
      return {
        id: m.id,
        name: m.name,
        role: m.role,
        color: m.color,
        avatar: m.avatar || "",
        birthDate: m.birthDate || "",
        cloudUserId: m.cloudUserId || ""
      };
    });
  }

  function splitStateIntoBuckets(state) {
    var family = {
      members: state.members || [],
      deletedMemberIds: Array.isArray(state.deletedMemberIds) ? state.deletedMemberIds.slice(-100) : [],
      deletedItemIds: pruneTombstoneMapV44310(ensureDeletedItemIdsV44310(state).family, TOMBSTONE_MAX_PER_BUCKET_V44310),
      childStudyBackups: (function () {
        if (!canUseFeature(state, "cloud_auto_backup")) return {};
        var outSt = {};
        (state.members || []).forEach(function (m) {
          if (!m || m.role !== "child" || !m.id) return;
          try {
            var rawS = localStorage.getItem(safeStudyStorageKeyV44310(m.id));
            if (!rawS) return;
            var snap = buildCompactStudySnapshotV44310(JSON.parse(rawS), true);
            if (snap) outSt[m.id] = snap;
          } catch (e) {}
        });
        return outSt;
      })(),
      rundgaenge: state.rundgaenge || [],
      priceBook: state.priceBook || {},
      customTerms: state.customTerms || {},
      calendarLayers: state.calendarLayers || [],
      kidsTimetables: state.kidsTimetables || {},
      kidsAllowance: state.kidsAllowance || {},
      kidsRewards: state.kidsRewards || {},
      kidsRewardLog: state.kidsRewardLog || {},
      grandparentChildCards: state.grandparentChildCards || {},
      kidsProposals: state.kidsProposals || [],
      kidsPickupNote: state.kidsPickupNote || {},
      ecosystem: state.ecosystem || {},
      kidsWishes: state.kidsWishes || {},
      wishReservations: state.wishReservations || {},
      childPersonFiles: (function () {
        var out = {};
        var akten = state.personenAkten || {};
        var mems = state.members || [];
        Object.keys(akten).forEach(function (pk) {
          var f = akten[pk];
          var m = mems.find(function (x) { return x && x.id === pk; });
          if (f && (f.personRole === "child" || (m && m.role === "child"))) {
            out[pk] = {
              personKey: pk,
              ownerUserId: (m && m.cloudUserId) || f.ownerUserId || null,
              personRole: "child",
              shareScope: f.shareScope || "parents",
              childViewEnabled: f.childViewEnabled !== false,
              education: Array.isArray(f.education) ? f.education : [],
              sport: Array.isArray(f.sport) ? f.sport : [],
              deletedEduIds: Array.isArray(f.deletedEduIds) ? f.deletedEduIds.slice(-120) : [],
              deletedSportIds: Array.isArray(f.deletedSportIds) ? f.deletedSportIds.slice(-120) : [],
              notes: (f.notes && typeof f.notes === "object") ? f.notes : {},
              updatedAt: f.updatedAt || nowIso()
            };
          }
        });
        return out;
      })(),
      finanzen: { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [], geplantePosten: [] },
      bilder: { alben: [], fotos: [] }
    };
    // Harter extended-Bucket für Großeltern: enthält NIEMALS Finanzen, Vorrat, Einkauf, Haus/DMS oder Kernfamilie!
    var extended = {
      members: buildMinimalExtendedMembers(state.members),
      kidsWishes: state.kidsWishes || {},
      wishReservations: state.wishReservations || {},
      grandparentChildCards: state.grandparentChildCards || {},
      aufgaben: [],
      kalender: [],
      notfallKarte: [],
      bilder: { alben: [], fotos: [] }
    };
    var parents = {
      deletedItemIds: pruneTombstoneMapV44310(ensureDeletedItemIdsV44310(state).parents, TOMBSTONE_MAX_PER_BUCKET_V44310),
      finanzen: { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [], geplantePosten: [] },
      bilder: { alben: [], fotos: [] }
    };
    var curU = (state.members || []).find(function (m) { return m && m.id === state.activeUserId; });
    var priv = {
      prefs: {
        hubViewMode: state.hubViewMode || "myarea",
        orbEnabled: state.orbEnabled === true,
        startPages: state.startPages || {},
        studioMigratedV434: !!state._v434StudioMigrated,
        workspaceMode: state.workspaceMode || "family",
        modulesEnabled: state.modulesEnabled || {},
        quickNotesByUser: state.quickNotesByUser || {},
        seniorLargeText: !!(curU && curU.seniorLargeText)
      },
      deletedItemIds: pruneTombstoneMapV44310(ensureDeletedItemIdsV44310(state).private, TOMBSTONE_MAX_PER_BUCKET_V44310),
      friendsCalendars: Array.isArray(state.friendsCalendars) ? state.friendsCalendars : [],
      studyBackups: (function () {
        if (!canUseFeature(state, "cloud_auto_backup")) return {};
        var outAdult = {};
        if (curU && curU.role !== "child" && curU.id) {
          try {
            var rawA = localStorage.getItem(safeStudyStorageKeyV44310(curU.id));
            if (rawA) {
              var snapA = buildCompactStudySnapshotV44310(JSON.parse(rawA), false);
              if (snapA) outAdult[curU.id] = snapA;
            }
          } catch (e) {}
        }
        return outAdult;
      })(),
      finanzen: { einnahmen: [], fixkosten: [], ausgaben: [], vertraege: [], sparziele: [], budgets: [], geplantePosten: [] },
      bilder: { alben: [], fotos: [] }
    };

    var extAllowedKeys = { aufgaben: true, kalender: true, notfallKarte: true };
    var listKeys = ["aufgaben", "kalender", "personalReminders", "objekte", "verleih", "dmsDokumente", "notfallKarte", "zaehler", "lager", "einkauf"];
    listKeys.forEach(function (k) {
      var allowExt = !!extAllowedKeys[k];
      var sp = splitArrayByVis(state[k], "family", state, allowExt);
      family[k] = sp.family;
      if (allowExt) extended[k] = sp.extended;
      parents[k] = sp.parents;
      priv[k] = sp.private;
    });

    // Finanzen: serverseitig strikt in parents (oder private)
    var fin = state.finanzen || {};
    ["einnahmen", "fixkosten", "ausgaben", "vertraege", "sparziele", "budgets", "geplantePosten"].forEach(function (fk) {
      var sp = splitArrayByVis(fin[fk], "parents", state, false);
      parents.finanzen[fk] = sp.parents.concat(sp.family);
      priv.finanzen[fk] = sp.private;
    });

    // Bilder-Metadaten (Alben & Fotos getrennt nach extended / family / parents / private)
    var bil = state.bilder || { alben: [], fotos: [] };
    var spA = splitArrayByVis(bil.alben, "family", state, true);
    var spF = splitArrayByVis(bil.fotos, "family", state, true);
    family.bilder = { alben: spA.family, fotos: spF.family };
    extended.bilder = { alben: spA.extended, fotos: spF.extended };
    parents.bilder = { alben: spA.parents, fotos: spF.parents };
    priv.bilder = { alben: spA.private, fotos: spF.private };

    return { family: family, extended: extended, parents: parents, private: priv };
  }

  function dedupeSeriesTasksV422(state) {
    if (!state || !Array.isArray(state.aufgaben)) return 0;
    var prio = { done: 4, pending_review: 3, in_progress: 2, open: 1, missed: 0 };
    function isOpenStatus(st) {
      return st === "open" || st === "in_progress" || st === "pending_review";
    }
    function scoreTask(t) {
      var p = prio[t && t.status] !== undefined ? prio[t.status] : 1;
      var ts = Date.parse((t && (t.updatedAt || t.completedAt || t.createdAt)) || "") || 0;
      return p * 1e15 + ts;
    }
    function normTitleKey(t) {
      return String((t && t.title) || "").trim().toLowerCase().replace(/\s+/g, " ");
    }
    function assigneesKey(t) {
      var a = Array.isArray(t && t.assignees) ? t.assignees.slice().map(String).sort() : [];
      return a.join(",");
    }

    // 1. Kanonische seriesId pro (normalisierter Titel + Objekt + Zugewiesene) vereinheitlichen,
    //    damit Alt-Duplikate (z. B. 4x "Bettwäsche wechseln" mit verschiedenen IDs) sofort zusammengeführt werden!
    var sigToCanonicalSid = {};
    var sigBestInterval = {};
    state.aufgaben.forEach(function (t) {
      if (!t || typeof t !== "object") return;
      var isSeries = (t.recurrence && t.recurrence !== "once") || !!t.seriesId;
      if (!isSeries) return;
      var nt = normTitleKey(t);
      if (!nt) return;
      var sig = nt + "::" + String(t.assetId || "") + "::" + assigneesKey(t);
      var candSid = String(t.seriesId || t.id || "").trim();
      if (!sigToCanonicalSid[sig]) {
        sigToCanonicalSid[sig] = candSid;
      } else if (candSid.indexOf("s_") === 0 && sigToCanonicalSid[sig].indexOf("s_") !== 0) {
        sigToCanonicalSid[sig] = candSid;
      }
      var every = Math.max(1, parseInt(t.recEvery || 1, 10) || 1);
      var unit = t.recUnit || "";
      if (every > 1 || (unit && unit !== "days")) {
        var prevB = sigBestInterval[sig];
        var tsNow = Date.parse(t.updatedAt || t.createdAt || "") || 0;
        if (!prevB || tsNow >= prevB.ts) {
          sigBestInterval[sig] = { recurrence: t.recurrence, recEvery: every, recUnit: unit, recMode: "completion", ts: tsNow };
        }
      }
    });

    var bySlot = {};
    var nonSeries = [];
    var removed = 0;

    state.aufgaben.forEach(function (t) {
      if (!t || typeof t !== "object") return;
      var isSeries = (t.recurrence && t.recurrence !== "once") || !!t.seriesId;
      if (!isSeries) {
        nonSeries.push(t);
        return;
      }
      var nt = normTitleKey(t);
      var sig = nt ? (nt + "::" + String(t.assetId || "") + "::" + assigneesKey(t)) : "";
      var sid = (sig && sigToCanonicalSid[sig]) ? sigToCanonicalSid[sig] : String(t.seriesId || t.id || "").trim();
      if (sid) t.seriesId = sid;
      // Korrigiere fehlerhaft auf "fixed" stehengebliebene Mehr-Tage-/Wochen-Serien (z. B. 2 Wochen)
      var evN = Math.max(1, parseInt(t.recEvery || 1, 10) || 1);
      var unN = t.recUnit || (t.recurrence === "weekly" ? "weeks" : (t.recurrence === "monthly" ? "months" : (t.recurrence === "yearly" ? "years" : "days")));
      if ((evN > 1 || unN !== "days") && t.recMode === "fixed") {
        t.recMode = "completion";
      }
      if (sig && sigBestInterval[sig] && isOpenStatus(t.status)) {
        var bi = sigBestInterval[sig];
        if (evN === 1 && unN === "days" && t.recurrence !== "daily") {
          t.recurrence = bi.recurrence;
          t.recEvery = bi.recEvery;
          t.recUnit = bi.recUnit;
          t.recMode = "completion";
        }
      }
      var due = String(t.dueAt || "").slice(0, 10);
      var slotKey = sid + "::" + due;
      if (!bySlot[slotKey]) {
        bySlot[slotKey] = t;
      } else {
        removed++;
        if (scoreTask(t) > scoreTask(bySlot[slotKey])) {
          bySlot[slotKey] = t;
        }
      }
    });

    var keptSeries = [];
    var openBySeries = {};
    Object.keys(bySlot).forEach(function (k) {
      var t = bySlot[k];
      if (!isOpenStatus(t.status)) {
        keptSeries.push(t);
        return;
      }
      var sid = String(t.seriesId || t.id);
      if (!openBySeries[sid]) {
        openBySeries[sid] = t;
      } else {
        removed++;
        var prev = openBySeries[sid];
        var pCur = prio[t.status] || 1;
        var pPrev = prio[prev.status] || 1;
        if (pCur > pPrev || (pCur === pPrev && String(t.dueAt || "") > String(prev.dueAt || ""))) {
          openBySeries[sid] = t;
        } else if (pCur === pPrev && String(t.dueAt || "") === String(prev.dueAt || "") && scoreTask(t) > scoreTask(prev)) {
          openBySeries[sid] = t;
        }
      }
    });
    Object.keys(openBySeries).forEach(function (sid) {
      keptSeries.push(openBySeries[sid]);
    });

    state.aufgaben = keptSeries.concat(nonSeries);
    return removed;
  }
  var dedupeSeriesTasksV432 = dedupeSeriesTasksV422;

  function itemTimestampMs(it) {
    if (!it || typeof it !== "object") return 0;
    return Date.parse(it.updatedAt || it.completedAt || it.createdAt || "") || 0;
  }

  function mergeMeterReadingsV44611(rA, rB) {
    var seen = {};
    var out = [];
    (rA || []).concat(rB || []).forEach(function (rd) {
      if (!rd || typeof rd !== "object") return;
      var k = String(rd.date || "") + "|" + String(rd.value);
      if (!seen[k]) { seen[k] = true; out.push(rd); }
    });
    out.sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); });
    return out;
  }

  function mergeById(arrays) {
    var statusPrio = { done: 4, pending_review: 3, in_progress: 2, open: 1, missed: 0 };
    var idxByKey = {};
    var res = [];
    arrays.forEach(function (arr) {
      (arr || []).forEach(function (it) {
        if (!it || typeof it !== "object") return;
        var key = it.id || JSON.stringify(it);
        if (idxByKey[key] === undefined) {
          idxByKey[key] = res.length;
          res.push(it);
        } else {
          var prev = res[idxByKey[key]];
          var tsNew = itemTimestampMs(it);
          var tsOld = itemTimestampMs(prev);
          var winner = prev;
          var loser = it;
          if (tsNew > tsOld) {
            winner = it; loser = prev;
          } else if (tsNew === tsOld) {
            if (it.status && prev.status) {
              var pNew = statusPrio[it.status] !== undefined ? statusPrio[it.status] : 1;
              var pOld = statusPrio[prev.status] !== undefined ? statusPrio[prev.status] : 1;
              if (pNew > pOld) { winner = it; loser = prev; }
            } else if (Array.isArray(it.readings) && Array.isArray(prev.readings) && it.readings.length > prev.readings.length) {
              winner = it; loser = prev;
            }
          }
          // v44.6.11: Zählerstände niemals beim Cloud-Merge verlieren — immer chronologisch vereinigen!
          if (Array.isArray(prev.readings) || Array.isArray(it.readings)) {
            var mergedRds = mergeMeterReadingsV44611(prev.readings, it.readings);
            winner = Object.assign({}, loser, winner, { readings: mergedRds });
          }
          res[idxByKey[key]] = winner;
        }
      });
    });
    return res;
  }

  function mergeCalendarEventsSmart(arrays) {
    var byId = {};
    var order = [];
    arrays.forEach(function (arr) {
      (arr || []).forEach(function (it) {
        if (!it || typeof it !== "object") return;
        var key = it.id || JSON.stringify(it);
        if (!byId[key]) {
          byId[key] = Object.assign({}, it);
          order.push(key);
        } else {
          // RSVP-Antworten & Kommentare beider Seiten (Eltern & Großeltern) verlustfrei zusammenführen
          var prev = byId[key];
          var mergedRsvp = Object.assign({}, prev.rsvp || {}, it.rsvp || {});
          if (prev.rsvp && it.rsvp) {
            Object.keys(prev.rsvp).forEach(function (uid) {
              var a = prev.rsvp[uid], b = it.rsvp[uid];
              if (a && b && String(a.updatedAt || "") > String(b.updatedAt || "")) mergedRsvp[uid] = a;
            });
          }
          var mergedComms = mergeById([prev.comments || [], it.comments || []]);
          byId[key] = Object.assign({}, prev, it, { rsvp: mergedRsvp, comments: mergedComms });
        }
      });
    });
    return order.map(function (k) { return byId[k]; });
  }

  function purgeNonExtendedDataForGrandparent(state) {
    var _prevSupT = _suppressTombstoneDiffV44310; _suppressTombstoneDiffV44310 = true;
    if (!state || typeof state !== "object") return;
    purgeParentOnlyData(state);
    ["lager", "einkauf", "objekte", "verleih", "dmsDokumente", "zaehler", "rundgaenge"].forEach(function (k) {
      state[k] = [];
    });
    state.priceBook = {};
    state.ecosystem = {};
    ["aufgaben", "kalender", "notfallKarte"].forEach(function (k) {
      if (Array.isArray(state[k])) {
        state[k] = state[k].filter(function (it) {
          if (!it) return false;
          if (it.visibility === "private" || it.visibility === "extended") return true;
          if (hasGrandparentRef(state, it.personIds) || hasGrandparentRef(state, it.assignees)) return true;
          return false;
        });
      }
    });
    if (state.bilder) {
      state.bilder.alben = (state.bilder.alben || []).filter(function (a) { return a && (a.visibility === "extended" || a.visibility === "private"); });
      state.bilder.fotos = (state.bilder.fotos || []).filter(function (f) { return f && (f.visibility === "extended" || f.visibility === "private"); });
    }
    _suppressTombstoneDiffV44310 = _prevSupT;
    _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(state);
  }

  function mergeBucketsIntoState(state, rows, opts) {
    var preserveLocal = !!(opts && opts.preserveLocal);
    var fam = null, ext = null, par = null, prv = null;
    (rows || []).forEach(function (r) {
      if (!r || !r.payload) return;
      if (r.bucket === "family") fam = r.payload;
      else if (r.bucket === "extended") ext = r.payload;
      else if (r.bucket === "parents") par = r.payload;
      else if (r.bucket === "private") prv = r.payload;
    });
    if (!fam && !ext && !par && !prv) return false;
    _suppressTombstoneDiffV44310 = true;
    try {
    var delState = ensureDeletedItemIdsV44310(state);
    var mergeDelBucket = function (bk, incMap) {
      if (!incMap || typeof incMap !== "object") return;
      Object.keys(incMap).forEach(function (id) {
        var incTs = String(incMap[id] || "");
        var curTs = String(delState[bk][id] || "");
        if (!curTs || incTs > curTs) delState[bk][id] = incTs || nowIso();
      });
      delState[bk] = pruneTombstoneMapV44310(delState[bk], TOMBSTONE_MAX_PER_BUCKET_V44310);
    };
    if (fam && fam.deletedItemIds) mergeDelBucket("family", fam.deletedItemIds);
    if (par && par.deletedItemIds) mergeDelBucket("parents", par.deletedItemIds);
    if (prv && prv.deletedItemIds) mergeDelBucket("private", prv.deletedItemIds);
    var allDelMap = {};
    ["family", "parents", "private"].forEach(function (bk) {
      Object.keys(delState[bk]).forEach(function (id) {
        var ts = String(delState[bk][id] || "");
        if (!allDelMap[id] || ts > allDelMap[id]) allDelMap[id] = ts;
      });
    });
    var isNotTombstonedV44310 = function (it) {
      if (!it || !it.id) return true;
      var dTs = allDelMap[it.id];
      if (!dTs) return true;
      var iTs = String(it.updatedAt || "");
      return !!(iTs && iTs > dTs);
    };
    if (fam && Array.isArray(fam.calendarLayers) && fam.calendarLayers.length) state.calendarLayers = fam.calendarLayers;
    if (fam && fam.kidsTimetables && typeof fam.kidsTimetables === "object") state.kidsTimetables = Object.assign({}, state.kidsTimetables || {}, fam.kidsTimetables);
    if (fam && fam.kidsAllowance && typeof fam.kidsAllowance === "object") {
      state.kidsAllowance = state.kidsAllowance || {};
      Object.keys(fam.kidsAllowance).forEach(function (kidId) {
        var remA = fam.kidsAllowance[kidId];
        var locA = state.kidsAllowance[kidId];
        if (!remA || typeof remA !== "object") return;
        if (!locA) {
          state.kidsAllowance[kidId] = remA;
        } else {
          var remTs = String(remA.updatedAt || "");
          var locTs = String(locA.updatedAt || "");
          if (preserveLocal && locTs && (!remTs || locTs > remTs)) {
            state.kidsAllowance[kidId] = locA;
          } else if (remTs >= locTs || !preserveLocal) {
            state.kidsAllowance[kidId] = remA;
          }
        }
      });
    }
    if (fam && fam.kidsRewards && typeof fam.kidsRewards === "object") state.kidsRewards = Object.assign({}, state.kidsRewards || {}, fam.kidsRewards);
    if (fam && fam.kidsRewardLog && typeof fam.kidsRewardLog === "object") state.kidsRewardLog = Object.assign({}, state.kidsRewardLog || {}, fam.kidsRewardLog);
    state.grandparentChildCards = state.grandparentChildCards || {};
    [fam && fam.grandparentChildCards, ext && ext.grandparentChildCards].forEach(function (srcG) {
      if (!srcG || typeof srcG !== "object") return;
      Object.keys(srcG).forEach(function (cid) {
        var inc = srcG[cid], cur = state.grandparentChildCards[cid];
        if (!inc || typeof inc !== "object") return;
        if (!cur || String(inc.updatedAt || "") >= String(cur.updatedAt || "")) state.grandparentChildCards[cid] = inc;
      });
    });
    if (fam && Array.isArray(fam.kidsProposals)) state.kidsProposals = mergeById([fam.kidsProposals, state.kidsProposals || []]);
    if (fam && fam.kidsPickupNote && typeof fam.kidsPickupNote === "object") state.kidsPickupNote = Object.assign({}, state.kidsPickupNote || {}, fam.kidsPickupNote);
    if (fam && fam.childPersonFiles && typeof fam.childPersonFiles === "object") {
      state.personenAkten = state.personenAkten || {};
      Object.keys(fam.childPersonFiles).forEach(function (pk) {
        var remF = fam.childPersonFiles[pk];
        if (!remF || typeof remF !== "object") return;
        var locF = state.personenAkten[pk];
        if (!locF) {
          state.personenAkten[pk] = Object.assign({ shares: [], deletedEduIds: [], deletedSportIds: [] }, remF);
        } else {
          var delE = Array.from(new Set((Array.isArray(locF.deletedEduIds) ? locF.deletedEduIds : []).concat(Array.isArray(remF.deletedEduIds) ? remF.deletedEduIds : []))).slice(-120);
          var delS = Array.from(new Set((Array.isArray(locF.deletedSportIds) ? locF.deletedSportIds : []).concat(Array.isArray(remF.deletedSportIds) ? remF.deletedSportIds : []))).slice(-120);
          var mergedEdu = mergeById([remF.education || [], locF.education || []]).filter(function (x) { return x && delE.indexOf(x.id) < 0; });
          var mergedSp = mergeById([remF.sport || [], locF.sport || []]).filter(function (x) { return x && delS.indexOf(x.id) < 0; });
          locF.education = mergedEdu;
          locF.sport = mergedSp;
          locF.deletedEduIds = delE;
          locF.deletedSportIds = delS;
          locF.updatedAt = String(remF.updatedAt || "") > String(locF.updatedAt || "") ? remF.updatedAt : (locF.updatedAt || nowIso());
        }
      });
    }

    var listKeys = ["aufgaben", "kalender", "personalReminders", "objekte", "verleih", "dmsDokumente", "notfallKarte", "zaehler", "lager", "einkauf"];
    listKeys.forEach(function (k) {
      var locArr = preserveLocal && Array.isArray(state[k]) ? state[k] : [];
      if (k === "kalender") {
        state[k] = mergeCalendarEventsSmart([
          fam ? fam[k] : [],
          ext ? ext[k] : [],
          par ? par[k] : [],
          prv ? prv[k] : [],
          locArr
        ]).filter(isNotTombstonedV44310);
      } else {
        state[k] = mergeById([
          ext ? ext[k] : [],
          fam ? fam[k] : [],
          par ? par[k] : [],
          prv ? prv[k] : [],
          locArr
        ]).filter(isNotTombstonedV44310);
      }
    });
    dedupeSeriesTasksV422(state);

    var memberSrc = (fam && Array.isArray(fam.members) && fam.members.length)
      ? fam.members
      : ((ext && Array.isArray(ext.members) && ext.members.length) ? ext.members : null);

    if (fam) {
      var delSet = {};
      (state.deletedMemberIds || []).concat(Array.isArray(fam.deletedMemberIds) ? fam.deletedMemberIds : []).forEach(function (did) {
        if (did) delSet[did] = true;
      });
      state.deletedMemberIds = Object.keys(delSet).slice(-100);
    }

    if (memberSrc) {
      var delMap = {};
      (state.deletedMemberIds || []).forEach(function (did) { if (did) delMap[did] = true; });
      var localById = {};
      (state.members || []).forEach(function (m) { if (m && m.id) localById[m.id] = m; });
      var prevCloud = (state.members || []).filter(function (m) { return m && m.cloudUserId && !delMap[m.id]; });
      state.members = memberSrc.filter(function (m) { return m && (!delMap[m.id] || m.cloudUserId); }).map(function (m) {
        var loc = localById[m.id];
        if (loc) {
          if (!m.styleWorld && loc.styleWorld) m.styleWorld = loc.styleWorld;
          if (!m.customBgMediaId && loc.customBgMediaId) m.customBgMediaId = loc.customBgMediaId;
          if (!m.avatar && loc.avatar) m.avatar = loc.avatar;
          if (!m.myArea && loc.myArea) m.myArea = loc.myArea;
          if (!m.appShortcuts && loc.appShortcuts) m.appShortcuts = loc.appShortcuts;
          if (!m.bankingApp && loc.bankingApp) m.bankingApp = loc.bankingApp;
          if (!m.shiftAnchorDate && loc.shiftAnchorDate) m.shiftAnchorDate = loc.shiftAnchorDate;
          if (!m.birthDate && loc.birthDate) m.birthDate = loc.birthDate;
          if (typeof m.teenMode === "undefined" && typeof loc.teenMode !== "undefined") m.teenMode = loc.teenMode;
          if (typeof m.teenAllowShop === "undefined" && typeof loc.teenAllowShop !== "undefined") m.teenAllowShop = loc.teenAllowShop;
          if (typeof m.teenAllow360 === "undefined" && typeof loc.teenAllow360 !== "undefined") m.teenAllow360 = loc.teenAllow360;
          if (typeof m.seniorLargeText === "undefined" && typeof loc.seniorLargeText !== "undefined") m.seniorLargeText = loc.seniorLargeText;
        }
        return m;
      });
      prevCloud.forEach(function (pm) {
        var hit = state.members.find(function (m) { return m && (m.cloudUserId === pm.cloudUserId || m.id === pm.id); });
        if (!hit) state.members.push(pm);
        else if (!hit.cloudUserId && pm.cloudUserId) hit.cloudUserId = pm.cloudUserId;
      });
    }

    if (fam) {
      if (Array.isArray(fam.rundgaenge) && fam.rundgaenge.length) state.rundgaenge = fam.rundgaenge;
      if (fam.priceBook && typeof fam.priceBook === "object") {
        state.priceBook = state.priceBook || {};
        Object.keys(fam.priceBook).forEach(function (pk) {
          var remE = fam.priceBook[pk];
          if (!remE || typeof remE !== "object") return;
          var locE = state.priceBook[pk];
          if (!locE) {
            state.priceBook[pk] = remE;
          } else {
            var eanSet = [];
            var pushE = function (v) {
              var c = normBarcode(v);
              if (c && eanSet.indexOf(c) < 0) eanSet.push(c);
            };
            if (locE.ean) pushE(locE.ean);
            if (Array.isArray(locE.eans)) locE.eans.forEach(pushE);
            if (remE.ean) pushE(remE.ean);
            if (Array.isArray(remE.eans)) remE.eans.forEach(pushE);
            var mergedE = preserveLocal ? Object.assign({}, remE, locE) : Object.assign({}, locE, remE);
            if (eanSet.length) {
              mergedE.eans = eanSet;
              mergedE.ean = eanSet[0];
            }
            state.priceBook[pk] = mergedE;
          }
        });
      }
      if (fam.customTerms && typeof fam.customTerms === "object") state.customTerms = Object.assign({}, state.customTerms || {}, fam.customTerms);
      if (fam.ecosystem && typeof fam.ecosystem === "object") state.ecosystem = Object.assign({}, state.ecosystem || {}, fam.ecosystem);
    }

    // Kinder-Wünsche & geheime Reservierungen aus family + extended sauber zusammenführen
    state.kidsWishes = state.kidsWishes || {};
    [fam && fam.kidsWishes, ext && ext.kidsWishes].forEach(function (srcW) {
      if (!srcW || typeof srcW !== "object") return;
      Object.keys(srcW).forEach(function (kid) {
        state.kidsWishes[kid] = mergeById([srcW[kid], preserveLocal ? state.kidsWishes[kid] : []]).filter(isNotTombstonedV44310);
      });
    });
    state.wishReservations = state.wishReservations || {};
    var locResSnap = preserveLocal ? Object.assign({}, state.wishReservations) : {};
    [fam && fam.wishReservations, ext && ext.wishReservations, locResSnap].forEach(function (srcR) {
      if (!srcR || typeof srcR !== "object") return;
      Object.keys(srcR).forEach(function (wid) {
        var inc = srcR[wid], cur = state.wishReservations[wid];
        if (!inc || typeof inc !== "object") return;
        var incTs = String(inc.updatedAt || "");
        var curTs = String((cur && cur.updatedAt) || "");
        if (!cur || incTs > curTs || (incTs === curTs && inc.status === "free")) {
          state.wishReservations[wid] = inc;
        }
      });
    });

    if (prv && prv.prefs && prv.prefs.quickNotesByUser && typeof prv.prefs.quickNotesByUser === "object") {
      state.quickNotesByUser = Object.assign({}, state.quickNotesByUser || {}, prv.prefs.quickNotesByUser);
    }

    state.finanzen = state.finanzen || {};
    ["einnahmen", "fixkosten", "ausgaben", "vertraege", "sparziele", "budgets", "geplantePosten"].forEach(function (fk) {
      var locFin = preserveLocal && Array.isArray(state.finanzen[fk]) ? state.finanzen[fk] : [];
      state.finanzen[fk] = mergeById([
        par && par.finanzen ? par.finanzen[fk] : [],
        prv && prv.finanzen ? prv.finanzen[fk] : [],
        locFin
      ]).filter(isNotTombstonedV44310);
    });

    var prevBil = state.bilder || { alben: [], fotos: [] };
    state.bilder = {
      alben: mergeById([
        ext && ext.bilder ? ext.bilder.alben : [],
        fam && fam.bilder ? fam.bilder.alben : [],
        par && par.bilder ? par.bilder.alben : [],
        prv && prv.bilder ? prv.bilder.alben : [],
        preserveLocal && Array.isArray(prevBil.alben) ? prevBil.alben : []
      ]).filter(isNotTombstonedV44310),
      fotos: mergeById([
        ext && ext.bilder ? ext.bilder.fotos : [],
        fam && fam.bilder ? fam.bilder.fotos : [],
        par && par.bilder ? par.bilder.fotos : [],
        prv && prv.bilder ? prv.bilder.fotos : [],
        preserveLocal && Array.isArray(prevBil.fotos) ? prevBil.fotos : []
      ]).filter(isNotTombstonedV44310)
    };
    if (!state.bilder.alben.length && (!state.syncConfig || state.syncConfig.cloudRole !== "grandparent")) {
      state.bilder.alben = [{ id: "alb_1", title: "Familie & Alltag", visibility: "family", externalUrl: "" }];
    }

    if (prv && prv.prefs) {
      if (prv.prefs.studioMigratedV434) {
        if (prv.prefs.hubViewMode) state.hubViewMode = prv.prefs.hubViewMode;
        if (typeof prv.prefs.orbEnabled !== "undefined") state.orbEnabled = !!prv.prefs.orbEnabled;
        if (prv.prefs.workspaceMode) state.workspaceMode = prv.prefs.workspaceMode;
      } else {
        // Alt-Cloud-Prefs aus vor-v43.4 dürfen das neue Studio-Design nicht mehr auf Rad/Orb zurückwerfen
        if (state.hubViewMode === "wheel" || state.hubViewMode === "grid") state.hubViewMode = "myarea";
        state.orbEnabled = false;
      }
      if (prv.prefs.startPages && typeof prv.prefs.startPages === "object") {
        state.startPages = Object.assign({}, state.startPages || {}, prv.prefs.startPages);
      }
      if (prv.prefs.modulesEnabled) state.modulesEnabled = Object.assign({}, state.modulesEnabled || {}, prv.prefs.modulesEnabled);
      if (typeof prv.prefs.seniorLargeText === "boolean") {
        var activeM = (state.members || []).find(function (m) { return m && m.id === state.activeUserId; });
        if (activeM) activeM.seniorLargeText = prv.prefs.seniorLargeText;
      }
    }

    // Freunde-Kalender (F-Code) aus privatem Bucket zusammenführen (kein Duplikat pro inviteCode!)
    if (prv && Array.isArray(prv.friendsCalendars)) {
      var locFcal = preserveLocal && Array.isArray(state.friendsCalendars) ? state.friendsCalendars : [];
      var mergedFc = mergeById([prv.friendsCalendars, locFcal]).filter(isNotTombstonedV44310);
      var seenCode = {};
      state.friendsCalendars = mergedFc.filter(function (fc) {
        if (!fc) return false;
        var ck = String(fc.inviteCode || fc.id || "").toUpperCase();
        if (!ck || seenCode[ck]) return false;
        seenCode[ck] = true;
        return true;
      });
    }

    // RE:MK Study Cloud-Backup wiederherstellen (Erwachsene strikt privat, Kinder im family-Bucket ohne 18+-OTL!)
    if (prv && prv.studyBackups && typeof prv.studyBackups === "object") {
      Object.keys(prv.studyBackups).forEach(function (mid) {
        restoreStudyBackupToLocalV44310(mid, prv.studyBackups[mid], false);
      });
    }
    if (fam && fam.childStudyBackups && typeof fam.childStudyBackups === "object") {
      Object.keys(fam.childStudyBackups).forEach(function (mid) {
        restoreStudyBackupToLocalV44310(mid, fam.childStudyBackups[mid], true);
      });
    }

    var curRole = state.syncConfig && state.syncConfig.cloudRole;
    if (curRole === "grandparent") {
      purgeNonExtendedDataForGrandparent(state);
    } else if (!par && curRole === "child") {
      purgeParentOnlyData(state);
    }
    return true;
    } finally {
      _suppressTombstoneDiffV44310 = false;
      _lastSavedIdsMapV44310 = collectTrackedItemBucketsV44310(state);
    }
  }

  async function sbPushState(state) {
    var sess = await sbGetValidSession(state);
    var cfg = (state && state.syncConfig) || {};
    if (!sess || !sess.user || !cfg.householdId) {
      return { ok: false, offline: true, message: "Kein aktiver EU-Cloud-Haushalt" };
    }
    var role = cfg.cloudRole || "parent";
    // v43.0 Pull-Before-Push Konfliktschutz: Prüfe Remote-Zeitstempel vor Überschreiben
    if (cfg.lastSyncAt && !state._skipConflictCheck) {
      try {
        var metaRes = await sbRequest(state, "/rest/v1/household_state_buckets?household_id=eq." + encodeURIComponent(cfg.householdId) + "&select=bucket,updated_at");
        if (metaRes && metaRes.ok && Array.isArray(metaRes.data)) {
          var remoteNewer = metaRes.data.some(function (row) {
            if (!row || !row.updated_at || row.bucket === "private") return false;
            return String(row.updated_at) > String(cfg.lastSyncAt);
          });
          if (remoteNewer) {
            var pullRes = await sbRequest(state, "/rest/v1/household_state_buckets?household_id=eq." + encodeURIComponent(cfg.householdId) + "&select=bucket,bucket_scope,payload,updated_at");
            if (pullRes && pullRes.ok && Array.isArray(pullRes.data)) {
              mergeBucketsIntoState(state, pullRes.data, { preserveLocal: true });
            }
          }
        }
      } catch (e) {}
    }
    var split = splitStateIntoBuckets(state);
    var now = nowIso();
    var upserts = [
      {
        household_id: cfg.householdId,
        bucket: "extended",
        bucket_scope: "shared",
        owner_user_id: null,
        payload: split.extended,
        updated_by: sess.user.id,
        updated_at: now
      },
      {
        household_id: cfg.householdId,
        bucket: "private",
        bucket_scope: sess.user.id,
        owner_user_id: sess.user.id,
        payload: split.private,
        updated_by: sess.user.id,
        updated_at: now
      }
    ];
    // Großeltern schreiben & lesen NIEMALS den family- oder parents-Bucket!
    if (role !== "grandparent") {
      upserts.unshift({
        household_id: cfg.householdId,
        bucket: "family",
        bucket_scope: "shared",
        owner_user_id: null,
        payload: split.family,
        updated_by: sess.user.id,
        updated_at: now
      });
    }
    if (role === "admin" || role === "parent") {
      upserts.push({
        household_id: cfg.householdId,
        bucket: "parents",
        bucket_scope: "shared",
        owner_user_id: null,
        payload: split.parents,
        updated_by: sess.user.id,
        updated_at: now
      });
    }
    var res = await sbRequest(state, "/rest/v1/household_state_buckets?on_conflict=household_id,bucket,bucket_scope", {
      method: "POST",
      headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
      body: upserts
    });
    if (res.ok) {
      if (role !== "grandparent") {
        try { await sbSyncShoppingTable(state, "push"); } catch (e) {}
        try { await sbSyncPersonFiles(state, "push"); } catch (e) {}
      }
      state.syncConfig.lastSyncAt = now;
      saveState(state);
      return { ok: true, provider: "supabase" };
    }
    return res;
  }

  async function sbPullState(state) {
    var sess = await sbGetValidSession(state);
    var cfg = (state && state.syncConfig) || {};
    if (!sess || !sess.user || !cfg.householdId) {
      return { ok: false, offline: true, message: "Kein aktiver EU-Cloud-Haushalt" };
    }
    var res = await sbRequest(state, "/rest/v1/household_state_buckets?household_id=eq." + encodeURIComponent(cfg.householdId) + "&select=bucket,bucket_scope,payload,updated_at");
    if (!res.ok) return res;
    var rows = Array.isArray(res.data) ? res.data : [];
    var merged = mergeBucketsIntoState(state, rows, { preserveLocal: true });
    var pullSubTasks = [
      sbSyncHouseholdMembers(state, cfg.householdId).catch(function () {}),
      sbSyncPersonFiles(state, "pull").catch(function () {}),
      sbSyncFriendsCalendarEvents(state).catch(function () {})
    ];
    if (cfg.cloudRole !== "grandparent") {
      pullSubTasks.push(sbSyncShoppingTable(state, "pull").catch(function () {}));
    }
    await Promise.all(pullSubTasks);
    state.syncConfig.lastSyncAt = nowIso();
    saveState(state);
    return { ok: true, provider: "supabase", merged: merged, bucketCount: rows.length };
  }

  function scheduleCloudPush(state) {
    if (!isCloudConnected(state)) return;
    clearTimeout(_cloudPushTimer);
    _cloudPushTimer = setTimeout(function () {
      if (_cloudPushBusy) return;
      _cloudPushBusy = true;
      syncWithCloud(state, "push").finally(function () { _cloudPushBusy = false; });
    }, 1500);
  }

  async function syncWithCloud(state, mode) {
    var cfg = (state && state.syncConfig) || {};
    var sess = sbGetSession();
    if (sess && cfg.householdId) {
      return mode === "pull" ? await sbPullState(state) : await sbPushState(state);
    }
    if (!cfg.apiUrl) return { ok: false, offline: true, message: "Lokal · Offline-Modus" };
    var u = (state.members || []).find(function (m) { return m.id === state.activeUserId; }) || state.members[0];
    try {
      var resp = await fetch(cfg.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: mode === "pull" ? "cafmPull" : "cafmPush",
          householdCode: cfg.householdCode || "FAM-REMK-01",
          pin: cfg.pin || "",
          userId: u ? u.id : "u_papa",
          role: u ? u.role : "admin",
          stateJson: mode === "pull" ? undefined : JSON.stringify(state)
        })
      });
      var data = await resp.json();
      if (data && data.valid) {
        state.syncConfig.lastSyncAt = nowIso();
        saveState(state);
        return { ok: true, provider: "google_sheets", data: data };
      }
      return { ok: false, message: (data && data.message) || "Sync abgelehnt" };
    } catch (err) {
      return { ok: false, offline: true, message: "Offline (" + err.message + ")" };
    }
  }

  async function uploadPhotoToDrive(state, photoMeta, dataUrl) {
    var cfg = state.syncConfig || {};
    if (!cfg.apiUrl) return { ok: false };
    try {
      var resp = await fetch(cfg.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "uploadFamilyPhoto",
          householdCode: cfg.householdCode || "FAM-REMK-01",
          pin: cfg.pin || "",
          photoMeta: photoMeta,
          dataUrl: dataUrl
        })
      });
      var data = await resp.json();
      if (data && data.valid && data.driveUrl) return { ok: true, driveUrl: data.driveUrl, thumbUrl: data.thumbUrl || data.driveUrl };
      return { ok: false };
    } catch (e) { return { ok: false }; }
  }


  // ============================================================================
  // RE:MK v3.2 LIVE CROSS-APP BRIDGE (Same-Origin localStorage: HUB <-> 360 <-> Study)
  // ============================================================================
  function safeJson(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function readLiveEcosystemSnapshot(fallbackEco) {
    var eco = Object.assign({
      remk360TodayMeal: "Bereit für Ernährungsplan",
      remk360WorkoutToday: "RE:MK 360° öffnen",
      remk360LiveDetected: false,
      remk360Hydration: "",
      remk360Level: "",
      studyChildSubject: "RE:MK Study öffnen",
      studyChildProgress: "Lernraum & eigene Kurse",
      studyLiveDetected: false,
      studyStreak: 0
    }, fallbackEco || {});

    // 1. Live-Daten aus RE:MK 360° (v40.3) lesen
    try {
      var meta360 = safeJson(localStorage.getItem("remk_last_plan_meta"), null);
      var drank = parseFloat(localStorage.getItem("remk_drank_liters_today") || "0");
      var steps = parseInt(localStorage.getItem("remk_daily_steps_count") || "0", 10);
      var xpVault = safeJson(localStorage.getItem("remk_v365_lvl_p1_xp_vault"), null);
      if (meta360 || drank > 0 || steps > 0 || xpVault) {
        eco.remk360LiveDetected = true;
        var wParts = [];
        if (meta360 && meta360.label) wParts.push(String(meta360.label).slice(0, 34));
        if (xpVault && xpVault.level) {
          eco.remk360Level = "Lv. " + xpVault.level;
          wParts.push("Lv. " + xpVault.level);
        }
        if (drank > 0) {
          eco.remk360Hydration = drank.toFixed(1).replace(".", ",") + " L";
          wParts.push(eco.remk360Hydration);
        }
        if (steps > 0) wParts.push(steps.toLocaleString("de-DE") + " Schr.");
        if (wParts.length) eco.remk360WorkoutToday = wParts.slice(0, 2).join(" · ");
        if (meta360 && meta360.timestamp) eco.remk360TodayMeal = "Plan: " + meta360.timestamp;
      }
    } catch (e) {}

    // 2. Live-Daten aus RE:MK Study (v6.3) lesen
    try {
      var pCtx = safeJson(localStorage.getItem("remk_active_profile_v427"), null);
      var stKey = (pCtx && pCtx.id) ? ("remk_study_v43_" + String(pCtx.id).replace(/[^a-zA-Z0-9_-]/g, "")) : "remk_study_v4_multi_state";
      var st = safeJson(localStorage.getItem(stKey), null);
      if (st && typeof st === "object") {
        eco.studyLiveDetected = true;
        var cid = st.activeCourseId || "remk_grundlagen";
        var courseName = cid === "remk_grundlagen" ? "RE:MK Grundlagen" : (cid === "otl_b_lizenz" ? "Fach-Skript (18+)" : cid);
        if (Array.isArray(st.customCourses)) {
          var found = st.customCourses.find(function (c) { return c && c.id === cid; });
          if (found && found.title) courseName = found.title;
        }
        var cp = (st.courseProgress && st.courseProgress[cid]) || {};
        var streak = parseInt(st.streak || 0, 10);
        eco.studyStreak = streak;
        var today = todayIso(0);
        var todayDone = (st.dailyLog && st.dailyLog[today]) ? (st.dailyLog[today].count || st.dailyLog[today].answered || 0) : 0;
        var examTxt = "";
        if (cp.examDate) {
          var days = Math.ceil((new Date(cp.examDate + "T00:00:00") - new Date()) / 86400000);
          if (!isNaN(days) && days >= 0) examTxt = " · " + days + " T.";
        }
        eco.studyChildSubject = courseName + examTxt;
        var progParts = [];
        if (streak > 0) progParts.push("" + streak + " T. Streak");
        if (todayDone > 0) progParts.push(todayDone + " heute");
        if (st.xp > 0) progParts.push(st.xp + " XP");
        eco.studyChildProgress = progParts.length ? progParts.join(" · ") : "Lernraum bereit";
      }
    } catch (e) {}

    return eco;
  }

  function normShopKey(txt) {
    return String(txt || "").replace(/\s*\([^)]*\)\s*$/, "").toLowerCase().trim();
  }

  // Bidirektionaler Einkaufslisten-Sync HUB <-> RE:MK 360° (v3.2 mit Duplikat- & Loop-Schutz)
  function pullShoppingFrom360(state) {
    if (!state || !state.syncConfig || !state.syncConfig.syncShoppingWith360) return 0;
    var added = 0;
    try {
      var raw351 = safeJson(localStorage.getItem("remk_v351_custom_shop_items"), []);
      var raw216 = safeJson(localStorage.getItem("remk_v216_custom_shop_items"), []);
      var combined = (Array.isArray(raw351) ? raw351 : []).concat(Array.isArray(raw216) ? raw216 : []);
      var existing = {};
      (state.einkauf || []).forEach(function (it) {
        if (it && it.name) {
          existing[String(it.name).toLowerCase().trim()] = true;
          existing[normShopKey(it.name)] = true;
        }
      });
      combined.forEach(function (c) {
        if (c && typeof c === "object" && (c.source === "hub_v31" || c.source === "hub_v32")) return;
        var txt = typeof c === "string" ? c : (c && (c.text || c.name || c.title));
        if (!txt) return;
        var baseKey = normShopKey(txt);
        var fullKey = String(txt).toLowerCase().trim();
        if (!baseKey || existing[baseKey] || existing[fullKey]) return;
        existing[baseKey] = true;
        existing[fullKey] = true;
        var cleanTxt = String(txt).trim();
        var amtStr = (c && c.amount) ? String(c.amount) : "1 Stk";
        var parts = parseAmountParts(amtStr);
        var pb = getPriceEntry(state, cleanTxt);
        state.einkauf.unshift({
          id: uid("sh360"),
          name: cleanTxt,
          amount: formatAmountParts(parts.qty, pb && parts.unit === "Stk" && pb.unit ? pb.unit : parts.unit),
          qty: parts.qty,
          unit: (pb && parts.unit === "Stk" && pb.unit) ? pb.unit : parts.unit,
          store: (pb && pb.lastStore) ? pb.lastStore : "Supermarkt",
          dept: (c && c.dept) ? String(c.dept) : ((pb && pb.lastDept) ? pb.lastDept : "RE:MK 360°"),
          estPrice: (pb && pb.basePrice > 0) ? pb.basePrice : null,
          actualPrice: null,
          isPromo: false,
          priceMode: (pb && pb.priceMode) ? pb.priceMode : "unit",
          promoOnly: false,
          checked: false,
          origin: "360",
          targetLocation: (pb && pb.lastLoc) ? pb.lastLoc : "Kühlschrank"
        });
        added++;
      });
    } catch (e) {}
    return added;
  }

  function pushShoppingTo360(state) {
    if (!state || !state.syncConfig || !state.syncConfig.syncShoppingWith360) return;
    try {
      var openHub = (state.einkauf || []).filter(function (x) { return x && !x.checked && x.name; });
      var existing = safeJson(localStorage.getItem("remk_v351_custom_shop_items"), []);
      if (!Array.isArray(existing)) existing = [];
      var keptExternal = existing.filter(function (e) {
        return !(e && typeof e === "object" && (e.source === "hub_v31" || e.source === "hub_v32"));
      });
      var seen = {};
      keptExternal.forEach(function (e) {
        var t = typeof e === "string" ? e : (e && (e.text || e.name || e.title));
        if (t) seen[normShopKey(t)] = true;
      });
      var merged = keptExternal.slice();
      openHub.forEach(function (it) {
        var key = normShopKey(it.name);
        if (key && !seen[key]) {
          merged.push({
            id: it.id,
            name: it.name,
            text: it.name + (it.amount ? " (" + it.amount + ")" : ""),
            source: "hub_v32"
          });
          seen[key] = true;
        }
      });
      localStorage.setItem("remk_v351_custom_shop_items", JSON.stringify(merged.slice(0, 120)));
    } catch (e) {}
  }

  function syncThemeFromStorage(state) {
    try {
      var m = localStorage.getItem("remk_theme_mode");
      if (m === "light" || m === "dark") {
        if (state && state.theme !== m) {
          state.theme = m;
          saveState(state);
        }
        return m;
      }
    } catch (e) {}
    return (state && state.theme) || "dark";
  }

  function syncThemeAcrossApps(theme) {
    var isDark = theme !== "light";
    try {
      localStorage.setItem("remk_theme_mode", isDark ? "dark" : "light");
      var st = safeJson(localStorage.getItem("remk_study_v4_multi_state"), null);
      if (st && typeof st === "object") {
        st.theme = isDark ? "dark" : "light";
        localStorage.setItem(stKey, JSON.stringify(st));
      }
      if (global.OtlAndroidBridge && typeof global.OtlAndroidBridge.setNativeTheme === "function") {
        global.OtlAndroidBridge.setNativeTheme(isDark);
      }
      if (global.RemkAndroidBridge && typeof global.RemkAndroidBridge.setNativeThemeMode === "function") {
        global.RemkAndroidBridge.setNativeThemeMode(isDark);
      }
    } catch (e) {}
  }


  /* ==========================================================================
     v3.3 Lernende Begriffs-Chips (Standard-Vorlagen + eigene, dauerhafte Begriffe)
     - Keine versehentlichen Lösch-✕ im normalen Auswahlmodus
     - Inline-Verwalten-Modus direkt im Feld (Formular-Eingaben bleiben erhalten!)
     - Automatischer Duplikat- & Schreibweisen-Schutz + Historien-Erhalt
     ========================================================================== */
  var DEFAULT_TERMS = {
    financeCat: ["Alltag", "Lebensmittel", "Auto", "Haus & Garten", "Kinder", "Freizeit", "Verträge", "Gehalt", "Haushalt"],
    assetCat:   ["Wohnung", "Raum", "Haus", "Gerät", "Technik", "Möbel", "Auto", "Garten"],
    assetLoc:   ["Hauptgebäude", "Keller", "Küche", "Wohnzimmer", "Garage / Einfahrt", "Garten", "Fahrzeug"],
    calCat:     ["Termin", "Familie", "Wartung / CAFM", "Wichtig", "Arzt", "Verein", "Routine"],
    shopDept:   ["Obst & Gemüse", "Backwaren", "Kühlregal", "Fleisch & Fisch", "Vorrat", "TK", "Getränke", "Drogerie", "Haushalt", "Baumarkt", "RE:MK 360°"],
    shopStore:  ["Supermarkt", "Lidl", "Rewe", "Aldi", "Edeka", "dm", "Rossmann", "Baumarkt", "Bäcker", "Online"],
    stockLoc:   ["Kühlschrank", "Gefriertruhe", "Vorrat", "Haushalt", "Werkstatt"]
  };

  function getCustomTerms(state, group) {
    if (!state || !state.customTerms || !Array.isArray(state.customTerms[group])) return [];
    return state.customTerms[group].map(function (t) { return String(t || "").trim(); }).filter(Boolean);
  }

  function getTerms(state, group) {
    var base = DEFAULT_TERMS[group] || [];
    var custom = getCustomTerms(state, group);
    var seen = {}, out = [];
    base.concat(custom).forEach(function (t) {
      var clean = String(t || "").trim();
      if (!clean) return;
      var key = clean.toLowerCase();
      if (!seen[key]) { seen[key] = true; out.push(clean); }
    });
    return out;
  }

  function isCustomTerm(state, group, term) {
    var key = String(term || "").trim().toLowerCase();
    return getCustomTerms(state, group).some(function (t) { return t.toLowerCase() === key; });
  }

  function learnTerm(state, group, rawVal) {
    var clean = String(rawVal || "").trim().replace(/\s+/g, " ");
    if (!clean) return "";
    if (!state.customTerms || typeof state.customTerms !== "object") state.customTerms = {};
    if (!Array.isArray(state.customTerms[group])) state.customTerms[group] = [];
    var all = getTerms(state, group);
    var existing = all.find(function (t) { return t.toLowerCase() === clean.toLowerCase(); });
    if (existing) return existing;
    state.customTerms[group].push(clean);
    return clean;
  }

  function removeCustomTerm(state, group, term) {
    if (!state || !state.customTerms || !Array.isArray(state.customTerms[group])) return;
    var key = String(term || "").trim().toLowerCase();
    state.customTerms[group] = state.customTerms[group].filter(function (t) {
      return String(t || "").trim().toLowerCase() !== key;
    });
  }

  function buildTermChipsHtml(state, group, inputId, currentVal, manageMode) {
    var terms = getTerms(state, group);
    var cur = String(currentVal || "").trim().toLowerCase();
    return terms.map(function (t) {
      var isCust = isCustomTerm(state, group, t);
      var active = cur && t.toLowerCase() === cur;
      if (manageMode) {
        if (isCust) {
          return '<button type="button" class="term-chip custom-del" data-term="' + esc(t) + '" ' +
            'onclick="REMK_BRIDGE.deleteTermInline(\'' + esc(group) + '\',\'' + esc(inputId) + '\',this)">' +
            esc(t) + ' <span class="term-x">✕</span></button>';
        }
        return '<span class="term-chip preset-locked" data-term="' + esc(t) + '">' + esc(t) + '</span>';
      }
      return '<button type="button" class="term-chip ' + (active ? "active" : "") + (isCust ? " is-custom" : "") + '" ' +
        'data-term="' + esc(t) + '" onclick="REMK_BRIDGE.pickTerm(\'' + esc(inputId) + '\',this)">' +
        esc(t) + '</button>';
    }).join("");
  }

  function renderTermPicker(state, group, inputId, currentVal, placeholder) {
    var cur = String(currentVal || "").trim();
    var chips = buildTermChipsHtml(state, group, inputId, cur, false);
    return '<div class="term-picker" id="' + esc(inputId) + '_picker" data-group="' + esc(group) + '" data-manage="0">' +
      '<div class="term-input-row">' +
        '<input class="input" id="' + esc(inputId) + '" value="' + esc(cur) + '" ' +
          'placeholder="' + esc(placeholder || "Auswählen oder neu tippen…") + '" ' +
          'oninput="REMK_BRIDGE.filterTerms(\'' + esc(inputId) + '\')">' +
        '<button type="button" class="term-manage-btn" id="' + esc(inputId) + '_mbtn" ' +
          'onclick="REMK_BRIDGE.toggleTermManage(\'' + esc(group) + '\',\'' + esc(inputId) + '\')">Verwalten</button>' +
      '</div>' +
      '<div class="term-manage-hint" id="' + esc(inputId) + '_mhint" style="display:none;">' +
        '<span>Tippe auf <strong>✕</strong> zum Entfernen eigener Begriffe (alte Einträge bleiben erhalten).</span>' +
        '<button type="button" class="btn sm emerald" onclick="REMK_BRIDGE.addTermFromInput(\'' + esc(group) + '\',\'' + esc(inputId) + '\')">+ Merken</button>' +
      '</div>' +
      '<div class="term-chips" id="' + esc(inputId) + '_chips">' + chips + '</div>' +
    '</div>';
  }

  function pickTerm(inputId, btnEl) {
    var inp = document.getElementById(inputId);
    var val = btnEl.getAttribute("data-term") || "";
    if (inp) {
      inp.value = val;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    var wrap = document.getElementById(inputId + "_chips");
    if (wrap) {
      wrap.querySelectorAll(".term-chip").forEach(function (c) {
        c.classList.toggle("active", c === btnEl);
        c.style.display = "";
      });
    }
  }

  function filterTerms(inputId) {
    var picker = document.getElementById(inputId + "_picker");
    if (picker && picker.getAttribute("data-manage") === "1") return;
    var inp = document.getElementById(inputId);
    var wrap = document.getElementById(inputId + "_chips");
    if (!inp || !wrap) return;
    var q = inp.value.trim().toLowerCase();
    wrap.querySelectorAll(".term-chip").forEach(function (c) {
      var t = (c.getAttribute("data-term") || "").toLowerCase();
      c.classList.toggle("active", !!q && t === q);
      c.style.display = (!q || t.indexOf(q) >= 0) ? "" : "none";
    });
  }

  function toggleTermManage(group, inputId) {
    var app = global.REMK_APP;
    var picker = document.getElementById(inputId + "_picker");
    var wrap = document.getElementById(inputId + "_chips");
    var btn = document.getElementById(inputId + "_mbtn");
    var hint = document.getElementById(inputId + "_mhint");
    var inp = document.getElementById(inputId);
    if (!picker || !wrap || !app) return;
    var nextManage = picker.getAttribute("data-manage") !== "1";
    picker.setAttribute("data-manage", nextManage ? "1" : "0");
    if (btn) {
      btn.textContent = nextManage ? "Fertig" : "Verwalten";
      btn.classList.toggle("active", nextManage);
    }
    if (hint) hint.style.display = nextManage ? "flex" : "none";
    wrap.innerHTML = buildTermChipsHtml(app.state, group, inputId, inp ? inp.value : "", nextManage);
  }

  function addTermFromInput(group, inputId) {
    var app = global.REMK_APP;
    var inp = document.getElementById(inputId);
    if (!app || !inp) return;
    var val = (inp.value || "").trim();
    if (!val) { app.toast("Erst oben einen eigenen Begriff eintippen."); return; }
    var saved = learnTerm(app.state, group, val);
    inp.value = saved;
    saveState(app.state);
    var wrap = document.getElementById(inputId + "_chips");
    var picker = document.getElementById(inputId + "_picker");
    var isManage = picker && picker.getAttribute("data-manage") === "1";
    if (wrap) wrap.innerHTML = buildTermChipsHtml(app.state, group, inputId, saved, isManage);
    app.toast("Begriff \"" + saved + "\" gemerkt");
  }

  function deleteTermInline(group, inputId, btnEl) {
    var app = global.REMK_APP;
    var term = btnEl.getAttribute("data-term") || "";
    if (!app || !term) return;
    removeCustomTerm(app.state, group, term);
    saveState(app.state);
    var inp = document.getElementById(inputId);
    var wrap = document.getElementById(inputId + "_chips");
    if (wrap) wrap.innerHTML = buildTermChipsHtml(app.state, group, inputId, inp ? inp.value : "", true);
    app.toast("Begriff \"" + term + "\" entfernt");
  }


  // ============================================================================
  // RE:MK v3.7 — Preisgedächtnis (priceBook), Mengen-Parser, Vorrat-Match & KI-Bon
  // ============================================================================
  function normPriceKey(name) {
    return String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function parseAmountParts(amountStr) {
    var raw = String(amountStr || "").trim();
    if (!raw) return { qty: 1, unit: "Stk" };
    var m = raw.match(/^([0-9]+(?:[.,][0-9]+)?)\s*(.*)$/);
    if (!m) return { qty: 1, unit: raw };
    var q = parseFloat(m[1].replace(",", "."));
    if (isNaN(q) || q <= 0) q = 1;
    var u = (m[2] || "").trim();
    if (!u || u.toLowerCase() === "x") u = "Stk";
    return { qty: Math.round(q * 100) / 100, unit: u };
  }

  function formatAmountParts(qty, unit) {
    var q = parseFloat(qty);
    if (isNaN(q) || q <= 0) q = 1;
    q = Math.round(q * 100) / 100;
    var qStr = String(q).replace(".", ",");
    var u = String(unit || "Stk").trim() || "Stk";
    return qStr + " " + u;
  }

  function getPriceEntry(state, name) {
    if (!state || !state.priceBook || !name) return null;
    var key = normPriceKey(name);
    if (!key) return null;
    if (state.priceBook[key]) return state.priceBook[key];
    var cleanKey = normShopKey(name);
    if (cleanKey && state.priceBook[cleanKey]) return state.priceBook[cleanKey];
    return null;
  }

  function updatePriceBook(state, name, opts) {
    if (!state || !name) return null;
    opts = opts || {};
    var cleanName = String(name).trim();
    var key = normPriceKey(cleanName);
    if (!key) return null;
    if (!state.priceBook || typeof state.priceBook !== "object") state.priceBook = {};
    var cur = state.priceBook[key] || {
      name: cleanName,
      basePrice: null,
      promoLow: null,
      priceMode: opts.priceMode || "unit",
      unit: opts.unit || "Stk",
      lastStore: opts.store || "Supermarkt",
      lastDept: opts.dept || "Vorrat",
      lastLoc: opts.targetLocation || "Vorrat",
      count: 0
    };
    cur.name = cleanName;
    if (opts.priceMode === "unit" || opts.priceMode === "total") cur.priceMode = opts.priceMode;
    if (opts.unit) cur.unit = String(opts.unit).trim();
    var psVal = parseFloat(opts.packSize);
    if (!isNaN(psVal) && psVal > 0) cur.packSize = Math.round(psVal * 100) / 100;
    if (opts.store) cur.lastStore = String(opts.store).trim();
    if (opts.dept) cur.lastDept = String(opts.dept).trim();
    if (opts.targetLocation) cur.lastLoc = String(opts.targetLocation).trim();

    var p = parseFloat(opts.price);
    if (!isNaN(p) && p > 0) {
      p = Math.round(p * 100) / 100;
      if (opts.isPromo) {
        // Angebots-Regel: basePrice bleibt geschützt, nur promoLow aktualisieren!
        if (!cur.promoLow || p < cur.promoLow) cur.promoLow = p;
      } else {
        cur.basePrice = p;
      }
    }
    if (opts.ean) {
      var cleanEan = normBarcode(opts.ean);
      if (cleanEan.length >= 4) {
        cur.ean = cleanEan;
        if (!Array.isArray(cur.eans)) cur.eans = [];
        if (cur.eans.indexOf(cleanEan) < 0) cur.eans.push(cleanEan);
      }
    }
    if (opts.incCount) cur.count = (parseInt(cur.count, 10) || 0) + 1;
    cur.updatedAt = todayIso(0);
    state.priceBook[key] = cur;
    return cur;
  }

  function normBarcode(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    // GS1 Digital Link aus QR-Code (z. B. https://.../01/04001724819806) -> GTIN extrahieren
    var gs1 = s.match(/\/01\/(\d{8,14})(?:[/?#]|$)/);
    if (gs1 && gs1[1]) return gs1[1].replace(/^0+(?=\d{13}$)/, "");
    // Reiner Ziffern-Code (mit optionalen Leerzeichen/Bindestrichen, z. B. EAN / UPC / PZN)
    var pzn = s.match(/^pzn[\s:-]*(\d{7,8})$/i);
    if (pzn && pzn[1]) return "PZN-" + pzn[1];
    if (/^[0-9\s-]+$/.test(s)) {
      var digits = s.replace(/[^0-9]/g, "");
      return digits.length >= 6 ? digits : "";
    }
    // Alphanumerischer Code (Code39, Code128, DataMatrix, QR)
    var clean = s.replace(/\s+/g, "").slice(0, 80);
    return clean.length >= 4 ? clean : "";
  }

  function barcodeMatches(a, b) {
    var na = normBarcode(a), nb = normBarcode(b);
    if (!na || !nb) return false;
    if (na.toLowerCase() === nb.toLowerCase()) return true;
    var da = na.replace(/[^0-9]/g, ""), db = nb.replace(/[^0-9]/g, "");
    if (da.length >= 8 && da === db) return true;
    var za = da.replace(/^0+/, ""), zb = db.replace(/^0+/, "");
    if (za.length >= 7 && za === zb) return true;
    return false;
  }

  function findPriceEntryByEan(state, rawEan) {
    if (!state || !state.priceBook || !rawEan) return null;
    var clean = normBarcode(rawEan);
    if (!clean) return null;
    var keys = Object.keys(state.priceBook);
    for (var i = 0; i < keys.length; i++) {
      var entry = state.priceBook[keys[i]];
      if (!entry) continue;
      if (entry.ean && barcodeMatches(entry.ean, clean)) return entry;
      if (Array.isArray(entry.eans) && entry.eans.some(function (x) { return barcodeMatches(x, clean); })) return entry;
    }
    return null;
  }

  function linkEanToPriceBook(state, name, rawEan, opts) {
    if (!state || !name || !rawEan) return null;
    var clean = normBarcode(rawEan);
    if (!clean) return null;
    var mergedOpts = Object.assign({}, opts || {}, { ean: clean });
    return updatePriceBook(state, name, mergedOpts);
  }

  function findStockByEan(state, rawEan) {
    if (!state || !Array.isArray(state.lager) || !rawEan) return null;
    var clean = normBarcode(rawEan);
    if (!clean) return null;
    for (var i = 0; i < state.lager.length; i++) {
      var st = state.lager[i];
      if (st && st.ean && barcodeMatches(st.ean, clean)) return st;
    }
    return null;
  }

  function findAssetPartByEan(state, rawEan) {
    if (!state || !Array.isArray(state.objekte) || !rawEan) return null;
    var clean = normBarcode(rawEan);
    if (!clean) return null;
    for (var i = 0; i < state.objekte.length; i++) {
      var o = state.objekte[i];
      if (!o || !Array.isArray(o.consumables)) continue;
      for (var j = 0; j < o.consumables.length; j++) {
        var c = o.consumables[j];
        if (!c) continue;
        if ((c.ean && barcodeMatches(c.ean, clean)) || (c.spec && clean.length >= 5 && barcodeMatches(c.spec, clean))) {
          return { asset: o, part: c, partIdx: j };
        }
      }
    }
    return null;
  }

  function findStockMatch(state, name) {
    if (!state || !Array.isArray(state.lager) || !name) return null;
    var k1 = normPriceKey(name);
    var k2 = normShopKey(name);
    if (!k1 && !k2) return null;
    for (var i = 0; i < state.lager.length; i++) {
      var st = state.lager[i];
      if (!st || !st.name || !(parseFloat(st.qty) > 0)) continue;
      var sk1 = normPriceKey(st.name);
      var sk2 = normShopKey(st.name);
      if (sk1 === k1 || (k2 && sk2 === k2)) return st;
      if (k2 && sk2 && k2.length >= 4 && sk2.length >= 4 && (sk2.indexOf(k2) >= 0 || k2.indexOf(sk2) >= 0)) return st;
    }
    return null;
  }

  async function analyzeCafmPhoto(state, dataUrl, kind) {
    var cfg = (state && state.syncConfig) || {};
    if (!cfg.apiUrl) return { ok: false, offline: true, message: "Offline (kein Apps-Script konfiguriert)" };
    try {
      var resp = await fetch(cfg.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "analyzeCafmPhoto",
          kind: kind || "receipt",
          householdCode: cfg.householdCode || "FAM-REMK-01",
          pin: cfg.pin || "",
          dataUrl: dataUrl
        })
      });
      var data = await resp.json();
      if (data && data.valid) return Object.assign({ ok: true }, data);
      return { ok: false, message: (data && data.message) || "KI-Auslesung nicht verfügbar" };
    } catch (err) {
      return { ok: false, offline: true, message: "Offline (" + err.message + ")" };
    }
  }


  // ============================================================================
  // RE:MK v42.4 — GOOGLE-PLAY-KONFORMER APP-SCHNELLSTART (Banking, Schule, Cloud, Alltag)
  // ============================================================================
  var EXTERNAL_APP_CATALOG = [
    { id: "bank_sparkasse", name: "Sparkasse", cat: "banking", icon: "S", bg: "#E30613", fg: "#FFFFFF", pkg: "com.starfinanz.smob.android.sfinanzstatus", url: "https://www.sparkasse.de/" },
    { id: "bank_vr", name: "VR Banking", cat: "banking", icon: "VR", bg: "#003B79", fg: "#FFFFFF", pkg: "de.fiducia.smartphone.android.banking.vr", url: "https://www.vr.de/" },
    { id: "bank_ing", name: "ING", cat: "banking", icon: "ING", bg: "#FF6200", fg: "#FFFFFF", pkg: "com.ing.diba.mbanking", url: "https://banking.ing.de/" },
    { id: "bank_dkb", name: "DKB", cat: "banking", icon: "DKB", bg: "#0B1F3A", fg: "#FFFFFF", pkg: "com.dkbcodefactory.banking", url: "https://banking.dkb.de/" },
    { id: "bank_c24", name: "C24 Bank", cat: "banking", icon: "C24", bg: "#008B8B", fg: "#FFFFFF", pkg: "de.c24.bank", url: "https://www.c24.de/" },
    { id: "bank_comdirect", name: "comdirect", cat: "banking", icon: "cd", bg: "#F5C400", fg: "#111827", pkg: "de.comdirect.android", url: "https://kunde.comdirect.de/" },
    { id: "bank_postbank", name: "Postbank", cat: "banking", icon: "PB", bg: "#FFCC00", fg: "#0018A8", pkg: "de.postbank.finanzassistent", url: "https://banking.postbank.de/" },
    { id: "bank_db", name: "Deutsche Bank", cat: "banking", icon: "DB", bg: "#0018A8", fg: "#FFFFFF", pkg: "com.db.pwcc.dbmobile", url: "https://meine.deutsche-bank.de/" },
    { id: "bank_commerz", name: "Commerzbank", cat: "banking", icon: "CB", bg: "#002E3C", fg: "#FFCC00", pkg: "de.commerzbanking.mobil", url: "https://kunden.commerzbank.de/" },
    { id: "bank_n26", name: "N26", cat: "banking", icon: "N26", bg: "#1E6B6B", fg: "#FFFFFF", pkg: "de.number26.android", url: "https://app.n26.com/" },
    { id: "bank_tr", name: "Trade Rep.", cat: "banking", icon: "TR", bg: "#111318", fg: "#FFFFFF", pkg: "de.traderepublic.app", url: "https://app.traderepublic.com/" },
    { id: "bank_paypal", name: "PayPal", cat: "banking", icon: "PP", bg: "#003087", fg: "#FFFFFF", pkg: "com.paypal.android.p2pmobile", url: "https://www.paypal.com/myaccount/home" },
    { id: "bank_klarna", name: "Klarna", cat: "banking", icon: "K.", bg: "#FFB3C7", fg: "#111827", pkg: "com.myklarnamobile", url: "https://app.klarna.com/" },
    { id: "sch_webuntis", name: "WebUntis", cat: "school", icon: "WU", bg: "#F97316", fg: "#FFFFFF", pkg: "com.grupet.web.app", url: "https://webuntis.com/" },
    { id: "sch_sdui", name: "Sdui", cat: "school", icon: "Sd", bg: "#6366F1", fg: "#FFFFFF", pkg: "app.sdui.android", url: "https://sdui.app/" },
    { id: "sch_schoolfox", name: "SchoolFox", cat: "school", icon: "SF", bg: "#EA580C", fg: "#FFFFFF", pkg: "com.foxeducation.schoolfox", url: "https://my.schoolfox.app/" },
    { id: "sch_iserv", name: "IServ", cat: "school", icon: "IS", bg: "#2563EB", fg: "#FFFFFF", pkg: "de.iserv.android", url: "https://iserv.de/" },
    { id: "sch_moodle", name: "Moodle", cat: "school", icon: "M", bg: "#F59E0B", fg: "#FFFFFF", pkg: "com.moodle.moodlemobile", url: "https://moodle.org/" },
    { id: "sch_anton", name: "ANTON", cat: "school", icon: "AN", bg: "#0EA5E9", fg: "#FFFFFF", pkg: "com.solocode.anton", url: "https://anton.app/de/" },
    { id: "cld_gdrive", name: "Drive", cat: "cloud", icon: "GD", bg: "#1A73E8", fg: "#FFFFFF", pkg: "com.google.android.apps.docs", url: "https://drive.google.com/" },
    { id: "cld_gphotos", name: "Fotos", cat: "cloud", icon: "GF", bg: "#10B981", fg: "#FFFFFF", pkg: "com.google.android.apps.photos", url: "https://photos.google.com/" },
    { id: "cld_onedrive", name: "OneDrive", cat: "cloud", icon: "OD", bg: "#0078D4", fg: "#FFFFFF", pkg: "com.microsoft.skydrive", url: "https://onedrive.live.com/" },
    { id: "cld_dropbox", name: "Dropbox", cat: "cloud", icon: "DX", bg: "#0061FF", fg: "#FFFFFF", pkg: "com.dropbox.android", url: "https://www.dropbox.com/" },
    { id: "cld_nextcloud", name: "Nextcloud", cat: "cloud", icon: "NC", bg: "#0082C9", fg: "#FFFFFF", pkg: "com.nextcloud.client", url: "https://nextcloud.com/" },
    { id: "cld_icloud", name: "iCloud", cat: "cloud", icon: "iC", bg: "#3B82F6", fg: "#FFFFFF", pkg: "", url: "https://www.icloud.com/photos/" },
    { id: "day_whatsapp", name: "WhatsApp", cat: "everyday", icon: "WA", bg: "#25D366", fg: "#FFFFFF", pkg: "com.whatsapp", url: "https://web.whatsapp.com/" },
    { id: "day_db", name: "DB Nav", cat: "everyday", icon: "DB", bg: "#EC0016", fg: "#FFFFFF", pkg: "de.hafas.android.db", url: "https://www.bahn.de/" }
  ];

  function getAppSquircleSvg(sc, preset) {
    var id = String((sc && sc.id) || (preset && preset.id) || "").toLowerCase();
    var cat = String((sc && sc.cat) || (preset && preset.cat) || "").toLowerCase();
    var nm = String((sc && sc.name) || (preset && preset.name) || "").toLowerCase();

    // Spezifische, lizenzfreie Vektor-Symbole statt roher Buchstaben-Klötze
    if (id === "cld_gphotos" || /foto|bild|photo|galer/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
    }
    if (cat === "cloud" || id.indexOf("cld_") === 0 || /drive|cloud|drop/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="M9 14l3-3 3 3"/></svg>';
    }
    if (id === "day_whatsapp" || /whats|chat|signal|tele/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
    }
    if (id === "sch_webuntis" || /untis|stundenplan/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
    }
    if (cat === "school" || id.indexOf("sch_") === 0 || /schul|sdui|moodle|serlo|anton|iserv/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>';
    }
    if (id === "day_db" || /bahn|db nav|zug/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16"/><path d="M8 21l2-4"/><path d="M16 21l-2-4"/><circle cx="8.5" cy="14" r="1"/><circle cx="15.5" cy="14" r="1"/></svg>';
    }
    if (id === "bank_paypal" || id === "bank_klarna" || /paypal|klarna/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/></svg>';
    }
    if (cat === "banking" || id.indexOf("bank_") === 0 || /bank|sparkasse|vr |ing|dkb|c24|comdirect|n26|trade/.test(nm)) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18"/><path d="M5 10v8"/><path d="M9 10v8"/><path d="M15 10v8"/><path d="M19 10v8"/><path d="M2 18h20"/><path d="M12 2L2 7h20L12 2z"/></svg>';
    }
    return '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>';
  }

  function getAppSquircleHtml(sc, isSelected) {
    var preset = sc && sc.id ? findExternalPreset(sc.id) : null;
    var bg = (sc && sc.bg) || (preset && preset.bg) || "#334155";
    var fg = (sc && sc.fg) || (preset && preset.fg) || "#FFFFFF";
    var svg = getAppSquircleSvg(sc, preset);
    var check = isSelected ? '<span class="sq-check">✓</span>' : '';
    return '<span class="sq-icon" style="background:' + bg + ';color:' + fg + ';">' + svg + check + '</span>';
  }

  function findExternalPreset(id) {
    return EXTERNAL_APP_CATALOG.find(function (x) { return x.id === id; }) || null;
  }

  function getUserBankingApp(user) {
    if (!user || (user.role !== "admin" && user.role !== "parent")) return null;
    if (!user.bankingApp) return null;
    if (typeof user.bankingApp === "string") return findExternalPreset(user.bankingApp);
    if (typeof user.bankingApp === "object" && (user.bankingApp.url || user.bankingApp.pkg)) return user.bankingApp;
    return null;
  }

  function getUserAppShortcuts(user) {
    if (!user) return [];
    var isParent = user.role === "admin" || user.role === "parent";
    var isChild = user.role === "child";
    var list = Array.isArray(user.appShortcuts) ? user.appShortcuts.slice() : null;
    if (!list) {
      var defIds = isChild ? ["sch_webuntis", "sch_anton"] : (isParent ? ["cld_gdrive", "cld_gphotos"] : ["cld_gphotos", "day_whatsapp"]);
      list = defIds.map(function (id) { return findExternalPreset(id); }).filter(Boolean);
    }
    return list.filter(function (sc) {
      if (!sc || !sc.name) return false;
      if (!isParent && sc.cat === "banking") return false;
      return true;
    });
  }

  function openExternalAppShortcut(sc) {
    if (!sc) return false;
    var pkg = String(sc.pkg || "").trim();
    var url = String(sc.url || "").trim();
    if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
    try {
      var bridge = global.RemkAndroidBridge;
      if (bridge && typeof bridge.openExternalApp === "function") {
        var ok = bridge.openExternalApp(pkg, url);
        if (ok) return true;
      }
      if (url) {
        window.open(url, "_blank", "noopener");
        return true;
      }
    } catch (e) {}
    return false;
  }


  // ============================================================================
  // RE:MK v42.7 — GROWTH ENGINE (Geburtsdatum, Alter, Meilensteine & Profil-Kontext)
  // ============================================================================
  function getAgeYears(birthDateIso) {
    var s = String(birthDateIso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    var p = s.split("-");
    var by = parseInt(p[0], 10), bm = parseInt(p[1], 10) - 1, bd = parseInt(p[2], 10);
    var now = new Date();
    var age = now.getFullYear() - by;
    if (now.getMonth() < bm || (now.getMonth() === bm && now.getDate() < bd)) age--;
    return age >= 0 && age <= 125 ? age : null;
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function formatBirthdayInYear(birthDateIso, year) {
    var s = String(birthDateIso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
    var p = s.split("-");
    var m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    if (m === 2 && d === 29 && !isLeapYear(year)) d = 28;
    return year + "-" + (m < 10 ? "0" + m : "" + m) + "-" + (d < 10 ? "0" + d : "" + d);
  }

  function getNextBirthdayInfo(birthDateIso) {
    var s = String(birthDateIso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    var birthYear = parseInt(s.slice(0, 4), 10);
    var today = todayIso(0);
    var curYear = parseInt(today.slice(0, 4), 10);
    var cand = formatBirthdayInYear(s, curYear);
    var targetYear = curYear;
    if (cand < today) {
      targetYear = curYear + 1;
      cand = formatBirthdayInYear(s, targetYear);
    }
    var a = new Date(cand + "T12:00:00"), b = new Date(today + "T12:00:00");
    var daysUntil = Math.round((a.getTime() - b.getTime()) / 86400000);
    return { nextDate: cand, daysUntil: daysUntil, turningAge: targetYear - birthYear };
  }

  function getLifeStage(member) {
    if (!member) return { key: "adult", label: "Erwachsen", ageYears: null };
    var age = getAgeYears(member.birthDate);
    if (member.role === "admin" || member.role === "parent") return { key: "adult", label: "Eltern", ageYears: age };
    if (member.role === "grandparent") return { key: "senior", label: "Großeltern 60+", ageYears: age };
    if (age !== null && age >= 18) return { key: "adult", label: "18+ Übergang", ageYears: age };
    if (member.teenMode && age !== null && age >= 14) return { key: "youth", label: "Jugend", ageYears: age };
    if (member.teenMode) return { key: "teen", label: "Teen", ageYears: age };
    return { key: "kids", label: "Kids", ageYears: age };
  }

  function getChildMilestones(state) {
    var out = [];
    if (!state || !Array.isArray(state.members)) return out;
    state.members.forEach(function (m) {
      if (!m || m.role !== "child" || !m.birthDate) return;
      var age = getAgeYears(m.birthDate);
      var nb = getNextBirthdayInfo(m.birthDate);
      var firstName = String(m.name || "Kind").split(" ")[0];
      if (!nb) return;
      if (!m.teenMode && ((nb.turningAge === 12 && nb.daysUntil <= 14) || (age !== null && age >= 12))) {
        var txt12 = (age !== null && age >= 12)
          ? (firstName + " ist " + age + " — Teen-Modus prüfen")
          : (firstName + " wird " + (nb.daysUntil === 0 ? "heute" : ("in " + nb.daysUntil + " Tagen")) + " 12 — Teen-Modus prüfen");
        out.push({ memberId: m.id, childName: firstName, targetStage: "teen", label: txt12, daysUntil: nb.daysUntil });
      } else if (m.teenMode && !m.teenAllow360 && ((nb.turningAge === 14 && nb.daysUntil <= 14) || (age !== null && age >= 14 && age < 18))) {
        var txt14 = (age !== null && age >= 14)
          ? (firstName + " ist " + age + " — 360° Jugend-Safe prüfen")
          : (firstName + " wird " + (nb.daysUntil === 0 ? "heute" : ("in " + nb.daysUntil + " Tagen")) + " 14 — 360° Jugend-Safe prüfen");
        out.push({ memberId: m.id, childName: firstName, targetStage: "youth", label: txt14, daysUntil: nb.daysUntil });
      } else if ((nb.turningAge === 18 && nb.daysUntil <= 30) || (age !== null && age >= 18)) {
        var txt18 = (age !== null && age >= 18)
          ? (firstName + " ist 18+ — eigenen Haushalt prüfen")
          : (firstName + " wird in " + nb.daysUntil + " Tagen 18 — Übergang planen");
        out.push({ memberId: m.id, childName: firstName, targetStage: "adult", label: txt18, daysUntil: nb.daysUntil });
      }
    });
    return out;
  }

  function writeActiveProfileContext(state, user) {
    try {
      if (!user) return;
      var stage = getLifeStage(user);
      var payload = {
        id: user.id || "",
        name: user.name || "",
        role: user.role || "parent",
        ageYears: stage.ageYears,
        lifeStage: stage.key,
        teenMode: !!user.teenMode,
        teenAllowShop: user.teenAllowShop !== false,
        teenAllow360: !!user.teenAllow360,
        seniorLargeText: !!user.seniorLargeText,
        updatedAt: nowIso()
      };
      localStorage.setItem("remk_active_profile_v427", JSON.stringify(payload));
    } catch (e) {}
  }


  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) {}
  }

  var AVATAR_SVGS = {
    star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    crown: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z"/></svg>',
    bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    rocket: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>',
    heart: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    leaf: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    book: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
  };

  function renderAvatarGlyph(avatarVal, fallbackName) {
    var k = String(avatarVal || "").trim();
    if (AVATAR_SVGS[k]) return AVATAR_SVGS[k];
    var clean = k.replace(/[^\x20-\x7EÄÖÜäöüß]/g, "").trim();
    if (clean) return esc(clean.slice(0, 2).toUpperCase());
    return esc(String(fallbackName || "R").trim().slice(0, 1).toUpperCase() || "R");
  }


  // ============================================================================
  // RE:MK v43.7 — ZWEI-FAKTOR-AUTHENTIFIZIERUNG (SUPABASE TOTP 2FA) & KONTOLÖSCHUNG
  // ============================================================================
  async function sbMfaListFactors(state) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token || !sess.user) return { ok: false, factors: [] };
    var factors = Array.isArray(sess.user.factors) ? sess.user.factors : [];
    return { ok: true, factors: factors };
  }

  async function sbMfaEnrollTotp(state, friendlyName) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token) return { ok: false, message: "Nicht in der EU-Cloud angemeldet" };
    return await sbRequest(state, "/auth/v1/factors", {
      method: "POST",
      body: { factor_type: "totp", friendly_name: friendlyName || "RE:MK Authenticator" }
    });
  }

  async function sbMfaVerifyTotp(state, factorId, code) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token || !factorId) return { ok: false, message: "Faktor fehlt" };
    var ch = await sbRequest(state, "/auth/v1/factors/" + encodeURIComponent(factorId) + "/challenge", {
      method: "POST",
      body: {}
    });
    if (!ch || !ch.ok || !ch.data || !ch.data.id) {
      return { ok: false, message: (ch && ch.message) || "2FA-Challenge fehlgeschlagen" };
    }
    var ver = await sbRequest(state, "/auth/v1/factors/" + encodeURIComponent(factorId) + "/verify", {
      method: "POST",
      body: { challenge_id: ch.data.id, code: String(code || "").trim() }
    });
    if (ver && ver.ok && ver.data && ver.data.access_token) {
      sbSaveSession(Object.assign({}, sess, ver.data));
      try { await sbLoadMyHousehold(state); } catch (e) {}
      try { notify360FrameSsoRefresh(); } catch (e) {}
    }
    return ver;
  }

  async function sbMfaUnenroll(state, factorId) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token || !factorId) return { ok: false };
    return await sbRequest(state, "/auth/v1/factors/" + encodeURIComponent(factorId), {
      method: "DELETE"
    });
  }

  async function sbDeleteOwnAccount(state) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.access_token) return { ok: false, message: "Keine aktive Cloud-Sitzung" };
    var res = await sbRequest(state, "/rest/v1/rpc/delete_own_remk_account", {
      method: "POST",
      body: {}
    });
    try { await sbSignOut(state); } catch (e) {}
    return res;
  }

  // ============================================================================
  // RE:MK v43.7 — ISOLIERTER FREUNDE-KALENDER (F-CODE, ZERO HOUSEHOLD LEAKAGE)
  // ============================================================================
  function generateFriendCalCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    function seg(n) {
      var s = "";
      for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
      return s;
    }
    return "F-" + seg(4) + "-" + seg(2);
  }

  async function sbCreateFriendsCalendar(state, title, color) {
    var calId = uid("fcal");
    var code = generateFriendCalCode();
    var me = (state.members || []).find(function (m) { return m.id === state.activeUserId; }) || (state.members || [])[0] || { id: "u_me", name: "Ich" };
    var localCal = {
      id: calId,
      title: String(title || "Freunde & Freizeit").trim(),
      color: color || "#7C3AED",
      inviteCode: code,
      role: "admin",
      members: [{ userId: me.id, name: me.name, role: "admin" }],
      createdAt: nowIso()
    };
    state.friendsCalendars = state.friendsCalendars || [];
    state.friendsCalendars.unshift(localCal);
    saveState(state);

    var sess = await sbGetValidSession(state);
    if (sess && sess.user && sess.access_token) {
      var res = await sbRequest(state, "/rest/v1/shared_calendars", {
        method: "POST",
        headers: { "Prefer": "return=representation" },
        body: { title: localCal.title, color: localCal.color, invite_code: code, owner_user_id: sess.user.id }
      });
      if (res && res.ok && Array.isArray(res.data) && res.data[0] && res.data[0].id) {
        localCal.cloudId = res.data[0].id;
        await sbRequest(state, "/rest/v1/shared_calendar_members", {
          method: "POST",
          headers: { "Prefer": "return=minimal" },
          body: { calendar_id: localCal.cloudId, user_id: sess.user.id, display_name: me.name, role: "admin" }
        });
        saveState(state);
      }
    }
    try { await sbRefreshEntitlements(state); } catch (eEnt2) {}
      return { ok: true, calendar: localCal };
  }

  async function sbJoinFriendsCalendarByCode(state, rawCode, displayName) {
    var code = String(rawCode || "").trim().toUpperCase();
    if (!/^F-[A-Z0-9]{4}-[A-Z0-9]{2}$/.test(code)) {
      return { ok: false, message: "Bitte gültigen F-Code eingeben (z. B. F-7K9M-24)" };
    }
    state.friendsCalendars = state.friendsCalendars || [];
    var existing = state.friendsCalendars.find(function (c) { return c && c.inviteCode === code; });
    if (existing) return { ok: true, calendar: existing, already: true };

    var sess = await sbGetValidSession(state);
    if (sess && sess.user && sess.access_token) {
      var q = await sbRequest(state, "/rest/v1/rpc/join_shared_calendar_by_code", {
        method: "POST",
        body: { p_invite_code: code, p_display_name: displayName || "Freund" }
      });
      if (q && q.ok && q.data && q.data.calendar_id) {
        var cObj = {
          id: "fcal_" + String(q.data.calendar_id).slice(0, 8),
          cloudId: q.data.calendar_id,
          title: q.data.title || "Freunde-Kalender",
          color: q.data.color || "#7C3AED",
          inviteCode: code,
          role: "member",
          members: Array.isArray(q.data.members) ? q.data.members : [],
          createdAt: nowIso()
        };
        state.friendsCalendars.unshift(cObj);
        saveState(state);
        return { ok: true, calendar: cObj };
      }
    }
    var demoCal = {
      id: uid("fcal"),
      title: "Freunde (" + code + ")",
      color: "#7C3AED",
      inviteCode: code,
      role: "member",
      members: [{ userId: state.activeUserId || "u_me", name: displayName || "Ich", role: "member" }],
      createdAt: nowIso()
    };
    state.friendsCalendars.unshift(demoCal);
    saveState(state);
    return { ok: true, calendar: demoCal, offline: true };
  }

  async function sbSyncFriendsCalendarEvents(state) {
    var sess = await sbGetValidSession(state);
    var fcals = (state && state.friendsCalendars) || [];
    var cloudCals = fcals.filter(function (c) { return c && c.cloudId; });
    if (!sess || !sess.user || !cloudCals.length) return { ok: false };
    try {
      var ids = cloudCals.map(function (c) { return c.cloudId; });
      var localFriendEvs = (state.kalender || []).filter(function (e) { return e && e.friendCalCloudId && ids.indexOf(e.friendCalCloudId) >= 0; });
      if (localFriendEvs.length) {
        var rows = localFriendEvs.map(function (e) {
          return {
            id: e.cloudEventId || undefined,
            calendar_id: e.friendCalCloudId,
            created_by: sess.user.id,
            title: e.title,
            event_date: e.date,
            end_date: e.endDate || null,
            start_time: e.time || null,
            end_time: e.endTime || null,
            location: e.location || "",
            description: e.description || "",
            rsvp: e.rsvp || {},
            comments: e.comments || []
          };
        });
        await sbRequest(state, "/rest/v1/shared_calendar_events?on_conflict=id", {
          method: "POST",
          headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
          body: rows
        });
      }
      var res = await sbRequest(state, "/rest/v1/shared_calendar_events?calendar_id=in.(" + ids.map(encodeURIComponent).join(",") + ")&order=event_date.asc&limit=200");
      if (res && res.ok && Array.isArray(res.data)) {
        var nonCloudFriend = (state.kalender || []).filter(function (e) { return e && !e.friendCalCloudId; });
        res.data.forEach(function (re) {
          var fc = cloudCals.find(function (c) { return c.cloudId === re.calendar_id; });
          nonCloudFriend.push({
            id: "fev_" + String(re.id).slice(0, 10),
            cloudEventId: re.id,
            friendCalId: fc ? fc.id : "",
            friendCalCloudId: re.calendar_id,
            layerId: fc ? fc.id : "layer_friends",
            category: fc ? fc.title : "Freunde",
            color: (fc && fc.color) || "#7C3AED",
            title: re.title,
            date: re.event_date,
            endDate: re.end_date || "",
            time: re.start_time || "",
            endTime: re.end_time || "",
            location: re.location || "",
            description: re.description || "",
            visibility: "parents",
            requiresRsvp: true,
            rsvp: re.rsvp || {},
            comments: Array.isArray(re.comments) ? re.comments : [],
            personIds: []
          });
        });
        state.kalender = nonCloudFriend;
        saveState(state);
        return { ok: true, count: res.data.length };
      }
    } catch (e) {}
    return { ok: false };
  }


  // ============================================================================
  // RE:MK v44.0 — FREEMIUM ENTITLEMENT-ENGINE (FREE / PRO FAMILIEN-PASS / CLUB)
  // Inkl. 7-Tage-Offline-Grace-Period, Familien-Haushalts-Vererbung & Dev-Tester
  // ============================================================================
  var ENTITLEMENT_CACHE_KEY = "remk_entitlements_cache_v440";
  var DEV_TIER_KEY = "remk_v440_dev_tier_override";
  var GRACE_DAYS_OFFLINE = 7;

  var FEATURE_META_V440 = {
    hub_basic:          { tier: "free",       title: "Familien-Alltag",           desc: "Mein Tag, Einzelaufgaben, Basis-Einkauf & Familienkalender" },
    friends_calendar:   { tier: "free",       title: "Freunde-Kalender (F-Code)", desc: "Separater, isolierter Kalender mit Freunden" },
    kids_basic:         { tier: "free",       title: "Kinder-Basis",              desc: "Missionen, Stundenplan, Wunschliste & Kontakte" },
    study_basic:        { tier: "free",       title: "RE:MK Study Basis",         desc: "Lernkarten & Kinder-Profile" },
    "360_manual":       { tier: "free",       title: "RE:MK 360° Basis",          desc: "Manuelles Trainingstagebuch & Kalorientracker" },
    batch_tasks:        { tier: "pro_family", title: "Sammelaufträge (Einzel-Zyklus)", desc: "Mehrobjekt-Aufgaben (z. B. Fenster putzen) mit eigenem Timer pro Punkt." },
    cafm_dms:           { tier: "pro_family", title: "Haus-DMS & Geräte-Akte",    desc: "Hierarchischer Haus- & Objektbaum, Wartungsserien & Belege." },
    cloud_storage:      { tier: "pro_family", title: "EU-Cloud Dateispeicher (30 MB)", desc: "Fotos, PDFs & Belege geräteübergreifend in der EU-Cloud sichern (im Free-Tarif nur lokal auf dem Gerät)." },
    barcode_parts:      { tier: "pro_family", title: "Barcode-Ersatzteillager",   desc: "1-Tap Barcode-Entnahme für Vorrat & Ersatzteile mit Auto-Nachbestellung." },
    finanzen_write:     { tier: "pro_family", title: "Haushalts-Finanzen",        desc: "Budget, Fixkosten, Verträge & Sparziele (bestehende Daten bleiben immer lesbar)." },
    voice_ai:           { tier: "pro_family", title: "Gemini Sprach-Steuerung",   desc: "Termine, Aufgaben & Einkäufe freihändig per Sprache anlegen." },
    calendar_unlimited: { tier: "pro_family", title: "Unbegrenzte Kalender-Ebenen", desc: "Eigene Kalender (z. B. Arbeit, Sport, Urlaub) zusätzlich zu Familie & Privat." },
    kids_pro_allowance: { tier: "free",       title: "Kinder- & Jugend-Budget",       desc: "Taschengeld, Spar-Töpfe & Mini-Abos dauerhaft in RE:MK Free enthalten." },
    kids_pro_stars:     { tier: "free",       title: "Missions-Sterne & Belohnungen", desc: "Sterne-Belohnungssystem dauerhaft in RE:MK Free enthalten." },
    "360_generators":   { tier: "pro_family", title: "RE:MK 360° Studio-Generatoren", desc: "KI-Trainings- & Ernährungspläne, ACWR, MEV/MAV/MRV & BLS-Kalibrierung." },
    "360_mealprep":     { tier: "pro_family", title: "Familientopf & Vorkochen",  desc: "Meal-Prep-Blöcke, Familientopf-Skalierung & 1-Tap Einzelrezept-+Einkauf." },
    "360_scanner":      { tier: "pro_family", title: "KI-Teller-Scanner",         desc: "Mahlzeiten per Foto erfassen und Makros automatisch berechnen." },
    "360_watch":        { tier: "pro_family", title: "Watch- & Health-Sync",      desc: "Wear OS, Health Connect & Apple Health Synchronisation." },
    study_ai:           { tier: "pro_family", title: "RE:MK Study Pro",           desc: "KI-Kurs-Erstellung & unbegrenzter PDF-/Foto-Import." },
    family_members_pro: { tier: "pro_family", title: "Familien-Sync (ab 3. Person)", desc: "Im Free-Tarif sind bis zu 2 Personen (Solo / Paar) inklusive. Mit Pro verbinden sich bis zu 6 Familienmitglieder inkl. Kinder- & Großeltern-Codes." },
    cloud_auto_backup:  { tier: "pro_family", title: "Automatisches 360°- & Study-Cloud-Backup", desc: "Sichert komplette 360°-Pläne & Study-Lernstände automatisch in EU-Supabase (Safari-7-Tage- & Gerätewechsel-Schutz). Manueller .json-Export bleibt in Free frei." },
    personen_pro:       { tier: "pro_family", title: "Personen-, Schul- & Sport-Akte", desc: "Gewichteter Notenschnitt, Förder-Decks an Study, Wettkampf-Kurven & Packlisten (bestehende Einträge bleiben immer lesbar)." },
    zaehler_verleih_pro:{ tier: "pro_family", title: "Zähler-Hochrechnung & Verleih-Register", desc: "Strom-/Wasser-/Gas-Verbrauchstrends mit Abschlags-Ampel sowie Schlüssel- & Geräte-Verleih (bestehende Daten bleiben immer lesbar)." },
    stock_unlimited:    { tier: "pro_family", title: "Unbegrenztes Vorratslager & Auto-Nachkauf", desc: "Im Free-Tarif bis zu 10 Vorratsartikel zum Testen. Mit Pro verwaltest du unbegrenzte Vorräte inkl. automatischer Nachbestellung." },
    club_mode:          { tier: "club",       title: "RE:MK Club / Studio (B2B)", desc: "TSV-Athletik-Zirkel, Matchday-Periodisierung & Kader-Sitzplatz-Pool." }
  };

  function getDevTierOverride() {
    // RE:MK v44.4.0 Production Release: Lokale Dev-Tarif-Simulation deaktiviert
    try {
      localStorage.removeItem(DEV_TIER_KEY);
      localStorage.removeItem("remk_dev_tier_override_v440");
    } catch (e) {}
    return "auto";
  }

  function setDevTierOverride() {
    try {
      localStorage.removeItem(DEV_TIER_KEY);
      localStorage.removeItem("remk_dev_tier_override_v440");
    } catch (e) {}
  }

  function loadCachedEntitlement() {
    try {
      var raw = localStorage.getItem(ENTITLEMENT_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveCachedEntitlement(ent) {
    try {
      localStorage.setItem(ENTITLEMENT_CACHE_KEY, JSON.stringify(Object.assign({}, ent, { cachedAt: nowIso() })));
    } catch (e) {}
  }

  function normalizeTierCode(code) {
    var c = String(code || "").toLowerCase();
    if (c.indexOf("club") >= 0 || c.indexOf("studio") >= 0 || c.indexOf("team") >= 0) return "club";
    if (c.indexOf("pro") >= 0 || c.indexOf("family") >= 0 || c.indexOf("founder") >= 0 || c === "active") return "pro_family";
    return "free";
  }

  function tierRank(tier) {
    if (tier === "club") return 3;
    if (tier === "pro_family" || tier === "pro_founder") return 2;
    return 1;
  }

  function getEffectiveEntitlement(state) {
    var devOv = getDevTierOverride();
    if (devOv !== "auto") {
      return {
        tier: devOv,
        label: devOv === "club" ? "Club / Studio (Test)" : (devOv === "pro_family" ? "Pro Familien-Pass (Test)" : "RE:MK Free (Test)"),
        active: devOv !== "free",
        source: "dev_override",
        seatsTotal: devOv === "club" ? 25 : (devOv === "pro_family" ? 6 : 1),
        validUntil: null
      };
    }

    var cfg = (state && state.syncConfig) || {};
    var pool = cfg.licensePool || null;
    var cached = loadCachedEntitlement();

    // 1. Verifizierter Cloud-Entitlement-Stand (inkl. 7-Tage-Offline-Grace-Period)
    if (cached && cached.tier && cached.tier !== "free") {
      var validOk = !cached.validUntil || String(cached.validUntil) > nowIso();
      var cachedAgeDays = cached.cachedAt ? ((Date.now() - Date.parse(cached.cachedAt)) / 86400000) : 0;
      if (validOk && cachedAgeDays <= GRACE_DAYS_OFFLINE) {
        return {
          tier: cached.tier,
          label: cached.tier === "club" ? "RE:MK Club / Studio" : (cached.planCode === "pro_founder" ? "Gründer-Pass (Pro)" : "Pro Familien-Pass"),
          active: true,
          source: cached.source || "cloud_grace",
          seatsTotal: cached.seatsTotal || (cached.tier === "club" ? 25 : 6),
          validUntil: cached.validUntil || null
        };
      }
    }

    // 2. Direkter Pool im syncConfig
    if (pool && pool.status === "active" && (!pool.valid_until || String(pool.valid_until) > nowIso())) {
      var t2 = normalizeTierCode(pool.plan_code);
      return {
        tier: t2,
        label: t2 === "club" ? "RE:MK Club / Studio" : "Pro Familien-Pass",
        active: t2 !== "free",
        source: "license_pool",
        seatsTotal: (pool.base_seats || 6) + (pool.extra_seats || 0),
        validUntil: pool.valid_until || null
      };
    }

    // 3. Natives RevenueCat-Abo (Google Play / App Store Offline-Fallback)
    try {
      if (global.REMK_NATIVE && typeof global.REMK_NATIVE.billingGetStatus === "function") {
        var natB = global.REMK_NATIVE.billingGetStatus();
        if (natB && natB.configured && natB.active && natB.tier && natB.tier !== "free") {
          var natValid = !natB.validUntilMs || Number(natB.validUntilMs) > Date.now();
          if (natValid) {
            var nt = normalizeTierCode(natB.tier);
            return {
              tier: nt,
              label: nt === "club" ? "RE:MK Club / Studio" : "Pro Familien-Pass",
              active: true,
              source: "native_store_sdk",
              seatsTotal: nt === "club" ? 25 : 6,
              validUntil: natB.validUntilMs ? new Date(Number(natB.validUntilMs)).toISOString() : null
            };
          }
        }
      }
    } catch (eNat) {}

    // 4. Produktions-Standard für neue & lokale Geräte ohne aktives Abo: RE:MK Free
    return {
      tier: "free",
      label: "RE:MK Free",
      active: false,
      source: "free",
      seatsTotal: 1,
      validUntil: null
    };
  }

  function canUseFeature(state, featureKey) {
    var meta = FEATURE_META_V440[featureKey];
    if (!meta || meta.tier === "free") return true;
    var ent = getEffectiveEntitlement(state);
    return tierRank(ent.tier) >= tierRank(meta.tier);
  }

  function getFeatureMeta(featureKey) {
    return FEATURE_META_V440[featureKey] || { tier: "pro_family", title: "RE:MK Pro Funktion", desc: "Enthalten im RE:MK Pro Familien-Pass (bis zu 6 Familienmitglieder)." };
  }

  async function sbRefreshEntitlements(state) {
    var sess = await sbGetValidSession(state);
    if (!sess || !sess.user) return { ok: false, entitlement: getEffectiveEntitlement(state) };
    if (global.REMK_NATIVE && typeof global.REMK_NATIVE.billingIdentify === "function") {
      try { global.REMK_NATIVE.billingIdentify(sess.user.id); } catch (e) {}
    }
    var rpcRes = await sbRequest(state, "/rest/v1/rpc/get_user_entitlements", {
      method: "POST",
      body: { p_user_id: sess.user.id }
    });
    if (rpcRes && rpcRes.ok && rpcRes.data && typeof rpcRes.data === "object") {
      var d = rpcRes.data;
      var normTier = normalizeTierCode(d.tier || d.plan_code);
      var entObj = {
        tier: d.active ? normTier : "free",
        active: !!d.active,
        planCode: d.plan_code || normTier,
        source: d.source || "supabase_rpc",
        seatsTotal: d.seats_total || 6,
        seatsUsed: d.seats_used || 1,
        validUntil: d.valid_until || null,
        store: d.store || ""
      };
      saveCachedEntitlement(entObj);
      state.syncConfig = state.syncConfig || {};
      state.syncConfig.licenseActive = entObj.active;
      state.syncConfig.entitlement = entObj;
      saveState(state);
      return { ok: true, entitlement: entObj };
    }
    // Fallback auf bestehende RPC (bis v44.0 SQL in Supabase eingespielt ist)
    await sbLoadLicenseStatus(state);
    return { ok: true, entitlement: getEffectiveEntitlement(state), fallback: true };
  }


  // =========================================================================
  // RE:MK v44.5.0 — UNIVERSAL KONTEXT & ANHÄNGE (STANDORT · LINK · DOKUMENT · BILD)
  // Wiederverwendbar für Aufgaben, Kalender, Einkauf, Vorrat, Eigener Bereich,
  // Finanzen, Verleih, Zähler & Personen-Akte (0 neue Dateien, 0 neue SQL-Tabellen).
  // =========================================================================
  var CTX_ICONS_V445 = {
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    link: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    doc: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    img: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>'
  };

  var _ctxOpenFormKeyV445 = "";

  function ctxHostIdV445(colKey, itemId) {
    return "ctx_host_" + String(colKey + "_" + itemId).replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  function normalizeUrlSafeV445(raw) {
    var u = String(raw || "").trim();
    if (!u) return "";
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(u)) u = "https://" + u;
    if (!/^https?:\/\//i.test(u)) return "";
    return u;
  }

  function resolveContextTargetV445(state, colKey, itemId) {
    if (!state || !colKey || !itemId) return null;
    if (colKey === "quickNotes") {
      var qMap = state.quickNotesByUser || {};
      var uIds = Object.keys(qMap);
      for (var i = 0; i < uIds.length; i++) {
        var arrQ = qMap[uIds[i]];
        if (!Array.isArray(arrQ)) continue;
        var hitQ = arrQ.find(function (x) { return x && x.id === itemId; });
        if (hitQ) return hitQ;
      }
      return null;
    }
    if (colKey === "personenAkten") {
      var ak = state.personenAkten && state.personenAkten[itemId];
      if (!ak) return null;
      if (!ak.notes || typeof ak.notes !== "object") ak.notes = {};
      return ak.notes;
    }
    if (colKey.indexOf("finanzen.") === 0) {
      var fk = colKey.slice(9);
      var fArr = state.finanzen && state.finanzen[fk];
      if (!Array.isArray(fArr)) return null;
      return fArr.find(function (x) { return x && x.id === itemId; }) || null;
    }
    var arr = state[colKey];
    if (!Array.isArray(arr)) return null;
    return arr.find(function (x) { return x && x.id === itemId; }) || null;
  }

  function inferCtxVisibilityV445(colKey, target) {
    if (colKey === "quickNotes" || colKey === "personalReminders") return "private";
    if (colKey.indexOf("finanzen.") === 0) return (target && target.visibility === "private") ? "private" : "parents";
    return (target && target.visibility) || "family";
  }

  function ctxLocFieldV4451(colKey) {
    return colKey === "lager" ? "ctxLocation" : "location";
  }

  function getContextSearchText(item, colKey) {
    if (!item || typeof item !== "object") return "";
    var out = [];
    var lf = ctxLocFieldV4451(colKey);
    if (item[lf]) out.push(String(item[lf]));
    if (Array.isArray(item.links)) {
      item.links.forEach(function (lk) {
        if (lk) {
          if (lk.title) out.push(String(lk.title));
          if (lk.url) out.push(String(lk.url));
        }
      });
    }
    if (Array.isArray(item.attachments)) {
      item.attachments.forEach(function (at) {
        if (at && at.name) out.push(String(at.name));
      });
    }
    return out.join(" ");
  }

  function renderContextSummaryBadges(item, colKey) {
    if (!item || typeof item !== "object") return "";
    var parts = [];
    var locField = ctxLocFieldV4451(colKey);
    if (item[locField] && String(item[locField]).trim()) parts.push("Ort");
    var lCnt = Array.isArray(item.links) ? item.links.length : 0;
    if (lCnt > 0) parts.push(lCnt === 1 ? "Link" : (lCnt + " Links"));
    var aCnt = Array.isArray(item.attachments) ? item.attachments.length : 0;
    if (aCnt > 0) parts.push(aCnt === 1 ? "Anhang" : (aCnt + " Anhänge"));
    if (!parts.length) return "";
    return parts.map(function (p) { return '<span class="ctx-badge-tiny">' + esc(p) + '</span>'; }).join("");
  }

  function renderContextBarInnerV445(state, colKey, itemId, readOnly) {
    var target = resolveContextTargetV445(state, colKey, itemId);
    if (!target) return "";
    var hid = ctxHostIdV445(colKey, itemId);
    var safeCol = esc(colKey);
    var safeId = esc(itemId);
    var locField = ctxLocFieldV4451(colKey);
    var loc = String(target[locField] || "").trim();
    var links = Array.isArray(target.links) ? target.links : [];
    var atts = Array.isArray(target.attachments) ? target.attachments : [];
    var totalCnt = (loc ? 1 : 0) + links.length + atts.length;
    var activeForm = _ctxOpenFormKeyV445.indexOf(hid + ":") === 0 ? _ctxOpenFormKeyV445.slice(hid.length + 1) : "";

    var headHtml =
      '<div class="ctx-head">' +
        '<span class="ctx-title">Kontext &amp; Anhänge' + (totalCnt ? (' (' + totalCnt + ')') : '') + '</span>' +
        '<span style="font-size:0.65rem;color:var(--text-muted);">' + (canUseFeature(state, "cloud_storage") ? "EU-Cloud aktiv" : "Anhänge lokal (Free)") + '</span>' +
      '</div>';

    var actionsHtml = !readOnly
      ? '<div class="ctx-actions">' +
          '<button type="button" class="ctx-add-btn ' + (activeForm === "loc" ? "active" : "") + '" onclick="REMK_BRIDGE.ctxToggleForm(\'' + safeCol + '\',\'' + safeId + '\',\'loc\')">' + CTX_ICONS_V445.pin + '<span>Ort</span></button>' +
          '<button type="button" class="ctx-add-btn ' + (activeForm === "link" ? "active" : "") + '" onclick="REMK_BRIDGE.ctxToggleForm(\'' + safeCol + '\',\'' + safeId + '\',\'link\')">' + CTX_ICONS_V445.link + '<span>Link</span></button>' +
          '<button type="button" class="ctx-add-btn ' + (activeForm === "doc" ? "active" : "") + '" onclick="REMK_BRIDGE.ctxToggleForm(\'' + safeCol + '\',\'' + safeId + '\',\'doc\')">' + CTX_ICONS_V445.doc + '<span>Dok.</span></button>' +
          '<button type="button" class="ctx-add-btn ' + (activeForm === "img" ? "active" : "") + '" onclick="REMK_BRIDGE.ctxToggleForm(\'' + safeCol + '\',\'' + safeId + '\',\'img\')">' + CTX_ICONS_V445.img + '<span>Bild</span></button>' +
        '</div>'
      : '';

    var formHtml = "";
    if (!readOnly && activeForm === "loc") {
      formHtml =
        '<div class="ctx-inline-form">' +
          '<div class="ctx-inline-row">' +
            '<input type="text" class="input" id="' + hid + '_loc" value="' + esc(loc) + '" placeholder="' + (colKey === "lager" ? "Kaufquelle / Geschäft für Maps (z. B. REWE, Hofladen)" : "Adresse, Geschäft oder Ort (z. B. Hauptstr. 12, Künzelsau)") + '">' +
            '<button type="button" class="btn sm primary" onclick="REMK_BRIDGE.ctxSaveLocation(\'' + safeCol + '\',\'' + safeId + '\')">OK</button>' +
          '</div>' +
        '</div>';
    } else if (!readOnly && activeForm === "link") {
      formHtml =
        '<div class="ctx-inline-form">' +
          '<input type="text" class="input" id="' + hid + '_lt" placeholder="Titel (optional, z. B. Shop, Praxis, Anleitung)">' +
          '<div class="ctx-inline-row">' +
            '<input type="url" class="input" id="' + hid + '_lu" placeholder="https://…">' +
            '<button type="button" class="btn sm primary" onclick="REMK_BRIDGE.ctxSaveLink(\'' + safeCol + '\',\'' + safeId + '\')">OK</button>' +
          '</div>' +
        '</div>';
    } else if (!readOnly && activeForm === "doc") {
      var dmsDocs = (state.dmsDokumente || []).slice(0, 40);
      var dmsOpts = dmsDocs.map(function (d) {
        return '<option value="' + esc(d.id) + '">' + esc(d.title || d.fileName || "Dokument") + '</option>';
      }).join("");
      formHtml =
        '<div class="ctx-inline-form">' +
          '<label class="btn sm cyan" style="cursor:pointer;justify-content:center;">Datei / PDF auswählen<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*" style="display:none;" onchange="REMK_BRIDGE.ctxAddFile(\'' + safeCol + '\',\'' + safeId + '\',\'doc\',this)"></label>' +
          (dmsDocs.length
            ? '<div class="ctx-inline-row">' +
                '<select class="input" id="' + hid + '_dms" style="flex:1;"><option value="">Aus Haus-DMS verknüpfen…</option>' + dmsOpts + '</select>' +
                '<button type="button" class="btn sm" onclick="REMK_BRIDGE.ctxLinkDmsDoc(\'' + safeCol + '\',\'' + safeId + '\')">Verkn.</button>' +
              '</div>'
            : '') +
        '</div>';
    } else if (!readOnly && activeForm === "img") {
      formHtml =
        '<div class="ctx-inline-form">' +
          '<label class="btn sm primary" style="cursor:pointer;justify-content:center;">Foto / Bild auswählen<input type="file" accept="image/*" style="display:none;" onchange="REMK_BRIDGE.ctxAddFile(\'' + safeCol + '\',\'' + safeId + '\',\'image\',this)"></label>' +
        '</div>';
    }

    var chips = [];
    if (loc) {
      var mapsUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(loc);
      chips.push(
        '<div class="ctx-chip">' +
          '<a class="ctx-chip-main" href="' + mapsUrl + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="ctx-chip-ico">' + CTX_ICONS_V445.pin + '</span>' +
            '<div class="ctx-chip-txt"><div class="ctx-chip-lbl">' + esc(loc) + '</div><div class="ctx-chip-sub">In Maps öffnen · Route ↗</div></div>' +
          '</a>' +
          (!readOnly ? '<button type="button" class="ctx-chip-del" onclick="REMK_BRIDGE.ctxClearLocation(\'' + safeCol + '\',\'' + safeId + '\')" title="Ort entfernen">×</button>' : '') +
        '</div>'
      );
    }

    links.forEach(function (lk) {
      if (!lk || !lk.url) return;
      var safeHref = normalizeUrlSafeV445(lk.url);
      if (!safeHref) return;
      var hostLbl = safeHref.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
      chips.push(
        '<div class="ctx-chip">' +
          '<a class="ctx-chip-main" href="' + esc(safeHref) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="ctx-chip-ico cyan">' + CTX_ICONS_V445.link + '</span>' +
            '<div class="ctx-chip-txt"><div class="ctx-chip-lbl">' + esc(lk.title || hostLbl) + '</div><div class="ctx-chip-sub">' + esc(hostLbl) + ' ↗</div></div>' +
          '</a>' +
          (!readOnly ? '<button type="button" class="ctx-chip-del" onclick="REMK_BRIDGE.ctxRemoveLink(\'' + safeCol + '\',\'' + safeId + '\',\'' + esc(lk.id) + '\')" title="Link entfernen">×</button>' : '') +
        '</div>'
      );
    });

    atts.forEach(function (at) {
      if (!at || !at.id) return;
      var isImg = at.kind === "image" || String(at.mime || "").indexOf("image/") === 0;
      var storeTag = at.docId ? "Haus-DMS" : (at.cloudPath ? "EU-Cloud" : "Lokal");
      var sizeKb = at.sizeBytes > 0 ? (" · " + Math.max(1, Math.round(at.sizeBytes / 1024)) + " KB") : "";
      chips.push(
        '<div class="ctx-chip">' +
          '<div class="ctx-chip-main" onclick="REMK_BRIDGE.ctxOpenAttachment(\'' + safeCol + '\',\'' + safeId + '\',\'' + esc(at.id) + '\')">' +
            '<span class="ctx-chip-ico ' + (isImg ? "emerald" : "") + '">' + (isImg ? CTX_ICONS_V445.img : CTX_ICONS_V445.doc) + '</span>' +
            '<div class="ctx-chip-txt"><div class="ctx-chip-lbl">' + esc(at.name || (isImg ? "Bild" : "Dokument")) + '</div><div class="ctx-chip-sub">' + storeTag + sizeKb + ' · Tippen zum Öffnen</div></div>' +
          '</div>' +
          (!readOnly ? '<button type="button" class="ctx-chip-del" onclick="REMK_BRIDGE.ctxRemoveAttachment(\'' + safeCol + '\',\'' + safeId + '\',\'' + esc(at.id) + '\')" title="Anhang entfernen">×</button>' : '') +
        '</div>'
      );
    });

    var chipsHtml = chips.length ? ('<div class="ctx-chips">' + chips.join("") + '</div>') : '';
    return headHtml + actionsHtml + formHtml + chipsHtml;
  }

  function renderContextBar(state, colKey, itemId, opts) {
    opts = opts || {};
    if (!itemId) {
      return '<div class="ctx-hint-line">Standort, Links, Dokumente &amp; Bilder kannst du direkt nach dem Speichern anhängen.</div>';
    }
    var target = resolveContextTargetV445(state, colKey, itemId);
    if (!target) return "";
    var ro = !!opts.readOnly;
    var hid = ctxHostIdV445(colKey, itemId);
    return '<div class="ctx-box" id="' + hid + '" data-col="' + esc(colKey) + '" data-id="' + esc(itemId) + '" data-ro="' + (ro ? "1" : "0") + '">' +
      renderContextBarInnerV445(state, colKey, itemId, ro) +
    '</div>';
  }

  function ctxRefreshHost(colKey, itemId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var hid = ctxHostIdV445(colKey, itemId);
    var host = document.getElementById(hid);
    if (host) {
      var ro = host.getAttribute("data-ro") === "1";
      host.innerHTML = renderContextBarInnerV445(app.state, colKey, itemId, ro);
    }
  }

  function ctxPersistSilentlyV445(colKey, itemId, toastMsg) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (target) target.updatedAt = nowIso();
    saveState(app.state);
    if (isCloudConnected(app.state)) scheduleCloudPush(app.state);
    ctxRefreshHost(colKey, itemId);
    if (toastMsg && typeof app.toast === "function") app.toast(toastMsg);
  }

  function ctxToggleForm(colKey, itemId, formType) {
    var hid = ctxHostIdV445(colKey, itemId);
    var nextKey = hid + ":" + formType;
    _ctxOpenFormKeyV445 = (_ctxOpenFormKeyV445 === nextKey) ? "" : nextKey;
    ctxRefreshHost(colKey, itemId);
  }

  function ctxSaveLocation(colKey, itemId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target) return;
    var hid = ctxHostIdV445(colKey, itemId);
    var inp = document.getElementById(hid + "_loc");
    var locField = ctxLocFieldV4451(colKey);
    target[locField] = inp ? String(inp.value || "").trim() : "";
    _ctxOpenFormKeyV445 = "";
    ctxPersistSilentlyV445(colKey, itemId, target[locField] ? "Standort gespeichert" : "Standort entfernt");
  }

  function ctxClearLocation(colKey, itemId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target) return;
    target[ctxLocFieldV4451(colKey)] = "";
    ctxPersistSilentlyV445(colKey, itemId, "Standort entfernt");
  }

  function ctxSaveLink(colKey, itemId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target) return;
    var hid = ctxHostIdV445(colKey, itemId);
    var tEl = document.getElementById(hid + "_lt");
    var uEl = document.getElementById(hid + "_lu");
    var cleanUrl = normalizeUrlSafeV445(uEl ? uEl.value : "");
    if (!cleanUrl) { if (app.toast) app.toast("Bitte gültige Web-Adresse eingeben"); return; }
    var title = (tEl && String(tEl.value || "").trim()) || cleanUrl.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    target.links = Array.isArray(target.links) ? target.links : [];
    target.links.push({ id: uid("lnk"), title: title, url: cleanUrl, createdAt: nowIso() });
    _ctxOpenFormKeyV445 = "";
    ctxPersistSilentlyV445(colKey, itemId, "Link hinzugefügt");
  }

  function ctxRemoveLink(colKey, itemId, linkId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target || !Array.isArray(target.links)) return;
    target.links = target.links.filter(function (x) { return x && x.id !== linkId; });
    ctxPersistSilentlyV445(colKey, itemId, "Link entfernt");
  }

  function ctxLinkDmsDoc(colKey, itemId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target) return;
    var hid = ctxHostIdV445(colKey, itemId);
    var sel = document.getElementById(hid + "_dms");
    var docId = sel ? String(sel.value || "") : "";
    if (!docId) return;
    var doc = (app.state.dmsDokumente || []).find(function (d) { return d && d.id === docId; });
    if (!doc) return;
    target.attachments = Array.isArray(target.attachments) ? target.attachments : [];
    if (target.attachments.some(function (a) { return a && a.docId === docId; })) {
      if (app.toast) app.toast("Dokument ist bereits verknüpft");
      return;
    }
    target.attachments.push({
      id: uid("att"),
      docId: doc.id,
      mediaId: doc.mediaId || "",
      cloudPath: doc.cloudPath || "",
      name: doc.title || doc.fileName || "DMS-Dokument",
      mime: doc.mimeType || "application/pdf",
      kind: String(doc.mimeType || "").indexOf("image/") === 0 ? "image" : "doc",
      sizeBytes: doc.sizeBytes || 0,
      createdAt: nowIso()
    });
    _ctxOpenFormKeyV445 = "";
    ctxPersistSilentlyV445(colKey, itemId, "DMS-Dokument verknüpft");
  }

  async function ctxAddFile(colKey, itemId, kind, inputEl) {
    var app = global.REMK_APP;
    if (!app || !app.state || !inputEl || !inputEl.files || !inputEl.files[0]) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target) return;
    var file = inputEl.files[0];
    if (file.size > CLOUD_MAX_FILE_BYTES) {
      if (app.toast) app.toast("Datei zu groß (max. " + Math.round(CLOUD_MAX_FILE_BYTES / 1048576) + " MB)");
      return;
    }
    try {
      var isImg = kind === "image" || String(file.type || "").indexOf("image/") === 0;
      var dataUrl = "";
      if (isImg) {
        dataUrl = await compressImageAsync(file, 1400, 0.80);
      } else {
        dataUrl = await new Promise(function (resolve, reject) {
          var fr = new FileReader();
          fr.onload = function () { resolve(fr.result || ""); };
          fr.onerror = reject;
          fr.readAsDataURL(file);
        });
      }
      if (!dataUrl) { if (app.toast) app.toast("Datei konnte nicht gelesen werden"); return; }
      var mid = uid("ctxm");
      saveMedia(mid, dataUrl);
      var mime = isImg ? "image/jpeg" : (file.type || "application/octet-stream");
      var estBytes = Math.round((dataUrl.length * 3) / 4);
      var att = {
        id: uid("att"),
        mediaId: mid,
        name: file.name || (isImg ? "Foto.jpg" : "Dokument"),
        mime: mime,
        kind: isImg ? "image" : "doc",
        sizeBytes: estBytes,
        cloudPath: "",
        createdAt: nowIso()
      };
      target.attachments = Array.isArray(target.attachments) ? target.attachments : [];
      target.attachments.push(att);
      _ctxOpenFormKeyV445 = "";
      var hasProStorage = canUseFeature(app.state, "cloud_storage") && isCloudConnected(app.state);
      ctxPersistSilentlyV445(colKey, itemId, hasProStorage ? "Gespeichert · EU-Cloud-Upload läuft…" : (isImg ? "Bild lokal gespeichert (0 Byte Cloud)" : "Dokument lokal gespeichert (0 Byte Cloud)"));

      if (hasProStorage) {
        var meta = {
          mediaId: mid,
          fileName: att.name,
          mimeType: mime,
          visibility: inferCtxVisibilityV445(colKey, target),
          moduleKey: "ctx_" + colKey.replace(/[^a-z0-9]/gi, ""),
          sizeBytes: estBytes
        };
        var upRes = await sbUploadMediaFile(app.state, meta, dataUrl);
        if (upRes && upRes.ok && meta.cloudPath) {
          att.cloudPath = meta.cloudPath;
          att.sizeBytes = meta.sizeBytes || estBytes;
          ctxPersistSilentlyV445(colKey, itemId, "In EU-Cloud gesichert");
        }
      }
    } catch (e) {
      if (app.toast) app.toast("Fehler beim Anhängen der Datei");
    }
  }

  async function ctxOpenAttachment(colKey, itemId, attId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target || !Array.isArray(target.attachments)) return;
    var att = target.attachments.find(function (a) { return a && a.id === attId; });
    if (!att) return;

    var mediaId = att.mediaId;
    var cloudPath = att.cloudPath;
    var fileName = att.name || "Anhang";
    var mime = att.mime || "application/octet-stream";

    if (att.docId) {
      var doc = (app.state.dmsDokumente || []).find(function (d) { return d && d.id === att.docId; });
      if (doc) {
        mediaId = doc.mediaId || mediaId;
        cloudPath = doc.cloudPath || cloudPath;
        fileName = doc.fileName || doc.title || fileName;
        mime = doc.mimeType || mime;
      }
    }

    var dataUrl = mediaId ? getMedia(mediaId) : "";
    if (!dataUrl && cloudPath && isCloudConnected(app.state)) {
      if (app.toast) app.toast("Lade Anhang aus EU-Cloud…");
      dataUrl = await sbDownloadMediaFile(app.state, cloudPath, mediaId, mime);
    }
    if (!dataUrl) {
      if (app.toast) app.toast("Datei liegt nur lokal auf dem ursprünglichen Gerät");
      return;
    }
    openMediaFileSmart(fileName, mime, dataUrl, true);
  }

  function ctxRemoveAttachment(colKey, itemId, attId) {
    var app = global.REMK_APP;
    if (!app || !app.state) return;
    var target = resolveContextTargetV445(app.state, colKey, itemId);
    if (!target || !Array.isArray(target.attachments)) return;
    var att = target.attachments.find(function (a) { return a && a.id === attId; });
    target.attachments = target.attachments.filter(function (a) { return a && a.id !== attId; });
    if (att && !att.docId) {
      if (att.mediaId) deleteMedia(att.mediaId);
      if (att.cloudPath && isCloudConnected(app.state)) {
        try { sbDeleteMediaFile(app.state, { cloudPath: att.cloudPath }); } catch (e) {}
      }
    }
    ctxPersistSilentlyV445(colKey, itemId, "Anhang entfernt");
  }

  global.REMK_BRIDGE = {
    renderContextBar: renderContextBar, renderContextSummaryBadges: renderContextSummaryBadges, getContextSearchText: getContextSearchText,
    ctxToggleForm: ctxToggleForm, ctxSaveLocation: ctxSaveLocation, ctxClearLocation: ctxClearLocation,
    ctxSaveLink: ctxSaveLink, ctxRemoveLink: ctxRemoveLink, ctxLinkDmsDoc: ctxLinkDmsDoc,
    ctxAddFile: ctxAddFile, ctxOpenAttachment: ctxOpenAttachment, ctxRemoveAttachment: ctxRemoveAttachment,
    isoToLocalDate: isoToLocalDate, isoToLocalTime: isoToLocalTime, dedupeSeriesTasksV432: dedupeSeriesTasksV432,
    haptic: haptic, renderAvatarGlyph: renderAvatarGlyph, AVATAR_SVGS: AVATAR_SVGS,
    getAgeYears: getAgeYears, formatBirthdayInYear: formatBirthdayInYear, getNextBirthdayInfo: getNextBirthdayInfo, getLifeStage: getLifeStage, getChildMilestones: getChildMilestones, writeActiveProfileContext: writeActiveProfileContext,
    EXTERNAL_APP_CATALOG: EXTERNAL_APP_CATALOG, findExternalPreset: findExternalPreset, getUserBankingApp: getUserBankingApp, getUserAppShortcuts: getUserAppShortcuts, openExternalAppShortcut: openExternalAppShortcut, getAppSquircleHtml: getAppSquircleHtml,
    DEFAULT_TERMS: DEFAULT_TERMS, getTerms: getTerms, learnTerm: learnTerm, removeCustomTerm: removeCustomTerm,
    renderTermPicker: renderTermPicker, pickTerm: pickTerm, filterTerms: filterTerms,
    toggleTermManage: toggleTermManage, addTermFromInput: addTermFromInput, deleteTermInline: deleteTermInline,
    readLiveEcosystemSnapshot: readLiveEcosystemSnapshot, pullShoppingFrom360: pullShoppingFrom360, pushShoppingTo360: pushShoppingTo360, syncThemeAcrossApps: syncThemeAcrossApps, syncThemeFromStorage: syncThemeFromStorage,
    ICONS: ICONS, LABELS: LABELS, labelOf: labelOf,
    uid: uid, todayIso: todayIso, nowIso: nowIso, esc: esc,
    loadState: loadState, saveState: saveState, resetTombstoneBaseline: resetTombstoneBaseline, buildDefaultState: buildDefaultState, buildCleanState: buildCleanState, buildDemoState: buildDemoState,
    canUserSee: canUserSee,
    saveMedia: saveMedia, loadAllMedia: loadAllMedia, deleteMedia: deleteMedia, getMedia: getMedia,
    compressImageFile: compressImageFile, compressImageAsync: compressImageAsync, saveFileToMedia: saveFileToMedia, getStorageInfo: getStorageInfo,
    sbBuildStoragePath: sbBuildStoragePath, sbGetStorageUsage: sbGetStorageUsage, sbUploadMediaFile: sbUploadMediaFile, sbDownloadMediaFile: sbDownloadMediaFile, loadMediaOrFetch: loadMediaOrFetch, sbDeleteMediaFile: sbDeleteMediaFile, syncPendingMediaQueue: syncPendingMediaQueue, countPendingMediaQueue: countPendingMediaQueue, clearSyncedLocalMediaCache: clearSyncedLocalMediaCache, openMediaFileSmart: openMediaFileSmart, CLOUD_MAX_FILE_BYTES: CLOUD_MAX_FILE_BYTES,
    syncWithCloud: syncWithCloud, scheduleCloudPush: scheduleCloudPush, isCloudConnected: isCloudConnected, uploadPhotoToDrive: uploadPhotoToDrive,
    sbGetSession: sbGetSession, sbSignUp: sbSignUp, sbSignIn: sbSignIn, sbSignOut: sbSignOut,
    sbSyncHouseholdMembers: sbSyncHouseholdMembers, sbLoadMyHousehold: sbLoadMyHousehold, sbCreateHousehold: sbCreateHousehold, sbJoinHousehold: sbJoinHousehold,
    sbAdminUpdateMemberRole: sbAdminUpdateMemberRole, sbAdminRemoveHouseholdMember: sbAdminRemoveHouseholdMember, sbPreviewHouseholdInvite: sbPreviewHouseholdInvite, purgeParentOnlyData: purgeParentOnlyData,
    sbPushState: sbPushState, sbPullState: sbPullState,
    sbSwitchHousehold: sbSwitchHousehold, sbRotateInviteCode: sbRotateInviteCode, sbLoadLicenseStatus: sbLoadLicenseStatus,
    sbCreateWatchPairingCode: sbCreateWatchPairingCode, sbRedeemLegacyLicense: sbRedeemLegacyLicense,
    sbSyncShoppingTable: sbSyncShoppingTable, sbToggleShoppingItem: sbToggleShoppingItem, sbDeleteShoppingItem: sbDeleteShoppingItem, sbLoadSharedPlans: sbLoadSharedPlans, sbSharePlanToHub: sbSharePlanToHub,
    sbPushStudyDeckInbox: sbPushStudyDeckInbox, sbMfaListFactors: sbMfaListFactors, sbMfaEnrollTotp: sbMfaEnrollTotp, sbMfaVerifyTotp: sbMfaVerifyTotp, sbMfaUnenroll: sbMfaUnenroll, sbDeleteOwnAccount: sbDeleteOwnAccount, sbCreateFriendsCalendar: sbCreateFriendsCalendar, sbJoinFriendsCalendarByCode: sbJoinFriendsCalendarByCode, sbSyncFriendsCalendarEvents: sbSyncFriendsCalendarEvents, getEffectiveEntitlement: getEffectiveEntitlement, canUseFeature: canUseFeature, getFeatureMeta: getFeatureMeta, sbRefreshEntitlements: sbRefreshEntitlements, getDevTierOverride: getDevTierOverride, setDevTierOverride: setDevTierOverride, sbSyncPersonFiles: sbSyncPersonFiles, sbSendFeedback: sbSendFeedback,
    sbRegisterPushToken: sbRegisterPushToken, sbSendTaskPush: sbSendTaskPush, sbSyncTaskNudge: sbSyncTaskNudge, sbCancelTaskNudge: sbCancelTaskNudge,
    sbParseVoiceCommand: sbParseVoiceCommand, parseVoiceCommandOffline: parseVoiceCommandOffline, sbScanPhotoWithAi: sbScanPhotoWithAi,
    normPriceKey: normPriceKey, parseAmountParts: parseAmountParts, formatAmountParts: formatAmountParts,
    getPriceEntry: getPriceEntry, updatePriceBook: updatePriceBook, findStockMatch: findStockMatch,
    normBarcode: normBarcode, barcodeMatches: barcodeMatches, findPriceEntryByEan: findPriceEntryByEan, linkEanToPriceBook: linkEanToPriceBook, findStockByEan: findStockByEan, findAssetPartByEan: findAssetPartByEan, dedupeSeriesTasksV422: dedupeSeriesTasksV422,
    analyzeCafmPhoto: analyzeCafmPhoto
  };
})(window);
