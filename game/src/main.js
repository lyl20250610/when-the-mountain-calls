// Game state and keyboard turns. One keypress = one turn; foes then act
// on the intent they telegraphed last turn, so every hit was a choice.
import { buildWorld, changeThePass, tileAt, isSolid, WIDTH, HEIGHT } from "./world.js";
import { planIntent, attackResult, foeAt, stepToward, distance } from "./combat.js";
import { renderMap, renderPanel, renderRegionStrip } from "./render.js";
import { GEAR, PACK_LIMIT, PLAYER_MAX_HP } from "./data.js";
import { seedFromUrl, shotFromUrl } from "./rng.js";

const mapEl = document.getElementById("map");
const panelEl = document.getElementById("panel");
const stripEl = document.getElementById("strip");
const seedInput = document.getElementById("seed-input");

let state = null;

export function newGame(seed) {
  const world = buildWorld(seed);
  state = {
    world,
    regionIndex: 0,
    player: { x: 2, y: 7, hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP },
    pack: [],
    turn: 0,
    braced: false,
    carefulStep: false,
    questDone: false,
    channel: 0,
    bait: null,
    pendingSwap: null,
    over: false,
    won: false,
    outcome: "",
    log: [
      "You are @. Nine regions lie east; the way home (<) is behind you.",
      `Quest: ${world.quest.short}. Read the true clue, then choose your gear.`,
    ],
  };
  refreshIntents();
  draw();
  return state;
}

function region() {
  return state.world.regions[state.regionIndex];
}

function log(line) {
  state.log.push(line);
}

function hasGear(id) {
  return state.pack.some((item) => item.id === id);
}

function refreshIntents() {
  for (const foe of region().foes) {
    foe.intent = planIntent(foe, state.player, region());
  }
}

function draw() {
  mapEl.innerHTML = renderMap(state);
  panelEl.innerHTML = renderPanel(state);
  stripEl.innerHTML =
    `<span class="strip-label">${state.questDone ? "RETURN WEST" : "EAST TO REGION 9"}</span>` +
    renderRegionStrip(state) +
    `<span class="strip-note">9 connected regions${state.world.changed ? " - * = changed on the return" : ""}</span>`;
  if (seedInput && seedInput.value !== state.world.seed) seedInput.value = state.world.seed;
}

function hurt(amount, why) {
  let dealt = amount;
  if (state.braced) dealt = Math.max(1, Math.ceil(amount / 2));
  state.player.hp -= dealt;
  log(`${why} You take ${dealt} damage${state.braced ? " (braced)" : ""}. HP ${Math.max(0, state.player.hp)}/${state.player.maxHp}.`);
  if (state.player.hp <= 0) {
    state.over = true;
    state.won = false;
    state.outcome = `Death ends the run in Region ${state.regionIndex + 1} (${region().name}) on turn ${state.turn}. Quest: ${state.world.quest.short} - ${state.questDone ? "done, but the return killed you" : "unfinished"}. Seed ${state.world.seed}.`;
    log("You fall. Death ends the run.");
  }
}

function completeQuest() {
  if (state.questDone) return;
  state.questDone = true;
  log(state.world.quest.doneText);
  for (const note of changeThePass(state.world)) log(note);
  log("RETURN: cross the changed pass west to < in Region 1. Your pack choices now pay off - or do not.");
}

// --- Player actions -------------------------------------------------------

function tryMove(dx, dy) {
  if (state.over) return;
  const targetX = state.player.x + dx;
  const targetY = state.player.y + dy;
  const foe = foeAt(region(), targetX, targetY);
  if (foe) {
    const result = attackResult(foe, state.player, hasGear("wedge"));
    foe.hp -= result.damage;
    if (result.note) log(result.note);
    log(`You strike the ${foe.name} for ${result.damage}. Its HP ${Math.max(0, foe.hp)}/${foe.maxHp}.`);
    if (foe.hp <= 0) {
      foe.alive = false;
      log(`The ${foe.name} is driven off.`);
      if (foe.id === "beast") completeQuest();
    }
    endTurn();
    return;
  }
  const tile = tileAt(region(), targetX, targetY);
  if (tile === "X" && hasGear("wedge")) {
    region().tiles[targetY][targetX] = ".";
    log("The Iron Wedge cracks the rock (X) open. A shortcut, bought with a pack slot.");
    endTurn();
    return;
  }
  if (isSolid(tile)) {
    log(
      tile === "X"
        ? "Cracked rock (X). The Iron Wedge would open it; otherwise go around."
        : tile === ":"
          ? "Chasm (:). Cross by the bridge, or use Rope & Pitons at an anchor (A, press E)."
          : "Solid. The map is honest: that tile will not move."
    );
    return; // bumping a wall is not a turn
  }
  state.player.x = targetX;
  state.player.y = targetY;
  if (state.braced) state.carefulStep = true;
  slideOnIce(dx, dy);
  if (tileAt(region(), state.player.x, state.player.y) === "^") {
    hurt(2, "Scree spikes (^) tear at your legs.");
  }
  crossRegionEdge();
  endTurn();
}

