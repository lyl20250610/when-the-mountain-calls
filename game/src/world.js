// World generation: nine connected regions, one quest, one true clue,
// gear placed before the danger it answers, and a changed pass for the return.
import { makeRng, hashSeed } from "./rng.js";
import { QUESTS, REGION_NAMES, FOES } from "./data.js";

export const WIDTH = 34;
export const HEIGHT = 15;

// Hand-drawn region skeletons. Seeded runs vary foes, optional gear and
// decoration, but the skeleton guarantees every region stays connected.
const SKELETONS = [
  // 1 Trailhead Pines
  [
    "##################################",
    "#....T......T..........T.........#",
    "#..T....?.......T................#",
    "#......T....T.........T....T.....#",
    "#..T..........T..................#",
    "#.....T....#######.....T.........#",
    "#..........#.....#...............#",
    "<..........#.....#............... +",
    "#..........#.....#....T..........#",
    "#..T.......#######........T......#",
    "#......T.........T...............#",
    "#..T......T...........T....T.....#",
    "#.....T.......T..................#",
    "#..........T.........T...........#",
    "##################################",
  ],
  // 2 Scree Slope: north detour (wedge) vs south hollow (cleats)
  [
    "##################################",
    "#.....^^^^......#####............#",
    "#..T..^^^^..T...#...#....T.......#",
    "#.....^^^^......#...#............#",
    "#..######..T....##.##.....####...#",
    "#..#....#...........T.....#..#...#",
    "#..#....#....T..........T.#..#...#",
    "+..#....#.................#..#... +",
    "#..#....#....T....T.......#..#...#",
    "#..######...........#####.#..#...#",
    "#......T....T.......#...#.#..#...#",
    "#..T..........T.....#...#....#...#",
    "#.....T....^^^^.....#####....#...#",
    "#..........^^^^..........T...#...#",
    "##################################",
  ],
  // 3 Ice Gully: long slides ending in scree unless you plan the stop
  [
    "##################################",
    "#....~~~~~~....#......~~~~~......#",
    "#..T.~~~~~~.T..#..T...~~~~~..T...#",
    "#....~~~~~~....#......~~~~~......#",
    "#..######......#..######.....^^..#",
    "#..#....#..T......#....#.....^^..#",
    "#..#....#......T..#....#..T......#",
    "+..#....#.........##.###.........+",
    "#..#....#..T......#....#..T..^^..#",
    "#..######......T..#....#.....^^..#",
    "#....~~~~~~.......######.....^^..#",
    "#..T.~~~~~~....T.....~~~~~.......#",
    "#....~~~~~~..........~~~~~...T...#",
    "#......T......T..........T.......#",
    "##################################",
  ],
  // 4 Goat Ledge Chasm: exposed bridge, or rope anchors north and south
  [
    "##################################",
    "#..........T..:::::::....T.......#",
    "#..T..........:::::::.......T....#",
    "#......T..A...:::::::...A........#",
    "#.............:::::::............#",
    "#..####.......:::::::....####....#",
    "#..#..#..T....:::::::....#..#....#",
    "+..#..#.......=======....#..#....+",
    "#..#..#..T....:::::::....#..#....#",
    "#..####.......:::::::....####....#",
    "#.............:::::::............#",
    "#......T..A...:::::::...A...T....#",
    "#..T..........:::::::............#",
    "#..........T..:::::::....T.......#",
    "##################################",
  ],
  // 5 Ruined Tollhouse: cracked-rock shortcut vs the wraith's hall
  [
    "##################################",
    "#....T.......#########...........#",
    "#..T..........#.......#....T......#",
    "#......T.....#.......#...........#",
    "#..######....#..###..#..######...#",
    "#..#....#....#..#.#..#..#....#...#",
    "#..#....#....X..#.#..X..#....#...#",
    "+..#....#.......#.#.....#....#... +",
    "#..#....#....X..#.#..X..#....#...#",
    "#..#....#....#..###..#..#....#...#",
    "#..######....#.......#..######...#",
    "#......T.....#.......#.....T.....#",
    "#..T.........#########...........#",
    "#.....T..................T.......#",
    "##################################",
  ],
  // 6 Wind Narrows: the wind shoves you toward the scree every turn
  [
    "##################################",
    "#..^^^^....T......^^^^....T......#",
    "#..^^^^........T..^^^^...........#",
    "#..^^^^..T........^^^^..T........#",
    "#.....######....######...........#",
    "#..T..#....#....#....#....T......#",
    "#.....#....#....#....#...........#",
    "+.....#....#....#....#........... +",
    "#.....#....#....#....#....T......#",
    "#..T..#....#....#....#...........#",
    "#.....######....######....T......#",
    "#..^^^^......T....^^^^...........#",
    "#..^^^^..T........^^^^....T......#",
    "#..^^^^...........^^^^...........#",
    "##################################",
  ],
  // 7 Ember Caves: dark without the lantern, embers on the floor
  [
    "##################################",
    "#.....#........#.........#.......#",
    "#..T..#...^^...#....T....#...T...#",
    "#.....#...^^...#.........#.......#",
    "#..####...^^...####.####.#.####..#",
    "#..#......^^......#....#.#....#..#",
    "#..#..T...........#....#......#..#",
    "+..#..............#....#......#.. +",
    "#..#..T...........#....#......#..#",
    "#..#......^^......#....#......#..#",
    "#..####...^^...####.####.#.####..#",
    "#.....#...^^...#.........#.......#",
    "#..T..#........#....T....#...T...#",
    "#.....#........#.........#.......#",
    "##################################",
  ],
  // 8 Snow Shrine Steps: every foe type, one last gear choice
  [
    "##################################",
    "#..T......~~~~~......T...........#",
    "#......T..~~~~~....######........#",
    "#..T......~~~~~....#....#...T....#",
    "#....######........#....#........#",
    "#....#....#..T.....#....#..####..#",
    "#....#....#........##.###..#..#..#",
    "+....#....#................#..#.. +",
    "#....#....#..T.....##.###..#..#..#",
    "#....#....#........#....#..####..#",
    "#....######...T....#....#........#",
    "#..T......~~~~~....#....#...T....#",
    "#......T..~~~~~....######........#",
    "#..T......~~~~~......T...........#",
    "##################################",
  ],
  // 9 Summit Hollow: the quest waits here
  [
    "##################################",
    "#..........T..........T..........#",
    "#..T....#######...#######....T...#",
    "#.......#.....#...#.....#........#",
    "#..T....#.....#...#.....#....T...#",
    "#.......##.####...####.##........#",
    "#..T.........................T...#",
    "+..........T....@....T...........#",
    "#..T.........................T...#",
    "#.......##.####...####.##........#",
    "#..T....#.....#...#.....#....T...#",
    "#.......#.....#...#.....#........#",
    "#..T....#######...#######....T...#",
    "#..........T..........T..........#",
    "##################################",
  ],
];

