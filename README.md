# When the Mountain Calls: The ASCII Roguelike

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/lyl20250610/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/lyl20250610/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop-browser ASCII roguelike. You are `@`, crossing a seeded
mountain pass of **nine connected regions** on keyboard turns. Each seed sets
exactly one quest - **recover the Sun Relic, break the shrine curse, or drive
out the Great Beast** - and one **true clue** that names where it waits and
which gear answers which danger.

![An ordinary encounter: the wolf telegraphs its pounce](screenshots/1-encounter-choice.jpg)

## The tactical choice in every ordinary encounter

Every foe **telegraphs its next strike on the map** with a red `!` and a plain
sentence in the panel, before you act:

- **Ice Wolf / Great Beast** pounces or charges onto `!`. Sidestep so it
  crashes into rock and stuns itself, brace to halve it, or throw salt bait.
- **Stoneback** is armoured from the front (frontal hits do 0). Flank it,
  bait its slam onto empty scree, or carry the Iron Wedge through its front.
- **Pine Spitter / Toll Wraith** marks your tile, then spits. Move off the
  mark or put pine and rock between you; the Ember Lantern halves wraith drain.

Waiting, bracing and retreating are real moves. A telegraphed line can even
be turned on the foes themselves: step out and a pounce or spit that crosses
another foe hits that foe instead - lining enemies up is a weapon. No
ordinary fight is a dice roll you could not see coming.

## Decisions come from the gear you carry

Your pack holds **3 items, ever**. Ice Cleats, Ember Lantern, Rope & Pitons,
Iron Wedge, Wind Cloak, Salt Bait, Herbal Poultice, Shrine Bell - each gates
a danger (ice slides, dark caves, the chasm, cracked rock, the wind) and
each one carried is another left behind. Picking up a fourth forces a swap:
what you drop stays where you dropped it, waiting for the return journey.

![The quest, the true clue and the nine regions](screenshots/2-quest-and-clue.jpg)

## The pass changes on the way back

Finishing the quest changes the mountain: an avalanche buries Region 2's
detour, Region 3's ice cracks into holes, Region 5's hall collapses (the
cracked-rock shortcut matters now), embers flare in Region 7, the Region 6
wind reverses, and night wolves hunt Regions 4, 6 and 8. Reach `<` in
Region 1 to win. **Death ends the run**, and the outcome is reported.

![The quest in the Summit Hollow](screenshots/3-summit-quest.jpg)
![The changed pass on the return](screenshots/4-return-changed.jpg)

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open
http://localhost:8080. No network, no build step.

- Move: WASD / arrow keys (bump a foe to attack)
- `.` wait, `B` brace, `E` interact / pick up, `1`-`3` use gear
- `R` restart the seed, `N` new seed; type a seed in the box for a known pass
- `?seed=mountain-1` in the URL reproduces a pass exactly

## Structure

- `game/src/world.js` - nine regions, quest, true clue, the changed return
- `game/src/combat.js` - telegraphed intents and armour tactics
- `game/src/data.js` - gear, foes, quests, tile meanings
- `game/src/render.js` - coloured ASCII map and the always-visible panel
- `game/src/main.js` - keyboard turns, pack swaps, wind, ice, outcomes
- `game/src/rng.js` - deterministic seed PRNG and URL seed helpers
- `tests/test.mjs` - 61 seeds: connectivity, clue truth, return traversable

All ASCII art is original to this game; no external assets are used, and it
is not a fork or port of any existing roguelike. MIT licensed.
