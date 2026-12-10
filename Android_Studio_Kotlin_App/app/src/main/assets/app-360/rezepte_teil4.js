// ============================================================================
// RE:MK ERNÄHRUNGS-DATENBANK - MODUL TEIL 4 (SNACKS, OFENGERICHTE, PESCETARISCH, PLANT-PROTEIN & FAMILIE)
// ============================================================================

if (typeof recipeDB === 'undefined') {
  window.recipeDB = [];
}

const rezepteTeil4 = [
  // --- 1. PRE-/POST-WORKOUT SNACKS (MPS-TRIGGER & SCHNELLE ENERGIE) ---
  {
    id: "r_t4_sn1",
    name: "Reiswaffel-Tower mit Erdnussmus, Banane & Whey-Dip",
    type: "classic",
    category: "athlet",
    prep: "nocook",
    tools: ["Schüssel", "Löffel"],
    mealCategory: "Snack",
    cals: 420,
    prot: 32,
    carbs: 48,
    fat: 10,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Reiswaffeln (ungesalzen)", amount: 35, unit: "g", department: "Getreide" },
      { name: "Whey Isolat (Vanille oder Schoko)", amount: 35, unit: "g", department: "Supplemente" },
      { name: "Banane (reif)", amount: 100, unit: "g", department: "Obst & Gemüse" },
      { name: "Erdnussmus (100% Natur)", amount: 15, unit: "g", department: "Aufstriche" }
    ],
    steps: [
      "Whey-Protein mit ganz wenig Wasser (ca. 40 ml) zu einer cremigen Glasur/Dip verrühren.",
      "Reiswaffeln mit dem Protein-Dip bestreichen.",
      "Banane in Scheiben schneiden, darauf verteilen und das Erdnussmus darüberträufeln."
    ]
  },
  {
    id: "r_t4_sn2",
    name: "Herzhafter Hüttenkäse-Puten-Wrap (5-Minuten-Rolle)",
    type: "classic",
    category: "schicht",
    prep: "nocook",
    tools: ["Brett", "Messer"],
    mealCategory: "Snack",
    cals: 410,
    prot: 38,
    carbs: 36,
    fat: 11,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Vollkorn-Tortilla Wrap", amount: 65, unit: "g", department: "Brot & Backwaren" },
      { name: "Körniger Frischkäse (Hüttenkäse light)", amount: 150, unit: "g", department: "Milchprodukte" },
      { name: "Putenbrust-Aufschnitt", amount: 80, unit: "g", department: "Fleisch & Wurst" },
      { name: "Rucola oder Babyspinat", amount: 40, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Tortilla-Wrap flach auslegen und mit dem körnigen Frischkäse bestreichen.",
      "Mit Pfeffer, Paprikapulver und Schnittlauch würzen.",
      "Putenbrust und Rucola darauflegen, fest einrollen und schräg halbieren."
    ]
  },
  {
    id: "r_t4_sn3",
    name: "Skyr-Beeren-Bowl mit Zartbitterschokolade & Mandeln",
    type: "classic",
    category: "familie",
    prep: "nocook",
    tools: ["Schüssel"],
    mealCategory: "Snack",
    cals: 390,
    prot: 36,
    carbs: 32,
    fat: 12,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Skyr Natur (oder laktosefreier Quark)", amount: 250, unit: "g", department: "Milchprodukte" },
      { name: "Beeren-Mix (frisch oder TK aufgetaut)", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Gehackte Mandeln", amount: 15, unit: "g", department: "Nüsse & Samen" },
      { name: "Zartbitterschokolade (mind. 80%)", amount: 12, unit: "g", department: "Snacks" }
    ],
    steps: [
      "Skyr mit einem Schuss Mineralwasser cremig rühren.",
      "Beeren unterheben und mit gehackten Mandeln sowie geraspelter Zartbitterschokolade toppen."
    ]
  },
  {
    id: "r_t4_sn4",
    name: "Veganer Edamame-Kichererbsen-Power-Cup",
    type: "veggie",
    category: "schicht",
    prep: "nocook",
    tools: ["Schüssel"],
    mealCategory: "Snack",
    cals: 380,
    prot: 26,
    carbs: 38,
    fat: 12,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Edamame Bohnen (geschält, gegart)", amount: 130, unit: "g", department: "Hülsenfrüchte" },
      { name: "Kichererbsen (aus dem Glas, abgespült)", amount: 100, unit: "g", department: "Hülsenfrüchte" },
      { name: "Kürbiskerne (geröstet)", amount: 15, unit: "g", department: "Nüsse & Samen" },
      { name: "Sojasauce & Limettensaft", amount: 15, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "Edamame und Kichererbsen in einer Dose oder Schüssel mischen.",
      "Mit Sojasauce, Limettensaft und einer Prise Chiliflocken marinieren.",
      "Geröstete Kürbiskerne für den Crunch darüberstreuen."
    ]
  },
  {
    id: "r_t4_sn5",
    name: "High-Protein Milchreis mit heißen Zimt-Kirschen",
    type: "classic",
    category: "kampfsport",
    prep: "nocook",
    tools: ["Schüssel"],
    mealCategory: "Snack",
    cals: 430,
    prot: 30,
    carbs: 62,
    fat: 5,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "High-Protein Milchreis (Becher) oder Milchreis + Skyr", amount: 250, unit: "g", department: "Milchprodukte" },
      { name: "Sauerkirschen (ungesüßt oder TK)", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Whey Protein Vanille", amount: 15, unit: "g", department: "Supplemente" },
      { name: "Ceylon-Zimt", amount: 2, unit: "g", department: "Gewürze & Öle" }
    ],
    steps: [
      "Den Milchreis mit dem Whey-Protein verrühren.",
      "Kirschen kurz erwärmen (oder kalt dazugeben) und kräftig mit Ceylon-Zimt abschmecken. Ideale Glykogen-Ladung vor dem Training!"
    ]
  },
  {
    id: "r_t4_sn6",
    name: "Pescetarische Thunfisch-Reiswaffel-Happen mit Avocado",
    type: "classic",
    category: "rustikal",
    prep: "nocook",
    tools: ["Schüssel", "Gabel"],
    mealCategory: "Snack",
    cals: 400,
    prot: 36,
    carbs: 30,
    fat: 14,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Thunfisch im eigenen Saft (abgetropft)", amount: 130, unit: "g", department: "Fisch" },
      { name: "Avocado (reif)", amount: 60, unit: "g", department: "Obst & Gemüse" },
      { name: "Mais- oder Reiswaffeln", amount: 35, unit: "g", department: "Getreide" },
      { name: "Zitronensaft, Salz & Pfeffer", amount: 5, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "Avocado mit einer Gabel zerdrücken und mit dem abgetropften Thunfisch sowie Zitronensaft vermengen.",
      "Mit Salz und Pfeffer abschmecken und dick auf die Reiswaffeln streichen."
    ]
  },
  {
    id: "r_t4_sn7",
    name: "Veganer Schoko-Bananen-Hafer-Smoothie (Flüssige Mahlzeit)",
    type: "veggie",
    category: "kampfsport",
    prep: "nocook",
    tools: ["Mixer / Shaker"],
    mealCategory: "Snack",
    cals: 440,
    prot: 32,
    carbs: 54,
    fat: 9,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Zarte Haferflocken (glutenfrei bei Bedarf)", amount: 45, unit: "g", department: "Getreide" },
      { name: "Veganes Proteinpulver (Schoko)", amount: 35, unit: "g", department: "Supplemente" },
      { name: "Banane", amount: 100, unit: "g", department: "Obst & Gemüse" },
      { name: "Mandel- oder Haferdrink (ungesüßt)", amount: 300, unit: "ml", department: "Milchprodukte" }
    ],
    steps: [
      "Alle Zutaten in den Standmixer geben und 30 Sekunden cremig mixen.",
      "Sofort trinkbar – ideal 60 Minuten vor dem Training oder direkt danach."
    ]
  },
  {
    id: "r_t4_sn8",
    name: "Rustikale Harzer-Quark-Stulle mit Schnittlauch",
    type: "classic",
    category: "rustikal",
    prep: "nocook",
    tools: ["Brett", "Messer"],
    mealCategory: "Snack",
    cals: 390,
    prot: 42,
    carbs: 38,
    fat: 6,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Roggen-Vollkornbrot", amount: 100, unit: "g", department: "Brot & Backwaren" },
      { name: "Magerquark", amount: 120, unit: "g", department: "Milchprodukte" },
      { name: "Harzer Roller / Handkäse (mild)", amount: 60, unit: "g", department: "Milchprodukte" },
      { name: "Frischer Schnittlauch & Kümmel", amount: 10, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Vollkornbrot dick mit gewürztem Magerquark bestreichen.",
      "Harzer Käse in dünne Scheiben schneiden, darauflegen und mit viel frischem Schnittlauch bestreuen."
    ]
  },

  // --- 2. OFENGERICHTE & AUFLÄUFE (PASSIVES KOCHEN & FAMILIEN-LIEBLINGE) ---
  {
    id: "r_t4_of1",
    name: "High-Protein Gnocchi-Hähnchen-Tomaten-Auflauf (One-Bake)",
    type: "classic",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Auflaufform"],
    mealCategory: "Mittagessen",
    cals: 740,
    prot: 56,
    carbs: 82,
    fat: 18,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Frische Gnocchi (aus dem Kühlregal)", amount: 220, unit: "g", department: "Getreide" },
      { name: "Hähnchenbrust-Geschnetzeltes", amount: 180, unit: "g", department: "Fleisch & Wurst" },
      { name: "Passierte Tomaten", amount: 200, unit: "ml", department: "Konserven" },
      { name: "Mozzarella light (gerieben)", amount: 70, unit: "g", department: "Milchprodukte" },
      { name: "Kirschtomaten & Basilikum", amount: 100, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Backofen auf 200 °C Umluft vorheizen.",
      "Gnocchi (ungekocht!), Hähnchenwürfel, halbierte Kirschtomaten und passierte Tomaten direkt in einer Auflaufform vermengen, mit Salz, Pfeffer und Oregano würzen.",
      "Mit Mozzarella light bestreuen und ca. 22–25 Minuten goldbraun backen."
    ]
  },
  {
    id: "r_t4_of2",
    name: "Mediterranes Ofen-Kabeljau-Blech mit Süßkartoffel & Zucchini",
    type: "classic",
    category: "athlet",
    prep: "ofen",
    tools: ["Backofen", "Backblech"],
    mealCategory: "Abendessen",
    cals: 660,
    prot: 52,
    carbs: 74,
    fat: 14,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Kabeljau-Rückenfilet (frisch oder TK aufgetaut)", amount: 220, unit: "g", department: "Fisch" },
      { name: "Süßkartoffeln", amount: 280, unit: "g", department: "Obst & Gemüse" },
      { name: "Zucchini & rote Paprika", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Zitronensaft", amount: 12, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "Süßkartoffeln und Gemüse würfeln, auf einem Backblech mit Olivenöl, Rosmarin und Salz mischen und bei 200 °C 15 Minuten vorbacken.",
      "Kabeljaufilet mit Zitronensaft beträufeln, auf das Gemüse legen und weitere 12 Minuten saftig garen."
    ]
  },
  {
    id: "r_t4_of3",
    name: "Deftiger Kartoffel-Hackfleisch-Brokkoli-Gratin (Brot & Eisen)",
    type: "classic",
    category: "rustikal",
    prep: "ofen",
    tools: ["Backofen", "Auflaufform"],
    mealCategory: "Mittagessen",
    cals: 780,
    prot: 58,
    carbs: 68,
    fat: 28,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Rinderhackfleisch (mager / Tatar)", amount: 180, unit: "g", department: "Fleisch & Wurst" },
      { name: "Kartoffeln (festkochend, in dünnen Scheiben)", amount: 300, unit: "g", department: "Obst & Gemüse" },
      { name: "Brokkoli-Röschen", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Kochsahne light (7% Fett) oder Milch-Ei-Guss", amount: 100, unit: "ml", department: "Milchprodukte" },
      { name: "Reibekäse light", amount: 50, unit: "g", department: "Milchprodukte" }
    ],
    steps: [
      "Kartoffelscheiben, Brokkoliröschen und gewürztes Rinderhack in eine Auflaufform schichten.",
      "Mit der leichten Kochsahne (gewürzt mit Muskatnuss, Salz und Pfeffer) übergießen und Käse darüberstreuen.",
      "Bei 190 °C Umluft ca. 30–35 Minuten im Ofen überbacken."
    ]
  },
  {
    id: "r_t4_of4",
    name: "Veganer Ofen-Süßkartoffel-Kichererbsen-Traybake mit Tahini",
    type: "veggie",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Backblech"],
    mealCategory: "Abendessen",
    cals: 690,
    prot: 30,
    carbs: 92,
    fat: 20,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Kichererbsen (gegart)", amount: 180, unit: "g", department: "Hülsenfrüchte" },
      { name: "Süßkartoffeln", amount: 250, unit: "g", department: "Obst & Gemüse" },
      { name: "Räuchertofu (gewürfelt)", amount: 100, unit: "g", department: "Milchprodukte / Veggie" },
      { name: "Blumenkohl-Röschen", amount: 180, unit: "g", department: "Obst & Gemüse" },
      { name: "Tahini (Sesammus) & Zitronensaft", amount: 20, unit: "g", department: "Aufstriche" }
    ],
    steps: [
      "Süßkartoffelwürfel, Blumenkohl, Kichererbsen und Räuchertofu auf einem Blech verteilen, mit Paprikapulver, Kreuzkümmel und Salz würzen.",
      "Im Ofen bei 200 °C ca. 25 Minuten knusprig rösten.",
      "Tahini mit Zitronensaft und 2 EL Wasser glattrühren und über das heiße Blechgemüse geben."
    ]
  },
  {
    id: "r_t4_of5",
    name: "Griechisches Ofen-Hähnchen mit Feta, Oliven & Drillingen",
    type: "classic",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Backblech"],
    mealCategory: "Abendessen",
    cals: 720,
    prot: 60,
    carbs: 62,
    fat: 24,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Hähnchenbrustfilet", amount: 200, unit: "g", department: "Fleisch & Wurst" },
      { name: "Drillings-Kartoffeln (halbiert)", amount: 280, unit: "g", department: "Obst & Gemüse" },
      { name: "Feta / Hirtenkäse light", amount: 70, unit: "g", department: "Milchprodukte" },
      { name: "Paprika, rote Zwiebel & Kirschtomaten", amount: 180, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Oregano", amount: 10, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "Halbierte Drillinge, Gemüse und Hähnchenbrust auf ein Backblech geben, mit Öl und Oregano marinieren.",
      "Feta darüberbröseln und bei 200 °C ca. 25–28 Minuten im Ofen garen."
    ]
  },
  {
    id: "r_t4_of6",
    name: "Baked Oats (Gebackener Apfel-Zimt-Haferkuchen aus dem Ofen)",
    type: "classic",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Auflaufform"],
    mealCategory: "Frühstück",
    cals: 580,
    prot: 42,
    carbs: 72,
    fat: 12,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Haferflocken", amount: 85, unit: "g", department: "Getreide" },
      { name: "Magerquark oder Skyr", amount: 150, unit: "g", department: "Milchprodukte" },
      { name: "Ei (Größe M)", amount: 1, unit: "Stück", department: "Milchprodukte" },
      { name: "Apfel (gewürfelt)", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Whey Protein Vanille & Zimt", amount: 20, unit: "g", department: "Supplemente" }
    ],
    steps: [
      "Haferflocken, Quark, Ei, Whey, Zimt und 50 ml Wasser oder Milch verrühren.",
      "Apfelwürfel unterheben, in eine kleine ofenfeste Form füllen und bei 190 °C ca. 20 Minuten wie einen warmen Kuchen backen."
    ]
  },

  // --- 3. PESCETARISCHE & LEICHTE ATHLETEN-HAUPTGERICHTE ---
  {
    id: "r_t4_ps1",
    name: "Asiatische Garnelen-Reisnudel-Pfanne mit Pak Choi & Limette",
    type: "classic",
    category: "kampfsport",
    prep: "schnell",
    tools: ["Pfanne / Wok", "Topf"],
    mealCategory: "Mittagessen",
    cals: 650,
    prot: 48,
    carbs: 86,
    fat: 11,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Riesengarnelen / Shrimps (geschält)", amount: 200, unit: "g", department: "Fisch" },
      { name: "Reisnudeln (Mie- oder Bandnudeln)", amount: 110, unit: "g", department: "Getreide" },
      { name: "Pak Choi, Karotte & Frühlingszwiebel", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Sesamöl & Sojasauce", amount: 15, unit: "ml", department: "Asiatisch" }
    ],
    steps: [
      "Reisnudeln mit kochendem Wasser übergießen und 4 Minuten ziehen lassen.",
      "Garnelen und geschnittenes Gemüse im heißen Wok mit Sesamöl 4 Minuten scharf anbraten.",
      "Abgetropfte Reisnudeln und Sojasauce dazugeben und kurz durchschwenken."
    ]
  },
  {
    id: "r_t4_ps2",
    name: "Seelachsfilet auf cremigem Senf-Kartoffelstampf & Rahmspinat",
    type: "classic",
    category: "familie",
    prep: "schnell",
    tools: ["Pfanne", "Topf"],
    mealCategory: "Mittagessen",
    cals: 670,
    prot: 50,
    carbs: 76,
    fat: 16,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Alaska-Seelachsfilet", amount: 220, unit: "g", department: "Fisch" },
      { name: "Kartoffeln (mehligkochend)", amount: 320, unit: "g", department: "Obst & Gemüse" },
      { name: "Blattspinat (TK oder frisch)", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Körniger Senf & ein Schuss Milch", amount: 30, unit: "g", department: "Gewürze & Öle" }
    ],
    steps: [
      "Kartoffeln weich kochen, abgießen und mit Milch sowie körnigem Senf zerstampfen.",
      "Spinat im kleinen Topf dünsten, Seelachsfilet in der Pfanne von beiden Seiten 4 Minuten braten."
    ]
  },
  {
    id: "r_t4_ps3",
    name: "Lachs-Teriyaki-Poke-Bowl mit Jasminreis, Edamame & Gurke",
    type: "classic",
    category: "schicht",
    prep: "schnell",
    tools: ["Topf", "Pfanne"],
    mealCategory: "Abendessen",
    cals: 730,
    prot: 52,
    carbs: 78,
    fat: 22,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Lachsfilet (in Würfeln)", amount: 170, unit: "g", department: "Fisch" },
      { name: "Jasminreis", amount: 100, unit: "g", department: "Getreide" },
      { name: "Edamame Bohnen (geschält)", amount: 70, unit: "g", department: "Hülsenfrüchte" },
      { name: "Salatgurke & Karottenstreifen", amount: 150, unit: "g", department: "Obst & Gemüse" },
      { name: "Teriyaki-Sauce & Sesam", amount: 20, unit: "ml", department: "Asiatisch" }
    ],
    steps: [
      "Jasminreis kochen und in eine tiefe Bowl geben.",
      "Lachswürfel in der Pfanne kurz anbraten und mit Teriyaki-Sauce glasieren.",
      "Mit Edamame, Gurke und Karotte auf dem Reis anrichten – schmeckt warm und kalt im Büro!"
    ]
  },

  // --- 4. PFLANZLICHE HIGH-PROTEIN & VEGGIE-GERICHTE ---
  {
    id: "r_t4_vg1",
    name: "Knusprige Tofu-Erdnuss-Reis-Bowl mit Brokkoli",
    type: "veggie",
    category: "athlet",
    prep: "schnell",
    tools: ["Pfanne", "Topf"],
    mealCategory: "Mittagessen",
    cals: 710,
    prot: 40,
    carbs: 84,
    fat: 22,
    gluten: false,
    lactose: true,
    ingredients: [
      { name: "Fester Natur- oder Räuchertofu", amount: 200, unit: "g", department: "Milchprodukte / Veggie" },
      { name: "Basmatireis", amount: 100, unit: "g", department: "Getreide" },
      { name: "Brokkoli", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Erdnussmus & Sojasauce", amount: 25, unit: "g", department: "Aufstriche" }
    ],
    steps: [
      "Reis und Brokkoli garen.",
      "Tofu würfeln und in der beschichteten Pfanne rundherum knusprig anbraten.",
      "Erdnussmus mit Sojasauce und etwas warmem Wasser zu einer Sauce rühren und über Tofu und Reis geben."
    ]
  },
  {
    id: "r_t4_vg2",
    name: "Deftige Rote-Linsen-Bolognese auf Vollkorn-Spaghetti",
    type: "veggie",
    category: "familie",
    prep: "schnell",
    tools: ["Topf"],
    mealCategory: "Mittagessen",
    cals: 690,
    prot: 36,
    carbs: 108,
    fat: 10,
    gluten: true,
    lactose: true,
    ingredients: [
      { name: "Vollkorn-Spaghetti (oder Linsen-Pasta)", amount: 110, unit: "g", department: "Getreide" },
      { name: "Rote Linsen (getrocknet)", amount: 85, unit: "g", department: "Hülsenfrüchte" },
      { name: "Gehackte Tomaten (Dose)", amount: 250, unit: "g", department: "Konserven" },
      { name: "Karotte, Zwiebel & Knoblauch", amount: 120, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Zwiebel, Knoblauch und fein gewürfelte Karotte im Topf anschwitzen.",
      "Rote Linsen und gehackte Tomaten sowie 150 ml Brühe zugeben und 15 Minuten weich köcheln.",
      "Parallel die Pasta al dente kochen und mit der Linsen-Bolognese servieren."
    ]
  },
  {
    id: "r_t4_vg3",
    name: "Mexikanische Black-Bean-Quinoa-Bowl mit Mais & Guacamole",
    type: "veggie",
    category: "schicht",
    prep: "schnell",
    tools: ["Topf", "Schüssel"],
    mealCategory: "Abendessen",
    cals: 660,
    prot: 30,
    carbs: 92,
    fat: 18,
    gluten: false,
    lactose: true,
    ingredients: [
      { name: "Quinoa (ungekocht)", amount: 85, unit: "g", department: "Getreide" },
      { name: "Schwarze Bohnen (Dose, abgespült)", amount: 150, unit: "g", department: "Hülsenfrüchte" },
      { name: "Mais & rote Paprika", amount: 140, unit: "g", department: "Obst & Gemüse" },
      { name: "Avocado", amount: 70, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Quinoa in der doppelten Menge Salzwasser 15 Minuten quellen lassen.",
      "Schwarze Bohnen, Mais, gewürfelte Paprika und zerdrückte Avocado unterheben, mit Kreuzkümmel und Limette abschmecken."
    ]
  },
  {
    id: "r_t4_vg4",
    name: "Herzhaftes Tofu-Scramble (Veganes Rührei) mit Vollkornbrot",
    type: "veggie",
    category: "rustikal",
    prep: "schnell",
    tools: ["Pfanne"],
    mealCategory: "Frühstück",
    cals: 540,
    prot: 34,
    carbs: 52,
    fat: 20,
    gluten: true,
    lactose: true,
    ingredients: [
      { name: "Naturtofu", amount: 180, unit: "g", department: "Milchprodukte / Veggie" },
      { name: "Vollkornbrot", amount: 110, unit: "g", department: "Brot & Backwaren" },
      { name: "Kirschtomaten & Schnittlauch", amount: 100, unit: "g", department: "Obst & Gemüse" },
      { name: "Kurkuma, Kala Namak (Schwefelsalz) & Olivenöl", amount: 8, unit: "g", department: "Gewürze & Öle" }
    ],
    steps: [
      "Tofu mit den Händen oder einer Gabel in eine heiße Pfanne krümeln.",
      "Mit Kurkuma (für die gelbe Farbe), Pfeffer und geviertelten Kirschtomaten 5 Minuten anbraten und auf dem Vollkornbrot anrichten."
    ]
  },

  // --- 5. BLITZ-KÜCHE OHNE KOCHEN & SCHICHTARBEIT ---
  {
    id: "r_t4_nc1",
    name: "Overnight Oats „Schwarzwälder Kirsch“ mit Chiasamen & Skyr",
    type: "classic",
    category: "schicht",
    prep: "nocook",
    tools: ["Schraubglas / Dose"],
    mealCategory: "Frühstück",
    cals: 560,
    prot: 42,
    carbs: 68,
    fat: 11,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Zarte Haferflocken", amount: 80, unit: "g", department: "Getreide" },
      { name: "Skyr oder Magerquark", amount: 150, unit: "g", department: "Milchprodukte" },
      { name: "Whey Protein Schoko", amount: 25, unit: "g", department: "Supplemente" },
      { name: "Sauerkirschen", amount: 100, unit: "g", department: "Obst & Gemüse" },
      { name: "Chiasamen", amount: 10, unit: "g", department: "Nüsse & Samen" }
    ],
    steps: [
      "Haferflocken, Chiasamen, Schoko-Whey und Skyr mit 100 ml Wasser oder Milch im Glas verrühren.",
      "Kirschen daraufgeben und über Nacht (oder mind. 2 Stunden) im Kühlschrank ziehen lassen."
    ]
  },
  {
    id: "r_t4_nc2",
    name: "Brot & Eisen Vesper-Platte: Roastbeef, Ei, Hüttenkäse & Bauernbrot",
    type: "classic",
    category: "rustikal",
    prep: "nocook",
    tools: ["Brett", "Messer"],
    mealCategory: "Abendessen",
    cals: 640,
    prot: 56,
    carbs: 54,
    fat: 20,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Sauerteig-Bauernbrot", amount: 130, unit: "g", department: "Brot & Backwaren" },
      { name: "Roastbeef-Aufschnitt oder Rinderschinken", amount: 100, unit: "g", department: "Fleisch & Wurst" },
      { name: "Eier (hartgekocht, verzehrfertig)", amount: 2, unit: "Stück", department: "Milchprodukte" },
      { name: "Körniger Frischkäse", amount: 100, unit: "g", department: "Milchprodukte" },
      { name: "Gewürzgurken & Radieschen", amount: 100, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "Bauernbrot in kräftige Scheiben schneiden und mit körnigem Frischkäse bestreichen.",
      "Mit Roastbeef und halbierten Eiern belegen, Gurken und Radieschen dazu essen – 0 Minuten Kochzeit!"
    ]
  },
  {
    id: "r_t4_nc3",
    name: "Mediterraner Couscous-Feta-Hähnchen-Salat (5-Minuten-Quellmethode)",
    type: "classic",
    category: "schicht",
    prep: "nocook",
    tools: ["Schüssel", "Wasserkocher"],
    mealCategory: "Mittagessen",
    cals: 680,
    prot: 52,
    carbs: 72,
    fat: 18,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Couscous (Instant)", amount: 100, unit: "g", department: "Getreide" },
      { name: "Hähnchenbrust-Streifen (fertig gegart)", amount: 150, unit: "g", department: "Fleisch & Wurst" },
      { name: "Feta light", amount: 60, unit: "g", department: "Milchprodukte" },
      { name: "Gurke, Tomate & Minze", amount: 180, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Zitronensaft", amount: 10, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "Couscous in einer Schüssel mit 150 ml kochendem Salzwasser aus dem Wasserkocher übergießen und 5 Minuten abgedeckt quellen lassen.",
      "Mit einer Gabel auflockern, gewürfeltes Gemüse, Hähnchenstreifen und zerbröselten Feta unterheben."
    ]
  }
,
  // --- 6. SMART FAST-FOOD & RESTAURANT-STYLE DAHEIM (HIGH-PROTEIN, OHNE KALORIENFALLE!) ---
  {
    id: "r_t4_ff1",
    name: "Fitness-Döner-Teller Daheim: Knusprige Hähnchen-Kebab-Streifen, Reis, Rotkohl & Skyr-Knoblauchsauce",
    type: "classic",
    category: "familie",
    prep: "schnell",
    tools: ["Pfanne", "Topf"],
    mealCategory: "Mittagessen",
    cals: 685,
    prot: 58,
    carbs: 78,
    fat: 14,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Hähnchenbrustfilet oder Putenbrust (dünn geschnitten)", amount: 210, unit: "g", department: "Fleisch & Wurst" },
      { name: "Basmatireis (Trockengewicht)", amount: 95, unit: "g", department: "Getreide" },
      { name: "Skyr Natur (für Döner-Knoblauch-Kräutersauce)", amount: 120, unit: "g", department: "Milchprodukte" },
      { name: "Rotkohl, Eisbergsalat, Gurke & Tomate", amount: 220, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Gyros-/Kebab-Gewürz", amount: 8, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "🍚 Basmatireis in Salzwasser garen.",
      "🥙 Hähnchenstreifen mit Kebab-/Gyrosgewürz im heißen Öl 6 Min. knusprig braten.",
      "🥣 Aus Skyr, etwas Wasser, Knoblauch, Dill, Zitronensaft, Salz und Pfeffer eine kalorienarme Döner-Weiße-Sauce rühren (spart 350 kcal gegenüber Imbiss-Mayosauce!)."
    ]
  },
  {
    id: "r_t4_ff2",
    name: "High-Protein Dürüm Kebab-Rolle mit Rindertatar/Hähnchen, Rotkohl & Kräuter-Skyr",
    type: "classic",
    category: "schicht",
    prep: "schnell",
    tools: ["Pfanne"],
    mealCategory: "Abendessen",
    cals: 650,
    prot: 54,
    carbs: 68,
    fat: 16,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Vollkorn-Tortilla Wraps (2 Stück)", amount: 120, unit: "g", department: "Brot & Backwaren" },
      { name: "Hähnchenbrust-Streifen oder Rindertatar", amount: 190, unit: "g", department: "Fleisch & Wurst" },
      { name: "Skyr Natur & Knoblauch", amount: 100, unit: "g", department: "Milchprodukte" },
      { name: "Eisbergsalat, Tomate, Gurke & Zwiebelringe", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl", amount: 6, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "🥙 Fleisch kräftig mit Kreuzkümmel, Paprika, Oregano und Knoblauch in der Pfanne anbraten.",
      "🌯 Wraps kurz erwärmen, mit Knoblauch-Skyr bestreichen, Salat und heißes Fleisch einrollen – schmeckt wie beim Lieblings-Döner!"
    ]
  },
  {
    id: "r_t4_ff3",
    name: "Double Smash-Cheeseburger (Protein-Style) mit Ofen-Wedges & Big-Mac-Skyr-Sauce",
    type: "classic",
    category: "rustikal",
    prep: "ofen",
    tools: ["Backofen", "Pfanne"],
    mealCategory: "Abendessen",
    cals: 710,
    prot: 58,
    carbs: 66,
    fat: 20,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Rindertatar / mageres Rinderhack (2 Patties)", amount: 200, unit: "g", department: "Fleisch & Wurst" },
      { name: "Vollkorn-Burger-Bun oder Roggenbrötchen", amount: 85, unit: "g", department: "Brot & Backwaren" },
      { name: "Kartoffeln (für Ofen-Wedges)", amount: 220, unit: "g", department: "Obst & Gemüse" },
      { name: "Cheddar Light / Schmelzkäse Light (2 Scheiben)", amount: 40, unit: "g", department: "Milchprodukte" },
      { name: "Skyr, Senf, Light-Ketchup & Gewürzgurken (Burger-Sauce)", amount: 70, unit: "g", department: "Milchprodukte" },
      { name: "Rapsöl", amount: 6, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "🍟 Kartoffelspalten bei 200 °C Umluft 22 Min. im Ofen knusprig backen.",
      "🍔 Rinderhack zu 2 flachen Smash-Patties drücken, in der heißen Pfanne je Seite 2 Min. scharf braten, Käse light darauf schmelzen und im gerösteten Bun mit der selbstgemachten Big-Mac-Skyr-Sauce servieren."
    ]
  },
  {
    id: "r_t4_ff4",
    name: "Asia-Imbiss Daheim: Gebratene Hähnchen-Nudel-Box mit Wok-Gemüse & Soja-Ingwer-Glaze",
    type: "classic",
    category: "kampfsport",
    prep: "schnell",
    tools: ["Pfanne / Wok", "Topf"],
    mealCategory: "Mittagessen",
    cals: 690,
    prot: 54,
    carbs: 84,
    fat: 14,
    gluten: true,
    lactose: true,
    ingredients: [
      { name: "Hähnchenbrustfilet (in Streifen)", amount: 200, unit: "g", department: "Fleisch & Wurst" },
      { name: "Mie-Nudeln oder Vollkornnudeln (Trockengewicht)", amount: 105, unit: "g", department: "Getreide" },
      { name: "Karotten, Lauch, Spitzkohl & Sojasprossen", amount: 240, unit: "g", department: "Obst & Gemüse" },
      { name: "Sojasauce & Sesamöl", amount: 20, unit: "ml", department: "Asiatisch" }
    ],
    steps: [
      "🍜 Nudeln kurz garen und abtropfen lassen.",
      "🥢 Hähnchenstreifen im heißen Wok 4 Min. scharf anbraten, fein geschnittenes Wok-Gemüse und Nudeln zugeben, mit Sojasauce Pfannenrühren – 60 % weniger Fett als vom Imbiss!"
    ]
  },
  {
    id: "r_t4_ff5",
    name: "Griechischer Gyros-Teller (Hähnchen/Pute) mit Ofen-Pommes, Krautsalat & Tzatziki Light",
    type: "classic",
    category: "rustikal",
    prep: "ofen",
    tools: ["Backofen", "Pfanne"],
    mealCategory: "Abendessen",
    cals: 675,
    prot: 56,
    carbs: 72,
    fat: 15,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Hähnchen- oder Putenbrust (in Gyros-Streifen)", amount: 210, unit: "g", department: "Fleisch & Wurst" },
      { name: "Kartoffeln (in Pommes-Stiften, Rohgewicht)", amount: 320, unit: "g", department: "Obst & Gemüse" },
      { name: "Skyr Natur & geraspelte Salatgurke (Tzatziki Light)", amount: 180, unit: "g", department: "Milchprodukte" },
      { name: "Spitzkohl / Weißkohl & rote Zwiebel", amount: 160, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Gyrosgewürz", amount: 8, unit: "ml", department: "Gewürze & Öle" }
    ],
    steps: [
      "🍟 Kartoffelstifte im Ofen bei 200 °C Umluft 25 Min. knusprig backen.",
      "🇬🇷 Fleisch mit Gyrosgewürz und Zwiebelringen in der Pfanne kross braten und mit frischem Skyr-Tzatziki servieren."
    ]
  },
  {
    id: "r_t4_ff6",
    name: "High-Protein Quark-Öl-Teig Steinofen-Pizza (Margherita / Tonno / Pute) vom Blech",
    type: "classic",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Backblech"],
    mealCategory: "Abendessen",
    cals: 680,
    prot: 56,
    carbs: 72,
    fat: 16,
    gluten: true,
    lactose: false,
    ingredients: [
      { name: "Dinkelmehl (für den schnellen Protein-Teig)", amount: 90, unit: "g", department: "Getreide" },
      { name: "Magerquark / Skyr (im Teig)", amount: 140, unit: "g", department: "Milchprodukte" },
      { name: "Putenbrust-Schinken oder Thunfisch", amount: 90, unit: "g", department: "Fleisch & Wurst" },
      { name: "Mozzarella Light (gerieben)", amount: 80, unit: "g", department: "Milchprodukte" },
      { name: "Passierte Tomaten, Champignons & Paprika", amount: 200, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "🍕 Mehl, Magerquark, 1 TL Backpulver und 1 Prise Salz ohne Gehzeit zu einem geschmeidigen Pizzateig verkneten und dünn ausrollen.",
      "🧀 Mit gewürzten Tomaten, Gemüse, Putenbrust/Thunfisch und Mozzarella Light belegen und bei 210 °C Umluft 14–16 Min. knusprig backen."
    ]
  },

  // --- 7. SPEZIAL-NISCHEN FÜR STRENGE ALLERGIE- & FILTER-KOMBINATIONEN ---
  // (Rein Vegan + Nussfrei + Sojafrei + Glutenfrei + No-Cook / Kaltküche)
  {
    id: "r_t4_sp1",
    name: "Rein Veganes No-Cook Beeren-Kokos-Reisflocken-Bowl mit Hanf-/Kürbiskernen (Gluten-, Soja- & Nussfrei!)",
    type: "veggie",
    category: "athlet",
    prep: "nocook",
    tools: ["Schüssel", "Wasserkocher"],
    mealCategory: "Frühstück",
    cals: 560,
    prot: 32,
    carbs: 74,
    fat: 14,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Reisflocken oder glutenfreie Haferflocken", amount: 85, unit: "g", department: "Getreide" },
      { name: "Veganes Erbsen-/Reis-Protein (oder Kürbiskerne)", amount: 35, unit: "g", department: "Supplemente" },
      { name: "Beeren-Mix & Banane", amount: 150, unit: "g", department: "Obst & Gemüse" },
      { name: "Kürbiskerne oder Chiasamen (nussfrei)", amount: 20, unit: "g", department: "Nüsse & Samen" },
      { name: "Hafer- oder Kokosdrink ungesüßt", amount: 220, unit: "ml", department: "Pflanzendrinks" }
    ],
    steps: [
      "🥣 Flocken mit warmem oder kaltem Pflanzendrink verrühren, 3 Min. ziehen lassen und mit Beeren sowie Kürbiskernen toppen – 100 % vegan, glutenfrei, laktosefrei, sojafrei und nussfrei!"
    ]
  },
  {
    id: "r_t4_sp2",
    name: "Rein Vegane Mediterrane Kichererbsen-Quinoa-Bowl mit Avocado & Zitrone (Soja-, Gluten- & Nussfrei)",
    type: "veggie",
    category: "schicht",
    prep: "nocook",
    tools: ["Schüssel"],
    mealCategory: "Mittagessen",
    cals: 650,
    prot: 28,
    carbs: 84,
    fat: 20,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Kichererbsen (aus dem Glas, abgespült)", amount: 220, unit: "g", department: "Hülsenfrüchte" },
      { name: "Reiswaffeln oder vorgegarter Quinoa/Reis", amount: 75, unit: "g", department: "Getreide" },
      { name: "Avocado (Fruchtfleisch)", amount: 70, unit: "g", department: "Obst & Gemüse" },
      { name: "Kirschtomaten, Salatgurke & rote Paprika", amount: 220, unit: "g", department: "Obst & Gemüse" },
      { name: "Kürbiskerne, Olivenöl & Zitronensaft", amount: 20, unit: "g", department: "Gewürze & Öle" }
    ],
    steps: [
      "🥗 Kichererbsen, gewürfeltes Gemüse, Avocado und Kürbiskerne mit Zitronensaft, Kräutern und Olivenöl vermengen – komplett ohne Kochen, ohne Soja, ohne Gluten und ohne Nüsse!"
    ]
  },
  {
    id: "r_t4_sp3",
    name: "Rein Veganes Süßkartoffel-Rote-Linsen-Ofenblech mit Spinat & Tahini (Gluten-, Soja- & Nussfrei)",
    type: "veggie",
    category: "familie",
    prep: "ofen",
    tools: ["Backofen", "Auflaufform"],
    mealCategory: "Abendessen",
    cals: 670,
    prot: 34,
    carbs: 94,
    fat: 16,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Rote Linsen (Trockengewicht)", amount: 100, unit: "g", department: "Hülsenfrüchte" },
      { name: "Süßkartoffeln (gewürfelt, Rohgewicht)", amount: 280, unit: "g", department: "Obst & Gemüse" },
      { name: "Passierte Tomaten & Gemüsebrühe", amount: 220, unit: "g", department: "Konserven" },
      { name: "Blattspinat & Zucchini", amount: 200, unit: "g", department: "Obst & Gemüse" },
      { name: "Tahini (Sesammus) oder Olivenöl", amount: 18, unit: "g", department: "Gewürze & Öle" }
    ],
    steps: [
      "🔥 Süßkartoffelwürfel, Zucchini, rote Linsen, passierte Tomaten und 200 ml Gemüsebrühe in einer Auflaufform mischen und bei 200 °C Umluft 25 Min. im Ofen backen, bis Linsen und Süßkartoffeln weich sind."
    ]
  },
  {
    id: "r_t4_sp4",
    name: "No-Cook Pescetarisches Lachs-Avocado-Reiswaffel-Board mit Gurkensalat (Gluten-, Laktose- & Nussfrei)",
    type: "classic",
    category: "kampfsport",
    prep: "nocook",
    tools: ["Teller", "Messer"],
    mealCategory: "Mittagessen",
    cals: 630,
    prot: 46,
    carbs: 62,
    fat: 20,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Stremellachs oder Räucherlachs (verzehrfertig)", amount: 160, unit: "g", department: "Fisch" },
      { name: "Reiswaffeln", amount: 75, unit: "g", department: "Getreide" },
      { name: "Avocado", amount: 65, unit: "g", department: "Obst & Gemüse" },
      { name: "Salatgurke, Kirschtomaten & Dill", amount: 220, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "🐟 Reiswaffeln mit zerdrückter Avocado bestreichen, Stremellachs darauf verteilen und mit frischem Dill sowie Gurken-Tomaten-Salat ohne Kochen genießen."
    ]
  },
  {
    id: "r_t4_sp5",
    name: "Gluten- & Laktosefreier No-Cook Puten-Avocado-Maiswaffel-Snack mit Tomaten",
    type: "classic",
    category: "schicht",
    prep: "nocook",
    tools: ["Messer"],
    mealCategory: "Snack",
    cals: 410,
    prot: 36,
    carbs: 40,
    fat: 11,
    gluten: false,
    lactose: false,
    ingredients: [
      { name: "Putenbrust-Aufschnitt (natur, gluten- & laktosefrei)", amount: 130, unit: "g", department: "Fleisch & Wurst" },
      { name: "Mais- oder Reiswaffeln", amount: 45, unit: "g", department: "Getreide" },
      { name: "Avocado (als Aufstrich statt Butter/Frischkäse)", amount: 55, unit: "g", department: "Obst & Gemüse" },
      { name: "Kirschtomaten & Gurke", amount: 140, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: [
      "⚡ Avocado mit Salz und Pfeffer auf die Mais-/Reiswaffeln streichen und dick mit Putenbrust belegen."
    ]
  }
,
  // --- v37.10 VIELFALTS-UPGRADE: +15 ABWECHSLUNGSREICHE FRÜHSTÜCKE ---
  {
    id: "r_v3710_bf1", name: "Herzhaftes Vollkorn-Avocado-Ei-Brot mit Kresse",
    type: "veggie", category: "all", prep: "schnell", tools: ["Pfanne", "Toaster"], mealCategory: "Frühstück",
    cals: 520, prot: 26, carbs: 42, fat: 26, gluten: true, lactose: false,
    ingredients: [
      { name: "Vollkornbrot", amount: 100, unit: "g", department: "Getreide" },
      { name: "Eier (Größe M)", amount: 3, unit: "Stück", department: "Kühlregal" },
      { name: "Avocado", amount: 70, unit: "g", department: "Obst & Gemüse" },
      { name: "Kirschtomaten & Kresse", amount: 100, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Brot toasten, Avocado zerdrücken und mit Salz/Pfeffer aufstreichen.", "Eier als Spiegelei oder weich gekocht darauflegen und mit Tomaten toppen."]
  },
  {
    id: "r_v3710_bf2", name: "Schoko-Bananen-Overnight-Oats mit Chiasamen",
    type: "veggie", category: "schicht", prep: "nocook", tools: ["Schraubglas"], mealCategory: "Frühstück",
    cals: 540, prot: 34, carbs: 64, fat: 14, gluten: false, lactose: false,
    ingredients: [
      { name: "Zarte Haferflocken", amount: 70, unit: "g", department: "Getreide" },
      { name: "Sojadrink (ungesüßt)", amount: 220, unit: "ml", department: "Kühlregal" },
      { name: "Proteinpulver Schoko (vegan/Whey)", amount: 30, unit: "g", department: "Sonstiges" },
      { name: "Banane & 10g Chiasamen", amount: 110, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Alle Zutaten abends im Glas verrühren und über Nacht kaltstellen."]
  },
  {
    id: "r_v3710_bf3", name: "Lachstoast mit körnigem Frischkäse & Dill",
    type: "classic", category: "athlet", prep: "nocook", tools: ["Toaster"], mealCategory: "Frühstück",
    cals: 510, prot: 40, carbs: 44, fat: 18, gluten: true, lactose: true,
    ingredients: [
      { name: "Vollkorntoast / Sauerteigbrot", amount: 100, unit: "g", department: "Getreide" },
      { name: "Räucherlachs", amount: 100, unit: "g", department: "Fisch" },
      { name: "Körniger Frischkäse (light)", amount: 150, unit: "g", department: "Kühlregal" },
      { name: "Gurke & frischer Dill", amount: 100, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Brot toasten, Frischkäse aufstreichen, mit Lachs, Gurke und Dill belegen."]
  },
  {
    id: "r_v3710_bf4", name: "Apfel-Zimt-Quarkauflauf aus der Mikrowelle/Ofen",
    type: "veggie", category: "familie", prep: "ofen", tools: ["Auflaufform"], mealCategory: "Frühstück",
    cals: 530, prot: 42, carbs: 58, fat: 12, gluten: false, lactose: true,
    ingredients: [
      { name: "Magerquark", amount: 250, unit: "g", department: "Kühlregal" },
      { name: "Haferflocken", amount: 55, unit: "g", department: "Getreide" },
      { name: "Apfel (gewürfelt) & Zimt", amount: 150, unit: "g", department: "Obst & Gemüse" },
      { name: "Ei & 10g Walnüsse", amount: 70, unit: "g", department: "Kühlregal" }
    ],
    steps: ["Alles verrühren und 18 Min. bei 180 °C backen (oder 5 Min. Mikrowelle)."]
  },
  {
    id: "r_v3710_bf5", name: "Puten-Spinat-Omelett mit Süßkartoffel-Scheiben",
    type: "classic", category: "athlet", prep: "pfanne", tools: ["Pfanne"], mealCategory: "Frühstück",
    cals: 540, prot: 46, carbs: 42, fat: 19, gluten: false, lactose: false,
    ingredients: [
      { name: "Eier (Größe M)", amount: 3, unit: "Stück", department: "Kühlregal" },
      { name: "Putenbrust-Streifen", amount: 100, unit: "g", department: "Fleisch & Wurst" },
      { name: "Babyspinat & Paprika", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Süßkartoffel (vorgegart/gewürfelt)", amount: 180, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Pute, Spinat und Süßkartoffel anbraten, verquirlte Eier darüber stocken lassen."]
  },
  {
    id: "r_v3710_bf6", name: "Warmer Buchweizen-Porridge mit Beeren & Mandelmus",
    type: "veggie", category: "all", prep: "topf", tools: ["Topf"], mealCategory: "Frühstück",
    cals: 510, prot: 28, carbs: 64, fat: 15, gluten: false, lactose: false,
    ingredients: [
      { name: "Buchweizenflocken (glutenfrei)", amount: 75, unit: "g", department: "Getreide" },
      { name: "Sojadrink (ungesüßt)", amount: 250, unit: "ml", department: "Kühlregal" },
      { name: "TK-Beerenmix", amount: 140, unit: "g", department: "Obst & Gemüse" },
      { name: "Proteinpulver Vanille & 12g Mandelmus", amount: 35, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Buchweizenflocken in Sojadrink 4 Min. köcheln, Protein einrühren, mit Beeren & Mandelmus toppen."]
  },
  {
    id: "r_v3710_bf7", name: "Türkisches Menemen (Rührei in Tomaten-Paprika-Pfanne)",
    type: "veggie", category: "all", prep: "pfanne", tools: ["Pfanne"], mealCategory: "Frühstück",
    cals: 520, prot: 28, carbs: 46, fat: 24, gluten: true, lactose: false,
    ingredients: [
      { name: "Eier (Größe M)", amount: 3, unit: "Stück", department: "Kühlregal" },
      { name: "Tomaten & Spitzpaprika", amount: 240, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Paprikapulver", amount: 10, unit: "ml", department: "Sonstiges" },
      { name: "Vollkorn-Fladenbrot / Brot", amount: 90, unit: "g", department: "Getreide" }
    ],
    steps: ["Paprika und Tomaten in Öl weich schmoren, Eier unterrühren und cremig stocken lassen, mit Brot essen."]
  },
  {
    id: "r_v3710_bf8", name: "High-Protein Skyr-Waffeln mit heißen Kirschen",
    type: "veggie", category: "familie", prep: "schnell", tools: ["Waffeleisen/Pfanne"], mealCategory: "Frühstück",
    cals: 540, prot: 40, carbs: 64, fat: 12, gluten: false, lactose: true,
    ingredients: [
      { name: "Skyr Natur", amount: 200, unit: "g", department: "Kühlregal" },
      { name: "Hafermehl / gemahlene Haferflocken", amount: 65, unit: "g", department: "Getreide" },
      { name: "Eier (Größe M)", amount: 2, unit: "Stück", department: "Kühlregal" },
      { name: "Sauerkirschen (ungesüßt)", amount: 150, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Skyr, Hafermehl, Eier und Backpulver glattrühren, goldbraun backen und mit warmen Kirschen servieren."]
  },
  {
    id: "r_v3710_bf9", name: "Tofu-Scramble (Veganes Rührei) mit Kurkuma & Bauernbrot",
    type: "veggie", category: "all", prep: "pfanne", tools: ["Pfanne"], mealCategory: "Frühstück",
    cals: 500, prot: 34, carbs: 48, fat: 18, gluten: true, lactose: false,
    ingredients: [
      { name: "Naturtofu (zerbröselt)", amount: 200, unit: "g", department: "Kühlregal" },
      { name: "Vollkorn-Bauernbrot", amount: 100, unit: "g", department: "Getreide" },
      { name: "Champignons & Schnittlauch", amount: 140, unit: "g", department: "Obst & Gemüse" },
      { name: "Rapsöl, Kurkuma & Kala Namak", amount: 10, unit: "ml", department: "Sonstiges" }
    ],
    steps: ["Tofu mit Pilzen scharf anbraten, mit Kurkuma und Salz würzen, zum Brot servieren."]
  },
  {
    id: "r_v3710_bf10", name: "Hähnchen-Frischkäse-Wrap (Kaltes Schicht-Frühstück)",
    type: "classic", category: "schicht", prep: "nocook", tools: ["Messer"], mealCategory: "Frühstück",
    cals: 530, prot: 42, carbs: 54, fat: 15, gluten: true, lactose: true,
    ingredients: [
      { name: "Vollkorn-Tortilla Wrap", amount: 120, unit: "g", department: "Getreide" },
      { name: "Hähnchenbrust-Aufschnitt", amount: 130, unit: "g", department: "Fleisch & Wurst" },
      { name: "Frischkäse (light)", amount: 50, unit: "g", department: "Kühlregal" },
      { name: "Rucola, Gurke & Paprika", amount: 120, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Wraps mit Frischkäse bestreichen, Hähnchen und Gemüse einrollen – ideal zum Mitnehmen."]
  },
  {
    id: "r_v3710_bf11", name: "Mango-Kokos-Chia-Bowl mit Soja-Skyr",
    type: "veggie", category: "all", prep: "nocook", tools: ["Schüssel"], mealCategory: "Frühstück",
    cals: 500, prot: 30, carbs: 58, fat: 15, gluten: false, lactose: false,
    ingredients: [
      { name: "Soja-Skyr (ungesüßt, laktosefrei)", amount: 250, unit: "g", department: "Kühlregal" },
      { name: "Mango (frisch oder TK)", amount: 160, unit: "g", department: "Obst & Gemüse" },
      { name: "Glutenfreie Haferflocken / Crunch", amount: 50, unit: "g", department: "Getreide" },
      { name: "Chiasamen & Kokosraspeln", amount: 20, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Soja-Skyr mit Chiasamen mischen, mit Mango, Flocken und Kokos toppen."]
  },
  {
    id: "r_v3710_bf12", name: "Herzhafter Hüttenkäse-Teller mit Schinken, Ei & Knäckebrot",
    type: "classic", category: "schicht", prep: "nocook", tools: ["Teller"], mealCategory: "Frühstück",
    cals: 490, prot: 44, carbs: 40, fat: 16, gluten: true, lactose: true,
    ingredients: [
      { name: "Körniger Frischkäse / Hüttenkäse", amount: 200, unit: "g", department: "Kühlregal" },
      { name: "Puten- oder Kochschinken (mager)", amount: 80, unit: "g", department: "Fleisch & Wurst" },
      { name: "Hartgekochtes Ei", amount: 1, unit: "Stück", department: "Kühlregal" },
      { name: "Vollkorn-Knäckebrot & Radieschen", amount: 70, unit: "g", department: "Getreide" }
    ],
    steps: ["Hüttenkäse mit Schnittlauch würzen, mit Schinken, Ei, Radieschen und Knäckebrot servieren."]
  },
  {
    id: "r_v3710_bf13", name: "Bananen-Hafer-Pancakes mit Beeren-Kompott (Ohne Zucker)",
    type: "veggie", category: "familie", prep: "pfanne", tools: ["Mixer", "Pfanne"], mealCategory: "Frühstück",
    cals: 540, prot: 34, carbs: 68, fat: 14, gluten: false, lactose: false,
    ingredients: [
      { name: "Haferflocken", amount: 70, unit: "g", department: "Getreide" },
      { name: "Reife Banane", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Eier (Größe M)", amount: 2, unit: "Stück", department: "Kühlregal" },
      { name: "Beeren & 20g Proteinpulver", amount: 150, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Haferflocken, Banane, Eier und Protein pürieren und als kleine Pancakes ausbacken."]
  },
  {
    id: "r_v3710_bf14", name: "Warmer Milchreis-Protein-Brei mit Apfelmus & Zimt",
    type: "veggie", category: "athlet", prep: "topf", tools: ["Topf"], mealCategory: "Frühstück",
    cals: 560, prot: 36, carbs: 84, fat: 8, gluten: false, lactose: true,
    ingredients: [
      { name: "Milchreis / Reisflocken", amount: 75, unit: "g", department: "Getreide" },
      { name: "Fettarme Milch (oder laktosefrei)", amount: 250, unit: "ml", department: "Kühlregal" },
      { name: "Whey Vanille / Magerquark", amount: 30, unit: "g", department: "Sonstiges" },
      { name: "Apfelmark (ungesüßt) & Zimt", amount: 120, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Reisflocken in Milch 3 Min. aufkochen, Protein einrühren und mit Apfelmark & Zimt servieren."]
  },
  {
    id: "r_v3710_bf15", name: "Mediterranes Feta-Tomaten-Brot mit Oliven & Rucola",
    type: "veggie", category: "all", prep: "nocook", tools: ["Messer"], mealCategory: "Frühstück",
    cals: 510, prot: 27, carbs: 50, fat: 22, gluten: true, lactose: true,
    ingredients: [
      { name: "Sauerteig- oder Dinkelbrot", amount: 110, unit: "g", department: "Getreide" },
      { name: "Feta light (zerbröselt)", amount: 110, unit: "g", department: "Kühlregal" },
      { name: "Tomaten, Rucola & 20g Oliven", amount: 160, unit: "g", department: "Obst & Gemüse" },
      { name: "Olivenöl & Oregano", amount: 8, unit: "ml", department: "Sonstiges" }
    ],
    steps: ["Brot belegen, mit Oregano und etwas Olivenöl verfeinern."]
  },

  // --- v37.10 VIELFALTS-UPGRADE: +15 ABWECHSLUNGSREICHE SNACKS ---
  {
    id: "r_v3710_sn1", name: "Apfelspalten mit Erdnussmus & Skyr-Zimt-Dip",
    type: "veggie", category: "all", prep: "nocook", tools: ["Messer", "Schüssel"], mealCategory: "Snack",
    cals: 350, prot: 26, carbs: 36, fat: 11, gluten: false, lactose: true,
    ingredients: [
      { name: "Apfel", amount: 160, unit: "g", department: "Obst & Gemüse" },
      { name: "Skyr Natur", amount: 200, unit: "g", department: "Kühlregal" },
      { name: "Erdnussmus (100%)", amount: 18, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Skyr mit Zimt verrühren, Erdnussmus toppen und Apfelspalten dippen."]
  },
  {
    id: "r_v3710_sn2", name: "Edamame-Meersalz-Box mit Sesam (Vegan & Proteinreich)",
    type: "veggie", category: "schicht", prep: "schnell", tools: ["Box"], mealCategory: "Snack",
    cals: 340, prot: 28, carbs: 24, fat: 14, gluten: false, lactose: false,
    ingredients: [
      { name: "Edamame (geschält, TK)", amount: 220, unit: "g", department: "Obst & Gemüse" },
      { name: "Sesamöl & grobes Meersalz", amount: 6, unit: "ml", department: "Sonstiges" }
    ],
    steps: ["Edamame 3 Min. in kochendem Wasser garen, abgießen und mit Meersalz & Sesamöl mischen."]
  },
  {
    id: "r_v3710_sn3", name: "Harzer-Käse-Chips oder Scheiben mit Brezel & Senf",
    type: "veggie", category: "rustikal", prep: "nocook", tools: ["Teller"], mealCategory: "Snack",
    cals: 360, prot: 38, carbs: 42, fat: 4, gluten: true, lactose: false,
    ingredients: [
      { name: "Harzer Käse (von Natur aus laktosefrei)", amount: 100, unit: "g", department: "Kühlregal" },
      { name: "Laugenbrezel / Laugenstange", amount: 85, unit: "g", department: "Getreide" },
      { name: "Senf & Gewürzgurken", amount: 60, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Harzer Käse mit Senf und Gurken zur Brezel essen – extrem proteinreich!"]
  },
  {
    id: "r_v3710_sn4", name: "Thunfisch-Gurken-Röllchen mit Maiswaffeln",
    type: "classic", category: "athlet", prep: "nocook", tools: ["Schüssel"], mealCategory: "Snack",
    cals: 350, prot: 38, carbs: 34, fat: 6, gluten: false, lactose: false,
    ingredients: [
      { name: "Thunfisch im eigenen Saft", amount: 140, unit: "g", department: "Fisch" },
      { name: "Maiswaffeln", amount: 40, unit: "g", department: "Getreide" },
      { name: "Salatgurke, Zitrone & 1 TL Olivenöl", amount: 150, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Thunfisch abtropfen, mit Zitrone & Öl anmachen und mit Gurke auf Maiswaffeln essen."]
  },
  {
    id: "r_v3710_sn5", name: "Geröstete Kichererbsen-Crunch-Box mit Paprika",
    type: "veggie", category: "schicht", prep: "ofen", tools: ["Backblech"], mealCategory: "Snack",
    cals: 370, prot: 18, carbs: 50, fat: 10, gluten: false, lactose: false,
    ingredients: [
      { name: "Kichererbsen (abgetropft, Dose)", amount: 240, unit: "g", department: "Sonstiges" },
      { name: "Olivenöl, Paprika edelsüß & Kreuzkümmel", amount: 8, unit: "ml", department: "Sonstiges" }
    ],
    steps: ["Kichererbsen trocken tupfen, würzen und 20 Min. bei 200 °C knusprig rösten."]
  },
  {
    id: "r_v3710_sn6", name: "Hüttenkäse-Beeren-Becher mit Kürbiskernen",
    type: "veggie", category: "all", prep: "nocook", tools: ["Löffel"], mealCategory: "Snack",
    cals: 340, prot: 30, carbs: 26, fat: 12, gluten: false, lactose: true,
    ingredients: [
      { name: "Körniger Frischkäse (light)", amount: 200, unit: "g", department: "Kühlregal" },
      { name: "Blaubeeren / Himbeeren", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Kürbiskerne & 1 TL Honig", amount: 20, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Alles direkt im Becher mischen – in 30 Sekunden fertig."]
  },
  {
    id: "r_v3710_sn7", name: "Beef Jerky / Puten-Sticks mit Banane & Cashews",
    type: "classic", category: "schicht", prep: "nocook", tools: ["Keine"], mealCategory: "Snack",
    cals: 370, prot: 30, carbs: 34, fat: 12, gluten: false, lactose: false,
    ingredients: [
      { name: "Beef Jerky oder magere Puten-Sticks", amount: 50, unit: "g", department: "Fleisch & Wurst" },
      { name: "Banane", amount: 120, unit: "g", department: "Obst & Gemüse" },
      { name: "Cashewkerne (ungeröstet)", amount: 20, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Perfekter Rucksack- & Büro-Snack ohne Kühlung."]
  },
  {
    id: "r_v3710_sn8", name: "Mozzarella-Light-Tomaten-Spieße mit Vollkorn-Grissini",
    type: "veggie", category: "familie", prep: "nocook", tools: ["Teller"], mealCategory: "Snack",
    cals: 350, prot: 28, carbs: 30, fat: 13, gluten: true, lactose: true,
    ingredients: [
      { name: "Mozzarella light (Mini-Kugeln)", amount: 125, unit: "g", department: "Kühlregal" },
      { name: "Kirschtomaten & Basilikum", amount: 150, unit: "g", department: "Obst & Gemüse" },
      { name: "Vollkorn-Grissini oder Knäckebrot", amount: 40, unit: "g", department: "Getreide" }
    ],
    steps: ["Tomaten und Mozzarella mit Balsamico beträufeln und mit Grissini genießen."]
  },
  {
    id: "r_v3710_sn9", name: "Hummus-Gemüse-Sticks mit gekochten Eiern",
    type: "veggie", category: "all", prep: "nocook", tools: ["Messer"], mealCategory: "Snack",
    cals: 360, prot: 20, carbs: 26, fat: 19, gluten: false, lactose: false,
    ingredients: [
      { name: "Hummus (natur)", amount: 90, unit: "g", department: "Kühlregal" },
      { name: "Hartgekochte Eier", amount: 2, unit: "Stück", department: "Kühlregal" },
      { name: "Karotten, Paprika & Gurken-Sticks", amount: 200, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Gemüse in Sticks schneiden und mit Hummus sowie Eiern snacken."]
  },
  {
    id: "r_v3710_sn10", name: "Protein-Eiskaffee (Iced Coffee Shake) mit Haferkeks",
    type: "veggie", category: "athlet", prep: "nocook", tools: ["Shaker"], mealCategory: "Snack",
    cals: 330, prot: 30, carbs: 36, fat: 7, gluten: false, lactose: false,
    ingredients: [
      { name: "Kalter Espresso / Filterkaffee", amount: 150, unit: "ml", department: "Sonstiges" },
      { name: "Sojadrink oder fettarme Milch", amount: 200, unit: "ml", department: "Kühlregal" },
      { name: "Proteinpulver Vanille/Karamell", amount: 30, unit: "g", department: "Sonstiges" },
      { name: "Reiswaffel mit Zartbitter / Haferkeks", amount: 35, unit: "g", department: "Getreide" }
    ],
    steps: ["Kaffee, Milch, Eiswürfel und Protein kräftig shaken."]
  },
  {
    id: "r_v3710_sn11", name: "Räuchertofu-Würfel mit Weintrauben & Walnüssen",
    type: "veggie", category: "schicht", prep: "nocook", tools: ["Box"], mealCategory: "Snack",
    cals: 360, prot: 24, carbs: 28, fat: 17, gluten: false, lactose: false,
    ingredients: [
      { name: "Räuchertofu (gewürfelt)", amount: 120, unit: "g", department: "Kühlregal" },
      { name: "Weintrauben (kernlos)", amount: 150, unit: "g", department: "Obst & Gemüse" },
      { name: "Walnüsse", amount: 18, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Tofu würfeln, mit gewaschenen Trauben und Walnüssen in eine Snackbox füllen."]
  },
  {
    id: "r_v3710_sn12", name: "Magerquark-Stracciatella-Creme mit Kakaonibs",
    type: "veggie", category: "athlet", prep: "nocook", tools: ["Schüssel"], mealCategory: "Snack",
    cals: 340, prot: 34, carbs: 28, fat: 9, gluten: false, lactose: true,
    ingredients: [
      { name: "Magerquark", amount: 250, unit: "g", department: "Kühlregal" },
      { name: "Zartbitterschokolade (85%, gehackt) / Kakaonibs", amount: 18, unit: "g", department: "Sonstiges" },
      { name: "Birne oder Banane (klein)", amount: 100, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Quark mit etwas Wasser cremig rühren, Schokostückchen und Obst unterheben."]
  },
  {
    id: "r_v3710_sn13", name: "Putenbrust-Dattel-Nuss-Mix (Pre-Workout Turbo)",
    type: "classic", category: "athlet", prep: "nocook", tools: ["Keine"], mealCategory: "Snack",
    cals: 370, prot: 32, carbs: 42, fat: 8, gluten: false, lactose: false,
    ingredients: [
      { name: "Putenbrust-Aufschnitt", amount: 120, unit: "g", department: "Fleisch & Wurst" },
      { name: "Medjool-Datteln (entsteint)", amount: 50, unit: "g", department: "Obst & Gemüse" },
      { name: "Mandeln", amount: 15, unit: "g", department: "Sonstiges" }
    ],
    steps: ["Schnelle Kohlenhydrate + mageres Protein – perfekt 60 Min. vor dem Training."]
  },
  {
    id: "r_v3710_sn14", name: "Mango-Lassi High-Protein (Skyr-Smoothie to go)",
    type: "veggie", category: "familie", prep: "nocook", tools: ["Mixer"], mealCategory: "Snack",
    cals: 350, prot: 28, carbs: 48, fat: 4, gluten: false, lactose: true,
    ingredients: [
      { name: "Skyr Natur (oder laktosefrei)", amount: 220, unit: "g", department: "Kühlregal" },
      { name: "Mango (TK oder frisch)", amount: 180, unit: "g", department: "Obst & Gemüse" },
      { name: "Wasser & Prise Kardamom", amount: 150, unit: "ml", department: "Sonstiges" }
    ],
    steps: ["Alle Zutaten fein mixen und kalt genießen."]
  },
  {
    id: "r_v3710_sn15", name: "Lachs-Avocado-Reiswaffel-Duo (Omega-3 Booster)",
    type: "classic", category: "all", prep: "nocook", tools: ["Messer"], mealCategory: "Snack",
    cals: 370, prot: 24, carbs: 32, fat: 16, gluten: false, lactose: false,
    ingredients: [
      { name: "Räucherlachs", amount: 80, unit: "g", department: "Fisch" },
      { name: "Reiswaffeln", amount: 35, unit: "g", department: "Getreide" },
      { name: "Avocado & Zitronensaft", amount: 60, unit: "g", department: "Obst & Gemüse" }
    ],
    steps: ["Reiswaffeln mit zerdrückter Avocado bestreichen und mit Räucherlachs belegen."]
  }
];

recipeDB.push(...rezepteTeil4);


// ============================================================================
// RE:MK 360° – Paket 2B: Rezept-Datenbank Lückenfüller (160 neue Gerichte)
// Schwerpunkte:
//   - 50x Frühstück (inkl. Veggie, Glutenfrei, Laktosefrei & 5-Minuten-Bowls)
//   - 40x Snacks & Pre-/Post-Workout (süß & herzhaft, Büro & Familie)
//   - 45x Leichte Gerichte < 400 kcal (Frauen, Diät-Phasen & leichtes Abendessen)
//   - 25x No-Cook & 5-Minuten-Abendbrote (Feierabend ohne Herd & Schichtdienst)
// Enthält zusätzlich erweiterte Makros (fiber, sugar, satFat, salt) & Top-6-Mikros.
// ============================================================================
if (typeof recipeDB === 'undefined') { window.recipeDB = []; }

const rezeptePaket2BV40 = [
  {"id":"r_p2b_fr01","name":"Beeren-Chia-Quark-Bowl (Laktosefrei & Glutenfrei)","desc":"Cremige Protein-Bowl aus laktosefreiem Skyr, Chiasamen und Waldbeeren – in 3 Minuten fertig.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":345,"prot":29,"carbs":32,"fat":9,"gluten":false,"lactose":false,"fiber":11.9,"sugar":13.4,"satFat":1.9,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Skyr Natur (laktosefrei)","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Beeren-Mix (frisch/TK)","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Chiasamen","amount":12,"unit":"g","department":"Nüsse & Samen"},{"name":"Mandeln gehobelt","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Skyr in eine Schüssel geben und glattrühren.","Beeren, Chiasamen und Mandeln darübergeben und kurz quellen lassen."]},
  {"id":"r_p2b_fr02","name":"Overnight Oats Apfel-Zimt (Vegan & Glutenfrei)","desc":"Über Nacht eingeweichte glutenfreie Haferflocken mit geriebenem Apfel, Zimt und veganem Protein.","type":"veggie","category":"schicht","prep":"nocook","tools":["Schraubglas","Reibe"],"mealCategory":"Frühstück","cals":390,"prot":24,"carbs":48,"fat":10,"gluten":false,"lactose":false,"fiber":7.4,"sugar":20.2,"satFat":2.1,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei)","amount":55,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":180,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":20,"unit":"g","department":"Supplemente"},{"name":"Apfel (gerieben)","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Walnüsse","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Haferflocken, Sojadrink, Proteinpulver und Zimt im Glas verrühren.","Geriebenen Apfel unterheben und über Nacht kaltstellen, morgens mit Walnüssen toppen."]},
  {"id":"r_p2b_fr03","name":"Herzhaftes Kurkuma-Tofu-Rührei mit Spinat","desc":"Würziges pflanzliches Rührei aus zerbröseltem Naturtofu, Blattspinat und Kirschtomaten.","type":"veggie","category":"athlet","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Frühstück","cals":340,"prot":27,"carbs":14,"fat":18,"gluten":false,"lactose":false,"fiber":3.5,"sugar":2.0,"satFat":3.8,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Naturtofu (fest)","amount":180,"unit":"g","department":"Kühlregal"},{"name":"Blattspinat","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":8,"unit":"g","department":"Öle"},{"name":"Hefeflocken","amount":8,"unit":"g","department":"Vorrat"}],"steps":["Olivenöl in der Pfanne erhitzen und zerbröselten Tofu mit Kurkuma und Kala Namak anbraten.","Spinat, halbierte Tomaten und Hefeflocken zugeben und 3 Minuten schwenken."]},
  {"id":"r_p2b_fr04","name":"Kokos-Mango-Chia-Pudding mit Hanfsamen","desc":"Tropisches Frühstück ohne Kochen mit Chiasamen, Kokosdrink, reifer Mango und Hanfsamen.","type":"veggie","category":"all","prep":"nocook","tools":["Schraubglas","Löffel"],"mealCategory":"Frühstück","cals":365,"prot":19,"carbs":34,"fat":16,"gluten":false,"lactose":false,"fiber":8.7,"sugar":14.3,"satFat":7.7,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Kokosdrink ungesüßt","amount":200,"unit":"ml","department":"Milchprodukte"},{"name":"Chiasamen","amount":25,"unit":"g","department":"Nüsse & Samen"},{"name":"Mango (reif, gewürfelt)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Hanfsamen geschält","amount":15,"unit":"g","department":"Nüsse & Samen"}],"steps":["Chiasamen im Kokosdrink einrühren und mindestens 30 Minuten (oder über Nacht) quellen lassen.","Mit gewürfelter Mango und Hanfsamen anrichten."]},
  {"id":"r_p2b_fr05","name":"Bananen-Buchweizen-Porridge mit Beeren","desc":"Warmes, nussiges Buchweizen-Porridge – komplett glutenfrei und laktosefrei.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Löffel"],"mealCategory":"Frühstück","cals":385,"prot":22,"carbs":54,"fat":8,"gluten":false,"lactose":false,"fiber":9.6,"sugar":22.7,"satFat":1.7,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Buchweizenflocken","amount":55,"unit":"g","department":"Getreide"},{"name":"Mandeldrink ungesüßt","amount":220,"unit":"ml","department":"Milchprodukte"},{"name":"Whey Isolat (laktosefrei)","amount":20,"unit":"g","department":"Supplemente"},{"name":"Banane (reif)","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Himbeeren","amount":70,"unit":"g","department":"Obst & Gemüse"}],"steps":["Buchweizenflocken mit Mandeldrink 4 Minuten sanft köcheln.","Topf vom Herd nehmen, Proteinpulver einrühren und mit Banane sowie Himbeeren toppen."]},
  {"id":"r_p2b_fr06","name":"Shakshuka-Frühstückspfanne mit 2 Eiern & Feta","desc":"Würzige Tomaten-Paprika-Pfanne mit pochierten Eiern und Feta – ganz ohne Brot glutenfrei.","type":"veggie","category":"rustikal","prep":"pfanne","tools":["Pfanne","Deckel"],"mealCategory":"Frühstück","cals":375,"prot":25,"carbs":18,"fat":22,"gluten":false,"lactose":true,"fiber":3.5,"sugar":2.5,"satFat":10.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Gehackte Tomaten (Dose)","amount":220,"unit":"g","department":"Vorrat"},{"name":"Paprika rot","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Feta Light","amount":40,"unit":"g","department":"Milchprodukte"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Paprika in Olivenöl anschwitzen, Tomaten und Kreuzkümmel zugeben und 5 Minuten einköcheln.","Zwei Mulden drücken, Eier hineinschlagen, Feta darüberbröseln und zugedeckt 5 Minuten stocken lassen."]},
  {"id":"r_p2b_fr07","name":"Grüne Smoothie-Bowl mit Spinat, Kiwi & Kürbiskernen","desc":"Frische Vitamin-Bowl aus Babyspinat, Kiwi, Banane und pflanzlichem Vanille-Protein.","type":"veggie","category":"athlet","prep":"schnell","tools":["Mixer","Schüssel"],"mealCategory":"Frühstück","cals":355,"prot":26,"carbs":38,"fat":10,"gluten":false,"lactose":false,"fiber":8.9,"sugar":16.0,"satFat":2.1,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Babyspinat","amount":60,"unit":"g","department":"Obst & Gemüse"},{"name":"Kiwi","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Banane (gefroren)","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Vegan Protein Vanille","amount":28,"unit":"g","department":"Supplemente"},{"name":"Kürbiskerne","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Spinat, Kiwi, Banane, Proteinpulver und 80 ml Wasser cremig mixen.","In eine Schüssel füllen und mit Kürbiskernen bestreuen."]},
  {"id":"r_p2b_fr08","name":"Quinoa-Apfel-Frühstücksbowl mit Zimt & Mandelmus","desc":"Warme Quinoa-Bowl mit gedünsteten Apfelstücken und cremigem Mandelmus.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Frühstück","cals":395,"prot":16,"carbs":52,"fat":13,"gluten":false,"lactose":false,"fiber":9.6,"sugar":21.8,"satFat":2.7,"salt":0.85,"iron":1.2,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Quinoa (gekocht)","amount":160,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":120,"unit":"ml","department":"Milchprodukte"},{"name":"Apfel (gewürfelt)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Mandelmus (100%)","amount":15,"unit":"g","department":"Aufstriche"}],"steps":["Gekochte Quinoa mit Sojadrink, Apfelwürfeln und Zimt 4 Minuten erwärmen.","In eine Schüssel geben und mit Mandelmus toppen."]},
  {"id":"r_p2b_fr09","name":"Körniger Frischkäse-Beeren-Becher (Laktosefrei)","desc":"Herzhaft-frischer Hüttenkäse mit süßen Blaubeeren, Leinsamen und einem Hauch Honig.","type":"veggie","category":"schicht","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":310,"prot":31,"carbs":24,"fat":9,"gluten":false,"lactose":false,"fiber":9.7,"sugar":10.1,"satFat":4.3,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":1.4,"ingredients":[{"name":"Körniger Frischkäse (laktosefrei)","amount":200,"unit":"g","department":"Milchprodukte"},{"name":"Blaubeeren","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Leinsamen geschrotet","amount":12,"unit":"g","department":"Nüsse & Samen"},{"name":"Honig","amount":8,"unit":"g","department":"Aufstriche"}],"steps":["Hüttenkäse mit Leinsamen verrühren.","Mit Blaubeeren und einem Teelöffel Honig servieren."]},
  {"id":"r_p2b_fr10","name":"3-Zutaten-Bananen-Ei-Pancakes mit Erdbeeren","desc":"Fluffige Pfannkuchen ganz ohne Mehl und Milch – beliebt bei Groß und Klein.","type":"veggie","category":"familie","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Frühstück","cals":350,"prot":21,"carbs":36,"fat":13,"gluten":false,"lactose":false,"fiber":7.4,"sugar":15.1,"satFat":2.7,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Banane (sehr reif)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Haferflocken (glutenfrei, gemahlen)","amount":25,"unit":"g","department":"Getreide"},{"name":"Erdbeeren","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Banane zerdrücken und mit Eiern sowie gemahlenen Haferflocken verquirlen.","In einer beschichteten Pfanne kleine Pancakes goldbraun ausbacken und mit Erdbeeren servieren."]},
  {"id":"r_p2b_fr11","name":"Lachs-Rührei auf Glutenfreiem Saaten-Knäckebrot","desc":"Omega-3-reiches Frühstück mit cremigem Rührei, Räucherlachs und knusprigem Knäckebrot.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Teller"],"mealCategory":"Frühstück","cals":390,"prot":30,"carbs":18,"fat":22,"gluten":false,"lactose":false,"fiber":4.2,"sugar":2.5,"satFat":4.6,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Räucherlachs","amount":50,"unit":"g","department":"Fisch"},{"name":"Knäckebrot (glutenfrei)","amount":30,"unit":"g","department":"Brot & Backwaren"},{"name":"Schnittlauch","amount":8,"unit":"g","department":"Obst & Gemüse"}],"steps":["Eier verquirlen, in der Pfanne zu lockerem Rührei stocken lassen und mit Schnittlauch würzen.","Auf dem Knäckebrot anrichten und mit Räucherlachs belegen."]},
  {"id":"r_p2b_fr12","name":"Schoko-Kirsch-Protein-Porridge (Vegan & Glutenfrei)","desc":"Kräftiges Kakao-Porridge mit Sauerkirschen und pflanzlichem Schoko-Protein.","type":"veggie","category":"kampfsport","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Frühstück","cals":395,"prot":27,"carbs":49,"fat":9,"gluten":false,"lactose":false,"fiber":4.2,"sugar":6.9,"satFat":1.9,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei)","amount":55,"unit":"g","department":"Getreide"},{"name":"Vegan Protein Schoko","amount":25,"unit":"g","department":"Supplemente"},{"name":"TK-Sauerkirschen","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Backkakao","amount":5,"unit":"g","department":"Vorrat"}],"steps":["Haferflocken mit 220 ml Wasser und Sauerkirschen 4 Minuten köcheln.","Backkakao und Schoko-Protein unterrühren und warm genießen."]},
  {"id":"r_p2b_fr13","name":"Avocado-Ei-Boot aus dem Ofen","desc":"Gebackene Avocadohälften mit Ei im Kern – warm, cremig und low-carb.","type":"veggie","category":"all","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Frühstück","cals":360,"prot":18,"carbs":12,"fat":26,"gluten":false,"lactose":false,"fiber":6.7,"sugar":1.7,"satFat":5.5,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Avocado (reif, halbiert)","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Kirschtomaten","amount":60,"unit":"g","department":"Obst & Gemüse"},{"name":"Petersilie","amount":5,"unit":"g","department":"Obst & Gemüse"}],"steps":["Avocado halbieren, Kern entfernen und etwas Fruchtfleisch auslöffeln.","Je ein Ei in die Mulde geben und bei 190 °C ca. 12–14 Minuten backen, mit Tomaten und Petersilie toppen."]},
  {"id":"r_p2b_fr14","name":"Soja-Skyr-Bircher-Müsli mit Birne & Haselnüssen","desc":"Klassisches Schweizer Bircher-Müsli auf rein pflanzlicher, glutenfreier Basis.","type":"veggie","category":"familie","prep":"nocook","tools":["Schüssel","Reibe"],"mealCategory":"Frühstück","cals":380,"prot":21,"carbs":44,"fat":13,"gluten":false,"lactose":false,"fiber":7.4,"sugar":12.3,"satFat":2.7,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Soja-Skyr ungesüßt","amount":180,"unit":"g","department":"Milchprodukte"},{"name":"Haferflocken (glutenfrei)","amount":45,"unit":"g","department":"Getreide"},{"name":"Birne (gerieben)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Haselnüsse gehackt","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Haferflocken mit 60 ml Wasser und Soja-Skyr verrühren.","Geriebene Birne und Zitronensaft unterheben, mit Haselnüssen bestreuen."]},
  {"id":"r_p2b_fr15","name":"Omelett mit Champignons, Babyspinat & Kräutern","desc":"Leichtes, eiweißreiches Gemüse-Omelett für einen stabilen Blutzuckerspiegel.","type":"veggie","category":"all","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Frühstück","cals":315,"prot":25,"carbs":8,"fat":20,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.1,"satFat":4.2,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Hühnereier","amount":3,"unit":"Stück","department":"Kühlregal"},{"name":"Champignons","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Babyspinat","amount":50,"unit":"g","department":"Obst & Gemüse"},{"name":"Rapsöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Champignons in Rapsöl anbraten, Spinat kurz zusammenfallen lassen.","Verquirlte Eier darübergießen und bei mittlerer Hitze stocken lassen."]},
  {"id":"r_p2b_fr16","name":"Erdnuss-Bananen-Overnight-Oats (High-Protein)","desc":"Cremige Erdnuss-Hafer-Kombi für schnellen morgendlichen Muskel-Treibstoff.","type":"veggie","category":"athlet","prep":"nocook","tools":["Schraubglas","Löffel"],"mealCategory":"Frühstück","cals":415,"prot":28,"carbs":46,"fat":13,"gluten":false,"lactose":false,"fiber":9.6,"sugar":19.3,"satFat":2.7,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei)","amount":55,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":180,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":22,"unit":"g","department":"Supplemente"},{"name":"Banane","amount":75,"unit":"g","department":"Obst & Gemüse"},{"name":"Erdnussmus (100%)","amount":10,"unit":"g","department":"Aufstriche"}],"steps":["Haferflocken, Sojadrink und Proteinpulver im Glas mischen und über Nacht kaltstellen.","Morgens mit Bananenscheiben und Erdnussmus toppen."]},
  {"id":"r_p2b_fr17","name":"Hirse-Porridge mit Pfirsich & Kürbiskernen","desc":"Eisen- und magnesiumreicher Hirsebrei mit süßem Pfirsich – glutenfrei & laktosefrei.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Frühstück","cals":370,"prot":17,"carbs":52,"fat":10,"gluten":false,"lactose":false,"fiber":9.9,"sugar":7.3,"satFat":2.1,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hirseflocken","amount":55,"unit":"g","department":"Getreide"},{"name":"Haferdrink (glutenfrei)","amount":220,"unit":"ml","department":"Milchprodukte"},{"name":"Pfirsich (gewürfelt)","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Kürbiskerne","amount":15,"unit":"g","department":"Nüsse & Samen"}],"steps":["Hirseflocken im Haferdrink 3 Minuten aufkochen und quellen lassen.","Mit Pfirsichstücken und Kürbiskernen anrichten."]},
  {"id":"r_p2b_fr18","name":"Protein-Grießbrei mit Himbeeren & Zimt","desc":"Cremiger Dinkelgrießbrei mit Whey-Protein und warmen Himbeeren.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Schneebesen"],"mealCategory":"Frühstück","cals":385,"prot":29,"carbs":48,"fat":7,"gluten":true,"lactose":true,"fiber":7.4,"sugar":20.2,"satFat":1.5,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Dinkelgrieß","amount":50,"unit":"g","department":"Getreide"},{"name":"Fettarme Milch (1,5%)","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Whey Protein Vanille","amount":22,"unit":"g","department":"Supplemente"},{"name":"Himbeeren","amount":90,"unit":"g","department":"Obst & Gemüse"}],"steps":["Milch aufkochen, Dinkelgrieß einrühren und 3 Minuten quellen lassen.","Vom Herd nehmen, Whey einrühren und mit Himbeeren servieren."]},
  {"id":"r_p2b_fr19","name":"Herzhafte Vollkorn-Stulle mit Hüttenkäse & Radieschen","desc":"Klassisches deutsches Frühstücksbrot in 3 Minuten mit viel Eiweiß und frischem Crunch.","type":"veggie","category":"schicht","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Frühstück","cals":355,"prot":24,"carbs":41,"fat":9,"gluten":true,"lactose":true,"fiber":4.2,"sugar":5.7,"satFat":4.3,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Roggenvollkornbrot","amount":100,"unit":"g","department":"Brot & Backwaren"},{"name":"Körniger Frischkäse Light","amount":120,"unit":"g","department":"Milchprodukte"},{"name":"Radieschen","amount":60,"unit":"g","department":"Obst & Gemüse"},{"name":"Schnittlauch","amount":8,"unit":"g","department":"Obst & Gemüse"}],"steps":["Vollkornbrot dick mit körnigem Frischkäse bestreichen.","In Scheiben geschnittene Radieschen und Schnittlauch darübergeben und pfeffern."]},
  {"id":"r_p2b_fr20","name":"Putenbrust-Spiegelei-Vollkorntoast mit Tomate","desc":"Deftiger Start in den Tag mit zwei Spiegeleiern, magerer Putenbrust und Röstbrot.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Toaster"],"mealCategory":"Frühstück","cals":395,"prot":33,"carbs":36,"fat":12,"gluten":true,"lactose":false,"fiber":7.7,"sugar":5.0,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorntoast","amount":70,"unit":"g","department":"Brot & Backwaren"},{"name":"Putenbrust-Aufschnitt","amount":50,"unit":"g","department":"Fleisch & Wurst"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Tomate","amount":90,"unit":"g","department":"Obst & Gemüse"}],"steps":["Toast rösten und mit Putenbrust sowie Tomatenscheiben belegen.","Zwei Spiegeleier in einer beschichteten Pfanne braten und daraufsetzen."]},
  {"id":"r_p2b_fr21","name":"Skyr-Apfelmark-Crumble-Becher (5 Minuten)","desc":"Schmeckt wie Apfelkuchen zum Löffeln – ohne Backen und voller Eiweiß.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":340,"prot":28,"carbs":42,"fat":6,"gluten":false,"lactose":true,"fiber":7.4,"sugar":17.6,"satFat":1.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Skyr Natur","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Apfelmark (ungesüßt)","amount":120,"unit":"g","department":"Vorrat"},{"name":"Haferflocken (glutenfrei)","amount":25,"unit":"g","department":"Getreide"},{"name":"Walnüsse","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Skyr mit Zimt glattrühren und in ein Glas schichten.","Apfelmark daraufgeben und mit Haferflocken sowie gehackten Walnüssen toppen."]},
  {"id":"r_p2b_fr22","name":"Bananen-Kakao-Chia-Bowl mit Soja-Joghurt","desc":"Schokoladige Frühstücks-Bowl auf Soja-Basis – 100 % pflanzlich und glutenfrei.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":355,"prot":18,"carbs":42,"fat":12,"gluten":false,"lactose":false,"fiber":11.9,"sugar":17.6,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Soja-Joghurt Natur ungesüßt","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Banane","amount":95,"unit":"g","department":"Obst & Gemüse"},{"name":"Chiasamen","amount":15,"unit":"g","department":"Nüsse & Samen"},{"name":"Backkakao","amount":6,"unit":"g","department":"Vorrat"},{"name":"Mandeln","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Soja-Joghurt mit Backkakao und Chiasamen verrühren und 10 Minuten quellen lassen.","Mit Bananenscheiben und Mandeln garnieren."]},
  {"id":"r_p2b_fr23","name":"Rührei-Wrap mit Babyspinat & Frischkäse Light","desc":"Praktischer Frühstücks-Wrap zum Mitnehmen für Büro, Schule oder Autofahrt.","type":"veggie","category":"schicht","prep":"pfanne","tools":["Pfanne","Teller"],"mealCategory":"Frühstück","cals":390,"prot":26,"carbs":33,"fat":16,"gluten":true,"lactose":true,"fiber":7.7,"sugar":4.6,"satFat":7.7,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorn-Tortilla Wrap","amount":62,"unit":"g","department":"Brot & Backwaren"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Frischkäse Light","amount":30,"unit":"g","department":"Milchprodukte"},{"name":"Babyspinat","amount":40,"unit":"g","department":"Obst & Gemüse"}],"steps":["Rührei aus zwei Eiern zubereiten und zum Schluss den Spinat kurz unterheben.","Wrap mit Frischkäse bestreichen, Rührei einfüllen und fest aufrollen."]},
  {"id":"r_p2b_fr24","name":"Quark-Waffeln mit Beeren (High-Protein)","desc":"Knusprig-weiche Protein-Waffeln aus Magerquark und Dinkelmehl.","type":"veggie","category":"familie","prep":"schnell","tools":["Waffeleisen","Schüssel"],"mealCategory":"Frühstück","cals":410,"prot":31,"carbs":44,"fat":11,"gluten":true,"lactose":true,"fiber":7.4,"sugar":18.5,"satFat":2.3,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Magerquark","amount":125,"unit":"g","department":"Milchprodukte"},{"name":"Dinkelmehl Type 630","amount":45,"unit":"g","department":"Getreide"},{"name":"Hühnerei","amount":1,"unit":"Stück","department":"Kühlregal"},{"name":"Beeren-Mix","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Quark, Ei, Dinkelmehl und eine Prise Backpulver glattrühren.","Im Waffeleisen 3–4 Minuten goldbraun backen und mit Beeren servieren."]},
  {"id":"r_p2b_fr25","name":"Mandel-Beeren-Smoothie-Shake zum Trinken","desc":"Trinkbares 60-Sekunden-Frühstück für eilige Morgen – glutenfrei und laktosefrei.","type":"veggie","category":"schicht","prep":"schnell","tools":["Mixer","Glas"],"mealCategory":"Frühstück","cals":335,"prot":27,"carbs":29,"fat":12,"gluten":false,"lactose":false,"fiber":11.9,"sugar":12.2,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":1.4,"ingredients":[{"name":"Mandeldrink ungesüßt","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":30,"unit":"g","department":"Supplemente"},{"name":"TK-Beerenmischung","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Leinsamen geschrotet","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Alle Zutaten in den Mixer geben und 30 Sekunden cremig pürieren.","Sofort trinken oder im Shaker mitnehmen."]},
  {"id":"r_p2b_fr26","name":"Herzhafter Reiswaffel-Teller mit Ei & Avocado","desc":"Leichtes, knuspriges Frühstück mit hartgekochten Eiern, Avocado und Tomate.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Teller"],"mealCategory":"Frühstück","cals":365,"prot":19,"carbs":32,"fat":17,"gluten":false,"lactose":false,"fiber":6.7,"sugar":4.5,"satFat":3.6,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Reiswaffeln (ungesalzen)","amount":32,"unit":"g","department":"Getreide"},{"name":"Hühnereier (hartgekocht)","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Avocado","amount":55,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Reiswaffeln mit zerdrückter Avocado bestreichen und salzen/pfeffern.","Geschnittene Eier und halbierte Kirschtomaten darauf anrichten."]},
  {"id":"r_p2b_fr27","name":"Haferkleie-Porridge mit Kiwi & Cashews","desc":"Besonders ballaststoffreicher Porridge für langanhaltende Sättigung am Vormittag.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Frühstück","cals":375,"prot":22,"carbs":46,"fat":11,"gluten":false,"lactose":false,"fiber":9.6,"sugar":6.4,"satFat":2.3,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Haferkleie (glutenfrei)","amount":50,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":220,"unit":"ml","department":"Milchprodukte"},{"name":"Kiwi (in Scheiben)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Cashewkerne","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Haferkleie mit Sojadrink 3 Minuten sanft aufkochen.","Mit frischen Kiwischeiben und Cashewkernen garnieren."]},
  {"id":"r_p2b_fr28","name":"Kichererbsen-Omelett mit Paprika & Kräutern (Vegan)","desc":"Herzhafter pflanzlicher Pfannkuchen aus Kichererbsenmehl – glutenfrei & eifrei.","type":"veggie","category":"kampfsport","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Frühstück","cals":350,"prot":21,"carbs":38,"fat":12,"gluten":false,"lactose":false,"fiber":9.0,"sugar":5.3,"satFat":2.5,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Kichererbsenmehl","amount":65,"unit":"g","department":"Hülsenfrüchte"},{"name":"Paprika (gewürfelt)","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Frühlingszwiebel","amount":25,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":8,"unit":"g","department":"Öle"}],"steps":["Kichererbsenmehl mit 130 ml Wasser, Salz und Kurkuma glattrühren und 5 Minuten ruhen lassen.","Gemüse in Olivenöl anbraten, Teig darübergießen und von beiden Seiten 3 Minuten backen."]},
  {"id":"r_p2b_fr29","name":"Magerquark-Pfirsich-Bowl mit Leinsamen","desc":"Klassische Fitness-Frühstücksbowl mit viel Casein-Eiweiß und Omega-3-Leinsamen.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":330,"prot":31,"carbs":31,"fat":8,"gluten":false,"lactose":true,"fiber":6.5,"sugar":8.7,"satFat":1.7,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Magerquark","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Pfirsich (frisch)","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Leinsamen geschrotet","amount":15,"unit":"g","department":"Nüsse & Samen"}],"steps":["Magerquark mit 3 EL Wasser cremig rühren.","Gewürfelten Pfirsich und geschrotete Leinsamen unterheben."]},
  {"id":"r_p2b_fr30","name":"Eiweißbrötchen mit Räucherlachs & Meerrettich-Quark","desc":"Low-Carb-Bäckerklassiker mit hoher Protein- und Omega-3-Dichte.","type":"classic","category":"athlet","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Frühstück","cals":395,"prot":34,"carbs":19,"fat":19,"gluten":true,"lactose":true,"fiber":3.5,"sugar":5.3,"satFat":9.1,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Eiweißbrötchen","amount":75,"unit":"g","department":"Brot & Backwaren"},{"name":"Räucherlachs","amount":60,"unit":"g","department":"Fisch"},{"name":"Magerquark","amount":50,"unit":"g","department":"Milchprodukte"},{"name":"Sahnemeerrettich","amount":8,"unit":"g","department":"Aufstriche"},{"name":"Salatgurke","amount":60,"unit":"g","department":"Obst & Gemüse"}],"steps":["Quark mit Meerrettich verrühren und auf das aufgeschnittene Eiweißbrötchen streichen.","Mit Gurkenscheiben und Räucherlachs belegen."]},
  {"id":"r_p2b_fr31","name":"French Toast aus Vollkorntoast mit Beeren-Quark","desc":"Goldbraun ausgebackener Vollkorn-French-Toast mit fruchtigem Beeren-Quark.","type":"veggie","category":"familie","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Frühstück","cals":410,"prot":27,"carbs":45,"fat":12,"gluten":true,"lactose":true,"fiber":7.4,"sugar":18.9,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorntoast","amount":75,"unit":"g","department":"Brot & Backwaren"},{"name":"Hühnerei","amount":1,"unit":"Stück","department":"Kühlregal"},{"name":"Fettarme Milch (1,5%)","amount":50,"unit":"ml","department":"Milchprodukte"},{"name":"Magerquark","amount":100,"unit":"g","department":"Milchprodukte"},{"name":"Himbeeren","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Ei mit Milch und Zimt verquirlen, Toastscheiben darin wenden und in der Pfanne goldbraun braten.","Mit Magerquark und Himbeeren toppen."]},
  {"id":"r_p2b_fr32","name":"Matcha-Vanille-Overnight-Oats mit Kokosflocken","desc":"Sanfter Energie-Kick aus Grüntee-Matcha, glutenfreien Haferflocken und Vanille-Protein.","type":"veggie","category":"all","prep":"nocook","tools":["Schraubglas","Löffel"],"mealCategory":"Frühstück","cals":380,"prot":24,"carbs":45,"fat":11,"gluten":false,"lactose":false,"fiber":6.4,"sugar":6.3,"satFat":5.3,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei)","amount":55,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":180,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":22,"unit":"g","department":"Supplemente"},{"name":"Matcha-Pulver","amount":2,"unit":"g","department":"Vorrat"},{"name":"Kokosraspeln","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Matcha-Pulver mit etwas warmem Wasser klümpchenfrei anrühren, dann mit Haferflocken, Sojadrink und Protein mischen.","Über Nacht kühlen und morgens mit Kokosraspeln bestreuen."]},
  {"id":"r_p2b_fr33","name":"Spiegeleier auf Blattspinat & Süßkartoffel-Scheiben","desc":"Nährstoffreiches Warmfrühstück ganz ohne Getreide – glutenfrei & laktosefrei.","type":"veggie","category":"athlet","prep":"pfanne","tools":["Pfanne","Toaster"],"mealCategory":"Frühstück","cals":385,"prot":21,"carbs":34,"fat":18,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.8,"satFat":3.8,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Süßkartoffel (in 6mm-Scheiben)","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Blattspinat","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":8,"unit":"g","department":"Öle"}],"steps":["Süßkartoffelscheiben in Olivenöl von beiden Seiten 6–7 Minuten weich braten.","Spinat kurz mitgaren und zwei Spiegeleier darauf setzen."]},
  {"id":"r_p2b_fr34","name":"Erdbeer-Basilikum-Skyr-Bowl (Laktosefrei)","desc":"Sommerlich-frische Bowl mit laktosefreiem Skyr, Erdbeeren, Basilikum und Pistazien.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":320,"prot":27,"carbs":30,"fat":9,"gluten":false,"lactose":false,"fiber":3.2,"sugar":12.6,"satFat":1.9,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Skyr Natur (laktosefrei)","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Erdbeeren","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Pistazien geschält","amount":14,"unit":"g","department":"Nüsse & Samen"},{"name":"Basilikum frisch","amount":5,"unit":"g","department":"Obst & Gemüse"}],"steps":["Skyr in eine Schüssel geben, geschnittene Erdbeeren und fein gehacktes Basilikum darauf verteilen.","Mit gehackten Pistazien bestreuen."]},
  {"id":"r_p2b_fr35","name":"Herzhaftes Rührei mit Feta & Kirschtomaten","desc":"Mediterranes 5-Minuten-Pfannenfrühstück mit cremig schmelzendem Feta.","type":"veggie","category":"rustikal","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Frühstück","cals":355,"prot":26,"carbs":7,"fat":24,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.0,"satFat":11.5,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hühnereier","amount":3,"unit":"Stück","department":"Kühlregal"},{"name":"Feta Light","amount":45,"unit":"g","department":"Milchprodukte"},{"name":"Kirschtomaten","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Halbierte Tomaten in Olivenöl kurz anrösten.","Verquirlte Eier zugeben, Feta darüberbröseln und cremig stocken lassen."]},
  {"id":"r_p2b_fr36","name":"Apfel-Mandel-Grießbrei (Vegan & Laktosefrei)","desc":"Pflanzlicher Grießbrei auf Sojadrink-Basis mit Zimt-Apfel und Mandelmus.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Schneebesen"],"mealCategory":"Frühstück","cals":390,"prot":18,"carbs":54,"fat":11,"gluten":true,"lactose":false,"fiber":5.4,"sugar":22.7,"satFat":2.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Weizengrieß","amount":50,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Apfel (gewürfelt)","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Mandelmus (100%)","amount":12,"unit":"g","department":"Aufstriche"}],"steps":["Sojadrink aufkochen, Grieß einrühren und 3 Minuten köcheln.","Mit Zimt-Apfelstücken und Mandelmus anrichten."]},
  {"id":"r_p2b_fr37","name":"Knäckebrot-Trio mit Kochschinken, Ei & Gurke","desc":"Knuspriges Knäckebrot-Frühstück mit magerem Kochschinken und hartgekochtem Ei.","type":"classic","category":"schicht","prep":"topf","tools":["Topf","Teller"],"mealCategory":"Frühstück","cals":345,"prot":27,"carbs":26,"fat":14,"gluten":true,"lactose":false,"fiber":7.7,"sugar":3.6,"satFat":2.9,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Knäckebrot (Roggenvollkorn)","amount":36,"unit":"g","department":"Brot & Backwaren"},{"name":"Kochschinken mager","amount":60,"unit":"g","department":"Fleisch & Wurst"},{"name":"Hühnerei (hartgekocht)","amount":1,"unit":"Stück","department":"Kühlregal"},{"name":"Salatgurke","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Knäckebrot mit Kochschinken belegen.","Hartgekochtes Ei in Scheiben schneiden und zusammen mit Gurke darauf verteilen."]},
  {"id":"r_p2b_fr38","name":"Amaranth-Pops-Bowl mit Beeren & Soja-Skyr","desc":"Knusprige gepuffte Amaranth-Bowl – blitzschnell ohne Einweichen, gluten- & laktosefrei.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Frühstück","cals":355,"prot":20,"carbs":44,"fat":10,"gluten":false,"lactose":false,"fiber":8.9,"sugar":18.5,"satFat":2.1,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Soja-Skyr ungesüßt","amount":220,"unit":"g","department":"Milchprodukte"},{"name":"Amaranth gepufft","amount":30,"unit":"g","department":"Getreide"},{"name":"Beeren-Mix","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Kürbiskerne","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Soja-Skyr in eine Schüssel füllen und Beeren darauf verteilen.","Kurz vor dem Essen gepufften Amaranth und Kürbiskerne für den Crunch darüberstreuen."]},
  {"id":"r_p2b_fr39","name":"Pochierte Eier auf Vollkornbrot mit Avocado","desc":"Café-Klassiker für zu Hause mit cremigem Eigelb und geröstetem Vollkornbrot.","type":"veggie","category":"athlet","prep":"topf","tools":["Topf","Toaster"],"mealCategory":"Frühstück","cals":420,"prot":22,"carbs":38,"fat":19,"gluten":true,"lactose":false,"fiber":7.4,"sugar":5.3,"satFat":4.0,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkornbrot","amount":85,"unit":"g","department":"Brot & Backwaren"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Avocado","amount":55,"unit":"g","department":"Obst & Gemüse"},{"name":"Zitronensaft","amount":5,"unit":"g","department":"Obst & Gemüse"}],"steps":["Vollkornbrot rösten und mit zerdrückter, mit Zitrone gewürzter Avocado bestreichen.","Eier 3 Minuten in siedendem Wasser pochieren und daraufsetzen."]},
  {"id":"r_p2b_fr40","name":"Heidelbeer-Quark-Pfannkuchen (Glutenfrei mit Hafer)","desc":"Saftige Pfannkuchen mit Magerquark, glutenfreien Haferflocken und Blaubeeren.","type":"veggie","category":"familie","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Frühstück","cals":395,"prot":29,"carbs":41,"fat":12,"gluten":false,"lactose":true,"fiber":7.4,"sugar":17.2,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Magerquark","amount":120,"unit":"g","department":"Milchprodukte"},{"name":"Haferflocken (glutenfrei)","amount":45,"unit":"g","department":"Getreide"},{"name":"Hühnerei","amount":1,"unit":"Stück","department":"Kühlregal"},{"name":"Blaubeeren","amount":90,"unit":"g","department":"Obst & Gemüse"}],"steps":["Quark, Ei und feine Haferflocken glattrühren, Blaubeeren unterheben.","In einer beschichteten Pfanne 2–3 Pfannkuchen goldbraun backen."]},
  {"id":"r_p2b_fr41","name":"Herzhafter Hummus-Tomaten-Teller mit 2 Eiern","desc":"Orientalisch inspirierter Frühstücksteller ohne Brot – glutenfrei und laktosefrei.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Teller"],"mealCategory":"Frühstück","cals":370,"prot":21,"carbs":24,"fat":21,"gluten":false,"lactose":false,"fiber":9.0,"sugar":3.4,"satFat":4.4,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hummus","amount":70,"unit":"g","department":"Aufstriche"},{"name":"Hühnereier (wachsweich)","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Salatgurke","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Hummus auf einem Teller verstreichen und mit Paprikapulver bestäuben.","Halbierte wachsweiche Eier, Tomaten und Gurkenscheiben dazu anrichten."]},
  {"id":"r_p2b_fr42","name":"Kokos-Beeren-Overnight-Quinoa","desc":"Proteinreiche Alternative zu Haferflocken aus vorgekochter Quinoa, Beeren und Proteinpulver.","type":"veggie","category":"kampfsport","prep":"nocook","tools":["Schraubglas","Löffel"],"mealCategory":"Frühstück","cals":375,"prot":23,"carbs":45,"fat":11,"gluten":false,"lactose":false,"fiber":9.6,"sugar":18.9,"satFat":5.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Quinoa (gekocht)","amount":150,"unit":"g","department":"Getreide"},{"name":"Mandeldrink ungesüßt","amount":140,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":22,"unit":"g","department":"Supplemente"},{"name":"Himbeeren","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Kokosraspeln","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Gekochte Quinoa, Mandeldrink und Vanille-Protein verrühren und kaltstellen.","Mit Himbeeren und Kokosraspeln toppen."]},
  {"id":"r_p2b_fr43","name":"Dinkelbrötchen mit Kräuterfrischkäse, Pute & Paprika","desc":"Schnelles Alltagsbrötchen mit magerer Putenbrust, Kräuterfrischkäse und knackiger Paprika.","type":"classic","category":"familie","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Frühstück","cals":365,"prot":25,"carbs":44,"fat":9,"gluten":true,"lactose":true,"fiber":7.7,"sugar":6.2,"satFat":4.3,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Dinkelbrötchen","amount":75,"unit":"g","department":"Brot & Backwaren"},{"name":"Frischkäse Kräuter Light","amount":30,"unit":"g","department":"Milchprodukte"},{"name":"Putenbrust-Aufschnitt","amount":60,"unit":"g","department":"Fleisch & Wurst"},{"name":"Paprika rot","amount":70,"unit":"g","department":"Obst & Gemüse"}],"steps":["Dinkelbrötchen aufschneiden und mit Kräuterfrischkäse bestreichen.","Mit Putenbrust und Paprikastreifen belegen."]},
  {"id":"r_p2b_fr44","name":"Eiklar-Gemüse-Muffins (2 Stück, Meal-Prep)","desc":"Herzhafte Frühstücks-Muffins zum Vorbacken für 3 Tage – glutenfrei und laktosefrei.","type":"veggie","category":"athlet","prep":"ofen","tools":["Backofen","Muffinform"],"mealCategory":"Frühstück","cals":290,"prot":29,"carbs":10,"fat":14,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.4,"satFat":2.9,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Eiklar (flüssig)","amount":100,"unit":"g","department":"Milchprodukte"},{"name":"Paprika (gewürfelt)","amount":60,"unit":"g","department":"Obst & Gemüse"},{"name":"Blattspinat","amount":40,"unit":"g","department":"Obst & Gemüse"}],"steps":["Eier, Eiklar, klein geschnittene Paprika und Spinat würzen und in Silikon-Muffinförmchen füllen.","Bei 180 °C ca. 18 Minuten goldbraun backen."]},
  {"id":"r_p2b_fr45","name":"Apfel-Zimt-Reisbrei (Cream of Rice, Laktosefrei)","desc":"Leicht verdauliches Warmfrühstück aus Reisflocken, laktosefreiem Whey und Zimt-Apfel.","type":"veggie","category":"kampfsport","prep":"topf","tools":["Topf","Schneebesen"],"mealCategory":"Frühstück","cals":385,"prot":25,"carbs":58,"fat":5,"gluten":false,"lactose":false,"fiber":3.2,"sugar":24.4,"satFat":1.1,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Reisflocken / Cream of Rice","amount":55,"unit":"g","department":"Getreide"},{"name":"Whey Isolat (laktosefrei)","amount":25,"unit":"g","department":"Supplemente"},{"name":"Apfel (klein gewürfelt)","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Reisflocken mit 250 ml Wasser 2 Minuten cremig rühren.","Whey Isolat unterheben und mit Apfelwürfeln sowie Zimt toppen."]},
  {"id":"r_p2b_fr46","name":"Körniger Frischkäse auf Vollkorntoast mit Erdbeeren","desc":"Süß-frische Toast-Variante mit cremigem Hüttenkäse und frischen Erdbeeren.","type":"veggie","category":"all","prep":"nocook","tools":["Toaster","Teller"],"mealCategory":"Frühstück","cals":345,"prot":24,"carbs":44,"fat":7,"gluten":true,"lactose":true,"fiber":7.4,"sugar":18.5,"satFat":3.4,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorntoast","amount":70,"unit":"g","department":"Brot & Backwaren"},{"name":"Körniger Frischkäse Light","amount":130,"unit":"g","department":"Milchprodukte"},{"name":"Erdbeeren","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Honig","amount":6,"unit":"g","department":"Aufstriche"}],"steps":["Vollkorntoast rösten und mit körnigem Frischkäse belegen.","Erdbeeren in Scheiben schneiden, darauflegen und mit etwas Honig beträufeln."]},
  {"id":"r_p2b_fr47","name":"Banane-Erdnuss-Chia-Shake (Vegan & Glutenfrei)","desc":"Cremiger Shake für unterwegs – hält dank Chiasamen und Soja-Protein lange satt.","type":"veggie","category":"schicht","prep":"schnell","tools":["Mixer","Glas"],"mealCategory":"Frühstück","cals":385,"prot":26,"carbs":38,"fat":14,"gluten":false,"lactose":false,"fiber":11.9,"sugar":16.0,"satFat":2.9,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Sojadrink ungesüßt","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Schoko","amount":25,"unit":"g","department":"Supplemente"},{"name":"Banane","amount":85,"unit":"g","department":"Obst & Gemüse"},{"name":"Chiasamen","amount":10,"unit":"g","department":"Nüsse & Samen"},{"name":"Erdnussmus (100%)","amount":8,"unit":"g","department":"Aufstriche"}],"steps":["Alle Zutaten 30 Sekunden im Mixer cremig pürieren und sofort genießen."]},
  {"id":"r_p2b_fr48","name":"Herzhafte Maiswaffeln mit Hüttenkäse & Räucherlachs","desc":"Glutenfreies Knusperfrühstück in 2 Minuten mit laktosefreiem Hüttenkäse und Lachs.","type":"classic","category":"all","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Frühstück","cals":335,"prot":26,"carbs":26,"fat":14,"gluten":false,"lactose":false,"fiber":1.0,"sugar":3.6,"satFat":6.7,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Maiswaffeln","amount":30,"unit":"g","department":"Brot & Backwaren"},{"name":"Körniger Frischkäse (laktosefrei)","amount":110,"unit":"g","department":"Milchprodukte"},{"name":"Räucherlachs","amount":55,"unit":"g","department":"Fisch"},{"name":"Dill frisch","amount":5,"unit":"g","department":"Obst & Gemüse"}],"steps":["Maiswaffeln mit laktosefreiem Hüttenkäse bestreichen.","Räucherlachs darauf anrichten und mit frischem Dill garnieren."]},
  {"id":"r_p2b_fr49","name":"Warmes Beeren-Hafer-Gratin (Single-Portion Ofen)","desc":"Baked Oats mit Waldbeeren und Mandelmus – wie frisch gebackener Kuchen.","type":"veggie","category":"familie","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Frühstück","cals":395,"prot":23,"carbs":49,"fat":11,"gluten":false,"lactose":false,"fiber":9.6,"sugar":20.6,"satFat":2.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei)","amount":55,"unit":"g","department":"Getreide"},{"name":"Sojadrink ungesüßt","amount":140,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Vanille","amount":20,"unit":"g","department":"Supplemente"},{"name":"Beeren-Mix","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Mandelmus (100%)","amount":10,"unit":"g","department":"Aufstriche"}],"steps":["Haferflocken, Sojadrink, Proteinpulver und Backpulver in einer kleinen Auflaufform verrühren, Beeren eindrücken.","Bei 185 °C 16 Minuten backen und mit Mandelmus toppen."]},
  {"id":"r_p2b_fr50","name":"Laugenbrötchen mit Geflügelsalami, Frischkäse & Gurke","desc":"Herzhafter Bäcker-Klassiker in der ausgewogenen Fitness-Portion.","type":"classic","category":"rustikal","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Frühstück","cals":385,"prot":22,"carbs":45,"fat":12,"gluten":true,"lactose":true,"fiber":3.5,"sugar":6.3,"satFat":5.8,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Laugenbrötchen","amount":85,"unit":"g","department":"Brot & Backwaren"},{"name":"Frischkäse Light","amount":25,"unit":"g","department":"Milchprodukte"},{"name":"Geflügelsalami","amount":35,"unit":"g","department":"Fleisch & Wurst"},{"name":"Salatgurke","amount":70,"unit":"g","department":"Obst & Gemüse"}],"steps":["Laugenbrötchen aufschneiden und mit Frischkäse Light bestreichen.","Mit Geflügelsalami und Gurkenscheiben belegen."]},
  {"id":"r_p2b_sn01","name":"Skyr-Schoko-Mousse mit Himbeeren (3 Minuten)","desc":"Luftige Schoko-Creme aus Skyr und Backkakao – ideal gegen Nachmittags-Heißhunger.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Schneebesen"],"mealCategory":"Snack","cals":225,"prot":28,"carbs":19,"fat":3,"gluten":false,"lactose":true,"fiber":3.2,"sugar":8.0,"satFat":0.6,"salt":0.85,"iron":1.2,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Skyr Natur","amount":200,"unit":"g","department":"Milchprodukte"},{"name":"Backkakao","amount":8,"unit":"g","department":"Vorrat"},{"name":"Himbeeren","amount":70,"unit":"g","department":"Obst & Gemüse"}],"steps":["Skyr mit Backkakao und etwas Süße nach Wahl glattrühren.","Mit frischen Himbeeren garnieren."]},
  {"id":"r_p2b_sn02","name":"Gurken-Schiffchen mit Hüttenkäse & Putenbrust","desc":"Knackiger Low-Cal-Snack mit laktosefreiem Hüttenkäse und magerer Putenbrust.","type":"classic","category":"all","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Snack","cals":195,"prot":26,"carbs":7,"fat":6,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.0,"satFat":2.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Salatgurke (halbiert, entkernt)","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Körniger Frischkäse (laktosefrei)","amount":120,"unit":"g","department":"Milchprodukte"},{"name":"Putenbrust-Aufschnitt","amount":45,"unit":"g","department":"Fleisch & Wurst"}],"steps":["Salatgurke längs halbieren und das Kerngehäuse auslöffeln.","Mit Hüttenkäse füllen und mit Putenbruststreifen belegen."]},
  {"id":"r_p2b_sn03","name":"Edamame mit Meersalz & Zitrone (Warm/Kalt)","desc":"Pflanzlicher High-Protein-Snack zum Knabbern – glutenfrei und laktosefrei.","type":"veggie","category":"kampfsport","prep":"schnell","tools":["Topf","Schüssel"],"mealCategory":"Snack","cals":210,"prot":19,"carbs":12,"fat":9,"gluten":false,"lactose":false,"fiber":5.5,"sugar":1.7,"satFat":1.9,"salt":0.85,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Edamame (geschält, TK)","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Zitronensaft","amount":10,"unit":"g","department":"Obst & Gemüse"}],"steps":["Edamame 4 Minuten in kochendem Wasser garen, abgießen und mit grobem Meersalz sowie Zitrone würzen."]},
  {"id":"r_p2b_sn04","name":"Apfelspalten mit Erdnussmus & Hanfsamen","desc":"Knackig-süßer Familiensnack voller gesunder Fette und Ballaststoffe.","type":"veggie","category":"familie","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Snack","cals":245,"prot":9,"carbs":25,"fat":12,"gluten":false,"lactose":false,"fiber":5.4,"sugar":10.5,"satFat":2.5,"salt":0.25,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Apfel (in Spalten)","amount":150,"unit":"g","department":"Obst & Gemüse"},{"name":"Erdnussmus (100%)","amount":18,"unit":"g","department":"Aufstriche"},{"name":"Hanfsamen geschält","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Apfel in Spalten schneiden, mit Erdnussmus bestreichen und mit Hanfsamen bestreuen."]},
  {"id":"r_p2b_sn05","name":"Harzer-Käse-Chips aus dem Airfryer / Ofen","desc":"Knusprige Protein-Chips ganz ohne Kohlenhydrate – perfekt am Abend.","type":"veggie","category":"athlet","prep":"ofen","tools":["Backofen","Backpapier"],"mealCategory":"Snack","cals":185,"prot":36,"carbs":1,"fat":3,"gluten":false,"lactose":true,"fiber":1.0,"sugar":1,"satFat":1.4,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Harzer Käse (in dünne Scheiben)","amount":120,"unit":"g","department":"Milchprodukte"}],"steps":["Harzer Käse in dünne Scheiben schneiden und auf Backpapier legen.","Bei 180 °C ca. 10–12 Minuten knusprig backen und kurz abkühlen lassen."]},
  {"id":"r_p2b_sn06","name":"Hummus-Gemüse-Becher (Karotte, Paprika, Gurke)","desc":"Perfekter Büro- und Auto-Snack zum Dippen – 100 % pflanzlich und glutenfrei.","type":"veggie","category":"schicht","prep":"nocook","tools":["Messer","Glas"],"mealCategory":"Snack","cals":220,"prot":8,"carbs":22,"fat":11,"gluten":false,"lactose":false,"fiber":9.0,"sugar":3.1,"satFat":2.3,"salt":0.85,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hummus","amount":60,"unit":"g","department":"Aufstriche"},{"name":"Karotten (Sticks)","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Paprika (Sticks)","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Hummus auf den Boden eines Glases geben und Gemüsesticks hineinstellen."]},
  {"id":"r_p2b_sn07","name":"Thunfisch-Frischkäse-Dip mit Reiswaffeln","desc":"Herzhafter Eiweiß-Snack in 2 Minuten mit knusprigen Reiswaffeln.","type":"classic","category":"athlet","prep":"nocook","tools":["Schüssel","Teller"],"mealCategory":"Snack","cals":255,"prot":29,"carbs":18,"fat":7,"gluten":false,"lactose":true,"fiber":1.0,"sugar":2.5,"satFat":3.4,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Thunfisch im eigenen Saft","amount":80,"unit":"g","department":"Fisch"},{"name":"Frischkäse Light","amount":45,"unit":"g","department":"Milchprodukte"},{"name":"Reiswaffeln (ungesalzen)","amount":22,"unit":"g","department":"Getreide"}],"steps":["Abgetropften Thunfisch mit Frischkäse Light, Zitrone und Pfeffer glattrühren.","Auf den Reiswaffeln genießen."]},
  {"id":"r_p2b_sn08","name":"Protein-Eiskaffee (Proffee, Laktosefrei)","desc":"Wachmacher und Protein-Shake in einem – ideal vor dem Nachmittags-Training.","type":"veggie","category":"schicht","prep":"schnell","tools":["Shaker","Glas"],"mealCategory":"Snack","cals":165,"prot":26,"carbs":6,"fat":4,"gluten":false,"lactose":false,"fiber":2.2,"sugar":1.0,"satFat":0.8,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Espresso (abgekühlt)","amount":60,"unit":"ml","department":"Vorrat"},{"name":"Mandeldrink ungesüßt","amount":200,"unit":"ml","department":"Milchprodukte"},{"name":"Whey Isolat Vanille (laktosefrei)","amount":28,"unit":"g","department":"Supplemente"}],"steps":["Mandeldrink und Whey Isolat im Shaker schütteln.","Über Eiswürfel gießen und den abgekühlten Espresso darübergießen."]},
  {"id":"r_p2b_sn09","name":"Soja-Joghurt-Bowl mit Erdbeeren & Kürbiskernen","desc":"Leichter, rein pflanzlicher Zwischensnack – glutenfrei und laktosefrei.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Snack","cals":225,"prot":15,"carbs":16,"fat":11,"gluten":false,"lactose":false,"fiber":8.9,"sugar":6.7,"satFat":2.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Soja-Joghurt Natur ungesüßt","amount":200,"unit":"g","department":"Milchprodukte"},{"name":"Erdbeeren","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Kürbiskerne","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Soja-Joghurt in eine Schüssel geben, geschnittene Erdbeeren und Kürbiskerne darauf verteilen."]},
  {"id":"r_p2b_sn10","name":"Geröstete Zimt-Kichererbsen (Crunchy Snack)","desc":"Knuspriger Knabber-Ersatz für Chips – süß-würzig mit Zimt oder Paprika.","type":"veggie","category":"familie","prep":"ofen","tools":["Backofen","Backblech"],"mealCategory":"Snack","cals":235,"prot":11,"carbs":30,"fat":7,"gluten":false,"lactose":false,"fiber":5.5,"sugar":4.2,"satFat":1.5,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Kichererbsen (Dose, abgetropft)","amount":140,"unit":"g","department":"Hülsenfrüchte"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Kichererbsen gut abtrocknen, mit Olivenöl und Zimt (oder Paprikapulver) mischen.","Bei 200 °C ca. 20 Minuten knusprig rösten."]},
  {"id":"r_p2b_sn11","name":"Magerquark-Zitronen-Creme mit Blaubeeren","desc":"Erfrischender Käsekuchen-Snack ohne Boden und ohne Backen.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Snack","cals":215,"prot":27,"carbs":19,"fat":3,"gluten":false,"lactose":true,"fiber":3.2,"sugar":8.0,"satFat":0.6,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Magerquark","amount":200,"unit":"g","department":"Milchprodukte"},{"name":"Blaubeeren","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Zitronensaft","amount":10,"unit":"g","department":"Obst & Gemüse"}],"steps":["Magerquark mit Zitronensaft, Zitronenabrieb und 2 EL Wasser glattrühren, Blaubeeren zugeben."]},
  {"id":"r_p2b_sn12","name":"Lachs-Gurken-Röllchen mit Frischkäse Light","desc":"Edler 3-Minuten-Snack aus Gurkenbändern, Räucherlachs und Frischkäse.","type":"classic","category":"all","prep":"nocook","tools":["Sparschäler","Teller"],"mealCategory":"Snack","cals":205,"prot":21,"carbs":5,"fat":11,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.0,"satFat":5.3,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Salatgurke (in breite Streifen)","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Räucherlachs","amount":65,"unit":"g","department":"Fisch"},{"name":"Frischkäse Light","amount":35,"unit":"g","department":"Milchprodukte"}],"steps":["Gurke längs in breite Streifen hobeln, mit Frischkäse bestreichen, Lachs auflegen und aufrollen."]},
  {"id":"r_p2b_sn13","name":"Bananen-Whey-Nicecream (2 Minuten)","desc":"Cremiges Softeis aus gefrorener Banane und laktosefreiem Whey Isolat.","type":"veggie","category":"familie","prep":"schnell","tools":["Mixer","Schüssel"],"mealCategory":"Snack","cals":245,"prot":25,"carbs":29,"fat":3,"gluten":false,"lactose":false,"fiber":5.4,"sugar":12.2,"satFat":0.6,"salt":0.25,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Banane (in Scheiben gefroren)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Whey Isolat (laktosefrei)","amount":25,"unit":"g","department":"Supplemente"},{"name":"Mandeldrink ungesüßt","amount":40,"unit":"ml","department":"Milchprodukte"}],"steps":["Gefrorene Bananenscheiben mit Whey und Mandeldrink im Mixer cremig pürieren und sofort löffeln."]},
  {"id":"r_p2b_sn14","name":"Knäckebrot-Pizza-Happen (5 Minuten Mikrowelle/Ofen)","desc":"Schneller herzhafter Snack aus Roggenknäckebrot, Tomatenmark und Mozzarella Light.","type":"veggie","category":"familie","prep":"schnell","tools":["Backofen","Teller"],"mealCategory":"Snack","cals":250,"prot":17,"carbs":25,"fat":9,"gluten":true,"lactose":true,"fiber":7.7,"sugar":3.5,"satFat":4.3,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Knäckebrot (Roggenvollkorn)","amount":36,"unit":"g","department":"Brot & Backwaren"},{"name":"Tomatenmark","amount":20,"unit":"g","department":"Vorrat"},{"name":"Mozzarella Light","amount":45,"unit":"g","department":"Milchprodukte"}],"steps":["Knäckebrot mit Tomatenmark bestreichen, Oregano und Mozzarella Light daraufgeben und 3 Minuten überbacken."]},
  {"id":"r_p2b_sn15","name":"Dattel-Walnuss-Energie-Bites (2 Stück)","desc":"Schneller Pre-Workout-Energieschub ohne Zusatzstoffe – 100 % pflanzlich und glutenfrei.","type":"veggie","category":"kampfsport","prep":"nocook","tools":["Teller"],"mealCategory":"Snack","cals":215,"prot":4,"carbs":28,"fat":10,"gluten":false,"lactose":false,"fiber":2.2,"sugar":11.8,"satFat":2.1,"salt":0.25,"iron":3.6,"ca":80,"mg":120,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Datteln Medjool (entsteint)","amount":40,"unit":"g","department":"Obst & Gemüse"},{"name":"Walnusskerne","amount":15,"unit":"g","department":"Nüsse & Samen"}],"steps":["Datteln längs einschneiden und jeweils eine Walnusshälfte hineindrücken."]},
  {"id":"r_p2b_sn16","name":"Gekochte Eier mit Senf-Quark-Dip (2 Stück)","desc":"Sättigender Protein-Klassiker für unterwegs und die Arbeitspause.","type":"veggie","category":"schicht","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Snack","cals":225,"prot":20,"carbs":4,"fat":14,"gluten":false,"lactose":true,"fiber":1.0,"sugar":3.0,"satFat":2.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hühnereier (hartgekocht)","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Magerquark","amount":60,"unit":"g","department":"Milchprodukte"},{"name":"Senf mittelscharf","amount":10,"unit":"g","department":"Vorrat"}],"steps":["Magerquark mit Senf, Schnittlauch, Salz und Pfeffer verrühren und zu den halbierten Eiern servieren."]},
  {"id":"r_p2b_sn17","name":"Beeren-Kefir-Smoothie (Darmfreundlich)","desc":"Probiotischer Erfrischungsdrink aus mildem Kefir, Himbeeren und Chiasamen.","type":"veggie","category":"all","prep":"schnell","tools":["Mixer","Glas"],"mealCategory":"Snack","cals":210,"prot":12,"carbs":26,"fat":6,"gluten":false,"lactose":true,"fiber":9.7,"sugar":10.9,"satFat":1.3,"salt":0.25,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":1.4,"ingredients":[{"name":"Kefir mild (1,5%)","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Himbeeren","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Chiasamen","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Kefir, Himbeeren und Chiasamen 25 Sekunden mixen und gekühlt trinken."]},
  {"id":"r_p2b_sn18","name":"Putenbrust-Avocado-Röllchen (Low-Carb)","desc":"Blitzschneller Protein-Fat-Snack ganz ohne Brot – glutenfrei und laktosefrei.","type":"classic","category":"athlet","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Snack","cals":215,"prot":22,"carbs":4,"fat":12,"gluten":false,"lactose":false,"fiber":6.7,"sugar":1.0,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Putenbrust-Aufschnitt","amount":80,"unit":"g","department":"Fleisch & Wurst"},{"name":"Avocado","amount":65,"unit":"g","department":"Obst & Gemüse"},{"name":"Paprika (Streifen)","amount":50,"unit":"g","department":"Obst & Gemüse"}],"steps":["Putenbrustscheiben auslegen, mit Avocadostreifen und Paprika belegen und aufrollen."]},
  {"id":"r_p2b_sn19","name":"Chiasamen-Kokos-Becher mit Mango","desc":"Kleiner fruchtiger Zwischensnack ohne Milchprodukte und ohne Gluten.","type":"veggie","category":"all","prep":"nocook","tools":["Schraubglas","Löffel"],"mealCategory":"Snack","cals":235,"prot":7,"carbs":25,"fat":12,"gluten":false,"lactose":false,"fiber":8.7,"sugar":10.5,"satFat":5.8,"salt":0.25,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Kokosdrink ungesüßt","amount":150,"unit":"ml","department":"Milchprodukte"},{"name":"Chiasamen","amount":18,"unit":"g","department":"Nüsse & Samen"},{"name":"Mango (gewürfelt)","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Chiasamen im Kokosdrink quellen lassen und mit frischer Mango toppen."]},
  {"id":"r_p2b_sn20","name":"Protein-Quarkbällchen (Cold-Mix, 4 Stück)","desc":"Süße Protein-Kugeln aus Magerquark, glutenfreien Haferflocken und Kokosraspeln.","type":"veggie","category":"familie","prep":"nocook","tools":["Schüssel","Teller"],"mealCategory":"Snack","cals":255,"prot":26,"carbs":23,"fat":6,"gluten":false,"lactose":true,"fiber":6.4,"sugar":6.4,"satFat":2.9,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Magerquark","amount":120,"unit":"g","department":"Milchprodukte"},{"name":"Haferflocken (glutenfrei)","amount":30,"unit":"g","department":"Getreide"},{"name":"Whey Protein Vanille","amount":15,"unit":"g","department":"Supplemente"},{"name":"Kokosraspeln","amount":6,"unit":"g","department":"Nüsse & Samen"}],"steps":["Quark, feine Haferflocken und Whey zu einer formbaren Masse kneten, 4 Kugeln formen und in Kokosraspeln wälzen."]},
  {"id":"r_p2b_sn21","name":"Tomate-Mozzarella-Light-Spieße (Caprese)","desc":"Klassischer Caprese-Snack mit Mozzarella Light, Kirschtomaten und Basilikum.","type":"veggie","category":"all","prep":"nocook","tools":["Teller"],"mealCategory":"Snack","cals":195,"prot":18,"carbs":5,"fat":11,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.0,"satFat":5.3,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Mozzarella Light","amount":85,"unit":"g","department":"Milchprodukte"},{"name":"Kirschtomaten","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Basilikum frisch","amount":5,"unit":"g","department":"Obst & Gemüse"},{"name":"Balsamico-Essig","amount":8,"unit":"g","department":"Öle"}],"steps":["Mozzarella würfeln, mit Kirschtomaten und Basilikum anrichten und mit Balsamico beträufeln."]},
  {"id":"r_p2b_sn22","name":"Birnen-Hüttenkäse-Zimt-Schale (Laktosefrei)","desc":"Leichter, süß-cremiger Nachmittagssnack ohne Laktose und Gluten.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Messer"],"mealCategory":"Snack","cals":215,"prot":22,"carbs":22,"fat":4,"gluten":false,"lactose":false,"fiber":3.2,"sugar":3.1,"satFat":1.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Körniger Frischkäse (laktosefrei)","amount":160,"unit":"g","department":"Milchprodukte"},{"name":"Birne (gewürfelt)","amount":120,"unit":"g","department":"Obst & Gemüse"}],"steps":["Hüttenkäse mit Zimt verrühren und gewürfelte Birne unterheben."]},
  {"id":"r_p2b_sn23","name":"Tofu-Satay-Spieße mit Erdnuss-Dip (Vegan)","desc":"Herzhafte Räuchertofu-Würfel mit schnellem Erdnuss-Soja-Dip.","type":"veggie","category":"kampfsport","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Snack","cals":265,"prot":21,"carbs":11,"fat":15,"gluten":false,"lactose":false,"fiber":2.2,"sugar":1.5,"satFat":3.1,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Räuchertofu","amount":110,"unit":"g","department":"Kühlregal"},{"name":"Erdnussmus (100%)","amount":14,"unit":"g","department":"Aufstriche"},{"name":"Sojasauce (glutenfrei/Tamari)","amount":8,"unit":"ml","department":"Vorrat"}],"steps":["Räuchertofu in Würfel schneiden und in der Pfanne knusprig anbraten.","Erdnussmus mit Tamari und 2 EL warmem Wasser zum Dip verrühren."]},
  {"id":"r_p2b_sn24","name":"Kürbiskern-Apfel-Skyr (Laktosefrei)","desc":"Knackig-frischer Protein-Becher mit geriebenem Apfel und gerösteten Kürbiskernen.","type":"veggie","category":"schicht","prep":"nocook","tools":["Schüssel","Reibe"],"mealCategory":"Snack","cals":240,"prot":24,"carbs":21,"fat":7,"gluten":false,"lactose":false,"fiber":8.9,"sugar":8.8,"satFat":1.5,"salt":0.25,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Skyr Natur (laktosefrei)","amount":180,"unit":"g","department":"Milchprodukte"},{"name":"Apfel (gerieben)","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Kürbiskerne","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Skyr mit geriebenem Apfel mischen und Kürbiskerne darüberstreuen."]},
  {"id":"r_p2b_sn25","name":"Reiswaffeln mit Hummus & Kirschtomaten","desc":"Rein pflanzlicher, glutenfreier Herzhaft-Snack in 60 Sekunden.","type":"veggie","category":"all","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Snack","cals":210,"prot":6,"carbs":30,"fat":7,"gluten":false,"lactose":false,"fiber":9.0,"sugar":4.2,"satFat":1.5,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Reiswaffeln (ungesalzen)","amount":28,"unit":"g","department":"Getreide"},{"name":"Hummus","amount":35,"unit":"g","department":"Aufstriche"},{"name":"Kirschtomaten","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Reiswaffeln mit Hummus bestreichen, halbierte Tomaten auflegen und pfeffern."]},
  {"id":"r_p2b_sn26","name":"Clear-Whey-Beeren-Slush (Post-Workout)","desc":"Fruchtige Erfrischung nach dem Training mit 25 g reinem Isolat-Eiweiß.","type":"veggie","category":"athlet","prep":"schnell","tools":["Mixer","Glas"],"mealCategory":"Snack","cals":145,"prot":25,"carbs":10,"fat":0,"gluten":false,"lactose":false,"fiber":3.2,"sugar":4.2,"satFat":0,"salt":0.85,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Clear Whey Isolat","amount":30,"unit":"g","department":"Supplemente"},{"name":"TK-Beerenmischung","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Clear Whey mit 250 ml kaltem Wasser, Eiswürfeln und TK-Beeren kurz mixen."]},
  {"id":"r_p2b_sn27","name":"Bresaola-Rucola-Röllchen mit Parmesan","desc":"Hauchdünner Rinderschinken gefüllt mit Rucola und etwas Parmesan – extrem proteinreich.","type":"classic","category":"athlet","prep":"nocook","tools":["Teller"],"mealCategory":"Snack","cals":190,"prot":27,"carbs":2,"fat":8,"gluten":false,"lactose":true,"fiber":1.0,"sugar":1.0,"satFat":3.8,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Rinderschinken / Bresaola","amount":70,"unit":"g","department":"Fleisch & Wurst"},{"name":"Rucola","amount":30,"unit":"g","department":"Obst & Gemüse"},{"name":"Parmesan gehobelt","amount":15,"unit":"g","department":"Milchprodukte"}],"steps":["Bresaola-Scheiben auslegen, mit Rucola und Parmesan belegen und einrollen."]},
  {"id":"r_p2b_sn28","name":"Kakao-Mandel-Protein-Shake (Vegan)","desc":"Cremiger Schoko-Drink auf Mandeldrink-Basis – komplett laktosefrei und glutenfrei.","type":"veggie","category":"all","prep":"schnell","tools":["Shaker"],"mealCategory":"Snack","cals":225,"prot":24,"carbs":12,"fat":9,"gluten":false,"lactose":false,"fiber":2.2,"sugar":1.7,"satFat":1.9,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Mandeldrink ungesüßt","amount":250,"unit":"ml","department":"Milchprodukte"},{"name":"Vegan Protein Schoko","amount":28,"unit":"g","department":"Supplemente"},{"name":"Backkakao","amount":4,"unit":"g","department":"Vorrat"}],"steps":["Alle Zutaten im Shaker kräftig schütteln und kalt genießen."]},
  {"id":"r_p2b_sn29","name":"Kohlrabi-Sticks mit Kräuterquark Light","desc":"Milder, knackiger Gemüse-Snack für die ganze Familie.","type":"veggie","category":"familie","prep":"nocook","tools":["Messer","Schüssel"],"mealCategory":"Snack","cals":175,"prot":22,"carbs":13,"fat":4,"gluten":false,"lactose":true,"fiber":3.5,"sugar":3.6,"satFat":0.8,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Kohlrabi (in Sticks)","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Magerquark","amount":150,"unit":"g","department":"Milchprodukte"},{"name":"Schnittlauch & Petersilie","amount":10,"unit":"g","department":"Obst & Gemüse"}],"steps":["Magerquark mit Kräutern, Salz und Pfeffer glattrühren und zu den Kohlrabi-Sticks dippen."]},
  {"id":"r_p2b_sn30","name":"Overnight-Chia-Espresso-Cup","desc":"Kleiner Tiramisu-inspirierter Protein-Becher für das Nachmittagstief.","type":"veggie","category":"schicht","prep":"nocook","tools":["Glas","Löffel"],"mealCategory":"Snack","cals":210,"prot":17,"carbs":15,"fat":9,"gluten":false,"lactose":false,"fiber":6.5,"sugar":4.2,"satFat":1.9,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Soja-Skyr ungesüßt","amount":160,"unit":"g","department":"Milchprodukte"},{"name":"Espresso (kalt)","amount":40,"unit":"ml","department":"Vorrat"},{"name":"Chiasamen","amount":10,"unit":"g","department":"Nüsse & Samen"},{"name":"Backkakao","amount":4,"unit":"g","department":"Vorrat"}],"steps":["Soja-Skyr mit kaltem Espresso und Chiasamen verrühren, 20 Minuten kühlen und mit Kakao bestäuben."]},
  {"id":"r_p2b_sn31","name":"Räucherforelle auf Gurkenscheiben mit Dill","desc":"Omega-3-reicher Fisch-Snack ohne Brot – glutenfrei und laktosefrei.","type":"classic","category":"all","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Snack","cals":195,"prot":25,"carbs":4,"fat":9,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.0,"satFat":1.9,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Forellenfilet (geräuchert)","amount":95,"unit":"g","department":"Fisch"},{"name":"Salatgurke (in dicken Scheiben)","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Dill frisch","amount":5,"unit":"g","department":"Obst & Gemüse"}],"steps":["Gurkenscheiben als Häppchen-Basis auslegen, zerzupfte Räucherforelle daraufgeben und mit Dill toppen."]},
  {"id":"r_p2b_sn32","name":"Erdbeer-Hüttenkäse-Wrap (Mini-Rolle)","desc":"Süß-frische Wrap-Rolle für Schule, Uni oder Büro.","type":"veggie","category":"familie","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Snack","cals":260,"prot":19,"carbs":32,"fat":6,"gluten":true,"lactose":true,"fiber":7.4,"sugar":13.4,"satFat":2.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorn-Tortilla Wrap","amount":45,"unit":"g","department":"Brot & Backwaren"},{"name":"Körniger Frischkäse Light","amount":90,"unit":"g","department":"Milchprodukte"},{"name":"Erdbeeren (in Scheiben)","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Wrap mit körnigem Frischkäse bestreichen, Erdbeerscheiben auflegen, einrollen und in Stücke schneiden."]},
  {"id":"r_p2b_sn33","name":"Pistazien-Skyr-Becher mit Kiwi (Laktosefrei)","desc":"Vitamin-C-reicher Snack mit laktosefreiem Skyr und knackigen Pistazien.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Snack","cals":235,"prot":22,"carbs":20,"fat":8,"gluten":false,"lactose":false,"fiber":3.2,"sugar":5.6,"satFat":1.7,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Skyr Natur (laktosefrei)","amount":170,"unit":"g","department":"Milchprodukte"},{"name":"Kiwi (gewürfelt)","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Pistazien geschält","amount":12,"unit":"g","department":"Nüsse & Samen"}],"steps":["Skyr in eine Schüssel geben und mit Kiwistücken sowie gehackten Pistazien toppen."]},
  {"id":"r_p2b_sn34","name":"Mini-Caprese-Vollkornknäcke","desc":"Herzhaftes Knäckebrot mit Mozzarella Light, Tomate und Basilikum.","type":"veggie","category":"all","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Snack","cals":220,"prot":15,"carbs":22,"fat":8,"gluten":true,"lactose":true,"fiber":7.7,"sugar":3.1,"satFat":3.8,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Knäckebrot (Roggenvollkorn)","amount":30,"unit":"g","department":"Brot & Backwaren"},{"name":"Mozzarella Light","amount":55,"unit":"g","department":"Milchprodukte"},{"name":"Tomate (Scheiben)","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Knäckebrot mit dünnen Mozzarella- und Tomatenscheiben belegen und mit Basilikum sowie Pfeffer würzen."]},
  {"id":"r_p2b_sn35","name":"Hafer-Bananen-Mugcake (2 Minuten Mikrowelle)","desc":"Warmer Tassenkuchen in 90 Sekunden – glutenfrei und laktosefrei.","type":"veggie","category":"athlet","prep":"schnell","tools":["Mikrowelle","Tasse"],"mealCategory":"Snack","cals":275,"prot":22,"carbs":34,"fat":6,"gluten":false,"lactose":false,"fiber":7.4,"sugar":14.3,"satFat":1.3,"salt":0.25,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Haferflocken (glutenfrei, gemahlen)","amount":35,"unit":"g","department":"Getreide"},{"name":"Banane (klein, zerdrückt)","amount":60,"unit":"g","department":"Obst & Gemüse"},{"name":"Whey Isolat (laktosefrei)","amount":20,"unit":"g","department":"Supplemente"}],"steps":["Zerdrückte Banane, Hafermehl, Whey, 1/2 TL Backpulver und 50 ml Wasser in einer Tasse verrühren.","Bei 750 Watt ca. 90 Sekunden in der Mikrowelle garen."]},
  {"id":"r_p2b_sn36","name":"Paprika-Schiffchen mit Thunfisch-Creme","desc":"Knackige rote Paprika gefüllt mit würziger Thunfisch-Joghurt-Creme.","type":"classic","category":"schicht","prep":"nocook","tools":["Messer","Schüssel"],"mealCategory":"Snack","cals":195,"prot":27,"carbs":9,"fat":5,"gluten":false,"lactose":false,"fiber":3.5,"sugar":3.0,"satFat":1.1,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Paprika rot (halbiert)","amount":150,"unit":"g","department":"Obst & Gemüse"},{"name":"Thunfisch im eigenen Saft","amount":85,"unit":"g","department":"Fisch"},{"name":"Griechischer Joghurt Light (2%)","amount":45,"unit":"g","department":"Milchprodukte"}],"steps":["Thunfisch mit Joghurt, Zitrone und Schnittlauch verrühren und in die halbierten Paprikaschoten füllen."]},
  {"id":"r_p2b_sn37","name":"Mandarinen-Magerquark mit Walnüssen","desc":"Fruchtiger Quark-Snack mit knackigen Walnüssen für Omega-3.","type":"veggie","category":"familie","prep":"nocook","tools":["Schüssel","Löffel"],"mealCategory":"Snack","cals":240,"prot":24,"carbs":18,"fat":8,"gluten":false,"lactose":true,"fiber":2.2,"sugar":5.0,"satFat":1.7,"salt":0.85,"iron":1.2,"ca":270,"mg":120,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Magerquark","amount":180,"unit":"g","department":"Milchprodukte"},{"name":"Mandarinen (frisch, Filets)","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Walnusskerne","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Magerquark glattrühren, Mandarinenstücke unterheben und mit Walnüssen toppen."]},
  {"id":"r_p2b_sn38","name":"Soja-Skyr-Zimt-Apfel-Cup (Vegan & Glutenfrei)","desc":"Pflanzlicher Apfel-Zimt-Snack ohne Kochen und ohne Gluten.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Messer"],"mealCategory":"Snack","cals":210,"prot":14,"carbs":24,"fat":6,"gluten":false,"lactose":false,"fiber":5.4,"sugar":10.1,"satFat":1.3,"salt":0.25,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Soja-Skyr ungesüßt","amount":180,"unit":"g","department":"Milchprodukte"},{"name":"Apfel (klein gewürfelt)","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Mandeln gehobelt","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Soja-Skyr mit Zimt verrühren, Apfelwürfel unterheben und mit Mandeln bestreuen."]},
  {"id":"r_p2b_sn39","name":"Protein-Milchreis-Express mit Zimt (Laktosefrei)","desc":"Schneller Post-Workout-Snack aus vorgegartem Reis, Mandeldrink und Whey Isolat.","type":"veggie","category":"kampfsport","prep":"schnell","tools":["Mikrowelle","Schüssel"],"mealCategory":"Snack","cals":265,"prot":24,"carbs":34,"fat":3,"gluten":false,"lactose":false,"fiber":2.2,"sugar":4.8,"satFat":0.6,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Basmatireis (gekocht)","amount":110,"unit":"g","department":"Getreide"},{"name":"Mandeldrink ungesüßt","amount":100,"unit":"ml","department":"Milchprodukte"},{"name":"Whey Isolat Vanille (laktosefrei)","amount":25,"unit":"g","department":"Supplemente"}],"steps":["Gekochten Reis mit Mandeldrink kurz erhitzen, Whey Isolat einrühren und mit Zimt servieren."]},
  {"id":"r_p2b_sn40","name":"Blaubeer-Chia-Quark-Pops (Gefrorene Quark-Taler)","desc":"Erfrischende Tiefkühl-Taler aus Magerquark, Blaubeeren und Chiasamen.","type":"veggie","category":"familie","prep":"nocook","tools":["Gefrierfach","Backpapier"],"mealCategory":"Snack","cals":215,"prot":23,"carbs":18,"fat":5,"gluten":false,"lactose":true,"fiber":9.7,"sugar":7.6,"satFat":1.1,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":380,"vitC":42,"o3":1.4,"ingredients":[{"name":"Magerquark","amount":160,"unit":"g","department":"Milchprodukte"},{"name":"Blaubeeren","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Chiasamen","amount":8,"unit":"g","department":"Nüsse & Samen"}],"steps":["Quark, Blaubeeren und Chiasamen verrühren, als 4 Taler auf Backpapier setzen und 90 Minuten anfrieren."]},
  {"id":"r_p2b_lc01","name":"Zoodles mit Hähnchenbrust & Kirschtomaten-Basilikum","desc":"Leichte Zucchini-Nudeln mit saftiger Hähnchenbrust, geschmorten Kirschtomaten und Olivenöl.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Spiralschneider"],"mealCategory":"Abendessen","cals":345,"prot":42,"carbs":16,"fat":11,"gluten":false,"lactose":false,"fiber":3.5,"sugar":2.2,"satFat":2.3,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Zucchini (als Zoodles)","amount":250,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":7,"unit":"g","department":"Öle"}],"steps":["Hähnchenstreifen in Olivenöl anbraten, Kirschtomaten zugeben und 3 Minuten schmoren.","Zoodles unterheben, 2 Minuten schwenken und mit Basilikum sowie Pfeffer servieren."]},
  {"id":"r_p2b_lc02","name":"Blumenkohlreis-Pfanne mit Garnelen, Erbsen & Ingwer","desc":"Kalorienarme Asia-Pfanne auf Blumenkohlreis-Basis mit Eiweiß-Boost durch Garnelen.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Abendessen","cals":330,"prot":38,"carbs":22,"fat":9,"gluten":false,"lactose":false,"fiber":9.0,"sugar":3.1,"satFat":1.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Garnelen (geschält)","amount":170,"unit":"g","department":"Fisch"},{"name":"TK-Blumenkohlreis","amount":240,"unit":"g","department":"Obst & Gemüse"},{"name":"Erbsen (grün, TK)","amount":70,"unit":"g","department":"Obst & Gemüse"},{"name":"Sojasauce (glutenfrei/Tamari)","amount":12,"unit":"ml","department":"Vorrat"},{"name":"Sesamöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Garnelen mit Ingwer und Knoblauch in Sesamöl kurz anbraten.","Blumenkohlreis und Erbsen zugeben, 5 Minuten braten und mit Tamari abschmecken."]},
  {"id":"r_p2b_lc03","name":"Kabeljau-Filet auf Zitronen-Spinat & Drillingen","desc":"Besonders mageres, eiweißreiches Fischgericht mit jungen Kartoffeln und Blattspinat.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Mittagessen","cals":375,"prot":39,"carbs":34,"fat":8,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.8,"satFat":1.7,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Kabeljau-Filet","amount":180,"unit":"g","department":"Fisch"},{"name":"Kartoffeln / Drillinge","amount":170,"unit":"g","department":"Obst & Gemüse"},{"name":"Blattspinat","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Drillinge kochen; Kabeljau in Olivenöl von beiden Seiten 3–4 Minuten glasig braten.","Blattspinat in der Pfanne zusammenfallen lassen, mit Zitrone würzen und anrichten."]},
  {"id":"r_p2b_lc04","name":"Rote-Linsen-Kokos-Dal mit Blattspinat (Vegan & GF)","desc":"Wärmendes, leichtes Linsencurry unter 400 kcal – komplett pflanzlich und glutenfrei.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Kochlöffel"],"mealCategory":"Mittagessen","cals":385,"prot":22,"carbs":51,"fat":9,"gluten":false,"lactose":false,"fiber":11.2,"sugar":14.3,"satFat":4.3,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Rote Linsen (Trockengewicht)","amount":65,"unit":"g","department":"Hülsenfrüchte"},{"name":"Gehackte Tomaten (Dose)","amount":140,"unit":"g","department":"Vorrat"},{"name":"Kokosmilch Light","amount":60,"unit":"ml","department":"Vorrat"},{"name":"Blattspinat","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Rote Linsen mit Tomaten, 220 ml Wasser, Kurkuma und Curry 12 Minuten köcheln.","Kokosmilch Light und Blattspinat einrühren und 2 Minuten ziehen lassen."]},
  {"id":"r_p2b_lc05","name":"Ofen-Hähnchenbrust auf Ratatouille-Gemüse","desc":"Unkompliziertes Blechgericht mit saftigem Hähnchen, Zucchini, Paprika und Aubergine.","type":"classic","category":"familie","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Abendessen","cals":360,"prot":41,"carbs":21,"fat":11,"gluten":false,"lactose":false,"fiber":3.5,"sugar":2.9,"satFat":2.3,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Zucchini","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Paprika rot","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Aubergine","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":7,"unit":"g","department":"Öle"}],"steps":["Gemüse würfeln, mit Olivenöl und Kräutern der Provence in eine Form geben und gewürzte Hähnchenbrust auflegen.","Bei 200 °C ca. 22 Minuten im Ofen garen."]},
  {"id":"r_p2b_lc06","name":"Griechischer Hirtensalat mit Hähnchenstreifen","desc":"Knackiger Salat mit Gurke, Tomate, Feta Light und warmen Hähnchenbruststreifen.","type":"classic","category":"all","prep":"schnell","tools":["Pfanne","Schüssel"],"mealCategory":"Abendessen","cals":370,"prot":39,"carbs":13,"fat":17,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.8,"satFat":8.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":140,"unit":"g","department":"Fleisch & Wurst"},{"name":"Feta Light","amount":55,"unit":"g","department":"Milchprodukte"},{"name":"Salatgurke","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Hähnchenstreifen in einer beschichteten Pfanne goldbraun braten.","Gurke, Tomaten und gewürfelten Feta Light mit Olivenöl und Essig mischen, Hähnchen darübergeben."]},
  {"id":"r_p2b_lc07","name":"Tofu-Brokkoli-Wok mit Sesam & Tamari (Vegan)","desc":"Knackiger Asia-Wok mit angebratenem Naturtofu, Brokkoli und geröstetem Sesam.","type":"veggie","category":"athlet","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Mittagessen","cals":365,"prot":28,"carbs":22,"fat":17,"gluten":false,"lactose":false,"fiber":3.5,"sugar":3.1,"satFat":3.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Naturtofu (fest)","amount":170,"unit":"g","department":"Kühlregal"},{"name":"Brokkoli","amount":220,"unit":"g","department":"Obst & Gemüse"},{"name":"Sojasauce (glutenfrei/Tamari)","amount":15,"unit":"ml","department":"Vorrat"},{"name":"Sesamöl","amount":6,"unit":"g","department":"Öle"},{"name":"Sesamsamen","amount":6,"unit":"g","department":"Nüsse & Samen"}],"steps":["Tofuwürfel in Sesamöl rundherum knusprig anbraten.","Brokkoliröschen und 4 EL Wasser zugeben, 5 Minuten bissfest garen und mit Tamari sowie Sesam abschmecken."]},
  {"id":"r_p2b_lc08","name":"Kürbis-Ingwer-Cremesuppe mit Kichererbsen-Topping","desc":"Samtige Hokkaido-Suppe mit gerösteten Kichererbsen – glutenfrei und laktosefrei.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Pürierstab"],"mealCategory":"Abendessen","cals":355,"prot":16,"carbs":48,"fat":10,"gluten":false,"lactose":false,"fiber":11.2,"sugar":13.4,"satFat":4.8,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hokkaido-Kürbis","amount":280,"unit":"g","department":"Obst & Gemüse"},{"name":"Kichererbsen (Dose, abgetropft)","amount":95,"unit":"g","department":"Hülsenfrüchte"},{"name":"Kokosmilch Light","amount":50,"unit":"ml","department":"Vorrat"},{"name":"Ingwer frisch","amount":8,"unit":"g","department":"Obst & Gemüse"}],"steps":["Kürbiswürfel mit Ingwer und 300 ml Gemüsebrühe 15 Minuten weich kochen und mit Kokosmilch Light pürieren.","Mit abgetropften, knusprig angebratenen Kichererbsen toppen."]},
  {"id":"r_p2b_lc09","name":"Skrei / Seelachs aus dem Ofen auf buntem Ofengemüse","desc":"Leichtes Abendessen vom Blech mit zartem Seelachsfilet, Möhren und Fenchel.","type":"classic","category":"all","prep":"ofen","tools":["Backofen","Backblech"],"mealCategory":"Abendessen","cals":350,"prot":38,"carbs":24,"fat":10,"gluten":false,"lactose":false,"fiber":3.5,"sugar":3.4,"satFat":2.1,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Alaska-Seelachsfilet","amount":180,"unit":"g","department":"Fisch"},{"name":"Karotten / Möhren","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Fenchelknolle","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":7,"unit":"g","department":"Öle"}],"steps":["Möhren und Fenchel in Streifen schneiden, mit Olivenöl 15 Minuten bei 200 °C vorbacken.","Gewürztes Seelachsfilet auflegen und weitere 10 Minuten mitgaren."]},
  {"id":"r_p2b_lc10","name":"Quinoa-Taboulé mit Kichererbsen, Minze & Feta Light","desc":"Erfrischender Kräuter-Quinoa-Salat zum Vorbereiten für Büro und unterwegs.","type":"veggie","category":"schicht","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Mittagessen","cals":385,"prot":20,"carbs":46,"fat":12,"gluten":false,"lactose":true,"fiber":13.2,"sugar":6.4,"satFat":5.8,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Quinoa (gekocht)","amount":140,"unit":"g","department":"Getreide"},{"name":"Kichererbsen (Dose, abgetropft)","amount":85,"unit":"g","department":"Hülsenfrüchte"},{"name":"Feta Light","amount":45,"unit":"g","department":"Milchprodukte"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Petersilie & Minze","amount":15,"unit":"g","department":"Obst & Gemüse"}],"steps":["Gekochte Quinoa mit Kichererbsen, gewürfelten Tomaten, Feta Light und gehackten Kräutern mischen.","Mit Zitronensaft, Salz und Pfeffer abschmecken."]},
  {"id":"r_p2b_lc11","name":"Puten-Minutensteaks mit Spargel & Kräuterquark","desc":"Frühlingshaftes High-Protein-Abendessen unter 350 kcal.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Abendessen","cals":340,"prot":44,"carbs":13,"fat":11,"gluten":false,"lactose":true,"fiber":3.5,"sugar":3.6,"satFat":2.3,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Putenbrustfilet","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Spargel grün","amount":220,"unit":"g","department":"Obst & Gemüse"},{"name":"Magerquark","amount":80,"unit":"g","department":"Milchprodukte"},{"name":"Rapsöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Putensteaks und grünen Spargel in Rapsöl 6–8 Minuten braten.","Mit gewürztem Kräuter-Magerquark servieren."]},
  {"id":"r_p2b_lc12","name":"Shirataki-Konjak-Nudeln mit Hähnchen & Erdnuss-Limetten-Sauce","desc":"Riesenportion mit extrem wenig Kalorien dank Konjak-Nudeln und würziger Erdnuss-Note.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Sieb"],"mealCategory":"Abendessen","cals":340,"prot":39,"carbs":14,"fat":13,"gluten":false,"lactose":false,"fiber":5.7,"sugar":2.0,"satFat":2.7,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Konjak-Nudeln (abgetropft)","amount":200,"unit":"g","department":"Getreide"},{"name":"Hähnchenbrustfilet","amount":150,"unit":"g","department":"Fleisch & Wurst"},{"name":"Paprika rot","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Erdnussmus (100%)","amount":14,"unit":"g","department":"Aufstriche"},{"name":"Sojasauce (glutenfrei/Tamari)","amount":12,"unit":"ml","department":"Vorrat"}],"steps":["Konjak-Nudeln heiß abspülen; Hähnchenstreifen und Paprika in der Pfanne braten.","Erdnussmus mit Tamari, Limettensaft und 3 EL Wasser verrühren und alles zusammen schwenken."]},
  {"id":"r_p2b_lc13","name":"Gefüllte Paprika mit Rindertatar & Hüttenkäse (Ofen)","desc":"Saftige Ofenpaprika mit magerem Rindertatar und überbackenem Hüttenkäse.","type":"classic","category":"rustikal","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Mittagessen","cals":375,"prot":42,"carbs":18,"fat":14,"gluten":false,"lactose":true,"fiber":3.5,"sugar":2.5,"satFat":6.7,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Paprika rot (groß, halbiert)","amount":200,"unit":"g","department":"Obst & Gemüse"},{"name":"Rindertatar (3% Fett)","amount":150,"unit":"g","department":"Fleisch & Wurst"},{"name":"Körniger Frischkäse Light","amount":70,"unit":"g","department":"Milchprodukte"},{"name":"Passierte Tomaten","amount":80,"unit":"g","department":"Vorrat"}],"steps":["Rindertatar mit passierten Tomaten, Knoblauch und Kräutern würzen und in die Paprikahälften füllen.","Mit Hüttenkäse toppen und bei 190 °C ca. 25 Minuten backen."]},
  {"id":"r_p2b_lc14","name":"Beluga-Linsen-Salat mit Räuchertofu & Rote Bete","desc":"Eisenreicher Meal-Prep-Salat ohne Kochen – 100 % vegan und glutenfrei.","type":"veggie","category":"schicht","prep":"nocook","tools":["Schüssel","Messer"],"mealCategory":"Mittagessen","cals":380,"prot":25,"carbs":38,"fat":13,"gluten":false,"lactose":false,"fiber":7.7,"sugar":5.3,"satFat":2.7,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Beluga-Linsen (gekocht/Dose)","amount":140,"unit":"g","department":"Hülsenfrüchte"},{"name":"Räuchertofu (gewürfelt)","amount":100,"unit":"g","department":"Kühlregal"},{"name":"Rote Bete (vorgegart)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Walnussöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Abgetropfte Beluga-Linsen, gewürfelte Rote Bete und Räuchertofu in einer Schüssel mischen.","Mit Walnussöl, Apfelessig, Salz und Pfeffer anmachen."]},
  {"id":"r_p2b_lc15","name":"Hähnchen-Gemüse-Suppe mit Reisnudeln (Wohltuend)","desc":"Leichte, wärmende Hühnersuppe mit zarter Hähnchenbrust, Möhren und Reisnudeln.","type":"classic","category":"familie","prep":"topf","tools":["Topf","Messer"],"mealCategory":"Abendessen","cals":345,"prot":36,"carbs":35,"fat":6,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.9,"satFat":1.3,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":140,"unit":"g","department":"Fleisch & Wurst"},{"name":"Reisnudeln (Trockengewicht)","amount":35,"unit":"g","department":"Getreide"},{"name":"Karotten / Möhren","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Lauch / Porree","amount":70,"unit":"g","department":"Obst & Gemüse"}],"steps":["Hähnchenbrust, Möhrenscheiben und Lauch in 450 ml klarer Brühe 12 Minuten sanft köcheln.","Reisnudeln zugeben, 4 Minuten mitziehen lassen und mit Petersilie servieren."]},
  {"id":"r_p2b_lc16","name":"Gebackener Feta Light mit Zucchini, Tomate & Kichererbsen","desc":"Mediterraner Ein-Form-Ofenteller mit viel Eiweiß und Ballaststoffen.","type":"veggie","category":"all","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Abendessen","cals":385,"prot":25,"carbs":28,"fat":18,"gluten":false,"lactose":true,"fiber":9.0,"sugar":3.9,"satFat":8.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Feta Light","amount":85,"unit":"g","department":"Milchprodukte"},{"name":"Kichererbsen (Dose, abgetropft)","amount":100,"unit":"g","department":"Hülsenfrüchte"},{"name":"Zucchini","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Kichererbsen, gewürfelte Zucchini und Tomaten in eine Auflaufform geben, Feta Light in die Mitte legen.","Mit Olivenöl und Oregano bei 200 °C 20 Minuten backen."]},
  {"id":"r_p2b_lc17","name":"Thunfisch-Bohnen-Salat mit roten Zwiebeln & Petersilie","desc":"Klassischer italienischer Protein-Salat in 4 Minuten – ohne Kochen und laktosefrei.","type":"classic","category":"schicht","prep":"nocook","tools":["Schüssel","Sieb"],"mealCategory":"Abendessen","cals":355,"prot":38,"carbs":25,"fat":10,"gluten":false,"lactose":false,"fiber":5.5,"sugar":3.5,"satFat":2.1,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Thunfisch im eigenen Saft","amount":130,"unit":"g","department":"Fisch"},{"name":"Weiße Bohnen / Cannellini (Dose)","amount":130,"unit":"g","department":"Hülsenfrüchte"},{"name":"Rote Zwiebel","amount":35,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":7,"unit":"g","department":"Öle"}],"steps":["Thunfisch und weiße Bohnen abtropfen lassen, mit feinen roten Zwiebelringen und Petersilie mischen.","Mit Olivenöl, Zitronensaft und Pfeffer abschmecken."]},
  {"id":"r_p2b_lc18","name":"Spinat-Ricotta-Rührei-Pfanne mit Kirschtomaten","desc":"Besonders cremiges Abend-Rührei mit Ricotta und frischem Blattspinat.","type":"veggie","category":"all","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Abendessen","cals":365,"prot":26,"carbs":9,"fat":24,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.3,"satFat":5.0,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hühnereier","amount":3,"unit":"Stück","department":"Kühlregal"},{"name":"Ricotta","amount":45,"unit":"g","department":"Milchprodukte"},{"name":"Blattspinat","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Spinat und halbierte Tomaten in der Pfanne kurz dünsten.","Verquirlte Eier zugeben, Ricotta klecksweise unterheben und stocken lassen."]},
  {"id":"r_p2b_lc19","name":"Putengeschnetzeltes in Champignon-Kräuter-Sauce mit Brokkoli","desc":"Sättigendes Pfannengericht mit cremiger Frischkäse-Sauce und gedämpftem Brokkoli.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Mittagessen","cals":360,"prot":43,"carbs":15,"fat":13,"gluten":false,"lactose":true,"fiber":3.5,"sugar":2.1,"satFat":6.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Puten-Geschnetzeltes","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Champignons","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Brokkoli","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Frischkäse Light","amount":35,"unit":"g","department":"Milchprodukte"}],"steps":["Putenstreifen und Champignons anbraten, mit 80 ml Brühe und Frischkäse Light zu einer Sauce verrühren.","Zusammen mit gegartem Brokkoli servieren."]},
  {"id":"r_p2b_lc20","name":"Tempeh-Gemüse-Pfanne mit Pak Choi & Jasminreis (Klein)","desc":"Knackige Asia-Bowl mit fermentiertem Tempeh, Pak Choi und einer leichten Reisportion.","type":"veggie","category":"kampfsport","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Mittagessen","cals":390,"prot":26,"carbs":37,"fat":14,"gluten":false,"lactose":false,"fiber":1.0,"sugar":5.2,"satFat":2.9,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Tempeh (gewürfelt)","amount":120,"unit":"g","department":"Kühlregal"},{"name":"Pak Choi","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Basmatireis (gekocht)","amount":100,"unit":"g","department":"Getreide"},{"name":"Sojasauce (glutenfrei/Tamari)","amount":12,"unit":"ml","department":"Vorrat"},{"name":"Sesamöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Tempehwürfel in Sesamöl knusprig braten, geschnittenen Pak Choi kurz mitgaren und mit Tamari würzen.","Mit gekochtem Basmatireis anrichten."]},
  {"id":"r_p2b_lc21","name":"Garnelen-Knoblauch-Pfanne auf Rucola & Avocado","desc":"Leichtes Low-Carb-Abendessen mit gebratenen Garnelen, Rucola und frischer Avocado.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Teller"],"mealCategory":"Abendessen","cals":340,"prot":34,"carbs":9,"fat":18,"gluten":false,"lactose":false,"fiber":3.2,"sugar":1.3,"satFat":3.8,"salt":1.65,"iron":1.2,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Garnelen (geschält)","amount":160,"unit":"g","department":"Fisch"},{"name":"Rucola","amount":70,"unit":"g","department":"Obst & Gemüse"},{"name":"Avocado","amount":55,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Garnelen mit Knoblauch und Chili in Olivenöl 3 Minuten braten.","Auf Rucola und Avocadospalten anrichten und mit Zitrone beträufeln."]},
  {"id":"r_p2b_lc22","name":"Kohlrabi-Kartoffel-Eintopf mit Hähnchenwürfeln","desc":"Leichte Hausmannskost unter 370 kcal – mild, würzig und familientauglich.","type":"classic","category":"familie","prep":"topf","tools":["Topf","Messer"],"mealCategory":"Mittagessen","cals":365,"prot":36,"carbs":33,"fat":9,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.6,"satFat":1.9,"salt":0.85,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Hähnchenbrustfilet (gewürfelt)","amount":140,"unit":"g","department":"Fleisch & Wurst"},{"name":"Kohlrabi (gewürfelt)","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Kartoffeln (gewürfelt)","amount":150,"unit":"g","department":"Obst & Gemüse"},{"name":"Rapsöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Hähnchenwürfel in Rapsöl kurz anbraten, Kohlrabi- und Kartoffelwürfel mit 400 ml Gemüsebrühe zugeben.","15 Minuten weich köcheln und mit frischer Petersilie abschmecken."]},
  {"id":"r_p2b_lc23","name":"Edamame-Mango-Salat mit Räuchertofu & Limette","desc":"Fruchtig-herzhafter Protein-Salat ohne Kochen – glutenfrei und laktosefrei.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Messer"],"mealCategory":"Abendessen","cals":375,"prot":27,"carbs":30,"fat":15,"gluten":false,"lactose":false,"fiber":9.0,"sugar":12.6,"satFat":3.1,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Edamame (geschält, gegart)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Räuchertofu (gewürfelt)","amount":100,"unit":"g","department":"Kühlregal"},{"name":"Mango (gewürfelt)","amount":85,"unit":"g","department":"Obst & Gemüse"},{"name":"Salatgurke","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Sesamöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Edamame, Räuchertofu, Mango und Gurkenwürfel mit Limettensaft, Tamari und Sesamöl mischen."]},
  {"id":"r_p2b_lc24","name":"Ofen-Aubergine mit Hüttenkäse-Tomaten-Kruste","desc":"Kalorienarmes Ofengemüse mit würzigem Tomaten-Hüttenkäse-Topping.","type":"veggie","category":"all","prep":"ofen","tools":["Backofen","Backblech"],"mealCategory":"Abendessen","cals":315,"prot":25,"carbs":21,"fat":13,"gluten":false,"lactose":true,"fiber":3.5,"sugar":2.9,"satFat":6.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Aubergine (halbiert)","amount":240,"unit":"g","department":"Obst & Gemüse"},{"name":"Körniger Frischkäse Light","amount":140,"unit":"g","department":"Milchprodukte"},{"name":"Passierte Tomaten","amount":80,"unit":"g","department":"Vorrat"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Auberginenhälften rautenförmig einritzen, mit Olivenöl bestreichen und 18 Minuten bei 200 °C vorbacken.","Tomaten und Hüttenkäse darauf verteilen und weitere 8 Minuten überbacken."]},
  {"id":"r_p2b_lc25","name":"Forellenfilet auf Rote-Bete-Apfel-Salat","desc":"Schneller Kalt-Teller mit geräucherter Forelle, Rote Bete und knackigem Apfel.","type":"classic","category":"all","prep":"nocook","tools":["Schüssel","Reibe"],"mealCategory":"Abendessen","cals":355,"prot":33,"carbs":24,"fat":13,"gluten":false,"lactose":false,"fiber":3.2,"sugar":10.1,"satFat":2.7,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Forellenfilet (geräuchert)","amount":130,"unit":"g","department":"Fisch"},{"name":"Rote Bete (vorgegart)","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Apfel","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Meerrettich frisch","amount":10,"unit":"g","department":"Obst & Gemüse"}],"steps":["Rote Bete und Apfel würfeln, mit Meerrettich, Zitronensaft und etwas Öl marinieren und mit Forellenfilet anrichten."]},
  {"id":"r_p2b_lc26","name":"Hähnchen-Curry mit Blumenkohlreis & Zuckerschoten","desc":"Cremiges Thai-inspiriertes Curry unter 370 kcal – glutenfrei und laktosefrei.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Mittagessen","cals":365,"prot":41,"carbs":18,"fat":13,"gluten":false,"lactose":false,"fiber":5.7,"sugar":5.0,"satFat":6.2,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"TK-Blumenkohlreis","amount":200,"unit":"g","department":"Obst & Gemüse"},{"name":"Zuckerschoten","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Kokosmilch Light","amount":70,"unit":"ml","department":"Vorrat"}],"steps":["Hähnchenstreifen mit Currypaste anbraten, Zuckerschoten und Kokosmilch Light zugeben und 5 Minuten köcheln.","Mit angebratenem Blumenkohlreis servieren."]},
  {"id":"r_p2b_lc27","name":"Weiße-Bohnen-Tomaten-Pfanne mit Spiegelei","desc":"Deftige One-Pan-Mahlzeit aus Cannellini-Bohnen, geschmorten Tomaten und Spiegelei.","type":"veggie","category":"rustikal","prep":"pfanne","tools":["Pfanne","Deckel"],"mealCategory":"Abendessen","cals":385,"prot":23,"carbs":36,"fat":15,"gluten":false,"lactose":false,"fiber":9.0,"sugar":5.0,"satFat":3.1,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Weiße Bohnen / Cannellini (Dose)","amount":170,"unit":"g","department":"Hülsenfrüchte"},{"name":"Kirschtomaten","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Tomaten und weiße Bohnen mit Knoblauch und Rosmarin in Olivenöl 5 Minuten schmoren.","Zwei Eier darauf schlagen und zugedeckt stocken lassen."]},
  {"id":"r_p2b_lc28","name":"Seitan-Geschnetzeltes mit Paprika-Zucchini-Gemüse","desc":"Extrem eiweißreiches veganes Pfannengericht unter 360 kcal.","type":"veggie","category":"kampfsport","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Mittagessen","cals":355,"prot":42,"carbs":22,"fat":10,"gluten":true,"lactose":false,"fiber":3.5,"sugar":3.1,"satFat":2.1,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Seitan (gewürfelt)","amount":140,"unit":"g","department":"Kühlregal"},{"name":"Paprika rot","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Zucchini","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Seitanstücke in Olivenöl scharf anbraten.","Paprika und Zucchini zugeben, 6 Minuten bissfest braten und kräftig würzen."]},
  {"id":"r_p2b_lc29","name":"Lachsfilet (klein) auf gedünstetem Fenchel & Tomaten","desc":"Hochwertige Omega-3-Mahlzeit mit zartem Lachs und leichtem Fenchelgemüse.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Deckel"],"mealCategory":"Abendessen","cals":390,"prot":31,"carbs":13,"fat":23,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.8,"satFat":4.8,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Wildlachs / Pazifischer Lachs","amount":140,"unit":"g","department":"Fisch"},{"name":"Fenchelknolle","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Fenchel in feine Streifen schneiden und mit Tomaten und 4 EL Wasser 6 Minuten dünsten.","Lachsfilet darauflegen und zugedeckt 6 Minuten glasig garen."]},
  {"id":"r_p2b_lc30","name":"Linsen-Gemüse-Eintopf mit Karotten & Sellerie (Vegan)","desc":"Klassischer, fettarmer Linseneintopf mit viel Gemüse – glutenfrei und laktosefrei.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Messer"],"mealCategory":"Mittagessen","cals":360,"prot":21,"carbs":52,"fat":6,"gluten":false,"lactose":false,"fiber":9.0,"sugar":7.3,"satFat":1.3,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Grüne / Braune Linsen (gekocht/Dose)","amount":190,"unit":"g","department":"Hülsenfrüchte"},{"name":"Karotten / Möhren","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Staudensellerie","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Passierte Tomaten","amount":100,"unit":"g","department":"Vorrat"}],"steps":["Möhren und Sellerie würfeln, mit passierten Tomaten, Linsen und 250 ml Gemüsebrühe 12 Minuten köcheln.","Mit einem Spritzer Apfelessig und Majoran abschmecken."]},
  {"id":"r_p2b_lc31","name":"Puten-Caesar-Salad mit Joghurt-Dressing & Parmesan","desc":"Leichte Fitness-Version des Caesar Salads ohne schwere Mayonnaise.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Abendessen","cals":375,"prot":41,"carbs":12,"fat":17,"gluten":false,"lactose":true,"fiber":3.5,"sugar":3.4,"satFat":8.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Putenbrustfilet","amount":150,"unit":"g","department":"Fleisch & Wurst"},{"name":"Romanasalat","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Griechischer Joghurt Light (2%)","amount":50,"unit":"g","department":"Milchprodukte"},{"name":"Parmesan gerieben","amount":18,"unit":"g","department":"Milchprodukte"}],"steps":["Putenbrust braten und in Streifen schneiden.","Joghurt mit Parmesan, Zitrone, Senf und Knoblauch verrühren und unter den Salat heben."]},
  {"id":"r_p2b_lc32","name":"Brokkoli-Kichererbsen-Bowl mit Tahini-Zitronen-Dressing","desc":"Kalzium- und eisenreiche Pflanzen-Bowl unter 390 kcal – glutenfrei & laktosefrei.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Mittagessen","cals":385,"prot":19,"carbs":43,"fat":14,"gluten":false,"lactose":false,"fiber":9.0,"sugar":6.0,"satFat":2.9,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Brokkoli","amount":220,"unit":"g","department":"Obst & Gemüse"},{"name":"Kichererbsen (Dose, abgetropft)","amount":130,"unit":"g","department":"Hülsenfrüchte"},{"name":"Tahini / Sesammus","amount":14,"unit":"g","department":"Aufstriche"},{"name":"Zitronensaft","amount":12,"unit":"g","department":"Obst & Gemüse"}],"steps":["Brokkoli 5 Minuten bissfest dämpfen, mit Kichererbsen in eine Schüssel geben.","Tahini mit Zitronensaft, warmem Wasser und Kreuzkümmel glattrühren und darüberträufeln."]},
  {"id":"r_p2b_lc33","name":"Kalbsschnitzel natur mit Rahmchampignons & grünen Bohnen","desc":"Feines, mageres Kalbsschnitzel mit leichter Frischkäse-Pilzsauce und Buschbohnen.","type":"classic","category":"rustikal","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Mittagessen","cals":370,"prot":41,"carbs":14,"fat":15,"gluten":false,"lactose":true,"fiber":9.0,"sugar":2.0,"satFat":7.2,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Kalbsschnitzel (natur)","amount":150,"unit":"g","department":"Fleisch & Wurst"},{"name":"Champignons","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Grüne Bohnen","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Kochsahne fettarm (7%)","amount":45,"unit":"ml","department":"Milchprodukte"}],"steps":["Kalbsschnitzel kurz braten und warmstellen; Champignons anbraten und mit 7%-Kochsahne ablöschen.","Zusammen mit gegarten grünen Bohnen servieren."]},
  {"id":"r_p2b_lc34","name":"Tofu-Shakshuka mit Paprika, Spinat & Kichererbsen","desc":"Rein pflanzliche Pfannen-Shakshuka – wärmend, würzig und unter 370 kcal.","type":"veggie","category":"all","prep":"pfanne","tools":["Pfanne","Kochlöffel"],"mealCategory":"Abendessen","cals":365,"prot":26,"carbs":28,"fat":15,"gluten":false,"lactose":false,"fiber":9.0,"sugar":3.9,"satFat":3.1,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Naturtofu (zerbröselt)","amount":140,"unit":"g","department":"Kühlregal"},{"name":"Gehackte Tomaten (Dose)","amount":200,"unit":"g","department":"Vorrat"},{"name":"Kichererbsen (Dose, abgetropft)","amount":70,"unit":"g","department":"Hülsenfrüchte"},{"name":"Blattspinat","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Tofu in Olivenöl anbraten, gehackte Tomaten, Kichererbsen und Kreuzkümmel zugeben und 6 Minuten köcheln.","Spinat unterheben und kurz zusammenfallen lassen."]},
  {"id":"r_p2b_lc35","name":"Zanderfilet auf Gurken-Dill-Gemüse mit Salzkartoffeln","desc":"Norddeutscher Klassiker mit zartem Zander und geschmorter Salatgurke.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Topf"],"mealCategory":"Mittagessen","cals":355,"prot":36,"carbs":33,"fat":7,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.6,"satFat":1.5,"salt":0.85,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Zanderfilet","amount":170,"unit":"g","department":"Fisch"},{"name":"Kartoffeln (geschält)","amount":160,"unit":"g","department":"Obst & Gemüse"},{"name":"Salatgurke (entkernt, in Halbmonden)","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Rapsöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Kartoffeln kochen; Gurkenstücke mit Dill und etwas Brühe 5 Minuten glasig dünsten.","Zanderfilet auf der Hautseite knusprig braten und anrichten."]},
  {"id":"r_p2b_lc36","name":"Zucchini-Tatar-Pfanne mit Kräuterquark","desc":"Schnelle 10-Minuten-Pfanne mit extrem magerem Rindertatar, Zucchini und Kräuterquark.","type":"classic","category":"athlet","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Abendessen","cals":350,"prot":42,"carbs":13,"fat":13,"gluten":false,"lactose":true,"fiber":3.5,"sugar":3.6,"satFat":2.7,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Rindertatar (3% Fett)","amount":150,"unit":"g","department":"Fleisch & Wurst"},{"name":"Zucchini","amount":220,"unit":"g","department":"Obst & Gemüse"},{"name":"Magerquark","amount":80,"unit":"g","department":"Milchprodukte"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Rindertatar und Zucchiniwürfel in Olivenöl krümelig und bissfest braten.","Mit frischem Kräuterquark toppen."]},
  {"id":"r_p2b_lc37","name":"Asiatische Edamame-Glasnudel-Bowl mit Garnelen","desc":"Leichte Asia-Bowl mit Glasnudeln, Edamame, Garnelen und Limetten-Soja-Dressing.","type":"classic","category":"kampfsport","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Mittagessen","cals":385,"prot":34,"carbs":42,"fat":8,"gluten":false,"lactose":false,"fiber":9.0,"sugar":5.9,"satFat":1.7,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Garnelen (geschält)","amount":130,"unit":"g","department":"Fisch"},{"name":"Glasnudeln (Trockengewicht)","amount":35,"unit":"g","department":"Getreide"},{"name":"Edamame (geschält)","amount":80,"unit":"g","department":"Obst & Gemüse"},{"name":"Salatgurke","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Sesamöl","amount":4,"unit":"g","department":"Öle"}],"steps":["Glasnudeln mit heißem Wasser übergießen; Garnelen und Edamame kurz garen.","Alles mit Gurkenstreifen, Limettensaft, Tamari und Sesamöl mischen."]},
  {"id":"r_p2b_lc38","name":"Gebackener Hokkaido-Kürbis mit Hüttenkäse & Kürbiskernen","desc":"Herbstliches Ofengericht mit süßlichem Hokkaido, cremigem Hüttenkäse und Crunch.","type":"veggie","category":"all","prep":"ofen","tools":["Backofen","Backblech"],"mealCategory":"Abendessen","cals":355,"prot":24,"carbs":34,"fat":12,"gluten":false,"lactose":true,"fiber":5.7,"sugar":4.8,"satFat":5.8,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Hokkaido-Kürbis (in Spalten)","amount":250,"unit":"g","department":"Obst & Gemüse"},{"name":"Körniger Frischkäse Light","amount":140,"unit":"g","department":"Milchprodukte"},{"name":"Kürbiskerne","amount":12,"unit":"g","department":"Nüsse & Samen"},{"name":"Olivenöl","amount":4,"unit":"g","department":"Öle"}],"steps":["Kürbisspalten mit Olivenöl und Rosmarin 22 Minuten bei 200 °C backen.","Mit körnigem Frischkäse und gerösteten Kürbiskernen toppen."]},
  {"id":"r_p2b_lc39","name":"Hähnchen-Spieße mit Tzatziki-Quark & Tomatensalat","desc":"Griechisch gewürzte Hähnchenspieße mit leichtem Magerquark-Tzatziki.","type":"classic","category":"familie","prep":"pfanne","tools":["Pfanne","Schüssel"],"mealCategory":"Abendessen","cals":360,"prot":42,"carbs":13,"fat":14,"gluten":false,"lactose":true,"fiber":3.5,"sugar":3.6,"satFat":2.9,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Magerquark","amount":90,"unit":"g","department":"Milchprodukte"},{"name":"Salatgurke","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Tomaten","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Hähnchenwürfel mit Oregano und Knoblauch in Olivenöl braten.","Quark mit geraspelter Gurke zu Tzatziki rühren und mit Tomatensalat servieren."]},
  {"id":"r_p2b_lc40","name":"Spitzkohl-Pfanne mit Sojahack & Kümmel (Vegan)","desc":"Deftige, kalorienarme Kohlpfanne auf pflanzlicher Basis – glutenfrei & laktosefrei.","type":"veggie","category":"rustikal","prep":"pfanne","tools":["Pfanne","Messer"],"mealCategory":"Abendessen","cals":345,"prot":29,"carbs":25,"fat":13,"gluten":false,"lactose":false,"fiber":9.0,"sugar":3.5,"satFat":2.7,"salt":0.85,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Veganes Hack (Soja/Erbse)","amount":140,"unit":"g","department":"Kühlregal"},{"name":"Spitzkohl (in Streifen)","amount":240,"unit":"g","department":"Obst & Gemüse"},{"name":"Zwiebel","amount":50,"unit":"g","department":"Obst & Gemüse"},{"name":"Rapsöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Veganes Hack und Zwiebel in Rapsöl anbraten.","Spitzkohlstreifen und Kümmel zugeben, 8 Minuten schmoren und würzen."]},
  {"id":"r_p2b_lc41","name":"Tomaten-Mozzarella-Light-Auflauf mit Zucchini","desc":"Leichter Gemüse-Gratin mit schmelzendem Mozzarella Light und frischem Basilikum.","type":"veggie","category":"all","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Abendessen","cals":340,"prot":29,"carbs":14,"fat":18,"gluten":false,"lactose":true,"fiber":3.5,"sugar":2.0,"satFat":8.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Zucchini (in Scheiben)","amount":220,"unit":"g","department":"Obst & Gemüse"},{"name":"Tomaten (in Scheiben)","amount":180,"unit":"g","department":"Obst & Gemüse"},{"name":"Mozzarella Light","amount":110,"unit":"g","department":"Milchprodukte"},{"name":"Olivenöl","amount":4,"unit":"g","department":"Öle"}],"steps":["Zucchini- und Tomatenscheiben fächerförmig in eine Form schichten, würzen und Mozzarella Light auflegen.","Bei 200 °C 18 Minuten überbacken und mit Basilikum garnieren."]},
  {"id":"r_p2b_lc42","name":"Seelachs-Tomaten-Pfanne mit Oliven & Kapern","desc":"Mediterraner Fischtopf in 12 Minuten – leicht, aromatisch und laktosefrei.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Deckel"],"mealCategory":"Abendessen","cals":335,"prot":36,"carbs":12,"fat":15,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.7,"satFat":3.1,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Alaska-Seelachsfilet","amount":180,"unit":"g","department":"Fisch"},{"name":"Gehackte Tomaten (Dose)","amount":180,"unit":"g","department":"Vorrat"},{"name":"Oliven (entsteint)","amount":25,"unit":"g","department":"Obst & Gemüse"},{"name":"Kapern","amount":8,"unit":"g","department":"Vorrat"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Tomaten, Oliven und Kapern in Olivenöl 5 Minuten einköcheln.","Seelachsfilet einlegen und zugedeckt 7 Minuten sanft gar ziehen lassen."]},
  {"id":"r_p2b_lc43","name":"Soja-Skyr-Kräuter-Kartoffeln mit Leinöl (Vegan)","desc":"Klassische Pellkartoffeln mit pflanzlichem Kräuter-Skyr und Omega-3-Leinöl.","type":"veggie","category":"all","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Mittagessen","cals":385,"prot":18,"carbs":49,"fat":12,"gluten":false,"lactose":false,"fiber":1.0,"sugar":13.7,"satFat":2.5,"salt":0.85,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Kartoffeln (als Pellkartoffeln)","amount":280,"unit":"g","department":"Obst & Gemüse"},{"name":"Soja-Skyr ungesüßt","amount":180,"unit":"g","department":"Milchprodukte"},{"name":"Leinöl","amount":8,"unit":"g","department":"Öle"},{"name":"Schnittlauch & Petersilie","amount":12,"unit":"g","department":"Obst & Gemüse"}],"steps":["Kartoffeln gar kochen; Soja-Skyr mit Kräutern, Salz, Pfeffer und Leinöl glattrühren und dazugeben."]},
  {"id":"r_p2b_lc44","name":"Hähnchen-Brokkoli-Gratin mit Frischkäse-Kruste","desc":"Cremiger Low-Carb-Auflauf ohne Sahne – ideal für ein leichtes Abendessen.","type":"classic","category":"familie","prep":"ofen","tools":["Backofen","Auflaufform"],"mealCategory":"Abendessen","cals":370,"prot":43,"carbs":13,"fat":15,"gluten":false,"lactose":true,"fiber":3.5,"sugar":1.8,"satFat":7.2,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Hähnchenbrustfilet (gewürfelt)","amount":160,"unit":"g","department":"Fleisch & Wurst"},{"name":"Brokkoli","amount":200,"unit":"g","department":"Obst & Gemüse"},{"name":"Frischkäse Light","amount":45,"unit":"g","department":"Milchprodukte"},{"name":"Reibekäse Light","amount":25,"unit":"g","department":"Milchprodukte"}],"steps":["Brokkoliröschen und gewürfelte Hähnchenbrust in eine Form geben, mit verrührtem Frischkäse Light begießen.","Mit Reibekäse Light bestreuen und 22 Minuten bei 190 °C backen."]},
  {"id":"r_p2b_lc45","name":"Räucherlachs-Spinat-Omelett (Low-Cal)","desc":"Schnelles 6-Minuten-Abendessen mit viel Protein und Omega-3-Fettsäuren.","type":"classic","category":"all","prep":"pfanne","tools":["Pfanne","Pfannenwender"],"mealCategory":"Abendessen","cals":355,"prot":31,"carbs":5,"fat":23,"gluten":false,"lactose":false,"fiber":3.5,"sugar":1.0,"satFat":4.8,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":1.4,"ingredients":[{"name":"Hühnereier","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Eiklar (flüssig)","amount":60,"unit":"g","department":"Milchprodukte"},{"name":"Räucherlachs","amount":65,"unit":"g","department":"Fisch"},{"name":"Blattspinat","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Spinat kurz dünsten, verquirlte Eier mit Eiklar darübergießen und stocken lassen.","Mit Räucherlachs belegen, zusammenklappen und mit Dill servieren."]},
  {"id":"r_p2b_nc01","name":"Schwarzbrot-Platte mit Hüttenkäse, Kochschinken & Gewürzgurken","desc":"Herzhaftes deutsches Abendbrot in 3 Minuten mit viel Eiweiß und knackigen Beilagen.","type":"classic","category":"rustikal","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":445,"prot":36,"carbs":46,"fat":11,"gluten":true,"lactose":true,"fiber":7.7,"sugar":6.4,"satFat":5.3,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Vollkornbrot / Roggenbrot","amount":120,"unit":"g","department":"Brot & Backwaren"},{"name":"Körniger Frischkäse Light","amount":120,"unit":"g","department":"Milchprodukte"},{"name":"Kochschinken mager","amount":80,"unit":"g","department":"Fleisch & Wurst"},{"name":"Gewürzgurken","amount":60,"unit":"g","department":"Obst & Gemüse"}],"steps":["Vollkornbrot mit körnigem Frischkäse bestreichen, mit Kochschinken belegen und mit Gewürzgurken servieren."]},
  {"id":"r_p2b_nc02","name":"Mediterraner Kichererbsen-Feta-Brotzeit-Teller (No-Cook)","desc":"Kalte Feierabend-Bowl aus Dose und Kühlschrank – komplett glutenfrei und ohne Herd.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Sieb"],"mealCategory":"Abendessen","cals":440,"prot":24,"carbs":41,"fat":18,"gluten":false,"lactose":true,"fiber":9.0,"sugar":5.7,"satFat":8.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Kichererbsen (Dose, abgetropft)","amount":170,"unit":"g","department":"Hülsenfrüchte"},{"name":"Feta Light","amount":75,"unit":"g","department":"Milchprodukte"},{"name":"Kirschtomaten","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Salatgurke","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":8,"unit":"g","department":"Öle"}],"steps":["Kichererbsen abspülen und mit gewürfeltem Feta Light, Tomaten, Gurke, Olivenöl und Oregano mischen."]},
  {"id":"r_p2b_nc03","name":"Räucherlachs-Avocado-Wrap mit Frischkäse (5 Minuten)","desc":"Kalter Feierabend-Wrap ohne Kochen – ideal nach der Spätschicht.","type":"classic","category":"schicht","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":465,"prot":29,"carbs":36,"fat":22,"gluten":true,"lactose":true,"fiber":7.4,"sugar":5.0,"satFat":10.6,"salt":1.65,"iron":1.2,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Vollkorn-Tortilla Wrap","amount":62,"unit":"g","department":"Brot & Backwaren"},{"name":"Räucherlachs","amount":85,"unit":"g","department":"Fisch"},{"name":"Frischkäse Light","amount":40,"unit":"g","department":"Milchprodukte"},{"name":"Avocado","amount":45,"unit":"g","department":"Obst & Gemüse"},{"name":"Rucola","amount":30,"unit":"g","department":"Obst & Gemüse"}],"steps":["Wrap mit Frischkäse bestreichen, mit Räucherlachs, Avocadoscheiben und Rucola belegen und fest aufrollen."]},
  {"id":"r_p2b_nc04","name":"Harzer-Käse-Brotzeit mit Landbrot, Zwiebel & Senf","desc":"Traditioneller Protein-Klassiker mit über 40 g Eiweiß und kaum Fett.","type":"veggie","category":"rustikal","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":415,"prot":42,"carbs":46,"fat":5,"gluten":true,"lactose":true,"fiber":1.0,"sugar":6.4,"satFat":2.4,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Mischbrot / Bauernbrot","amount":110,"unit":"g","department":"Brot & Backwaren"},{"name":"Harzer Käse","amount":110,"unit":"g","department":"Milchprodukte"},{"name":"Rote Zwiebel (in Ringen)","amount":40,"unit":"g","department":"Obst & Gemüse"},{"name":"Senf mittelscharf","amount":15,"unit":"g","department":"Vorrat"}],"steps":["Bauernbrot mit Senf bestreichen, Harzer Käse in Scheiben auflegen und mit roten Zwiebelringen garnieren."]},
  {"id":"r_p2b_nc05","name":"Vegane Räuchertofu-Hummus-Stulle mit Sprossen","desc":"Kräftiges pflanzliches Abendbrot ohne Kochen – laktosefrei und ballaststoffreich.","type":"veggie","category":"schicht","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":455,"prot":25,"carbs":48,"fat":17,"gluten":true,"lactose":false,"fiber":13.2,"sugar":6.7,"satFat":3.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Roggenvollkornbrot","amount":115,"unit":"g","department":"Brot & Backwaren"},{"name":"Hummus","amount":55,"unit":"g","department":"Aufstriche"},{"name":"Räuchertofu (in Scheiben)","amount":90,"unit":"g","department":"Kühlregal"},{"name":"Tomate","amount":90,"unit":"g","department":"Obst & Gemüse"}],"steps":["Vollkornbrot großzügig mit Hummus bestreichen und mit dünnen Räuchertofu- sowie Tomatenscheiben belegen."]},
  {"id":"r_p2b_nc06","name":"Thunfisch-Mais-Wrap mit Kräuterquark (No-Cook)","desc":"Schnelle Mittagspausen-Rolle ohne Aufwärmen – in 4 Minuten zusammengerollt.","type":"classic","category":"schicht","prep":"nocook","tools":["Schüssel","Teller"],"mealCategory":"Mittagessen","cals":450,"prot":39,"carbs":44,"fat":12,"gluten":true,"lactose":true,"fiber":7.7,"sugar":12.3,"satFat":2.5,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Vollkorn-Tortilla Wrap","amount":62,"unit":"g","department":"Brot & Backwaren"},{"name":"Thunfisch im eigenen Saft","amount":110,"unit":"g","department":"Fisch"},{"name":"Magerquark","amount":70,"unit":"g","department":"Milchprodukte"},{"name":"Gemüsemais (Dose)","amount":50,"unit":"g","department":"Vorrat"},{"name":"Eisbergsalat","amount":40,"unit":"g","department":"Obst & Gemüse"}],"steps":["Thunfisch mit Magerquark, Mais und Kräutern verrühren, auf den Wrap streichen, Salat auflegen und einrollen."]},
  {"id":"r_p2b_nc07","name":"Bresaola-Mozzarella-Light-Ciabatta mit Rucola","desc":"Italienisches Abendbrot-Sandwich mit magerem Rinderschinken und Mozzarella Light.","type":"classic","category":"all","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":460,"prot":38,"carbs":43,"fat":14,"gluten":true,"lactose":true,"fiber":1.0,"sugar":6.0,"satFat":6.7,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Ciabatta-Brötchen","amount":85,"unit":"g","department":"Brot & Backwaren"},{"name":"Rinderschinken / Bresaola","amount":70,"unit":"g","department":"Fleisch & Wurst"},{"name":"Mozzarella Light","amount":75,"unit":"g","department":"Milchprodukte"},{"name":"Rucola","amount":30,"unit":"g","department":"Obst & Gemüse"}],"steps":["Ciabatta aufschneiden, mit Mozzarella-Scheiben, Bresaola und Rucola belegen und mit Balsamico beträufeln."]},
  {"id":"r_p2b_nc08","name":"Kalte Linsen-Räucherforellen-Bowl mit Meerrettich","desc":"Glutenfreies und laktosefreies Kaltgericht in 3 Minuten aus vorgegarten Beluga-Linsen.","type":"classic","category":"all","prep":"nocook","tools":["Schüssel","Sieb"],"mealCategory":"Abendessen","cals":435,"prot":36,"carbs":36,"fat":15,"gluten":false,"lactose":false,"fiber":8.7,"sugar":15.1,"satFat":7.2,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Beluga-Linsen (gekocht/Dose)","amount":170,"unit":"g","department":"Hülsenfrüchte"},{"name":"Forellenfilet (geräuchert)","amount":110,"unit":"g","department":"Fisch"},{"name":"Apfel (gewürfelt)","amount":75,"unit":"g","department":"Obst & Gemüse"},{"name":"Sahnemeerrettich","amount":12,"unit":"g","department":"Aufstriche"}],"steps":["Linsen mit Apfelwürfeln, Zitrone und etwas Öl mischen und mit zerzupfter Räucherforelle sowie Meerrettich anrichten."]},
  {"id":"r_p2b_nc09","name":"Eiweißbrot-Duo mit Putenbrust, Avocado & Spiegelei","desc":"Proteinreiches Abendbrot mit zwei Scheiben Eiweißbrot, Putenbrust und Spiegelei.","type":"classic","category":"athlet","prep":"schnell","tools":["Pfanne","Teller"],"mealCategory":"Abendessen","cals":470,"prot":41,"carbs":16,"fat":26,"gluten":true,"lactose":false,"fiber":3.2,"sugar":2.2,"satFat":5.5,"salt":1.65,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Eiweißbrot","amount":90,"unit":"g","department":"Brot & Backwaren"},{"name":"Putenbrust-Aufschnitt","amount":60,"unit":"g","department":"Fleisch & Wurst"},{"name":"Avocado","amount":45,"unit":"g","department":"Obst & Gemüse"},{"name":"Hühnerei","amount":1,"unit":"Stück","department":"Kühlregal"}],"steps":["Eiweißbrot mit zerdrückter Avocado und Putenbrust belegen und mit einem frisch gebratenen Spiegelei toppen."]},
  {"id":"r_p2b_nc10","name":"Griechische Bohnen-Hirtenkäse-Brotzeit (Glutenfrei)","desc":"Sättigende kalte Bohnen-Schüssel mit Hirtenkäse Light, Oliven und Tomaten.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Sieb"],"mealCategory":"Abendessen","cals":430,"prot":25,"carbs":38,"fat":18,"gluten":false,"lactose":true,"fiber":9.0,"sugar":5.3,"satFat":8.6,"salt":1.65,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Kidneybohnen / Schwarze Bohnen (Dose)","amount":180,"unit":"g","department":"Hülsenfrüchte"},{"name":"Feta Light","amount":75,"unit":"g","department":"Milchprodukte"},{"name":"Tomaten","amount":130,"unit":"g","department":"Obst & Gemüse"},{"name":"Oliven grün","amount":25,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":7,"unit":"g","department":"Öle"}],"steps":["Abgetropfte Bohnen mit Tomatenwürfeln, Feta Light, Oliven, Olivenöl und Oregano vermengen."]},
  {"id":"r_p2b_nc11","name":"Laugenstange mit Kräuterquark, Putenbrust & Paprika","desc":"Unkompliziertes Familien-Abendbrot ohne Herd mit kräftiger Laugenstange.","type":"classic","category":"familie","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":425,"prot":33,"carbs":48,"fat":10,"gluten":true,"lactose":true,"fiber":3.5,"sugar":13.4,"satFat":2.1,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":380,"vitC":42,"o3":0.15,"ingredients":[{"name":"Laugenstange","amount":95,"unit":"g","department":"Brot & Backwaren"},{"name":"Magerquark","amount":110,"unit":"g","department":"Milchprodukte"},{"name":"Putenbrust-Aufschnitt","amount":70,"unit":"g","department":"Fleisch & Wurst"},{"name":"Paprika rot","amount":90,"unit":"g","department":"Obst & Gemüse"}],"steps":["Magerquark mit Kräutern und Salz verrühren, auf die Laugenstange streichen und mit Putenbrust sowie Paprika essen."]},
  {"id":"r_p2b_nc12","name":"Vegane Edamame-Couscous-Box (5 Minuten Quellzeit)","desc":"Perfekt fürs Büro ohne Herd: Couscous einfach mit kochendem Wasser übergießen.","type":"veggie","category":"schicht","prep":"schnell","tools":["Schüssel","Wasserkocher"],"mealCategory":"Mittagessen","cals":455,"prot":24,"carbs":58,"fat":13,"gluten":true,"lactose":false,"fiber":13.2,"sugar":8.1,"satFat":2.7,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Vollkorn-Couscous (Trockengewicht)","amount":65,"unit":"g","department":"Getreide"},{"name":"Edamame (geschält, aufgetaut)","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":8,"unit":"g","department":"Öle"}],"steps":["Couscous mit 110 ml kochender Gemüsebrühe übergießen und 5 Minuten quellen lassen.","Edamame, halbierte Tomaten, Olivenöl und Zitronensaft unterheben."]},
  {"id":"r_p2b_nc13","name":"Hüttenkäse-Radieschen-Kartoffelsalat (Express)","desc":"Leichter Kartoffelsalat ohne Mayo – stattdessen cremig mit körnigem Frischkäse und Joghurt.","type":"veggie","category":"familie","prep":"schnell","tools":["Topf","Schüssel"],"mealCategory":"Abendessen","cals":420,"prot":27,"carbs":46,"fat":13,"gluten":false,"lactose":true,"fiber":1.0,"sugar":6.4,"satFat":6.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Pellkartoffeln (gegart)","amount":260,"unit":"g","department":"Obst & Gemüse"},{"name":"Körniger Frischkäse Light","amount":150,"unit":"g","department":"Milchprodukte"},{"name":"Radieschen","amount":70,"unit":"g","department":"Obst & Gemüse"},{"name":"Rapsöl","amount":6,"unit":"g","department":"Öle"}],"steps":["Gegarte Kartoffeln in Scheiben schneiden und mit körnigem Frischkäse, Radieschen, Schnittlauch, Essig und Rapsöl mischen."]},
  {"id":"r_p2b_nc14","name":"Bresaola-Hüttenkäse-Reiswaffel-Platte (Glutenfrei)","desc":"Knuspriges, glutenfreies und laktosefreies Abendessen mit über 40 g Eiweiß.","type":"classic","category":"athlet","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Abendessen","cals":415,"prot":42,"carbs":34,"fat":11,"gluten":false,"lactose":false,"fiber":3.5,"sugar":4.8,"satFat":5.3,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Reiswaffeln (ungesalzen)","amount":40,"unit":"g","department":"Getreide"},{"name":"Körniger Frischkäse (laktosefrei)","amount":150,"unit":"g","department":"Milchprodukte"},{"name":"Rinderschinken / Bresaola","amount":65,"unit":"g","department":"Fleisch & Wurst"},{"name":"Salatgurke","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Reiswaffeln mit laktosefreiem Hüttenkäse bestreichen, mit Bresaola belegen und Gurkenscheiben dazu essen."]},
  {"id":"r_p2b_nc15","name":"Geflügelsalat-Bowl mit Ananas, Curry & Joghurt","desc":"Fruchtig-würziger Hähnchensalat aus vorgegarten Hähnchenbrust-Streifen – in 4 Minuten fertig.","type":"classic","category":"all","prep":"nocook","tools":["Schüssel","Messer"],"mealCategory":"Abendessen","cals":430,"prot":39,"carbs":32,"fat":15,"gluten":false,"lactose":true,"fiber":2.2,"sugar":13.4,"satFat":3.1,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Hähnchenbrust-Streifen gegart","amount":140,"unit":"g","department":"Fleisch & Wurst"},{"name":"Griechischer Joghurt Light (2%)","amount":90,"unit":"g","department":"Milchprodukte"},{"name":"Ananas (frisch/Dose ungezuckert)","amount":90,"unit":"g","department":"Obst & Gemüse"},{"name":"Walnusskerne","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Joghurt mit Currypulver, Salz und Zitrone verrühren.","Gegarte Hähnchenstreifen, Ananasstücke und Walnüsse unterheben."]},
  {"id":"r_p2b_nc16","name":"Räuchertofu-Avocado-Maiswaffel-Teller (Vegan & GF)","desc":"Schnelles veganes Abendbrot ganz ohne Kochen und ohne Gluten.","type":"veggie","category":"all","prep":"nocook","tools":["Teller","Messer"],"mealCategory":"Abendessen","cals":435,"prot":22,"carbs":36,"fat":22,"gluten":false,"lactose":false,"fiber":6.7,"sugar":5.0,"satFat":4.6,"salt":0.85,"iron":3.6,"ca":270,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Maiswaffeln","amount":40,"unit":"g","department":"Brot & Backwaren"},{"name":"Räuchertofu (in Scheiben)","amount":110,"unit":"g","department":"Kühlregal"},{"name":"Avocado","amount":65,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Maiswaffeln mit zerdrückter Avocado bestreichen, mit Räuchertofu belegen und Tomaten dazu anrichten."]},
  {"id":"r_p2b_nc17","name":"Schinken-Käse-Vollkorn-Sandwich mit Senf & Salat","desc":"Klassisches belegtes Vollkornbrot für die Spätschicht oder schnelle Feierabendküche.","type":"classic","category":"schicht","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":445,"prot":34,"carbs":45,"fat":13,"gluten":true,"lactose":true,"fiber":7.7,"sugar":6.3,"satFat":6.2,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Vollkornbrot","amount":115,"unit":"g","department":"Brot & Backwaren"},{"name":"Kochschinken mager","amount":75,"unit":"g","department":"Fleisch & Wurst"},{"name":"Gouda Light (30% Fett i.Tr.)","amount":35,"unit":"g","department":"Milchprodukte"},{"name":"Salatgurke","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Vollkornbrot dünn mit Senf bestreichen und mit Kochschinken, Gouda Light sowie Gurkenscheiben belegen."]},
  {"id":"r_p2b_nc18","name":"Kichererbsen-Thunfisch-Wrap mit Rucola (No-Cook)","desc":"Sättigender High-Protein-Wrap ohne Milchprodukte und ohne Herd.","type":"classic","category":"athlet","prep":"nocook","tools":["Schüssel","Teller"],"mealCategory":"Mittagessen","cals":465,"prot":38,"carbs":48,"fat":12,"gluten":true,"lactose":false,"fiber":9.7,"sugar":6.7,"satFat":2.5,"salt":1.65,"iron":3.6,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Vollkorn-Tortilla Wrap","amount":62,"unit":"g","department":"Brot & Backwaren"},{"name":"Thunfisch im eigenen Saft","amount":100,"unit":"g","department":"Fisch"},{"name":"Kichererbsen (Dose, abgetropft)","amount":80,"unit":"g","department":"Hülsenfrüchte"},{"name":"Rucola","amount":35,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":5,"unit":"g","department":"Öle"}],"steps":["Thunfisch und leicht zerdrückte Kichererbsen mit Olivenöl, Zitrone und Pfeffer mischen, mit Rucola im Wrap einrollen."]},
  {"id":"r_p2b_nc19","name":"Tomate-Mozzarella-Light-Vollkornbrot mit Basilikum","desc":"Italienische Caprese-Stulle für den schnellen Feierabend.","type":"veggie","category":"familie","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":435,"prot":29,"carbs":44,"fat":15,"gluten":true,"lactose":true,"fiber":7.7,"sugar":6.2,"satFat":7.2,"salt":1.65,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Roggenvollkornbrot","amount":110,"unit":"g","department":"Brot & Backwaren"},{"name":"Mozzarella Light","amount":110,"unit":"g","department":"Milchprodukte"},{"name":"Tomaten","amount":140,"unit":"g","department":"Obst & Gemüse"},{"name":"Olivenöl","amount":4,"unit":"g","department":"Öle"}],"steps":["Vollkornbrot mit Mozzarella Light und Tomatenscheiben belegen, mit Basilikum, Olivenöl und Balsamico würzen."]},
  {"id":"r_p2b_nc20","name":"Quark-Leinöl-Brotzeit mit Laugenbrezel & Radieschen","desc":"Bayerisch-Lausitzer Feierabend-Kombi aus frischer Brezel, Kräuterquark und Leinöl.","type":"veggie","category":"rustikal","prep":"nocook","tools":["Schüssel","Teller"],"mealCategory":"Abendessen","cals":440,"prot":29,"carbs":50,"fat":13,"gluten":true,"lactose":true,"fiber":1.0,"sugar":14.0,"satFat":2.7,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":380,"vitC":8,"o3":1.4,"ingredients":[{"name":"Laugenbrezel (Bäcker)","amount":85,"unit":"g","department":"Brot & Backwaren"},{"name":"Magerquark","amount":160,"unit":"g","department":"Milchprodukte"},{"name":"Leinöl","amount":8,"unit":"g","department":"Öle"},{"name":"Radieschen","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Magerquark mit Leinöl, Schnittlauch, Salz und Pfeffer cremig rühren und mit Brezel sowie Radieschen servieren."]},
  {"id":"r_p2b_nc21","name":"Vegane Linsen-Avocado-Bowl mit Kirschtomaten (No-Cook)","desc":"Rein pflanzliche 3-Minuten-Bowl aus vorgegarten braunen Linsen, Avocado und Limette.","type":"veggie","category":"all","prep":"nocook","tools":["Schüssel","Sieb"],"mealCategory":"Abendessen","cals":425,"prot":20,"carbs":44,"fat":17,"gluten":false,"lactose":false,"fiber":14.4,"sugar":6.2,"satFat":3.6,"salt":0.85,"iron":3.6,"ca":80,"mg":120,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Grüne / Braune Linsen (gekocht/Dose)","amount":190,"unit":"g","department":"Hülsenfrüchte"},{"name":"Avocado","amount":65,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":120,"unit":"g","department":"Obst & Gemüse"},{"name":"Kürbiskerne","amount":10,"unit":"g","department":"Nüsse & Samen"}],"steps":["Abgetropfte Linsen mit gewürfelter Avocado, Kirschtomaten, Limettensaft und Kürbiskernen mischen."]},
  {"id":"r_p2b_nc22","name":"Puten-Hummus-Vollkorn-Pita mit Gurke & Salat","desc":"Schnelle gefüllte Pita-Tasche ohne Kochen und ohne Milchprodukte.","type":"classic","category":"all","prep":"nocook","tools":["Messer","Teller"],"mealCategory":"Abendessen","cals":455,"prot":35,"carbs":51,"fat":12,"gluten":true,"lactose":false,"fiber":9.0,"sugar":7.1,"satFat":2.5,"salt":1.65,"iron":1.2,"ca":80,"mg":45,"k":380,"vitC":8,"o3":0.15,"ingredients":[{"name":"Fladenbrot / Pita-Brot","amount":95,"unit":"g","department":"Brot & Backwaren"},{"name":"Hummus","amount":40,"unit":"g","department":"Aufstriche"},{"name":"Putenbrust-Aufschnitt","amount":85,"unit":"g","department":"Fleisch & Wurst"},{"name":"Salatgurke","amount":80,"unit":"g","department":"Obst & Gemüse"}],"steps":["Pita-Tasche aufschneiden, innen mit Hummus bestreichen und mit Putenbrust sowie Gurkenscheiben füllen."]},
  {"id":"r_p2b_nc23","name":"Eiersalat-Light-Stulle auf Dinkelvollkornbrot","desc":"Cremiger selbstgemachter Eiersalat ohne schwere Mayo – perfekt auf frischem Vollkornbrot.","type":"veggie","category":"familie","prep":"topf","tools":["Topf","Schüssel"],"mealCategory":"Abendessen","cals":445,"prot":28,"carbs":43,"fat":17,"gluten":true,"lactose":true,"fiber":4.2,"sugar":12.0,"satFat":3.6,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":0.15,"ingredients":[{"name":"Dinkelvollkornbrot","amount":105,"unit":"g","department":"Brot & Backwaren"},{"name":"Hühnereier (hartgekocht)","amount":2,"unit":"Stück","department":"Kühlregal"},{"name":"Griechischer Joghurt Light (2%)","amount":55,"unit":"g","department":"Milchprodukte"},{"name":"Senf mittelscharf","amount":8,"unit":"g","department":"Vorrat"}],"steps":["Hartgekochte Eier würfeln, mit Joghurt, Senf, Schnittlauch, Salz und Pfeffer mischen und auf das Brot geben."]},
  {"id":"r_p2b_nc24","name":"Räucherlachs-Hüttenkäse-Kartoffel-Teller (Express)","desc":"Schnelles, glutenfreies und laktosefreies Abendessen mit Pellkartoffeln und Räucherlachs.","type":"classic","category":"athlet","prep":"schnell","tools":["Topf","Teller"],"mealCategory":"Abendessen","cals":435,"prot":36,"carbs":42,"fat":13,"gluten":false,"lactose":false,"fiber":1.0,"sugar":5.9,"satFat":6.2,"salt":1.65,"iron":3.6,"ca":270,"mg":45,"k":720,"vitC":8,"o3":1.4,"ingredients":[{"name":"Pellkartoffeln (gegart)","amount":230,"unit":"g","department":"Obst & Gemüse"},{"name":"Räucherlachs","amount":80,"unit":"g","department":"Fisch"},{"name":"Körniger Frischkäse (laktosefrei)","amount":120,"unit":"g","department":"Milchprodukte"}],"steps":["Warme oder kalte Pellkartoffeln mit laktosefreiem Hüttenkäse, Räucherlachs und frischem Dill anrichten."]},
  {"id":"r_p2b_nc25","name":"Soja-Skyr-Tzatziki-Teller mit Falafel & Rohkost (5 Min.)","desc":"Schnelle pflanzliche Abendplatte mit knusprigen Ofen-Falafeln und frischem Soja-Tzatziki.","type":"veggie","category":"kampfsport","prep":"schnell","tools":["Backofen","Schüssel"],"mealCategory":"Abendessen","cals":465,"prot":22,"carbs":46,"fat":20,"gluten":false,"lactose":false,"fiber":3.5,"sugar":12.9,"satFat":4.2,"salt":0.85,"iron":1.2,"ca":270,"mg":45,"k":720,"vitC":42,"o3":0.15,"ingredients":[{"name":"Falafel-Bällchen","amount":130,"unit":"g","department":"Hülsenfrüchte"},{"name":"Soja-Skyr ungesüßt","amount":140,"unit":"g","department":"Milchprodukte"},{"name":"Salatgurke","amount":110,"unit":"g","department":"Obst & Gemüse"},{"name":"Kirschtomaten","amount":100,"unit":"g","department":"Obst & Gemüse"}],"steps":["Falafel-Bällchen im Airfryer oder Ofen kurz erhitzen; Soja-Skyr mit geraspelter Gurke und Knoblauch verrühren und servieren."]}
];

window.rezeptePaket2BV40 = rezeptePaket2BV40;
if (typeof recipeDB !== 'undefined' && Array.isArray(recipeDB)) {
  recipeDB.push(...rezeptePaket2BV40);
} else if (typeof window !== 'undefined' && Array.isArray(window.recipeDB)) {
  window.recipeDB.push(...rezeptePaket2BV40);
}