function slideOnIce(dx, dy) {
  if (tileAt(region(), state.player.x, state.player.y) !== "~") return;
  if (hasGear("cleats")) {
    log("Ice Cleats bite. You walk the ice like a road.");
    return;
  }
  if (state.carefulStep) {
    log("Braced, careful step: you cross one ice tile without sliding.");
    return;
  }
  let slid = 0;
  while (tileAt(region(), state.player.x, state.player.y) === "~") {
    const nextX = state.player.x + dx;
    const nextY = state.player.y + dy;
    if (isSolid(tileAt(region(), nextX, nextY)) || foeAt(region(), nextX, nextY)) break;
    state.player.x = nextX;
    state.player.y = nextY;
    slid++;
  }
  if (slid) log(`Ice! You slide ${slid} tile${slid > 1 ? "s" : ""}. Cleats, or brace before stepping, would have stopped this.`);
}

function crossRegionEdge() {
  if (state.player.x <= 0 && state.regionIndex > 0) {
    state.regionIndex--;
    state.player.x = WIDTH - 2;
    state.player.y = 7;
    region().visited = true;
    log(`West into Region ${state.regionIndex + 1}/9: ${region().name}${region().changed ? " - changed since you passed" : ""}.`);
  } else if (state.player.x >= WIDTH - 1 && state.regionIndex < 8) {
    state.regionIndex++;
    state.player.x = 1;
    state.player.y = 7;
    region().visited = true;
    log(`East into Region ${state.regionIndex + 1}/9: ${region().name}.`);
  } else if (state.player.x <= 0 && state.regionIndex === 0) {
    if (state.questDone) {
      state.over = true;
      state.won = true;
      state.outcome = `Quest complete (${state.world.quest.short}) and home through the changed pass in ${state.turn} turns with ${state.player.hp} HP left. Seed ${state.world.seed}. The gear you chose carried you both ways.`;
      log("Home. The mountain lets you go - this time.");
    } else {
      state.player.x = 1;
      log("The way home (<) is here, but the quest is not done. East, to Region 9.");
    }
  }
}

function interact() {
  if (state.over) return;
  const here = region().items.find((item) => item.x === state.player.x && item.y === state.player.y);
  const tile = tileAt(region(), state.player.x, state.player.y);
  if (here && here.quest) {
    region().items = region().items.filter((item) => item !== here);
    log("You take the Sun Relic (*). It is warm, and heavier than it looks.");
    completeQuest();
    endTurn();
    return;
  }
  if (here) {
    if (state.pack.length < PACK_LIMIT) {
      takeGear(here);
      endTurn();
    } else {
      state.pendingSwap = here;
      log(`Pack full. ${GEAR[here.gear].name} or what you already carry? Press 1-3 to drop a slot, Esc to leave it.`);
      draw();
    }
    return;
  }
  if (tile === "&") {
    const needed = hasGear("lantern") ? 1 : 3;
    state.channel++;
    if (state.channel >= needed) {
      region().tiles[state.player.y][state.player.x] = ".";
      log(hasGear("lantern") ? "Ember light eats the curse in one turn." : "Three turns of chanting while the wraiths circled. The curse breaks.");
      completeQuest();
    } else {
      log(`Channelling at the altar (${state.channel}/${needed}). ${hasGear("lantern") ? "" : "An Ember Lantern would do this in 1 turn. "}Hold your ground.`);
      hurt(1, "The curse lashes back.");
    }
    endTurn();
    return;
  }
  if (tile === "A") {
    if (!hasGear("rope")) {
      log("A rope anchor (A). With Rope & Pitons, E crosses the chasm here, away from the spitters' bridge.");
      return;
    }
    // Cross to the matching anchor on the other side of the chasm.
    state.player.x = state.player.x < WIDTH / 2 ? 24 : 10;
    log("Rope & Pitons: you swing the chasm at the anchor, under no one's spit. A pack slot well spent.");
    endTurn();
    return;
  }
  if (tile === "?") {
    log(`Carved clue: ${state.world.clue}`);
    draw();
    return;
  }
  log("Nothing to use here. Gear glyphs, ?, &, A and * answer to E.");
  draw();
}

