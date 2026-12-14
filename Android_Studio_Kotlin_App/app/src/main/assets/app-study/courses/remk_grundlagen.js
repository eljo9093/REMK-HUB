// =========================================================================
// RE:MK Study — Offener Standard-Kurs (100 % eigenständige RE:MK-Inhalte)
// Weitere eigene Kurse lassen sich direkt in der App als .json importieren
// oder nach dem Muster von courses/_vorlage_neuer_kurs.js einbinden.
// =========================================================================
(function() {
  window.REMK_BUILTIN_COURSES = window.REMK_BUILTIN_COURSES || [];
  if (window.REMK_BUILTIN_COURSES.some(function(c) { return c && c.id === "remk_grundlagen"; })) return;
  window.REMK_BUILTIN_COURSES.push({
    id: "remk_grundlagen",
    builtin: true,
    ageGroup: "adult_pro",
    requiresAdultOptIn: true,
    title: "RE:MK Grundlagen",
    subtitle: "Training, Ernährung & Regeneration · Starter-Kurs (eigene Kurse per JSON importierbar)",
    examCount: 10,
    examMinutes: 15,
    examGoalPct: 75,
    hasDynamics: false,
    hasCalcs: false,
    defaultPdfOffset: 0,
    modules: [
      { id: 1, name: "M1: Trainingssteuerung & Progression" },
      { id: 2, name: "M2: Ernährung & Makronährstoffe" },
      { id: 3, name: "M3: Regeneration & Alltag" }
    ],
    mnemonics: [
      ["💡 Double Progression", "Erst Wiederholungen sauber bis ans obere Ziel steigern, dann Gewicht erhöhen."],
      ["💡 Protein-Anker", "1,6–2,2 g Protein pro kg Körpergewicht schützen Muskulatur im Aufbau wie im Defizit."],
      ["💡 ACWR Sweet-Spot", "0,80–1,35 hält Belastung produktiv und Verletzungsrisiko niedrig."]
    ],
    questions: [
      {
        id: "RG_Q1", mod: 1, type: "mc",
        q: "Was beschreibt das Prinzip der doppelten Progression (Double Progression) im Krafttraining?",
        opts: [
          "Zuerst die Wiederholungszahl im Zielbereich steigern und erst danach das Gewicht erhöhen",
          "In jeder einzelnen Einheit Gewicht und Satzzahl gleichzeitig verdoppeln",
          "Jede Übung immer bis zum absoluten Muskelversagen ausführen",
          "Das Trainingsgewicht ausschließlich nach Körpergewicht festlegen"
        ],
        correct: [0],
        exp: "Bei der Double Progression arbeitest du dich sauber an das obere Ende des Wiederholungsbereichs hoch (z. B. 8 → 12 Wdh.) und erhöhst erst dann das Gewicht."
      },
      {
        id: "RG_Q2", mod: 1, type: "mc",
        q: "Wofür steht die Kennzahl RIR (Reps in Reserve) im Trainingslog?",
        opts: [
          "Geschätzte noch sauber mögliche Wiederholungen am Satzende",
          "Ruhepuls direkt nach dem Aufstehen",
          "Maximale Pausenzeit zwischen zwei Übungen in Minuten",
          "Verhältnis von Kohlenhydraten zu Protein pro Mahlzeit"
        ],
        correct: [0],
        exp: "RIR 2 bedeutet, dass am Ende des Satzes noch etwa 2 technisch saubere Wiederholungen möglich gewesen wären — ideal für planbare Hypertrophie-Steuerung."
      },
      {
        id: "RG_Q3", mod: 1, type: "mc",
        q: "In welchem Bereich liegt das ideale Verhältnis von akuter zu chronischer Belastung (ACWR)?",
        opts: [
          "Zwischen ca. 0,80 und 1,35",
          "Strikter Wert über 2,0",
          "Immer genau 0,20",
          "Unter 0,50 für maximalen Muskelaufbau"
        ],
        correct: [0],
        exp: "Ein ACWR zwischen 0,80 und 1,35 gilt als belastbarer Trainingsbereich mit geringem Risiko für Überlastungsspitzen."
      },
      {
        id: "RG_Q4", mod: 2, type: "mc",
        q: "Wie viel Energie liefern jeweils 1 Gramm Protein, Kohlenhydrate und Fett ungefähr?",
        opts: [
          "Protein ~4 kcal, Kohlenhydrate ~4 kcal, Fett ~9 kcal",
          "Protein ~9 kcal, Kohlenhydrate ~4 kcal, Fett ~4 kcal",
          "Alle drei Makronährstoffe liefern exakt 7 kcal pro Gramm",
          "Protein ~2 kcal, Kohlenhydrate ~8 kcal, Fett ~6 kcal"
        ],
        correct: [0],
        exp: "Protein und Kohlenhydrate liefern rund 4,1 kcal/g, Fette rund 9,3 kcal/g."
      },
      {
        id: "RG_Q5", mod: 2, type: "mc",
        q: "Warum empfiehlt sich im Kaloriendefizit eine leicht höhere Proteinzufuhr (z. B. 2,0–2,2 g/kg)?",
        opts: [
          "Zum Schutz fettfreier Muskelmasse und für bessere Sättigung",
          "Weil Protein im Defizit null Kalorien enthält",
          "Um Kohlenhydrate vollständig zu ersetzen",
          "Weil Fett im Defizit nicht mehr verdaut werden kann"
        ],
        correct: [0],
        exp: "Ausreichend Protein in Verbindung mit Krafttraining sendet das entscheidende Erhaltssignal für Muskulatur und sättigt nachhaltig."
      },
      {
        id: "RG_Q6", mod: 3, type: "mc",
        q: "Welche Rolle spielt Schlaf für Kraftzuwachs und Fettabbau?",
        opts: [
          "Entscheidend für hormonelle Regeneration, ZNS-Erholung und Appetitkontrolle",
          "Hat keinen messbaren Einfluss auf Trainingsleistung",
          "Ist nur für Ausdauersportler relevant",
          "Kann dauerhaft vollständig durch Koffein ersetzt werden"
        ],
        correct: [0],
        exp: "Schlafmangel verschlechtert Kraftleistung, Erholung und Hungerregulation deutlich."
      },
      {
        id: "RG_Q7", mod: 3, type: "mc",
        q: "Wann ist eine geplante Deload-Woche besonders sinnvoll?",
        opts: [
          "Nach mehreren intensiven Trainingswochen oder bei anhaltender Ermüdung / Leistungsabfall",
          "Direkt nach der allerersten Trainingseinheit",
          "Nur bei vollständigem Trainingsstopp über 3 Monate",
          "Niemals, da jede Pause sofort alle Muskeln abbaut"
        ],
        correct: [0],
        exp: "Ein gezielter Deload baut angesammelte Ermüdung ab, während Kraft und Muskelmasse erhalten bleiben."
      },
      {
        id: "RG_Q8", mod: 1, type: "mc",
        q: "Was unterscheidet MEV, MAV und MRV in der Volumensteuerung?",
        opts: [
          "Mindest-Volumen für Fortschritt (MEV), optimaler Arbeitsbereich (MAV) und Erholungsgrenze (MRV)",
          "Drei verschiedene Pulszonen beim Joggen",
          "Abkürzungen für Morgen-, Mittags- und Abendmahlzeit",
          "Gerätehersteller im Fitnessstudio"
        ],
        correct: [0],
        exp: "Zwischen MEV und MRV liegt das produktive Wochenvolumen pro Muskelgruppe."
      }
    ],
    flashcards: [
      { id: "RG_F1", mod: 1, q: "Was bedeutet RIR 2?", a: "Am Satzende wären noch ca. 2 technisch saubere Wiederholungen möglich gewesen." },
      { id: "RG_F2", mod: 1, q: "Wie funktioniert Double Progression?", a: "Erst Wiederholungen bis ans obere Ziel steigern, dann das Gewicht moderat erhöhen und wieder unten starten." },
      { id: "RG_F3", mod: 2, q: "Energiegehalt der 3 Makros pro Gramm?", a: "Protein ~4 kcal · Kohlenhydrate ~4 kcal · Fett ~9 kcal." },
      { id: "RG_F4", mod: 2, q: "Ziel-Protein im Defizit / Aufbau?", a: "Richtwert: ca. 1,8–2,0 g/kg im Aufbau und 2,0–2,2 g/kg im Defizit (bezogen auf Ziel-/Körpergewicht)." },
      { id: "RG_F5", mod: 3, q: "Warum Deload statt komplettem Abbruch?", a: "Reduziert systemische Ermüdung und schützt Gelenke, erhält dabei Technik und Muskulatur." }
    ]
  });
})();
