// THERMAL THIEF — data tables. Every count in the title is a table here:
// 12 sorties, 24 rival gliders, 18 refits, 20 feats (plus 36 named thermals).
// Vardane Vale is a patchwork valley 6400 x 4200 m; x east, y north, alt in metres.

export const VALLEY = { w: 6400, h: 4200, name: "Vardane Vale" };

// 12 sorties: named legs across the vale. wind = [east, north] m/s, par = target
// landing height spare (m), rings = target rings to thread in order, rivals = how
// many of the 24 rival gliders race this leg, lift = thermal strength multiplier.
export const SORTIES = [
  { id: 1,  name: "First Theft",        from: "Kestrel Ridge",  to: "Millford Strip",   rings: 4,  rivals: 5,  wind: [1.5, 0.5],  lift: 1.15, par: 120, startAlt: 620, leg: 2100, note: "Steal your first climb off the home thermal." },
  { id: 2,  name: "River Toll",         from: "Millford Strip", to: "Otter Ford",       rings: 5,  rivals: 6,  wind: [2.5, -1.0], lift: 1.05, par: 110, startAlt: 600, leg: 2600, note: "The Vardane river eats lift. Cross high." },
  { id: 3,  name: "Kettle Run",         from: "Otter Ford",     to: "Stork Hollow",     rings: 5,  rivals: 7,  wind: [0.5, 2.0],  lift: 1.10, par: 105, startAlt: 640, leg: 2800, note: "Follow the storks. They know where it rises." },
  { id: 4,  name: "Wake Rider",         from: "Stork Hollow",   to: "Barley Gate",      rings: 6,  rivals: 8,  wind: [3.0, 0.0],  lift: 0.95, par: 100, startAlt: 580, leg: 3000, note: "Thin thermals. Tailgate a rival and rob the wake." },
  { id: 5,  name: "Quarry Teeth",       from: "Barley Gate",    to: "Slate Quarry",     rings: 6,  rivals: 8,  wind: [-2.0, 1.5], lift: 1.00, par: 95,  startAlt: 660, leg: 3100, note: "Ridge lift off the quarry wall, rotor behind it." },
  { id: 6,  name: "Cloud Street",       from: "Slate Quarry",   to: "High Pasture",     rings: 7,  rivals: 9,  wind: [4.0, 1.0],  lift: 1.20, par: 90,  startAlt: 700, leg: 3400, note: "A street of cumulus. Dolphin-fly the lift line." },
  { id: 7,  name: "The Long Sink",      from: "High Pasture",   to: "Fenwick Marsh",    rings: 7,  rivals: 10, wind: [1.0, -2.5], lift: 0.85, par: 85,  startAlt: 720, leg: 3600, note: "Marsh air sinks. Every stolen metre counts." },
  { id: 8,  name: "Dust Devil Alley",   from: "Fenwick Marsh",  to: "Cinder Flats",     rings: 8,  rivals: 10, wind: [5.0, -1.0], lift: 1.25, par: 80,  startAlt: 640, leg: 3700, note: "Devils on the flats: violent, narrow, generous." },
  { id: 9,  name: "Rival's Shadow",     from: "Cinder Flats",   to: "Vardane Town",     rings: 8,  rivals: 12, wind: [2.0, 2.0],  lift: 0.95, par: 75,  startAlt: 680, leg: 3900, note: "Twelve rivals, one town thermal. Rob or sink." },
  { id: 10, name: "Evening Glass",      from: "Vardane Town",   to: "Larch Combe",      rings: 9,  rivals: 12, wind: [-1.5, -1.0],lift: 0.80, par: 70,  startAlt: 760, leg: 4100, note: "Late lift, glassy air, long glides between thefts." },
  { id: 11, name: "The Vale Circuit",   from: "Larch Combe",    to: "Kestrel Ridge",    rings: 10, rivals: 14, wind: [3.5, 1.5],  lift: 1.05, par: 65,  startAlt: 800, leg: 4600, note: "The full circuit. Beat the whole roster home." },
  { id: 12, name: "Thief's Crown",      from: "Kestrel Ridge",  to: "Crown Field",      rings: 12, rivals: 16, wind: [2.5, -2.0], lift: 0.90, par: 60,  startAlt: 850, leg: 5200, note: "Every thermal decaying. Steal the crown anyway." },
];

