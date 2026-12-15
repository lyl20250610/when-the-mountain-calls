// Rendering: coloured ASCII map plus a panel that always shows the seed,
// region, quest, true clue, gear and the nearest foe's telegraphed intent.
import { GEAR, PACK_LIMIT } from "./data.js";
import { WIDTH, HEIGHT } from "./world.js";

const TILE_CLASS = {
  "#": "rock",
  ".": "path",
  ",": "path dim",
  "~": "ice",
  "^": "scree",
  "=": "bridge",
  ":": "chasm",
  "T": "pine",
  "%": "rubble",
  "X": "cracked",
  "+": "door",
  "<": "home",
  "?": "clue",
  "*": "relic",
  "&": "altar",
  "A": "anchor",
};

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function dangerTiles(region) {
  const marks = new Map();
  for (const foe of region.foes) {
    if (!foe.alive || !foe.intent || foe.intent.x === undefined) continue;
    marks.set(`${foe.intent.x},${foe.intent.y}`, foe);
    // Draw the incoming line too, so the telegraph reads at a glance
    // even though the struck tile itself holds the player.
    if (foe.intent.kind === "pounce" || foe.intent.kind === "spit") {
      let x = foe.x + Math.sign(foe.intent.x - foe.x);
      let y = foe.y + Math.sign(foe.intent.y - foe.y);
      while (x !== foe.intent.x || y !== foe.intent.y) {
        marks.set(`${x},${y}`, foe);
        x += Math.sign(foe.intent.x - foe.x);
        y += Math.sign(foe.intent.y - foe.y);
      }
    }
  }
  return marks;
}

export function renderMap(state) {
  const region = state.world.regions[state.regionIndex];
  const danger = dangerTiles(region);
  const hasLantern = state.pack.some((item) => item.id === "lantern");
  const sight = state.regionIndex === 6 && !hasLantern ? 5 : 99;
  let html = "";
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const dist = Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y));
      if (dist > sight) {
        html += '<span class="tile dark"> </span>';
        continue;
      }
      let glyph = region.tiles[y][x];
      let cls = TILE_CLASS[glyph] || "path";
      const item = region.items.find((entry) => entry.x === x && entry.y === y);
      if (item) {
        glyph = item.quest ? "*" : GEAR[item.gear].glyph;
        cls = item.quest ? "relic" : "gear";
      }
      const foe = region.foes.find((entry) => entry.alive && entry.x === x && entry.y === y);
      if (foe) {
        glyph = foe.glyph;
        cls = foe.id === "beast" ? "beast" : "foe";
        if (foe.stunned > 0) cls += " stunned";
      }
      if (state.bait && state.bait.region === state.regionIndex && state.bait.x === x && state.bait.y === y) {
        glyph = "b";
        cls = "bait";
      }
      if (danger.has(`${x},${y}`) && !(state.player.x === x && state.player.y === y)) {
        glyph = "!";
        cls = "danger";
      }
      if (state.player.x === x && state.player.y === y) {
        glyph = "@";
        cls = danger.has(`${x},${y}`) ? "player in-danger" : "player";
      }
      html += `<span class="tile ${cls}">${escapeHtml(glyph)}</span>`;
    }
    html += "\n";
  }
  return html;
}

export function renderRegionStrip(state) {
  return state.world.regions
    .map((region, i) => {
      const here = i === state.regionIndex ? " here" : "";
      const changed = region.changed ? " changed" : "";
      const label = `${i + 1}${region.changed ? "*" : ""}`;
      return `<span class="region-chip${here}${changed}" title="${escapeHtml(region.name)}">${label}</span>`;
    })
    .join('<span class="region-link">-</span>');
}

export function renderPack(state) {
  const slots = [];
  for (let i = 0; i < PACK_LIMIT; i++) {
    const item = state.pack[i];
    if (item) {
      const uses = item.uses !== undefined ? ` (${item.uses} left)` : "";
      slots.push(
        `<div class="pack-slot filled"><b>${i + 1}. ${GEAR[item.id].glyph} ${escapeHtml(GEAR[item.id].name)}${uses}</b>` +
          `<span>${escapeHtml(GEAR[item.id].blurb)}</span></div>`
      );
    } else {
      slots.push(`<div class="pack-slot empty"><b>${i + 1}. - empty -</b><span>Room for one hard choice.</span></div>`);
    }
  }
  return slots.join("");
}

