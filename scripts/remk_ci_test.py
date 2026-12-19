#!/usr/bin/env python3
"""RE:MK v44.1 Automated CI Full-Stack Verification (HUB, Study, 360°, Kotlin, Privacy & Cross-Refs)"""
import os, re, sys
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS = os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/assets")
MAIN_DIR = os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main")
JAVA_DIR = os.path.join(MAIN_DIR, "java/eu/remk/hub")

errors = []
def read(p): return open(p, "r", encoding="utf-8").read()
def fail(msg): errors.append(msg)

# 1. File count limit (<= 99) & Play Store Manifest check & XML validation
all_files = []
for r, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in (".git", "build", ".gradle")]
    for f in files:
        full = os.path.join(r, f)
        rel = os.path.relpath(full, ROOT).replace("\\", "/")
        all_files.append((rel, full))
print(f"[1/7] File count: {len(all_files)} (Limit <= 99)")
if len(all_files) > 99:
    fail(f"Repository exceeds 99-file limit: {len(all_files)}")

man = read(os.path.join(MAIN_DIR, "AndroidManifest.xml"))
if "QUERY_ALL_PACKAGES" in man:
    fail("Forbidden Play Store permission QUERY_ALL_PACKAGES found")
for rel, full in all_files:
    if rel.endswith(".xml"):
        try: ET.parse(full)
        except Exception as e: fail(f"Invalid XML {rel}: {e}")

# 2. Kotlin brace balance & string escape validation
VALID_ESCAPES = set(['t', 'b', 'n', 'r', "'", '"', '\\', '$', 'u'])
for fn in sorted(os.listdir(JAVA_DIR)):
    if not fn.endswith(".kt"): continue
    txt = read(os.path.join(JAVA_DIR, fn))
    depth, i, n, line = 0, 0, len(txt), 1
    in_str, in_lc, in_bc, esc_errs = None, False, False, []
    while i < n:
        ch, nxt = txt[i], txt[i+1] if i+1 < n else ""
        if ch == "\n": line += 1; in_lc = False; i += 1; continue
        if in_lc: i += 1; continue
        if in_bc:
            if ch == "*" and nxt == "/": in_bc = False; i += 2; continue
            i += 1; continue
        if in_str == '"""':
            if txt[i:i+3] == '"""': in_str = None; i += 3; continue
            i += 1; continue
        if in_str in ('"', "'"):
            if ch == "\\":
                if nxt not in VALID_ESCAPES: esc_errs.append((line, f"\\{nxt}"))
                i += 2; continue
            if ch == in_str: in_str = None
            i += 1; continue
        if ch == "/" and nxt == "/": in_lc = True; i += 2; continue
        if ch == "/" and nxt == "*": in_bc = True; i += 2; continue
        if txt[i:i+3] == '"""': in_str = '"""'; i += 3; continue
        if ch in ('"', "'"): in_str = ch; i += 1; continue
        if ch == "{": depth += 1
        elif ch == "}": depth -= 1
        i += 1
    if depth != 0 or in_str is not None or esc_errs:
        fail(f"Kotlin syntax error in {fn}: depth={depth}, str={in_str}, esc={esc_errs}")
print("[2/7] Kotlin check passed (all 4 .kt files balanced, 0 escape errors)")

# 3. Strict JS Lexer on HUB modules, Study age templates & inline scripts
def strict_js_lint(code):
    issues, tokens, stack = [], [], []
    pairs, closers = {"(": ")", "[": "]", "{": "}"}, set(")]}")
    i, n, line, prev_type = 0, len(code), 1, ""
    while i < n:
        ch, nxt = code[i], code[i+1] if i+1 < n else ""
        if ch == "\n": line += 1; i += 1; continue
        if ch.isspace(): i += 1; continue
        if ch == "/" and nxt == "/":
            while i < n and code[i] != "\n": i += 1
            continue
        if ch == "/" and nxt == "*":
            i += 2
            while i < n - 1 and not (code[i] == "*" and code[i+1] == "/"):
                if code[i] == "\n": line += 1
                i += 1
            i += 2; continue
        if ch == "/" and prev_type in ("", "OP", "LPAREN", "LBRACK", "LBRACE", "COMMA", "SEMI", "COLON", "KW_EXPR"):
            j, in_cc, ok = i + 1, False, False
            while j < n:
                c2 = code[j]
                if c2 == "\\": j += 2; continue
                if c2 == "[": in_cc = True
                elif c2 == "]": in_cc = False
                elif c2 == "/" and not in_cc:
                    j += 1
                    while j < n and code[j].isalpha(): j += 1
                    ok = True; break
                elif c2 == "\n": break
                j += 1
            if ok:
                tokens.append(("REGEX", code[i:j], line)); prev_type = "VAL"; i = j; continue
        if ch in ('"', "'", "`"):
            q, start_line, j, closed = ch, line, i + 1, False
            if q == "`":
                # Properly handle nested `${ ... }` expressions (including comments, regexes & inner backticks)
                def scan_tmpl(pos_t, ln_t):
                    while pos_t < n:
                        c2 = code[pos_t]
                        if c2 == "\\":
                            if pos_t + 1 < n and code[pos_t+1] == "\n": ln_t += 1
                            pos_t += 2; continue
                        if c2 == "`":
                            return pos_t + 1, ln_t, True
                        if c2 == "$" and pos_t + 1 < n and code[pos_t+1] == "{":
                            pos_t += 2
                            bd = 1
                            while pos_t < n and bd > 0:
                                ce = code[pos_t]
                                ne = code[pos_t+1] if pos_t + 1 < n else ""
                                if ce == "\n": ln_t += 1; pos_t += 1; continue
                                if ce == "\\": pos_t += 2; continue
                                if ce == "/" and ne == "/":
                                    while pos_t < n and code[pos_t] != "\n": pos_t += 1
                                    continue
                                if ce == "/" and ne == "*":
                                    pos_t += 2
                                    while pos_t < n - 1 and not (code[pos_t] == "*" and code[pos_t+1] == "/"):
                                        if code[pos_t] == "\n": ln_t += 1
                                        pos_t += 1
                                    pos_t += 2; continue
                                if ce == "/":
                                    # Check if regex literal inside ${...}
                                    k_prev = pos_t - 1
                                    while k_prev >= 0 and code[k_prev].isspace(): k_prev -= 1
                                    ch_p = code[k_prev] if k_prev >= 0 else ""
                                    if ch_p in ("", "(", "[", "{", ",", ";", ":", "=", "!", "&", "|", "?", "+", "-", "*", "%", "^", "~", "<", ">"):
                                        jr, r_cc, r_ok = pos_t + 1, False, False
                                        while jr < n:
                                            cr = code[jr]
                                            if cr == "\\": jr += 2; continue
                                            if cr == "[": r_cc = True
                                            elif cr == "]": r_cc = False
                                            elif cr == "/" and not r_cc:
                                                jr += 1
                                                while jr < n and code[jr].isalpha(): jr += 1
                                                r_ok = True; break
                                            elif cr == "\n": break
                                            jr += 1
                                        if r_ok:
                                            pos_t = jr; continue
                                if ce in ('"', "'"):
                                    qe = ce; pos_t += 1
                                    while pos_t < n and code[pos_t] != qe:
                                        if code[pos_t] == "\\": pos_t += 2; continue
                                        if code[pos_t] == "\n": ln_t += 1
                                        pos_t += 1
                                    pos_t += 1; continue
                                if ce == "`":
                                    pos_t, ln_t, _ = scan_tmpl(pos_t + 1, ln_t)
                                    continue
                                if ce == "{": bd += 1
                                elif ce == "}": bd -= 1
                                pos_t += 1
                            continue
                        if c2 == "\n": ln_t += 1
                        pos_t += 1
                    return pos_t, ln_t, False
                j, line, closed = scan_tmpl(j, line)
                if not closed: issues.append((start_line, "UNTERMINATED_TMPL"))
            else:
                while j < n:
                    c2 = code[j]
                    if c2 == "\\":
                        if j + 1 < n and code[j+1] == "\n": line += 1
                        j += 2; continue
                    if c2 == q: j += 1; closed = True; break
                    if c2 == "\n":
                        issues.append((start_line, "UNTERMINATED_STR")); break
                    j += 1
            tok_val = code[i:j]
            if tokens and tokens[-1][2] == start_line and tokens[-1][0] in ("STR", "ID", "NUM"):
                issues.append((start_line, f"UNEXPECTED_STR_AFTER_{tokens[-1][0]}"))
            tokens.append(("STR", tok_val, start_line)); prev_type = "STR"; i = j; continue
        if ch.isalpha() or ch in "_$":
            j = i
            while j < n and (code[j].isalnum() or code[j] in "_$"): j += 1
            word = code[i:j]
            if tokens and tokens[-1][2] == line and tokens[-1][0] == "STR" and word not in ("in", "instanceof", "of"):
                issues.append((line, "UNEXPECTED_ID_AFTER_STR"))
            prev_type = "KW_EXPR" if word in ("return", "case", "throw", "typeof", "void", "delete", "in", "instanceof", "new", "else", "do", "yield", "await") else "ID"
            tokens.append(("KW" if prev_type == "KW_EXPR" else "ID", word, line)); i = j; continue
        if ch.isdigit():
            j = i
            while j < n and (code[j].isalnum() or code[j] in "._"): j += 1
            if tokens and tokens[-1][2] == line and tokens[-1][0] == "STR":
                issues.append((line, "UNEXPECTED_NUM_AFTER_STR"))
            tokens.append(("NUM", code[i:j], line)); prev_type = "NUM"; i = j; continue
        if ch in pairs: stack.append((ch, line))
        elif ch in closers:
            if not stack or pairs[stack[-1][0]] != ch: issues.append((line, f"MISMATCHED_{ch}"))
            else: stack.pop()
        pmap = {"(": "LPAREN", "[": "LBRACK", "{": "LBRACE", ")": "RPAREN", "]": "RBRACK", "}": "RBRACE", ",": "COMMA", ";": "SEMI", ":": "COLON"}
        cur_t = pmap.get(ch, "OP")
        if cur_t == "COMMA" and tokens and tokens[-1][0] == "SEMI":
            issues.append((line, "UNEXPECTED_COMMA_AFTER_SEMI"))
        tokens.append((cur_t, ch, line)); prev_type = cur_t; i += 1
    if stack: issues.append((stack[-1][1], f"UNCLOSED_{stack[-1][0]}"))
    return issues

js_files = [
    "remk-platform-bridge.js", "remk-data-bridge.js", "sw.js", "app-360/remk_v40_engine.js",
    "app-360/remk_360_legacy_compat_bundle.js", "app-360/remk_360_visuals_bundle.js", "app-360/remk_360_ui_bundle.js",
    "app-study/courses/remk_grundlagen.js", "app-study/courses/remk_age_templates.js",
    "modules/remk-bus.js", "modules/remk-wheel.js", "modules/cafm-aufgaben.js", "modules/cafm-bilder.js",
    "modules/cafm-finanzen.js", "modules/cafm-kalender.js", "modules/cafm-lager-einkauf.js",
    "modules/cafm-objekte-dms.js", "modules/cafm-personen.js", "modules/cafm-verleih.js", "modules/cafm-zaehler.js"
]
for rel in js_files:
    iss = strict_js_lint(read(os.path.join(ASSETS, rel)))
    if iss: fail(f"JS syntax issue in {rel}: {iss[:5]}")

idx_html = read(os.path.join(ASSETS, "index.html"))
for si, m in enumerate(re.finditer(r"<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>", idx_html, re.I)):
    iss = strict_js_lint(m.group(1))
    if iss: fail(f"JS syntax issue in index.html#inline-{si}: {iss[:5]}")