// 24 rival gliders: named pilots, distinct wing colours, skill = thermal centring
// (0..1), pace = cruise speed factor, temper = how hard they cut across your line.
export const RIVALS = [
  { name: "Mara Voss",     wing: "#e33f4e", skill: 0.92, pace: 1.08, temper: 0.7, home: "Kestrel Ridge" },
  { name: "Ilya Petrenko", wing: "#f5821f", skill: 0.85, pace: 1.05, temper: 0.5, home: "Millford" },
  { name: "Sana Qureshi",  wing: "#ffd23f", skill: 0.88, pace: 1.02, temper: 0.4, home: "Otter Ford" },
  { name: "Tomás Rivera",  wing: "#3fbf5a", skill: 0.74, pace: 1.10, temper: 0.8, home: "Barley Gate" },
  { name: "Elke Brandt",   wing: "#1fb6a6", skill: 0.90, pace: 1.00, temper: 0.3, home: "Stork Hollow" },
  { name: "Jun-ho Park",   wing: "#2f7fe0", skill: 0.81, pace: 1.06, temper: 0.6, home: "Vardane Town" },
  { name: "Priya Nair",    wing: "#7b4fe0", skill: 0.86, pace: 1.03, temper: 0.4, home: "High Pasture" },
  { name: "Owen Cadwall",  wing: "#e04fa8", skill: 0.70, pace: 1.12, temper: 0.9, home: "Slate Quarry" },
  { name: "Freya Lind",    wing: "#ffffff", skill: 0.95, pace: 1.04, temper: 0.2, home: "Larch Combe" },
  { name: "Mateo Rossi",   wing: "#c0392b", skill: 0.77, pace: 1.09, temper: 0.7, home: "Cinder Flats" },
  { name: "Aiko Tanaka",   wing: "#ff8fab", skill: 0.89, pace: 1.01, temper: 0.3, home: "Fenwick Marsh" },
  { name: "Bram De Vries", wing: "#8bc34a", skill: 0.72, pace: 1.07, temper: 0.6, home: "Millford" },
  { name: "Lucía Mendez",  wing: "#00acc1", skill: 0.83, pace: 1.05, temper: 0.5, home: "Otter Ford" },
  { name: "Henrik Aas",    wing: "#5e35b1", skill: 0.79, pace: 1.03, temper: 0.4, home: "Kestrel Ridge" },
  { name: "Zainab Ali",    wing: "#fb8c00", skill: 0.87, pace: 1.02, temper: 0.5, home: "Vardane Town" },
  { name: "Petr Novak",    wing: "#43a047", skill: 0.75, pace: 1.08, temper: 0.8, home: "Slate Quarry" },
  { name: "Ines Duarte",   wing: "#d81b60", skill: 0.84, pace: 1.04, temper: 0.6, home: "Barley Gate" },
  { name: "Callum Reid",   wing: "#3949ab", skill: 0.71, pace: 1.11, temper: 0.9, home: "High Pasture" },
  { name: "Noor Haddad",   wing: "#00897b", skill: 0.91, pace: 1.00, temper: 0.3, home: "Stork Hollow" },
  { name: "Viktor Szabo",  wing: "#6d4c41", skill: 0.76, pace: 1.06, temper: 0.7, home: "Cinder Flats" },
  { name: "Hana Kim",      wing: "#ab47bc", skill: 0.88, pace: 1.03, temper: 0.4, home: "Larch Combe" },
  { name: "Diego Fuentes", wing: "#ef6c00", skill: 0.73, pace: 1.10, temper: 0.8, home: "Fenwick Marsh" },
  { name: "Astrid Holm",   wing: "#26a69a", skill: 0.93, pace: 1.02, temper: 0.2, home: "Kestrel Ridge" },
  { name: "Ravi Menon",    wing: "#7e57c2", skill: 0.80, pace: 1.05, temper: 0.5, home: "Vardane Town" },
];