export function nearestIntent(state) {
  const region = state.world.regions[state.regionIndex];
  const live = region.foes.filter((foe) => foe.alive && foe.intent);
  if (!live.length) return null;
  const dangerRank = (foe) => (foe.intent.x !== undefined ? 0 : 1);
  live.sort(
    (a, b) =>
      dangerRank(a) - dangerRank(b) ||
      Math.abs(a.x - state.player.x) + Math.abs(a.y - state.player.y) -
        (Math.abs(b.x - state.player.x) + Math.abs(b.y - state.player.y))
  );
  return live[0];
}

export function renderPanel(state) {
  const region = state.world.regions[state.regionIndex];
  const quest = state.world.quest;
  const phase = state.questDone ? "RETURN: the pass has changed" : "OUTWARD: cross the pass";
  const hpBar = "#".repeat(Math.max(0, state.player.hp)) + "-".repeat(Math.max(0, state.player.maxHp - state.player.hp));
  const foe = nearestIntent(state);
  const intentHtml = foe
    ? `<div class="intent"><b>TACTICAL CHOICE - ${escapeHtml(foe.name)} (${foe.glyph}) HP ${foe.hp}/${foe.maxHp}</b>` +
      `<p>${escapeHtml(foe.intent.label)}</p></div>`
    : `<div class="intent calm"><b>NO FOE IN REACH</b><p>Plan your pack for the next region. Death ends the run.</p></div>`;
  const swapHtml = state.pendingSwap
    ? `<div class="swap"><b>PACK FULL (${PACK_LIMIT}/${PACK_LIMIT})</b>` +
      `<p>Take ${escapeHtml(GEAR[state.pendingSwap.gear].name)}? Press 1-3 to drop that slot, or Esc to leave it. ` +
      `What you leave behind is what the return journey will miss.</p></div>`
    : "";
  const endHtml = state.over
    ? `<div class="end ${state.won ? "won" : "lost"}"><b>${state.won ? "YOU CAME BACK DOWN" : "THE MOUNTAIN KEEPS YOU"}</b>` +
      `<p>${escapeHtml(state.outcome)}</p><p>Press R for a new run, N for a new seed.</p></div>`
    : "";
  return `
    <h1>WHEN THE MOUNTAIN CALLS</h1>
    <p class="sub">An original ASCII roguelike - decisions come from the gear you carry.</p>
    <div class="facts">
      <span>Seed <b>${escapeHtml(state.world.seed)}</b></span>
      <span>Region <b>${state.regionIndex + 1}/9 ${escapeHtml(region.name)}</b></span>
      <span>Turn <b>${state.turn}</b></span>
    </div>
    <div class="quest"><b>QUEST: ${escapeHtml(quest.title)}</b><p>${escapeHtml(state.questDone ? "Quest done. Return west through the changed pass to < in Region 1." : quest.goal)}</p>
    <p class="clue"><b>True clue:</b> ${escapeHtml(state.world.clue)}</p>
    <p class="phase">${phase}${state.regionIndex === 5 ? ` - wind pushes ${state.world.windDir > 0 ? "SOUTH v" : "NORTH ^"}` : ""}</p></div>
    <div class="hp">HP <b>${state.player.hp}/${state.player.maxHp}</b> <span class="hpbar">[${hpBar}]</span>${state.braced ? " <b>BRACED</b>" : ""}</div>
    ${intentHtml}
    ${swapHtml}
    ${endHtml}
    <h2>PACK ${state.pack.length}/${PACK_LIMIT} - choose what to carry</h2>
    ${renderPack(state)}
    <h2>LOG</h2>
    <div class="log">${state.log.slice(-6).map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>
    <p class="legend">Legend: @ you - ! telegraphed strike - ~ ice - ^ scree - : chasm - = bridge - A rope anchor - X cracked rock - % rubble - T pine cover - ? true clue - * relic - &amp; altar - w wolf - s stoneback - p spitter - h wraith - B beast - letters c/l/r/v/k/b/u/o are gear</p>
    <p class="controls">Move WASD/arrows (bump to attack) - . wait - B brace - E interact/pick up - 1-3 use gear - R restart - N new seed</p>
    <p class="credits">All ASCII art is original to this game; no external assets, no fork or port.</p>
  `;
}