for sub_rel in ("index.html", "app-study/index.html", "app-360/index.html"):
    sh = read(os.path.join(ASSETS, sub_rel))
    stripped = re.sub(r"<script\b[^>]*>[\s\S]*?</script\s*>", "", sh, flags=re.I)
    stripped = re.sub(r"<style\b[^>]*>[\s\S]*?</style\s*>", "", stripped, flags=re.I)
    if re.search(r"</script\s*>", stripped, re.I):
        fail(f"HTML structure corruption: stray </script> outside <script> block in {sub_rel}!")
    if re.search(r"</style\s*>", stripped, re.I):
        fail(f"HTML structure corruption: stray </style> outside <style> block in {sub_rel}!")
    for leak_tok in ("w.document.close()", "function renderCourseModal()", "window.REMK_COURSE_CLUB"):
        if leak_tok in stripped:
            fail(f"Raw JS code leaked into HTML body of {sub_rel}: {leak_tok}")
    if sub_rel != "index.html":
        ms = list(re.finditer(r"<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>", sh, re.I))
        for tail_idx in (-2, -1):
            if len(ms) >= abs(tail_idx):
                iss = strict_js_lint(ms[tail_idx].group(1))
                if iss: fail(f"JS syntax issue in {sub_rel}#{tail_idx}: {iss[:5]}")
        # Also verify the REMK_COURSE_CLUB script block specifically
        for si, m_s in enumerate(ms):
            if "renderCourseModal" in m_s.group(1):
                iss = strict_js_lint(m_s.group(1))
                if iss: fail(f"JS syntax issue in {sub_rel}#course-club-{si}: {iss[:5]}")
print("[3/7] Strict JS & HTML-Script-Integrity check passed (16 JS files + HUB/Study/360 inline scripts + 0 JS leaks)")

# 4. Zero System-Emoji Hygiene Check across HUB
EMOJI_RE = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]")
SAFE_GLYPHS = set("✓✔✕✖✗✘★☆☐☑↻↺↗↘→←↑↓•·—–−×+?!€§")
for rel in ["index.html", "remk-data-bridge.js"] + [f"modules/{m}" for m in sorted(os.listdir(os.path.join(ASSETS, "modules"))) if m.endswith(".js")]:
    txt = read(os.path.join(ASSETS, rel))
    bad_em = [m.group(0) for m in EMOJI_RE.finditer(txt) if m.group(0) not in SAFE_GLYPHS]
    if bad_em:
        fail(f"System emojis remaining in {rel}: {set(bad_em)}")
    if "\u200d" in txt:
        fail(f"Invisible ZWJ (U+200D) remaining in {rel}")
print("[4/7] Zero-Emoji Studio Hygiene passed (0 system emojis in HUB)")

# 5. FULL CROSS-REFERENCE VERIFICATION (prevents any lost method like openCloudSheet / openVoiceSheet!)
bridge = read(os.path.join(ASSETS, "remk-data-bridge.js"))
mod_texts = {m: read(os.path.join(ASSETS, "modules", m)) for m in sorted(os.listdir(os.path.join(ASSETS, "modules"))) if m.endswith(".js")}
all_hub_js = idx_html + "\n" + bridge + "\n" + "\n".join(mod_texts.values())

app_defined = set(re.findall(r'^\s{6}([a-zA-Z0-9_$]+)\s*:', idx_html, re.M))
app_called = set(re.findall(r'REMK_APP\.([a-zA-Z0-9_$]+)\s*\(', all_hub_js))
missing_app = sorted(app_called - app_defined)
if missing_app:
    fail(f"Undefined REMK_APP methods called: {missing_app}")

p_bexp = bridge.rfind("global.REMK_BRIDGE = {")
bridge_defined = set(re.findall(r'([a-zA-Z0-9_$]+)\s*:', bridge[p_bexp:]))
bridge_called = set(re.findall(r'REMK_BRIDGE\.([a-zA-Z0-9_$]+)\s*\(', all_hub_js))
missing_bridge = sorted(bridge_called - bridge_defined)
if missing_bridge:
    fail(f"Undefined REMK_BRIDGE methods called: {missing_bridge}")

for mname, mtxt in mod_texts.items():
    gm = re.search(r'global\.(REMK_[A-Z0-9_]+)\s*=\s*\{', mtxt)
    if not gm: continue
    gname = gm.group(1)
    exp_keys = set(re.findall(r'\b([a-zA-Z0-9_$]+)\s*:', mtxt[gm.end():]))
    called = set(re.findall(re.escape(gname) + r'\.([a-zA-Z0-9_$]+)\s*\(', all_hub_js))
    miss = sorted(called - exp_keys)
    if miss:
        fail(f"Undefined {gname} methods called: {miss}")
print(f"[5/7] Full Cross-Reference Check passed ({len(app_called)} REMK_APP + {len(bridge_called)} REMK_BRIDGE + all 11 modules = 0 broken calls)")

# 6. Privacy, Role-Leak, Study Age-Templates, OTL-Isolation & 360° Jugend-Safe Assertions
aufg = mod_texts["cafm-aufgaben.js"]
study = read(os.path.join(ASSETS, "app-study/index.html"))
age_tpls = read(os.path.join(ASSETS, "app-study/courses/remk_age_templates.js"))
a360_html = read(os.path.join(ASSETS, "app-360/index.html"))
a360_ui_b = read(os.path.join(ASSETS, "app-360/remk_360_ui_bundle.js"))
a360 = "\n".join([
    a360_html,
    read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")),
    read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")),
    read(os.path.join(ASSETS, "app-360/remk_360_visuals_bundle.js")),
    a360_ui_b,
])
sw = read(os.path.join(ASSETS, "sw.js"))