const GEAR_SPOTS = [
  [{ gear: "bait", x: 15, y: 7 }],
  [
    { gear: "wedge", x: 4, y: 2 },
    { gear: "cleats", x: 21, y: 11 },
  ],
  [{ gear: "poultice", x: 29, y: 7 }],
  [
    { gear: "rope", x: 8, y: 7 },
    { gear: "cloak", x: 27, y: 2 },
  ],
  [
    { gear: "lantern", x: 17, y: 2 },
    { gear: "bell", x: 17, y: 11 },
  ],
  [{ gear: "poultice", x: 27, y: 7 }],
  [{ gear: "bait", x: 27, y: 7 }],
  [
    { gear: "poultice", x: 8, y: 2 },
    { gear: "bell", x: 27, y: 11 },
  ],
  [],
];

const FOE_SPOTS = [
  [],
  [
    { foe: "stoneback", x: 17, y: 7 },
    { foe: "wolf", x: 25, y: 4 },
  ],
  [
    { foe: "wolf", x: 17, y: 3 },
    { foe: "wolf", x: 24, y: 11 },
  ],
  [
    { foe: "spitter", x: 24, y: 5 },
    { foe: "spitter", x: 24, y: 9 },
  ],
  [
    { foe: "wraith", x: 17, y: 7 },
    { foe: "stoneback", x: 27, y: 7 },
  ],
  [
    { foe: "wolf", x: 17, y: 7 },
    { foe: "spitter", x: 26, y: 3 },
  ],
  [
    { foe: "wraith", x: 14, y: 7 },
    { foe: "wraith", x: 24, y: 7 },
  ],
  [
    { foe: "stoneback", x: 17, y: 7 },
    { foe: "spitter", x: 23, y: 3 },
    { foe: "wolf", x: 23, y: 11 },
  ],
  [],
];