function takeGear(item) {
  region().items = region().items.filter((entry) => entry !== item);
  const def = GEAR[item.gear];
  state.pack.push({ id: item.gear, uses: def.uses });
  log(`Taken: ${def.name} (${state.pack.length}/${PACK_LIMIT}). ${def.blurb}`);
}

function dropSlot(index) {
  const item = state.pendingSwap;
  if (!item) return false;
  const dropped = state.pack[index];
  state.pack.splice(index, 1);
  region().items.push({ gear: dropped.id, x: state.player.x, y: state.player.y });
  log(`You leave the ${GEAR[dropped.id].name} here. If the return needs it, it will be waiting - if you can reach it.`);
  state.pendingSwap = null;
  takeGear(item);
  endTurn();
  return true;
}

function useGear(index) {
  if (state.pendingSwap) {
    dropSlot(index);
    return;
  }
  const item = state.pack[index];
  if (!item || state.over) return;
  const def = GEAR[item.id];
  if (def.kind === "passive") {
    log(`${def.name}: ${def.blurb} It works by being carried - that is the cost.`);
    draw();
    return;
  }
  if (item.id === "poultice") {
    if (state.player.hp >= state.player.maxHp) {
      log("Full HP. Saving the poultice is also a decision.");
      draw();
      return;
    }
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
    log(`Poultice used. HP ${state.player.hp}/${state.player.maxHp}.`);
  } else if (item.id === "bait") {
    state.bait = { region: state.regionIndex, x: state.player.x, y: state.player.y, turns: 2 };
    let distracted = 0;
    for (const foe of region().foes) {
      if (foe.alive && (foe.id === "wolf" || foe.id === "beast")) {
        foe.distracted = 2;
        distracted++;
      }
    }
    log(distracted ? `Salt bait thrown. ${distracted} beast${distracted > 1 ? "s chase" : " chases"} it for 2 turns. Move now.` : "Salt bait thrown, but no wolf or beast is here to care.");
  } else if (item.id === "bell") {
    let stunned = 0;
    for (const foe of region().foes) {
      if (foe.alive && distance(foe, state.player) <= 3) {
        foe.stunned = Math.max(foe.stunned, 1);
        stunned++;
      }
    }
    log(stunned ? `The Shrine Bell tolls. ${stunned} foe${stunned > 1 ? "s are" : " is"} stunned for a turn.` : "The bell tolls to empty air.");
  }
  item.uses--;
  if (item.uses <= 0) {
    state.pack.splice(index, 1);
    log(`${def.name} is spent. A pack slot opens - what will you fill it with?`);
  }
  endTurn();
}

// --- Foe turns ------------------------------------------------------------

// A telegraphed line can be turned against the foes themselves: the first
// other foe standing in it takes the strike instead of empty ground.
function crossfireVictim(foe, intent) {
  if (intent.kind !== "pounce" && intent.kind !== "spit") return null;
  let x = foe.x + Math.sign(intent.x - foe.x);
  let y = foe.y + Math.sign(intent.y - foe.y);
  while (true) {
    const victim = foeAt(region(), x, y);
    if (victim && victim !== foe) return victim;
    if (x === intent.x && y === intent.y) return null;
    x += Math.sign(intent.x - foe.x);
    y += Math.sign(intent.y - foe.y);
  }
}

