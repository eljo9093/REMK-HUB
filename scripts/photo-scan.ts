// ============================================================================
// RE:MK v45.1.1 — Supabase Edge Function: photo-scan (HUB, 360° & Study KI)
// Features: Automatischer 503/429-Retry + Modell-Fallback-Kette + klare Logs
// Deployment: supabase functions deploy photo-scan --no-verify-jwt
// Secrets:    GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// Optional:   GEMINI_PHOTO_MODEL (default: gemini-3.5-flash-lite),
//             PHOTO_SCAN_MONTHLY_LIMIT (default: 80),
//             STUDY_AI_MONTHLY_LIMIT (default: 60)
// ============================================================================
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8"
};

const VALID_KINDS = new Set([
  "auto", "meter", "receipt", "event", "nameplate", "timetable", "shopping", "wish",
  "nutrition_label", "meal_photo",
  "study_questions", "study_weakness", "study_variant", "study_exam_kids"
]);

const TEXT_ONLY_KINDS = new Set(["study_weakness", "study_variant"]);

const DEFAULT_MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.8-flash"
];

function jsonResp(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: CORS_HEADERS });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildModelChain(preferredEnv: string): string[] {
  const raw = [preferredEnv.trim(), ...DEFAULT_MODEL_CHAIN].filter((m) => m.length > 0);
  const out: string[] = [];
  for (const m of raw) {
    if (!out.includes(m)) out.push(m);
  }
  return out;
}

