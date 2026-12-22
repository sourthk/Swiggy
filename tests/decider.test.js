import assert from 'node:assert/strict';
import * as P from '../server/parsers.js';
import { FIXTURES } from '../server/fixtures.js';
import { decide, pickDrinks } from '../src/lib/decider.js';
import { MEMBERS, DECIDER } from '../src/mockData.js';

const hob = P.parseMenu(FIXTURES.food_menu_815277);
const lp = P.parseMenu(FIXTURES.food_menu_1136931);
const rest = (id, name) => ({ id, name, rating: 4.2 });

const ADJ = MEMBERS; // no Instamart drinks: budgets are used as they are
const r = decide({
  members: ADJ, winner: 'biryani', runnerUp: 'pizza', taxEstimate: DECIDER.taxEstimate,
  candidates: { biryani: [{ restaurant: rest('815277', 'HOB'), menu: hob }], pizza: [{ restaurant: rest('1136931', "La Pino'z"), menu: lp }] },
});

const show = (plan) => plan.lines.map((l) => `${l.item.name} ₹${l.item.price} x${l.qty} → ${l.tags.join('+')} (${l.why})`).join('\n  ');
console.log('SINGLE at', r.single.restaurant.name, 'unfit:', r.single.unfit, '\n  ' + show(r.single));
assert.equal(r.single.unfit.length, 0, 'everyone should fit at HOB');
const priya = r.single.lines.filter((l) => l.tags.includes('priya'));
assert.ok(priya.every((l) => l.item.veg), 'Priya is veg');
const shared = r.single.lines.find((l) => l.tags.includes('sneha') && l.tags.includes('ananya'));
assert.ok(shared, 'Sneha and Ananya share a dish');

assert.ok(r.split, 'a two-restaurant plan should exist');
for (const p of r.split) console.log('SPLIT at', p.restaurant.name, '\n  ' + show(p));
const pizzaPlan = r.split.find((p) => p.restaurant.id === '1136931');
assert.ok(pizzaPlan.lines.some((l) => l.tags.includes('kabir')));

// budgets respected (incl. tax estimate)
for (const plan of [r.single, ...r.split]) {
  const per = {};
  for (const l of plan.lines) for (const id of l.tags) per[id] = (per[id] || 0) + (l.item.price * l.qty) / l.tags.length;
  for (const [id, v] of Object.entries(per)) {
    const m = ADJ.find((x) => x.id === id);
    assert.ok(v * (1 + DECIDER.taxEstimate) <= m.budget, `${id} over budget: ${v}`);
  }
}

console.log('decider tests passed');

// Anchored mode: trending biryani at HOB, Sneha & Ananya share it
import { decideAnchored } from '../src/lib/decider.js';
const anchorItem = hob.items.find((i) => i.id === '184410195'); // Chicken Tikka Kepsa Biryani 430g ₹379
const an = decideAnchored({ members: ADJ.map((m) => ({ ...m, budget: m.budget + 25 })), restaurant: rest('815277', 'HOB'), menu: hob, anchorItem, taxEstimate: DECIDER.taxEstimate });
console.log('ANCHORED', an.single.unfit, '\n  ' + show(an.single));
assert.equal(an.single.lines[0].item.id, '184410195');
assert.deepEqual(an.single.lines[0].tags, ['sneha', 'ananya']);
assert.equal(an.single.unfit.length, 0);
console.log('anchored decider test passed');