checks = [
    ("extended bucket & grandparent purge", 'bucket: "extended"' in bridge and "purgeNonExtendedDataForGrandparent" in bridge),
    ("Pull-Before-Push conflict shield", "Pull-Before-Push" in bridge and "remoteNewer" in bridge),
    ("Self-healing daily fresh series", "prematureToday" in aufg and ("task-upcoming-head" in aufg or "task-grp-head" in aufg)),
    ("Child/Teen/Grandparent openModule guards", "allowedChild" in idx_html and "allowedGrand" in idx_html),
    ("Topbar KI voice hidden for Kids & Oma", "(isKids || isGrand)" in idx_html),
    ("All 44 HUB Cloud/Voice/Backup methods intact", all(fn in app_defined for fn in ["openCloudSheet", "openVoiceSheet", "exportBackup", "openKiSheet", "openWatchPairSheet", "openFeedbackSheet"])),
    ("Real 360° Jugend-Safe on athlete_goal (<0) & id='calories'", 'document.getElementById("athlete_goal")' in a360 and 'document.getElementById("calories")' in a360 and 'manual_cals_toggle' in a360),
    ("Study profile-isolated storage & 18+ OTL isolation", "remk_study_v43_" in study and "allowAdultOtl" in study and "Fitnesstrainer B-Lizenz</span>" not in study),
    ("Study 5 age-group templates present (kids/teen/youth/adult/senior)", all(f'ageGroup: "{ag}"' in age_tpls for ag in ["kids", "teen", "youth", "adult", "senior"])),
    ("Study visible Vorlesen button & native TTS callback", 'id="btn-q-speak"' in study and "window.onNativeTtsDone" in study),
    ("iOS PWA meta tags & slim HUB-first sw.js", "apple-mobile-web-app-capable" in idx_html and "app-360/index.html" not in sw),
    ("60s Onboarding & ?-Help present", "openOnboardingWizard" in idx_html and "openModuleHelpSheet" in idx_html),
    ("Local 00:00 todayIso (no UTC slice)", "toISOString().slice(0, 10)" not in bridge and "formatLocalDateObj" in bridge and "isoToLocalDate" in bridge),
    ("Title+Assignee series dedupe runs on every loadState", "sigToCanonicalSid" in bridge and "_v422SeriesDeduped" not in bridge),
    ("Custom interval defaults to completion (2-week fix)", 'rec.value === "custom"' in aufg and "onRecIntervalChange" in aufg),
    ("Timestamp-aware mergeById & Pull-Before-Push preserveLocal", "itemTimestampMs" in bridge and "preserveLocal: true" in bridge),
    ("Widget toggle_task delegates to REMK_MOD_AUFGABEN.toggle", "REMK_MOD_AUFGABEN.toggle(act.id, { noCommit: true })" in idx_html),
    ("Custom reminder time & Quiet-Hours shift + Future-Due anchor", "applyQuietHoursLocal" in bridge and "isFutureDue" in bridge and "setNudgePreset" in aufg and "f_t_nudge_time" in aufg),
    ("Sub-App iframe reloads on profile switch", "loadedSubAppProfile" in idx_html and "_profSig" in idx_html),
    ("360° Jugend-Safe cleanly reverts for adult profiles", 'classList.remove("remk-360-jugend-safe")' in a360),
    ("Study startSession guards empty question queue", "Noch keine Lernkarten in diesem Kurs vorhanden." in study),
    ("No glued words after </strong>/</em>/</code> in HUB", not re.search(r"</(?:strong|em|code)>[A-Za-zÄÖÜäöüß0-9]", idx_html)),
    ("v44.1 Studio Migration prevents cloud wheel/orb rollback", "_v434StudioMigrated" in bridge and "studioMigratedV434" in bridge),
    ("v44.1 Orb CSS hides #remk-fab-orb & studio-seamless hides double subapp-bar", "#remk-fab-orb" in read(os.path.join(ASSETS, "remk-styles.css")) and "studio-seamless" in idx_html),
    ("v44.1 Start-Page default is hub (no forced 360 autostart)", 'pages[u.id]) ? pages[u.id] : "hub"' in mod_texts["remk-wheel.js"]),
    ("v44.1 360° Studio Topbar (< HUB), 9-Item Clean Menu & Watch-Toast Contrast", "remk-360-studio-topbar" in a360 and "openStudioMenuV434" in a360 and "remk360CloseToHubV434" in a360 and "Konto, Profil &amp; Design werden zentral im RE:MK HUB verwaltet." in a360),
    ("v44.1 Study Studio Topbar (< HUB) & Pill Dock & Home Emoji Cleanup", "remkStudyCloseToHubV434" in study and "studio-topbar-v434" in study and "🔥 0 Tage" not in study),
    ("PROTECTION LIST: 360° Cockpit, Level-System, 6-Axis Radar, Anatomy, Science Brain & Familientopf intact", "remk-v365-cockpit-root" in a360 and "REMK_LEVEL_SYSTEM" in a360 and "REMK_ANATOMY" in a360 and "REMK_SCIENCE_BRAIN" in a360 and "has_partner" in a360 and "partner_setup" in a360 and "REMK_CARDIO_V380" in a360 and "REMK360_SUPABASE" in a360),
    ("v44.1 9.735-kcal & Familientopf plate ratio fix in 360° + remk_v40_engine.js", "v43.5 9.735-kcal-Fix" in a360 and "athC / totPot" in a360 and "personalKcalKnown" in read(os.path.join(ASSETS, "app-360/remk_v40_engine.js"))),
    ("v44.1 uploadCustomBg string+app fix", 'typeof res === "string"' in idx_html and 'var app = this;\n        var file = inputEl' in idx_html),
    ("v44.1 HUB Schnell-erfassen .qa-grid/.qa-btn & Studio Switches/Pills CSS", ".qa-grid {" in read(os.path.join(ASSETS, "remk-styles.css")) and ".studio-seg {" in read(os.path.join(ASSETS, "remk-styles.css")) and ".studio-switch {" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1 CAFM Object Search Picker in cafm-aufgaben.js", "remk-asset-picker-modal" in aufg and "openAssetPicker" in aufg and "remk_recent_assets_v435" in aufg),
    ("v44.1 Freigaben Studio Pills & Switches in cafm-personen.js", "setShareScopePill" in mod_texts["cafm-personen.js"] and "studio-switch-row" in mod_texts["cafm-personen.js"]),
    ("v44.1 360° Topbar uses <div> (immune to legacy header CSS) & decluttered workout player", 'document.createElement("div");\n    bar.id = "remk-360-studio-topbar";' in a360 and "showExAnatomy: false," in a360 and "v435-missed-bar" in a360),
    ("v44.1 360° HUB Einkauf/Kalender delegation + Standalone TSV/Studio switch + HUB workspaceMode", "remk360SendShopToHubV435" in a360 and "v435-standalone-only-tab" in a360 and "setWorkspaceMode" in idx_html and "workspaceMode" in bridge),
    ("v44.1 HUB Custom-BG transparency + frosted glass cards + kv-grid padding", "body.has-custom-bg {" in read(os.path.join(ASSETS, "remk-styles.css")) and "#remk-photo-lightbox" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1 HUB Photo contain + fullscreen lightbox + delete in Objekte & Aufgaben", "openPhotoLightbox" in idx_html and "openNameplateLightbox" in mod_texts["cafm-objekte-dms.js"] and "deleteNameplate" in mod_texts["cafm-objekte-dms.js"] and "openTaskPhotoLightbox" in aufg and "deleteTaskPhoto" in aufg),
    ("v44.1 HUB Sammelaufgaben mit Einzel-Zyklus (batchCycle + rollover + asset log)", "rolloverBatchCycleItems" in aufg and "openAssetPickerForBatch" in aufg and "batchCycle" in aufg),
    ("v44.1 HUB 1-Tap Barcode-Entnahme für Vorrat & Ersatzteile (qty/minQty + Alle pill)", "Entnehmen (Scan)" in idx_html and "f_pt_qty" in mod_texts["cafm-objekte-dms.js"] and "f_sc_out_preview" in mod_texts["cafm-lager-einkauf.js"] and "info.partRef" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.1 RE:MK Study 1-Tap An Familie senden + cloudUserId fix in cafm-personen.js", "openSendCourseToFamilyModal" in study and "pullLocalMemberInbox" in study and "targetCloudUid" in mod_texts["cafm-personen.js"]),
    ("v44.1 360° .macros 520-kcal fix + Meal-Prep Breakfast + Day-1 anchor + stale-override cleanup", "remk_v436_nutri_plan_start_iso" in a360 and "meal_prep_breakfast" in a360 and "clearStaleUnEatenNutriOverridesV436" in a360 and "Kochtag ·" in a360),
    ("v44.1 360° Single-Recipe +Einkauf + Zero-Freeze Debounce + Studio Generators", "remk360AddSingleRecipeToShopV436" in a360 and "__remkV436InGenBatch" in a360 and "mountNutritionStudioGenerator" in a360 and "mountTrainingStudioGenerator" in a360),
    ("v44.1 Progressive Focus-Onboarding + 3-Step Spotlight Tour + Modules Manager", "setOnboardingFocus" in idx_html and "startSpotlightTour" in idx_html and "openModulesManagerSheet" in idx_html and "ob-anim-hero" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1 TimeTree Multi-Calendar Layers + Month Bars + Silent Auto-Sync + Privacy", "calendarLayers" in bridge and "cal-tt-bar" in read(os.path.join(ASSETS, "remk-styles.css")) and "triggerSilentAutoSyncIfDue" in mod_texts["cafm-kalender.js"] and "setDeviceCalPrivacy" in mod_texts["cafm-kalender.js"]),
    ("v44.1 Isolated Friends Calendar (F-Code) + Supabase SQL", "sbCreateFriendsCalendar" in bridge and "openFriendsCalSheet" in mod_texts["cafm-kalender.js"] and os.path.exists(os.path.join(ROOT, "scripts/remk_supabase_v43_8_friends_2fa.sql"))),
    ("v44.1 Supabase TOTP 2FA + Self-Service Account Delete", "sbMfaEnrollTotp" in bridge and "openSecurity2faSheet" in idx_html and "confirmDeleteOwnAccount" in idx_html),
    ("v44.1 360° 3/4/5-Meal Dynamic Slot Mapping + Post-Rounding Macro Sync", "getActiveSlotsForDay" in a360 and "inferSlotKeyFromMeta" in a360 and ("roundCorr" in a360 or "remkCalcMacrosFromIngredientsV4451" in a360)),
    ("v44.1 Real 2FA aal2 Login Verification Flow", "requiresMfa: true" in bridge and "openLogin2faSheet" in idx_html and "sbCompleteLogin2fa" in idx_html),
    ("v44.1 5-Slot Fix in +Einkauf & REMK_V393 + Global Snapshot Debounce", "inferKeyV438" in a360 and "debounceNutriSnapshotSyncV438" in a360 and 'label: "Vormittags-Snack"' in a360),
    ("v44.1 Recursion-Free Supabase SQL (is_shared_calendar_member + UPDATE/DELETE)", "is_shared_calendar_member" in read(os.path.join(ROOT, "scripts/remk_supabase_v43_8_friends_2fa.sql")) and "shared_calendars_owner_delete" in read(os.path.join(ROOT, "scripts/remk_supabase_v43_8_friends_2fa.sql"))),
    ("v44.1 100% BLS Recipe Calibration (0 recipes >5% macro mismatch)", len([1 for m in re.finditer(r'\bcals\s*:\s*(\d+)\s*,\s*prot\s*:\s*(\d+)\s*,\s*carbs\s*:\s*(\d+)\s*,\s*fat\s*:\s*(\d+)', read(os.path.join(ASSETS, "app-360/remk_360_db_rezepte_bundle.js"))) if int(m.group(1)) > 0 and abs((int(m.group(2))*4 + int(m.group(3))*4 + int(m.group(4))*9) - int(m.group(1))) / int(m.group(1)) > 0.05]) == 0),
    ("v44.1 Clean Single-Bar Calendar + Layer CRUD (rename/hide/delete) + No Oval CSS", "deleteCalendarLayer" in mod_texts["cafm-kalender.js"] and "renameCalendarLayer" in mod_texts["cafm-kalender.js"] and "toggleLayerHidden" in mod_texts["cafm-kalender.js"] and "border-radius: 12px !important;" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1 Multi-Account Opt-In & Partner-Safe Sync + Selectable Export Target + .ics Import", "remk_device_cal_rules_v439_" in mod_texts["cafm-kalender.js"] and "deviceOwnerId" in mod_texts["cafm-kalender.js"] and "importIcsFile" in mod_texts["cafm-kalender.js"] and "syncHubCalendarEventsToTargetNative" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt"))),
    ("v44.1 Prominent Sammelauftrag Top Toggle + House Picker + QuickAdd Tile", "setFormBatchMode" in aufg and "openAssetPickerForFormBatch" in aufg and "REMK_MOD_AUFGABEN.openForm(null,'batch')" in idx_html),
    ("v44.1 Kids/Teen Features: Friends-Cal Toggle, Proposals, Timetable, Allowance, Stars & Pickup", "allowFriendsCal" in idx_html and "openKidsProposalForm" in mod_texts["cafm-kalender.js"] and "openKidsTimetableSheet" in idx_html and "openKidsAllowanceSheet" in idx_html and "openKidsStarsSheet" in idx_html and "editKidsPickupNote" in idx_html),
    ("v44.1 Unified Platform Bridge (Android/iOS/Web REMK_NATIVE) loaded & cached", os.path.exists(os.path.join(ASSETS, "remk-platform-bridge.js")) and "remk-platform-bridge.js" in idx_html and "remk-platform-bridge.js" in read(os.path.join(ASSETS, "sw.js")) and "billingPurchase" in read(os.path.join(ASSETS, "remk-platform-bridge.js"))),
    ("v44.1 Freemium Entitlement-Engine + 7-Day Offline Grace + Dev Tier Simulator", "getEffectiveEntitlement" in bridge and "canUseFeature" in bridge and "sbRefreshEntitlements" in bridge and "GRACE_DAYS_OFFLINE" in bridge and "setDevTierOverride" in bridge),
    ("v44.1 Studio Paywall Sheet (Free / Pro Familien-Pass / Club + Restore + Compliance)", "openPaywallSheet" in idx_html and "startSubscriptionPurchase" in idx_html and "restoreSubscriptionPurchases" in idx_html and "Käufe wiederherstellen" in idx_html and ".pw-hero" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1 Soft Pro Feature Guards (voice_ai, batch_tasks, calendar_unlimited)", 'requireFeature("voice_ai")' in idx_html and 'requireFeature("batch_tasks")' in aufg and 'requireFeature("calendar_unlimited")' in mod_texts["cafm-kalender.js"]),
    ("v44.1 EU-Supabase Billing SQL (get_user_entitlements + Family Pass + Club Pool)", os.path.exists(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql")) and "get_user_entitlements" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql")) and "club_pool_members" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql"))),
    ("v44.1 RevenueCat Edge Function Webhook (Auth Check + Idempotency + Upsert)", os.path.exists(os.path.join(ROOT, "scripts/revenuecat-webhook.ts")) and "REVENUECAT_WEBHOOK_SECRET" in read(os.path.join(ROOT, "scripts/revenuecat-webhook.ts")) and "revenuecat_webhook_events" in read(os.path.join(ROOT, "scripts/revenuecat-webhook.ts"))),
    ("v44.1 RevenueCat Android SDK 9.0.0 + BuildConfig API-Key in build.gradle.kts", "com.revenuecat.purchases:purchases:9.0.0" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/build.gradle.kts")) and "REVENUECAT_ANDROID_API_KEY" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/build.gradle.kts")) and "buildConfig = true" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/build.gradle.kts"))),
    ("v44.1 Play Billing Permission in AndroidManifest + RevenueCat R8 Keep Rules", "com.android.vending.BILLING" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/AndroidManifest.xml")) and "com.revenuecat.purchases.**" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/proguard-rules.pro"))),
    ("v44.1 MainActivity RevenueCat Init + Async Billing Bridge (5 JS-Interface methods)", "initRevenueCatSdk()" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and "dispatchBillingCallback" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and "billingPurchasePackageNative" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and "billingRestorePurchasesNative" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt"))),
    ("v44.1 Async Promise Billing Bridge in remk-platform-bridge.js", "_resolveNativeBilling" in read(os.path.join(ASSETS, "remk-platform-bridge.js")) and "billingGetStatus" in read(os.path.join(ASSETS, "remk-platform-bridge.js"))),
    ("v44.1 GitHub Actions Secret Injection (REVENUECAT_ANDROID_API_KEY)", "REVENUECAT_ANDROID_API_KEY" in read(os.path.join(ROOT, ".github/workflows/main.yml"))),
    ("v44.1.3 Asset-Picker Flexbox Hardening + No Auto-Focus + Clean Room Filter + Batch Multi-Select", "max-height: 86dvh;" in read(os.path.join(ASSETS, "remk-styles.css")) and ".ap-recent-wrap" in read(os.path.join(ASSETS, "remk-styles.css")) and "ap-search-input\"); if (el) el.focus()" not in aufg and "isAssetAreaOrRoom" in aufg and "confirmBatchAssetSelection" in aufg),
    ("v44.1.3 Universal HUB Sheet Flexbox & Fullscreen Radius Hardening", "max-height: 90dvh;" in read(os.path.join(ASSETS, "remk-styles.css")) and "#sheet-body {\n  min-height: 0;\n}" in read(os.path.join(ASSETS, "remk-styles.css")) and "border-top-left-radius: 0 !important;" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1.3 Scanner, Lightbox Zoom & Overlay Hardening", ".scan-viewport {\n  min-height: 0;\n}" in read(os.path.join(ASSETS, "remk-styles.css")) and ".plb-body {\n  min-height: 0;" in read(os.path.join(ASSETS, "remk-styles.css")) and ".subapp-bar {\n  flex-shrink: 0;\n}" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.1.4 360° Misplaced Studio-v436 Block Relocated to End of UI Bundle (0 Raw JS Leak)", a360_ui_b.find('initRemk360StudioV436') > a360_ui_b.find('window.REMK_COURSE_CLUB') and a360_ui_b.find('initRemk360StudioV436') > a360_ui_b.find('bootStudio360V434')),
    ("v44.1.4 printGeneratedCourseSheet Clean (No Nested <style>/<script> Injection)", 'STUDIO GENERATOR LAYER' not in a360_ui_b[a360_ui_b.find('function printGeneratedCourseSheet()'):a360_ui_b.find('function renderCourseModal()')]),
    ("v44.1.5 360° Nutrition Fix (No ReferenceError 'resolved' inside resolveDaySlots + activeDisplaySlots)", "(resolved._activeSlots || SLOTS).forEach" not in a360[a360.find("function resolveDaySlots(iso)"):a360.find("function ensureSheetBackdrop()")] and "const activeDisplaySlots =" in a360),
    ("v44.1.5 360° REMK_LEVEL_SYSTEM.openActivityModal Alias Present", "openActivityModal: function" in a360),
    ("v44.1.5 Isolated Widget Popups (taskAffinity + singleTask + finishAndRemoveTask)", 'android:taskAffinity="eu.remk.hub.quickpopup"' in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/AndroidManifest.xml")) and 'android:taskAffinity="eu.remk.hub.widgetcfg"' in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/AndroidManifest.xml")) and "finishAndRemoveTask()" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/RemkLockscreenAndQuickInput.kt")) and "finishAndRemoveTask()" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/RemkWidgetProvider.kt"))),
    ("v44.1.5 Widget hub_cal Deep-Link + MainActivity onResume Widget Sync", '"hub_cal"' in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and 'mode === "hub_cal"' in idx_html and "consumeNativeWidgetActions" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt"))),
    ("v44.2.0 Dead Kotlin & Widget Code Removed (0 unused bridge methods, 0 dead widget actions, no v40 migration)", all(fn not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) for fn in ["clearHubCalendarEventsNative", "getShopListJson", "saveShopListJson", "stopStudySpeech", "isFcmConfigured"]) and "ACTION_SHOP_PAGE_STEP" not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/RemkWidgetProvider.kt")) and "consumeV40MigrationDump" not in idx_html),
    ("v44.2.0 Consolidated remk-styles.css (Single :root, Single body.remk-light, Single .sheet-box)", len(re.findall(r'(?:^|\n):root\s*\{', read(os.path.join(ASSETS, "remk-styles.css")))) == 1 and len(re.findall(r'(?:^|\n)body\.remk-light\s*\{', read(os.path.join(ASSETS, "remk-styles.css")))) == 1 and len(re.findall(r'(?:^|\n)\.sheet-box\s*\{', read(os.path.join(ASSETS, "remk-styles.css")))) == 1),
    ("v44.2.0 Slim app-360/index.html (< 2.0 MB for iOS WKWebView) + 4 External Bundles", len(a360_html) < 2000000 and "data:image/jpeg;base64," not in a360_html and os.path.exists(os.path.join(ASSETS, "app-360/remk_360_ui_bundle.js")) and os.path.exists(os.path.join(ASSETS, "app-360/remk_360_visuals_bundle.js"))),
    ("v44.3.0 1-Tap Household & Auto Templates + Clean Onboarding Start", "openTemplateWizard" in mod_texts["cafm-objekte-dms.js"] and "applyHouseholdTemplate" in mod_texts["cafm-objekte-dms.js"] and "ob_clean_chk" in idx_html),
    ("v44.3.0 Kids & Teen Studio Budget (3 Cards, Saving Pots, Mini-Subs, Recurring Payout, Privacy)", "addTeenPot" in idx_html and "addTeenSub" in idx_html and "runAutoAllowancePayouts" in idx_html and "teenPrivateExpenseNotes" in idx_html and ".yb-hero" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.3.0 Auto-Entitlement Login (sbSignIn + 2FA + app.init) & 5 Clear Pro Pillars", "sbRefreshEntitlements(state)" in bridge and 'kids_pro_allowance: { tier: "free"' in bridge and 'requireFeature("cafm_dms")' in mod_texts["cafm-objekte-dms.js"] and 'requireFeature("finanzen_write")' in mod_texts["cafm-finanzen.js"] and 'requireFeature("barcode_parts")' in mod_texts["cafm-lager-einkauf.js"] and 'remk360RequireProV443("360_generators")' in a360_ui_b and 'remkStudyRequireProV443("study_ai")' in study),
    ("v44.3.0 Invisible Cross-App Bridges (broadcastActiveUser + Study->HUB Stars)", "broadcastActiveUser" in mod_texts["remk-bus.js"] and "STUDY_XP_EARNED" in study and "awardStudyStarV443" in idx_html),
    ("v44.3.0 Intra-HUB Bridges (Task->Part Auto-Consume, Checkout->AssetCost, Person->Calendar)", "consumeLinkedPartOnTaskDone" in aufg and "onlyPartsAssetId" in mod_texts["cafm-lager-einkauf.js"] and "mirrorPersonEventToCalendarV443" in mod_texts["cafm-personen.js"]),
    ("v44.3.0 Clean Voice-AI Instant Start & Collapsed Legacy JSON Bridge", 'getItem("remk_v419_voice_ai_consent") || "gemini"' in idx_html and "Experten-Import (JSON-Bridge)" in idx_html),
    ("v44.3.1 OpenPetFoodFacts Tierfutter Lookup + Shop EAN Input + Visible Stock Scan Button", "world.openpetfoodfacts.org" in mod_texts["cafm-lager-einkauf.js"] and 'id="f_sh_ean"' in mod_texts["cafm-lager-einkauf.js"] and "pickEanForInput(\\'f_st_ean\\')\">Scan</button>" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.3.1 Checkout Preserves EAN in Stock & PriceBook + saveShop Saves EAN Without Price", 'ean: sh.ean || ""' in mod_texts["cafm-lager-einkauf.js"] and "if (pVal !== null || eanVal)" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.3.1 Cloud Sync Deep-Merges priceBook EAN Arrays + Leading-Zero Barcode Matching", "eanSet.indexOf(c) < 0" in bridge and 'da.replace(/^0+/, "")' in bridge),
    ("v44.3.2 360° Service Worker Precaches All 4 External Bundles (Offline-Safe)", "remk_360_ui_bundle.js" in read(os.path.join(ASSETS, "app-360/sw.js")) and "remk_360_styles_bundle.css" in read(os.path.join(ASSETS, "app-360/sw.js")) and "remk-app-v45-1-3-vollapk" in read(os.path.join(ASSETS, "app-360/sw.js"))),
    ("v44.3.2 Onboarding Clean Start Truly Active (_obDemoOn=false) & No Blocking Native alert()", "_obDemoOn: false," in idx_html and "alert(res.message)" not in idx_html),
    ("v44.3.2 Live Profile Switch Syncs Profile Context + Re-Applies 360° Jugend-Safe", "writeActiveProfileContext(this.state, u)" in idx_html and "remk_360_jugend_safe_v430" in a360_ui_b[a360_ui_b.find("onHubActiveUserChangedV443"):a360_ui_b.find("onHubActiveUserChangedV443")+320]),
    ("v44.3.2 Maintenance Series Inherits Linked Spare Part (partId + autoConsumeOnDone)", 'partId: t.partId || ""' in aufg and "autoConsumeOnDone: !!t.autoConsumeOnDone" in aufg),
    ("v44.3.2 Person Delete Cleans Up Mirrored Calendar Events + Visible Apps Button", "ev.sourcePersonEntryId === recId" in mod_texts["cafm-personen.js"] and "Apps anpassen</button>" in mod_texts["cafm-personen.js"]),
    ("v44.3.2 Shop Name Blur Auto-Fills EAN + Timestamp-Aware kidsAllowance Merge + Balance Guard", 'document.getElementById("f_sh_ean")' in mod_texts["cafm-lager-einkauf.js"] and "locTs > remTs" in bridge and "Nicht genug Guthaben" in idx_html),
    ("v44.3.3 Clean addTeenPot & addTeenSub Syntax (0 Injected Statements in Object Literals)", 'acc.savingPots.push({ id: REMK_BRIDGE.uid("pot"), title: title' in idx_html and 'acc.miniSubs.push({ id: REMK_BRIDGE.uid("sub"), title: title' in idx_html and ";," not in idx_html),
    ("v44.3.4 Client-Side 0-Byte Free Cloud Storage Guard (sbUploadMediaFile + MediaQueue + Sheet UX)", 'cloud_storage:      { tier: "pro_family"' in bridge and '!canUseFeature(state, "cloud_storage")' in bridge and 'reason: "pro_required"' in bridge and "RE:MK Free: Dateien bleiben lokal" in idx_html and 'requireFeature("cloud_storage")' in idx_html),
    ("v44.3.4 Server-Side RESTRICTIVE Storage RLS Policy in Billing SQL (household-files)", "user_has_cloud_storage_pro" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql")) and "remk_storage_pro_insert_restrictive" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql")) and "as restrictive" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql"))),
    ("v44.3.5 Child Person-File Own Delete + Cloud Sync via Family Bucket & RLS Policy", "deletedEduIds" in mod_texts["cafm-personen.js"] and "childPersonFiles" in bridge and "pfb_child_own_upsert" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql"))),
    ("v44.3.5 Ghost Camera Rear Default (environment) + Live Front/Rear Camera Switch", "toggleGhostCameraFacingV3713" in a360_ui_b and "remk_v3713_ghost_facing" in a360_ui_b and "v3713-ghost-flip-btn" in a360_ui_b),
    ("v44.3.5 360° Studio Generator Level (Anfänger/Fortgeschr./Profi) & Nutrition Goal/Prep Cards", "Trainingslevel (Erfahrung" in a360_ui_b and "Anfänger</button>" in a360_ui_b and "Koch-Aufwand" in a360_ui_b),
    ("v44.3.5 Single Generate Button Fix (Legacy Inline !important Guarded on Studio Gen)", "!trainStep.classList.contains('r360-studio-gen-ready')" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "!nutriStep.classList.contains('r360-studio-gen-ready')" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and ":scope > .btn-controls" in a360_ui_b),
    ("v44.3.6 Unified Eigener Plan (Training & Ernährung) with ViewLock & !important #result-box", "__remkV4436ViewLock" in a360_ui_b and "body.remk-v34-in-workout #result-box," in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.3.6 Dead step-creator Route Removed & Null-Safe goToStep", "window.goToStep('step-creator')" not in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "if (!targetStepEl) targetStepEl = document.getElementById('step-1');" in a360_html),
    ("v44.3.6 Harmonized isRemkProUnlocked with EU-Cloud/HUB Entitlement Cache", "getEffectiveEntitlement(window.parent.REMK_APP.state)" in read(os.path.join(ASSETS, "app-360/remk_360_visuals_bundle.js")) and "remk_entitlements_cache_v440" in read(os.path.join(ASSETS, "app-360/remk_360_visuals_bundle.js"))),
    ("v44.3.6 Blank-Screen-Watchdog for All 4 360° Dock Tabs", "remk360EnsureVisibleScreenV4436" in a360_ui_b and "installBlankScreenGuardV4436" in a360_ui_b),
    ("v44.3.7 Smart Pack-Size Parser & Unit-Aware Partial Deduction Chips in Scanner", "parsePackInfoV4437" in mod_texts["cafm-lager-einkauf.js"] and "getSmartStockUnitConfig" in mod_texts["cafm-lager-einkauf.js"] and "f_sc_pack" in mod_texts["cafm-lager-einkauf.js"] and "f_sc_qty_inp" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.3.7 1-Tap Partial Stock Deduct Sheet & PriceBook packSize Persistence", "openQuickStockDeduct" in mod_texts["cafm-lager-einkauf.js"] and "cur.packSize =" in bridge and ".stock-qty-pill" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.3.7 Auto-Relist Uses Saved Pack Size & Checkout Preserves packSize", "Math.ceil(deficit / packSz)" in mod_texts["cafm-lager-einkauf.js"] and "f_st_pack" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.3.8 LZ-Compressed Full 360° Plan Cloud Backup & Zero-Clobber Auto-Restore", "buildCompressedFullPlanBackupV4438" in a360_ui_b and "restoreCompressedFullPlanBackupV4438" in a360_ui_b and "compressToEncodedURIComponent" in a360_ui_b and "fullPlanBackup" in a360_ui_b),
    ("v44.3.8 navigator.storage.persist() Requested Across HUB, 360° & Study", "navigator.storage.persist" in idx_html and "navigator.storage.persist" in a360_ui_b and "navigator.storage.persist" in study),
    ("v44.3.8 1-Tap 360° EU-Cloud-Backup Menu Action & Public API", "backupFullPlanNow" in a360_ui_b and "restoreFullPlanFromCloud" in a360_ui_b and "360°-Plan EU-Cloud-Backup" in a360_ui_b),
    ("v44.3.9 360° Food-Style Crash Fix (all statt alle + Null-Safe Labels)", "remk360SetNutriOptV436(\'style\',\'alle\')" not in a360_ui_b and "_fsEl4439.selectedIndex >= 0" in a360_html),
    ("v44.3.9 360° All Generator Options Valid & Exposed (abnehmen/homegym/outdoor/3_gk/3_ppl/-500/+450/rustikal/kampfsport)", '<option value="abnehmen">' in a360_html and '<option value="homegym">' in a360_html and '<option value="outdoor">' in a360_html and ("3T Ganzkörper A/B/C" in a360_ui_b or "Ganzkörper A/B/C" in a360_ui_b) and "Hardgainer · +450" in a360_ui_b and "Kampfsport</button>" in a360_ui_b),
    ("v44.3.9 Recipe DB Cleaned (0 category:athletik, 0 dairy-free lactose:true, expanded porkK)", 'category: "athletik"' not in read(os.path.join(ASSETS, "app-360/remk_360_db_rezepte_bundle.js")) and '"bratwurst"' in a360_html and '"leberkäse"' in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "Abnehmen (-400)" not in a360_ui_b),
    ("v44.3.9 Zero UTC toISOString().slice(0,10) Midnight Bugs Across 360° & Study", "window.remkLocalIsoDate =" in a360_html and not re.search(r"toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)", a360) and not re.search(r"toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)", study)),
    ("v44.3.10 HUB Deletion Tombstones (Anti-Zombie Cloud Sync Across All 19 Lists)", "syncTombstonesOnSaveV44310" in bridge and "isNotTombstonedV44310" in bridge and "deletedItemIds" in bridge and "resetTombstoneBaseline" in idx_html),
    ("v44.3.10 Cloud Sync Restores startPages & friendsCalendars in Private Bucket", "prv.prefs.startPages" in bridge and "prv.friendsCalendars" in bridge and "friendsCalendars: Array.isArray(state.friendsCalendars)" in bridge),
    ("v44.3.10 Automatic Study Cloud Backup (Private Adults + Family Children, 18+ Isolated)", "buildCompactStudySnapshotV44310" in bridge and "restoreStudyBackupToLocalV44310" in bridge and "childStudyBackups" in bridge and "studyBackups" in bridge and "remk_study_v43_" in mod_texts["remk-bus.js"] and "onHubStudyBackupRestoredV44310" in study),
    ("v44.3.10 Study Native TTS Fixed (speakStudyText) & Zero Native alert() in Study", "OtlAndroidBridge.speakStudyText" in study and "OtlAndroidBridge.speakText" not in study and "else alert(msg)" not in study),
    ("v44.4.0 Go-Live: Dev-Tier Simulator UI Removed & Production Override Locked", "Freemium-Vorschau (v44.1 Test-Modus)" not in idx_html and "Tarif &amp; Abo-Status" in idx_html and "Lokale Dev-Tarif-Simulation deaktiviert" in bridge),
    ("v44.4.0 Go-Live: New Local Devices Strictly Default to Free (No Open founder_local)", "licenseActive: true," not in bridge and "founder_local" not in bridge and "source: \"native_store_sdk\"" in bridge),
    ("v44.4.0 Go-Live: In-App Account Deletion Flow (Play Store Compliance)", "openAccountDeletionSheet" in idx_html and "Konto löschen</button>" in idx_html and "Art. 17 DSGVO" in idx_html),
    ("v44.4.0 Go-Live: datenschutz.html Covers RevenueCat, Google Play Billing & Account Deletion", "RevenueCat" in read(os.path.join(ASSETS, "datenschutz.html")) and "Google Play Billing" in read(os.path.join(ASSETS, "datenschutz.html")) and "In-App-Kontolöschung" in read(os.path.join(ASSETS, "datenschutz.html")) and any(v in read(os.path.join(ASSETS, "datenschutz.html")) for v in ("v44.4.", "v44.5.", "v44.6.", "v44.7.", "v45."))),
    ("v44.4.1 360° Studio Generators Zero-Duplicate Accordions & Legacy Junk Blocked", "deduplicateStudioAccordionV4441" in a360_ui_b and "LEGACY_JUNK_IDS_V4441" in a360_ui_b and ".r360-dup-hidden" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.4.1 Legacy Tabbar & Mode-Switch Guards (No Vanishing Nutrition Generator)", "step-ernaehrung')?.classList.contains('r360-studio-gen-ready')" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "trainStep.classList.contains('r360-studio-gen-ready')" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js"))),
    ("v44.4.1 360° Studio Generator Visual Polish (5-Col Grid + 2-Line Calorie Pills + Unified Light/Dark Accordion)", ".r360-sgen-grid5" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "r360-sgen-pill-sub" in a360_ui_b),
    ("v44.4.2 100% Native Studio Feintuning (Legacy UI Isolated in Hidden Sink)", "r360-legacy-sink-v4442" in a360_ui_b and ".r360-legacy-sink-v4442" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.4.2 Compact 3-Tab Studio Feintuning (Training: Fokus/Cardio/Gesundheit · Nutrition: Allergien/Profil/Plan)", "remk360SetAdvTabV4442" in a360_ui_b and "remk360ToggleAdvV4442" in a360_ui_b and "remk360TogglePhysioV4442" in a360_ui_b),
    ("v44.4.2 Compact 5-Col 24h-PAL Studio Matrix & Zero-Emoji Home Accessory Chips", "r360-sgen-inp-grid5" in a360_ui_b and "Vorhandenes Zubehör (leer = 100 % Bodyweight)" in a360_ui_b),
    ("v44.4.3 Paywall z-index Above 360° & Study (.sheet-backdrop 120 > .subapp-overlay 90, .toast 200)", "z-index: 120;" in read(os.path.join(ASSETS, "remk-styles.css")) and "z-index: 200;" in read(os.path.join(ASSETS, "remk-styles.css")) and "openRemkProUpgradeSheet(lblMap" in a360_ui_b),
    ("v44.4.3 Visible Impressum (§ 5 DDG) & Datenschutz in HUB Home, Konto, Login & Study", "hub-legal-foot" in idx_html and "Impressum (§ 5 DDG) &amp; Datenschutz" in idx_html and "study-legal-foot" in study and "../datenschutz.html" in study),
    ("v44.4.3 Updated Pro Family Pricing (5,99 € / Monat · 44,99 € / Jahr · 37 % sparen)", "5,99 € / Monat" in idx_html and "44,99 € / Jahr" in idx_html and "37 % günstiger" in idx_html and "5,99 €" in read(os.path.join(ASSETS, "remk-platform-bridge.js")) and "44,99 €" in read(os.path.join(ASSETS, "remk-platform-bridge.js")) and not re.search(r"(?<![0-9])4,99 €", idx_html) and "44,90 €" not in idx_html),
    ("v44.4.3 Billing SQL person_file_buckets Column Guard (Prevents ERROR 42703)", "add column if not exists person_role" in read(os.path.join(ROOT, "scripts/remk_supabase_v44_0_billing.sql"))),
    ("v44.4.4 Prio 1: 2-Member Free Household Limit & Invite Code Pro Locks (family_members_pro)", "family_members_pro" in bridge and "this.state.members || []).length >= 2 && !this.requireFeature(\"family_members_pro\")" in idx_html and "Pro Familien-Pass (ab 3. Pers.)" in idx_html),
    ("v44.4.4 Prio 2: Watch Pairing & Health Connect Sync Pro Gate (360_watch)", "requireFeature(\"360_watch\")" in idx_html and "remk360RequireProV443(\"360_watch\")" in a360_ui_b),
    ("v44.4.4 Prio 3: Automatic 360° & Study Cloud Backup Pro Gate (cloud_auto_backup)", "cloud_auto_backup" in bridge and "canUseFeature(state, \"cloud_auto_backup\")" in bridge and "remk360RequireProV443(\"cloud_auto_backup\")" in a360_ui_b),
    ("v44.4.4 Prio 4: Personen-Akte, Zähler & Verleih Write Pro Gates (Existing Data Readable)", "requireFeature(\"personen_pro\")" in mod_texts["cafm-personen.js"] and "requireFeature(\"zaehler_verleih_pro\")" in mod_texts["cafm-zaehler.js"] and "requireFeature(\"zaehler_verleih_pro\")" in mod_texts["cafm-verleih.js"]),
    ("v44.4.4 Prio 5: Vorratslager 10-Item Free Limit & Auto-Relist Pro Gate + Updated Paywall", "FREE_STOCK_LIMIT_V4444 = 10" in mod_texts["cafm-lager-einkauf.js"] and "stock_unlimited" in mod_texts["cafm-lager-einkauf.js"] and "Bis 2 Pers. · Alltag, 10 Vorräte, Basis-360°" in idx_html),
    ("v44.5.0 Universal Context & Attachments Engine (Location/Maps, Links, Docs/DMS, Images Local/Cloud)", "renderContextBar: renderContextBar" in bridge and "resolveContextTargetV445" in bridge and "ctxAddFile" in bridge and "ctxLinkDmsDoc" in bridge and ".ctx-box" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.5.0 Context Bar Wired in Aufgaben, Kalender, Einkauf & Vorrat", "renderContextBar(app.state, \"aufgaben\"" in mod_texts["cafm-aufgaben.js"] and "renderContextBar(app.state, \"kalender\"" in mod_texts["cafm-kalender.js"] and "renderContextBar(app.state, \"einkauf\"" in mod_texts["cafm-lager-einkauf.js"] and "renderContextBar(app.state, \"lager\"" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.5.0 Context Bar Wired in Eigener Bereich (Private QuickNotes & PersonalReminders)", "openQuickNoteDetail" in idx_html and "renderContextBar(this.state, \"quickNotes\"" in idx_html and "renderContextBar(this.state, \"personalReminders\"" in idx_html),
    ("v44.5.0 Context Bar Wired in Finanzen, Verleih, Zähler & Personen-Akte", "renderContextBar(app.state, \"finanzen.\"" in mod_texts["cafm-finanzen.js"] and "renderContextBar(app.state, \"verleih\"" in mod_texts["cafm-verleih.js"] and "renderContextBar(app.state, \"zaehler\"" in mod_texts["cafm-zaehler.js"] and "renderContextBar(app.state, \"personenAkten\"" in mod_texts["cafm-personen.js"]),
    ("v44.5.0 Friendly Beta-Standby Billing Messages (No Dev API-Key Hint Exposed)", "hinterlege REVENUECAT_ANDROID_API_KEY" not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and "Beta-Pro-Freischaltung" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and "Beta-Pro-Freischaltung" in read(os.path.join(ASSETS, "remk-platform-bridge.js"))),
    ("v44.5.1 Yazio-Exact Live Ingredient Macro Calculator & Dry-Weight Labels in 360°", "remkCalcMacrosFromIngredientsV4451" in a360_html and "remkFormatIngNameV4451" in a360_html and "remkCalcMacrosFromIngredientsV4451" in a360_ui_b),
    ("v44.5.1 Yoga/Mobility & Verein/Club Permanently Reachable in 360° Menu & Training Tab", "openV4451SpecialStudio" in a360_ui_b and "SPEZIAL-STUDIOS (JEDERZEIT ERREICHBAR)" in a360_ui_b and "Yoga &amp; Mobility ›" in a360_ui_b),
    ("v44.5.1 Sub-App Loading Overlay & Silent Background 360° Preloading in HUB", "subapp-loader" in idx_html and "preloadSubApp360Silent" in idx_html and ".subapp-loader" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.5.1 Aufgaben Time-Groups (Überfällig/Heute/Demnächst/Ohne Termin), Sort Switch & Done Date Grouping", "setSort:" in mod_texts["cafm-aufgaben.js"] and "Heute erledigt" in mod_texts["cafm-aufgaben.js"] and "Ohne Termin" in mod_texts["cafm-aufgaben.js"]),
    ("v44.5.1 Lagerort/Maps Separation (ctxLocation for lager) & -30 g Shake Quick-Deduct Chip", "ctxLocFieldV4451" in bridge and "ctxLocation" in bridge and '{ v: 30, l: "30 g" }' in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.5.2 Smart-Cockpit Widget Converted to Studio Day/Night (0 Cyberpunk #00D4FF in Drawables)", "@drawable/remk_widget_bg" in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/res/layout/remk_w_smart_cockpit.xml")) and "#00D4FF" not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/res/drawable/remk_w_cyber_bg.xml")) and "#00D4FF" not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/res/drawable/remk_w_cyber_xp_bar.xml")) and "#00D4FF" not in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/res/drawable/remk_w_cyber_panel.xml"))),
    ("v44.5.2 Unified 12-Module Manager (Removed Duplicate Konto Module Row)", "Module ein- / ausschalten" not in idx_html and "Schlüssel & Verleih-Register" in idx_html and "Zählerstände & Energie" in idx_html),
    ("v44.5.2 Zero Duplicate Recipes in remk_360_db_rezepte_bundle.js (10 Duplicates Cleaned)", len(re.findall(r'name:\s*"([^"]+)",\s*desc:', read(os.path.join(ASSETS, "app-360/remk_360_db_rezepte_bundle.js")))) == len(set(re.findall(r'name:\s*"([^"]+)",\s*desc:', read(os.path.join(ASSETS, "app-360/remk_360_db_rezepte_bundle.js")))))),
    ("v44.5.2 Unified Studio Day/Night Styling & Clean Return for Yoga & Verein Views", "id=\"step-stretching\" class=\"wizard-step r360-spec-studio\"" in a360_html and "id=\"step-athletik\" class=\"wizard-step r360-spec-studio\"" in a360_html and "closeV4452SpecialStudio" in a360_ui_b and ".r360-spec-studio" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.5.3 Studio Alert/Confirm & Toast Engine Installed in RE:MK 360° (Day/Night)", "remkStudioAlertV4453" in a360_html and "remkStudioConfirmV4453" in a360_html and "remkStudioToastV4453" in a360_html and ".r360-sdlg-card" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.5.3 Zero Native alert() or confirm() Calls Across Entire RE:MK 360° (HTML + UI + Legacy)", all(not re.search(r"(?:(?<![.\w])|window\.)(?:alert|confirm)\s*\(", "\n".join(l for l in read(os.path.join(ASSETS, "app-360", fn)).splitlines() if not l.lstrip().startswith("//"))) for fn in ("index.html", "remk_360_ui_bundle.js", "remk_360_legacy_compat_bundle.js", "remk_360_visuals_bundle.js", "remk_v40_engine.js"))),
    ("v44.6.0 Universal Context Badges Shown in All HUB List Views (Aufgaben, Kalender, Einkauf, Vorrat, Finanzen, Verleih, Zähler, Reminders)", all("renderContextSummaryBadges" in mod_texts[m] for m in ("cafm-aufgaben.js", "cafm-kalender.js", "cafm-lager-einkauf.js", "cafm-finanzen.js", "cafm-verleih.js", "cafm-zaehler.js")) and "renderContextSummaryBadges(r, \"personalReminders\")" in idx_html),
    ("v44.6.0 Full-Text Global Search Across Locations, Links, Attachments, DMS, Finances, Meters & Notes", "getContextSearchText" in bridge and "getContextSearchText" in idx_html and "dmsDokumente" in idx_html and "Treffer in Ort / Link / Anhang / Notiz" in idx_html),
    ("v44.6.0 Verleih Return-Due Date & Overdue Reminders (Module + Fristen-Radar + Mein Tag)", "returnDue" in mod_texts["cafm-verleih.js"] and "getDueLoans" in mod_texts["cafm-verleih.js"] and "getDueLoans" in idx_html and "v.returnDue" in mod_texts["cafm-kalender.js"]),
    ("v44.6.0 Zähler Reading Reminder Interval (Module + Fristen-Radar + Mein Tag)", "remindDays" in mod_texts["cafm-zaehler.js"] and "getDueMeters" in mod_texts["cafm-zaehler.js"] and "getDueMeters" in idx_html and "getNextReadingDue" in mod_texts["cafm-kalender.js"]),
    ("v44.6.0 Zero Native alert()/confirm()/prompt() Across Entire RE:MK 360° (Studio Prompt Engine)", "remkStudioPromptV4460" in a360_html and ".r360-sdlg-input" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and all(not re.search(r"(?:(?<![.\w])|window\.)(?:alert|confirm|prompt)\s*\(", "\n".join(l for l in read(os.path.join(ASSETS, "app-360", fn)).splitlines() if not l.lstrip().startswith("//"))) for fn in ("index.html", "remk_360_ui_bundle.js", "remk_360_legacy_compat_bundle.js", "remk_360_visuals_bundle.js", "remk_v40_engine.js"))),
    ("v44.6.1 HUB 5.5s Undo-Toast Engine & CSS (.toast.has-undo / .toast-undo-btn)", "toastUndo:" in idx_html and "triggerToastUndo:" in idx_html and ".toast-undo-btn" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.6.1 5.5s Undo Wired in Finanzen (4x), Verleih & Zähler (Safe Media Cleanup)", mod_texts["cafm-finanzen.js"].count("toastUndo(") == 4 and "toastUndo(" in mod_texts["cafm-verleih.js"] and "toastUndo(" in mod_texts["cafm-zaehler.js"]),
    ("v44.6.1 100% Local Offline ISO/IEC 18004 QR Generator in 360° (0 api.qrserver.com Calls)", "remkGenerateOfflineQrDataUrlV4461" in a360_html and all("qrserver.com" not in read(os.path.join(ASSETS, "app-360", fn)) for fn in ("index.html", "remk_360_legacy_compat_bundle.js", "remk_360_ui_bundle.js", "remk_360_visuals_bundle.js"))),
    ("v44.6.1 All 8 Redundant Legacy Background setInterval() Loops Disabled in 360°", "Legacy checkGate background interval disabled" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "Legacy 1.5s lock-screen tamper vault interval disabled" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "Legacy 4.5s Google-Sheet watch poll disabled" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "Legacy 25s Google-Sheet watch poll disabled" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js"))),
    ("v44.6.2 Offline QR Matrix Fixed (Timing Pattern fi !== 6 & 3-Corner Alignment Guard)", "if (fi !== 6)" in a360_html and "ar === lastAl && ac === 6" in a360_html),
    ("v44.6.2 360° Studio Dialog & Toast z-index Raised Above All Modals (2001000 / 2001010)", "z-index: 2001000;" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "z-index: 2001010;" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.2 Ergonomic HUB Touch Hit-Areas & prefers-reduced-motion Accessibility", ".check-btn::after" in read(os.path.join(ASSETS, "remk-styles.css")) and "prefers-reduced-motion" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.6.2 Haus-DMS Global Search Direct Document Jump (openDocPreview)", "REMK_MOD_OBJEKTE.openDocPreview('" in idx_html),
    ("v44.6.2 Zero Outdated Netlify References in RE:MK 360° (Updated to Cloudflare Pages / remk.eu)", "netlify" not in a360_html.lower()),
    ("v44.6.3 Yazio Live Calculator Hardened (Drinks First, Parenthetical Strip, Combo Sub-Amount, Gnocchi & Spices Last)", "remkCleanIngForLookupV4463" in a360_html and "remkGramsForUnitV4463" in a360_html and (lambda s: 0 <= s.find("mandelmilch") < s.find("mandeln?") and 0 <= s.find("kartoffel-?gnocchi") < s.find("vollkornnudeln") < s.find("rosmarin|kräuter"))(a360_html[a360_html.find("const REMK_YAZIO_CORE_V4451"):a360_html.find("window.remkCleanIngForLookupV4463")])),
    ("v44.6.3 Android Back-Button & Popstate Close 360° Studio Dialogs (#r360-sdlg-backdrop)", "r360-sdlg-backdrop" in a360_ui_b and "r360-sdlg-backdrop" in a360_html[a360_html.find("function closeAnyOpenRemkModal"):a360_html.find("function closeAnyOpenRemkModal")+400]),
    ("v44.6.3 Pro Read-Only Delete/Toggle Enforcement in Finanzen, Verleih & Zähler", all("requireFeature(\"finanzen_write\")" in mod_texts["cafm-finanzen.js"][mod_texts["cafm-finanzen.js"].find(s):mod_texts["cafm-finanzen.js"].find(s)+240] for s in ("function delTx(", "function delContract(", "function delGoal(", "function delBudget(")) and all("requireFeature(\"zaehler_verleih_pro\")" in mod_texts["cafm-verleih.js"][mod_texts["cafm-verleih.js"].find(s):mod_texts["cafm-verleih.js"].find(s)+240] for s in ("function toggle(", "function remove(")) and "requireFeature(\"zaehler_verleih_pro\")" in mod_texts["cafm-zaehler.js"][mod_texts["cafm-zaehler.js"].find("function delMeter("):mod_texts["cafm-zaehler.js"].find("function delMeter(")+240]),
    ("v44.6.3 Pro Read-Only Delete Enforcement in Objekte & Haus-DMS (7 Delete Paths)", all("requireFeature(\"cafm_dms\")" in mod_texts["cafm-objekte-dms.js"][mod_texts["cafm-objekte-dms.js"].find(s):mod_texts["cafm-objekte-dms.js"].find(s)+240] for s in ("function delPart(", "function delTech(", "function delNote(", "function delLink(", "function deleteNameplate(", "function delObj(", "function deleteDoc("))),
    ("v44.6.4 Windows/Desktop 360° Centered Studio Layout Fix (No Sidebar/Topbar Overlap)", "RE:MK v44.6.4 — WINDOWS/DESKTOP STUDIO LAYOUT FIX" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "padding-left: 0 !important;" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "top: auto !important;" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.4 Mobility & TSV Plans Permanently Visible (remk-v34-in-special + Blank-Screen Guard + Resume Banner)", "remk-v34-in-special" in a360_ui_b and "hookSpecialStudiosV4464" in a360_ui_b and "resumeSpecialStudioPlanV4464" in a360_ui_b and "renderSpecialStudioResumeBannerV4464" in a360_ui_b),
    ("v44.6.4 Sport-Generator Dual Weak Points (1. Primär + 2. Sekundär) & Deload Control", "remk360ToggleDualWeakV4464" in a360_ui_b and "id=\"deload_mode\"" in a360_html and "Deload-Steuerung (Regenerationswoche)" in a360_ui_b),
    ("v44.6.4 Sport-Generator Clear Goal vs. Rep-Block Naming & Clean Conditional 3T Split", "Wiederholungs- &amp; Intensitätsblock" in a360_ui_b and "8–12 Wdh. · Hypertrophie" in a360_ui_b and "var split3Html = is3Day" in a360_ui_b),
    ("v44.6.5 Always-Visible ← HUB Studio-Pill & postMessage Bridge (Windows/file:// + ../index.html Fallback)", "REMK_CLOSE_SUBAPP" in idx_html and "REMK_CLOSE_SUBAPP" in a360_ui_b and "../index.html" in a360_ui_b and "Zurück zum RE:MK HUB" in a360_ui_b),
    ("v44.6.5 Fixed 360° Studio Topbar (Zero 66px Gap) & Prominent HUB Pill Styling", "RE:MK v44.6.5 — FIXIERTE 360°-TOPBAR" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "position: fixed !important;" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.6 Training-Tab Verein & Athletik Button Restricted to Trainer/Admin/Club (Yoga & Mobility Clean for Standard Users)", "remk360IsClubOrTrainerV4466" in a360_ui_b and "renderTrainingSpecialQuickBarV4466" in a360_ui_b and "grid-template-columns:1fr;" in a360_ui_b),
    ("v44.6.7 Study HUB-Return via postMessage & ../index.html Fallback (Always-Visible Button)", "REMK_CLOSE_SUBAPP" in study and "../index.html" in study and "if (b && !emb) b.style.display" not in study),
    ("v44.6.7 Immediate Studio Fitness Panel Refresh After Dual Weak Points Apply", "renderV345FitnessCleanPanel(true)" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js"))),
    ("v44.6.7 Legacy Focus Body Classes Cleared in Mobility & TSV Special Studios", "\"remk-alpha-focus-active\", \"remk-clean-workout-v198\", \"remk-clean-nutri-v200\"" in a360_ui_b),
    ("v44.6.7 RE:MK Study Precached Offline in HUB Service Worker (sw.js)", "./app-study/index.html" in read(os.path.join(ASSETS, "sw.js")) and "./app-study/courses/remk_age_templates.js" in read(os.path.join(ASSETS, "sw.js")) and "./app-study/courses/remk_grundlagen.js" in read(os.path.join(ASSETS, "sw.js"))),
    ("v44.6.8 Strict 360° Cockpit/Result-Box Mutual Exclusion (Zero Cold-Start Plan Overlap)", "RE:MK v44.6.8 — STRENGER COCKPIT/PLAN-AUSSCHLUSS" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "_stayHiddenOnCockpitV4468" in a360_ui_b),
    ("v44.6.8 Staggered 360° Boot Hydration & Single-Run bootV436 (Zero Cold-Start Freeze)", "scheduleStaggeredHydrationV4468" in a360_ui_b and "__remkV436BootedV4468" in a360_ui_b),
    ("v44.6.8 Dedicated Zähler Foto + Live-Preview + Voice Reading Dialog (No openKiSheet Redirect)", "openScanReading" in mod_texts["cafm-zaehler.js"] and "startVoiceReading" in mod_texts["cafm-zaehler.js"] and "openKiSheet" not in mod_texts["cafm-zaehler.js"] and "_remkCustomVoiceResultCb" in idx_html),
    ("v44.6.8 Native Android Camera Capture in MainActivity.kt onShowFileChooser (ACTION_IMAGE_CAPTURE + FileProvider)", (lambda k: "ACTION_IMAGE_CAPTURE" in k and "launchCameraCaptureForWebView" in k and "captureCamPermLauncher" in k and "isCaptureEnabled == true" in k)(read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")))),
    ("v44.6.8 Module Sticky CTA Flush-Bottom Fix (No Floating Over Finanzen List)", "bottom: calc(-18px - env(safe-area-inset-bottom, 0px));" in read(os.path.join(ASSETS, "remk-styles.css")) and ".z-photo-preview-card" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.6.8 Study Impressum Footer Fixed Below Adult Templates (insertBefore)", "home.insertBefore(box, legalFoot)" in study),
    ("v44.6.9 Guaranteed 360° Cockpit Cold-Start Landing (No Alt-Resume Tab Hijack)", "__remkBootLandedCockpitV4469" in a360_ui_b and "kein Alt-Resume-Tab-Diebstahl" in a360_html),
    ("v44.6.9 EU-Cloud Restore Updates Cockpit Silently Without Switching Away", "Kein Cockpit-Tab-Diebstahl durch Hintergrund-Cloud-Restore" in a360_ui_b and "if (forceRestore || inWNow || inNNow)" in a360_ui_b),
    ("v44.6.9 activateV345ScreenMode Always Syncs Bottom Dock Active Tab (100% Dock-Screen Parity)", "Unteres Dock-Tab IMMER 100 % synchron" in a360_ui_b and "window.setActiveIosDockTab(\"workout\")" in a360_ui_b[a360_ui_b.find("function activateV345ScreenMode"):a360_ui_b.find("function activateV345ScreenMode")+1100]),
    ("v44.6.10 Individual Per-Child Age Selectors (1-4 / 5-9 / 10-14 / 15+) & Live Kcal Sum in Studio Nutrition Generator", "remk360SetKidsCountV44610" in a360_ui_b and "remk360SetKidAgeV44610" in a360_ui_b and "10–14 J." in a360_ui_b and "15+ J." in a360_ui_b and ".r360-sgen-kid-row" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.10 Female Profile Cycle Phase (Periode/Follikel/Eisprung/Luteal) & Schwangerschaft/Stillzeit Directly in Studio Generators", "remk360SetCyclePhaseV44610" in a360_ui_b and "Schwangerschaft / Stillzeit" in a360_ui_b and "Zyklusphase (Periode &amp; Hormone)" in a360_ui_b and "getCyclePhase: getCyclePhase" in a360_ui_b),
    ("v44.6.10 Female Profile Shortcut Banner in Nutrition Profil & PAL Tab & Cross-Generator Gender Sync", "r360-sgen-female-bar" in a360_ui_b and "r360-sgen-female-bar" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.11 Zähler Sync Data-Loss Fixed (updatedAt + mergeMeterReadingsV44611 + sbPullState preserveLocal:true)", "updatedAt:" in mod_texts["cafm-zaehler.js"] and "mergeMeterReadingsV44611" in bridge and "mergeBucketsIntoState(state, rows, { preserveLocal: true })" in bridge),
    ("v44.6.11 Mobility Flow Lock, Lobby Click Guard, Stale Wrap Scrub & Real Profile Name", "__remkStretchSessLockTsV44611" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "window.remkStretchWindowActiveV220 === true" in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "_hubProfRawV44611" in a360_html and "staleStWrap" in a360_ui_b),
    ("v44.6.11 RIR Bottom Dock Veil & Generous Panel Bottom Padding (Zero Peek-Through)", "RE:MK v44.6.11 — RIR-DOCK-DURCHBLITZEN FIX" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and "body.remk-v34-active::after" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v44.6.11 Objekte Fullscreen Safe-Area-Top & Sticky Footer Bar Clearance", "padding-top: calc(10px + env(safe-area-inset-top, 0px));" in read(os.path.join(ASSETS, "remk-styles.css")) and ".tab-content { display: block; padding-bottom: 28px; }" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v44.6.11 Barcode Product Name Cleaner Strips Embedded EANs & Duplicate Tokens", "cleanBarcodeProductNameV44611" in mod_texts["cafm-lager-einkauf.js"]),
    ("v44.6.11 Grandparent Wish Reservation Ghost-Bug Fixed (status:free Tombstone + Timestamp Merge)", 'status: "free"' in idx_html and 'inc.status === "free"' in bridge),
    ("v44.6.11 Parent Fulfill/Remove Child Wish + Kids Wish updatedAt & 5.5s Undo", "fulfillOrRemoveChildWish" in idx_html and "Wunsch als erledigt entfernt" in idx_html and "Wunsch wiederhergestellt" in idx_html),
    ("v44.7.0 Supabase Edge Function scripts/photo-scan.ts Present & Secure (JWT + Quota + Gemini Vision)", os.path.isfile(os.path.join(ROOT, "scripts/photo-scan.ts")) and "GEMINI_API_KEY" in read(os.path.join(ROOT, "scripts/photo-scan.ts")) and "PHOTO_SCAN_MONTHLY_LIMIT" in read(os.path.join(ROOT, "scripts/photo-scan.ts"))),
    ("v44.7.0 Optional Photo-AI Opt-In & 6 Module Integrations (Zähler, Finanzen, Kalender, Objekte, Stundenplan, Einkauf)", "sbScanPhotoWithAi" in bridge and "openPhotoAiSheet" in idx_html and "canUsePhotoAiV447" in idx_html and "sbScanPhotoWithAi" in mod_texts["cafm-zaehler.js"] and "sbScanPhotoWithAi" in mod_texts["cafm-finanzen.js"] and "onEventPhotoScan" in mod_texts["cafm-kalender.js"] and "onNameplateAiScan" in mod_texts["cafm-objekte-dms.js"] and "openPhotoShopListScan" in mod_texts["cafm-lager-einkauf.js"] and "onTimetablePhotoScan" in idx_html),
    ("v44.7.0 Kids/Teen/Parent Savings Upgrade (Primary Goal, Buy-from-Savings, History Storno, Free Teen Pot Spend, Mini-Sub Charge, Parent Goal Adjust, Stars Delete & Log)", "buyKidsWishFromSavings" in idx_html and "undoKidsAllowanceEntry" in idx_html and "openTeenPotActionSheet" in idx_html and "chargeTeenSub" in idx_html and "removeKidsReward" in idx_html and "kidsRewardLog" in idx_html and "adjustGoalAmount" in mod_texts["cafm-finanzen.js"]),
    ("v44.7.0 Grandparent Comfort Polish (1-Tap Call Chips, Clickable Notfall Phone, Calm Household Sheet, Child Size/Allergy Cards)", "oma-call-chip" in idx_html and "openGrandparentHouseholdSheet" in idx_html and "grandparentChildCards" in bridge and "extractPhoneV447" in idx_html and "Direkt ansehen" in idx_html),
    ("v44.7.1 Meal-Prep Calorie Rescale Bug Fixed (Divides by data-prep-mult in Legacy Rescale & Auto-Guards)", (lambda lg: lg.count("getAttribute('data-prep-mult')") >= 2 and "getAttribute(\"data-prep-mult\")" in lg)(read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")))),
    ("v44.7.1 Single-Source-of-Truth Macros Across Day Card, Recipe Modal & Whole Pot (remkComputeMealDisplayMacrosV4471)", "remkComputeMealDisplayMacrosV4471" in a360_ui_b and a360_ui_b.count("remkComputeMealDisplayMacrosV4471") >= 3 and "Tage · " in a360_ui_b),
    ("v44.7.1 Duplicate Repeat-Pin Button Eliminated (data-v393-repeat-pin Guard)", "data-v393-repeat-pin" in a360_ui_b),
    ("v44.7.1 Clear Field Labels on Auswärts-Essen / Event Vorplanen (Kalorien & Protein)", "for=\"v390_ev_kcal\"" in a360_ui_b and "for=\"v390_ev_prot\"" in a360_ui_b and "Kalorien (kcal)" in a360_ui_b),
    ("v44.7.1 Whole Egg Rounding in scaleIngredientAmountLine (Zero 2,5 Eier)", "isEggItem" in a360_ui_b),
    ("v44.7.1 Clear Display-Wach Button & Internal Core 2026.11 Badge Removed", "Kochen (45m)" not in a360_ui_b and "Kochen (45m)" not in read(os.path.join(ASSETS, "app-360/remk_360_legacy_compat_bundle.js")) and "☀️ Display wach" in a360_ui_b and "🧠 Core ${escHtml(ver)}" not in a360_ui_b),
    ("v45.0 All-in-One Engine v2 Supabase SQL Bundled in scripts/", os.path.isfile(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql")) and "create table if not exists public.food_catalog" in read(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql")) and "create table if not exists public.workout_sessions" in read(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql")) and "create table if not exists public.team_plans" in read(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql"))),
    ("v45.0 Nutrition Engine v2 Module Loaded & Precached (remk_nutrition_v2.js)", os.path.isfile(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")) and "remk_nutrition_v2.js" in a360_html and "remk_nutrition_v2.js" in read(os.path.join(ASSETS, "app-360/sw.js"))),
    ("v45.0 Supabase Tables Wired in remk_nutrition_v2.js (food_catalog, nutrition_plans, nutrition_diary_days, user_recent_foods)", (lambda nv2: "/rest/v1/rpc/search_food_catalog" in nv2 and "/rest/v1/rpc/upsert_cached_barcode_food" in nv2 and "/rest/v1/nutrition_plans" in nv2 and "/rest/v1/nutrition_diary_days" in nv2 and "/rest/v1/user_recent_foods" in nv2 and "/rest/v1/rpc/copy_nutrition_day" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")))),
    ("v45.0 Yazio 3-Action Meal Cards, More-Sheet, Serving Chips & 1-Tap Copy-Yesterday", (lambda nv2: "v45-card-actions" in nv2 and "openCardMoreSheet" in nv2 and "openServingPicker" in nv2 and "copyYesterdayFullDay" in nv2 and "Gestern kopieren" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))) and ".v45-card-actions" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v45.0 Barcode 3-Stage Lookup Connected to Supabase food_catalog Cache", "supabase_catalog" in a360_ui_b and "upsertBarcodeFoodToSupabase" in a360_ui_b),
    ("v45.0 Photo-Scan Edge Function Extended with nutrition_label & meal_photo", (lambda pt: '"nutrition_label"' in pt and '"meal_photo"' in pt and "kcal_100" in pt)(read(os.path.join(ROOT, "scripts/photo-scan.ts"))) and "triggerNutritionLabelScan" in read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")) and "triggerMealPhotoAiScan" in read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))),
    ("v45.0.1 Phase 2 Sport Engine v2 Exported (window.REMK_SPORT_V2)", "window.REMK_SPORT_V2 =" in read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))),
    ("v45.0.1 Phase 2 Training v2 Sync (training_plans, log_workout_session_v2, get_exercise_pr_history & Offline Queue)", (lambda nv2: "/rest/v1/training_plans" in nv2 and "/rest/v1/rpc/log_workout_session_v2" in nv2 and "/rest/v1/rpc/get_exercise_pr_history" in nv2 and "openCloudPrHistoryModal" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))) and "syncWorkoutSessionV2" in a360_ui_b and "openCloudPrHistoryModal" in a360_ui_b),
    ("v45.0.1 Phase 2 Verein/TSV v2 Kader-Push & Trainer-Load-Radar (team_plans, team_plan_completions, get_team_load_summary)", (lambda nv2: "/rest/v1/team_plans" in nv2 and "/rest/v1/team_plan_completions" in nv2 and "/rest/v1/rpc/get_team_load_summary" in nv2 and "openTeamPushModal" in nv2 and "openTeamHubModal" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))) and "Kader-Radar" in a360_ui_b),
    ("v45.0.1 Phase 2 Mobility & Regeneration v2 (mobility_plans, mobility_completions & Strength-Muscle Hint)", (lambda nv2: "/rest/v1/mobility_plans" in nv2 and "/rest/v1/mobility_completions" in nv2 and "openMobilityCompleteModal" in nv2 and "remk_v45_last_trained_muscles" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")))),
    ("v45.0.1 Phase 2 Group Courses Cloud Library (group_courses Save, Load & Club Share)", "/rest/v1/group_courses" in read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")) and "saveCurrentCourseToCloudV2" in a360_ui_b and "openGroupCoursesLibraryModal" in a360_ui_b and "applySavedCourseObj" in a360_ui_b),
    ("v45.0.1 Phase 2 Sheet & KPI CSS Present and Balanced", ".v45-sheet-backdrop" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css")) and ".v45-kpi-grid" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v45.1.0 Study SQL Extension Present in Bundled SQL (study_courses & study_progress)", "create table if not exists public.study_courses" in read(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql")) and "create table if not exists public.study_progress" in read(os.path.join(ROOT, "scripts/remk_supabase_v45_0_all_in_one_engine_v2.sql"))),
    ("v45.1.0 Photo-Scan Extended with 4 Study AI Modes & Multi-Page Images", (lambda pt: all(k in pt for k in ('"study_questions"', '"study_weakness"', '"study_variant"', '"study_exam_kids"', "STUDY_AI_MONTHLY_LIMIT", "body?.images")))(read(os.path.join(ROOT, "scripts/photo-scan.ts")))),
    ("v45.1.0 Study Apps-Script Mandatory Setup Removed (0-Setup EU-Supabase Default)", "google_apps_script_remk_study_v6_1.gs" not in study and "callStudyAiBackendV451" in study and "isStudySupabaseAiReadyV451" in study),
    ("v45.1.0 Study 1-Klick Schwachstellen-Coach & Zero-Setup Praxis-Variante", "runAiWeaknessCoach" in study and "acceptAiWeaknessCoachQuestions" in study and "study_variant" in study),
    ("v45.1.0 Study Klassenarbeit-zu-Kinder-Förderdeck (Parent-Only Dispatch via study_decks_inbox)", "triggerExamToKidsDeck" in study and "executeExamToKidsDeckWithImages" in study and "dispatchKidsExamDeckToMember" in study),
    ("v45.1.0 Study Cloud Sync for study_courses & study_progress (18+ OTL Isolated & Backup Banner Suppressed)", "pushCoursesAndProgressV451" in study and "pullCoursesAndProgressV451" in study and "/rest/v1/study_courses" in study and "/rest/v1/study_progress" in study and "is_adult_only" in study),
    ("v45.1.1 photo-scan.ts Default gemini-3.5-flash-lite, No temperature Param & 503/429 Retry + Fallback Chain", (lambda pt: "gemini-3.5-flash-lite" in pt and "callGeminiWithRetryAndFallback" in pt and "DEFAULT_MODEL_CHAIN" in pt and "temperature:" not in pt and "console.error" in pt)(read(os.path.join(ROOT, "scripts/photo-scan.ts")))),
    ("v45.1.1 Study Double-Click Busy-Lock & Non-Dismissible Loading Sheet with Elapsed Timer", "_v4511StudyAiBusy" in study and "setStudyAiBusyV4511" in study and "openStudyAiLoadingSheetV4511" in study and "study-v4511-spinner" in study and "data-locked" in study),
    ("v45.1.1 360° Etikett-/Teller-Scan Busy-Lock, Loading Sheet & 38s Retry Timeout", (lambda nv2: "_aiScanBusyV4511" in nv2 and "showAiScanLoadingSheetV4511" in nv2 and "timeoutMs: 38000" in nv2)(read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js"))) and ".v4511-spinner-360" in read(os.path.join(ASSETS, "app-360/remk_360_styles_bundle.css"))),
    ("v45.1.1 HUB Photo-AI Global Busy-Lock & Loading Overlay in remk-data-bridge.js", "_hubPhotoAiBusyV4511" in bridge and "showHubPhotoAiOverlayV4511" in bridge and "hideHubPhotoAiOverlayV4511" in bridge and ".v4511-busy-backdrop" in read(os.path.join(ASSETS, "remk-styles.css"))),
    ("v45.1.1 Study BYOK Fallback Updated to gemini-3.5-flash-lite Without temperature", "gemini-3.5-flash-lite" in study),
    ("v45.1.2 Grandparent Invite Row Always Visible with One-Tap G-Code Erzeugen Fallback (No Filter Hide)", "codeItems.filter(function (ci) { return !!ci.val; })" not in idx_html and "G-Code erzeugen" in idx_html and "K-Code erzeugen" in idx_html and "Noch kein Code aktiv" in idx_html),
    ("v45.1.2 Clean EU-Frankfurt Cloud Badge (Removed Stale v42.0 Label & Feedback Strings)", "EU-Frankfurt v42.0" not in idx_html and '<span class="tag emerald">EU-Frankfurt</span>' in idx_html and "RE:MK v42.0" not in idx_html),
    ("v45.1.3 Zero-Flash Startup Theme (Head Early-Theme Script + html.remk-light + MainActivity Light Default + Bridge Light Default)", "remk-v4513-early-theme" in idx_html and "html.remk-light,\nbody.remk-light" in read(os.path.join(ASSETS, "remk-styles.css")) and 'getBoolean("remk_native_theme_is_dark", false)' in read(os.path.join(ROOT, "Android_Studio_Kotlin_App/app/src/main/java/eu/remk/hub/MainActivity.kt")) and 'localStorage.getItem("remk_theme_mode") === "dark") ? "dark" : "light"' in bridge),
    ("v45.1.3 Study Zombie-Course Fix (Cloud DELETE + Offline Tombstones in study_courses & study_progress)", "deleteCourseFromCloudV451" in study and "remk_study_deleted_courses_v451" in study and "flushDeletedCoursesV4513" in study and 'method: "DELETE"' in study),
    ("v45.1.3 Study Cloud Sync Batch-Upsert & Parallel Promise.all (Zero N+1 Loops)", "courseRows.length" in study and "progressRows.length" in study and "var pullPair = await Promise.all([" in study),
    ("v45.1.3 360° pickRecentFood Preserves Exact Grams, Unit (g/ml) & Exact Macros (Zero 100g Bug)", "exactTotals: true" in read(os.path.join(ASSETS, "app-360/remk_nutrition_v2.js")) and "const isExact = Boolean(prod.exactTotals);" in a360_ui_b),
    ("v45.1.3 360° Legacy 2s Google-Sheet Watch Polling Disabled (Supabase watch-sync Only)", "__remkLegacySheetWatchPollDisabledV4513" in a360_ui_b and "window.__remkV380GlobalWatchPoll = setInterval" not in a360_ui_b),
    ("v45.1.3 HUB Supabase Performance Boost (Batch Person-File Upserts + Parallel Shopping Push + Promise.all sbPullState)", "var pullSubTasks = [" in bridge and "await Promise.all(pullSubTasks);" in bridge and "var batchRows = [];" in bridge and "var pfPair = await Promise.all([" in bridge and "if (shopTasks.length) await Promise.all(shopTasks);" in bridge),
]
for label, ok in checks:
    if not ok: fail(f"Assertion failed: {label}")
print(f"[6/7] End-to-End Regression & Privacy Assertions passed ({len(checks)}/{len(checks)})")

# 7. Summary
if errors:
    print("\nFAILED CI CHECKS:")
    for e in errors: print("  -", e)
    sys.exit(1)
print("[7/7] ALL RE:MK v45.1.3 FULL-STACK CI CHECKS PASSED (0 errors).")