function foeTurns() {
  for (const foe of region().foes) {
    if (!foe.alive || state.over) continue;
    if (foe.stunned > 0) {
      foe.stunned--;
      log(`The ${foe.name} shakes its head, stunned. Free turn - use it.`);
      continue;
    }
    if (foe.distracted > 0) {
      foe.distracted--;
      if (state.bait) {
        const step = stepToward(foe, state.bait, region());
        if (step && !(step.x === state.player.x && step.y === state.player.y)) {
          foe.x = step.x;
          foe.y = step.y;
        }
      }
      continue;
    }
    const intent = foe.intent;
    if (intent && intent.x !== undefined) {
      if (state.player.x === intent.x && state.player.y === intent.y) {
        let damage = intent.damage;
        if (foe.id === "wraith" && hasGear("lantern")) damage = Math.ceil(damage / 2);
        hurt(damage, `The ${foe.name}'s telegraphed ${intent.kind} lands on !.`);
        if (intent.kind === "slam" && !state.braced && !state.over) {
          const pushX = state.player.x + Math.sign(state.player.x - foe.x);
          const pushY = state.player.y + Math.sign(state.player.y - foe.y);
          if (!isSolid(tileAt(region(), pushX, pushY)) && !foeAt(region(), pushX, pushY)) {
            state.player.x = pushX;
            state.player.y = pushY;
            log("The slam knocks you back a tile. Bracing would have held your ground.");
          }
        }
      } else if (crossfireVictim(foe, intent)) {
        const victim = crossfireVictim(foe, intent);
        victim.hp -= intent.damage;
        log(`Crossfire! The ${foe.name}'s ${intent.kind} hits the ${victim.name} for ${intent.damage}. Lining foes up is a weapon.`);
        if (intent.kind === "pounce") foe.stunned = Math.max(foe.stunned, 1);
        if (victim.hp <= 0) {
          victim.alive = false;
          log(`The ${victim.name} is driven off by its own side.`);
          if (victim.id === "beast") completeQuest();
        }
      } else if (intent.kind === "pounce") {
        const beyondX = intent.x + Math.sign(intent.x - foe.x);
        const beyondY = intent.y + Math.sign(intent.y - foe.y);
        foe.x = intent.x;
        foe.y = intent.y;
        if (isSolid(tileAt(region(), beyondX, beyondY))) {
          foe.stunned = 2;
          log(`You sidestepped! The ${foe.name} crashes into rock and stuns itself for 2 turns. That was the choice the ! offered.`);
        } else {
          log(`The ${foe.name} pounces onto empty !. You read the telegraph.`);
        }
      } else {
        log(`The ${foe.name}'s ${intent.kind} hits empty !. Cover and footwork beat armour.`);
      }
      continue;
    }
    // No telegraphed strike: close the distance.
    if (distance(foe, state.player) > 1) {
      const step = stepToward(foe, state.player, region());
      if (step && !(step.x === state.player.x && step.y === state.player.y)) {
        foe.x = step.x;
        foe.y = step.y;
        if (tileAt(region(), foe.x, foe.y) === "^") {
          foe.hp -= 2;
          log(`The ${foe.name} blunders into scree (^) and takes 2. Terrain fights for whoever plans.`);
          if (foe.hp <= 0) {
            foe.alive = false;
            log(`The ${foe.name} is driven off by the mountain itself.`);
            if (foe.id === "beast") completeQuest();
          }
        }
      }
    }
  }
}

function windPush() {
  if (state.regionIndex !== 5 || state.over) return;
  if (hasGear("cloak")) {
    log("The Wind Cloak sheds the gust. Still air, for you.");
    return;
  }
  if (state.braced) {
    log("Braced against the wind. You hold your tile.");
    return;
  }
  const dy = state.world.windDir;
  const shelter = tileAt(region(), state.player.x, state.player.y - dy);
  if (shelter === "#" || shelter === "T") {
    log("Rock at your back: the wind cannot move you.");
    return;
  }
  const nextY = state.player.y + dy;
  if (!isSolid(tileAt(region(), state.player.x, nextY)) && !foeAt(region(), state.player.x, nextY)) {
    state.player.y = nextY;
    log(`Wind shoves you ${dy > 0 ? "south" : "north"}. Cloak, brace, or rock shelter would stop it.`);
    if (tileAt(region(), state.player.x, state.player.y) === "^") hurt(2, "Blown into scree (^).");
  }
}

function endTurn() {
  if (state.over) {
    draw();
    return;
  }
  state.turn++;
  foeTurns();
  windPush();
  if (state.bait) {
    state.bait.turns--;
    if (state.bait.turns <= 0) state.bait = null;
  }
  state.braced = false;
  state.carefulStep = false;
  refreshIntents();
  draw();
}

// --- Input ----------------------------------------------------------------

const MOVES = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};

