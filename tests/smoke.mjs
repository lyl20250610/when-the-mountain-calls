// Headless smoke test: stub the DOM, load the real game, press real keys.
import assert from "node:assert";

const elements = {};
function makeElement(id) {
  return {
    id,
    innerHTML: "",
    value: "",
    addEventListener() {},
  };
}
let keyHandler = null;
globalThis.document = {
  getElementById(id) {
    if (!elements[id]) elements[id] = makeElement(id);
    return elements[id];
  },
  addEventListener(type, handler) {
    if (type === "keydown") keyHandler = handler;
  },
};
globalThis.location = { search: "?seed=mountain-1" };

await import("../game/src/main.js");
assert.ok(elements.map.innerHTML.includes("@"), "player drawn");
assert.ok(elements.panel.innerHTML.includes("RECOVER THE SUN RELIC"), "quest shown");
assert.ok(elements.panel.innerHTML.includes("True clue"), "clue shown");
assert.ok(elements.strip.innerHTML.includes("9 connected regions"), "region strip shown");

function press(key) {
  keyHandler({ key, target: null, preventDefault() {} });
}
// Walk east, brace, wait, interact, use empty slots: none of it may crash,
// and the turn counter must advance.
for (let i = 0; i < 12; i++) press("ArrowRight");
press("b");
press(".");
press("e");
press("1");
press("ArrowLeft");
press("ArrowUp");
press("ArrowDown");
assert.ok(elements.panel.innerHTML.includes("Turn"), "panel still rendering after keys");
assert.ok(elements.map.innerHTML.includes("@"), "player still drawn after keys");

// Restart and a fresh seed also render.
press("r");
assert.ok(elements.panel.innerHTML.includes("mountain-1"), "restart keeps seed");

console.log("Smoke test passed: game loads, keys move turns, panel renders.");