// 36 named thermals over Vardane Vale. kind: column | kettle (birds) | ridge | devil.
// strength m/s at core, radius m, drift follows wind, decay = minutes of life before
// it dies and re-forms elsewhere. x,y in valley metres.
export const THERMALS = [
  { name: "Kestrel Home",   x: 700,  y: 3300, kind: "ridge",  strength: 3.2, radius: 260, decay: 14 },
  { name: "Millford Stack", x: 1250, y: 2950, kind: "column", strength: 2.6, radius: 200, decay: 10 },
  { name: "Barley Breath",  x: 1700, y: 3400, kind: "column", strength: 2.9, radius: 220, decay: 11 },
  { name: "Otter Kettle",   x: 2050, y: 2700, kind: "kettle", strength: 3.0, radius: 190, decay: 12 },
  { name: "Stork Stair",    x: 2400, y: 3200, kind: "kettle", strength: 3.4, radius: 230, decay: 13 },
  { name: "River Thief",    x: 2650, y: 2350, kind: "column", strength: 2.2, radius: 170, decay: 8 },
  { name: "Quarry Wall",    x: 3050, y: 3050, kind: "ridge",  strength: 3.6, radius: 240, decay: 15 },
  { name: "Slate Chimney",  x: 3300, y: 2650, kind: "column", strength: 2.8, radius: 180, decay: 9 },
  { name: "Pasture Lift",   x: 3650, y: 3300, kind: "column", strength: 3.1, radius: 250, decay: 12 },
  { name: "Fenwick Sigh",   x: 3950, y: 2400, kind: "column", strength: 2.0, radius: 210, decay: 8 },
  { name: "Cinder Devil",   x: 4300, y: 3000, kind: "devil",  strength: 4.2, radius: 120, decay: 6 },
  { name: "Flatiron",       x: 4550, y: 2550, kind: "devil",  strength: 3.8, radius: 130, decay: 7 },
  { name: "Town Roof",      x: 4800, y: 3250, kind: "column", strength: 3.3, radius: 260, decay: 13 },
  { name: "Larch Combe",    x: 5200, y: 2900, kind: "ridge",  strength: 3.0, radius: 230, decay: 14 },
  { name: "Crown Thermal",  x: 5650, y: 3350, kind: "column", strength: 3.5, radius: 240, decay: 12 },
  { name: "South Meadow",   x: 950,  y: 1900, kind: "column", strength: 2.7, radius: 220, decay: 11 },
  { name: "Heron Bend",     x: 1500, y: 1550, kind: "kettle", strength: 2.9, radius: 200, decay: 12 },
  { name: "Wheat Whirl",    x: 1950, y: 1950, kind: "devil",  strength: 3.9, radius: 125, decay: 6 },
  { name: "Ford Crossing",  x: 2300, y: 1500, kind: "column", strength: 2.4, radius: 185, decay: 9 },
  { name: "Combe Mouth",    x: 2750, y: 1850, kind: "ridge",  strength: 3.1, radius: 220, decay: 13 },
  { name: "Grain Silo",     x: 3150, y: 1450, kind: "column", strength: 2.8, radius: 175, decay: 10 },
  { name: "Marsh Lantern",  x: 3550, y: 1750, kind: "kettle", strength: 2.6, radius: 205, decay: 11 },
  { name: "Ember Flats",    x: 4000, y: 1400, kind: "devil",  strength: 4.0, radius: 115, decay: 6 },
  { name: "Vardane Spire",  x: 4450, y: 1800, kind: "column", strength: 3.2, radius: 235, decay: 12 },
  { name: "East Ridge",     x: 4900, y: 1500, kind: "ridge",  strength: 3.4, radius: 245, decay: 15 },
  { name: "Crown Approach", x: 5350, y: 1950, kind: "column", strength: 3.0, radius: 220, decay: 11 },
  { name: "Low Orchard",    x: 800,  y: 950,  kind: "column", strength: 2.5, radius: 210, decay: 10 },
  { name: "Pond Mirror",    x: 1400, y: 700,  kind: "kettle", strength: 2.7, radius: 195, decay: 12 },
  { name: "Hayfield Hot",   x: 1900, y: 1050, kind: "column", strength: 3.0, radius: 225, decay: 11 },
  { name: "South Ford",     x: 2450, y: 750,  kind: "column", strength: 2.3, radius: 180, decay: 8 },
  { name: "Beech Slope",    x: 2950, y: 1100, kind: "ridge",  strength: 3.2, radius: 235, decay: 14 },
  { name: "Clay Pit",       x: 3450, y: 800,  kind: "devil",  strength: 3.7, radius: 120, decay: 7 },
  { name: "Reed Kettle",    x: 3950, y: 1050, kind: "kettle", strength: 2.8, radius: 200, decay: 12 },
  { name: "Far Meadow",     x: 4500, y: 750,  kind: "column", strength: 2.9, radius: 230, decay: 11 },
  { name: "Crown South",    x: 5050, y: 1100, kind: "column", strength: 3.1, radius: 215, decay: 12 },
  { name: "Vale Gate",      x: 5600, y: 800,  kind: "ridge",  strength: 3.3, radius: 250, decay: 15 },
];