document.addEventListener("keydown", (event) => {
  if (event.target === seedInput) return;
  const key = event.key;
  if (key === "r" || key === "R") {
    newGame(state.world.seed);
    return;
  }
  if (key === "n" || key === "N") {
    newGame(`mountain-${Math.floor(Math.random() * 100000)}`);
    return;
  }
  if (state.pendingSwap && key === "Escape") {
    log(`You leave the ${GEAR[state.pendingSwap.gear].name}. The pack you have is the plan you chose.`);
    state.pendingSwap = null;
    draw();
    return;
  }
  if (["1", "2", "3"].includes(key)) {
    useGear(Number(key) - 1);
    return;
  }
  if (MOVES[key]) {
    event.preventDefault();
    tryMove(MOVES[key][0], MOVES[key][1]);
    return;
  }
  if (key === "." || key === " ") {
    event.preventDefault();
    log("You wait, watching the ! marks. Waiting is a move.");
    endTurn();
    return;
  }
  if (key === "b" || key === "B") {
    state.braced = true;
    log("Braced: half damage, no knockback, no wind push, careful step on ice next move.");
    endTurn();
    // Bracing protected through that foe turn; the next step stays careful.
    state.carefulStep = true;
    draw();
    return;
  }
  if (key === "e" || key === "E" || key === "Enter") {
    interact();
  }
});

document.getElementById("new-run").addEventListener("click", () => newGame(seedInput.value.trim() || "mountain-1"));
document.getElementById("random-run").addEventListener("click", () =>
  newGame(`mountain-${Math.floor(Math.random() * 100000)}`)
);

// --- Screenshot staging ---------------------------------------------------
// ?shot=1..4 stages real game states with the game's own code, so the
// screenshots show the encounter choice, the quest, the goal and the return.
function stageShot(shot) {
  if (shot === "1") {
    // Ordinary encounter, mid-pass: a wolf pounce telegraphed, pack full.
    state.regionIndex = 2;
    state.player = { x: 17, y: 8, hp: 11, maxHp: PLAYER_MAX_HP };
    state.pack = [{ id: "cleats" }, { id: "bait", uses: 2 }, { id: "poultice", uses: 1 }];
    state.turn = 23;
    const foes = region().foes;
    foes[0].x = 13; foes[0].y = 8; foes[0].alive = true;
    foes[1].x = 20; foes[1].y = 12; foes[1].alive = true;
    state.log = [
      "Region 3/9 Ice Gully. The wolf marks your tile: !",
      "Sidestep: it crashes into the rock behind you. Brace: take 2. Bait: spend a use. Three answers, one turn.",
      "Pack is full (3/3): every tool carried is another tool left behind.",
    ];
  } else if (shot === "2") {
    state.log = [
      "You are @. Nine regions lie east; the way home (<) is behind you.",
      `Quest: ${state.world.quest.short}. The clue is true - plan the pack around it.`,
      "Gear answers danger: cleats hold ice, lantern lights dark, rope skips the bridge, cloak stops wind.",
    ];
  } else if (shot === "3") {
    state.regionIndex = 8;
    state.player = { x: 18, y: 7, hp: 9, maxHp: PLAYER_MAX_HP };
    state.pack = [{ id: "lantern" }, { id: "wedge" }, { id: "poultice", uses: 1 }];
    state.turn = 61;
    state.log = [
      "Region 9/9 Summit Hollow. The quest waits on the east side.",
      "You left the cleats and cloak behind for the lantern and wedge. The return will test that choice.",
      "Finish the quest, then cross the changed pass home. Death ends the run.",
    ];
  } else if (shot === "4") {
    completeQuest();
    state.regionIndex = 4;
    state.player = { x: 22, y: 7, hp: 8, maxHp: PLAYER_MAX_HP };
    region().foes[0].x = 19;
    region().foes[0].y = 7;
    state.pack = [{ id: "lantern" }, { id: "wedge" }, { id: "bait", uses: 1 }];
    state.turn = 84;
    state.log = [
      "RETURN: Region 5's centre arch collapsed into rubble (%).",
      "Long south loop, or Wedge through X and the hall. Your pack decides.",
      "Avalanche, cracked ice, reversed wind, night wolves: the pass changed. Reach < in Region 1.",
    ];
  }
  refreshIntents();
  draw();
}

newGame(seedFromUrl());
const shot = shotFromUrl();
if (shot) stageShot(shot);