function cleanRow(row) {
  // Skeletons are authored for looks; normalise width and stray spaces.
  const fixed = row.replace(/ /g, ".").replace("@", ".");
  return (fixed + "#".repeat(WIDTH)).slice(0, WIDTH).split("");
}

export function questForSeed(seed) {
  const ids = ["relic", "curse", "beast"];
  return ids[hashSeed(seed) % 3];
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const questId = questForSeed(seed);
  const regions = SKELETONS.map((rows, index) => {
    const tiles = rows.map(cleanRow);
    // Doors: west and east on the middle row, except the ends of the pass.
    tiles[7][0] = index === 0 ? "<" : "+";
    tiles[7][WIDTH - 1] = index === 8 ? "#" : "+";
    // The pass itself: the middle row is always walkable (bridge, ice and
    // scree keep their teeth), so the nine regions truly connect. Detours,
    // shortcuts and gear chambers hang off this spine.
    for (let x = 1; x < WIDTH - 1; x++) {
      if (["#", "T", "%", "X"].includes(tiles[7][x])) tiles[7][x] = ".";
    }
    const foes = FOE_SPOTS[index].map((spot, i) => makeFoe(spot.foe, spot.x, spot.y, index, i));
    const items = GEAR_SPOTS[index].map((spot) => ({ gear: spot.gear, x: spot.x, y: spot.y }));
    return {
      index,
      name: REGION_NAMES[index],
      tiles,
      foes,
      items,
      visited: index === 0,
      changed: false,
    };
  });

  // The quest object sits in the Summit Hollow, guarded differently per quest.
  const summit = regions[8];
  if (questId === "relic") {
    summit.items.push({ gear: "relic", x: 27, y: 7, quest: true });
    summit.foes.push(makeFoe("stoneback", 22, 7, 8, 0));
    summit.foes.push(makeFoe("wraith", 27, 4, 8, 1));
  } else if (questId === "curse") {
    summit.tiles[7][27] = "&";
    summit.foes.push(makeFoe("wraith", 22, 5, 8, 0));
    summit.foes.push(makeFoe("wraith", 22, 9, 8, 1));
  } else {
    summit.foes.push(makeFoe("beast", 26, 7, 8, 0));
    summit.foes.push(makeFoe("wolf", 21, 4, 8, 1));
  }

  // A little seeded decoration so two seeds do not look identical.
  for (const region of regions) {
    for (let n = 0; n < 5; n++) {
      const x = rng.int(2, WIDTH - 3);
      const y = rng.int(1, HEIGHT - 2);
      if (region.tiles[y][x] === "." && rng.chance(0.6)) region.tiles[y][x] = ",";
    }
  }

  return {
    seed,
    quest: QUESTS[questId],
    clue: clueFor(questId),
    regions,
    windDir: rng.chance(0.5) ? 1 : -1, // seeded; flips on the return
    changed: false,
  };
}

function makeFoe(id, x, y, region, n) {
  const def = FOES[id];
  return {
    uid: `${region}-${id}-${n}`,
    id,
    glyph: def.glyph,
    name: def.name,
    x,
    y,
    hp: def.hp,
    maxHp: def.hp,
    damage: def.damage,
    facing: { x: -1, y: 0 },
    intent: null,
    stunned: 0,
    distracted: 0,
    alive: true,
  };
}