function buildSystemPrompt(kind: string, todayIso: string, contextHint: string): string {
  const base =
    `Du bist der präzise deutsche Dokumenten-, Foto- und Lern-Assistent der Familien-App RE:MK. ` +
    `Heutiges Datum: ${todayIso}. Antworte AUSSCHLIESSLICH mit validem JSON ohne Markdown-Codeblöcke. ` +
    `Erfinde niemals Fakten oder Werte: lasse unbekannte Felder leer ("") oder null.`;

  const schemas: Record<string, string> = {
    meter: `Schema: {"detectedKind":"meter","confidence":0.95,"summary":"Kurze Info","data":{"meterType":"strom|wasser|gas|other","value":48320.5,"unit":"kWh|m³|km","date":"YYYY-MM-DD","meterHint":"Name/Hinweis"}}`,
    receipt: `Schema: {"detectedKind":"receipt","confidence":0.95,"summary":"Kurze Info","data":{"title":"Händler/Supermarkt","amount":42.50,"date":"YYYY-MM-DD","category":"Lebensmittel|Drogerie|Tanken|Haus & Garten|Freizeit|Sonstiges"}}`,
    event: `Schema: {"detectedKind":"event","confidence":0.95,"summary":"Kurze Info","data":{"title":"Termin-Titel","date":"YYYY-MM-DD","endDate":"","time":"HH:MM","endTime":"","location":"Ort/Adresse","description":"Wichtige Infos/Mitbringen"}}`,
    nameplate: `Schema: {"detectedKind":"nameplate","confidence":0.95,"summary":"Kurze Info","data":{"name":"Geräteart + Modell","manufacturer":"Hersteller","model":"Modellnummer","serialNo":"Seriennummer","category":"Gerät","year":"Baujahr"}}`,
    timetable: `Schema: {"detectedKind":"timetable","confidence":0.95,"summary":"Kurze Info","data":{"days":{"Mo":{"subjects":"Mathe, Deutsch, Sport","pack":"Sportzeug"},"Di":{"subjects":"","pack":""},"Mi":{"subjects":"","pack":""},"Do":{"subjects":"","pack":""},"Fr":{"subjects":"","pack":""}}}}`,
    shopping: `Schema: {"detectedKind":"shopping","confidence":0.95,"summary":"Kurze Info","data":{"items":[{"name":"Milch","qty":"2 L","dept":"Kühlregal"}]}}`,
    wish: `Schema: {"detectedKind":"wish","confidence":0.95,"summary":"Kurze Info","data":{"title":"Produkt-/Wunschname","priceHint":"35","note":"Farbe/Größe/Marke"}}`,
    nutrition_label: `Schema (Nährwerttabelle auf Verpackung, Werte strikt pro 100 g oder 100 ml): {"detectedKind":"nutrition_label","confidence":0.95,"summary":"Produktname + kcal/100g","data":{"name":"Produktname","brand":"Marke","ean":"","base_unit":"g","kcal_100":250,"prot_100":12.5,"carbs_100":30.0,"sugar_100":4.5,"fat_100":8.0,"fiber_100":3.5,"serving_label":"1 Portion","serving_grams":100,"category":"Sonstiges"}}`,
    meal_photo: `Schema (Fertiger Teller / Auswärts-Mahlzeit realistisch schätzen): {"detectedKind":"meal_photo","confidence":0.82,"summary":"Kurze Schätzung des Gerichts","data":{"title":"Bezeichnung des Gerichts","kcal":680,"prot":42,"carbs":64,"fat":24,"estimated_grams":420,"components":["Komponente 1","Komponente 2"]}}`,
    study_questions:
      `Erstelle 100 % quellentreue Lern- & Prüfungsaufgaben für RE:MK Study aus den angehängten Seiten.\n` +
      `Schema: {"detectedKind":"study_questions","confidence":0.95,"summary":"Anzahl & Thema","data":{"questions":[{"type":"sc|mc|math|cloze|translate|free","mod":1,"page":"S. 1","q":"Fragetext","opts":["A","B","C","D"],"correct":[0],"answer":"","answerNum":0,"unit":"","tolerance":0,"blanks":[],"keywords":[],"exp":"Kurze Begründung mit Eselsbrücke"}]}}\n` +
      `Hinweis: Bei sc/mc immer opts (4 Optionen) und correct (0-basierte Indizes); bei math answerNum+unit; bei cloze {{Lücke}} im q-Text und blanks[]; bei free keywords[]+answer.`,
    study_weakness:
      `Du bist ein motivierender Lern-Coach für RE:MK Study. Analysiere die genannten Fehler- & Unsicher-Fragen, erkläre die Denkfehler mit klaren Eselsbrücken und erzeuge 6–8 gezielte Nachhilfe-Aufgaben.\n` +
      `Schema: {"detectedKind":"study_weakness","confidence":0.95,"summary":"Kurzes Coach-Fazit","data":{"coaching":[{"topic":"Thema","mistake":"Typischer Denkfehler","mnemonic":"Einfache Eselsbrücke"}],"questions":[{"type":"sc|mc|cloze|free","mod":1,"page":"Coach","q":"Neue Übungsfrage","opts":["A","B","C","D"],"correct":[0],"answer":"","blanks":[],"keywords":[],"exp":"Verständliche Erklärung"}]}}`,
    study_variant:
      `Formuliere die übergebene Prüfungsfrage als 100 % fachlich korrektes, neues Praxis-Fallbeispiel um (Inhalt nicht verfälschen, nur neue Perspektive).\n` +
      `Schema: {"detectedKind":"study_variant","confidence":0.95,"summary":"Praxis-Variante erstellt","data":{"variant":{"type":"sc|mc","q":"Neue Fallbeispiel-Frage","opts":["A","B","C","D"],"correct":[0],"exp":"Kurze Begründung"}}}`,
    study_exam_kids:
      `Analysiere die abfotografierte korrigierte Klassenarbeit / das Arbeitsblatt eines Kindes. Erkenne Fach, die 2–3 wichtigsten Fehler-Schwerpunkte und erstelle ein kindgerechtes, ermutigendes Förder-Deck (8–10 Fragen, altersgerechte Sprache, klare Erklärungen).\n` +
      `Schema: {"detectedKind":"study_exam_kids","confidence":0.92,"summary":"Fach & Förderschwerpunkt","data":{"title":"Förder-Deck: Fach – Thema","subject":"Mathe|Deutsch|Englisch|Sachkunde|Biologie|Physik|Sonstiges","weakTopics":["Thema 1","Thema 2"],"encouragement":"Kurze motivierende Botschaft fürs Kind","questions":[{"type":"sc|math|cloze|translate","mod":1,"page":"Förder-Deck","q":"Kindgerechte Übungsfrage","opts":["A","B","C","D"],"correct":[0],"answer":"","answerNum":0,"unit":"","blanks":[],"exp":"Einfache kindgerechte Erklärung"}]}}`,
    auto:
      `Erkenne zuerst den Typ (meter, receipt, event, nameplate, timetable, shopping, wish, nutrition_label, meal_photo) und gib genau das passende Schema zurück:\n` +
      `- Zählerfoto -> {"detectedKind":"meter","confidence":0.9,"summary":"...","data":{"meterType":"strom|wasser|gas|other","value":12345,"unit":"kWh","date":"${todayIso}","meterHint":""}}\n` +
      `- Kassenbon/Rechnung -> {"detectedKind":"receipt","confidence":0.9,"summary":"...","data":{"title":"...","amount":12.34,"date":"YYYY-MM-DD","category":"Lebensmittel"}}\n` +
      `- Elternbrief/Einladung/Arztzettel -> {"detectedKind":"event","confidence":0.9,"summary":"...","data":{"title":"...","date":"YYYY-MM-DD","endDate":"","time":"HH:MM","endTime":"","location":"","description":""}}\n` +
      `- Geräte-Typenschild -> {"detectedKind":"nameplate","confidence":0.9,"summary":"...","data":{"name":"...","manufacturer":"...","model":"...","serialNo":"","category":"Gerät","year":""}}\n` +
      `- Stundenplan -> {"detectedKind":"timetable","confidence":0.9,"summary":"...","data":{"days":{"Mo":{"subjects":"","pack":""},"Di":{"subjects":"","pack":""},"Mi":{"subjects":"","pack":""},"Do":{"subjects":"","pack":""},"Fr":{"subjects":"","pack":""}}}}\n` +
      `- Einkaufszettel -> {"detectedKind":"shopping","confidence":0.9,"summary":"...","data":{"items":[{"name":"...","qty":"1","dept":"Sonstiges"}]}}\n` +
      `- Spielzeug/Produkt/Wunsch -> {"detectedKind":"wish","confidence":0.9,"summary":"...","data":{"title":"...","priceHint":"","note":""}}\n` +
      `- Nährwerttabelle auf Packung -> {"detectedKind":"nutrition_label","confidence":0.9,"summary":"...","data":{"name":"","brand":"","ean":"","base_unit":"g","kcal_100":0,"prot_100":0,"carbs_100":0,"fat_100":0,"serving_label":"1 Portion","serving_grams":100,"category":"Sonstiges"}}\n` +
      `- Fertiges Essen / Teller-Foto -> {"detectedKind":"meal_photo","confidence":0.8,"summary":"...","data":{"title":"","kcal":550,"prot":35,"carbs":50,"fat":18,"estimated_grams":380,"components":[]}}`
  };

  return `${base}\n${schemas[kind] || schemas.auto}${contextHint ? `\nAuftrag & Kontext:\n${contextHint.slice(0, 6000)}` : ""}`;
}