// 18 wing refits, bought with feat points. Every effect is numeric and applied in
// the flight model: sink (m/s), glide (ratio bonus), turn (rad/s factor),
// wake (wake-steal m/s factor), vario (lift-sense radius m), brake (dive brake).
export const REFITS = [
  { name: "Longer Tips",      cost: 2, effect: "sink -0.08 m/s",        sink: -0.08 },
  { name: "Polished Gelcoat", cost: 2, effect: "glide +1.5 ratio",      glide: 1.5 },
  { name: "Winglets",         cost: 3, effect: "turn +12%",             turn: 0.12 },
  { name: "Water Ballast",    cost: 3, effect: "dive speed +6 m/s",     dive: 6 },
  { name: "Wake Scoop",       cost: 4, effect: "wake steal +35%",       wake: 0.35 },
  { name: "Sensitive Vario",  cost: 3, effect: "lift sense +180 m",     vario: 180 },
  { name: "Flap Kit",         cost: 4, effect: "sink -0.12 m/s",        sink: -0.12 },
  { name: "Tapered Spar",     cost: 4, effect: "glide +2.0 ratio",      glide: 2.0 },
  { name: "Rudder Trim",      cost: 3, effect: "turn +10%",             turn: 0.10 },
  { name: "Dive Brakes",      cost: 3, effect: "landing control +30%",  brake: 0.30 },
  { name: "Bird Radio",       cost: 4, effect: "kettle lift +0.5 m/s",  kettle: 0.5 },
  { name: "Thermal Sniffer",  cost: 5, effect: "lift sense +260 m",     vario: 260 },
  { name: "Carbon Skin",      cost: 6, effect: "sink -0.15 m/s",        sink: -0.15 },
  { name: "Slotted Flaps",    cost: 5, effect: "turn +15%, sink -0.05", turn: 0.15, sink: -0.05 },
  { name: "Wake Funnel",      cost: 6, effect: "wake steal +50%",       wake: 0.50 },
  { name: "Ridge Hook",       cost: 5, effect: "ridge lift +0.6 m/s",   ridge: 0.6 },
  { name: "Feather Ballast",  cost: 5, effect: "glide +2.5, dive +4",   glide: 2.5, dive: 4 },
  { name: "Thief's Wing",     cost: 8, effect: "sink -0.18, wake +40%", sink: -0.18, wake: 0.40 },
];

