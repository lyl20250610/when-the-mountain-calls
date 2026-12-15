// Static definitions: regions, gear, foes and quests.
// Every name and glyph here is original to this game; no external art is used.

export const PACK_LIMIT = 3;
export const PLAYER_MAX_HP = 12;

export const QUESTS = {
  relic: {
    id: "relic",
    title: "RECOVER THE SUN RELIC",
    short: "Recover the relic",
    goal: "Take the Sun Relic (*) in Region 9, then return west to < in Region 1.",
    doneText: "The Sun Relic is in your pack. The pass is already changing behind you.",
  },
  curse: {
    id: "curse",
    title: "BREAK THE SHRINE CURSE",
    short: "Break the curse",
    goal: "Channel at the cursed altar (&) in Region 9, then return west to < in Region 1.",
    doneText: "The curse snaps like thin ice. The pass is already changing behind you.",
  },
  beast: {
    id: "beast",
    title: "DRIVE OUT THE GREAT BEAST",
    short: "Drive out the beast",
    goal: "Drive the Great Beast (B) from Region 9, then return west to < in Region 1.",
    doneText: "The beast flees over the ridge. The pass is already changing behind you.",
  },
};

export const GEAR = {
  cleats: {
    id: "cleats",
    glyph: "c",
    name: "Ice Cleats",
    kind: "passive",
    blurb: "Ice no longer slides you. Safe in Region 3, dead weight elsewhere.",
  },
  lantern: {
    id: "lantern",
    glyph: "l",
    name: "Ember Lantern",
    kind: "passive",
    blurb: "Lights Region 7 and breaks the curse in 1 turn instead of 3.",
  },
  rope: {
    id: "rope",
    glyph: "r",
    name: "Rope & Pitons",
    kind: "passive",
    blurb: "Cross the Region 4 chasm at an anchor (E) instead of the exposed bridge.",
  },
  wedge: {
    id: "wedge",
    glyph: "v",
    name: "Iron Wedge",
    kind: "passive",
    blurb: "Cracks X rock and bites through a Stoneback's armoured front.",
  },
  cloak: {
    id: "cloak",
    glyph: "k",
    name: "Wind Cloak",
    kind: "passive",
    blurb: "The Region 6 wind cannot push you. Useless in still air.",
  },
  bait: {
    id: "bait",
    glyph: "b",
    name: "Salt Bait x2",
    kind: "use",
    uses: 2,
    blurb: "Use (1-3): wolves and the beast chase the bait for 2 turns, not you.",
  },
  poultice: {
    id: "poultice",
    glyph: "u",
    name: "Herbal Poultice",
    kind: "use",
    uses: 1,
    blurb: "Use (1-3): heal 6 HP. Carrying it means leaving a tool behind.",
  },
  bell: {
    id: "bell",
    glyph: "o",
    name: "Shrine Bell",
    kind: "use",
    uses: 2,
    blurb: "Use (1-3): stun every foe within 3 tiles for 1 turn.",
  },
};

export const FOES = {
  wolf: {
    id: "wolf",
    glyph: "w",
    name: "Ice Wolf",
    hp: 4,
    damage: 3,
    tactic: "Telegraphs a pounce (!). Sidestep so it crashes, brace, or throw bait.",
  },
  stoneback: {
    id: "stoneback",
    glyph: "s",
    name: "Stoneback",
    hp: 6,
    damage: 3,
    tactic: "Armoured front: flank it, bait its slam, or bring the Iron Wedge.",
  },
  spitter: {
    id: "spitter",
    glyph: "p",
    name: "Pine Spitter",
    hp: 3,
    damage: 2,
    tactic: "Marks your tile (!), then spits. Break line of sight behind rock or pine.",
  },
  wraith: {
    id: "wraith",
    glyph: "h",
    name: "Toll Wraith",
    hp: 3,
    damage: 2,
    tactic: "Drifts through rubble and marks your tile. The lantern halves its damage.",
  },
  beast: {
    id: "beast",
    glyph: "B",
    name: "Great Beast",
    hp: 9,
    damage: 4,
    tactic: "Charges in a straight line (!). Lure it into a pillar, bait it, then strike.",
  },
};

export const REGION_NAMES = [
  "Trailhead Pines",
  "Scree Slope",
  "Ice Gully",
  "Goat Ledge Chasm",
  "Ruined Tollhouse",
  "Wind Narrows",
  "Ember Caves",
  "Snow Shrine Steps",
  "Summit Hollow",
];

export const TILE_INFO = {
  "#": "rock wall",
  ".": "mountain path",
  "~": "ice: you slide unless you wear cleats or brace first",
  "^": "scree spikes: 2 damage if you slide or are pushed in",
  "=": "narrow bridge",
  ":": "chasm: impassable without rope at an anchor",
  "T": "pine: solid cover against spit",
  "%": "rubble: solid, wraiths drift through it",
  "X": "cracked rock: break it with the Iron Wedge",
  "+": "doorway to the next region",
  "<": "the way home (win here after the quest)",
  "!": "telegraphed danger: a foe will strike this tile next turn",
  "?": "a true clue, carved by someone who came back",
  "*": "the Sun Relic",
  "&": "the cursed altar",
};
