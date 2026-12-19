/* ============================================================================
   RE:MK Modul: Zählerstände & Energie v44.6.8 (Foto- & Sprach-Ablesung + Kontext)
   ============================================================================ */
(function (global) {
  "use strict";

  var _pendingScanPhoto = null;
  var _voiceListening = false;
  var _webSpeechRec = null;

  var METER_ICONS = {
    strom: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
    wasser: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    gas: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-3-2.5-5.5-2-8.5 2.5 2 5 5.5 5 9.5a9 9 0 1 1-18 0c0-4 2.5-7.5 5-9.5z"/></svg>',
    other: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  function iconForMeter(m) {
    var s = ((m.name || "") + " " + (m.unit || "")).toLowerCase();
    if (s.indexOf("strom") >= 0 || s.indexOf("kwh") >= 0 || s.indexOf("pv") >= 0) return METER_ICONS.strom;
    if (s.indexOf("wasser") >= 0) return METER_ICONS.wasser;
    if (s.indexOf("gas") >= 0 || s.indexOf("heiz") >= 0 || s.indexOf("öl") >= 0) return METER_ICONS.gas;
    return METER_ICONS.other;
  }

  function addDaysIso(iso, days) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    var dt = new Date(iso + "T12:00:00");
    dt.setDate(dt.getDate() + (parseInt(days, 10) || 0));
    var y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, "0"), d = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getNextReadingDue(m) {
    if (!m) return "";
    var days = parseInt(m.remindDays || 0, 10) || 0;
    if (days <= 0) return "";
    var r = (m.readings || []).slice().sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); });
    var baseDate = r.length ? r[r.length - 1].date : global.REMK_BRIDGE.todayIso(0);
    return addDaysIso(baseDate, days);
  }

  function getDueMeters(state) {
    var list = (state && state.zaehler) || [];
    var today = global.REMK_BRIDGE.todayIso(0);
    var out = [];
    list.forEach(function (m) {
      var nextIso = getNextReadingDue(m);
      if (!nextIso) return;
      var diff = Math.round((new Date(nextIso + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86400000);
      if (diff <= 3) {
        out.push({
          id: m.id,
          name: m.name,
          unit: m.unit || "",
          nextIso: nextIso,
          diffDays: diff,
          overdue: diff < 0,
          label: diff < 0 ? ("Ablesung " + Math.abs(diff) + " T. überfällig") : (diff === 0 ? "Heute ablesen" : ("Ablesen in " + diff + " T."))
        });
      }
    });
    out.sort(function (a, b) { return a.diffDays - b.diffDays; });
    return out;
  }

  function calcStats(m) {
    var r = (m.readings || []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    if (!r.length) return { latest: 0, lastDate: "—", perDay: 0, monthlyEur: 0, diffPct: 0, status: "Neu", warn: false };
    var lat = r[r.length - 1];
    if (r.length < 2) return { latest: lat.value, lastDate: lat.date, perDay: 0, monthlyEur: 0, diffPct: 0, status: "1 Stand", warn: false };
    var prev = r[r.length - 2];
    var days = Math.max(1, Math.round((new Date(lat.date) - new Date(prev.date)) / 86400000));
    var perDay = Math.max(0, lat.value - prev.value) / days;
    var monthlyEur = perDay * 30.4 * (m.pricePerUnit || 0);
    var diffPct = m.monthlyAdvance > 0 ? Math.round(((monthlyEur - m.monthlyAdvance) / m.monthlyAdvance) * 100) : 0;
    var warn = m.monthlyAdvance > 0 && diffPct > 5;
    var status = warn ? ("+" + diffPct + " % Trend") : (m.monthlyAdvance > 0 ? "Im Plan" : "Normal");
    return { latest: lat.value, lastDate: lat.date, perDay: perDay, monthlyEur: monthlyEur, diffPct: diffPct, status: status, warn: warn };
  }

  function renderRemindOptions(selectedDays) {
    var cur = parseInt(selectedDays || 0, 10) || 0;
    return [
      { v: 0, l: "Keine Erinnerung" },
      { v: 30, l: "Monatlich (alle 30 Tage)" },
      { v: 90, l: "Quartalsweise (alle 90 Tage)" },
      { v: 180, l: "Halbjährlich (alle 180 Tage)" },
      { v: 365, l: "Jährlich (alle 365 Tage)" }
    ].map(function (o) {
      return '<option value="' + o.v + '" ' + (cur === o.v ? "selected" : "") + '>' + o.l + '</option>';
    }).join("");
  }

  function attachPhotoToMeter(app, m, photoObj, readingVal, dateIso) {
    if (!m || !photoObj || !photoObj.mediaId) return;
    var B = global.REMK_BRIDGE;
    m.attachments = Array.isArray(m.attachments) ? m.attachments : [];
    var att = {
      id: B.uid("att"),
      mediaId: photoObj.mediaId,
      cloudPath: "",
      name: "Zählerfoto " + dateIso + " (" + readingVal + " " + (m.unit || "") + ")",
      mime: photoObj.mimeType || "image/jpeg",
      kind: "image",
      sizeBytes: photoObj.sizeBytes || 0,
      createdAt: B.nowIso ? B.nowIso() : new Date().toISOString()
    };
    m.attachments.unshift(att);
    if (B.canUseFeature && B.canUseFeature(app.state, "cloud_storage") && B.isCloudConnected && B.isCloudConnected(app.state) && typeof B.sbUploadMediaFile === "function") {
      B.sbUploadMediaFile(app.state, {
        mediaId: photoObj.mediaId,
        fileName: photoObj.fileName || "zaehlerfoto.jpg",
        mimeType: photoObj.mimeType || "image/jpeg",
        dataUrl: photoObj.dataUrl || "",
        moduleKey: "zaehler"
      }).then(function (up) {
        if (up && up.ok && up.storagePath) {
          att.cloudPath = up.storagePath;
          B.saveState(app.state);
        }
      }).catch(function () {});
    }
  }

  function stopVoiceReading() {
    _voiceListening = false;
    global._remkCustomVoiceResultCb = null;
    global._remkCustomVoiceStateCb = null;
    try {
      if (global.RemkAndroidBridge && typeof global.RemkAndroidBridge.stopNativeVoiceInput === "function") {
        global.RemkAndroidBridge.stopNativeVoiceInput();
      }
    } catch (e) {}
    try { if (_webSpeechRec) { _webSpeechRec.stop(); _webSpeechRec = null; } } catch (e2) {}
    var stEl = document.getElementById("z_voice_status");
    if (stEl) stEl.textContent = "";
  }

  function parseSpokenMeterText(text, meters) {
    var clean = String(text || "").trim();
    var low = clean.toLowerCase();
    var matchedMeterId = "";
    (meters || []).forEach(function (m) {
      if (matchedMeterId || !m || !m.name) return;
      var mn = m.name.toLowerCase();
      var tok = mn.split(/[\s\-_/]+/).filter(function (w) { return w.length >= 3; });
      if (tok.some(function (w) { return low.indexOf(w) >= 0; })) matchedMeterId = m.id;
    });
    // Konvertiere "komma" / "punkt" und entferne Leerzeichen zwischen Ziffernblöcken (z. B. "48 320 komma 5")
    var norm = low.replace(/\bkomma\b/g, ",").replace(/\bpunkt\b/g, ",");
    norm = norm.replace(/(\d)\s+(?=\d)/g, "$1");
    var mNum = norm.match(/\d+(?:[.,]\d+)?/);
    var val = mNum ? parseFloat(mNum[0].replace(",", ".")) : NaN;
    return { meterId: matchedMeterId, value: val, raw: clean };
  }

  function applyVoiceToFields(text, targetValInputId, targetSelectId) {
    var app = global.REMK_APP;
    var parsed = parseSpokenMeterText(text, (app.state && app.state.zaehler) || []);
    if (targetSelectId && parsed.meterId) {
      var sel = document.getElementById(targetSelectId);
      if (sel) {
        sel.value = parsed.meterId;
        onScanMeterChange();
      }
    }
    var stEl = document.getElementById("z_voice_status");
    if (!isNaN(parsed.value)) {
      var inp = document.getElementById(targetValInputId);
      if (inp) inp.value = String(parsed.value);
      if (stEl) stEl.textContent = 'Erkannt: "' + parsed.raw + '" → ' + parsed.value.toLocaleString("de-DE");
      app.toast("Zählerstand erkannt: " + parsed.value.toLocaleString("de-DE"));
    } else {
      if (stEl) stEl.textContent = 'Verstanden: "' + parsed.raw + '" (keine Zahl erkannt)';
      app.toast("Keine Zahl erkannt — bitte Zahl deutlich sprechen.");
    }
  }

  function startVoiceReading(targetValInputId, targetSelectId) {
    var app = global.REMK_APP;
    if (_voiceListening) { stopVoiceReading(); return; }
    var stEl = document.getElementById("z_voice_status");
    var bridge = global.RemkAndroidBridge;
    if (bridge && typeof bridge.startNativeVoiceInput === "function") {
      _voiceListening = true;
      if (stEl) stEl.textContent = "Höre zu… (z. B. „Strom 48320“ oder „124 Komma 5“)";
      global._remkCustomVoiceStateCb = function (state, detail) {
        if (state === "error" || state === "idle") {
          _voiceListening = false;
          if (stEl && state === "error") stEl.textContent = detail || "Spracheingabe beendet.";
        }
      };
      global._remkCustomVoiceResultCb = function (txt) {
        _voiceListening = false;
        applyVoiceToFields(txt, targetValInputId, targetSelectId);
      };
      bridge.startNativeVoiceInput("de-DE");
      return;
    }
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) {
      app.toast("Spracheingabe wird in diesem Browser nicht unterstützt.");
      return;
    }
    try {
      _voiceListening = true;
      if (stEl) stEl.textContent = "Höre zu… (z. B. „Strom 48320“)";
      _webSpeechRec = new SR();
      _webSpeechRec.lang = "de-DE";
      _webSpeechRec.interimResults = false;
      _webSpeechRec.maxAlternatives = 1;
      _webSpeechRec.onresult = function (ev) {
        _voiceListening = false;
        var txt = ev && ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
        if (txt) applyVoiceToFields(txt, targetValInputId, targetSelectId);
      };
      _webSpeechRec.onerror = function () {
        _voiceListening = false;
        if (stEl) stEl.textContent = "Spracheingabe abgebrochen.";
      };
      _webSpeechRec.onend = function () { _voiceListening = false; };
      _webSpeechRec.start();
    } catch (e) {
      _voiceListening = false;
      app.toast("Mikrofon konnte nicht gestartet werden.");
    }
  }

  async function onScanPhotoPicked(inp) {
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var file = inp && inp.files && inp.files[0];
    if (!file) return;
    try {
      app.toast("Bereite Zählerfoto auf…");
      var saved = await B.saveFileToMedia(file);
      _pendingScanPhoto = saved;
      var aiOn = app.canUsePhotoAiV447 && app.canUsePhotoAiV447();
      var box = document.getElementById("z_scan_photo_preview");
      if (box) {
        box.innerHTML =
          '<div class="z-photo-preview-card">' +
            '<img src="' + saved.dataUrl + '" alt="Zählerfoto">' +
            '<div class="z-photo-preview-bar"><span id="z_scan_ai_status">' + (aiOn ? 'Foto-KI liest Zählerstand aus…' : 'Zählerfoto bereit — Stand unten ablesen &amp; speichern') + '</span><button type="button" class="btn sm" onclick="REMK_MOD_ZAEHLER.clearScanPhoto()">Entfernen</button></div>' +
          '</div>';
      }
      var vEl = document.getElementById("f_z_scan_v") || document.getElementById("f_z_v");
      if (aiOn && typeof B.sbScanPhotoWithAi === "function") {
        var meterNames = (app.state.zaehler || []).map(function (m) { return m.name + " (" + m.unit + ")"; }).join(", ");
        var aiRes = await B.sbScanPhotoWithAi(app.state, saved.dataUrl, "meter", meterNames ? ("Vorhandene Zähler: " + meterNames) : "");
        var stLbl = document.getElementById("z_scan_ai_status");
        if (aiRes && aiRes.ok && aiRes.data && aiRes.data.value != null && !isNaN(Number(aiRes.data.value))) {
          var numVal = Number(aiRes.data.value);
          if (vEl) vEl.value = String(numVal);
          var selM = document.getElementById("f_z_scan_m");
          if (selM && aiRes.data.meterType) {
            var mtLow = String(aiRes.data.meterType).toLowerCase();
            var matchM = (app.state.zaehler || []).find(function (m) {
              return String(m.name || "").toLowerCase().indexOf(mtLow) >= 0;
            });
            if (matchM) { selM.value = matchM.id; onScanMeterChange(); }
          }
          if (stLbl) stLbl.textContent = "KI-Stand erkannt: " + numVal.toLocaleString("de-DE") + " — bitte kurz prüfen & speichern";
          app.toast("Zählerstand aus Foto erkannt: " + numVal.toLocaleString("de-DE"));
        } else {
          if (stLbl) stLbl.textContent = "Foto bereit — Stand manuell oder per Sprache eingeben";
        }
      }
      if (vEl && !vEl.value) { try { vEl.focus(); vEl.select(); } catch (eF) {} }
    } catch (err) {
      app.toast((err && err.message) || "Foto konnte nicht geladen werden.");
    }
  }

  function clearScanPhoto() {
    _pendingScanPhoto = null;
    var box = document.getElementById("z_scan_photo_preview");
    if (box) box.innerHTML = "";
  }

  function onScanMeterChange() {
    var sel = document.getElementById("f_z_scan_m");
    var newWrap = document.getElementById("z_scan_new_fields");
    var valInp = document.getElementById("f_z_scan_v");
    var lastHint = document.getElementById("z_scan_last_hint");
    if (!sel) return;
    var isNew = sel.value === "__new__";
    if (newWrap) newWrap.style.display = isNew ? "block" : "none";
    if (!isNew) {
      var m = (global.REMK_APP.state.zaehler || []).find(function (x) { return x.id === sel.value; });
      if (m) {
        var st = calcStats(m);
        if (valInp && !valInp.value) valInp.placeholder = "Letzter Stand: " + st.latest;
        if (lastHint) lastHint.textContent = "Letzter Stand: " + st.latest.toLocaleString("de-DE") + " " + (m.unit || "") + " (" + st.lastDate + ")";
      }
    } else if (lastHint) {
      lastHint.textContent = "Neuer Zähler wird zusammen mit dem ersten Stand angelegt.";
    }
  }

  function render(app) {
    var B = global.REMK_BRIDGE, esc = B.esc;
    var list = app.state.zaehler || [];
    var today = B.todayIso(0);
    var totalAdv = 0, totalEst = 0, anyWarn = false;
    var cards = list.map(function (m) {
      var st = calcStats(m);
      if (m.monthlyAdvance > 0) { totalAdv += m.monthlyAdvance; totalEst += st.monthlyEur; }
      if (st.warn) anyWarn = true;
      var pctBar = m.monthlyAdvance > 0 ? Math.max(12, Math.min(100, Math.round((st.monthlyEur / Math.max(1, m.monthlyAdvance)) * 68))) : 45;
      var shortDate = st.lastDate && st.lastDate.length >= 10 ? (st.lastDate.slice(8, 10) + "." + st.lastDate.slice(5, 7) + ".") : st.lastDate;
      var nextIso = getNextReadingDue(m);
      var dueNow = nextIso && nextIso <= today;
      var remTxt = nextIso ? (' · ' + (dueNow ? 'Ablesung fällig' : ('Nächste: ' + nextIso.slice(8, 10) + '.' + nextIso.slice(5, 7) + '.'))) : '';
      var ctxB = B.renderContextSummaryBadges ? B.renderContextSummaryBadges(m, "zaehler") : "";
      return (
        '<div class="meter-card" onclick="REMK_MOD_ZAEHLER.openReading(\'' + m.id + '\')">' +
          '<div class="meter-card-top">' +
            '<div class="meter-name-wrap"><span class="row-ico">' + iconForMeter(m) + '</span><span>' + esc(m.name) + ctxB + '</span></div>' +
            '<span class="tag ' + (dueNow ? "red" : (st.warn ? "orange" : "emerald")) + '">' + esc(dueNow ? "Ablesen fällig" : st.status) + '</span>' +
          '</div>' +
          '<div class="meter-val">' + st.latest.toLocaleString("de-DE") + ' ' + esc(m.unit) + '</div>' +
          '<div class="meter-sub">' + st.perDay.toFixed(1).replace(".", ",") + ' ' + esc(m.unit) + ' / Tag · Abgelesen ' + esc(shortDate) + (m.monthlyAdvance > 0 ? ' · ~' + Math.round(st.monthlyEur) + ' €/M' : '') + esc(remTxt) + '</div>' +
          '<div class="prog-track"><div class="prog-fill ' + (st.warn || dueNow ? "orange" : "") + '" style="width:' + pctBar + '%;"></div></div>' +
        '</div>'
      );
    }).join("");

    var diffEur = Math.round(totalEst - totalAdv);
    var bannerTitle = anyWarn ? "Abschlag im Blick behalten" : "Abschlag im grünen Bereich";
    var bannerSub = totalAdv > 0
      ? (diffEur <= 0 ? ("Hochrechnung " + diffEur + " € Guthaben / Monat") : ("Hochrechnung +" + diffEur + " € / Monat über Abschlag"))
      : "Tippe auf einen Zähler oder starte die Foto-/Sprach-Ablesung";

    var banner =
      '<div class="meter-status-banner">' +
        '<span class="dot" style="width:10px;height:10px;background:' + (anyWarn ? "var(--orange)" : "var(--emerald)") + ';"></span>' +
        '<div><div class="row-title">' + bannerTitle + '</div><div class="row-sub">' + esc(bannerSub) + '</div></div>' +
      '</div>';

    var cta =
      '<div class="mod-bottom-cta">' +
        '<button type="button" class="cta-orange-full" onclick="REMK_MOD_ZAEHLER.openScanReading()">' +
          B.ICONS.photo + '<span>Zähler ablesen (Foto / Sprache)</span>' +
        '</button>' +
      '</div>';

    return banner + (cards || '<div class="calm-card"><div class="empty-state">Noch keine Zähler erfasst.</div></div>') + cta;
  }

  function openScanReading(preMeterId) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    stopVoiceReading();
    _pendingScanPhoto = null;
    var app = global.REMK_APP, B = global.REMK_BRIDGE, esc = B.esc;
    var list = app.state.zaehler || [];
    var selId = preMeterId || (list[0] ? list[0].id : "__new__");
    var opts = list.map(function (m) {
      var st = calcStats(m);
      return '<option value="' + esc(m.id) + '" ' + (selId === m.id ? "selected" : "") + '>' + esc(m.name) + ' (' + st.latest.toLocaleString("de-DE") + ' ' + esc(m.unit) + ')</option>';
    }).join("") + '<option value="__new__" ' + (selId === "__new__" ? "selected" : "") + '>+ Neuen Zähler anlegen…</option>';

    var initM = list.find(function (x) { return x.id === selId; });
    var initHint = initM
      ? ("Letzter Stand: " + calcStats(initM).latest.toLocaleString("de-DE") + " " + (initM.unit || "") + " (" + calcStats(initM).lastDate + ")")
      : "Neuer Zähler wird zusammen mit dem ersten Stand angelegt.";

    var body =
      '<div class="field"><label>Zähler wählen</label><select id="f_z_scan_m" onchange="REMK_MOD_ZAEHLER.onScanMeterChange()">' + opts + '</select></div>' +
      '<div id="z_scan_new_fields" style="display:' + (selId === "__new__" ? "block" : "none") + ';">' +
        '<div class="f-grid">' +
          '<div class="field"><label>Zählername</label><input class="input" id="f_z_scan_new_n" placeholder="z. B. Strom, Wasser, Gas"></div>' +
          '<div class="field"><label>Einheit</label><input class="input" id="f_z_scan_new_u" value="kWh" placeholder="kWh, m³, km"></div>' +
        '</div>' +
      '</div>' +
      '<div class="field">' +
        '<label>Zählerfoto als Ablesehilfe &amp; Nachweis (optional)</label>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<input type="file" id="f_z_scan_cam" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_ZAEHLER.onScanPhotoPicked(this)">' +
          '<input type="file" id="f_z_scan_gal" accept="image/*" style="display:none;" onchange="REMK_MOD_ZAEHLER.onScanPhotoPicked(this)">' +
          '<button type="button" class="btn sm cyan" style="flex:1;" onclick="document.getElementById(\'f_z_scan_cam\').click()">Kamera öffnen</button>' +
          '<button type="button" class="btn sm" style="flex:1;" onclick="document.getElementById(\'f_z_scan_gal\').click()">Foto aus Galerie</button>' +
        '</div>' +
      '</div>' +
      '<div id="z_scan_photo_preview"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Neuer Zählerstand</label><input type="number" step="0.1" inputmode="decimal" class="input" id="f_z_scan_v" placeholder="' + (initM ? esc("z. B. " + calcStats(initM).latest) : "z. B. 48320") + '"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_z_scan_d" value="' + B.todayIso(0) + '"></div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<span id="z_scan_last_hint" style="font-size:0.75rem;color:var(--text-muted);">' + esc(initHint) + '</span>' +
        '<button type="button" class="btn sm" onclick="REMK_MOD_ZAEHLER.startVoiceReading(\'f_z_scan_v\',\'f_z_scan_m\')">Stand einsprechen</button>' +
      '</div>' +
      '<div id="z_voice_status" style="font-size:0.76rem;color:var(--orange);min-height:16px;margin-bottom:6px;"></div>' +
      '<div class="action-bar">' +
        '<button type="button" class="btn" onclick="REMK_MOD_ZAEHLER.stopVoiceReading();REMK_APP.closeSheet()">Abbrechen</button>' +
        '<button type="button" class="btn primary" onclick="REMK_MOD_ZAEHLER.saveScanReading()">Stand speichern</button>' +
      '</div>';

    app.openSheet("Zähler ablesen", body);
  }

  function saveScanReading() {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    stopVoiceReading();
    var app = global.REMK_APP, B = global.REMK_BRIDGE;
    var sel = document.getElementById("f_z_scan_m");
    var val = parseFloat(String((document.getElementById("f_z_scan_v") || {}).value || "").replace(",", "."));
    var dt = (document.getElementById("f_z_scan_d") || {}).value || B.todayIso(0);
    if (isNaN(val)) { app.toast("Bitte Zählerstand eingeben oder einsprechen."); return; }

    var m = null;
    app.state.zaehler = app.state.zaehler || [];
    if (!sel || sel.value === "__new__") {
      var nm = String((document.getElementById("f_z_scan_new_n") || {}).value || "").trim() || "Strom Hauptzähler";
      var un = String((document.getElementById("f_z_scan_new_u") || {}).value || "kWh").trim() || "kWh";
      var nowTsS = B.nowIso ? B.nowIso() : new Date().toISOString();
      m = {
        id: B.uid("z"),
        name: nm,
        unit: un,
        pricePerUnit: un === "kWh" ? 0.32 : 0,
        monthlyAdvance: 0,
        remindDays: 30,
        createdAt: nowTsS,
        updatedAt: nowTsS,
        readings: [{ date: dt, value: val }]
      };
      app.state.zaehler.push(m);
    } else {
      m = app.state.zaehler.find(function (x) { return x.id === sel.value; });
      if (!m) { app.toast("Zähler nicht gefunden."); return; }
      m.readings = Array.isArray(m.readings) ? m.readings : [];
      m.readings.push({ date: dt, value: val });
      m.updatedAt = B.nowIso ? B.nowIso() : new Date().toISOString();
    }
    if (_pendingScanPhoto) {
      attachPhotoToMeter(app, m, _pendingScanPhoto, val, dt);
      _pendingScanPhoto = null;
    }
    app.closeSheet(true);
    app.commit("Zählerstand gespeichert");
  }

  function openReading(id) {
    stopVoiceReading();
    _pendingScanPhoto = null;
    var app = global.REMK_APP, esc = global.REMK_BRIDGE.esc;
    var m = app.state.zaehler.find(function (x) { return x.id === id; });
    if (!m) return;
    var st = calcStats(m);
    var hist = (m.readings || []).slice(-4).reverse().map(function (r) {
      return '<div style="display:flex;justify-content:space-between;font-size:0.8rem;padding:5px 0;color:var(--text-2);"><span>' + esc(r.date) + '</span><strong>' + r.value.toLocaleString("de-DE") + ' ' + esc(m.unit) + '</strong></div>';
    }).join("");

    var body =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<input type="file" id="f_z_ed_cam" accept="image/*" capture="environment" style="display:none;" onchange="REMK_MOD_ZAEHLER.onScanPhotoPicked(this)">' +
        '<button type="button" class="btn sm cyan" style="flex:1;" onclick="document.getElementById(\'f_z_ed_cam\').click()">Zählerfoto aufnehmen</button>' +
        '<button type="button" class="btn sm" style="flex:1;" onclick="REMK_MOD_ZAEHLER.startVoiceReading(\'f_z_v\')">Stand einsprechen</button>' +
      '</div>' +
      '<div id="z_scan_photo_preview"></div>' +
      '<div id="z_voice_status" style="font-size:0.76rem;color:var(--orange);min-height:14px;margin-bottom:4px;"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Neuer Stand (' + esc(m.unit) + ')</label><input type="number" step="0.1" inputmode="decimal" class="input" id="f_z_v" value="' + st.latest + '"></div>' +
        '<div class="field"><label>Datum</label><input type="date" class="input" id="f_z_d" value="' + global.REMK_BRIDGE.todayIso(0) + '"></div>' +
      '</div>' +
      '<div class="field"><label>Ablese-Erinnerung (Mein Tag &amp; Fristen)</label><select id="f_z_rem">' + renderRemindOptions(m.remindDays || 0) + '</select></div>' +
      '<div style="margin-top:8px;padding:12px;border-radius:14px;background:var(--surface-2);"><div class="sec-title" style="margin-bottom:6px;">Letzte Ablesungen</div>' + hist + '</div>' +
      global.REMK_BRIDGE.renderContextBar(app.state, "zaehler", m.id) +
      '<div class="action-bar">' +
        '<button class="btn sm danger" onclick="REMK_MOD_ZAEHLER.delMeter(\'' + m.id + '\')">Löschen</button>' +
        '<div class="action-bar-right"><button class="btn" onclick="REMK_MOD_ZAEHLER.stopVoiceReading();REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_ZAEHLER.saveReading(\'' + m.id + '\')">Speichern</button></div>' +
      '</div>';
    app.openSheet(m.name, body);
  }

  function saveReading(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    stopVoiceReading();
    var app = global.REMK_APP;
    var m = app.state.zaehler.find(function (x) { return x.id === id; });
    var v = parseFloat(String(document.getElementById("f_z_v").value || "").replace(",", "."));
    if (!m || isNaN(v)) return;
    var remEl = document.getElementById("f_z_rem");
    if (remEl) m.remindDays = parseInt(remEl.value, 10) || 0;
    var dt = document.getElementById("f_z_d").value || global.REMK_BRIDGE.todayIso(0);
    var st = calcStats(m);
    if (v !== st.latest || dt !== st.lastDate) {
      m.readings.push({ date: dt, value: v });
    }
    m.updatedAt = global.REMK_BRIDGE.nowIso ? global.REMK_BRIDGE.nowIso() : new Date().toISOString();
    if (_pendingScanPhoto) {
      attachPhotoToMeter(app, m, _pendingScanPhoto, v, dt);
      _pendingScanPhoto = null;
    }
    app.closeSheet(true);
    app.commit("Zählerstand gespeichert");
  }

  function openNewMeter() {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var body =
      '<div class="field"><label>Zählername</label><input class="input" id="f_zm_n" placeholder="z. B. Strom Hauptzähler, Wasser, Gas, PV, Tacho"></div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Einheit</label><input class="input" id="f_zm_u" value="kWh" placeholder="kWh, m³, km"></div>' +
        '<div class="field"><label>Startwert</label><input type="number" step="0.1" class="input" id="f_zm_v" value="0"></div>' +
      '</div>' +
      '<div class="f-grid">' +
        '<div class="field"><label>Preis/Einheit (€)</label><input type="number" step="0.01" class="input" id="f_zm_p" value="0.32"></div>' +
        '<div class="field"><label>Abschlag (€/Monat)</label><input type="number" step="0.01" class="input" id="f_zm_a" value="0"></div>' +
      '</div>' +
      '<div class="field"><label>Ablese-Erinnerung</label><select id="f_zm_rem">' + renderRemindOptions(30) + '</select></div>' +
      '<div class="action-bar"><button class="btn" onclick="REMK_APP.closeSheet()">Abbrechen</button><button class="btn primary" onclick="REMK_MOD_ZAEHLER.saveNewMeter()">Anlegen</button></div>';
    app.openSheet("Neuer Zähler", body);
  }

  function saveNewMeter() {
    var app = global.REMK_APP;
    var n = (document.getElementById("f_zm_n").value || "").trim();
    if (!n) { app.toast("Bitte Name eingeben."); return; }
    var remEl = document.getElementById("f_zm_rem");
    var nowTsM = global.REMK_BRIDGE.nowIso ? global.REMK_BRIDGE.nowIso() : new Date().toISOString();
    app.state.zaehler.push({
      id: global.REMK_BRIDGE.uid("z"),
      name: n,
      unit: (document.getElementById("f_zm_u").value || "kWh").trim(),
      pricePerUnit: parseFloat(document.getElementById("f_zm_p").value) || 0,
      monthlyAdvance: parseFloat(document.getElementById("f_zm_a").value) || 0,
      remindDays: remEl ? (parseInt(remEl.value, 10) || 0) : 30,
      createdAt: nowTsM,
      updatedAt: nowTsM,
      readings: [{ date: global.REMK_BRIDGE.todayIso(0), value: parseFloat(document.getElementById("f_zm_v").value) || 0 }]
    });
    app.closeSheet(true);
    app.commit("Zähler angelegt");
  }

  function delMeter(id) {
    if (global.REMK_APP && typeof global.REMK_APP.requireFeature === "function" && !global.REMK_APP.requireFeature("zaehler_verleih_pro")) return;
    var app = global.REMK_APP;
    var list = app.state.zaehler || [];
    var idx = list.findIndex(function (x) { return x && x.id === id; });
    if (idx < 0) return;
    var removed = list[idx];
    app.state.zaehler = list.filter(function (x) { return x && x.id !== id; });
    app.closeSheet(true);
    app.commit();
    app.toastUndo("Zähler entfernt", function () {
      var arr = app.state.zaehler || [];
      arr.splice(Math.min(idx, arr.length), 0, removed);
      app.state.zaehler = arr;
      app.commit("Zähler wiederhergestellt");
    });
  }

  global.REMK_MOD_ZAEHLER = {
    render: render, openReading: openReading, saveReading: saveReading,
    openScanReading: openScanReading, saveScanReading: saveScanReading,
    onScanMeterChange: onScanMeterChange, onScanPhotoPicked: onScanPhotoPicked, clearScanPhoto: clearScanPhoto,
    startVoiceReading: startVoiceReading, stopVoiceReading: stopVoiceReading,
    openNewMeter: openNewMeter, saveNewMeter: saveNewMeter, delMeter: delMeter,
    getNextReadingDue: getNextReadingDue, getDueMeters: getDueMeters
  };
})(window);