// 20 feats: checkable conditions over flight stats. points feed the hangar.
export const FEATS = [
  { name: "First Theft",      desc: "Climb 100 m in one thermal",        points: 1, check: s => s.bestThermalClimb >= 100 },
  { name: "Wake Robber",      desc: "Steal 150 m in one rival's wake",   points: 2, check: s => s.bestWakeSteal >= 150 },
  { name: "Grand Larceny",    desc: "Steal 500 m in one rival's wake",   points: 4, check: s => s.bestWakeSteal >= 500 },
  { name: "Ring Runner",      desc: "Thread 5 rings in one sortie",      points: 2, check: s => s.bestRings >= 5 },
  { name: "Perfect Circuit",  desc: "Thread every ring in a sortie",     points: 3, check: s => s.perfectSortie },
  { name: "Height Banker",    desc: "Land with 150 m spare",             points: 2, check: s => s.bestSpare >= 150 },
  { name: "Threadbare",       desc: "Land with under 10 m spare",        points: 3, check: s => s.threadbare },
  { name: "Kettle Dancer",    desc: "Climb 200 m with the birds",        points: 2, check: s => s.bestKettleClimb >= 200 },
  { name: "Devil Rider",      desc: "Climb 150 m in a dust devil",       points: 3, check: s => s.bestDevilClimb >= 150 },
  { name: "Ridge Runner",     desc: "Gain 250 m on ridge lift",          points: 2, check: s => s.bestRidgeGain >= 250 },
  { name: "Rival Beater",     desc: "Beat 6 rivals to the finish",       points: 2, check: s => s.bestBeaten >= 6 },
  { name: "Vale Champion",    desc: "Beat 12 rivals in one sortie",      points: 4, check: s => s.bestBeaten >= 12 },
  { name: "Long Glide",       desc: "Glide 3 km without climbing",       points: 3, check: s => s.bestGlide >= 3000 },
  { name: "Speed Merchant",   desc: "Reach 55 m/s in a dive",            points: 2, check: s => s.bestSpeed >= 55 },
  { name: "Slow Hand",        desc: "Circle 3 full turns in one thermal",points: 2, check: s => s.bestTurns >= 3 },
  { name: "Season Pilot",     desc: "Finish 6 sorties",                  points: 3, check: s => s.sortiesDone >= 6 },
  { name: "Crown Thief",      desc: "Finish all 12 sorties",             points: 5, check: s => s.sortiesDone >= 12 },
  { name: "Clean Sheet",      desc: "Earn an S grade landing",           points: 3, check: s => s.bestGrade === "S" },
  { name: "No Engine, No Fear", desc: "Climb above 1200 m",              points: 2, check: s => s.bestAlt >= 1200 },
  { name: "The Whole Sky",    desc: "Use thermal, wake, ridge + kettle in one sortie", points: 4, check: s => s.allLiftKinds },
];

// Villages and landmarks scattered over the vale (drawn on terrain + map).
export const PLACES = [
  { name: "Millford", x: 1250, y: 2800, kind: "village" }, { name: "Otter Ford", x: 2150, y: 2550, kind: "village" },
  { name: "Stork Hollow", x: 2500, y: 3350, kind: "village" }, { name: "Barley Gate", x: 1800, y: 3550, kind: "farm" },
  { name: "Slate Quarry", x: 3200, y: 3200, kind: "quarry" }, { name: "High Pasture", x: 3750, y: 3450, kind: "farm" },
  { name: "Fenwick", x: 4050, y: 2250, kind: "village" }, { name: "Cinder Flats", x: 4450, y: 2850, kind: "flats" },
  { name: "Vardane Town", x: 4900, y: 3100, kind: "town" }, { name: "Larch Combe", x: 5300, y: 2750, kind: "village" },
  { name: "Crown Field", x: 5750, y: 3200, kind: "strip" }, { name: "Kestrel Ridge", x: 650, y: 3450, kind: "ridge" },
  { name: "Heron Bend", x: 1550, y: 1400, kind: "village" }, { name: "Reedham", x: 4000, y: 950, kind: "village" },
  { name: "South Ford", x: 2500, y: 650, kind: "village" }, { name: "Beech Slope", x: 3000, y: 1250, kind: "farm" },
];
