/* RE:MK 360° v41.6 Lossless DB Bundle: Uebungen + Athletik + Mobility (13 files) */

/* ===== SOURCE: uebungen_teil4.js ===== */
// ============================================================================
// RE:MK TRAININGS-DATENBANK - MODUL TEIL 4 (GELENKSCHUTZ, RÜCKBILDUNG, SENIOREN, KINDER & ATHLETIK)
// ============================================================================

if (typeof exerciseDB === 'undefined') {
  window.exerciseDB = [];
}

const uebungenTeil4 = [
  // --- 1. SCHULTER-SCHONENDE DRUCK- & PREHAB-ÜBUNGEN ---
  {
    id: "ex_t4_sh1",
    name: "Landmine Press (Schräges einarmiges Drücken – Schulterschonend)",
    mechanic: "push_vert",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft", "athletik"],
    link: "Landmine Press Ausführung"
  },
  {
    id: "ex_t4_sh2",
    name: "Kurzhantel Floor Press im Neutralgriff (Schulter- & Gelenkschonend)",
    mechanic: "push_horiz",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft"],
    link: "Dumbbell Floor Press Neutral Grip"
  },
  {
    id: "ex_t4_sh3",
    name: " Liegestütze erhöht an Bank / Wand (Gelenkschonend & Rückbildung)",
    mechanic: "push_horiz",
    equip: ["gym", "homegym", "bodyweight"],
    goal: ["muskelaufbau", "athletik"],
    link: "Incline Push Up Ausführung"
  },
  {
    id: "ex_t4_sh4",
    name: "Schulter-Außenrotation am Kabelzug / Miniband (Rotatorenmanschette)",
    mechanic: "push_iso",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "athletik"],
    link: "External Shoulder Rotation Cable Band"
  },
  {
    id: "ex_t4_sh5",
    name: "Scapula Push-Ups (Serratus-Aktivierung & Schulterblatt-Stabilität)",
    mechanic: "push_vert",
    equip: ["bodyweight", "homegym"],
    goal: ["athletik", "muskelaufbau"],
    link: "Scapular Push Up Ausführung"
  },

  // --- 2. KNIE-SCHONENDE & HÜFTDOMINANTE BEIN-ÜBUNGEN ---
  {
    id: "ex_t4_kn1",
    name: "Box Squats auf Bank/Box (Vertikales Schienbein – Knieschonend)",
    mechanic: "leg_squat",
    equip: ["gym", "homegym", "bodyweight"],
    goal: ["muskelaufbau", "kraft", "athletik"],
    link: "Box Squat richtige Ausführung"
  },
  {
    id: "ex_t4_kn2",
    name: "Chair Squats / Kontrolliertes Aufstehen vom Stuhl (Senioren & Reha)",
    mechanic: "leg_squat",
    equip: ["bodyweight", "homegym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Sit to Stand Chair Squat Exercise"
  },
  {
    id: "ex_t4_kn3",
    name: "Spanish Squats mit Widerstandsband (Patellasehnen-Schutz & Quadrizeps)",
    mechanic: "leg_press",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Spanish Squat Patellar Tendon"
  },
  {
    id: "ex_t4_kn4",
    name: "Rückwärts-Ausfallschritte mit Stütze (Reverse Lunge – Knieschonend)",
    mechanic: "leg_uni",
    equip: ["gym", "homegym", "bodyweight"],
    goal: ["muskelaufbau", "athletik"],
    link: "Reverse Lunge Knee Friendly"
  },
  {
    id: "ex_t4_kn5",
    name: "Step-Ups auf niedrige Box / Stufe (Gleichgewicht & Sturzprophylaxe)",
    mechanic: "leg_uni",
    equip: ["gym", "homegym", "bodyweight"],
    goal: ["muskelaufbau", "athletik"],
    link: "Low Box Step Up Balance"
  },
  {
    id: "ex_t4_kn6",
    name: "Glute Bridge March (Wechselseitiges Beinheben in Brücke – Beckenbodenschonend)",
    mechanic: "pull_hinge",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Glute Bridge March Postpartum"
  },
  {
    id: "ex_t4_kn7",
    name: "Sliding Leg Curls auf dem Boden (Handtuch-Beinbeuger für Hamstrings)",
    mechanic: "leg_curl",
    equip: ["bodyweight", "homegym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Sliding Hamstring Curl Towel"
  },

  // --- 3. RÜCKEN-SCHONENDE ZUG- & HINGE-ÜBUNGEN (0 AXIALE STAUCHUNG) ---
  {
    id: "ex_t4_bk1",
    name: "Brustgestütztes Kurzhantel-Rudern auf Schrägbank (Rücken-schonend)",
    mechanic: "pull_horiz",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft"],
    link: "Chest Supported Dumbbell Row"
  },
  {
    id: "ex_t4_bk2",
    name: "Hip Thrusts (Langhantel oder Kurzhantel – Maximale Gesäßkraft ohne Rückenlast)",
    mechanic: "pull_hinge",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft", "athletik"],
    link: "Barbell Dumbbell Hip Thrust Ausführung"
  },
  {
    id: "ex_t4_bk3",
    name: "Einarmiges Rudern mit Handstütze auf Bank (Wirbelsäulen-entlastend)",
    mechanic: "pull_horiz",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft"],
    link: "One Arm Dumbbell Row Bench Support"
  },
  {
    id: "ex_t4_bk4",
    name: "Y-T-W Heben in Bauchlage (Oberer Rücken & Haltung ohne Zusatzlast)",
    mechanic: "pull_vert",
    equip: ["bodyweight", "homegym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Prone YTW Exercise Posture"
  },
  {
    id: "ex_t4_bk5",
    name: "Bizeps-Curls mit dem Handtuch / Rucksack (Zuhause & Gelenkschonend)",
    mechanic: "pull_iso",
    equip: ["bodyweight", "homegym"],
    goal: ["muskelaufbau"],
    link: "Backpack Bicep Curl Home Workout"
  },

  // --- 4. POSTPARTUM / RÜCKBILDUNG, CORE-REHA & SENIOREN-STABILITÄT ---
  {
    id: "ex_t4_pp1",
    name: "Dead Bugs (Kontrolliertes Käfer-Strecken – Diastase- & Beckenbodensicher)",
    mechanic: "core_flex",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Dead Bug Core Exercise Postpartum"
  },
  {
    id: "ex_t4_pp2",
    name: "Bird-Dog (Vierfüßler-Diagonalstrecken für tiefe Rücken- & Rumpfmuskulatur)",
    mechanic: "core_iso",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Bird Dog Exercise McGill Big 3"
  },
  {
    id: "ex_t4_pp3",
    name: "Pallof Press am Kabel oder Band (Anti-Rotation für Rumpf & Wirbelsäule)",
    mechanic: "core_rot",
    equip: ["gym", "homegym"],
    goal: ["muskelaufbau", "kraft", "athletik"],
    link: "Pallof Press Anti Rotation Core"
  },
  {
    id: "ex_t4_pp4",
    name: "Side-Plank auf den Knien (Sanfte seitliche Rumpfstabilität & Rückbildung)",
    mechanic: "core_iso",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Modified Side Plank Knees"
  },
  {
    id: "ex_t4_pp5",
    name: "Farmer's Walk (Aufrechtes Tragen für Griffkraft, Core & Sturzprophylaxe)",
    mechanic: "core_iso",
    equip: ["gym", "homegym"],
    goal: ["kraft", "athletik", "muskelaufbau"],
    link: "Farmers Walk Carry Technique"
  },

  // --- 5. KINDER-, JUGEND- & VEREINSSPORT-ATHLETIK (MOTORIK & EXPLOSIVITÄT) ---
  {
    id: "ex_t4_kd1",
    name: "Bear Crawl (Bärengang für Ganzkörper-Koordination & Schulterstabilität)",
    mechanic: "core_iso",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["athletik", "muskelaufbau"],
    link: "Bear Crawl Exercise Technique"
  },
  {
    id: "ex_t4_kd2",
    name: "Copenhagen Adductor Hold (Kurzer Hebel – Kreuzband- & Leistenschutz Fußball)",
    mechanic: "leg_uni",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["athletik", "kraft"],
    link: "Copenhagen Plank Short Lever Adductor"
  },
  {
    id: "ex_t4_kd3",
    name: "Einbeiniges Wadenheben an der Stufe (Achillessehnen-Kraft & Sprungfeder)",
    mechanic: "leg_calf",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["muskelaufbau", "athletik"],
    link: "Single Leg Calf Raise Step"
  },
  {
    id: "ex_t4_kd4",
    name: "Rotations-Ausfallschritt mit gestreckten Armen (Thorakale Mobilität & Core)",
    mechanic: "core_rot",
    equip: ["bodyweight", "homegym", "gym"],
    goal: ["athletik", "muskelaufbau"],
    link: "Lunge with Thoracic Rotation"
  },
  // --- RE:MK v39.4: 22 REINE 0-GERÄTE ZUHAUSE-ÜBUNGEN (RÜCKEN, HAMSTRINGS, SCHULTER) ---
  { id: "ex_home_pv1", name: "Boden-Lat-Zug (Floor Sliding Lat-Pull auf Handtuch in Bauchlage)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Floor Sliding Lat Pulldown Bodyweight" },
  { id: "ex_home_pv2", name: "Superman Lat-Pull mit Schulterblatt-Depression (3s Peak-Hold)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Superman Lat Pulldown Bodyweight" },
  { id: "ex_home_pv3", name: "Swimmer Lat-Sweeps in Bauchlage (Volle Lat-Kontraktion ohne Geräte)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Prone Swimmer Exercise Back" },
  { id: "ex_home_pv4", name: "Wand-Engel mit Unterarm-Druck (Wall Slides mit Lat-Spannung)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Wall Slides Scapula Control" },
  { id: "ex_home_pv5", name: "Bauchlage W-Züge (Prone W-Pulls mit 2s Schulterblatt-Squeeze)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Prone W Pulls Back Exercise" },
  { id: "ex_home_pv6", name: "Isometrischer Türrahmen-Lat-Zug (Einarmiger Eigenwiderstand – 0 Geräte)", mechanic: "pull_vert", equip: ["bodyweight"], goal: ["kraft", "muskelaufbau"], link: "Doorframe Isometric Lat Pull" },
  { id: "ex_home_ph1", name: "Bettlaken- / Handtuch-Rudern an der geschlossenen Tür (Bodyweight Row)", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Bedsheet Door Row Bodyweight" },
  { id: "ex_home_ph2", name: "Einarmiges Handtuch-Rudern im Ausfallschritt an der Tür", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["muskelaufbau", "kraft"], link: "Single Arm Door Towel Row" },
  { id: "ex_home_ph3", name: "Einarmiges Boden-Ellbogen-Rudern in Rückenlage (Single-Arm Supine Row)", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Supine Floor Elbow Row" },
  { id: "ex_home_ph4", name: "Prone Snow-Angel Rows mit Handflächen-Rotation (Oberer Rücken & Trapez)", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Reverse Snow Angels Back" },
  { id: "ex_home_ph5", name: "Vierfüßler-Scapula-Push-Ups & Retraktions-Zug (Rhomboiden & Serratus)", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Scapula Push Ups Protraction Retraction" },
  { id: "ex_home_ph6", name: "Tischkanten-Rudern mit gebeugten Beinen (Einsteiger-Rücken-Zug Zuhause)", mechanic: "pull_horiz", equip: ["bodyweight"], goal: ["muskelaufbau", "kraft"], link: "Table Row Bodyweight Beginner" },
  { id: "ex_home_pi1", name: "Bauchlage Reverse-Flys mit Daumen-hoch-Rotation (Hintere Schulter)", mechanic: "pull_iso", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Prone Reverse Fly Bodyweight" },
  { id: "ex_home_pi2", name: "Isometrische Handtuch-Bizeps-Curls gegen eigenen Bein-Widerstand", mechanic: "pull_iso", equip: ["bodyweight"], goal: ["muskelaufbau", "kraft"], link: "Towel Leg Bicep Curl Bodyweight" },
  { id: "ex_home_pi3", name: "Seitenlage Schulter-Außenrotation mit Eigenwiderstand (Rotatoren-Prehab)", mechanic: "pull_iso", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Side Lying External Rotation Bodyweight" },
  { id: "ex_home_pi4", name: "Prone Blackburns (4-Positionen Schulterblatt- & Haltungstraining)", mechanic: "pull_iso", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Prone Blackburns Shoulder Exercise" },
  { id: "ex_home_lc1", name: "Beidbeinige Handtuch-Beinbeuger in der Hüftbrücke (Floor Slider Curl)", mechanic: "leg_curl", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Towel Hamstring Curl Floor" },
  { id: "ex_home_lc2", name: "Exzentrische Fersen-Walkouts in der Brücke (Langsames Herauslaufen)", mechanic: "leg_curl", equip: ["bodyweight"], goal: ["muskelaufbau", "kraft"], link: "Hamstring Bridge Walkouts" },
  { id: "ex_home_lc3", name: "Erhöhte Fersen-Brücke auf Sofa- oder Stuhlkante (Einbeinig / Beidbeinig)", mechanic: "leg_curl", equip: ["bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Elevated Heel Glute Hamstring Bridge" },
  { id: "ex_home_sh1", name: "Pike Shoulder Taps (Schulter-Tipps im hohen Stütz – Delta & Core)", mechanic: "push_vert", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Pike Shoulder Taps Bodyweight" },
  { id: "ex_home_sh2", name: "Dive-Bomber / Hindu Push-Ups (Dynamische Schulter- & Brust-Welle)", mechanic: "push_vert", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Dive Bomber Push Ups" },
  { id: "ex_home_sh3", name: "Pseudo-Planche Push-Ups mit Vorlage (Vordere Schulter & Brust)", mechanic: "push_vert", equip: ["bodyweight"], goal: ["kraft", "muskelaufbau"], link: "Pseudo Planche Push Ups" }
];


exerciseDB.push(...uebungenTeil4);
;

/* ===== SOURCE: athletik_verein.js ===== */
// ============================================================================
// RE:MK VEREINS- & TRAINER-MODUL: ATHLETIK & TEAM-ZIRKELTRAINING (athletik_verein.js)
// Exklusiv freigeschaltet für TSV- / Vereins- & Trainer-Lizenzen
// Sportwissenschaftlich & umgebungsspezifisch (Sportplatz, Sporthalle, Schwimmhalle, Kraftraum)
// ============================================================================

window.athletikDrillsDB = {
  // 1. UMGEBUNGS- & SPORTART-SPEZIFISCHES RAMP & MOVEMENT PREP (10 MIN.)
  movementPrepByEnv: {
    schwimmhalle: [
      "<strong>1. Dryland Raise am Beckenrand (3 Min. – Kein Laufen auf nassen Fliesen!):</strong> 60 Sek. beidarmiges Armkreisen (vorwärts/rückwärts/gegenläufig), 15x tiefe Kniebeugen am Platz & 30 Sek. lockeres Fußgelenks-Federn auf der Matte.",
      "<strong>2. Brustwirbelsäulen-, Schulter- & Fußgelenks-Mobilität (4 Min.):</strong> 15x <i>Miniband Pull-Aparts & Dislocates</i> (für schmerzfreie Überkopf-Streckung), 10x <i>Streamline-Hocke an der Wand</i> (Rücken, Hinterkopf & Handrücken flach an die Wand pressen) und 60 Sek. <i>Plantarflexions-Stretch im Fersensitz</i> (maximale Beweglichkeit für den Delfin- und Kraul-Beinschlag!).",
      "<strong>3. Scapula- & Core-Aktivierung vor dem Wassereinstieg (3 Min.):</strong> 12x <i>Scapula Push-Ups</i> (Serratus-Kontrolle gegen Schwimmer-Schulter) + 2x 20 Sek. <i>Streamline Hollow-Body Hold</i> in Rückenlage (maximale Wasserlage-Spannung)."
    ],
    kraftraum: [
      "<strong>1. Ergometer / Seil / Jumping Jacks (3 Min.):</strong> Körperkerntemperatur steigern am Ruderergometer, AirBike oder durch Seilspringen.",
      "<strong>2. Dynamische Gelenk-Kontrolle (4 Min.):</strong> 8x <i>World's Greatest Stretch</i> pro Seite, 12x <i>Cossack Squats</i> (Hüftöffnung), 15x <i>Band Pull-Aparts</i> & 10x <i>Glute Bridges</i> mit 2 Sek. Spitzenkontraktion.",
      "<strong>3. ZNS-Potenzierung am Platz (3 Min.):</strong> 2x 5 <i>Countermovement Squat Jumps</i> mit Fokus auf steife Fußgelenke und butterweiche, achsenstabile Landung."
    ]
  },

  movementPrep: {
    sprint_stopgo: [
      "<strong>1. Raise & Lauf-ABC (3 Min.):</strong> Lockeres Einlaufen über 20m (Vorwärts, Seitgalopp, Carioca-Überkreuzlauf, Rückwärtslaufen zum Öffnen der Hüfte).",
      "<strong>2. Activate & Mobilize (4 Min.):</strong> 8x <i>World's Greatest Stretch</i> im Gehen, 10x <i>Walking Lunges mit Rumpfrotation</i>, 10x <i>Frankenstein-Walks</i> (dynamischer Hamstring-Stretch) & 15x <i>Monster-Walks mit Miniband</i> (Gluteus Medius Aktivierung für Knie-Achsenstabilität).",
      "<strong>3. Neurales Priming & Potentiate (3 Min.):</strong> 2x 15m <i>Pogo-Jumps</i> (steifes Sprunggelenk), 2x 10m <i>A-Skips</i> und 2 submaximale Steigerungsläufe über 20m (70% -> 90% Tempo) mit Fokus auf aktives Abbremsen."
    ],
    rotation_throw: [
      "<strong>1. Raise & Fußarbeit (3 Min.):</strong> 2 Min. Sidesteps, Split-Steps auf akustisches Trainer-Signal & lockeres Armkreisen.",
      "<strong>2. Schulter- & BWS-Mobilität (4 Min.):</strong> 15x <i>Miniband Pull-Aparts</i>, 12x <i>Y-T-W-A Schulterblatt-Kontrolle</i>, 10x <i>Thorakale Windmühle</i> im Ausfallschritt & 15x <i>Wurfschulter-Außenrotation</i>.",
      "<strong>3. Potentiate (3 Min.):</strong> 5x <i>Plyometrische Liegestütze (oder Wand-Abdrücke)</i> + 3x 5m Explosiv-Antritte aus dem Split-Step."
    ],
    combat: [
      "<strong>1. Raise & Footwork (3 Min.):</strong> Lockeres Schattenboxen / Beinarbeit, Seilspringen oder Sprawls im lockeren Rhythmus.",
      "<strong>2. Gelenk- & Nacken-Aktivierung (4 Min.):</strong> 60 Sek. <i>4-Wege Nacken-Isometrie</i>, 10x <i>Cossack Squats</i> (tiefe Seitwärtsbeuge für Hüftmobilität), 10x <i>Hindu Push-Ups</i>.",
      "<strong>3. Potentiate (3 Min.):</strong> 5x <i>Explosive Medizinball-Brustpässe</i> oder 3x 5 Sekunden maximale Schlag-/Tritt-Schnelligkeits-Salven."
    ],
    endurance: [
      "<strong>1. Raise (3 Min.):</strong> Lockeres Einlaufen mit steigender Schrittfrequenz (Cadence-Fokus).",
      "<strong>2. Hüft- & Fußgelenk-Mobilisation (4 Min.):</strong> 10x <i>Beinpendel vor/zurück & seitlich</i>, 12x <i>Waden-Pumps im Stütz</i>, 10x <i>Ausfallschritt mit Hüftbeuger-Stretch</i>.",
      "<strong>3. Lauf-Ökonomie Priming (3 Min.):</strong> 3x 30m <i>Technik-Steigerungsläufe</i> mit Fokus auf aufrechte Beckenposition."
    ],
    swim_water: [
      "<strong>1. Dryland Raise am Beckenrand (3 Min. – Kein Laufen auf nassen Fliesen!):</strong> 60 Sek. beidarmiges Armkreisen (vorwärts/rückwärts/gegenläufig), 15x tiefe Kniebeugen am Platz & 30 Sek. Fußgelenks-Federn.",
      "<strong>2. Streamline-, Schulter- & Sprunggelenks-Mobilität (4 Min.):</strong> 15x <i>Miniband Pull-Aparts & Schulter-Außenrotation</i>, 10x <i>Streamline Wall-Slides</i> (Überkopf-Streckung ohne Hohlkreuz) & 60 Sek. <i>Sprunggelenks-Plantarflexion im Fersensitz</i>.",
      "<strong>3. Neuromuskuläres Wasser-Priming (3 Min.):</strong> 10x <i>Scapula Push-Ups</i> + 2x 20 Sek. <i>Streamline Hollow-Body Hold</i> + 3 explosive <i>Startblock-Streckjumps am Ort</i>."
    ]
  },

  // 2. SPEED, AGILITY, DECELERATION & PLYOMETRIE (ZNS FRISCH - 15 MIN.)
  speedAgility: [
    // --- PLATZ & SPORTHALLE DRILLS ---
    {
      id: "sa_01",
      name: "10m Antritt + Hartes Deceleration-Stopp-Signal (Kreuzband-Prävention)",
      clusters: ["sprint_stopgo", "rotation_throw", "fitness"],
      env: ["platz", "halle"],
      season: ["pre", "in", "off"],
      prescription: "4–5 Durchgänge | 90 Sek. volle ZNS-Pause",
      coachingCue: "Maximaler Vorwärtstrieb auf den ersten 3 Schritten – beim Hütchen oder Pfiff in 2–3 kurzen Bremsschritten mit tiefem Körperschwerpunkt (Knie über Fußspitze, kein X-Bein!) einfrieren."
    },
    {
      id: "sa_02",
      name: "5-10-5 Pro-Agility Shuttle (Richtungswechsel & Fußkanten-Druck)",
      clusters: ["sprint_stopgo", "rotation_throw"],
      env: ["platz", "halle"],
      season: ["pre", "in"],
      prescription: "4 Durchgänge (2x Start links, 2x Start rechts) | 90 Sek. Pause",
      coachingCue: "Vor dem Hütchen Körperschwerpunkt absenken, über das äußere Bein kraftvoll abdrücken und sofort wieder beschleunigen."
    },
    {
      id: "sa_03",
      name: "Curved Sprint / Bogenläufe auf Kommando (Spielnahe Beschleunigung)",
      clusters: ["sprint_stopgo"],
      env: ["platz"],
      season: ["pre", "in"],
      prescription: "4–6 Sprints à 20m (links/rechts gebogen) | 90 Sek. Gehpause",
      coachingCue: "Schult die asymmetrische Knöchel- und Hüftbelastung wie beim Überlaufen eines Gegenspielers im vollen Tempo."
    },
    {
      id: "sa_04",
      name: "Einbeinige Skater-Jumps (Lateral Bounds) mit 2-Sekunden-Stick-Landing",
      clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness", "endurance"],
      env: ["platz", "halle", "kraftraum"],
      season: ["pre", "in", "off"],
      prescription: "3 Sätze × 5 Sprünge pro Seite | 60 Sek. Pause",
      coachingCue: "Kraftvoller seitlicher Abdruck, butterweiche Landung auf einem Bein – Knie, Hüfte und Fußspitze zeigen exakt in eine Linie! 2 Sekunden stabil einfrieren."
    },
    {
      id: "sa_05",
      name: "Koordinationsleiter: High-Frequency Icky-Shuffle + 10m Explosiv-Antritt",
      clusters: ["sprint_stopgo", "rotation_throw", "combat"],
      env: ["platz", "halle"],
      season: ["pre", "in"],
      prescription: "4 Durchgänge | 60 Sek. Pause",
      coachingCue: "Minimaler Bodenkontakt in der Leiter (Fußballen!), Oberkörper ruhig, nach der letzten Sprosse sofortiger Übergang in den 10m Maximalsprint."
    },
    {
      id: "sa_06",
      name: "Medizinball Rotational Scoop Toss (Explosive Hüft-Rumpf-Schleuder)",
      clusters: ["rotation_throw", "combat", "sprint_stopgo", "fitness"],
      env: ["platz", "halle", "kraftraum"],
      season: ["pre", "in"],
      prescription: "3 Sätze × 5 Würfe pro Seite (Partner oder Wand) | 75 Sek. Pause",
      coachingCue: "Die Kraft kommt aus der hinteren Hüfte (Eindrehen wie beim Schlag/Wurf/Schuss) und wird über den gespannten Rumpf in die Arme übertragen."
    },
    {
      id: "sa_07",
      name: "Box Jumps / Kasten-Aufsprünge mit Fokus auf leise Landung",
      clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness", "endurance"],
      env: ["halle", "kraftraum"],
      season: ["pre", "in", "off"],
      prescription: "4 Sätze × 4–5 Wiederholungen | 90 Sek. Pause",
      coachingCue: "Explosiver Armschwung nach oben, leise wie eine Katze auf dem Kasten landen, komplett aufrichten und kontrolliert absteigen (nicht herunterspringen!)."
    },
    {
      id: "sa_08",
      name: "Reaktive Linien-Sprints auf visuelles/akustisches Trainer-Kommando",
      clusters: ["rotation_throw", "combat", "sprint_stopgo"],
      env: ["platz", "halle"],
      season: ["in", "pre"],
      prescription: "4 Durchgänge à 8–10 Sekunden Maximal-Reaktion | 75 Sek. Pause",
      coachingCue: "Aus der tiefen Athletik-Position (Ready-Stance) sofortige Wahrnehmung + explosiver erster Schritt."
    },
    {
      id: "sa_09",
      name: "Standweitsprung-Serie (Broad Jumps) mit aktivem Rückschwung",
      clusters: ["sprint_stopgo", "combat", "fitness", "endurance"],
      env: ["platz", "halle", "kraftraum"],
      season: ["pre", "in", "off"],
      prescription: "4 Sätze × 4 Einzel-Sprünge | 75 Sek. Pause",
      coachingCue: "Maximale horizontale Hüftstreckung (Triple Extension aus Hüfte, Knie und Sprunggelenk) und sichere Landung im tiefen Athletik-Stand."
    },

    // --- SCHWIMMHALLE / BECKENRAND & WASSER SPEZIAL-DRILLS (STARTBLOCK, WENDE & BREAKOUT) ---
    {
      id: "sa_sw_01",
      name: "Startblock-Reaktions-Starts + 15m Maximaler Unterwasser-Breakout",
      clusters: ["swim_water", "endurance"],
      env: ["schwimmhalle"],
      season: ["pre", "in"],
      prescription: "5–6 Starts auf Pfiff | 90 Sek. volle ZNS-Erholung",
      coachingCue: "Maximale Explosivität beim Abdrücken vom Startblock (Hüftstreckung!), strömungsgünstiges Eintauchen durch ein kleines Loch, 6–8 kraftvolle Unterwasser-Delfinkicks in perfekter Streamline-Spannung und explosiver Übergang in die ersten 4 Schwimmzüge."
    },
    {
      id: "sa_sw_02",
      name: "Dryland Streamline Squat Jumps auf der Matte (Startsprung-& Wende-Kraft)",
      clusters: ["swim_water", "endurance", "fitness"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      season: ["pre", "in", "off"],
      prescription: "4 Sätze × 5 explosive Strecksprünge am Ort | 60 Sek. Pause",
      coachingCue: "Auf einer rutschfesten Matte: Tiefe Hocke (wie bei der Kipp-/Rollwende an der Beckenwand), Arme bereits vor dem Absprung in Streamline-Position hinter den Ohren verriegeln und vertikal nach oben explodieren."
    },
    {
      id: "sa_sw_03",
      name: "High-Speed Rollwenden- & Wandabstoß-Drill (Turn & Push-Off Power)",
      clusters: ["swim_water", "endurance"],
      env: ["schwimmhalle"],
      season: ["pre", "in", "off"],
      prescription: "6 Durchgänge (Anschwimmen aus 10m -> Wende -> Gleiten bis 10m-Marke) | 60 Sek. Pause",
      coachingCue: "Spätes Einleiten der Drehung ohne Tempo-Verlust, Vorfüße auf Hüfthöhe an der Wand platzieren, explosiver Abstoß in Rücken-/Seitenlage mit Rotation auf den Bauch und engster Streamline-Haltung."
    },
    {
      id: "sa_sw_04",
      name: "Medizinball / Miniband Pullover-Explosivzug (Unterwasser-Zugphasen-Power)",
      clusters: ["swim_water", "rotation_throw"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      season: ["pre", "in"],
      prescription: "3 Sätze × 6 explosive Züge | 60 Sek. Pause",
      coachingCue: "Aus der gestreckten Überkopf-Position mit hohem Ellbogen (Early Vertical Forearm) explosiv aus dem Latissimus und Trizeps bis zur Hüfte durchziehen."
    },
    {
      id: "sa_10",
      name: "Flying 20m Sprints (15m Anlauf + 20m Maximalgeschwindigkeit)",
      clusters: ["sprint_stopgo", "endurance"],
      env: ["platz"],
      season: ["pre", "in"],
      prescription: "4 Durchgänge | 2 Min. volle Gehpause",
      coachingCue: "In den ersten 15m flüssig beschleunigen, dann für 20m maximale Top-Speed-Mechanik (hoher Kniehub, aktiver Fußaufsatz unter dem Körperschwerpunkt, lockere Gesichtszüge)."
    },
    {
      id: "sa_11",
      name: "T-Drill Agility Test & Richtungswechsel (Vorwärts, Sidestep, Rückwärts)",
      clusters: ["sprint_stopgo", "rotation_throw", "combat"],
      env: ["platz", "halle"],
      season: ["pre", "in"],
      prescription: "4 Durchgänge (2x links zuerst, 2x rechts zuerst) | 90 Sek. Pause",
      coachingCue: "Beim Sidestep Füße niemals überkreuzen, Hüfte bleibt tief, am letzten Hütchen kraftvoller Rückwärts-Sprint."
    },
    {
      id: "sa_12",
      name: "Depth Drops / Niedersprünge vom Kasten mit 2-Sekunden-Landestabilität",
      clusters: ["sprint_stopgo", "rotation_throw", "fitness"],
      env: ["halle", "kraftraum"],
      season: ["pre", "off"],
      prescription: "3 Sätze × 5 Landungen | 75 Sek. Pause",
      coachingCue: "Vom Kasten treten (nicht hochspringen) und beim Bodenkontakt sofort lautlos wie ein Stoßdämpfer in der Viertel-Kniebeuge einfrieren (perfekte Knie-Achse!)."
    },
    {
      id: "sa_13",
      name: "Kampfsport / Taktik: Akustischer Sprawl-to-Sprint Reaktions-Drill",
      clusters: ["combat", "sprint_stopgo"],
      env: ["platz", "halle", "kraftraum"],
      season: ["pre", "in"],
      prescription: "5 Durchgänge à 10m | 75 Sek. Pause",
      coachingCue: "Aus dem lockeren Footwork auf Trainer-Klatsch sofortiger Sprawl zum Boden, blitzschnelles Aufstehen und 10m Explosiv-Antritt."
    },
    {
      id: "sa_sw_05",
      name: "Rückenstart-Abstoß & Unterwasser-Kick-Breakout (Backstroke Ledge Power)",
      clusters: ["swim_water"],
      env: ["schwimmhalle"],
      season: ["pre", "in"],
      prescription: "5 Starts auf Signal | 75 Sek. Pause",
      coachingCue: "Hüfte beim Startsignal explosiv über die Wasseroberfläche abdrücken, sauberes Eintauchen und 10m maximale Unterwasser-Delfinkicks in Rückenlage."
    },
    {
      id: "sa_sw_06",
      name: "Partner-Zugwiderstand-Sprint im Becken (Resisted Swim Sprint mit Tube/Partner)",
      clusters: ["swim_water"],
      env: ["schwimmhalle"],
      season: ["pre", "in"],
      prescription: "4× 12m Maximal-Zug gegen Widerstand | 90 Sek. Pause",
      coachingCue: "Maximale Wasserfassung und Zugfrequenz gegen den Zugseil-Widerstand für spezifische Kraft-Übertragung ins Wasser."
    },
    {
      id: "sa_kr_01",
      name: "Kurzhantel / Kettlebell Jump Squats (Kontrollierte Explosivkraft)",
      clusters: ["sprint_stopgo", "combat", "rotation_throw", "fitness"],
      env: ["kraftraum", "halle"],
      season: ["pre", "in"],
      prescription: "4 Sätze × 5 Sprünge (leichtes Zusatzgewicht) | 90 Sek. Pause",
      coachingCue: "Mit leichten Hanteln (ca. 10–15% Körpergewicht) explosiv abspringen und weich über den Fußballen abfedern."
    }
  ],

  // 3. TEAM-ZIRKELTRAINING STATIONEN (MIT STRIKTEN UMGEBUNGS-TAGS `env`)
  // Umgebungen: "platz", "halle", "schwimmhalle", "kraftraum"
  circuitStations: [
    // --- KATEGORIE A: BEINE, HÜFTE & HAMSTRING-PREHAB (slot: "lower") ---
    {
      id: "cs_low_01",
      slot: "lower",
      name: "Nordic Hamstring Curls (Partner hält Knöchel auf Matte/Rasen)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["sprint_stopgo", "fitness", "endurance"],
      cues: "Körper von den Knien bis zum Kopf brettgerade halten, so langsam wie möglich nach vorne ablassen (Exzentrik schützt vor Muskelfaserrissen!), unten mit den Händen abfangen."
    },
    {
      id: "cs_low_02",
      slot: "lower",
      name: "Copenhagen Adductor Plank (Partner hält oberes Bein oder auf Bank/Kasten)",
      equipTags: ["bodyweight", "kasten_bank"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "rotation_throw", "combat", "swim_water"],
      cues: "Seitstütz auf der Matte, das obere Bein wird vom Partner gehalten (ideal für Brustschwimmer-Knie & Fußballer-Leiste!). Hüfte hochdrücken und stabil halten."
    },
    {
      id: "cs_low_03",
      slot: "lower",
      name: "Miniband Lateral Monster Walks + Squat Pulses",
      equipTags: ["miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "rotation_throw", "endurance", "fitness", "swim_water"],
      cues: "Miniband knapp über den Knien. Tiefe Athletik-Hocke halten, kontrollierte Seitwärtsschritte auf der Matte + 5 Kniebeuge-Impulse – Knie bleiben stabil außen!"
    },
    {
      id: "cs_low_04",
      slot: "lower",
      name: "Bulgarian Split Squats (Hinterer Fuß auf Kasten, Bank oder Startblock-Stufe)",
      equipTags: ["bodyweight", "kasten_bank", "kettlebell_kh"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "rotation_throw", "endurance", "fitness", "swim_water"],
      cues: "Einbeinige Kniebeuge für maximale Beinkraft-Symmetrie und Startsprung-/Antrittsstärke. Vorderes Knie bleibt stabil über dem Fuß."
    },
    {
      id: "cs_low_05",
      slot: "lower",
      name: "Kettlebell / Kurzhantel Goblet Squats (Explosiver Aufstand)",
      equipTags: ["kettlebell_kh"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["sprint_stopgo", "combat", "fitness"],
      cues: "Gewicht eng vor der Brust halten, tief zwischen die Hüften setzen (Ellbogen innen an den Knien) und explosiv nach oben beschleunigen."
    },
    {
      id: "cs_low_06",
      slot: "lower",
      name: "Einbeinige Glute Bridges / Hip Thrusts auf der Matte (Hüftstreckung)",
      equipTags: ["bodyweight", "kasten_bank", "miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "endurance", "fitness", "swim_water"],
      cues: "Ferse fest in die Matte drücken, Hüfte pro Wiederholung 1 Sekunde voll durchstrecken – aktiviert Gesäß und hintere Kette für Kicks und Sprints."
    },
    {
      id: "cs_low_07",
      slot: "lower",
      name: "Streamline-Ausfallschritte am Ort (Overhead Streamline Reverse Lunges)",
      equipTags: ["bodyweight", "miniband", "medball"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      clusters: ["swim_water", "endurance", "fitness"],
      cues: "Arme in engster Streamline-Position gestreckt hinter den Ohren halten, kontrollierter Ausfallschritt nach hinten auf der Matte – Rumpf bleibt kerzengerade ohne Hohlkreuz!"
    },

    // --- KATEGORIE B: OBERKÖRPER, SCHULTER-STABILITÄT & ZUGKRAFT (slot: "upper") ---
    {
      id: "cs_up_01",
      slot: "upper",
      name: "Hand-Release Push-Ups mit Schulter-Tap (Stütz- & Rumpf-Stabilität)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "combat", "fitness", "swim_water"],
      cues: "Unten Brust kurz ablegen, Hände 1 cm anheben, explosiv hochdrücken und oben im Stütz abwechselnd die gegenüberliegende Schulter antippen (Hüfte wackelt nicht!)."
    },
    {
      id: "cs_up_02",
      slot: "upper",
      name: "Miniband Face-Pulls & Außenrotation (Wurf- & Schwimmer-Schulter-Schutz)",
      equipTags: ["miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["rotation_throw", "combat", "fitness", "swim_water"],
      cues: "Miniband auf Augenhöhe mit beiden Händen auseinanderziehen, Daumen zeigen nach hinten. Stärkt Rotatorenmanschette und verhindert Schulter-Impingement."
    },
    {
      id: "cs_up_03",
      slot: "upper",
      name: "Partner-Widerstands-Rudern (Towel Row mit Handtuch im festen Stand)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "combat", "rotation_throw", "swim_water"],
      cues: "Zwei Athleten stehen sich im tiefen Ausfallschritt auf der Matte gegenüber, halten ein Handtuch und rudern im kräftigen Wechsel gegeneinander."
    },
    {
      id: "cs_up_04",
      slot: "upper",
      name: "Medizinball Overhead Slams / Chest-Pass",
      equipTags: ["medball"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "rotation_throw", "sprint_stopgo", "fitness"],
      cues: "Ball komplett über Kopf strecken (volle Rumpfspannung) und mit maximaler Geschwindigkeit vor den Füßen in den Boden hämmern."
    },
    {
      id: "cs_up_05",
      slot: "upper",
      name: "Sling-Trainer / TRX Inverted Rows & Y-Flys (Obere Rückenkette)",
      equipTags: ["sling_trx"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness", "swim_water"],
      cues: "Körper steif wie ein Brett, Schulterblätter nach hinten-unten ziehen und Brust kontrolliert bis zu den Griffen hochziehen."
    },
    {
      id: "cs_up_06",
      slot: "upper",
      name: "Einarmiges Kettlebell / Kurzhantel-Drücken + Renegade Row",
      equipTags: ["kettlebell_kh"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "fitness"],
      cues: "Kräftigt die gesamte Druck- und Zugkette bei gleichzeitiger Anti-Rotations-Spannung im Rumpf."
    },
    {
      id: "cs_up_07",
      slot: "upper",
      name: "Miniband / Tube Swimmer's Pull-Down (Hoher Ellbogen / Zugphasen-Simulation)",
      equipTags: ["miniband", "bodyweight"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      clusters: ["swim_water", "endurance"],
      cues: "Oberkörper 90° vorgebeugt, Miniband oder Zugseil mit hohem Ellbogen (Early Vertical Forearm) kraftvoll aus dem Latissimus bis zur Hüfte durchziehen."
    },
    {
      id: "cs_up_08",
      slot: "upper",
      name: "Beckenrand-Ausstiegs-Stütz (Pool-Deck Press-Outs) / Trizeps-Dips an der Kante",
      equipTags: ["bodyweight", "kasten_bank"],
      env: ["schwimmhalle"],
      clusters: ["swim_water"],
      cues: "Aus dem schulterbreiten Wasser-Stütz am Beckenrand explosiv in den gestreckten Stütz hochdrücken (Endphase des Kraul-/Schmetterling-Drucks) und kontrolliert ablassen."
    },

    // --- KATEGORIE C: CORE, ANTI-ROTATION & WASSERLAGE / WIRBELSÄULE (slot: "core") ---
    {
      id: "cs_cr_01",
      slot: "core",
      name: "Partner-Plank mit Störimpulsen (Zweikampf- & Wasserlage-Rumpfspannung)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "combat", "rotation_throw", "swim_water"],
      cues: "Spieler A hält den Unterarmstütz auf der Matte, Partner B gibt leichte, unvorhersehbare Druckimpulse an Schultern und Hüfte – Spieler A hält dagegen wie Beton!"
    },
    {
      id: "cs_cr_02",
      slot: "core",
      name: "Dead Bugs / Käfer-Strecken mit gepresstem Ball oder Miniband",
      equipTags: ["bodyweight", "miniband", "medball"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "endurance", "rotation_throw", "fitness", "swim_water"],
      cues: "Unterer Rücken klebt fest auf der Matte! Diagonal Arm und Bein lang ausstrecken, ohne ins Hohlkreuz zu fallen."
    },
    {
      id: "cs_cr_03",
      slot: "core",
      name: "Bear Crawl (Bärengang vorwärts/rückwärts – Knie 2 cm über dem Boden)",
      equipTags: ["bodyweight", "cones_ladder"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "rotation_throw", "fitness"],
      cues: "Auf Händen und Fußballen krabbeln, Knie schweben knapp über dem Boden, der Rücken bleibt absolut flach."
    },
    {
      id: "cs_cr_04",
      slot: "core",
      name: "Russian Twists / Sitzende Rumpf-Rotation (Freischwebend oder mit Ball)",
      equipTags: ["bodyweight", "medball"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["combat", "rotation_throw", "sprint_stopgo", "swim_water"],
      cues: "Brustbein stolz aufrichten, Fersen leicht anheben und den Oberkörper kontrolliert von links nach rechts rotieren (wichtig für Kraul-/Rücken-Rollbewegung)."
    },
    {
      id: "cs_cr_05",
      slot: "core",
      name: "Einarmiger Farmer's Walk (Suitcase Carry mit Kettlebell / Kurzhantel)",
      equipTags: ["kettlebell_kh"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "endurance", "fitness"],
      cues: "Schweres Gewicht nur in EINER Hand tragen, aufrecht gehen, ohne zur Seite abzuknicken – extremes Training für die schräge Rumpfmuskulatur."
    },
    {
      id: "cs_cr_06",
      slot: "core",
      name: "Streamline Hollow-Body Flutter-Kicks auf der Matte (Torpedo-Wasserlage)",
      equipTags: ["bodyweight", "miniband"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      clusters: ["swim_water", "endurance"],
      cues: "Rückenlage auf der Matte, Lendenwirbelsäule fest in den Boden pressen, Arme in Streamline über Kopf verriegeln und schnelle, enge Beinschläge aus der Hüfte (nicht aus den Knien!) ausführen."
    },

    // --- KATEGORIE D: METABOLIC CONDITIONING, AGILITY & FINISHER (slot: "metabolic") ---
    {
      id: "cs_mt_01",
      slot: "metabolic",
      name: "Shuttle-Run Pendelsprints (5m - 10m - 15m mit Bodenberührung)",
      equipTags: ["bodyweight", "cones_ladder"],
      env: ["platz", "halle"],
      clusters: ["sprint_stopgo", "rotation_throw", "combat"],
      cues: "Jede Linie/jedes Hütchen wird tief aus den Beinen (nicht aus dem krummen Rücken!) mit der Hand berührt. Schult Laktattoleranz und Wende-Technik."
    },
    {
      id: "cs_mt_02",
      slot: "metabolic",
      name: "Sprawl to Tuck-Jump / Broad Jump (Schnelles Aufstehen + Sprung)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "fitness"],
      cues: "Hüfte kontrolliert in den Stütz bringen, sofort wieder auf die Füße schnellen und direkt in einen explosiven Sprung übergehen."
    },
    {
      id: "cs_mt_03",
      slot: "metabolic",
      name: "Koordinationsleiter Quick-Feet + Seitlicher Hütchen-Touch",
      equipTags: ["cones_ladder"],
      env: ["platz", "halle"],
      clusters: ["sprint_stopgo", "rotation_throw"],
      cues: "Höchste Schrittfrequenz durch die Leiter, am Ende tiefer Sidestep links/rechts zum Hütchen."
    },
    {
      id: "cs_mt_04",
      slot: "metabolic",
      name: "Kettlebell Swings (Explosive Hüftstreckung)",
      equipTags: ["kettlebell_kh"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "fitness"],
      cues: "Kein Kniebeugen, sondern ein schnelles Hüftscharnier (Hip-Hinge)! Die Kugel schwingt durch den explosiven Impuls der Gesäßmuskulatur bis auf Brusthöhe."
    },
    {
      id: "cs_mt_05",
      slot: "metabolic",
      name: "Kasten-Step-Overs / Lateral Box Hops im hohen Rhythmus",
      equipTags: ["kasten_bank"],
      env: ["halle", "kraftraum"],
      clusters: ["sprint_stopgo", "rotation_throw", "endurance", "fitness"],
      cues: "Ein Fuß bleibt auf dem niedrigen Kasten/der Bank, dynamischer Wechsel über den Kasten von links nach rechts mit aktivem Armeinsatz."
    },
    {
      id: "cs_mt_06",
      slot: "metabolic",
      name: "Wasser- & Beckenrand-Kombi: 15m Sprint-Breakout + Ausstieg (Deck-Ups)",
      equipTags: ["bodyweight"],
      env: ["schwimmhalle"],
      clusters: ["swim_water", "endurance"],
      cues: "Im tiefen Wasser: Explosiver Abstoß, 15m Sprint, zurück zum Beckenrand, kraftvoller Stütz-Ausstieg auf die Matte, 5x Streamline Air-Squats und wieder ins Wasser gleiten!"
    },
    {
      id: "cs_mt_07",
      slot: "metabolic",
      name: "Dryland Superman-Swimmers & Mountain Climbers auf der Matte (Kein Rutschen!)",
      equipTags: ["bodyweight", "miniband"],
      env: ["schwimmhalle", "halle", "kraftraum"],
      clusters: ["swim_water", "endurance", "fitness"],
      cues: "Halbzeit-Kombi auf der Matte: 20 Sek. diagonale Rückenstrecker-Paddelbewegung in Bauchlage + 20 Sek. kontrollierte Mountain Climbers im Stütz."
    },
    {
      id: "cs_low_08",
      slot: "lower",
      name: "Isometrischer Wandsitz (Wall-Sit) mit einbeinigem Wechsel / Fersenheben",
      equipTags: ["bodyweight", "medball"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "endurance", "swim_water", "fitness"],
      cues: "90° Kniewinkel an einer Wand oder am Startblock halten, abwechselnd die Fersen vom Boden abheben (Patellasehnen- & Quadrizeps-Ausdauer ohne Gelenkstoß)."
    },
    {
      id: "cs_low_09",
      slot: "lower",
      name: "Cossack Squats (Tiefe athletische Seitwärts-Kniebeuge für Adduktoren & Hüfte)",
      equipTags: ["bodyweight", "kettlebell_kh"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["combat", "sprint_stopgo", "rotation_throw", "swim_water"],
      cues: "Breiter Stand, tief auf eine Seite absenken, während das andere Bein lang gestreckt bleibt (Fußspitze zeigt nach oben). Schützt vor Leistenzerrungen!"
    },
    {
      id: "cs_low_10",
      slot: "lower",
      name: "Einbeinige Standwaage (Single-Leg RDL) mit Kniehub-Drive",
      equipTags: ["bodyweight", "kettlebell_kh", "miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "endurance", "rotation_throw", "swim_water"],
      cues: "Kontrolliert auf einem Bein in die Standwaage kippen (Becken bleibt parallel zum Boden!) und beim Aufrichten das hintere Knie explosiv in die Sprint-Position hochziehen."
    },
    {
      id: "cs_low_11",
      slot: "lower",
      name: "Sitzender Beckenrand-Flutter-Kick im Wasser (Maximale Beinschlag-Frequenz)",
      equipTags: ["bodyweight"],
      env: ["schwimmhalle"],
      clusters: ["swim_water", "endurance"],
      cues: "An der Beckenkante sitzen oder im Wasser am Überlauf festhalten und maximale Kraul-/Delfin-Beinschlag-Frequenz aus der Hüfte erzeugen (Wasser muss kochen!)."
    },
    {
      id: "cs_up_09",
      slot: "upper",
      name: "Y-T-W-A Schulterblatt-Kontrolle in Bauchlage auf der Matte (Prehab)",
      equipTags: ["bodyweight", "miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["swim_water", "rotation_throw", "endurance", "fitness"],
      cues: "Bauchlage auf der Matte, Stirn leicht angehoben, Arme formen nacheinander die Buchstaben Y, T, W und A mit zusammengezogenen Schulterblättern."
    },
    {
      id: "cs_up_10",
      slot: "upper",
      name: "Diamond / Enge Trizeps-Liegestütze (Auf Matte oder erhöht an Bank/Block)",
      equipTags: ["bodyweight", "kasten_bank"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["combat", "swim_water", "rotation_throw", "fitness"],
      cues: "Ellbogen gleiten eng am Brustkorb entlang nach hinten – stärkt gezielt die Endstreckung für Wurf, Stoß und Kraul-Druckphase."
    },
    {
      id: "cs_up_11",
      slot: "upper",
      name: "Pike Push-Ups / Schulter-Stützdrücken (Überkopf-Stabilität ohne Gerät)",
      equipTags: ["bodyweight", "kasten_bank"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["combat", "rotation_throw", "swim_water", "fitness"],
      cues: "Hüfte hoch in die umgekehrte V-Position schieben und den Kopf kontrolliert vor den Händen Richtung Matte absenken und kraftvoll wegdrücken."
    },
    {
      id: "cs_cr_07",
      slot: "core",
      name: "Pallof Press / Anti-Rotations-Halten mit Miniband oder Partner-Zug",
      equipTags: ["miniband", "bodyweight"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["rotation_throw", "sprint_stopgo", "combat", "swim_water"],
      cues: "Im Athletik-Stand das Band (oder Partner-Hände) vor der Brust nach vorne strecken, während seitlicher Zug wirkt – Rumpf verdreht sich keinen Millimeter!"
    },
    {
      id: "cs_cr_08",
      slot: "core",
      name: "Side-Plank mit Hüft-Dip & oberem Beinheben (Gluteus Medius & Flanke)",
      equipTags: ["bodyweight", "miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "endurance", "swim_water", "rotation_throw"],
      cues: "Seitstütz auf dem Unterarm, Hüfte aktiv weit nach oben schieben und das obere Bein gestreckt abspreizen – verhindert das Einknicken der Hüfte beim Laufen & Schwimmen."
    },
    {
      id: "cs_cr_09",
      slot: "core",
      name: "Plank-to-Push-Up (Commando-Stützwechsel ohne Hüftschaukeln)",
      equipTags: ["bodyweight"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["combat", "sprint_stopgo", "swim_water", "fitness"],
      cues: "Vom Unterarmstütz kontrolliert in den Handstütz hochdrücken und wieder ablassen. Füße stehen breit, das Becken bleibt völlig parallel zum Boden."
    },
    {
      id: "cs_cr_10",
      slot: "core",
      name: "Hollow-to-Arch Rolls (Schildkröten-Schiffchen-Rollen ohne Bodenkontakt)",
      equipTags: ["bodyweight"],
      env: ["halle", "kraftraum", "schwimmhalle"],
      clusters: ["swim_water", "combat", "fitness"],
      cues: "Mit gestreckten Armen und Beinen (Hände und Füße berühren nie den Boden!) kontrolliert aus der Hollow-Rückenlage in die Superman-Bauchlage und zurück rollen."
    },
    {
      id: "cs_mt_08",
      slot: "metabolic",
      name: "Wassertreten (Eggbeater-Kick) mit Händen über dem Kopf im tiefen Becken",
      equipTags: ["bodyweight", "medball"],
      env: ["schwimmhalle"],
      clusters: ["swim_water", "endurance"],
      cues: "Im tiefen Wasser: Hände (oder Medizinball) komplett trocken über der Wasseroberfläche halten, kräftiger Wechsel-Grätsch- oder Kraulbeinschlag für volle Intervalldauer!"
    },
    {
      id: "cs_mt_09",
      slot: "metabolic",
      name: "High-Knee Sprint-Running am Platz mit Miniband um die Vorfüße",
      equipTags: ["miniband", "bodyweight"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["sprint_stopgo", "combat", "endurance", "fitness"],
      cues: "Schneller Kniehebelauf am Ort gegen den Widerstand des Minibands – kräftigt den Hüftbeuger (Iliopsoas) für maximale Schrittlänge im Sprint."
    },
    {
      id: "cs_mt_10",
      slot: "metabolic",
      name: "Medizinball Burpee-to-Chest-Pass (Partner-Kombi)",
      equipTags: ["medball"],
      env: ["platz", "halle", "kraftraum"],
      clusters: ["combat", "sprint_stopgo", "rotation_throw", "fitness"],
      cues: "Ball fangen, ablegen, schneller Sprawl/Burpee, aufstehen und den Medizinball explosiv aus der Brust zum Partner zurückpassen."
    },
    {
      id: "cs_mt_11",
      slot: "metabolic",
      name: "Skater-Hops links/rechts mit tiefem Boden-Touch (Rutschfeste Matte)",
      equipTags: ["bodyweight", "miniband"],
      env: ["platz", "halle", "kraftraum", "schwimmhalle"],
      clusters: ["sprint_stopgo", "rotation_throw", "combat", "endurance"],
      cues: "Dynamische Seitwärtssprünge von Bein zu Bein auf der Matte, die freie Hand tippt jeweils außen neben dem Standfuß auf den Boden."
    }
  ],

  // 4. SAISON-PARAMETER FÜR DEN ZIRKEL (INKL. SPEZIFISCHER WASSER-FINISHER FÜR DIE SCHWIMMHALLE)
  seasonConfigs: {
    pre: {
      label: "❄️ Pre-Season (Vorbereitungsphase – Fokus: Gewebetoleranz, Kraftausdauer & Laktatpuffer)",
      workRest: "45 Sek. Belastung / 20 Sek. Stationswechsel",
      rounds: "3–4 komplette Runden (je 90 Sek. Serienpause zwischen den Runden)",
      finisher: "<strong>Pre-Season Finisher (Eurofit / 15-15 Intervalle):</strong> 8–10 Wiederholungen: 15 Sek. zügiger Tempolauf (ca. 85% max. Speed) / 15 Sek. aktive Gehpause. Baut maximale aerobe Kapazität auf.",
      finisherSwim: "<strong>🏊 Pre-Season Wasser-Finisher (Laktat-Toleranz im Becken):</strong> 8× 50m im Hauptschwimmstil mit Abgangszeit alle 60–75 Sek. (Hohes, gleichmäßiges Tempo mit Fokus auf saubere Wenden auch unter Ermüdung!)."
    },
    in: {
      label: "🏆 In-Season (Laufender Spiel-/Wettkampfbetrieb – Fokus: Spritzigkeit, ZNS-Frische & Verletzungsschutz)",
      workRest: "25–30 Sek. hochqualitative Ausführung / 35 Sek. volle Erholung",
      rounds: "2–3 knackige Runden (Kein Muskelversagen! Qualität & Explosivität vor Ermüdung)",
      finisher: "<strong>In-Season Micro-Booster (RSA - Repeated Sprint Ability):</strong> 4× 20m Antritt mit Richtungswechsel bei 45 Sek. voller Pause. Hält die Schnellkraft auf Top-Niveau, ohne schwere Beine am Wochenende zu verursachen!",
      finisherSwim: "<strong>🏊 In-Season Race-Pace Booster (Wettkampf-Spritzigkeit):</strong> 6× 25m (15m Maximal-Breakout in Rennfrequenz + 10m lockeres Ausschwimmen) bei 60 Sek. Pause. Maximale Wassergefühl-Aktivierung ohne Übersäuerung vor dem Wettkampf!"
    },
    off: {
      label: "🏖️ Off-Season (Sommer-/Winterpause – Fokus: Dysbalancen ausgleichen, Mobilität & Rumpf-Aufbau)",
      workRest: "40 Sek. kontrolliertes Tempo (Time Under Tension) / 25 Sek. Wechsel",
      rounds: "3 Runden mit Fokus auf saubere Bewegungsamplitude (Full Range of Motion)",
      finisher: "<strong>Off-Season Aerobic Flow:</strong> 10–12 Minuten lockeres Auslaufen oder Mobility-Flow in Zone 2 (Nasenatmung) + gemeinsames Stretching.",
      finisherSwim: "<strong>🏊 Off-Season Technik- & Sculling-Flow:</strong> 300–400m lockeres Lagen-/Technikschwimmen (Wrasen/Sculling für Wassergefühl, beidseitige Atmung) + Schulter-Dehnung."
    }
  }
};
;

/* ===== SOURCE: stretching_mobility.js ===== */
// RE:MK Stretching, Mobility & Sports-Yoga Master-Datenbank (65 Flows mit YouTube-Anbindung)
window.stretchingMobilityDB = [
  { id: "st_fb_1", name: "World's Greatest Stretch (Ausfallschritt mit BWS-Rotation)", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "uk", "push", "pull", "beine", "athletik"], targetFocus: ["fullbody", "huefte", "ruecken", "athletik"], muscleGroup: "Hüftbeuger, Beinbeuger, Adduktoren & Brustwirbelsäule", duration: "2× 45 Sek. / Seite", cue: "Hinteres Knie gestreckt lassen, Ellbogen tief zum Innenknöchel führen und beim Ausatmen weit zur Decke aufdrehen.", link: "Worlds Greatest Stretch" },
  { id: "st_fb_2", name: "90/90 Hip Switch & Vorbeuge (Tiefe Hüft-Innen- & Außenrotation)", category: "dynamic", targetSplit: ["gk", "fullbody", "uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "kampfsport", "fullbody"], muscleGroup: "Gluteus Medius, Piriformis & Hüftkapsel", duration: "2× 45 Sek. / Seite", cue: "Beide Knie im 90°-Winkel am Boden, Wirbelsäule lang lassen und aus dem Becken nach vorn über das vordere Schienbein neigen.", link: "90 90 Hip Stretch Mobility" },
  { id: "st_fb_3", name: "Pigeon Pose (Tauben-Haltung – Sports-Yoga Piriformis-Release)", category: "yoga", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["huefte", "ruecken", "yoga", "fullbody"], muscleGroup: "Tiefe Gesäßmuskulatur (Piriformis) & Hüftbeuger", duration: "2× 60 Sek. / Seite", cue: "Becken parallel zum Boden ausrichten, tief in den Unterbauch atmen und mit jeder Ausatmung tiefer in die Hüftöffnung sinken.", link: "Pigeon Pose Yoga Stretch" },
  { id: "st_fb_4", name: "Couch Stretch an Wand oder Bank (Intensiver Hüftbeuger- & Quad-Opener)", category: "classic", targetSplit: ["gk", "uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "ruecken", "fullbody"], muscleGroup: "M. Iliopsoas (Hüftbeuger) & Rectus Femoris (Quadrizeps)", duration: "2× 45 Sek. / Seite", cue: "Gesäß auf der gedehnten Seite fest anspannen, Becken leicht aufrichten (kein Hohlkreuz!). Befreit sofort den unteren Rücken nach langem Sitzen.", link: "Couch Stretch Hip Flexor" },
  { id: "st_fb_5", name: "Deep Frog Stretch (Adduktoren- & Leisten-Öffner)", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["huefte", "kampfsport", "beine"], muscleGroup: "Adduktoren (Oberschenkel-Innenseite) & Beckenboden", duration: "2× 60 Sek. halten", cue: "Knie weit öffnen, Unterschenkel parallel nach hinten legen und die Hüfte langsam Richtung Fersen zurückschieben.", link: "Frog Stretch Adductors" },
  { id: "st_fb_6", name: "Thoracic Open Books in Seitenlage (BWS-Rotations-Release)", category: "dynamic", targetSplit: ["gk", "ok", "push", "pull", "fullbody"], targetFocus: ["ruecken", "schulter", "fullbody"], muscleGroup: "Brustwirbelsäule, großer Brustmuskel & vordere Schulter", duration: "2× 45 Sek. / Seite", cue: "Oberes Knie am Boden fixieren (LWS bleibt ruhig!), oberen Arm im weiten Bogen bis zum Boden hinter dem Rücken öffnen.", link: "Thoracic Open Book Stretch" },
  { id: "st_fb_7", name: "Melting Heart / Extended Puppy Pose (BWS- & Lat-Öffnung)", category: "yoga", targetSplit: ["gk", "ok", "push", "pull", "fullbody"], targetFocus: ["ruecken", "schulter", "yoga", "fullbody"], muscleGroup: "Brustwirbelsäule, Latissimus Dorsi & Schulterdach", duration: "2× 60 Sek. halten", cue: "Hüfte bleibt exakt über den Knien stehen, Hände weit nach vorn wandern lassen und das Brustbein sanft Richtung Matte schmelzen lassen.", link: "Puppy Pose Yoga Shoulder Stretch" },
  { id: "st_fb_8", name: "Downward Facing Dog mit Waden-Pedalieren (Herabschauender Hund)", category: "yoga", targetSplit: ["gk", "fullbody", "uk", "beine", "athletik"], targetFocus: ["beine", "ruecken", "schulter", "yoga", "fullbody"], muscleGroup: "Gesamte hintere Kette (Waden, Achillessehne, Hamstrings & Rücken)", duration: "2× 60 Sek. Flow", cue: "Steißbein hoch zur Decke schieben, Fersen im Wechsel ruhig Richtung Boden drücken und Schulterblätter stabil führen.", link: "Downward Dog Calf Stretch" },
  { id: "st_fb_9", name: "Cat-Cow Spinal Waves (Segmentale Wirbelsäulen-Wellen)", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "uk", "pull"], targetFocus: ["ruecken", "fullbody"], muscleGroup: "Rückenstrecker (Erector Spinae), Hals- & Lendenwirbelsäule", duration: "2× 60 Sek. Flow", cue: "Wirbel für Wirbel vom Steißbein bis zum Nacken aufrollen (Ausatmen) und kontrolliert in die Streckung gleiten (Einatmen).", link: "Cat Cow Spinal Mobility" },
  { id: "st_fb_10", name: "Türrahmen-Pec-Stretch (90° & 120° Winkel gegen Rundrücken)", category: "classic", targetSplit: ["ok", "push", "gk", "fullbody"], targetFocus: ["schulter", "fullbody"], muscleGroup: "Pectoralis Major & Minor (Brustmuskulatur) & vordere Kapsel", duration: "2× 45 Sek. / Seite", cue: "Unterarm am Rahmen anlegen, Schulterblatt sanft nach hinten-unten ziehen und den Brustkorb ruhig nach vorn öffnen.", link: "Doorway Pec Stretch" },
  { id: "st_fb_11", name: "Sleeper Stretch & Cross-Body Posterior Shoulder Release", category: "classic", targetSplit: ["ok", "push", "pull", "athletik"], targetFocus: ["schulter", "arme"], muscleGroup: "Hintere Schulterkapsel, Infraspinatus & Teres Minor", duration: "2× 45 Sek. / Seite", cue: "Schulterblatt am Boden fixieren und den Unterarm sehr sanft Richtung Matte führen – schützt vor Impingement beim Bankdrücken & Werfen.", link: "Sleeper Stretch Shoulder" },
  { id: "st_fb_12", name: "Active Elephant Walks & Jefferson Curl (Hamstring- & Faszien-Release)", category: "dynamic", targetSplit: ["uk", "beine", "pull", "athletik", "fullbody"], targetFocus: ["beine", "ruecken", "kampfsport"], muscleGroup: "Beinbeuger (Hamstrings), Waden & Rückenfaszie", duration: "2× 60 Sek. Wechsel", cue: "Bauch auf den Oberschenkeln ablegen, Hände am Boden/Schienbein lassen und die Knie abwechselnd ruhig durchstrecken.", link: "Elephant Walks Hamstring Mobility" },
  { id: "st_fb_13", name: "Knee-to-Wall Ankle Dorsiflexion (Sprunggelenk-Mobilisation für tiefe Kniebeugen)", category: "dynamic", targetSplit: ["uk", "beine", "gk", "athletik"], targetFocus: ["beine", "athletik"], muscleGroup: "Sprunggelenk, Schollenmuskel (Soleus) & Achillessehne", duration: "2× 45 Sek. / Seite", cue: "Ferse bleibt 100% fest am Boden kleben, während das Knie gerade über die Fußspitze nach vorn Richtung Wand schiebt.", link: "Ankle Mobility Knee to Wall" },
  { id: "st_fb_14", name: "Handgelenk-, Unterarm-Flexoren & Bizeps-Sehnen-Release im Vierfüßlerstand", category: "classic", targetSplit: ["ok", "push", "pull"], targetFocus: ["arme", "schulter"], muscleGroup: "Unterarm-Beuger/-Strecker, Bizepssehne & Handgelenk", duration: "2× 45 Sek. halten", cue: "Fingerspitzen zeigen zu den Knien, Ellbogen gestreckt lassen und das Körpergewicht langsam nach hinten verlagern.", link: "Wrist Forearm Mobility Stretch" },
  { id: "st_fb_15", name: "Supine Spinal Twist & Tiefe 4-7-8 Parasympathikus-Atmung", category: "yoga", targetSplit: ["gk", "fullbody", "ok", "uk", "push", "pull", "beine"], targetFocus: ["ruecken", "fullbody", "yoga"], muscleGroup: "Unterer Rücken, Quadratus Lumborum, Gluteus & Vagusnerv", duration: "2× 60 Sek. / Seite", cue: "Beide Schulterblätter bleiben schwer am Boden liegen, während das obere Knie zur Gegenseite sinkt. 4 Sek. einatmen, 7 Sek. halten, 8 Sek. ausatmen.", link: "Supine Spinal Twist Yoga" },
  { id: "st_fb_16", name: "Cossack Squat Flow & Halbspagat-Rockbacks (Kampfsport & High-Kick)", category: "dynamic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["kampfsport", "huefte", "beine"], muscleGroup: "Adduktoren, mediale Hamstrings & Hüftgelenk", duration: "2× 45 Sek. / Seite", cue: "Gestrecktes Bein auf der Ferse lassen, Fußspitze zur Decke drehen und tief in die seitliche Hüftöffnung gleiten.", link: "Cossack Squat Mobility" },
  { id: "st_fb_17", name: "Dead Hang & Aktive Scapula-Dekompression an der Klimmzugstange", category: "classic", targetSplit: ["ok", "pull", "push", "gk", "fullbody"], targetFocus: ["schulter", "ruecken", "arme"], muscleGroup: "Latissimus, Schulterdach (Subakromialraum) & Bandscheiben", duration: "2× 40 Sek. hängen", cue: "Locker aushängen lassen, tief in die Flanken atmen und die Wirbelsäule durch das eigene Körpergewicht sanft in die Länge ziehen.", link: "Dead Hang Shoulder Mobility" },
  { id: "st_fb_18", name: "Lizard Pose (Eidechsen-Haltung mit Hüft-Kreisen)", category: "yoga", targetSplit: ["uk", "beine", "gk", "athletik"], targetFocus: ["huefte", "yoga", "kampfsport"], muscleGroup: "Hüftbeuger, Leiste & tiefe Hüftrotatoren", duration: "2× 50 Sek. / Seite", cue: "Beide Hände oder Unterarme innen neben dem vorderen Fuß ablegen, langes hinteres Bein und ruhige Beckenkreise.", link: "Lizard Pose Yoga Hip Opener" },
  { id: "st_fb_19", name: "Thread the Needle (Nadelöhr-Stretch für hintere Schulter & BWS)", category: "yoga", targetSplit: ["ok", "push", "pull", "fullbody"], targetFocus: ["schulter", "ruecken", "yoga"], muscleGroup: "Rhomboiden, hintere Schulter & Brustwirbelsäule", duration: "2× 45 Sek. / Seite", cue: "Aus dem Vierfüßlerstand einen Arm weit unter dem Körper hindurchschieben, Schläfe und Schulter entspannt auf der Matte ablegen.", link: "Thread the Needle Stretch" },
  { id: "st_fb_20", name: "Seated Forward Fold / Paschimottanasana (Mit gebeugten/gestreckten Knien)", category: "yoga", targetSplit: ["uk", "beine", "pull", "fullbody"], targetFocus: ["beine", "ruecken", "yoga"], muscleGroup: "Beinbeuger (Hamstrings), Waden & Rückenstrecker", duration: "2× 60 Sek. halten", cue: "Zuerst das Brustbein stolz anheben und aus der Hüfte nach vorn klappen, anstatt nur den oberen Rücken rund zu machen.", link: "Seated Forward Fold Hamstrings" },
  { id: "st_fb_21", name: "Bretzel Stretch (Quadrizeps-, Hüft- & BWS-Kombi-Dehnung)", category: "classic", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["huefte", "beine", "ruecken"], muscleGroup: "Quadrizeps, Gluteus, Hüftbeuger & Brustwirbelsäule", duration: "2× 50 Sek. / Seite", cue: "Obere Hand greift das untere Sprunggelenk (Hüftstreckung), untere Hand fixiert das obere Knie am Boden, Schulter dreht sanft zum Boden.", link: "Bretzel Stretch Mobility" },
  { id: "st_fb_22", name: "Controlled Articular Rotations (Schulter-CARs im Stand)", category: "dynamic", targetSplit: ["ok", "push", "pull", "gk", "athletik"], targetFocus: ["schulter", "arme", "athletik"], muscleGroup: "Gesamte Schulterkapsel & Rotatorenmanschette", duration: "2× 5 langsame Kreise / Arm", cue: "Rumpf bleibt zu 100 % starr! Den gestreckten Arm im größtmöglichen schmerzfreien Radius mit maximaler Innen-/Außenrotation kreisen.", link: "Shoulder CARs Mobility" },
  { id: "st_fb_23", name: "Hip CARs im Vierfüßlerstand oder Stand (Aktive Hüftgelenk-Kapselpflege)", category: "dynamic", targetSplit: ["uk", "beine", "gk", "athletik"], targetFocus: ["huefte", "kampfsport", "athletik"], muscleGroup: "Hüftgelenkskapsel, Gluteus Medius & tiefe Rotatoren", duration: "2× 5 langsame Kreise / Seite", cue: "Becken nicht mitkippen! Das gebeugte Knie wie über eine hohe Hürde nach außen-hinten führen.", link: "Hip CARs Controlled Articular Rotations" },
  { id: "st_fb_24", name: "Sphinx & Cobra Pose (Sanfte LWS-Extension & Bauchdecken-Dehnung)", category: "yoga", targetSplit: ["gk", "fullbody", "ok", "ruecken"], targetFocus: ["ruecken", "yoga", "fullbody"], muscleGroup: "Gerader Bauchmuskel, Hüftbeuger & Brustwirbelsäule", duration: "2× 45 Sek. halten", cue: "Schultern aktiv weg von den Ohren ziehen, Schambein am Boden verankern und das Brustbein nach vorn-oben öffnen.", link: "Sphinx Pose Yoga Back" },
  { id: "st_fb_25", name: "Überkopf-Trizeps- & Latissimus-Dehnung an der Wand / Stange", category: "classic", targetSplit: ["ok", "push", "pull"], targetFocus: ["arme", "schulter", "ruecken"], muscleGroup: "Langer Kopf des Trizeps, Latissimus & Teres Major", duration: "2× 45 Sek. / Seite", cue: "Ellbogen an der Wand aufstützen, Rippenbogen unten halten (kein Hohlkreuz!) und mit dem Oberkörper sanft durchtauchen.", link: "Overhead Tricep Lat Stretch Wall" },
  // --- RE:MK v39.4: +40 NEUE MOBILITY-, BÜRO-, KAMPFSPORT- & COOLDOWN-FLOWS ---
  { id: "st_fb_26", name: "Levator-Scapulae-Nacken-Release (Blick Richtung Achselhöhle)", category: "classic", targetSplit: ["gk", "fullbody", "ok"], targetFocus: ["ruecken", "schulter", "fullbody"], muscleGroup: "Schulterblattheber (Levator Scapulae) & seitlicher Nacken", duration: "2× 40 Sek. / Seite", cue: "Eine Hand locker hinter dem Rücken, Kopf 45° zur Gegenseite drehen und sanft Richtung Achselhöhle neigen – niemals ruckartig ziehen.", link: "Levator Scapulae Stretch" },
  { id: "st_fb_27", name: "Chin-Tucks / Doppelkinn-Retraktion an der Wand (HWS-Haltungskorrektur)", category: "dynamic", targetSplit: ["gk", "fullbody", "ok"], targetFocus: ["ruecken", "schulter", "fullbody"], muscleGroup: "Tiefe Halsbeuger & obere Halswirbelsäule (gegen Handy-Nacken)", duration: "2× 12 Wdh. (3s Hold)", cue: "Hinterkopf sanft an die Wand schieben, Kinn waagerecht nach hinten ziehen ohne den Kopf nach unten zu kippen.", link: "Chin Tucks Posture Exercise" },
  { id: "st_fb_28", name: "Oberer Trapez-Release mit aktiver Schulter-Depression", category: "classic", targetSplit: ["gk", "fullbody", "ok", "pull"], targetFocus: ["schulter", "ruecken", "fullbody"], muscleGroup: "Pars Descendens des Trapezius & Nacken-Schulter-Übergang", duration: "2× 45 Sek. / Seite", cue: "Ohr zur Schulter neigen, während die gegenüberliegende Hand aktiv Richtung Boden schiebt; tief in den oberen Rücken ausatmen.", link: "Upper Trapezius Stretch" },
  { id: "st_fb_29", name: "BWS-Extension über Stuhllehne oder aufgerolltes Handtuch", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "push"], targetFocus: ["ruecken", "schulter", "fullbody"], muscleGroup: "Brustwirbelsäule (BWS) & vordere Brustmuskulatur", duration: "2× 10 langsame Wdh.", cue: "Hände hinter dem Kopf verschränken, Ellbogen eng halten und gezielt über die mittlere Wirbelsäule nach hinten öffnen ohne ins Hohlkreuz auszuweichen.", link: "Thoracic Extension Chair Towel" },
  { id: "st_fb_30", name: "Schulterblatt-Uhr (Scapula-Kreisen in alle 4 Richtungen)", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "push", "pull"], targetFocus: ["schulter", "ruecken", "athletik"], muscleGroup: "Trapezius, Rhomboiden & Serratus Anterior", duration: "2× 10 Kreise vor & zurück", cue: "Arme lang und locker hängen lassen, Schulterblätter langsam hoch, nach hinten zusammen, tief und nach vorn führen.", link: "Scapular Circles Mobility" },
  { id: "st_fb_31", name: "Stehender Brust- & Bizeps-Öffner mit verschränkten Händen hinter dem Rücken", category: "classic", targetSplit: ["gk", "fullbody", "ok", "push"], targetFocus: ["schulter", "arme", "ruecken"], muscleGroup: "Pectoralis Major, vorderer Delta & Bizeps", duration: "2× 45 Sek.", cue: "Hände hinter dem Gesäß greifen, Schulterblätter nach hinten-unten ziehen und Brustbein stolz heben.", link: "Standing Chest Opener Stretch" },
  { id: "st_fb_32", name: "Nerven-Gleit-Mobilisation Unterarm & Karpaltunnel (Büro- & Griff-Reset)", category: "dynamic", targetSplit: ["ok", "pull", "push"], targetFocus: ["arme", "schulter"], muscleGroup: "Unterarm-Beuger, Karpaltunnel & Medianus-Gleitbahn", duration: "2× 10 sanfte Wdh. / Seite", cue: "Arm seitlich auf Schulterhöhe strecken, Handfläche nach außen klappen und gleichzeitig den Kopf sanft zur Gegenseite neigen – nur leichtes Ziehen.", link: "Median Nerve Glide Wrist Stretch" },
  { id: "st_fb_33", name: "Stehender Latissimus- & Flanken-Stretch mit überkreuzten Beinen", category: "classic", targetSplit: ["gk", "fullbody", "ok", "pull"], targetFocus: ["ruecken", "schulter", "fullbody"], muscleGroup: "Latissimus Dorsi, Quadratus Lumborum & schräge Rumpfmuskeln", duration: "2× 40 Sek. / Seite", cue: "Linkes Bein hinter das rechte stellen, linken Arm über Kopf ziehen und sanft zur rechten Seite in die Flanke atmen.", link: "Standing Lat Side Bend Stretch" },
  { id: "st_fb_34", name: "Happy Baby Pose (Ananda Balasana – Tiefer Hüft- & LWS-Release)", category: "yoga", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["huefte", "ruecken", "yoga", "fullbody"], muscleGroup: "Adduktoren, Hüftkapsel & unterer Rücken", duration: "2× 60 Sek.", cue: "In Rückenlage Außenkanten der Füße oder Schienbeine greifen, Knie Richtung Achseln sinken lassen und Kreuzbein flach am Boden halten.", link: "Happy Baby Pose Yoga" },
  { id: "st_fb_35", name: "Figure-4 / Nadelöhr-Stretch in Rückenlage (Sanfter Gesäß-Release)", category: "classic", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["huefte", "ruecken", "beine"], muscleGroup: "Piriformis, Gluteus Maximus & äußere Hüfte", duration: "2× 45 Sek. / Seite", cue: "Rechten Knöchel auf linkes Knie legen, linken Oberschenkel sanft zur Brust ziehen und Schultern entspannt am Boden lassen.", link: "Supine Figure 4 Glute Stretch" },
  { id: "st_fb_36", name: "Halbkniender Hüftbeuger-Stretch mit Überkopf-Seitneige (Psoas-Fokus)", category: "classic", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["huefte", "ruecken", "athletik", "fullbody"], muscleGroup: "Iliopsoas (Hüftbeuger), Rectus Femoris & Flanke", duration: "2× 45 Sek. / Seite", cue: "Gesäß der hinteren Seite fest anspannen (Becken kippen!), Arm derselben Seite hochstrecken und leicht zur Gegenseite neigen.", link: "Half Kneeling Hip Flexor Side Bend" },
  { id: "st_fb_37", name: "Adductor Rockbacks im Vierfüßlerstand (Dynamischer Leisten-Öffner)", category: "dynamic", targetSplit: ["gk", "fullbody", "uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "kampfsport", "athletik"], muscleGroup: "Adduktoren, innere Oberschenkel & Hüftbeweglichkeit", duration: "2× 12 langsame Wdh. / Seite", cue: "Ein Bein gestreckt zur Seite abstellen (Fußsohle flach), Rücken gerade halten und Gesäß langsam Richtung hintere Ferse zurückschieben.", link: "Adductor Rockbacks Mobility" },
  { id: "st_fb_38", name: "Shin-Box-Hüftwechsel mit Aufstehen (Aktive 90/90 Hüftkraft)", category: "dynamic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "kampfsport", "athletik"], muscleGroup: "Hüft-Innen-/Außenrotatoren & Gluteus Medius", duration: "2× 8 Wechsel", cue: "Aus dem 90/90-Sitz möglichst ohne Hände auf die andere Seite rotieren und durch Gesäßspannung in den hohen Kniestand aufrichten.", link: "Shin Box Hip Mobility Flow" },
  { id: "st_fb_39", name: "Becken-Kippung & Segmentale Schulterbrücke (LWS-Mobilisation)", category: "dynamic", targetSplit: ["gk", "fullbody", "uk"], targetFocus: ["ruecken", "huefte", "fullbody"], muscleGroup: "Lendenwirbelsäule, Beckenboden & Gesäß", duration: "2× 12 langsame Wdh.", cue: "Wirbel für Wirbel vom Steißbein aus nach oben in die Brücke aufrollen und genauso langsam wieder ablegen.", link: "Segmental Pelvic Tilt Bridge" },
  { id: "st_fb_40", name: "Child's Pose mit Seit-Wanderung (Balasana Lateral Lat-Release)", category: "yoga", targetSplit: ["gk", "fullbody", "ok", "pull"], targetFocus: ["ruecken", "schulter", "yoga", "fullbody"], muscleGroup: "Latissimus, unterer Rücken & Schulterkapsel", duration: "2× 45 Sek. / Seite", cue: "Gesäß auf den Fersen lassen, Hände weit nach vorn und dann bogenförmig nach links/rechts wandern; tief in die gedehnte Seite atmen.", link: "Childs Pose Side Stretch Yoga" },
  { id: "st_fb_41", name: "Knie-zur-Brust-Kreisen in Rückenlage (Sanfte ISG- & LWS-Entlastung)", category: "classic", targetSplit: ["gk", "fullbody", "uk"], targetFocus: ["ruecken", "huefte", "yoga"], muscleGroup: "Lendenwirbelsäule, Iliosakralgelenk & unterer Rücken", duration: "2× 45 Sek.", cue: "Beide Knie locker umfassen und kleine, langsame Kreise über das Kreuzbein ziehen – ideal nach langem Stehen oder Kreuzheben.", link: "Knees to Chest Lower Back Release" },
  { id: "st_fb_42", name: "Tiefer Hocke-Sitz (Deep Asian Squat Hold mit Ellbogen-Druck)", category: "dynamic", targetSplit: ["gk", "fullbody", "uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "athletik", "fullbody"], muscleGroup: "Sprunggelenk, Hüftkapsel, Adduktoren & BWS", duration: "2× 60 Sek.", cue: "Fersen flach am Boden (ggf. leicht erhöht), Ellbogen drücken sanft die Knie nach außen, Brustbein aufrecht halten.", link: "Deep Squat Hold Mobility" },
  { id: "st_fb_43", name: "Soleus-Wadendehnung mit gebeugtem Knie an der Wand (Tiefe Wade)", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "athletik"], muscleGroup: "Musculus Soleus & Achillessehne", duration: "2× 45 Sek. / Seite", cue: "Hinteres Bein leicht angewinkelt lassen, Ferse fest am Boden halten und Knie Richtung Wand schieben – trifft die tiefe Schollenmuskulatur.", link: "Bent Knee Soleus Calf Stretch" },
  { id: "st_fb_44", name: "Stehende Gastrocnemius-Wadendehnung an Wand oder Stufe", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "athletik"], muscleGroup: "Zwillingswadenmuskel (Gastrocnemius) & Achillessehne", duration: "2× 45 Sek. / Seite", cue: "Hinteres Bein komplett durchstrecken, Fußspitze zeigt gerade nach vorn und Ferse aktiv in den Boden drücken.", link: "Standing Calf Wall Stretch" },
  { id: "st_fb_45", name: "Zehenspitzen-Sitz & Plantarfaszien-Stretch (Fußgewölbe-Pflege)", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "athletik", "kampfsport"], muscleGroup: "Plantarfaszie, Großzehengrundgelenk & Fußsohle", duration: "2× 30–40 Sek.", cue: "Zehen im Kniestand umklappen und Gewicht kontrolliert auf die Fersen verlagern; bei starker Spannung Hände vorn abstützen.", link: "Toe Sit Plantar Fascia Stretch" },
  { id: "st_fb_46", name: "Halbkniender Hamstring-Floss (Aktive Beinrückseiten-Mobilisation)", category: "dynamic", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["beine", "huefte", "athletik"], muscleGroup: "Ischiocrurale Muskulatur (Hamstrings) & Ischias-Gleitbahn", duration: "2× 12 Wdh. / Seite", cue: "Aus dem Ausfallschritt Gesäß zurückschieben, vorderes Bein strecken, Fußspitze aktiv heranziehen und wieder nach vorn fließen.", link: "Half Kneeling Hamstring Floss" },
  { id: "st_fb_47", name: "Stehender Quadrizeps-Stretch mit aktiver Becken-Aufrichtung", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "huefte"], muscleGroup: "Quadrizeps (Rectus Femoris) & vorderer Oberschenkel", duration: "2× 45 Sek. / Seite", cue: "Ferse zum Gesäß ziehen, Knie eng beieinander lassen und Becken bewusst nach vorn kippen, statt ins Hohlkreuz zu fallen.", link: "Standing Quad Stretch Posterior Pelvic Tilt" },
  { id: "st_fb_48", name: "TFL- & seitlicher Oberschenkel-Stretch im Stand (Knie-Entlastung)", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "huefte", "athletik"], muscleGroup: "Tensor Fasciae Latae (TFL), äußere Hüfte & Tractus Iliotibialis", duration: "2× 40 Sek. / Seite", cue: "Hinteres Bein hinter dem Standbein kreuzen, Hüfte sanft zur Seite herausschieben und Oberkörper leicht gegenneigen.", link: "Standing TFL IT Band Stretch" },
  { id: "st_fb_49", name: "Knie-Kreisen & Patella-Warm-Up im geschlossenen Stand", category: "dynamic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["beine", "athletik"], muscleGroup: "Kniegelenk-Synovia, Sprunggelenk & Waden", duration: "2× 10 Kreise je Richtung", cue: "Füße eng nebeneinander, Hände locker oberhalb der Kniescheiben und weiche, schmerzfreie Kreise zeichnen.", link: "Knee Circles Joint Warmup" },
  { id: "st_fb_50", name: "Wall Slides / Wand-Engel für schmerzfreie Überkopf-Beweglichkeit", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "push"], targetFocus: ["schulter", "ruecken", "athletik"], muscleGroup: "Unterer Trapezius, Außenrotatoren & Brustwirbelsäule", duration: "2× 10 langsame Wdh.", cue: "Unterer Rücken, Ellbogen und Handrücken möglichst an der Wand halten und Arme langsam vom W ins Y nach oben schieben.", link: "Wall Slides Overhead Mobility" },
  { id: "st_fb_51", name: "Schulter-Pass-Throughs / Dislocates mit Besenstiel oder Handtuch", category: "dynamic", targetSplit: ["gk", "fullbody", "ok", "push", "pull"], targetFocus: ["schulter", "ruecken", "athletik"], muscleGroup: "Pectoralis, vordere Schulterkapsel & BWS", duration: "2× 12 Wdh.", cue: "Sehr weit greifen, Arme gestreckt lassen und langsam über den Kopf nach hinten und wieder vor führen – ohne die Schultern hochzuziehen.", link: "Shoulder Dislocates Stick Towel" },
  { id: "st_fb_52", name: "Prone Swimmer Hover (Aktive 360°-Schulter-Innen- & Außenrotation)", category: "dynamic", targetSplit: ["ok", "push", "pull"], targetFocus: ["schulter", "ruecken", "athletik"], muscleGroup: "Rotatorenmanschette, hintere Schulter & Schulterblatt-Stabilität", duration: "2× 8 langsame Wdh.", cue: "In Bauchlage Arme über Kopf abheben, gestreckt im großen Bogen nach hinten führen und Handrücken knapp über dem unteren Rücken ablegen.", link: "Prone Swimmer Shoulder Mobility" },
  { id: "st_fb_53", name: "Pec-Minor-Eckdehnung (Hoher V-Winkel gegen vorgezogene Schultern)", category: "classic", targetSplit: ["ok", "push"], targetFocus: ["schulter", "ruecken"], muscleGroup: "Kleiner Brustmuskel (Pectoralis Minor) & vordere Schulter", duration: "2× 45 Sek.", cue: "In einer Zimmerecke Unterarme oberhalb Schulterhöhe anlegen und Brustbein sanft nach vorn lehnen, ohne den Kopf vorzuschieben.", link: "Corner Pec Minor Stretch" },
  { id: "st_fb_54", name: "Kuhgesicht-Arme / Handtuch-Stretch hinter dem Rücken (Gomukhasana)", category: "yoga", targetSplit: ["ok", "push", "pull"], targetFocus: ["schulter", "arme", "yoga"], muscleGroup: "Trizeps, Innenrotatoren & vordere/hintere Schulterkapsel", duration: "2× 45 Sek. / Seite", cue: "Eine Hand von oben zwischen die Schulterblätter, die andere von unten dagegenführen – bei Abstand einfach ein Handtuch als Brücke greifen.", link: "Gomukhasana Arms Towel Shoulder Stretch" },
  { id: "st_fb_55", name: "Wand-Bizeps- & vordere Schulter-Dehnung (Handfläche flach nach hinten)", category: "classic", targetSplit: ["ok", "pull", "push"], targetFocus: ["arme", "schulter"], muscleGroup: "Bizeps Brachii, lange Bizepssehne & vorderer Delta", duration: "2× 40 Sek. / Seite", cue: "Handfläche auf Schulterhöhe flach an die Wand legen (Finger zeigen nach hinten) und Oberkörper langsam wegdrehen.", link: "Wall Bicep Anterior Deltoid Stretch" },
  { id: "st_fb_56", name: "Adlerarme (Garudasana Arms – Raum zwischen den Schulterblättern)", category: "yoga", targetSplit: ["gk", "fullbody", "ok", "pull"], targetFocus: ["schulter", "ruecken", "yoga"], muscleGroup: "Rhomboiden, hinterer Delta & oberer Rücken", duration: "2× 40 Sek. / Seite", cue: "Arme vor der Brust umeinander wickeln, Ellbogen auf Schulterhöhe anheben und Hände sanft vom Gesicht wegschieben.", link: "Eagle Arms Stretch Upper Back" },
  { id: "st_fb_57", name: "Vierfüßler-Unterarm- & Handgelenk-Rotationen (Stütz- & Push-Up-Prehab)", category: "dynamic", targetSplit: ["ok", "push", "athletik"], targetFocus: ["arme", "schulter", "athletik"], muscleGroup: "Handgelenk-Flexoren, Extensoren & Gelenkkapsel", duration: "2× 45 Sek.", cue: "Im Vierfüßlerstand Finger abwechselnd nach vorn, außen und zu den Knien drehen und sanft das Gewicht kreisen lassen.", link: "Wrist Mobility Routine Quadruped" },
  { id: "st_fb_58", name: "Dynamische Beinschwünge vorwärts & seitwärts (Kampfsport & Sprint-Prep)", category: "dynamic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["kampfsport", "athletik", "beine", "huefte"], muscleGroup: "Hamstrings, Hüftbeuger & Adduktoren", duration: "2× 12 Schwünge / Seite", cue: "Mit einer Hand an der Wand locker stützen, Rumpf stabil halten und das Bein kontrolliert von klein nach hoch schwingen.", link: "Dynamic Leg Swings Warmup" },
  { id: "st_fb_59", name: "Pancake Stretch im weiten Grätschsitz (Kampfsport & Adduktoren)", category: "classic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["huefte", "beine", "kampfsport", "yoga"], muscleGroup: "Adduktoren, Hamstrings & Hüftbeweglichkeit", duration: "2× 60 Sek.", cue: "Aufrecht auf den Sitzbeinhöckern sitzen (ggf. gefaltetes Handtuch unters Gesäß), Zehen nach oben ziehen und mit langem Rücken nach vorn neigen.", link: "Seated Pancake Stretch Mobility" },
  { id: "st_fb_60", name: "Kick-Chamber & Hüft-Öffner im Stand (Balance & High-Kick-Mobilität)", category: "dynamic", targetSplit: ["uk", "beine", "athletik"], targetFocus: ["kampfsport", "huefte", "athletik"], muscleGroup: "Hüftabduktoren, Hüftbeuger & Standbein-Stabilität", duration: "2× 8 kontrollierte Öffnungen / Seite", cue: "Knie hoch zur Brust ziehen, kontrolliert seitlich weit öffnen (wie beim Tor-Öffnen) und langsam absenken.", link: "Standing Hip Open the Gate Mobility" },
  { id: "st_fb_61", name: "Dynamischer Ausfallschritt mit Arm-Streckung & Oberkörper-Drehung", category: "dynamic", targetSplit: ["gk", "fullbody", "athletik"], targetFocus: ["athletik", "fullbody", "huefte", "ruecken"], muscleGroup: "Hüftbeuger, Brustwirbelsäule, Gesäß & Schultern", duration: "2× 8 Schritte / Seite", cue: "Großer Ausfallschritt nach vorn, beide Arme hoch zur Decke ziehen und über das vordere Knie sanft aufdrehen.", link: "Lunge With Twist Overhead Reach" },
  { id: "st_fb_62", name: "Legs-Up-The-Wall (Viparita Karani – Beine-Hoch-Regeneration)", category: "yoga", targetSplit: ["gk", "fullbody", "uk", "beine"], targetFocus: ["beine", "ruecken", "yoga", "fullbody"], muscleGroup: "Venöser Rückfluss, untere Rücken-Entlastung & Nervensystem", duration: "1× 3–5 Min.", cue: "Gesäß nah an die Wand rutschen, Beine entspannt hochlegen, Arme seitlich öffnen und ruhig durch die Nase atmen – perfekt nach Beintag oder Schicht.", link: "Legs Up The Wall Pose Recovery" },
  { id: "st_fb_63", name: "Box-Breathing 4-4-4-4 in Rückenlage (Runterfahren nach Training/Schicht)", category: "yoga", targetSplit: ["gk", "fullbody"], targetFocus: ["yoga", "fullbody", "ruecken"], muscleGroup: "Zwerchfell, Vagusnerv & Parasympathikus-Aktivierung", duration: "1× 3 Min. (ca. 10 Zyklen)", cue: "4 Sek. tief in den Bauch einatmen, 4 Sek. halten, 4 Sek. langsam ausatmen, 4 Sek. leer halten – senkt Puls und Cortisol spürbar.", link: "Box Breathing Recovery Technique" },
  { id: "st_fb_64", name: "90/90 Zwerchfell-Rippenbogen-Atmung (Beine auf Stuhl/Sofa)", category: "yoga", targetSplit: ["gk", "fullbody"], targetFocus: ["ruecken", "yoga", "fullbody"], muscleGroup: "Zwerchfell, tiefe Rumpfmuskulatur & LWS-Entlastung", duration: "2× 8 tiefe Atemzüge", cue: "Unterschenkel im 90°-Winkel auf Stuhl oder Sofa ablegen, beim langen Ausatmen Rippenbogen sanft nach unten-innen sinken lassen.", link: "90 90 Breathing Rib Cage Reset" },
  { id: "st_fb_65", name: "Ganzkörper-Krokodil-Twist mit Arm-Bogen (Abend-Wirbelsäulen-Reset)", category: "yoga", targetSplit: ["gk", "fullbody"], targetFocus: ["ruecken", "huefte", "schulter", "yoga", "fullbody"], muscleGroup: "Gesamte Wirbelsäule, Brust, Gesäß & schräge Bauchmuskeln", duration: "2× 50 Sek. / Seite", cue: "In Rückenlage ein Knie über den Körper zur Gegenseite ablegen, den gegenüberliegenden Arm langsam im Halbkreis über den Kopf öffnen.", link: "Crocodile Twist Yoga Spine" }
];
;

/* ===== SOURCE: uebungen_art_beine.js ===== */
// ============================================================================
// RE:MK ÜBUNGS-DATENBANK - ÜBUNGSART: BEINE (QUADRIZEPS, GLUTEUS & UNILATERAL)
// Dateiname für zukünftige Übungen dieser Art: uebungen_art_beine.js
// ============================================================================
if (typeof exerciseDB === 'undefined') { window.exerciseDB = []; }

const uebungen_art_beine = [
  // --- KNIEBEUGE-MUSTER (leg_squat) ---
  { id: "ex_ab_sq1", name: "Safety-Bar / High-Bar Langhantel-Kniebeuge", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "High Bar Kniebeuge Ausführung" },
  { id: "ex_ab_sq2", name: "Pause-Squats (2 Sek. Stopp in der tiefen Position)", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Pause Squat Ausführung" },
  { id: "ex_ab_sq3", name: "Doppel-Kettlebell / Kurzhantel Front Squat", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Double Kettlebell Front Squat" },
  { id: "ex_ab_sq4", name: "Zercher Squats (Rumpf- & Beinkraft für Kampfsport/Athletik)", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Zercher Squat Technik" },
  { id: "ex_ab_sq5", name: "Fersen-erhöhte Cyclist Goblet Squats (Maximaler Quadrizeps-Fokus)", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["muskelaufbau"], link: "Heel Elevated Goblet Squat" },
  { id: "ex_ab_sq6", name: "Sumo-Squats mit Kurzhantel / Kettlebell (Adduktoren & Gluteus)", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Sumo Goblet Squat" },
  { id: "ex_t4_ab_sq7", name: "Spanische Kniebeuge (Spanish Squat mit Band – Extrem knieschonend!)", mechanic: "leg_squat", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Spanish Squat Patellasehne" },
  { id: "ex_ab_sq8", name: "Prisoner Jump Squats / Explosiv-Kniebeugen (Eigengewicht)", mechanic: "leg_squat", equip: ["bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Bodyweight Jump Squats" },
  { id: "ex_t4_ab_sq9", name: "Stuhl-/Bank-Aufstehen kontrolliert (Sit-to-Stand für Einsteiger/Senioren)", mechanic: "leg_squat", equip: ["bodyweight", "homegym", "gym"], goal: ["muskelaufbau", "kraft"], link: "Sit to Stand Squat" },

  // --- BEINPRESSE- & STRECK-MUSTER (leg_press) ---
  { id: "ex_ab_lp1", name: "Einbeinige Beinpresse (Single-Leg Press – Dysbalancen-Ausgleich)", mechanic: "leg_press", equip: ["gym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Einbeinige Beinpresse" },
  { id: "ex_ab_lp2", name: "Pendulum Squat / V-Squat Maschine", mechanic: "leg_press", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Pendulum Squat Maschine" },
  { id: "ex_ab_lp3", name: "Belt Squat (Hüftgürtel-Kniebeuge – 100% Wirbelsäulen-Entlastung!)", mechanic: "leg_press", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Belt Squat Ausführung" },
  { id: "ex_ab_lp4", name: "Beinstrecker-Maschine (Leg Extension mit 1s Spitzenkontraktion)", mechanic: "leg_press", equip: ["gym"], goal: ["muskelaufbau"], link: "Beinstrecker Maschine" },
  { id: "ex_ab_lp5", name: "Reverse Nordics (Exzentrische Quadrizeps-Dehnung & Knieschutz)", mechanic: "leg_press", equip: ["bodyweight", "homegym", "gym"], goal: ["muskelaufbau", "athletik"], link: "Reverse Nordic Curl" },
  { id: "ex_t4_ab_lp6", name: "Isometrischer Einbein-Wandsitz (Single-Leg Wall Sit – Patella-Reha)", mechanic: "leg_press", equip: ["bodyweight", "homegym", "gym"], goal: ["kraft", "athletik"], link: "Single Leg Wall Sit" },

  // --- UNILATERALE BEINÜBUNGEN (leg_uni) ---
  { id: "ex_ab_uni1", name: "Walking Lunges (Gehende Ausfallschritte mit Kurzhanteln)", mechanic: "leg_uni", equip: ["gym", "homegym"], goal: ["muskelaufbau", "athletik"], link: "Walking Lunges Kurzhanteln" },
  { id: "ex_ab_uni2", name: "Vorderfuß-erhöhte Split Squats (ATG Split Squat – Knie- & Hüftmobilität)", mechanic: "leg_uni", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "athletik"], link: "ATG Split Squat" },
  { id: "ex_ab_uni3", name: "Deficit Reverse Lunges (Ausfallschritt von Erhöhung)", mechanic: "leg_uni", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Deficit Reverse Lunge" },
  { id: "ex_ab_uni4", name: "Skater Squats (Freie einbeinige Kniebeuge nach hinten)", mechanic: "leg_uni", equip: ["bodyweight", "homegym"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Skater Squat Ausführung" },
  { id: "ex_t4_ab_uni5", name: "Poliquin Step-Downs (Exzentrische Knie-Stabilisation auf Stufe)", mechanic: "leg_uni", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Poliquin Step Down" },
  { id: "ex_ab_uni6", name: "Curtsy Lunges (Überkreuz-Ausfallschritt für Gluteus Medius)", mechanic: "leg_uni", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Curtsy Lunges" }
];

exerciseDB.push(...uebungen_art_beine);
;

/* ===== SOURCE: uebungen_art_hintere_kette.js ===== */
// ============================================================================
// RE:MK ÜBUNGS-DATENBANK - ÜBUNGSART: HINTERE KETTE (HAMSTRINGS, GLUTEUS & WADEN)
// Dateiname für zukünftige Übungen dieser Art: uebungen_art_hintere_kette.js
// ============================================================================
if (typeof exerciseDB === 'undefined') { window.exerciseDB = []; }

const uebungen_art_hintere_kette = [
  // --- HINGE / HÜFTSTRECKUNG (pull_hinge) ---
  { id: "ex_ahk_hg1", name: "Trap-Bar / Hex-Bar Kreuzheben (Rückenfreundliche Kraft-Basis)", mechanic: "pull_hinge", equip: ["gym", "homegym"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Trap Bar Deadlift" },
  { id: "ex_ahk_hg2", name: "Sumo-Kreuzheben (Breiter Stand – Fokus Adduktoren & Gluteus)", mechanic: "pull_hinge", equip: ["gym", "homegym"], goal: ["kraft", "muskelaufbau"], link: "Sumo Kreuzheben Technik" },
  { id: "ex_ahk_hg3", name: "B-Stance Rumänisches Kreuzheben (Versatz-Stand mit Kurzhanteln)", mechanic: "pull_hinge", equip: ["gym", "homegym"], goal: ["muskelaufbau", "athletik"], link: "B Stance RDL" },
  { id: "ex_ahk_hg4", name: "Einbeiniges Rumänisches Kreuzheben (Single-Leg RDL – Balance & Hamstrings)", mechanic: "pull_hinge", equip: ["gym", "homegym", "bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Single Leg RDL" },
  { id: "ex_t4_ahk_hg5", name: "Kabelzug Pull-Throughs (Hüftstreckung ohne axiale Rückenbelastung)", mechanic: "pull_hinge", equip: ["gym"], goal: ["muskelaufbau", "athletik"], link: "Cable Pull Through" },
  { id: "ex_ahk_hg6", name: "45° Hyperextensions / Back Extensions (Fokus Gluteus & Beinbeuger)", mechanic: "pull_hinge", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "45 Degree Back Extension Glutes" },
  { id: "ex_ahk_hg7", name: "Kettlebell Swings (Explosive Hüftstreckung & hintere Kette)", mechanic: "pull_hinge", equip: ["gym", "homegym"], goal: ["athletik", "kraft"], link: "Russian Kettlebell Swing" },
  { id: "ex_t4_ahk_hg8", name: "Frog Pumps & Glute Bridge March (Beckenboden- & rückenschonend)", mechanic: "pull_hinge", equip: ["bodyweight", "homegym", "gym"], goal: ["muskelaufbau", "athletik"], link: "Glute Bridge March" },

  // --- BEINBEUGER / KNIEBEUGUNG (leg_curl) ---
  { id: "ex_ahk_lc1", name: "Liegende Beinbeuger-Maschine (Lying Leg Curl)", mechanic: "leg_curl", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Lying Leg Curl Maschine" },
  { id: "ex_ahk_lc2", name: "Sitzende Beinbeuger-Maschine (Seated Leg Curl – Maximale Dehnung)", mechanic: "leg_curl", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Seated Leg Curl" },
  { id: "ex_ahk_lc3", name: "Swiss-Ball / Pezziball Hamstring Curls (Hüfte gestreckt)", mechanic: "leg_curl", equip: ["gym", "homegym"], goal: ["muskelaufbau", "athletik"], link: "Stability Ball Hamstring Curl" },
  { id: "ex_ahk_lc4", name: "Kurzhantel-Beinbeugen zwischen den Füßen (Liegend auf Bank)", mechanic: "leg_curl", equip: ["homegym", "gym"], goal: ["muskelaufbau"], link: "Dumbbell Leg Curl" },
  { id: "ex_t4_ahk_lc5", name: "Isometrische Hamstring-Brücke (Fersen-Druck in 30° & 90° Kniewinkel)", mechanic: "leg_curl", equip: ["bodyweight", "homegym", "gym"], goal: ["kraft", "athletik"], link: "Isometric Hamstring Bridge" },

  // --- WADEN & SPRUNGGELENK (leg_calf) ---
  { id: "ex_ahk_cf1", name: "Sitzendes Wadenheben (Seated Calf Raise – Fokus Schollenmuskel/Soleus)", mechanic: "leg_calf", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Sitzendes Wadenheben" },
  { id: "ex_ahk_cf2", name: "Wadenheben an der 45°-Beinpresse (Große Dehnung)", mechanic: "leg_calf", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Calf Press Leg Press" },
  { id: "ex_t4_ahk_cf3", name: "Tibialis Raises an der Wand (Schienbein-Stärkung gegen Schienbeinkantensyndrom)", mechanic: "leg_calf", equip: ["bodyweight", "homegym", "gym"], goal: ["athletik", "muskelaufbau"], link: "Tibialis Raise Wall" },
  { id: "ex_ahk_cf4", name: "Pogo-Hops & gebeugtes Soleus-Wadenheben an der Stufe (Achillessehnen-Stabi)", mechanic: "leg_calf", equip: ["bodyweight", "homegym", "gym"], goal: ["athletik", "muskelaufbau"], link: "Bent Knee Calf Raise" }
];

exerciseDB.push(...uebungen_art_hintere_kette);
;

/* ===== SOURCE: uebungen_art_push.js ===== */
// ============================================================================
// RE:MK ÜBUNGS-DATENBANK - ÜBUNGSART: PUSH (BRUST, SCHULTERN & TRIZEPS)
// Dateiname für zukünftige Übungen dieser Art: uebungen_art_push.js
// ============================================================================
if (typeof exerciseDB === 'undefined') { window.exerciseDB = []; }

const uebungen_art_push = [
  // --- HORIZONTAL DRÜCKEN (push_horiz) ---
  { id: "ex_ap_ph1", name: "Kurzhantel-Flachbankdrücken (Volle Dehnung & symmetrische Kraft)", mechanic: "push_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Kurzhantel Bankdrücken" },
  { id: "ex_ap_ph2", name: "Langhantel-Schrägbankdrücken (Fokus obere Brust & Schlüsselbeinanteil)", mechanic: "push_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Langhantel Schrägbankdrücken" },
  { id: "ex_ap_ph3", name: "Dips am Holm (Leicht vorgebeugt – Brust- & Trizeps-Kraft)", mechanic: "push_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Chest Dips Ausführung" },
  { id: "ex_ap_ph4", name: "Konvergierende Schräg-Brustpresse (Plate-Loaded / Maschine)", mechanic: "push_horiz", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Incline Chest Press Machine" },
  { id: "ex_t4_ap_ph5", name: "Spoto-Press / Neutralgriff-Kurzhanteldrücken (15° Schrägbank – Schulterschonend)", mechanic: "push_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Neutral Grip Dumbbell Press" },
  { id: "ex_ap_ph6", name: "Deficit Push-Ups auf Griffen / Hanteln + 2s Pause unten", mechanic: "push_horiz", equip: ["bodyweight", "homegym"], goal: ["muskelaufbau", "athletik"], link: "Deficit Push Ups" },
  { id: "ex_ap_ph7", name: "Archer Push-Ups (Bogenschieß-Liegestütze – Einarmige Progression)", mechanic: "push_horiz", equip: ["bodyweight"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Archer Push Ups" },
  { id: "ex_t4_ap_ph8", name: "Erhöhte Liegestütze an Bank/Wand mit Schulterblatt-Plus (Einsteiger/Reha)", mechanic: "push_horiz", equip: ["bodyweight", "homegym", "gym"], goal: ["muskelaufbau", "athletik"], link: "Incline Push Up Scapula" },

  // --- VERTIKAL / ÜBERKOPF DRÜCKEN (push_vert) ---
  { id: "ex_ap_pv1", name: "Arnold Press (Kurzhantel-Schulterdrücken mit Rotation)", mechanic: "push_vert", equip: ["gym", "homegym"], goal: ["muskelaufbau"], link: "Arnold Press Ausführung" },
  { id: "ex_ap_pv2", name: "Schulterpresse Maschine (Neutral- oder Obergriff)", mechanic: "push_vert", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Shoulder Press Machine" },
  { id: "ex_ap_pv3", name: "Push Press (Explosives Überkopfdrücken aus den Beinen)", mechanic: "push_vert", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Push Press Langhantel" },
  { id: "ex_t4_ap_pv4", name: "Halb-kniendes Einarm-Kurzhanteldrücken im Neutralgriff (Core & Schulter-Stabi)", mechanic: "push_vert", equip: ["gym", "homegym"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Half Kneeling Dumbbell Press" },
  { id: "ex_ap_pv5", name: "Z-Press (Sitzendes Überkopfdrücken am Boden – 100% Rumpfkraft)", mechanic: "push_vert", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Z Press Ausführung" },
  { id: "ex_ap_pv6", name: "Füße-erhöhte Pike Push-Ups / Wall Handstand Push-Up Progression", mechanic: "push_vert", equip: ["bodyweight", "homegym"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Elevated Pike Push Up" },

  // --- PUSH ISOLATION: BRUST, SEITLICHE SCHULTER & TRIZEPS (push_iso) ---
  { id: "ex_ap_pi1", name: "Kabelzug-Seitenheben hinter dem Körper (Konstante Spannung)", mechanic: "push_iso", equip: ["gym"], goal: ["muskelaufbau"], link: "Cable Lateral Raise" },
  { id: "ex_ap_pi2", name: "Überkopf-Trizepsstrecken am Kabelzug (Seil / Katana-Extensions)", mechanic: "push_iso", equip: ["gym"], goal: ["muskelaufbau"], link: "Overhead Cable Tricep Extension" },
  { id: "ex_ap_pi3", name: "Butterfly / Cable Cross-Over (Brust-Isolation in voller Dehnung)", mechanic: "push_iso", equip: ["gym"], goal: ["muskelaufbau"], link: "Cable Crossover Brust" },
  { id: "ex_ap_pi4", name: "Enges Bankdrücken (Close-Grip Bench Press für Trizeps-Masse & Kraft)", mechanic: "push_iso", equip: ["gym", "homegym"], goal: ["kraft", "muskelaufbau"], link: "Close Grip Bench Press" },
  { id: "ex_ap_pi5", name: "Schrägbank-Seitenheben (Incline Lateral Raises mit Kurzhanteln)", mechanic: "push_iso", equip: ["gym", "homegym"], goal: ["muskelaufbau"], link: "Incline Lateral Raise" },
  { id: "ex_ap_pi6", name: "Bodyweight Trizeps-Extensions an Stange / Tischkante", mechanic: "push_iso", equip: ["homegym", "gym"], goal: ["muskelaufbau", "athletik"], link: "Bodyweight Tricep Extension" }
];

exerciseDB.push(...uebungen_art_push);
;

/* ===== SOURCE: uebungen_art_pull.js ===== */
// ============================================================================
// RE:MK ÜBUNGS-DATENBANK - ÜBUNGSART: PULL (RÜCKEN, LATISSIMUS, BIZEPS & PREHAB)
// Dateiname für zukünftige Übungen dieser Art: uebungen_art_pull.js
// ============================================================================
if (typeof exerciseDB === 'undefined') { window.exerciseDB = []; }

const uebungen_art_pull = [
  // --- VERTIKAL ZIEHEN (pull_vert) ---
  { id: "ex_apl_pv1", name: "Latzug im engen Neutral-/Parallelgriff", mechanic: "pull_vert", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Neutral Grip Lat Pulldown" },
  { id: "ex_apl_pv2", name: "Untergriff-Klimmzüge (Chin-Ups – Maximaler Lat- & Bizeps-Reiz)", mechanic: "pull_vert", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Chin Ups Ausführung" },
  { id: "ex_apl_pv3", name: "Einarmiger Latzug am Kabel (Iliac-Lat-Fokus)", mechanic: "pull_vert", equip: ["gym"], goal: ["muskelaufbau"], link: "Single Arm Lat Pulldown" },
  { id: "ex_apl_pv4", name: "Gestrickte Überzüge am Kabelzug (Straight-Arm Lat Pulldowns)", mechanic: "pull_vert", equip: ["gym"], goal: ["muskelaufbau", "athletik"], link: "Straight Arm Pulldown" },
  { id: "ex_t4_apl_pv5", name: "Exzentrische Klimmzüge (5 Sek. Ablassen) oder Band-gestützte Klimmzüge", mechanic: "pull_vert", equip: ["gym", "homegym"], goal: ["kraft", "muskelaufbau"], link: "Eccentric Pull Ups" },

  // --- HORIZONTAL RUDERN (pull_horiz) ---
  { id: "ex_apl_ph1", name: "T-Bar Rudern / Brustgestütztes Maschinen-Rudern (Oberer Rücken)", mechanic: "pull_horiz", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Chest Supported T Bar Row" },
  { id: "ex_t4_apl_ph2", name: "Helms Row / Beidarmiges Kurzhantel-Rudern bäuchlings auf Schrägbank (100% Rückenschonend)", mechanic: "pull_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Chest Supported Dumbbell Row" },
  { id: "ex_apl_ph3", name: "Pendlay Rows (Explosives Langhantel-Rudern vom Boden)", mechanic: "pull_horiz", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Pendlay Row Technik" },
  { id: "ex_apl_ph4", name: "Meadows Rows / Einarmiges Landmine-Rudern", mechanic: "pull_horiz", equip: ["gym", "homegym"], goal: ["muskelaufbau", "kraft"], link: "Meadows Row" },
  { id: "ex_apl_ph5", name: "Gorilla Rows (Wechselseitiges Kettlebell-/Kurzhantel-Rudern aus stabilem Stand)", mechanic: "pull_horiz", equip: ["gym", "homegym"], goal: ["athletik", "muskelaufbau"], link: "Gorilla Row" },
  { id: "ex_apl_ph6", name: "Einarmiges Tisch-/Sling-Rudern mit Rumpf-Anti-Rotation", mechanic: "pull_horiz", equip: ["bodyweight", "homegym"], goal: ["athletik", "kraft"], link: "Single Arm Inverted Row" },

  // --- PULL ISOLATION: BIZEPS, HINTERE SCHULTER & ROTATORENMANSCHETTE (pull_iso) ---
  { id: "ex_apl_pi1", name: "Incline Dumbbell Curls (Schrägbank-Bizepscurls in voller Dehnung)", mechanic: "pull_iso", equip: ["gym", "homegym"], goal: ["muskelaufbau"], link: "Incline Dumbbell Curl" },
  { id: "ex_apl_pi2", name: "Preacher Curls (Scottbank-Curls mit SZ-Stange / Kurzhantel / Maschine)", mechanic: "pull_iso", equip: ["gym", "homegym"], goal: ["muskelaufbau"], link: "Preacher Curl" },
  { id: "ex_apl_pi3", name: "Reverse Flys (Maschine / Kabelzug / Vorgebeugt für hintere Schulter)", mechanic: "pull_iso", equip: ["gym", "homegym"], goal: ["muskelaufbau", "athletik"], link: "Reverse Flys Ausführung" },
  { id: "ex_apl_pi4", name: "Bayesian Cable Curls (Bizepscurls am Kabelzug hinter dem Körper)", mechanic: "pull_iso", equip: ["gym"], goal: ["muskelaufbau"], link: "Bayesian Cable Curl" },
  { id: "ex_t4_apl_pi5", name: "Cuban Rotations / Externe Schulter-Außenrotation (Impingement-Schutz)", mechanic: "pull_iso", equip: ["gym", "homegym", "bodyweight"], goal: ["athletik", "muskelaufbau"], link: "External Shoulder Rotation Exercise" },
  { id: "ex_apl_pi6", name: "Zottman Curls (Bizeps + brachioradialis & Unterarm-Griffkraft)", mechanic: "pull_iso", equip: ["gym", "homegym"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Zottman Curl" }
];

exerciseDB.push(...uebungen_art_pull);
;

/* ===== SOURCE: uebungen_art_core.js ===== */
// ============================================================================
// RE:MK ÜBUNGS-DATENBANK - ÜBUNGSART: CORE (RUMPFSTABILITÄT, ROTATION & REHA)
// Dateiname für zukünftige Übungen dieser Art: uebungen_art_core.js
// ============================================================================
if (typeof exerciseDB === 'undefined') { window.exerciseDB = []; }

const uebungen_art_core = [
  // --- ANTI-EXTENSION & ISOMETRISCHE STABILITÄT (core_iso) ---
  { id: "ex_ac_ci1", name: "Body-Saw Plank / Plank mit Vor- & Rückschub", mechanic: "core_iso", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Body Saw Plank" },
  { id: "ex_ac_ci2", name: "Plank Pull-Through (Unterarmstütz mit Gewicht-Durchzug)", mechanic: "core_iso", equip: ["gym", "homegym"], goal: ["athletik", "muskelaufbau"], link: "Plank Pull Through" },
  { id: "ex_ac_ci3", name: "Bear Crawl Hold & Shoulder Taps (Bärenstütz-Stabilisation)", mechanic: "core_iso", equip: ["gym", "homegym", "bodyweight"], goal: ["athletik", "muskelaufbau"], link: "Bear Plank Shoulder Taps" },
  { id: "ex_ac_ci4", name: "Hollow-Body Hold (Turn-Rumpfspannung für maximale Kraftübertragung)", mechanic: "core_iso", equip: ["gym", "homegym", "bodyweight"], goal: ["kraft", "athletik"], link: "Hollow Body Hold" },
  { id: "ex_t4_ac_ci5", name: "360°-Zwerchfell-Atmung & Transversus-Aktivierung im Vierfüßlerstand (Postpartum)", mechanic: "core_iso", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Postpartum Core Breathing" },

  // --- FLEXION & ANTERIORE BAUCHKETTE (core_flex) ---
  { id: "ex_ac_cf1", name: "Cable Crunch (Kniendes Bauchpressen am Kabelzug)", mechanic: "core_flex", equip: ["gym"], goal: ["muskelaufbau", "kraft"], link: "Kneeling Cable Crunch" },
  { id: "ex_ac_cf2", name: "Ab-Wheel Rollouts (Bauchroller – Extreme exzentrische Rumpfkraft)", mechanic: "core_flex", equip: ["gym", "homegym"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Ab Wheel Rollout" },
  { id: "ex_ac_cf3", name: "Reverse Crunches auf Bank/Boden (Fokus unterer Bauch ohne Hüftbeuger-Zug)", mechanic: "core_flex", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau"], link: "Reverse Crunch Ausführung" },
  { id: "ex_ac_cf4", name: "McGill Curl-Up (Wirbelsäulen-neutrales Bauchtraining bei empfindlichem Rücken)", mechanic: "core_flex", equip: ["gym", "homegym", "bodyweight"], goal: ["kraft", "muskelaufbau", "athletik"], link: "McGill Curl Up" },
  { id: "ex_t4_ac_cf5", name: "Heel Slides & Toe-Taps in Rückenlage (Rektusdiastase- & Beckenboden-sicher)", mechanic: "core_flex", equip: ["gym", "homegym", "bodyweight"], goal: ["muskelaufbau", "athletik"], link: "Postpartum Heel Slides" },

  // --- ANTI-ROTATION, ROTATION & LATERALE KETTE (core_rot) ---
  { id: "ex_ac_cr1", name: "Suitcase Carry (Einarmiges Tragen für schräge Bauchmuskeln & Quadratus Lumborum)", mechanic: "core_rot", equip: ["gym", "homegym"], goal: ["kraft", "athletik"], link: "Suitcase Carry" },
  { id: "ex_ac_cr2", name: "Kabelzug Woodchoppers (Holzhacker von oben/unten für Rotationskraft)", mechanic: "core_rot", equip: ["gym"], goal: ["athletik", "muskelaufbau"], link: "Cable Woodchopper" },
  { id: "ex_ac_cr3", name: "Landmine Rotations (Full-Contact Twist für Kampfsport & Wurfkraft)", mechanic: "core_rot", equip: ["gym", "homegym"], goal: ["athletik", "kraft"], link: "Landmine Rotation" },
  { id: "ex_ac_cr4", name: "Copenhagen Side Plank (Seitstütz + Adduktoren-Schutz für Spielsportler)", mechanic: "core_rot", equip: ["gym", "homegym", "bodyweight"], goal: ["athletik", "kraft", "muskelaufbau"], link: "Copenhagen Plank" },
  { id: "ex_t4_ac_cr5", name: "Stehender Band-/Wand-Pallof-Press (Sanfte Anti-Rotation für Senioren/Rückbildung)", mechanic: "core_rot", equip: ["gym", "homegym"], goal: ["muskelaufbau", "athletik"], link: "Pallof Press Band" }
];

exerciseDB.push(...uebungen_art_core);
;

/* ===== SOURCE: uebungen_calisthenics_freeletics.js ===== */
// ============================================================================
// RE:MK MASTER-DATENBANK: CALISTHENICS, STREET-WORKOUT & FREELETICS (v23.2)
// 88 spezialisierte Übungen – strikt getrennt nach Trainings-Umgebung (calSpot):
// - "park": Calisthenics-Park / Street-Workout Anlage (Klimmzugstange, Parallelbarren,
//           niedrige Stange, Monkey-Bars, Park-Stufen – OHNE Wohnzimmer-Begriffe!)
// - "freeletics_mat": Freeletics 2x2m Matte / Sportplatz (100% OHNE Stange & OHNE Geräte!)
// - "home_bars_rings": Zuhause mit Klimmzugstange, Dip-Barren oder Turnringen
// - "home_improvised": Zuhause ohne Sportgeräte (Tischkante, Stühle, Handtuch, Tür)
// ============================================================================

var uebungen_calisthenics_freeletics = [
  // ==========================================================================
  // 1. HORIZONTAL PUSH (push_horiz) – Brust, vordere Schulter, Planche & Dips
  // ==========================================================================
  { id: "ex_cf_ph1", name: "Parallel-Bar Dips (Tiefe Calisthenics-Dips am Parallelbarren mit Vorneige)", mechanic: "push_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Calisthenics Parallel Bar Dips" },
  { id: "ex_cf_ph2", name: "Straight-Bar Dips (Dips auf der geraden Stange – Muscle-Up Übergangskraft)", mechanic: "push_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Straight Bar Dips Calisthenics" },
  { id: "ex_cf_ph3", name: "Archer Push-Ups (Bogenschieß-Liegestütze – Unilaterale Brust- & Stützkraft)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Archer Push Ups Calisthenics" },
  { id: "ex_cf_ph4", name: "Pseudo-Planche Push-Ups mit 2s Vorneige-Hold (Extremer Brust- & Schulter-Hebel)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Pseudo Planche Push Up" },
  { id: "ex_cf_ph5", name: "Explosive Clap Push-Ups / Plyo-Liegestütze (Schnellkraft & Fast-Twitch-Fasern)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["athletik", "kraft", "muskelaufbau"], link: "Clap Push Ups Explosive" },
  { id: "ex_cf_ph6", name: "Typewriter Push-Ups (Seitliches Gleiten tief über dem Boden – Volle Brustdehnung)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Typewriter Push Up Calisthenics" },
  { id: "ex_cf_ph7", name: "HIIT-Bodyweight Burpees & Sprawl-Push-Ups (High-Output Ganzkörper-Kraftausdauer)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau"], link: "Freeletics Burpee Technique" },
  { id: "ex_cf_ph8", name: "HIIT-Bodyweight Hand-Release Push-Ups (Brust komplett ablegen & explosiv abdrücken)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Hand Release Push Ups Freeletics" },
  { id: "ex_cf_ph9", name: "One-Arm Push-Up Progression (Einarmige Liegestütze am niedrigen Barren oder Boden)", mechanic: "push_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "One Arm Push Up Progression" },
  { id: "ex_cf_ph10", name: "Deep Deficit Push-Ups an niedrigen Park-Barren / Parallettes (Maximale Dehnung)", mechanic: "push_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft"], link: "Deficit Push Ups Parallettes" },
  { id: "ex_cf_ph11", name: "Chair / Bench Dips mit Vorneige (Tiefe Stütz-Dips an zwei Stühlen/Bänken)", mechanic: "push_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "kraft"], link: "Chair Dips Chest Bodyweight" },
  { id: "ex_t4_cf_ph12", name: "Incline Scapula-Plus Push-Ups im 3-2-1 Tempo (Einsteiger & Schulterschonend)", mechanic: "push_horiz", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Incline Scapula Push Up" },

  // ==========================================================================
  // 2. VERTIKAL PUSH (push_vert) – Überkopf-Kraft, Handstand-Skills & Schulter
  // ==========================================================================
  { id: "ex_cf_pv1", name: "Wall / Pole Handstand Push-Ups (HSPU – Königsklasse für Überkopf-Schulterkraft)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Wall Handstand Push Up" },
  { id: "ex_cf_pv2", name: "Elevated Strict Pike Push-Ups (Füße auf niedriger Stange/Bank – 3-1-1 Tempo)", mechanic: "push_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Elevated Pike Push Up" },
  { id: "ex_cf_pv3", name: "HIIT-Bodyweight Strict Pike Push-Ups vom Boden (Strikte Überkopf-Drückkette ohne Geräte)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Pike Push Up Freeletics" },
  { id: "ex_cf_pv4", name: "Hindu- / Dive-Bomber Push-Ups (Dynamische Schulter-, Brust- & Trizeps-Welle)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Dive Bomber Push Up" },
  { id: "ex_cf_pv5", name: "Crow-Pose (Krähe / Frog-Stand) zu Pike-Press Transition (Balance & vordere Schulter)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Frog Stand Calisthenics" },
  { id: "ex_cf_pv6", name: "Handstand Hold & Shoulder-Shrugs (Frei, an Park-Säule oder Wand – 30-45s)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Handstand Shoulder Shrugs" },
  { id: "ex_cf_pv7", name: "HIIT-Bodyweight Bear-Crawl Shoulder-Press & Sprawls (Dynamische Überkopf-Ausdauer)", mechanic: "push_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park"], goal: ["athletik", "muskelaufbau"], link: "Bear Crawl Push Up" },

  // ==========================================================================
  // 3A. PUSH ISOLATION – BRUST-ISOLATION (push_iso -> chest_iso)
  // ==========================================================================
  { id: "ex_cf_ci1", name: "Wide-Grip Deep Stretch Push-Ups + 5s Isometric Chest Squeeze (Äußere & innere Brust)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Wide Push Up Chest Stretch" },
  { id: "ex_cf_ci2", name: "Crossover Squeeze Push-Ups / Prayer Chest Press (Maximale Brust-Innenkontraktion)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Squeeze Push Up Chest" },
  { id: "ex_cf_ci3", name: "Deep Bar / Ring Chest Fly-Dips (Unten 3s Dehnungs-Pause am Parallelbarren/Ringen)", mechanic: "push_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft"], link: "Deep Chest Dips Stretch" },
  { id: "ex_cf_ci4", name: "Sliding Floor Chest Flys auf Handtüchern (Exzentrische Bodyweight-Brust-Flys)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["home_improvised", "home_bars_rings"], goal: ["muskelaufbau", "kraft"], link: "Sliding Floor Chest Flys Towel" },

  // ==========================================================================
  // 3B. PUSH ISOLATION – SEITLICHE SCHULTER (push_iso -> side_delt_iso)
  // ==========================================================================
  { id: "ex_cf_sd1", name: "Pike Lateral Shoulder-Taps & Slow Hip-Shift (Calisthenics Fokus seitliche Schulter)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Pike Shoulder Taps Lateral Delts" },
  { id: "ex_cf_sd2", name: "Side-Plank Lateral Raise Dip & Delt-Drive (Eigengewichts-Belastung mittlerer Delta)", mechanic: "push_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Side Plank Shoulder Exercise" },
  { id: "ex_cf_sd3", name: "Prone Y-Raises & Swimmer Lateral Sweeps in Bauchlage (3D-Schulter & Skapula)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Prone Y Raise Bodyweight" },
  { id: "ex_cf_sd4", name: "Isometrisches Lateral-Drücken gegen Park-Stange / Rahmen (5s Maximal-Kontraktion)", mechanic: "push_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft"], link: "Isometric Wall Lateral Raise" },

  // ==========================================================================
  // 3C. PUSH ISOLATION – TRIZEPS-ISOLATION (push_iso -> triceps_iso)
  // ==========================================================================
  { id: "ex_cf_ti1", name: "Calisthenics Bar Skullcrushers (Bodyweight Trizeps-Strecken an niedriger Stange)", mechanic: "push_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Bodyweight Tricep Extension Bar" },
  { id: "ex_cf_ti2", name: "Sphinx- / Tiger-Bend Push-Ups am Boden (Unterarm-Liegestütz-Strecken für den Trizeps)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Tiger Bend Push Up Triceps" },
  { id: "ex_cf_ti3", name: "Diamond Push-Ups (Diamant-Liegestütze im 3-1-1 Tempo für Trizeps-Masse)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Diamond Push Ups Triceps" },
  { id: "ex_cf_ti4", name: "Korean Dips / Upright Trizeps-Bar-Dips (Aufrechter Oberkörper für vollen Trizeps-Peak)", mechanic: "push_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Tricep Bar Dips Calisthenics" },
  { id: "ex_cf_ti5", name: "Bodyweight Trizeps-Extensions an Tischkante / Stuhl (Heim-Trizepsstrecker)", mechanic: "push_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "athletik"], link: "Bodyweight Tricep Extension Table" },

  // ==========================================================================
  // 4. VERTIKAL PULL (pull_vert) – Latissimus, Muscle-Up-Skills & Boden-Pulls
  // ==========================================================================
  { id: "ex_cf_plv1", name: "Explosive Chest-to-Bar Pull-Ups / Muscle-Up Transition an der Klimmzugstange", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Chest to Bar Pull Up Calisthenics" },
  { id: "ex_cf_plv2", name: "Archer Pull-Ups / Typewriter Klimmzüge an der Stange (Unilaterale Zugkraft)", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Archer Pull Up Calisthenics" },
  { id: "ex_cf_plv3", name: "L-Sit Pull-Ups / Strikte Obergriff-Klimmzüge (Volle Range of Motion an der Stange)", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "L Sit Pull Up Calisthenics" },
  { id: "ex_cf_plv4", name: "Close-Grip Neutral / Commando Pull-Ups am Parallelbarren oder Klimmzugstange", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Commando Pull Ups Calisthenics" },
  { id: "ex_t4_cf_plv5", name: "5s Exzentrische Negativ-Klimmzüge & Active Scapula Hangs an der Stange", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Eccentric Pull Ups Tutorial" },
  // Spezielle Freeletics-Matte (Ohne Stange!) & Home-Improvised Vertikal-Zug-Alternativen:
  { id: "ex_cf_plv6", name: "Prone Lat Pull-Downs mit Boden-Traktion (Bauchlage Lat-Zug über Unterarm-Druck)", mechanic: "pull_vert", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Prone Lat Pulldown Bodyweight No Equipment" },
  { id: "ex_cf_plv7", name: "Prone Swimmer Pull-Throughs & 2s Lat-Squeeze (Vertikale Rücken-Kette ohne Stange)", mechanic: "pull_vert", equip: ["calisthenics", "homegym", "gym"], calSpot: ["freeletics_mat", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Prone Swimmers Back Exercise" },
  { id: "ex_cf_plv8", name: "Sliding Floor Lat-Pulldowns auf Handtuch / Tür-Zug (Heim-Überzüge ohne Stange)", mechanic: "pull_vert", equip: ["calisthenics", "gym"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Sliding Floor Pulldown Bodyweight" },

  // ==========================================================================
  // 5. HORIZONTAL PULL (pull_horiz) – Oberer Rücken, Front-Lever & Ruder-Kette
  // ==========================================================================
  { id: "ex_cf_plh1", name: "Front-Lever Tuck Rows an niedriger Stange / Barren (Horizontale Calisthenics-Zugkraft)", mechanic: "pull_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Tuck Front Lever Row" },
  { id: "ex_cf_plh2", name: "Australian Pull-Ups / Bodyweight Rows an niedriger Park-Stange (2s Peak-Hold)", mechanic: "pull_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Australian Pull Ups Inverted Row" },
  { id: "ex_cf_plh3", name: "Archer Inverted Rows (Einarmiges Australian Rudern an niedriger Stange / Ringen)", mechanic: "pull_horiz", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Archer Bodyweight Row" },
  // Spezielle Freeletics-Matte (Ohne Stange!) & Home-Improvised Horizontal-Ruder-Übungen:
  { id: "ex_cf_plh4", name: "Supine Elbow Press Rows (Rücken-Drück-Rudern über die Ellbogen in Rückenlage – 0 Geräte!)", mechanic: "pull_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Supine Bodyweight Row Elbows" },
  { id: "ex_cf_plh5", name: "Reverse Snow Angels & Prone Cobra Rhomboid-Rows (Oberer Rücken auf der Matte)", mechanic: "pull_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Reverse Snow Angels Back Exercise" },
  { id: "ex_cf_plh6", name: "Inverted Tischkanten- / Türrahmen-Rudern im 3-2-1 Tempo (Heim-Rücken-Zug)", mechanic: "pull_horiz", equip: ["calisthenics", "bodyweight"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Table Inverted Row Bodyweight" },

  // ==========================================================================
  // 6A. PULL ISOLATION – HINTERE SCHULTER (pull_iso -> rear_delt_iso)
  // ==========================================================================
  { id: "ex_cf_rd1", name: "Wide-Elbow Rear-Delt Face-Pulls an niedriger Stange / Ringen (Hintere Schulter im Park)", mechanic: "pull_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Bodyweight Face Pulls Bar" },
  { id: "ex_cf_rd2", name: "Prone Rear-Delt T-Raises & Y-T-W Schulter-Prehab mit 2s Hold (Ohne Geräte)", mechanic: "pull_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Prone Rear Delt Fly Bodyweight" },
  { id: "ex_cf_rd3", name: "Supine Floor Rear-Delt Press (Hintere Schulter-Brücke über die hinteren Oberarme)", mechanic: "pull_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "home_improvised"], goal: ["muskelaufbau", "kraft"], link: "Supine Rear Delt Floor Press" },
  { id: "ex_cf_rd4", name: "Reverse Tisch-/Türrahmen Face-Pulls (Heim-Isolation für die hintere Schulter)", mechanic: "pull_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "athletik"], link: "Doorway Towel Face Pull" },

  // ==========================================================================
  // 6B. PULL ISOLATION – BIZEPS & UNTERARME (pull_iso -> biceps_iso)
  // ==========================================================================
  { id: "ex_cf_bi1", name: "Headbanger Chin-Up Bizeps-Curls & 90°-Isometric Hold an der Klimmzugstange", mechanic: "pull_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Headbanger Pull Ups Biceps" },
  { id: "ex_cf_bi2", name: "Bodyweight Bizeps-Curls im engen Untergriff an niedriger Stange / Parallelbarren", mechanic: "pull_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Bodyweight Bicep Curl Bar" },
  { id: "ex_cf_bi3", name: "Self-Resistance Isometric Bizeps-Curls gegen eigenen Bein-/Hand-Widerstand (0 Geräte!)", mechanic: "pull_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "home_improvised", "park"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Self Resistance Bicep Curl Bodyweight" },
  { id: "ex_cf_bi4", name: "Untergriff-Bizeps-Curls an Tischkante / Handtuch im Türrahmen", mechanic: "pull_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["home_improvised"], goal: ["muskelaufbau", "kraft"], link: "Bodyweight Bicep Curl Table" },

  // ==========================================================================
  // 7. BEINE: SQUAT-MUSTER (leg_squat) – Pistol Squat, Explosivkraft & Quads
  // ==========================================================================
  { id: "ex_cf_sq1", name: "Pistol Squats (Einbeinige Calisthenics-Kniebeuge frei oder an Park-Stange gestützt)", mechanic: "leg_squat", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Pistol Squat Progression" },
  { id: "ex_cf_sq2", name: "HIIT-Bodyweight Jump Squats & 180°-Tuck-Jumps (Explosive Bein-Power & Laktattoleranz)", mechanic: "leg_squat", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Freeletics Squat Jumps" },
  { id: "ex_cf_sq3", name: "Tempo Hindu-Squats / Deep Bodyweight Squats (4-1-1-0 Tempo bis zur vollen Tiefe)", mechanic: "leg_squat", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "athletik", "kraft"], link: "Hindu Squat Bodyweight" },
  { id: "ex_cf_sq4", name: "1,5-Rep Pause-Squats (Unten halb hoch, wieder tief & explosiv ganz strecken)", mechanic: "leg_squat", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "1.5 Rep Bodyweight Squat" },

  // ==========================================================================
  // 8. BEINE: KNIE-STRECKUNG & PRESS-ERSATZ (leg_press) – Sissy Squat & Reverse Nordics
  // ==========================================================================
  { id: "ex_cf_lp1", name: "Reverse Nordics (Exzentrisches Zurücklehnen im Kniestand – Extremer Quadrizeps-Stretch)", mechanic: "leg_press", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Reverse Nordic Curl Bodyweight" },
  { id: "ex_cf_lp2", name: "Bodyweight Sissy Squats (Frei oder mit 2 Fingern an Stange – Volle Quad-Isolation)", mechanic: "leg_press", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Bodyweight Sissy Squat" },
  { id: "ex_cf_lp3", name: "Explosive Park-Box-Jumps / High-Step-Drives (Schnellkraft für Oberschenkel & Hüfte)", mechanic: "leg_press", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "home_bars_rings"], goal: ["athletik", "kraft", "muskelaufbau"], link: "Box Jumps Calisthenics Park" },
  { id: "ex_cf_lp4", name: "Single-Leg Isometric Squat-Hold (45s tiefer Einbein-Hold in 90°-Beugung)", mechanic: "leg_press", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Single Leg Squat Hold" },

  // ==========================================================================
  // 9. BEINE: UNILATERAL (leg_uni) – Shrimp Squat, Skater Squat & Split Jumps
  // ==========================================================================
  { id: "ex_cf_uni1", name: "Shrimp Squats (Hinterer Fuß gegriffen – Einbeinige Calisthenics-Kraftübung)", mechanic: "leg_uni", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Shrimp Squat Calisthenics" },
  { id: "ex_cf_uni2", name: "Bulgarian Split Squats (Hinterer Fuß auf niedriger Stange/Stufe erhöht – 3-2-1 Tempo)", mechanic: "leg_uni", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Bodyweight Bulgarian Split Squat" },
  { id: "ex_cf_uni3", name: "HIIT-Bodyweight Split-Lunges / Explosive Ausfallschritt-Wechselsprünge", mechanic: "leg_uni", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Jumping Lunges Freeletics" },
  { id: "ex_cf_uni4", name: "Skater Squats & Tiefe ATG Split Squats (Volle Knie- & Hüftkontrolle ohne Geräte)", mechanic: "leg_uni", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Skater Squat Progression" },
  { id: "ex_cf_uni5", name: "Cossack Squats (Tiefe seitliche Ausfallschritte für Adduktoren, Mobilität & Beinkraft)", mechanic: "leg_uni", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Cossack Squat Calisthenics" },

  // ==========================================================================
  // 10. HINTERE KETTE: HINGE & GLUTEUS (pull_hinge)
  // ==========================================================================
  { id: "ex_cf_hg1", name: "Single-Leg Romanian Deadlift (Einbeinige Standwaage + explosiver Knie-Drive)", mechanic: "pull_hinge", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Single Leg Bodyweight RDL" },
  { id: "ex_cf_hg2", name: "HIIT-Bodyweight Broad Jumps (Maximale Standweitsprünge für explosive Hüftstreckung)", mechanic: "pull_hinge", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings"], goal: ["athletik", "kraft", "muskelaufbau"], link: "Broad Jumps Exercise" },
  { id: "ex_cf_hg3", name: "Single-Leg Hip Thrusts / Glute Bridges mit 2s Spitzenkontraktion", mechanic: "pull_hinge", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Single Leg Glute Bridge" },
  { id: "ex_cf_hg4", name: "Reverse Hyperextensions am Parallelbarren / hoher Bank (Unterer Rücken & Gluteus)", mechanic: "pull_hinge", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Reverse Hyperextension Parallel Bars" },

  // ==========================================================================
  // 11. HINTERE KETTE: BEINBEUGER / HAMSTRINGS (leg_curl)
  // ==========================================================================
  { id: "ex_cf_lc1", name: "Natural Glute-Ham Raise / Nordic Hamstring Curls (Fersen unter niedriger Park-Stange)", mechanic: "leg_curl", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Natural Glute Ham Raise Park Bar" },
  { id: "ex_cf_lc2", name: "Glute-Ham-Walkouts (Fersen-Walkouts in der Brücke – Extremer Hamstring-Reiz ohne Geräte)", mechanic: "leg_curl", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Hamstring Walkouts Exercise" },
  { id: "ex_cf_lc3", name: "Single-Leg Isometric Hamstring Bridge (Fersendruck bei 30° Kniewinkel – 0 Geräte)", mechanic: "leg_curl", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Isometric Hamstring Bridge Single Leg" },
  { id: "ex_cf_lc4", name: "Single-Leg Sliding Hamstring Curls auf Handtuch (Wohnzimmer-Beinbeuger)", mechanic: "leg_curl", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["home_improvised"], goal: ["kraft", "muskelaufbau"], link: "Single Leg Sliding Hamstring Curl" },

  // ==========================================================================
  // 12. WADEN & SPRUNGGELENK (leg_calf)
  // ==========================================================================
  { id: "ex_cf_cf1", name: "Einbeiniges Tempo-Wadenheben an Park-Stufe / Sockel (3s ablassen, 2s Dehnung)", mechanic: "leg_calf", equip: ["calisthenics", "bodyweight", "homegym"], calSpot: ["park", "home_bars_rings", "home_improvised"], goal: ["muskelaufbau", "kraft", "athletik"], link: "Single Leg Calf Raise Step" },
  { id: "ex_cf_cf2", name: "Plyo Pogo-Jumps + Gebeugtes Soleus-Wadenheben am Platz (Sprungkraft & Achillessehne)", mechanic: "leg_calf", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Pogo Jumps Calf Exercise" },
  { id: "ex_cf_cf3", name: "Tibialis Raises + Einbeiniger Calf-Hold (Unterschenkel-Komplettschutz)", mechanic: "leg_calf", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Tibialis Raise Bodyweight" },

  // ==========================================================================
  // 13. CORE: ISOMETRISCH, FLEXION & ROTATION (core_iso, core_flex, core_rot)
  // ==========================================================================
  { id: "ex_cf_co1", name: "L-Sit Hold am Parallelbarren / Boden & Hollow-Body Rocks (Turn-Core-Kraft)", mechanic: "core_iso", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "athletik", "muskelaufbau"], link: "L Sit Progression Calisthenics" },
  { id: "ex_cf_co2", name: "Planche Lean Hold & Body-Saw Plank (Statische Calisthenics-Rumpfspannung)", mechanic: "core_iso", equip: ["calisthenics", "bodyweight"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Planche Lean Tutorial" },
  { id: "ex_cf_co3", name: "Hanging Leg Raises / Toes-to-Bar an der Klimmzugstange (Volle Bauchmuskel-Kette)", mechanic: "core_flex", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Toes to Bar Calisthenics" },
  { id: "ex_cf_co4", name: "Dragon-Flag Progression an niedriger Park-Stange / Säule (Königsklasse Core)", mechanic: "core_flex", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "muskelaufbau", "athletik"], link: "Dragon Flag Progression" },
  { id: "ex_cf_co5", name: "HIIT-Bodyweight Jackknives (Klappmesser) & Mountain Climber Sprint (High-Intensity Core)", mechanic: "core_flex", equip: ["calisthenics", "bodyweight"], calSpot: ["freeletics_mat", "park", "home_bars_rings", "home_improvised"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Freeletics Jackknives" },
  { id: "ex_cf_co6", name: "Hanging Windshield Wipers an der Klimmzugstange (Scheibenwischer für Obliques)", mechanic: "core_rot", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "home_bars_rings"], goal: ["kraft", "athletik", "muskelaufbau"], link: "Hanging Windshield Wipers" },
  { id: "ex_cf_co7", name: "Lying Floor Windshield Wipers & Russian Twists (Rotations-Core ohne Stange)", mechanic: "core_rot", equip: ["calisthenics", "homegym", "gym"], calSpot: ["freeletics_mat", "home_improvised", "park"], goal: ["athletik", "muskelaufbau", "kraft"], link: "Floor Windshield Wipers Abs" },
  { id: "ex_cf_co8", name: "Human-Flag Prep / Side-Plank Hip-Dips & Copenhagen Plank (Seitliche Rumpfkette)", mechanic: "core_rot", equip: ["calisthenics", "homegym", "gym"], calSpot: ["park", "freeletics_mat", "home_bars_rings", "home_improvised"], goal: ["athletik", "kraft", "muskelaufbau"], link: "Side Plank Hip Dips Calisthenics" }
];

if (typeof window !== "undefined") {
  window.uebungen_calisthenics_freeletics = uebungen_calisthenics_freeletics;
}
;

/* ===== SOURCE: athletik_art_speed_agility.js ===== */
// ============================================================================
// RE:MK VEREINS-ATHLETIK - BAUSTEIN-ART: SPEED, AGILITY, BREMSKRAFT & PLYOMETRIE
// Dateiname für zukünftige Drills dieser Art: athletik_art_speed_agility.js
// ============================================================================
window.athletik_art_speed_agility = [
  {
    name: "Falling-Start 10m Beschleunigung + Abbremsen im Zielkorridor",
    env: ["platz", "halle"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness"],
    prescription: "5 Durchgänge | 60s Pause",
    coachingCue: "Körper fällt gestreckt nach vorn bis kurz vor den Kipppunkt, dann explosiver erster Vorfuß-Bodenkontakt!"
  },
  {
    name: "T-Drill (Vorwärtssprint – Seitgalopp links/rechts – Rückwärtslauf)",
    env: ["platz", "halle"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness"],
    prescription: "4 Durchgänge (2x links / 2x rechts) | 75s Pause",
    coachingCue: "Beim Seitgalopp Füße niemals überkreuzen! Hüfte tief halten und Hütchen mit der Außenhand berühren."
  },
  {
    name: "Hürden-/Hütchen Lateral Skater Bounds mit 2s Stick-Landing (Kreuzband-Prehab)",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness"],
    prescription: "4x 6 Sprünge (3/Seite) | 60s Pause",
    coachingCue: "Weite seitliche Einbeinsprünge, Landung lautlos abfedern und 2 Sekunden absolut stabil einfrieren!"
  },
  {
    name: "Sprawl-to-Sprint / Akustischer Reaktions-Antritt (Kampfsport & Ballgewinn)",
    env: ["platz", "halle", "kraftraum"],
    clusters: ["combat", "sprint_stopgo", "rotation_throw", "fitness"],
    prescription: "6 Durchgänge | 60s Pause",
    coachingCue: "Auf Pfiff blitzschneller Sprawl (Hüfte zum Boden), sofortiges Aufspringen und 5–10m Maximal-Antritt!"
  },
  {
    name: "Curved Sprint (Bogenlauf-Beschleunigung im 45°-Winkel um Hütchenbogen)",
    env: ["platz", "halle"],
    clusters: ["sprint_stopgo", "fitness"],
    prescription: "4x je Seite (15m) | 75s Pause",
    coachingCue: "Körper leicht in die Kurve neigen, Innenbein drückt über den Großzehballen kraftvoll ab!"
  },
  {
    name: "Drop-Squat in den sofortigen Vertikalsprung (Tuck Jump / Header-Jump)",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "swim_water", "fitness"],
    prescription: "4x 4 Wiederholungen | 75s Pause",
    coachingCue: "Aus dem Stand blitzschnell in die Viertel-Kniebeuge fallen lassen und ohne Zeitverlust maximal hoch katapultieren!"
  },
  {
    name: "Wende-Rotation (Tumble-Turn Core Snap) & Explosiver Wand-Abstoß",
    env: ["schwimmhalle", "halle"],
    clusters: ["swim_water"],
    prescription: "5x 3 Explosiv-Abstöße | 60s Pause",
    coachingCue: "Knie eng zur Brust ziehen, Füße auf halber Beckenhöhe platzieren und in perfekter Streamline-Spannung abstoßen!"
  },
  {
    name: "Reaktions-Farb-Cut (Trainer ruft Farbe/Richtung kurz vor dem Richtungswechsel)",
    env: ["platz", "halle", "kraftraum"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness"],
    prescription: "6 Durchgänge | 60s Pause",
    coachingCue: "Kopf oben lassen (Scanning!), Vororientierung halten und beim Cut den Körperschwerpunkt sofort absenken."
  }
];
;

/* ===== SOURCE: athletik_art_zirkel_unterkoerper.js ===== */
// ============================================================================
// RE:MK VEREINS-ATHLETIK - BAUSTEIN-ART: TEAM-ZIRKEL UNTERKÖRPER (BEINACHSE & PREHAB)
// Dateiname für zukünftige Stationen dieser Art: athletik_art_zirkel_unterkoerper.js
// ============================================================================
window.athletik_art_zirkel_unterkoerper = [
  {
    id: "st_uk_1",
    slot: "lower",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "miniband"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "swim_water", "fitness"],
    name: "Exzentrische Ausfallschritt-Wechselsprünge (Split Squat Jumps / Step-Back Lunges)",
    cues: "Aufrechte Haltung, vorderes Knie stabil über dem Mittelfuß halten, weiche Landung aus dem Vorfuß!"
  },
  {
    id: "st_uk_2",
    slot: "lower",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["miniband", "bodyweight"],
    clusters: ["sprint_stopgo", "rotation_throw", "swim_water", "fitness"],
    name: "Single-Leg Glute Bridge Hold + Dynamischer Beinwechsel (Hamstring- & Gesäß-Kette)",
    cues: "Becken bleibt waagerecht wie ein Brett – kein Absinken der Hüfte beim Beinwechsel!"
  },
  {
    id: "st_uk_3",
    slot: "lower",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["kettlebell_kh", "medball", "bodyweight"],
    clusters: ["sprint_stopgo", "combat", "rotation_throw", "fitness"],
    name: "Goblet Cossack Squats (Tiefe seitliche Ausfallschritte für Leisten- & Adduktoren-Schutz)",
    cues: "Ferse des Standbeins bleibt fest am Boden, gestrecktes Bein auf die Ferse drehen – schützt vor Leistenzerrungen!"
  },
  {
    id: "st_uk_4",
    slot: "lower",
    env: ["halle", "kraftraum", "platz", "schwimmhalle"],
    equipTags: ["kasten_bank", "bodyweight"],
    clusters: ["sprint_stopgo", "rotation_throw", "swim_water", "fitness"],
    name: "Explosive Step-Ups auf Bank/Kasten mit Kniehub (Sprinter-Hüftbeuger-Drive)",
    cues: "Kraft kommt zu 100 % aus dem oberen Standbein – Schwungbein zieht explosiv bis auf 90° Hüfthöhe!"
  },
  {
    id: "st_uk_5",
    slot: "lower",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "miniband"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "swim_water", "fitness"],
    name: "Isometrischer Spanish-/Wall-Squat + Wadenheben (Patellasehnen- & Achillessehnen-Schild)",
    cues: "Oberschenkel parallel zum Boden halten und dabei kontrolliert die Fersen maximal anheben und senken."
  },
  {
    id: "st_uk_6",
    slot: "lower",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["kettlebell_kh", "medball", "bodyweight"],
    clusters: ["sprint_stopgo", "combat", "rotation_throw", "fitness"],
    name: "Single-Leg Romanian Deadlift (Einbein-Kreuzheben) + Knie-Drive",
    cues: "Hintere Ferse schiebt weit nach hinten, Standbein leicht gebeugt – maximale Sprunggelenks- und Hüftkontrolle!"
  }
];
;

/* ===== SOURCE: athletik_art_zirkel_oberkoerper.js ===== */
// ============================================================================
// RE:MK VEREINS-ATHLETIK - BAUSTEIN-ART: TEAM-ZIRKEL OBERKÖRPER (DRUCK, ZUG & SCHULTER)
// Dateiname für zukünftige Stationen dieser Art: athletik_art_zirkel_oberkoerper.js
// ============================================================================
window.athletik_art_zirkel_oberkoerper = [
  {
    id: "st_ok_1",
    slot: "upper",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["miniband", "bodyweight"],
    clusters: ["rotation_throw", "swim_water", "combat", "sprint_stopgo", "fitness"],
    name: "Miniband Wall-Slides + Scapula Push-Ups (Rotatorenmanschette & Sägemuskel)",
    cues: "Unterarme drücken gegen das Band nach außen, während die Arme nach oben gleiten – Goldstandard für Werfer & Schwimmer!"
  },
  {
    id: "st_ok_2",
    slot: "upper",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["medball", "bodyweight"],
    clusters: ["combat", "rotation_throw", "sprint_stopgo", "fitness"],
    name: "Medball Chest-Pass / Uneven Push-Ups (Wechselnde Liegestütze auf Medizinball)",
    cues: "Rumpf stabil halten, explosiv aus Brust und Schulter abdrücken bzw. Ball unter den Händen durchrollen."
  },
  {
    id: "st_ok_3",
    slot: "upper",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["kettlebell_kh", "miniband", "bodyweight"],
    clusters: ["combat", "sprint_stopgo", "rotation_throw", "fitness"],
    name: "Renegade Rows / Gorillastand-Rudern (Zugkraft + Anti-Rotations-Rumpf)",
    cues: "Füße breit aufstellen, Becken darf sich beim einarmigen Zug keinen Millimeter mitdrehen!"
  },
  {
    id: "st_ok_4",
    slot: "upper",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "kasten_bank"],
    clusters: ["combat", "swim_water", "sprint_stopgo", "fitness"],
    name: "Hindu-/Dive-Bomber Push-Ups oder Trizeps-Dips an der Bank",
    cues: "Volle Schulterblatt-Kontrolle über den gesamten Bewegungsradius, Ellbogen eng am Körper führen."
  },
  {
    id: "st_ok_5",
    slot: "upper",
    env: ["halle", "kraftraum", "schwimmhalle", "platz"],
    equipTags: ["miniband", "sling_trx", "bodyweight"],
    clusters: ["swim_water", "rotation_throw", "combat", "fitness"],
    name: "Bauchlage Schwimmer-Zugphase (Prone Swimmers / Band Pull-Downs)",
    cues: "Stirn entlastet, Daumen zeigen zur Decke, großer Kreisbogen von Streamline bis zu den Hüften."
  }
];
;

/* ===== SOURCE: athletik_art_zirkel_core_metabolic.js ===== */
// ============================================================================
// RE:MK VEREINS-ATHLETIK - BAUSTEIN-ART: TEAM-ZIRKEL CORE & METABOLIC CONDITIONING
// Dateiname für zukünftige Stationen dieser Art: athletik_art_zirkel_core_metabolic.js
// ============================================================================
window.athletik_art_zirkel_core_metabolic = [
  // --- CORE-STATIONEN (slot: "core") ---
  {
    id: "st_cm_c1",
    slot: "core",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "miniband"],
    clusters: ["sprint_stopgo", "combat", "rotation_throw", "swim_water", "fitness"],
    name: "Bear-Crawl Vor-/Rückwärts (Knie 2 cm über dem Boden schwebend)",
    cues: "Rücken so flach wie eine Tischplatte – ein imaginäres Wasserglas auf der Lendenwirbelsäule darf nicht umkippen!"
  },
  {
    id: "st_cm_c2",
    slot: "core",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["miniband", "medball", "bodyweight"],
    clusters: ["rotation_throw", "combat", "sprint_stopgo", "swim_water", "fitness"],
    name: "Partner-Pallof-Press mit Miniband / Statischer Rotations-Widerstand",
    cues: "Arme vor der Brust ausstrecken, während der Partner seitlich am Band zieht – Rumpf bleibt kerzengerade!"
  },
  {
    id: "st_cm_c3",
    slot: "core",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "medball"],
    clusters: ["swim_water", "combat", "sprint_stopgo", "rotation_throw", "fitness"],
    name: "V-Ups / Alternating Toe-Touches & Side-Plank Hip-Dips",
    cues: "Kontrollierte Rumpfbeugung ohne Schwung aus dem Nacken, Lendenwirbelsäule beim Ablassen sauber abrollen."
  },
  {
    id: "st_cm_c4",
    slot: "core",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["kettlebell_kh", "medball", "bodyweight"],
    clusters: ["sprint_stopgo", "combat", "rotation_throw", "fitness"],
    name: "Overhead / Suitcase March am Platz (Einarmiges Tragen mit hohem Kniehub)",
    cues: "Rippenbogen herunterziehen, Standbein komplett strecken, kein seitliches Einknicken in der Taille!"
  },

  // --- METABOLIC / HIIT-STATIONEN (slot: "metabolic") ---
  {
    id: "st_cm_m1",
    slot: "metabolic",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["cones_ladder", "bodyweight"],
    clusters: ["sprint_stopgo", "rotation_throw", "combat", "fitness"],
    name: "Koordinationsleiter / Hütchen Icky-Shuffle + 5m Shuttle-Touch",
    cues: "Blick weg von den Füßen nach vorn richten! Maximale Schrittfrequenz und tiefer Schwerpunkt bei der Wende."
  },
  {
    id: "st_cm_m2",
    slot: "metabolic",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["medball", "bodyweight"],
    clusters: ["combat", "rotation_throw", "sprint_stopgo", "fitness"],
    name: "Rotational Medball Slams / Sprawls im Kampfsport-Rhythmus",
    cues: "Aus der vollen Überkopf-Streckung den Ball mit ganzer Rumpfkraft neben dem Fuß in den Boden hämmern!"
  },
  {
    id: "st_cm_m3",
    slot: "metabolic",
    env: ["platz", "halle", "kraftraum", "schwimmhalle"],
    equipTags: ["bodyweight", "miniband"],
    clusters: ["sprint_stopgo", "combat", "swim_water", "rotation_throw", "fitness"],
    name: "High-Knee Sprint am Platz + 180°-Reaktions-Jump auf Kommando",
    cues: "Knie auf Hüfthöhe ziehen, Arme aktiv im Sprintwinkel mitschwingen, butterweiche Beidbein-Landung!"
  },
  {
    id: "st_cm_m4",
    slot: "metabolic",
    env: ["platz", "halle", "kraftraum"],
    equipTags: ["kettlebell_kh", "bodyweight"],
    clusters: ["combat", "sprint_stopgo", "fitness"],
    name: "Kettlebell Swings oder Broad-Jump + Rückwärts-Shuffle",
    cues: "Kraftvolle Hüftstreckung im letzten Drittel der Bewegung, Pobacken am obersten Punkt fest anspannen!"
  }
];
;
