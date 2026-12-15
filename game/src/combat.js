// Combat tactics: every foe telegraphs its next strike on the map (!),
// so an ordinary encounter is a choice, never a dice roll you cannot see.
import { tileAt, isSolid } from "./world.js";

export function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function lineClear(region, from, to) {
  let x = from.x;
  let y = from.y;
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx !== 0 && dy !== 0) return false; // only straight lines are telegraphed
  while (x !== to.x || y !== to.y) {
    x += dx;
    y += dy;
    if (x === to.x && y === to.y) break;
    if (isSolid(tileAt(region, x, y))) return false;
  }
  return true;
}

export function aligned(a, b) {
  return a.x === b.x || a.y === b.y;
}

// Decide what a foe will do next turn. The result is shown to the player
// before they act: that preview is the tactical heart of the game.
export function planIntent(foe, player, region) {
  if (!foe.alive) return null;
  if (foe.stunned > 0) return { kind: "stunned", label: `${foe.name} is stunned and will miss a turn.` };
  if (foe.distracted > 0) return { kind: "distracted", label: `${foe.name} is chasing the salt bait, not you.` };
  const dist = distance(foe, player);
  // A Stoneback commits to its facing once you are adjacent, so circling
  // to its side really does expose the unarmoured flank next turn.
  if (foe.id !== "stoneback" || dist > 1) {
    foe.facing = {
      x: Math.sign(player.x - foe.x),
      y: Math.sign(player.y - foe.y),
    };
  }
  if (foe.id === "wolf" || foe.id === "beast") {
    const verb = foe.id === "beast" ? "CHARGE" : "POUNCE";
    if (aligned(foe, player) && dist >= 2 && dist <= 5 && lineClear(region, foe, player)) {
      return {
        kind: "pounce",
        x: player.x,
        y: player.y,
        damage: foe.damage,
        label: `${foe.name} will ${verb} onto ! for ${foe.damage}. Sidestep: it may crash and stun itself. Or brace, or throw bait.`,
      };
    }
    if (dist === 1) {
      return {
        kind: "bite",
        x: player.x,
        y: player.y,
        damage: foe.damage,
        label: `${foe.name} will BITE ! for ${foe.damage}. Step away, brace, or finish it first.`,
      };
    }
    return { kind: "stalk", label: `${foe.name} stalks closer. Keep a rock at your back or break its line.` };
  }
  if (foe.id === "stoneback") {
    if (dist === 1) {
      return {
        kind: "slam",
        x: player.x,
        y: player.y,
        damage: foe.damage,
        label: `Stoneback will SLAM ! for ${foe.damage} and knock you back. Its front is armoured: flank it, or let it slam empty scree.`,
      };
    }
    return {
      kind: "advance",
      label: "Stoneback advances, armoured front toward you. Circle to its side; frontal hits do 0 without the Wedge.",
    };
  }
  // Spitter and wraith: ranged, marked tile, cover matters.
  if (dist <= 6 && aligned(foe, player) && lineClear(region, foe, player)) {
    const verb = foe.id === "wraith" ? "DRAIN" : "SPIT";
    return {
      kind: "spit",
      x: player.x,
      y: player.y,
      damage: foe.damage,
      label: `${foe.name} will ${verb} at ! for ${foe.damage}. Move off the mark or put pine/rock between you.`,
    };
  }
  if (dist === 1) {
    return {
      kind: "bite",
      x: player.x,
      y: player.y,
      damage: foe.damage,
      label: `${foe.name} will strike ! for ${foe.damage}.`,
    };
  }
  return { kind: "drift", label: `${foe.name} repositions for a clear line. Deny it the row and column.` };
}

// Where a player's bump attack lands, and whether armour eats it.
export function attackResult(foe, player, hasWedge) {
  if (foe.id !== "stoneback") return { damage: 2, note: "" };
  const fromFront =
    Math.sign(player.x - foe.x) === foe.facing.x &&
    Math.sign(player.y - foe.y) === foe.facing.y;
  if (fromFront && !hasWedge) {
    return { damage: 0, note: "Clang! The Stoneback's armoured front eats the hit. Flank it or bring the Wedge." };
  }
  if (fromFront && hasWedge) {
    return { damage: 3, note: "The Iron Wedge bites through the armoured front!" };
  }
  return { damage: 2, note: "A clean hit on the Stoneback's unarmoured side." };
}

export function foeAt(region, x, y) {
  return region.foes.find((foe) => foe.alive && foe.x === x && foe.y === y) || null;
}

// One greedy step toward a target, respecting terrain (wraiths drift).
export function stepToward(foe, target, region) {
  const options = [
    { x: foe.x + Math.sign(target.x - foe.x), y: foe.y },
    { x: foe.x, y: foe.y + Math.sign(target.y - foe.y) },
    { x: foe.x, y: foe.y - Math.sign(target.y - foe.y) },
    { x: foe.x - Math.sign(target.x - foe.x), y: foe.y },
  ];
  for (const spot of options) {
    if (spot.x === foe.x && spot.y === foe.y) continue;
    const tile = tileAt(region, spot.x, spot.y);
    if (isSolid(tile) && !(foe.id === "wraith" && tile === "%")) continue;
    if (foeAt(region, spot.x, spot.y)) continue;
    return spot;
  }
  return null;
}
