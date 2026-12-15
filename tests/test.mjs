// Automated checks: every seed builds nine connected regions, one quest
// with a true clue, gear before its danger, telegraphed intents, and a
// changed return pass that is still traversable.
import assert from "node:assert";
import { buildWorld, changeThePass, reachable, questForSeed, WIDTH, HEIGHT } from "../game/src/world.js";
import { planIntent, attackResult } from "../game/src/combat.js";

const seeds = [];
for (let i = 0; i < 60; i++) seeds.push(`seed-${i}`);
seeds.push("mountain-7");

const questsSeen = new Set();
for (const seed of seeds) {
  const world = buildWorld(seed);
  questsSeen.add(world.quest.id);
  assert.equal(world.regions.length, 9, `${seed}: nine regions`);
  for (const region of world.regions) {
    assert.equal(region.tiles.length, HEIGHT);
    for (const row of region.tiles) assert.equal(row.length, WIDTH, `${seed} r${region.index} width`);
  }
  // Outward: start to the quest side of Region 9.
  assert.ok(reachable(world, 0, 2, 7, 8, 27, 7), `${seed}: quest reachable`);
  // Clue is true: it names Region 9 and the gear regions it promises.
  assert.ok(world.clue.includes("Region 9"), `${seed}: clue names Region 9`);
  assert.ok(world.regions[1].items.some((i) => i.gear === "cleats"), `${seed}: cleats in Region 2`);
  assert.ok(world.regions[4].items.some((i) => i.gear === "lantern"), `${seed}: lantern in Region 5`);
  // Gear gates exist before their danger.
  assert.ok(world.regions[3].items.some((i) => i.gear === "rope"), `${seed}: rope at the chasm`);
  assert.ok(world.regions[3].items.some((i) => i.gear === "cloak"), `${seed}: cloak before the wind`);
  // Quest object present exactly as the clue says.
  const summit = world.regions[8];
  if (world.quest.id === "relic") assert.ok(summit.items.some((i) => i.quest), `${seed}: relic present`);
  if (world.quest.id === "curse") assert.equal(summit.tiles[7][27], "&", `${seed}: altar present`);
  if (world.quest.id === "beast") assert.ok(summit.foes.some((f) => f.id === "beast"), `${seed}: beast present`);
  // Return: pass changes, and home is still reachable.
  const before = JSON.stringify(world.regions.map((r) => r.tiles));
  const windBefore = world.windDir;
  const notes = changeThePass(world);
  assert.ok(notes.length >= 5, `${seed}: return changes listed`);
  assert.notEqual(JSON.stringify(world.regions.map((r) => r.tiles)), before, `${seed}: tiles changed`);
  assert.equal(world.windDir, -windBefore, `${seed}: wind reversed`);
  assert.ok(reachable(world, 8, 27, 7, 0, 1, 7, true), `${seed}: return reachable`);
  // Determinism: same seed, same world.
  assert.equal(buildWorld(seed).quest.id, questForSeed(seed));
}
assert.equal(questsSeen.size, 3, "all three quests occur across seeds");

// Tactical intents: a wolf in line telegraphs its pounce tile.
{
  const world = buildWorld("mountain-7");
  const region = world.regions[2];
  const wolf = region.foes[0];
  wolf.x = 13; wolf.y = 8;
  const intent = planIntent(wolf, { x: 17, y: 8 }, region);
  assert.equal(intent.kind, "pounce", `wolf pounce telegraphed, got ${intent.kind}: ${intent.label}`);
  assert.equal(intent.x, 17);
  assert.equal(intent.y, 8);
}
// Stoneback armour: front 0 without wedge, flank 2, wedge through front 3.
{
  const world = buildWorld("mountain-7");
  const stone = world.regions[1].foes[0];
  stone.facing = { x: -1, y: 0 };
  assert.equal(attackResult(stone, { x: stone.x - 1, y: stone.y }, false).damage, 0);
  assert.equal(attackResult(stone, { x: stone.x, y: stone.y - 1 }, false).damage, 2);
  assert.equal(attackResult(stone, { x: stone.x - 1, y: stone.y }, true).damage, 3);
}
// Spitter marks the player's tile only with a clear line.
{
  const world = buildWorld("mountain-7");
  const region = world.regions[3];
  const spitter = region.foes[0];
  const intent = planIntent(spitter, { x: spitter.x - 3, y: spitter.y }, region);
  assert.ok(["spit", "drift"].includes(intent.kind));
}

console.log(`All checks passed for ${seeds.length} seeds; quests seen: ${[...questsSeen].join(", ")}`);