function clueFor(questId) {
  const head = {
    relic: "The Sun Relic (*) waits in Region 9, Summit Hollow, east side.",
    curse: "The cursed altar (&) waits in Region 9, Summit Hollow, east side.",
    beast: "The Great Beast (B) lairs in Region 9, Summit Hollow, east side.",
  }[questId];
  const gearTip = {
    relic: " A Stoneback guards it: the Iron Wedge (Region 2 north) or a flank opens its armour.",
    curse: " The Ember Lantern (Region 5) breaks it in 1 turn instead of 3 under the wraiths.",
    beast: " Salt Bait (Region 1) turns its charge; pillars stun it if you sidestep in line.",
  }[questId];
  const tail =
    " Ice Cleats lie in Region 2's south hollow." +
    " Your pack holds only 3: choose for the way back, not just the way in.";
  return head + gearTip + tail;
}

// The return journey: the pass is visibly, mechanically different.
export function changeThePass(world) {
  if (world.changed) return [];
  world.changed = true;
  world.windDir = -world.windDir;
  const notes = [];
  const set = (region, x, y, tile) => {
    world.regions[region].tiles[y][x] = tile;
    world.regions[region].changed = true;
  };
  // Avalanche seals the Scree Slope's north detour.
  for (const [x, y] of [[12, 2], [12, 3], [13, 2], [13, 3], [12, 4]]) set(1, x, y, "%");
  notes.push("Avalanche: Region 2's north detour is buried under rubble (%).");
  // Ice cracks into holes in the Gully.
  for (const [x, y] of [[6, 2], [7, 11], [24, 2], [25, 11]]) set(2, x, y, ":");
  notes.push("Cracked ice: holes (:) have opened in Region 3's slides.");
  // The tollhouse hall collapses; the cracked-rock shortcut matters now.
  for (const [x, y] of [[17, 6], [17, 7], [17, 8]]) set(4, x, y, "%");
  notes.push("Collapse: Region 5's hall is rubble (%). The X shortcut or the long way round.");
  // Embers flare in the caves.
  for (const [x, y] of [[14, 7], [20, 7]]) set(6, x, y, "^");
  notes.push("Ember flare: burning scree (^) blocks Region 7's middle path.");
  notes.push(`Wind reversed: Region 6 now shoves you ${world.windDir > 0 ? "south" : "north"}, toward the scree.`);
  // Night wolves hunt the way home.
  const spawns = [
    [3, 10, 3],
    [5, 20, 11],
    [7, 12, 11],
  ];
  for (const [region, x, y] of spawns) {
    world.regions[region].foes.push(makeFoe("wolf", x, y, region, 90 + region));
    world.regions[region].changed = true;
  }
  notes.push("Night wolves (w) now hunt Regions 4, 6 and 8.");
  return notes;
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return "#";
  return region.tiles[y][x];
}

export function isSolid(tile) {
  return ["#", "T", "%", "X", ":"].includes(tile);
}

// Breadth-first reachability, used by tests to prove every seed is winnable.
export function reachable(world, fromRegion, fromX, fromY, toRegion, toX, toY, passChanged) {
  const seen = new Set([`${fromRegion},${fromX},${fromY}`]);
  const queue = [[fromRegion, fromX, fromY]];
  while (queue.length) {
    const [r, x, y] = queue.shift();
    if (r === toRegion && x === toX && y === toY) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nr = r;
      let nx = x + dx;
      const ny = y + dy;
      if (nx < 0) { nr = r - 1; nx = WIDTH - 2; }
      if (nx >= WIDTH) { nr = r + 1; nx = 1; }
      if (nr < 0 || nr > 8 || ny < 0 || ny >= HEIGHT) continue;
      const tile = tileAt(world.regions[nr], nx, ny);
      // No gear assumed: cracked rock and chasms are solid here, so a pass
      // that only the Wedge or Rope could open would fail this check.
      if (["#", "T", "%", "X", ":"].includes(tile)) continue;
      const key = `${nr},${nx},${ny}`;
      if (!seen.has(key)) {
        seen.add(key);
        queue.push([nr, nx, ny]);
      }
    }
  }
  return false;
}
