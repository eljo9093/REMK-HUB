// RE:MK Ernährungs-Datenbank
const recipeDB = [
    // Classic Meat (Schwein, Rind, Geflügel)
    { category: "rustikal", mealCategory: "Frühstück", prep: "nocook", type: "classic", name: "Strammer Max (Mager)", desc: "Sauerteigbrot mit magerem Schinken und Spiegeleiern.", gluten: true, lactose: false, cals: 520, prot: 35, carbs: 45, fat: 20, tools: "Pfanne", ingredients: [{ name: "Sauerteigbrot", amount: 120, unit: "g", department: "Bäckerei" }, { name: "Schinken mager", amount: 60, unit: "g", department: "Kühlregal" }, { name: "Eier", amount: 2, unit: "Stück", department: "Kühlregal" }], steps: ["Brot anrösten.", "Schinken belegen, Eier braten und darauflegen."] },
    { category: "schicht", mealCategory: "Mittagessen", prep: "pfanne", type: "classic", name: "Hähnchen-Reis-Prep", desc: "Perfekt zum Aufwärmen.", gluten: false, lactose: false, cals: 620, prot: 50, carbs: 70, fat: 12, tools: "Pfanne, Topf", ingredients: [{ name: "Hähnchenbrust", amount: 200, unit: "g", department: "Fleischtheke" }, { name: "Reis", amount: 80, unit: "g", department: "Vorrat" }, { name: "TK Gemüse", amount: 150, unit: "g", department: "Kühlregal" }], steps: ["Reis kochen.", "Hähnchen und Gemüse anbraten."] },
    { category: "athlet", mealCategory: "Abendessen", prep: "ofen", type: "classic", name: "Rindersteak mit Süßkartoffel", desc: "Power für die Regeneration.", gluten: false, lactose: false, cals: 690, prot: 55, carbs: 65, fat: 18, tools: "Pfanne, Ofen", ingredients: [{ name: "Rindersteak", amount: 200, unit: "g", department: "Fleischtheke" }, { name: "Süßkartoffel", amount: 300, unit: "g", department: "Obst & Gemüse" }, { name: "Olivenöl", amount: 10, unit: "ml", department: "Vorrat" }], steps: ["Süßkartoffeln im Ofen backen.", "Rindersteak scharf in der Pfanne anbraten."] },
    
    // Veggie / Vegan High Protein
    { category: "athlet", mealCategory: "Frühstück", prep: "nocook", type: "veggie", name: "High-Protein Soja-Quark Bowl", desc: "Schneller Start in den Tag.", gluten: false, lactose: false, cals: 450, prot: 35, carbs: 40, fat: 15, tools: "Schüssel", ingredients: [{ name: "Sojaskyr", amount: 300, unit: "g", department: "Kühlregal" }, { name: "Haferflocken", amount: 50, unit: "g", department: "Vorrat" }, { name: "Beeren", amount: 100, unit: "g", department: "Obst & Gemüse" }], steps: ["Skyr in Schüssel geben.", "Haferflocken und Beeren unterheben."] },
    { category: "athlet", mealCategory: "Mittagessen", prep: "pfanne", type: "veggie", name: "Räuchertofu-Edamame Bowl", desc: "Massives pflanzliches Protein.", gluten: false, lactose: false, cals: 580, prot: 45, carbs: 50, fat: 18, tools: "Pfanne", ingredients: [{ name: "Räuchertofu", amount: 200, unit: "g", department: "Kühlregal" }, { name: "Edamame", amount: 100, unit: "g", department: "Kühlregal" }, { name: "Quinoa", amount: 60, unit: "g", department: "Vorrat" }, { name: "Sojasoße", amount: 1, unit: "EL", department: "Vorrat" }], steps: ["Quinoa kochen.", "Tofu knusprig braten.", "Mit Edamame und Sojasoße anrichten."] },
    { category: "familie", mealCategory: "Abendessen", prep: "pfanne", type: "veggie", name: "Linsen-Bolognese", desc: "Pflanzlicher Klassiker, reich an Ballaststoffen.", gluten: true, lactose: false, cals: 600, prot: 30, carbs: 85, fat: 10, tools: "Topf", ingredients: [{ name: "Rote Linsen", amount: 100, unit: "g", department: "Vorrat" }, { name: "Vollkornnudeln", amount: 100, unit: "g", department: "Vorrat" }, { name: "Passierte Tomaten", amount: 200, unit: "ml", department: "Vorrat" }], steps: ["Linsen in Tomatensoße weichkochen.", "Nudeln separat kochen."] },
    
    // Snacks
    { category: "kampfsport", mealCategory: "Snack", prep: "nocook", type: "classic", name: "Reiswaffeln mit Erdnussbutter & Banane", desc: "Schnelle Pre-Workout Energie.", gluten: false, lactose: false, cals: 300, prot: 8, carbs: 45, fat: 10, tools: "Teller", ingredients: [{ name: "Reiswaffeln", amount: 3, unit: "Stück", department: "Vorrat" }, { name: "Banane", amount: 1, unit: "Stück", department: "Obst & Gemüse" }, { name: "Erdnussbutter", amount: 20, unit: "g", department: "Vorrat" }], steps: ["Waffeln bestreichen, Banane auflegen."] },
    { category: "kampfsport", mealCategory: "Snack", prep: "nocook", type: "veggie", name: "Reiswaffeln mit Erdnussbutter & Banane", desc: "Schnelle Pre-Workout Energie.", gluten: false, lactose: false, cals: 300, prot: 8, carbs: 45, fat: 10, tools: "Teller", ingredients: [{ name: "Reiswaffeln", amount: 3, unit: "Stück", department: "Vorrat" }, { name: "Banane", amount: 1, unit: "Stück", department: "Obst & Gemüse" }, { name: "Erdnussbutter", amount: 20, unit: "g", department: "Vorrat" }], steps: ["Waffeln bestreichen, Banane auflegen."] }
];