async function callGeminiWithRetryAndFallback(
  geminiKey: string,
  modelChain: string[],
  parts: Array<Record<string, unknown>>
): Promise<{ ok: true; rawText: string; modelUsed: string } | { ok: false; status: number; detail: string; tried: string[] }> {
  const retryableStatuses = new Set([429, 500, 502, 503, 504]);
  const fallbackImmediately = new Set([400, 404]);
  let lastStatus = 503;
  let lastDetail = "Unbekannter KI-Fehler";
  const tried: string[] = [];

  for (let mi = 0; mi < modelChain.length; mi++) {
    const model = modelChain[mi];
    tried.push(model);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const maxAttempts = mi === 0 ? 2 : 1; // 1 Retry auf Primärmodell, dann direkt Fallback-Modelle

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const gemResp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          })
        });

        if (gemResp.ok) {
          const gemJson = await gemResp.json();
          const rawText = gemJson?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (rawText.trim()) {
            return { ok: true, rawText, modelUsed: model };
          }
          lastStatus = 502;
          lastDetail = `Leere Antwort von ${model}`;
          console.error(`[photo-scan] empty response from ${model} (attempt ${attempt})`);
          break;
        }

        const errTxt = (await gemResp.text()).slice(0, 260);
        lastStatus = gemResp.status;
        lastDetail = `${model} (${gemResp.status}): ${errTxt}`;
        console.error(`[photo-scan] upstream error ${lastDetail} (attempt ${attempt}/${maxAttempts})`);

        if (fallbackImmediately.has(gemResp.status)) {
          break; // Sofort nächstes Fallback-Modell probieren
        }
        if (retryableStatuses.has(gemResp.status)) {
          if (attempt < maxAttempts) {
            await sleep(900 * attempt);
            continue;
          }
          // Kurz durchatmen, dann nächstes Ausweichmodell versuchen
          if (mi < modelChain.length - 1) await sleep(500);
          break;
        }
        // Auth-/Key-Fehler (401/403) -> nicht weiter durchprobieren
        return { ok: false, status: gemResp.status, detail: lastDetail, tried };
      } catch (netErr) {
        lastStatus = 503;
        lastDetail = `${model} Netzwerkfehler: ${String((netErr as Error)?.message || netErr)}`;
        console.error(`[photo-scan] network error ${lastDetail}`);
        if (attempt < maxAttempts) await sleep(900);
      }
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail, tried };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonResp({ ok: false, error: "Method not allowed" }, 405);

  const geminiKey = Deno.env.get("GEMINI_API_KEY") || "";
  if (!geminiKey) {
    return jsonResp({ ok: false, error: "KI-Dienst ist auf dem Server noch nicht aktiviert (GEMINI_API_KEY fehlt)." }, 503);
  }

  const sbUrl = Deno.env.get("SUPABASE_URL") || "";
  const sbAnon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const sbService = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResp({ ok: false, error: "Bitte zuerst in der EU-Cloud anmelden." }, 401);
  }

  try {
    const userClient = createClient(sbUrl, sbAnon, {
      global: { headers: { Authorization: authHeader } }
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user?.id) {
      return jsonResp({ ok: false, error: "Sitzung abgelaufen — bitte kurz neu anmelden." }, 401);
    }
    const uid = userData.user.id;

    const body = await req.json();
    const rawKind = String(body?.kind || "auto").toLowerCase();
    const kind = VALID_KINDS.has(rawKind) ? rawKind : "auto";
    const isStudyKind = kind.startsWith("study_");
    const quotaFeature = isStudyKind ? "study_ai" : "photo_scan";
    const monthlyLimit = Math.max(
      10,
      parseInt(Deno.env.get(isStudyKind ? "STUDY_AI_MONTHLY_LIMIT" : "PHOTO_SCAN_MONTHLY_LIMIT") || (isStudyKind ? "60" : "80"), 10) || (isStudyKind ? 60 : 80)
    );

    let adminClient: ReturnType<typeof createClient> | null = null;
    if (sbUrl && sbService) {
      adminClient = createClient(sbUrl, sbService);
      try {
        const ym = new Date().toISOString().slice(0, 7);
        const { count } = await adminClient
          .from("ai_usage_logs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid)
          .eq("feature", quotaFeature)
          .gte("created_at", `${ym}-01T00:00:00Z`);
        if (typeof count === "number" && count >= monthlyLimit) {
          return jsonResp({
            ok: false,
            limitReached: true,
            error: `Monatslimit (${monthlyLimit} ${isStudyKind ? "Study-KI-Anfragen" : "KI-Foto-Scans"}) erreicht. Du kannst alle Inhalte jederzeit manuell weiter nutzen.`
          }, 429);
        }
      } catch (_qErr) {}
    }

    const contextHint = String(body?.promptText || body?.contextHint || "");
    const todayIso = String(body?.todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);

    const imageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
    let totalB64Len = 0;

    if (Array.isArray(body?.images) && body.images.length > 0) {
      for (const im of body.images.slice(0, 6)) {
        if (!im) continue;
        let mimeType = String(im.mimeType || "image/jpeg");
        let b64 = String(im.base64 || "");
        if (!b64 && typeof im.dataUrl === "string") {
          const mm = im.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          if (mm) { mimeType = mm[1]; b64 = mm[2]; }
        }
        if (b64) {
          totalB64Len += b64.length;
          imageParts.push({ inlineData: { mimeType, data: b64 } });
        }
      }
    } else if (typeof body?.dataUrl === "string" && body.dataUrl) {
      const mData = body.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (mData) {
        totalB64Len += mData[2].length;
        imageParts.push({ inlineData: { mimeType: mData[1], data: mData[2] } });
      }
    }

    if (!TEXT_ONLY_KINDS.has(kind) && imageParts.length === 0) {
      return jsonResp({ ok: false, error: "Ungültiges oder fehlendes Bildformat (JPEG/PNG/WebP erwartet)." }, 400);
    }
    const maxB64 = isStudyKind ? 12_500_000 : 4_200_000;
    if (totalB64Len > maxB64) {
      return jsonResp({ ok: false, error: "Bilder sind insgesamt zu groß (bitte maximal 6 Seiten senden)." }, 413);
    }

    const modelChain = buildModelChain(Deno.env.get("GEMINI_PHOTO_MODEL") || "");
    const parts: Array<Record<string, unknown>> = [
      { text: buildSystemPrompt(kind, todayIso, contextHint) },
      ...imageParts
    ];

    const gemResult = await callGeminiWithRetryAndFallback(geminiKey, modelChain, parts);
    if (!gemResult.ok) {
      const friendlyErr = gemResult.status === 503 || gemResult.status === 429
        ? `KI-Server gerade stark ausgelastet (${gemResult.status}) — bitte in 10 Sekunden noch einmal tippen.`
        : `KI-Dienst nicht erreichbar (${gemResult.status})`;
      return jsonResp({
        ok: false,
        error: friendlyErr,
        detail: gemResult.detail.slice(0, 220),
        triedModels: gemResult.tried
      }, 502);
    }

    const cleaned = gemResult.rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    if (adminClient) {
      try {
        await adminClient.from("ai_usage_logs").insert({
          user_id: uid,
          feature: quotaFeature,
          meta: { kind: parsed?.detectedKind || kind, pages: imageParts.length, model: gemResult.modelUsed }
        });
      } catch (_logErr) {}
    }

    return jsonResp({
      ok: true,
      kind: parsed?.detectedKind || kind,
      modelUsed: gemResult.modelUsed,
      confidence: typeof parsed?.confidence === "number" ? parsed.confidence : 0.88,
      summary: String(parsed?.summary || "Analyse abgeschlossen"),
      data: parsed?.data || {}
    });
  } catch (err) {
    console.error("[photo-scan] unexpected error:", err);
    return jsonResp({ ok: false, error: String((err as Error)?.message || err) }, 500);
  }
});
