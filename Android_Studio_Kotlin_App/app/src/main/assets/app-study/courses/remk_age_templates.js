// =========================================================================
// RE:MK Study v43.1 — Altersgerechte Offline-Vorlagen (5 Lebensphasen)
// 100 % eigenständige, rechtssichere Lernkarten nach Altersstufe gefiltert.
// OTL-/Fach-Skripte sind strikt vom Kinder-, Teen-, Jugend- & 60+-Bereich getrennt!
// =========================================================================
(function () {
  "use strict";
  window.REMK_BUILTIN_COURSES = window.REMK_BUILTIN_COURSES || [];

  var AGE_COURSES = [
    // ================= 1. KIDS (6–11 J. · Grundschule Kl. 1–4) =================
    {
      id: "tpl_kids_einmaleins",
      builtin: true,
      ageGroup: "kids",
      badge: "Grundschule Kl. 1–4",
      title: "Kleines Einmaleins (1×1)",
      subtitle: "5-Min.-Runden · Sicher rechnen bis 10×10",
      examCount: 5, examMinutes: 5, examGoalPct: 70,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Leichte Reihen (2er, 5er, 10er)" },
        { id: 2, name: "M2: Mittlere & Königsreihen (3er–9er)" }
      ],
      mnemonics: [
        ["Tausch-Trick", "3 × 7 ist genau dasselbe wie 7 × 3 — drehe schwere Aufgaben einfach um."],
        ["5er-Trick", "Alle Ergebnisse der 5er-Reihe enden immer auf 0 oder 5."],
        ["9er-Trick", "Die Quersumme der 9er-Reihe ergibt immer 9 (z. B. 9×4 = 36 → 3+6 = 9)."]
      ],
      questions: [
        { id: "K1_Q1", mod: 1, type: "sc", q: "Wie viel ist 4 × 5 ?", opts: ["20", "15", "25", "18"], correct: [0], exp: "4 mal 5 ist 20 (5 + 5 + 5 + 5)." },
        { id: "K1_Q2", mod: 1, type: "sc", q: "Wie viel ist 7 × 2 ?", opts: ["12", "14", "16", "9"], correct: [1], exp: "Das Doppelte von 7 ist 14." },
        { id: "K1_Q3", mod: 1, type: "sc", q: "Wie viel ist 9 × 10 ?", opts: ["19", "80", "90", "100"], correct: [2], exp: "Mal 10 bedeutet einfach eine 0 anhängen: 90." },
        { id: "K1_Q4", mod: 2, type: "sc", q: "Wie viel ist 6 × 4 ?", opts: ["20", "24", "28", "22"], correct: [1], exp: "6 × 4 = 24 (genau wie 4 × 6)." },
        { id: "K1_Q5", mod: 2, type: "sc", q: "Wie viel ist 7 × 4 ?", opts: ["24", "28", "32", "21"], correct: [1], exp: "7 × 4 = 28 (doppelt so viel wie 7 × 2 = 14)." },
        { id: "K1_Q6", mod: 2, type: "sc", q: "Wie viel ist 8 × 6 ?", opts: ["42", "46", "48", "54"], correct: [2], exp: "8 × 6 = 48." },
        { id: "K1_Q7", mod: 2, type: "sc", q: "Wie viel ist 7 × 8 ?", opts: ["54", "56", "63", "49"], correct: [1], exp: "Merksatz: 5-6-7-8 → 56 = 7 × 8!" },
        { id: "K1_Q8", mod: 2, type: "sc", q: "Wie viel ist 9 × 7 ?", opts: ["63", "56", "72", "64"], correct: [0], exp: "9 × 7 = 63 (und 6 + 3 = 9)." },
        { id: "K1_Q9", mod: 2, type: "sc", q: "Wie viel ist 6 × 6 ?", opts: ["30", "32", "36", "42"], correct: [2], exp: "6 × 6 = 36 ist eine Quadratzahl." },
        { id: "K1_Q10", mod: 2, type: "sc", q: "Wie viel ist 8 × 9 ?", opts: ["64", "72", "81", "68"], correct: [1], exp: "8 × 9 = 72 (80 minus 8)." }
      ],
      flashcards: [
        { id: "K1_F1", mod: 1, q: "5 × 8 = ?", a: "40" },
        { id: "K1_F2", mod: 2, q: "7 × 7 = ?", a: "49" },
        { id: "K1_F3", mod: 2, q: "8 × 8 = ?", a: "64" },
        { id: "K1_F4", mod: 2, q: "9 × 9 = ?", a: "81" }
      ]
    },
    {
      id: "tpl_kids_englisch",
      builtin: true,
      ageGroup: "kids",
      badge: "Grundschule Kl. 1–4",
      title: "Erste Englisch-Wörter",
      subtitle: "Farben, Tiere & Familie · Ideal mit Vorlesen",
      examCount: 5, examMinutes: 5, examGoalPct: 70,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Farben & Zahlen" },
        { id: 2, name: "M2: Tiere & Familie" }
      ],
      mnemonics: [
        ["Laut mitsprechen", "Tippe auf Vorlesen und sprich das englische Wort direkt laut nach."]
      ],
      questions: [
        { id: "KE_Q1", mod: 1, type: "sc", q: "Was heißt 'gelb' auf Englisch?", opts: ["yellow", "green", "blue", "purple"], correct: [0], exp: "yellow = gelb (wie die Sonne)." },
        { id: "KE_Q2", mod: 1, type: "sc", q: "Welche Farbe ist 'green'?", opts: ["Rot", "Grün", "Braun", "Schwarz"], correct: [1], exp: "green = grün." },
        { id: "KE_Q3", mod: 1, type: "sc", q: "Welche Zahl ist 'twelve'?", opts: ["2", "10", "12", "20"], correct: [2], exp: "twelve = 12." },
        { id: "KE_Q4", mod: 2, type: "sc", q: "Welches Tier ist 'a dog'?", opts: ["Katze", "Hund", "Pferd", "Vogel"], correct: [1], exp: "dog = Hund." },
        { id: "KE_Q5", mod: 2, type: "sc", q: "Was bedeutet 'butterfly'?", opts: ["Biene", "Schmetterling", "Marienkäfer", "Frosch"], correct: [1], exp: "butterfly = Schmetterling." },
        { id: "KE_Q6", mod: 2, type: "sc", q: "Was heißt 'Schwester' auf Englisch?", opts: ["brother", "mother", "sister", "aunt"], correct: [2], exp: "sister = Schwester." },
        { id: "KE_Q7", mod: 2, type: "sc", q: "Was bedeutet 'Good morning!'?", opts: ["Gute Nacht!", "Guten Morgen!", "Tschüss!", "Danke!"], correct: [1], exp: "Good morning = Guten Morgen." },
        { id: "KE_Q8", mod: 1, type: "sc", q: "Was heißt 'rot' auf Englisch?", opts: ["red", "white", "pink", "grey"], correct: [0], exp: "red = rot." }
      ],
      flashcards: [
        { id: "KE_F1", mod: 1, q: "blue", a: "blau" },
        { id: "KE_F2", mod: 2, q: "cat", a: "Katze" },
        { id: "KE_F3", mod: 2, q: "brother", a: "Bruder" },
        { id: "KE_F4", mod: 1, q: "eight", a: "acht (8)" }
      ]
    },
    {
      id: "tpl_kids_sachkunde",
      builtin: true,
      ageGroup: "kids",
      badge: "Grundschule Kl. 1–4",
      title: "Sachkunde, Uhrzeit & Natur",
      subtitle: "Jahreszeiten, Verkehrszeichen, Uhrzeit & Tiere",
      examCount: 5, examMinutes: 5, examGoalPct: 70,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Natur & Jahreszeiten" },
        { id: 2, name: "M2: Uhrzeit & Verkehr" }
      ],
      mnemonics: [
        ["Rechts vor Links", "An gleichrangigen Kreuzungen ohne Schild hat immer Vorfahrt, wer von rechts kommt."]
      ],
      questions: [
        { id: "KS_Q1", mod: 1, type: "sc", q: "Wie viele Monate hat ein Jahr?", opts: ["10", "12", "14", "7"], correct: [1], exp: "Ein Jahr hat genau 12 Monate (Januar bis Dezember)." },
        { id: "KS_Q2", mod: 1, type: "sc", q: "Welche Jahreszeit kommt nach dem Frühling?", opts: ["Herbst", "Winter", "Sommer", "April"], correct: [2], exp: "Die Reihenfolge lautet: Frühling, Sommer, Herbst, Winter." },
        { id: "KS_Q3", mod: 1, type: "sc", q: "Was brauchen Pflanzen unbedingt zum Wachsen?", opts: ["Licht und Wasser", "Nur Steine", "Dunkelheit", "Plastik"], correct: [0], exp: "Pflanzen brauchen Sonnenlicht, Wasser und Nährstoffe aus der Erde." },
        { id: "KS_Q4", mod: 2, type: "sc", q: "Wie viele Minuten hat eine ganze Stunde?", opts: ["30 Minuten", "45 Minuten", "60 Minuten", "100 Minuten"], correct: [2], exp: "1 Stunde hat genau 60 Minuten (eine halbe Stunde = 30 Minuten)." },
        { id: "KS_Q5", mod: 2, type: "sc", q: "Wie viele rechte Winkel hat ein Rechteck?", opts: ["2 Winkel", "4 Winkel", "3 Winkel", "6 Winkel"], correct: [1], exp: "Jedes Rechteck hat genau 4 rechte Winkel (90 Grad)." },
        { id: "KS_Q6", mod: 2, type: "sc", q: "Was bedeutet ein rotes achteckiges STOP-Schild?", opts: ["Schneller fahren", "Immer kurz vollständig anhalten und schauen", "Nur für Autos", "Parkplatz"], correct: [1], exp: "Am STOP-Schild muss man immer komplett anhalten — auch mit dem Fahrrad." },
        { id: "KS_Q7", mod: 2, type: "sc", q: "Wie spät ist 'halb vier' nachmittags?", opts: ["15:30 Uhr", "16:30 Uhr", "14:30 Uhr", "15:15 Uhr"], correct: [0], exp: "Halb vier bedeutet: eine halbe Stunde vor vier Uhr, also 15:30 Uhr." }
      ],
      flashcards: [
        { id: "KS_F1", mod: 2, q: "Notruf Feuerwehr & Rettungsdienst?", a: "112" },
        { id: "KS_F2", mod: 2, q: "Notruf Polizei?", a: "110" },
        { id: "KS_F3", mod: 1, q: "Wie viele Tage hat eine Woche?", a: "7 Tage" }
      ]
    },

    // ================= 2. TEEN (12–13 J. · Sekundarstufe I, Kl. 5–7) =================
    {
      id: "tpl_teen_mathe",
      builtin: true,
      ageGroup: "teen",
      badge: "Sekundarstufe I · Kl. 5–7",
      title: "Brüche, Prozent & Geometrie",
      subtitle: "Sicher für Klassenarbeiten · Kl. 5–7",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Bruchrechnen & Prozent" },
        { id: 2, name: "M2: Geometrie & Flächen" }
      ],
      mnemonics: [
        ["Brüche teilen", "Durch einen Bruch teilt man, indem man mit seinem Kehrwert malnimmt."],
        ["Dreieck-Winkelsumme", "Die drei Innenwinkel jedes Dreiecks ergeben zusammen immer 180°."]
      ],
      questions: [
        { id: "TM_Q1", mod: 1, type: "sc", q: "Welcher Prozentsatz entspricht dem Bruch 3/4?", opts: ["25 %", "50 %", "75 %", "80 %"], correct: [2], exp: "3/4 = 0,75 = 75 %." },
        { id: "TM_Q2", mod: 1, type: "sc", q: "Was ergibt 1/2 + 1/4?", opts: ["2/6", "3/4", "2/4", "1/8"], correct: [1], exp: "Gleichnamig machen: 2/4 + 1/4 = 3/4." },
        { id: "TM_Q3", mod: 1, type: "sc", q: "Wie viel sind 20 % von 150 €?", opts: ["15 €", "20 €", "30 €", "35 €"], correct: [2], exp: "10 % von 150 € sind 15 €, also sind 20 % genau 30 €." },
        { id: "TM_Q4", mod: 1, type: "sc", q: "Was ergibt 2/3 × 3/5 (gekürzt)?", opts: ["6/8", "2/5", "5/8", "1/3"], correct: [1], exp: "Zähler mal Zähler, Nenner mal Nenner: 6/15 gekürzt durch 3 = 2/5." },
        { id: "TM_Q5", mod: 2, type: "sc", q: "Wie groß ist die Winkelsumme in jedem Dreieck?", opts: ["90°", "180°", "270°", "360°"], correct: [1], exp: "In jedem Dreieck gilt: α + β + γ = 180°." },
        { id: "TM_Q6", mod: 2, type: "sc", q: "Wie berechnet man den Flächeninhalt eines Dreiecks?", opts: ["A = g × h", "A = (g × h) / 2", "A = 2 × (g + h)", "A = g + h"], correct: [1], exp: "Flächeninhalt Dreieck: Grundseite mal Höhe geteilt durch 2." },
        { id: "TM_Q7", mod: 2, type: "sc", q: "Welcher Winkel heißt 'stumpfer Winkel'?", opts: ["Kleiner als 90°", "Genau 90°", "Zwischen 90° und 180°", "Genau 360°"], correct: [2], exp: "Spitz: <90°, Recht: 90°, Stumpf: 90°–180°, Gestreckt: 180°." },
        { id: "TM_Q8", mod: 1, type: "sc", q: "Wie rechnet man 0,125 als gekürzten Bruch?", opts: ["1/4", "1/5", "1/8", "1/12"], correct: [2], exp: "1/8 = 0,125 = 12,5 %." }
      ],
      flashcards: [
        { id: "TM_F1", mod: 1, q: "1/5 in Prozent?", a: "20 %" },
        { id: "TM_F2", mod: 2, q: "Flächeninhalt Rechteck?", a: "A = a × b" },
        { id: "TM_F3", mod: 2, q: "Umfang Quadrat?", a: "U = 4 × a" }
      ]
    },
    {
      id: "tpl_teen_englisch",
      builtin: true,
      ageGroup: "teen",
      badge: "Sekundarstufe I · Kl. 5–7",
      title: "Englisch Grundwortschatz & Verben",
      subtitle: "Unregelmäßige Verben & Zeiten (Kl. 5–7)",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Irregular Verbs" },
        { id: 2, name: "M2: Grammatik & Alltag" }
      ],
      mnemonics: [
        ["He, she, it – das 's' muss mit!", "Im Simple Present bekommt das Verb bei he/she/it ein -s."]
      ],
      questions: [
        { id: "TE_Q1", mod: 1, type: "sc", q: "Wie lautet das Simple Past von 'go'?", opts: ["goed", "went", "gone", "going"], correct: [1], exp: "go – went – gone." },
        { id: "TE_Q2", mod: 1, type: "sc", q: "Wie lauten die drei Formen von 'buy' (kaufen)?", opts: ["buy – bought – bought", "buy – buyed – buyed", "buy – brought – brought", "buy – beat – beaten"], correct: [0], exp: "buy – bought – bought (bring – brought – brought)." },
        { id: "TE_Q3", mod: 1, type: "sc", q: "Wie lautet das Simple Past von 'see'?", opts: ["seed", "seen", "saw", "sow"], correct: [2], exp: "see – saw – seen." },
        { id: "TE_Q4", mod: 2, type: "sc", q: "Welcher Satz im Simple Present ist richtig?", opts: ["She play football.", "She plays football.", "She playing football.", "She do plays football."], correct: [1], exp: "He, she, it — das 's' muss mit: She plays football." },
        { id: "TE_Q5", mod: 2, type: "sc", q: "Wann benutzt man 'much' statt 'many'?", opts: ["Bei zählbaren Dingen im Plural", "Bei unzählbaren Dingen (z. B. water, time, money)", "Immer in Fragen", "Nur in der Vergangenheit"], correct: [1], exp: "much = unzählbar (much water), many = zählbar (many apples)." },
        { id: "TE_Q6", mod: 1, type: "sc", q: "Wie lautet die 3. Form (Past Participle) von 'write'?", opts: ["wrote", "writed", "written", "writing"], correct: [2], exp: "write – wrote – written." },
        { id: "TE_Q7", mod: 2, type: "sc", q: "Was bedeutet das Wort 'although'?", opts: ["weil", "obwohl", "deshalb", "während"], correct: [1], exp: "although = obwohl." }
      ],
      flashcards: [
        { id: "TE_F1", mod: 1, q: "take – ? – ?", a: "take – took – taken" },
        { id: "TE_F2", mod: 1, q: "speak – ? – ?", a: "speak – spoke – spoken" },
        { id: "TE_F3", mod: 2, q: "because vs. although", a: "because = weil · although = obwohl" }
      ]
    },
    {
      id: "tpl_teen_biogeo",
      builtin: true,
      ageGroup: "teen",
      badge: "Sekundarstufe I · Kl. 5–7",
      title: "Biologie & Geografie Basis",
      subtitle: "Zelle, Fotosynthese, Deutschland & Europa",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Biologie · Zelle & Natur" },
        { id: 2, name: "M2: Geografie · Deutschland & Europa" }
      ],
      mnemonics: [
        ["Chloroplasten", "Nur Pflanzenzellen haben Chloroplasten (für die grüne Fotosynthese) und eine feste Zellwand."]
      ],
      questions: [
        { id: "TB_Q1", mod: 1, type: "sc", q: "Welches Gas geben grüne Pflanzen bei der Fotosynthese ab?", opts: ["Kohlenstoffdioxid", "Sauerstoff", "Stickstoff", "Methan"], correct: [1], exp: "Pflanzen nehmen CO2 + Wasser + Licht auf und erzeugen Traubenzucker und Sauerstoff." },
        { id: "TB_Q2", mod: 1, type: "sc", q: "Welche Struktur unterscheidet Pflanzenzellen von Tierzellen?", opts: ["Zellkern", "Zellplasma", "Zellwand und Chloroplasten", "Zellmembran"], correct: [2], exp: "Pflanzenzellen besitzen zusätzlich Zellwand, Chloroplasten und eine große Vakuole." },
        { id: "TB_Q3", mod: 2, type: "sc", q: "Wie viele Bundesländer hat Deutschland?", opts: ["12", "14", "16", "18"], correct: [2], exp: "Deutschland besteht aus 16 Bundesländern (davon 3 Stadtstaaten: Berlin, Hamburg, Bremen)." },
        { id: "TB_Q4", mod: 2, type: "sc", q: "Wie heißt die Landeshauptstadt von Baden-Württemberg?", opts: ["Karlsruhe", "Stuttgart", "Freiburg", "Mannheim"], correct: [1], exp: "Stuttgart ist die Landeshauptstadt von Baden-Württemberg." },
        { id: "TB_Q5", mod: 2, type: "sc", q: "Welcher Fluss ist der längste Fluss, der durch Deutschland fließt?", opts: ["Elbe", "Rhein", "Weser", "Neckar"], correct: [1], exp: "Der Rhein ist mit rund 1.233 km Gesamtlänge (davon ~865 km in DE) der längste Strom durch Deutschland." },
        { id: "TB_Q6", mod: 1, type: "sc", q: "Welches Organ pumpt das Blut durch den menschlichen Körper?", opts: ["Lunge", "Leber", "Herz", "Niere"], correct: [2], exp: "Das Herz ist ein Hohlmuskel und treibt den Lungen- und Körperkreislauf an." }
      ],
      flashcards: [
        { id: "TB_F1", mod: 2, q: "3 Stadtstaaten in Deutschland?", a: "Berlin, Hamburg, Bremen" },
        { id: "TB_F2", mod: 1, q: "Kraftwerke der Zelle?", a: "Mitochondrien" }
      ]
    },

    // ================= 3. JUGEND (14–17 J. · Kl. 8–12 & Ausbildung) =================
    {
      id: "tpl_youth_englisch_b2",
      builtin: true,
      ageGroup: "youth",
      badge: "Jugend · Kl. 8–12 / Ausbildung",
      title: "Englisch B1/B2 & Essays",
      subtitle: "Redemittel, Konnektoren & If-Clauses",
      examCount: 8, examMinutes: 12, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Essay Linking Words" },
        { id: 2, name: "M2: If-Clauses & Grammatik" }
      ],
      mnemonics: [
        ["If-Clause Regel", "Im If-Satz selbst steht im Standard-Englisch niemals 'will' oder 'would'."]
      ],
      questions: [
        { id: "YE_Q1", mod: 1, type: "sc", q: "Welcher Konnektor leitet im Essay einen starken Gegensatz ein?", opts: ["Furthermore", "However / Nevertheless", "Therefore", "In addition"], correct: [1], exp: "However / Nevertheless = Jedoch / Dennoch." },
        { id: "YE_Q2", mod: 2, type: "sc", q: "Welcher Satz ist ein korrekter If-Clause Typ 2 (unwahrscheinlich)?", opts: ["If I would have time, I help you.", "If I had more time, I would travel to Japan.", "If I have time, I would travel.", "If I had time, I will travel."], correct: [1], exp: "Typ 2: If + Simple Past, would + Infinitiv." },
        { id: "YE_Q3", mod: 1, type: "sc", q: "Was bedeutet 'consequently' in einer Argumentation?", opts: ["Gleichzeitig", "Folglich / Infolgedessen", "Im Gegensatz dazu", "Beispielsweise"], correct: [1], exp: "consequently = folglich / als Konsequenz." },
        { id: "YE_Q4", mod: 2, type: "sc", q: "Wann steht im Englischen das Present Perfect (have/has + 3. Form)?", opts: ["Bei abgeschlossenen Zeitangaben wie 'yesterday'", "Wenn ein Vorgang in der Vergangenheit begann und bis jetzt wirkt", "Nur in der Zukunft", "Nur im Passiv"], correct: [1], exp: "Signalwörter: since, for, already, yet, ever, never." },
        { id: "YE_Q5", mod: 1, type: "sc", q: "Wofür eignet sich 'To sum up' im Essay?", opts: ["Einleitung", "Schlussfolgerung / Fazit", "Gegenbeispiel", "Zitat"], correct: [1], exp: "To sum up / In conclusion leiten den Schlussteil ein." },
        { id: "YE_Q6", mod: 2, type: "sc", q: "Was ist der Unterschied zwischen 'since' und 'for'?", opts: ["Kein Unterschied", "since + Zeitpunkt (since 2022), for + Zeitdauer (for 3 years)", "for + Zeitpunkt, since + Dauer", "since nur im Plural"], correct: [1], exp: "since = seit einem Punkt, for = für eine Zeitspanne." }
      ],
      flashcards: [
        { id: "YE_F1", mod: 1, q: "On the one hand … ?", a: "On the other hand … (Einerseits … andererseits …)" },
        { id: "YE_F2", mod: 2, q: "If-Clause Typ 1 Formel?", a: "If + Simple Present, will + Infinitiv" }
      ]
    },
    {
      id: "tpl_youth_mint",
      builtin: true,
      ageGroup: "youth",
      badge: "Jugend · Kl. 8–12 / Ausbildung",
      title: "Physik & Chemie kompakt",
      subtitle: "Wichtige Formeln, Einheiten & Grundlagen",
      examCount: 8, examMinutes: 12, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Mechanik & Elektrizität" },
        { id: 2, name: "M2: Chemie & Periodensystem" }
      ],
      mnemonics: [
        ["URI-Dreieck", "Spannung U = Widerstand R × Stromstärke I (Volt = Ohm × Ampere)."]
      ],
      questions: [
        { id: "YM_Q1", mod: 1, type: "sc", q: "Wie lautet das Ohmsche Gesetz?", opts: ["U = R × I", "U = R / I", "I = U × R", "P = U / I"], correct: [0], exp: "U (Volt) = R (Ohm) × I (Ampere)." },
        { id: "YM_Q2", mod: 1, type: "sc", q: "Wie berechnet man elektrische Leistung P?", opts: ["P = U × I", "P = U / R", "P = m × v", "P = s / t"], correct: [0], exp: "Leistung in Watt: P = Spannung U × Stromstärke I." },
        { id: "YM_Q3", mod: 1, type: "sc", q: "Wie lautet die Formel für Durchschnittsgeschwindigkeit v?", opts: ["v = s × t", "v = s / t", "v = t / s", "v = F / m"], correct: [1], exp: "Strecke geteilt durch Zeit (z. B. m/s oder km/h)." },
        { id: "YM_Q4", mod: 2, type: "sc", q: "Welchen pH-Wert hat reines, neutrales Wasser bei 25 °C?", opts: ["pH 1", "pH 5", "pH 7", "pH 14"], correct: [2], exp: "pH < 7 = sauer, pH 7 = neutral, pH > 7 = alkalisch/basisch." },
        { id: "YM_Q5", mod: 2, type: "sc", q: "Wofür steht das Elementsymbol 'Na' im Periodensystem?", opts: ["Stickstoff", "Natrium", "Neon", "Nickel"], correct: [1], exp: "Na = Natrium (Stickstoff ist N, Neon Ne, Nickel Ni)." },
        { id: "YM_Q6", mod: 1, type: "sc", q: "Was ist die SI-Einheit der Kraft F?", opts: ["Joule (J)", "Watt (W)", "Newton (N)", "Pascal (Pa)"], correct: [2], exp: "Kraft F = m × a wird in Newton (N) gemessen." }
      ],
      flashcards: [
        { id: "YM_F1", mod: 1, q: "1 m/s in km/h?", a: "× 3,6 → 3,6 km/h" },
        { id: "YM_F2", mod: 2, q: "Chemische Formel von Wasser & CO2?", a: "H2O und CO2" }
      ]
    },
    {
      id: "tpl_youth_fuehrerschein",
      builtin: true,
      ageGroup: "youth",
      badge: "Jugend · Alltag & Mobilität",
      title: "Führerschein-Grundwissen & Alltag",
      subtitle: "Vorfahrt, Bremsweg-Faustformeln & Start-Finanzen",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Verkehr & Faustformeln" },
        { id: 2, name: "M2: Verträge & Start-Finanzen" }
      ],
      mnemonics: [
        ["Reaktionsweg", "(Geschwindigkeit ÷ 10) × 3 — bei 50 km/h sind das schon 15 Meter vor dem Bremsen!"],
        ["Anhalteweg", "Reaktionsweg + Bremsweg (bei Gefahrbremsung halbiert sich der Bremsweg)."]
      ],
      questions: [
        { id: "YF_Q1", mod: 1, type: "sc", q: "Wie lautet die Faustformel für den Reaktionsweg in Metern?", opts: ["(km/h ÷ 10) × 3", "(km/h ÷ 10) × (km/h ÷ 10)", "km/h × 2", "km/h ÷ 5"], correct: [0], exp: "Beispiel 50 km/h: (50 ÷ 10) × 3 = 15 m Reaktionsweg." },
        { id: "YF_Q2", mod: 1, type: "sc", q: "Wie lang ist der normale Bremsweg bei 50 km/h laut Faustformel?", opts: ["15 m", "25 m", "40 m", "50 m"], correct: [1], exp: "(50 ÷ 10) × (50 ÷ 10) = 5 × 5 = 25 m (Anhalteweg gesamt: 40 m)." },
        { id: "YF_Q3", mod: 1, type: "sc", q: "Wie gilt die Promillegrenze in der Probezeit und unter 21 Jahren in Deutschland?", opts: ["0,5 Promille", "0,3 Promille", "0,0 Promille (absolutes Alkoholverbot)", "0,2 Promille"], correct: [2], exp: "Für Fahranfänger in der Probezeit und alle unter 21 Jahren gilt strikt 0,0 Promille." },
        { id: "YF_Q4", mod: 2, type: "sc", q: "Was ist der Unterschied zwischen Brutto- und Nettogehalt?", opts: ["Netto ist immer höher als Brutto", "Vom Brutto werden Steuern & Sozialabgaben abgezogen → Netto landet auf dem Konto", "Brutto gilt nur für Minijobs", "Kein Unterschied"], correct: [1], exp: "Merksatz: Brutto = brutal viel (vor Abzügen), Netto = nett auf dem Konto." },
        { id: "YF_Q5", mod: 2, type: "sc", q: "Wie lange beträgt die gesetzliche Widerrufsfrist bei Online-Käufen in der Regel?", opts: ["3 Tage", "7 Tage", "14 Tage ab Erhalt der Ware", "6 Monate"], correct: [2], exp: "Bei Fernabsatzverträgen (Online-Shop) gelten in der Regel 14 Tage Widerrufsrecht." },
        { id: "YF_Q6", mod: 2, type: "sc", q: "Warum ist der Dispokredit auf dem Girokonto meist teuer?", opts: ["Er hat besonders hohe Sollzinsen im Vergleich zu Erspartem", "Er ist steuerpflichtig", "Er gilt nur im Ausland", "Er ist kostenlos"], correct: [0], exp: "Dispozinsen liegen oft über 10 % pro Jahr — ein kleiner Notgroschen spart dauerhaft Geld." }
      ],
      flashcards: [
        { id: "YF_F1", mod: 1, q: "Anhalteweg bei 100 km/h (normal)?", a: "30 m Reaktion + 100 m Bremse = 130 m" },
        { id: "YF_F2", mod: 2, q: "Wofür steht die 50-30-20-Regel?", a: "50 % Fixkosten · 30 % Freizeit/Wünsche · 20 % Sparen" }
      ]
    },

    // ================= 4. ERWACHSENE (18+ · Alltag, Erste Hilfe, Recht) =================
    {
      id: "tpl_adult_alltag",
      builtin: true,
      ageGroup: "adult",
      badge: "Erwachsene 18+",
      title: "Erste Hilfe, Alltag & Verträge",
      subtitle: "Familien-Wissen, Notfall-Schritte & Alltagsrecht kompakt",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Erste Hilfe & Familie" },
        { id: 2, name: "M2: Verträge, Garantie & Fristen" }
      ],
      mnemonics: [
        ["5 W-Fragen beim Notruf 112", "Wo? Was? Wie viele? Welche Verletzungen? Warten auf Rückfragen!"],
        ["Gewährleistung vs. Garantie", "Gewährleistung ist gesetzlich (2 Jahre beim Händler); Garantie ist freiwillig vom Hersteller."]
      ],
      questions: [
        { id: "AA_Q1", mod: 1, type: "sc", q: "Welche Herzdruckmassage-Frequenz gilt bei der Reanimation Erwachsener?", opts: ["60–80× pro Minute", "100–120× pro Minute (ca. 5–6 cm tief)", "150–180× pro Minute", "40× pro Minute"], correct: [1], exp: "100–120 Kompressionen pro Minute in der Mitte des Brustkorbs (z. B. Takt von 'Stayin' Alive')." },
        { id: "AA_Q2", mod: 1, type: "sc", q: "Wann bringt man eine bewusstlose Person in die stabile Seitenlage?", opts: ["Wenn sie keine Atmung hat", "Wenn sie bewusstlos ist, aber normal atmet", "Bei jedem leichten Schwindel", "Niemals"], correct: [1], exp: "Bewusstlos + normale Atmung → stabile Seitenlage. Keine normale Atmung → sofort 112 & Herzdruckmassage!" },
        { id: "AA_Q3", mod: 1, type: "sc", q: "Unter welcher bundesweiten Nummer erreicht man den ärztlichen Bereitschaftsdienst (kein akuter Lebensnotfall)?", opts: ["110", "112", "116 117", "11880"], correct: [2], exp: "116 117 = Ärztlicher Bereitschaftsdienst; 112 = akuter lebensbedrohlicher Notfall." },
        { id: "AA_Q4", mod: 2, type: "sc", q: "Wie lang ist die gesetzliche Gewährleistungsfrist beim Kauf neuer Waren vom Händler?", opts: ["6 Monate", "1 Jahr", "2 Jahre", "5 Jahre"], correct: [2], exp: "Gesetzliche Sachmängelhaftung (Gewährleistung): 2 Jahre ab Übergabe (12 Monate Beweislastumkehr)." },
        { id: "AA_Q5", mod: 2, type: "sc", q: "Wie lang darf die Kündigungsfrist nach Ablauf der Erstlaufzeit bei neuen Verbraucher-Abos (z. B. Mobilfunk/Fitness) maximal sein?", opts: ["12 Monate", "3 Monate", "1 Monat (monatlich kündbar)", "6 Monate"], correct: [2], exp: "Seit dem Gesetz für faire Verbraucherverträge sind verlängerte Laufzeitverträge monatlich kündbar." },
        { id: "AA_Q6", mod: 2, type: "sc", q: "Welche Unterlagen gehören für Handwerkerrechnungen (§ 35a EStG) steuerlich gesichert?", opts: ["Nur Barquittung", "Ordentliche Rechnung + unbare Überweisung (Kontoauszug)", "Nur ein Foto vom Gerät", "Keine"], correct: [1], exp: "Handwerkerleistungen sind nur mit Rechnung und unbarer Zahlung (Überweisung) steuerlich absetzbar." }
      ],
      flashcards: [
        { id: "AA_F1", mod: 1, q: "Giftnotruf / Akuter Notfall?", a: "Akut immer 112 · Bereitschaftsarzt 116 117" },
        { id: "AA_F2", mod: 2, q: "Unterschied Gewährleistung & Garantie?", a: "Gewährleistung = Gesetz (Händler) · Garantie = Freiwillig (Hersteller)" }
      ]
    },
    {
      id: "tpl_adult_englisch",
      builtin: true,
      ageGroup: "adult",
      badge: "Erwachsene 18+",
      title: "Englisch Alltag & Reise (A2–B2)",
      subtitle: "Hotel, Flughafen, Restaurant & Smalltalk",
      examCount: 8, examMinutes: 10, examGoalPct: 75,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Reise & Hotel" },
        { id: 2, name: "M2: Alltag & Beruf" }
      ],
      mnemonics: [
        ["Höflich bestellen", "'Could I have … please?' klingt im Englischen deutlich freundlicher als 'I want …'."]
      ],
      questions: [
        { id: "AE_Q1", mod: 1, type: "sc", q: "Wie fragt man im Restaurant höflich nach der Rechnung?", opts: ["Give me money.", "Could we have the bill, please?", "Where is the paper?", "Pay now."], correct: [1], exp: "'Could we have the bill/check, please?' ist höflich und überall gebräuchlich." },
        { id: "AE_Q2", mod: 1, type: "sc", q: "Was bedeutet 'boarding pass' am Flughafen?", opts: ["Kofferanhänger", "Bordkarte", "Reisepass", "Zollformular"], correct: [1], exp: "boarding pass = Bordkarte." },
        { id: "AE_Q3", mod: 2, type: "sc", q: "Was ist ein 'false friend' bei 'actually'?", opts: ["Es heißt 'aktuell'", "Es heißt 'eigentlich / tatsächlich' (nicht aktuell!)", "Es heißt 'sofort'", "Es heißt 'manchmal'"], correct: [1], exp: "actually = tatsächlich/eigentlich; 'aktuell' heißt 'currently'." },
        { id: "AE_Q4", mod: 2, type: "sc", q: "Was bedeutet 'to postpone a meeting'?", opts: ["Ein Treffen vorziehen", "Ein Treffen verschieben", "Ein Treffen starten", "Ein Treffen aufnehmen"], correct: [1], exp: "postpone = auf später verschieben." },
        { id: "AE_Q5", mod: 1, type: "sc", q: "Was bedeutet 'Is breakfast included?' im Hotel?", opts: ["Wann schließt das Restaurant?", "Ist das Frühstück im Preis inbegriffen?", "Gibt es WLAN?", "Wo ist der Aufzug?"], correct: [1], exp: "included = im Preis enthalten." }
      ],
      flashcards: [
        { id: "AE_F1", mod: 2, q: "eventually (False Friend!)", a: "schließlich / letztendlich (NICHT eventuell!)" },
        { id: "AE_F2", mod: 1, q: "luggage / baggage", a: "Gepäck" }
      ]
    },

    // ================= 5. GROSSELTERN (60+ · A+ Groß & ohne Zeitdruck) =================
    {
      id: "tpl_senior_gedaechtnis",
      builtin: true,
      ageGroup: "senior",
      badge: "Großeltern 60+ · Ohne Zeitdruck",
      title: "Gehirnjogging & Sprichwörter",
      subtitle: "Wortpaare, Merkspiele & Alltags-Wissen in großer Schrift",
      examCount: 5, examMinutes: 0, examGoalPct: 60,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Sprichwörter & Wortspiele" },
        { id: 2, name: "M2: Natur & Gartenwissen" }
      ],
      mnemonics: [
        ["Ohne Zeitdruck", "Jede Runde läuft entspannt im eigenen Tempo — Vorlesen ist jederzeit per Tipp verfügbar."]
      ],
      questions: [
        { id: "SG_Q1", mod: 1, type: "sc", q: "Wie geht das Sprichwort weiter: 'Morgenstund hat …'?", opts: ["… Gold im Mund.", "… Silber im Haus.", "… Zeit genug.", "… Sonne im Blick."], correct: [0], exp: "Morgenstund hat Gold im Mund." },
        { id: "SG_Q2", mod: 1, type: "sc", q: "Wie endet das Sprichwort: 'Wer rastet, …'?", opts: ["… der spart.", "… der rostet.", "… der schläft.", "… der gewinnt."], correct: [1], exp: "Wer rastet, der rostet — Bewegung für Körper und Kopf hält fit." },
        { id: "SG_Q3", mod: 1, type: "sc", q: "Welches Wort passt NICHT in diese Reihe: Apfel, Birne, Kirsche, Kartoffel?", opts: ["Apfel", "Birne", "Kirsche", "Kartoffel"], correct: [3], exp: "Die Kartoffel ist eine Knollenfrucht (Gemüse), die anderen sind Obstsorten." },
        { id: "SG_Q4", mod: 2, type: "sc", q: "Wann sind die sogenannten 'Eisheiligen' im Gartenjahr?", opts: ["Anfang April", "Mitte Mai (ca. 11.–15. Mai)", "Ende Juni", "Anfang März"], correct: [1], exp: "Nach den Eisheiligen (Mitte Mai) gilt die Frostgefahr für empfindliche Balkonpflanzen meist als vorbei." },
        { id: "SG_Q5", mod: 2, type: "sc", q: "Welches Küchenkraut wird traditionell oft bei Magenbeschwerden als Tee genutzt?", opts: ["Kamille & Fenchel", "Paprikapulver", "Muskat", "Pfeffer"], correct: [0], exp: "Kamillen- und Fencheltee sind klassische, milde Hausmittel." },
        { id: "SG_Q6", mod: 1, type: "sc", q: "Welche Zahl setzt die Reihe logisch fort: 2, 4, 8, 16, … ?", opts: ["20", "24", "32", "30"], correct: [2], exp: "Jede Zahl wird verdoppelt: 16 × 2 = 32." }
      ],
      flashcards: [
        { id: "SG_F1", mod: 1, q: "Aller Anfang ist …", a: "… schwer." },
        { id: "SG_F2", mod: 2, q: "Wann gießt man den Garten im Hochsommer am besten?", a: "Früh morgens (wenig Verdunstung, kühler Boden)." }
      ]
    },
    {
      id: "tpl_senior_sicherheit",
      builtin: true,
      ageGroup: "senior",
      badge: "Großeltern 60+ · Sicherheit",
      title: "Smartphone & Schutz vor Betrug",
      subtitle: "Enkeltrick, Phishing-SMS & sichere Passwörter erkennen",
      examCount: 5, examMinutes: 0, examGoalPct: 60,
      hasDynamics: false, hasCalcs: false, defaultPdfOffset: 0,
      modules: [
        { id: 1, name: "M1: Enkeltrick & Schockanrufe" },
        { id: 2, name: "M2: SMS & WhatsApp-Betrug" }
      ],
      mnemonics: [
        ["Goldene Sicherheitsregel", "Bei Geld- oder Notfall-Nachrichten von unbekannter Nummer IMMER erst auf der alten, bekannten Nummer zurückrufen!"]
      ],
      questions: [
        { id: "SS_Q1", mod: 2, type: "sc", q: "Eine unbekannte Nummer schreibt per WhatsApp: 'Hallo Mama/Oma, mein Handy ist kaputt, das ist meine neue Nummer — kannst du kurz Geld überweisen?' Was tust du?", opts: ["Sofort überweisen", "Auf keinen Fall zahlen — stattdessen die alte, gespeicherte Nummer anrufen", "Kontodaten per Chat senden", "Auf einen Link tippen"], correct: [1], exp: "Das ist der klassische WhatsApp-Enkeltrick. Immer über die bisher bekannte Nummer oder persönlich rückfragen!" },
        { id: "SS_Q2", mod: 1, type: "sc", q: "Fragt die echte Polizei oder eine Bank am Telefon jemals nach Bargeld, Schmuck oder Ihrer PIN?", opts: ["Ja, manchmal bei Kaution", "Niemals — das ist immer ein Betrugsversuch", "Nur am Wochenende", "Wenn man einen Ausweis zeigt"], correct: [1], exp: "Echte Polizei, Gerichte und Banken fordern niemals Bargeld, Wertsachen oder PINs am Telefon. Sofort auflegen!" },
        { id: "SS_Q3", mod: 2, type: "sc", q: "Du bekommst eine SMS: 'Ihr Paket hängt fest, klicken Sie sofort auf diesen Link und geben Sie Ihre Bankkarte ein.' Was ist richtig?", opts: ["Link anklicken und Daten eingeben", "Nachricht ignorieren und löschen", "Weiterleiten", "Zurückrufen"], correct: [1], exp: "Das ist eine Phishing-SMS. Seriöse Paketdienste fragen per SMS niemals nach Bankdaten." },
        { id: "SS_Q4", mod: 1, type: "sc", q: "Wenn sich ein Link in RE:MK im Browser öffnet (z. B. Foto-Album), wie kommst du sicher zu RE:MK zurück?", opts: ["Handy neu starten", "Einfach die Zurück-Taste tippen oder RE:MK wieder öffnen", "App neu installieren", "WLAN ausschalten"], correct: [1], exp: "Deine Daten bleiben sicher gespeichert — einfach auf Zurück tippen." },
        { id: "SS_Q5", mod: 1, type: "sc", q: "Was macht ein gutes Passwort sicher?", opts: ["123456 oder Geburtsdatum", "Ein leicht merkbarer Satz mit Buchstaben, Zahl & Sonderzeichen", "Der eigene Vorname", "Immer überall dasselbe Wort"], correct: [1], exp: "Länge schlägt Kompliziertheit — z. B. ein eigener Merksatz, den man nirgends sonst benutzt." }
      ],
      flashcards: [
        { id: "SS_F1", mod: 1, q: "Regel bei Schockanruf?", a: "Ruhe bewahren, sofort auflegen, Familie unter bekannter Nummer anrufen." },
        { id: "SS_F2", mod: 2, q: "Verdächtige Bank-SMS?", a: "Niemals auf den Link tippen — immer direkt die eigene Bank anrufen." }
      ]
    }
  ];

  AGE_COURSES.forEach(function (c) {
    if (!window.REMK_BUILTIN_COURSES.some(function (x) { return x && x.id === c.id; })) {
      window.REMK_BUILTIN_COURSES.push(c);
    }
  });
  window.REMK_AGE_COURSES_V431 = AGE_COURSES;
})();