// RE:MK Zusatz-Rezepte Teil 3 (Alltags-, Schnell- & High-Protein-Gerichte ohne Kalorienfallen)
var rezepte_teil3 = [
  {
    id: "rec_t3_1", name: "High-Protein Kaiserschmarrn aus der Pfanne mit Skyr & heißen Kirschen",
    type: "veggie", category: "familie", prep: "schnell", tools: ["Pfanne", "Schüssel"], mealCategory: "Frühstück",
    cals: 580, prot: 46, carbs: 66, fat: 13, gluten: true, lactose: false,
    ingredients: [
      { name: "Magerquark / Skyr Natur", amount: 200, unit: "g", department: "Milchprodukte" },
      { name: "Dinkelmehl oder zarte Haferflocken", amount: 70, unit: "g", department: "Getreide" },
      { name: "Eier (Größe M)", amount: 2, unit: "Stück", department: "Eier & Milch" },
      { name: "Sauerkirschen oder Beeren-Mix (TK/ungesüßt)", amount: 140, unit: "g", department: "Obst" }
    ],
    steps: [
      "🥞 Quark, Mehl/Haferflocken, Eigelb und 40 ml Mineralwasser glattrühren; Eiweiß kurz steif schlagen und unterheben.",
      "🍳 In einer beschichteten Pfanne goldbraun backen, mit zwei Gabeln in mundgerechte Stücke zerrupfen und mit heißen Kirschen servieren."
    ]
  },
  {
    id: "rec_t3_2", name: "Knusprige Hähnchen-Schupfnudel-Pfanne mit Spitzkohl & Kräuter-Skyr",
    type: "classic", category: "rustikal", prep: "schnell", tools: ["Pfanne"], mealCategory: "Mittagessen",
    cals: 690, prot: 56, carbs: 76, fat: 16, gluten: true, lactose: false,
    ingredients: [
      { name: "Hähnchenbrustfilet (Rohgewicht)", amount: 200, unit: "g", department: "Fleisch" },
      { name: "Schupfnudeln oder Gnocchi (Kühlregal)", amount: 250, unit: "g", department: "Kühlregal" },
      { name: "Spitzkohl (fein geschnitten)", amount: 220, unit: "g", department: "Gemüse" },
      { name: "Skyr Natur & Schnittlauch", amount: 80, unit: "g", department: "Milchprodukte" },
      { name: "Raps- oder Olivenöl", amount: 8, unit: "ml", department: "Öle" }
    ],
    steps: [
      "🍳 Schupfnudeln und Hähnchenwürfel zusammen in einer großen beschichteten Pfanne im abgemessenen Öl 6 Min. goldbraun anbraten.",
      "🥬 Geschnittenen Spitzkohl und 4 EL Wasser zugeben, 5 Min. bissfest dünsten, mit Muskat, Salz und Pfeffer würzen und Skyr unterheben."
    ]
  },
  {
    id: "rec_t3_3", name: "Saftige Rinder-Cevapcici vom Blech mit Djuvec-Reis & Tzatziki Light",
    type: "classic", category: "familie", prep: "ofen", tools: ["Backofen", "Topf"], mealCategory: "Mittagessen",
    cals: 710, prot: 58, carbs: 80, fat: 16, gluten: false, lactose: false,
    ingredients: [
      { name: "Rindertatar / mageres Rinderhack (Rohgewicht)", amount: 210, unit: "g", department: "Fleisch" },
      { name: "Basmatireis (Trockengewicht)", amount: 100, unit: "g", department: "Getreide" },
      { name: "Passierte Tomaten, Erbsen & Paprika", amount: 220, unit: "g", department: "Gemüse" },
      { name: "Skyr Natur, Salatgurke & Knoblauch (für Tzatziki Light)", amount: 180, unit: "g", department: "Milchprodukte" },
      { name: "Olivenöl", amount: 8, unit: "ml", department: "Öle" }
    ],
    steps: [
      "🥩 Rinderhack mit Knoblauch, Paprikapulver, Salz und Pfeffer zu Cevapcici-Rollen formen und im Ofen bei 200 °C Umluft 16 Min. saftig backen.",
      "🍚 Reis mit passierten Tomaten, Paprikawürfeln und Erbsen in Gemüsebrühe zu aromatischem Djuvec-Reis garen und mit frischem Skyr-Gurken-Tzatziki servieren."
    ]
  },
  {
    id: "rec_t3_4", name: "High-Protein Thunfisch-Flammkuchen auf Vollkorn-Wrap mit roten Zwiebeln",
    type: "classic", category: "schicht", prep: "ofen", tools: ["Backofen"], mealCategory: "Abendessen",
    cals: 620, prot: 54, carbs: 60, fat: 16, gluten: true, lactose: false,
    ingredients: [
      { name: "Vollkorn-Tortilla Wraps (2 Stück)", amount: 120, unit: "g", department: "Brot" },
      { name: "Thunfisch im eigenen Saft (abgetropft)", amount: 150, unit: "g", department: "Fisch" },
      { name: "Skyr Natur & Frischkäse light (als Creme)", amount: 120, unit: "g", department: "Milchprodukte" },
      { name: "Mozzarella light (gerieben)", amount: 50, unit: "g", department: "Milchprodukte" },
      { name: "Rote Zwiebelringe & Paprika", amount: 140, unit: "g", department: "Gemüse" }
    ],
    steps: [
      "🔥 Wraps mit gewürztem Skyr bestreichen, Thunfisch, Zwiebelringe, Paprika und Mozzarella light darauf verteilen und bei 200 °C Umluft 10 Min. knusprig backen."
    ]
  },
  {
    id: "rec_t3_5", name: "Knusprige Halloumi-/Grillkäse-Light & Kichererbsen-Bowl mit Ofenkartoffeln (Veggie)",
    type: "veggie", category: "athlet", prep: "ofen", tools: ["Backofen"], mealCategory: "Abendessen",
    cals: 660, prot: 42, carbs: 74, fat: 20, gluten: false, lactose: false,
    ingredients: [
      { name: "Kartoffeln / Drillinge (Rohgewicht)", amount: 300, unit: "g", department: "Gemüse" },
      { name: "Kichererbsen (Abtropfgewicht)", amount: 150, unit: "g", department: "Hülsenfrüchte" },
      { name: "Feta light / Grillkäse light", amount: 120, unit: "g", department: "Milchprodukte" },
      { name: "Zucchini, Kirschtomaten & Spinat", amount: 220, unit: "g", department: "Gemüse" },
      { name: "Olivenöl", amount: 8, unit: "ml", department: "Öle" }
    ],
    steps: [
      "🥔 Kartoffeln, Kichererbsen und Zucchini mit den 8 ml Öl und Rosmarin bei 200 °C 22 Min. im Ofen rösten, Käse die letzten 8 Min. mitbacken."
    ]
  }
];
window.rezepte_teil3 = rezepte_teil3;
