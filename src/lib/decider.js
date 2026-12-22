// The squad "AI Decider" - a rules-based recommender that runs on live Swiggy
// menus. No API key, no cost, same answer every time for the same menus.
// Production version: swap scoreItem() for Swiggy's own recommendation models.

const MAIN_RE = /biryani|pizza|mandi|kepsa|pasta|bowl|roll|wrap|burger|thali|noodle|fried rice|meal|combo|slice|loaded|pizza/i;
const SIDE_RE = /garlic|bread stick|dip|fries|kebab|samosa|taco|quesadilla|galauti|shaami|dessert|brownie|lava|raita|baida|paneer tikka \(|starter/i;
const BAN_RE = /pack of|platter|myop|large pizza|\b1 ?kg|\b2 ?kg|family|bucket|meri wali/i;

export const dietOk = (member, item) => (member.diet === 'veg' ? item.veg === true : true);

export function capFor(member, taxEstimate) {
  return Math.floor(member.budget / (1 + taxEstimate)) - 8; // small buffer for platform fees
}

function scoreItem(item, member, cuisineWord) {
  const name = `${item.name} ${item.category || ''} ${item.subcategory || ''}`.toLowerCase();
  let s = 0;
  if (member.craving && name.includes(member.craving.toLowerCase())) s += 6;
  if (cuisineWord && name.includes(cuisineWord)) s += 3;
  if (item.bestseller) s += 1.5;
  if (member.diet === 'nonveg' && item.veg === false) s += 2;
  return s;
}

const usable = (i) => i.price > 0 && !i.hasVariants && !BAN_RE.test(i.name);
const isMain = (i) => MAIN_RE.test(i.name) || MAIN_RE.test(i.category || '');
const isSide = (i) => SIDE_RE.test(i.name) || /side|starter|dip|dessert|beverage/i.test(`${i.category} ${i.subcategory}`);

function pickForMember(member, items, cap, cuisineWord, used) {
  const mains = items
    .filter((i) => usable(i) && isMain(i) && dietOk(member, i) && i.price <= cap)
    .map((i) => ({ i, s: scoreItem(i, member, cuisineWord) + (2 * i.price) / cap - 1.5 * (used.get(i.id) || 0) }))
    .sort((a, b) => b.s - a.s);
  if (!mains.length) return null;
  const main = mains[0].i;
  const picks = [{ item: main, why: reasonFor(main, member) }];
  let left = cap - main.price;
  if (left >= 60) {
    const sides = items
      .filter((i) => usable(i) && isSide(i) && !isMain(i) && dietOk(member, i) && i.price <= left && i.id !== main.id)
      .map((i) => ({ i, s: (i.bestseller ? 2 : 0) + (2 * i.price) / left - 1.5 * (used.get(i.id) || 0) }))
      .sort((a, b) => b.s - a.s);
    if (sides.length) { picks.push({ item: sides[0].i, why: 'fits what\'s left of the budget' }); left -= sides[0].i.price; }
  }
  const hay = `${main.name} ${main.category || ''} ${main.subcategory || ''}`.toLowerCase();
  return { picks, satisfied: member.craving ? hay.includes(member.craving) : true, spend: cap - left };
}

function reasonFor(item, member) {
  const n = `${item.name} ${item.category || ''} ${item.subcategory || ''}`.toLowerCase();
  if (member.craving && n.includes(member.craving)) return `craving ${member.craving}`;
  if (item.bestseller) return 'bestseller here';
  return member.diet === 'veg' ? 'best veg pick in budget' : 'best pick in budget';
}

function pickShared(a, b, items, capA, capB, cuisineWord, used) {
  const combined = { ...a, diet: a.diet === 'veg' || b.diet === 'veg' ? 'veg' : 'nonveg', craving: a.craving || b.craving };
  // each person pays half, so the smaller budget sets the limit
  const cap = 2 * Math.min(capA, capB);
  const options = items
    .filter((i) => usable(i) && isMain(i) && dietOk(combined, i) && i.price <= cap && i.price >= cap * 0.7)
    .map((i) => ({ i, s: scoreItem(i, combined, cuisineWord) + (3 * i.price) / cap - 1.5 * (used.get(i.id) || 0) }))
    .sort((x, y) => y.s - x.s);
  if (!options.length) return null;
  const main = options[0].i;
  const picks = [{ item: main, why: `${a.name} & ${b.name} share it`, shared: true }];
  let left = cap - main.price;
  if (left >= 80) {
    const sides = items
      .filter((i) => usable(i) && isSide(i) && !isMain(i) && dietOk(combined, i) && i.price <= left)
      .sort((x, y) => Number(y.bestseller) - Number(x.bestseller) || y.price - x.price);
    if (sides.length) { picks.push({ item: sides[0], why: 'a side to share', shared: true }); left -= sides[0].price; }
  }
  return { picks, satisfied: true, spend: cap - left };
}

// Build a plan for a set of members at one restaurant.
export function planAt(restaurant, menu, members, cuisineWord, taxEstimate, anchorItem = null) {
  const used = new Map();
  const lines = []; // { item, qty, tags, why }
  let fit = 0; let unfit = [];
  const done = new Set();
  // A dish the squad already picked (e.g. tapped from Trending) goes first:
  // to the pair who share, if they can eat it, else to whoever craves it most.
  if (anchorItem) {
    const pairLead = members.find((m) => m.shareWith && members.find((x) => x.id === m.shareWith));
    const partner = pairLead && members.find((x) => x.id === pairLead.shareWith);
    let tags = null; let why = 'your pick';
    if (pairLead && dietOk(pairLead, anchorItem) && dietOk(partner, anchorItem)) { tags = [pairLead.id, partner.id]; why = `your pick · ${pairLead.name} & ${partner.name} share it`; }
    else {
      const fan = members.find((m) => dietOk(m, anchorItem) && m.craving && anchorItem.name.toLowerCase().includes(m.craving)) || members.find((m) => dietOk(m, anchorItem));
      if (fan) tags = [fan.id];
    }
    if (tags) {
      lines.push({ item: anchorItem, qty: 1, tags, why, anchor: true });
      used.set(anchorItem.id, 1);
      tags.forEach((id) => done.add(id));
      fit += tags.length * 2;
    }
  }
  for (const m of members) {
    if (done.has(m.id)) continue;
    const partner = m.shareWith && members.find((x) => x.id === m.shareWith && !done.has(x.id));
    if (partner) {
      const r = pickShared(m, partner, menu.items, capFor(m, taxEstimate), capFor(partner, taxEstimate), cuisineWord, used);
      if (r) {
        r.picks.forEach((p) => { lines.push({ item: p.item, qty: 1, tags: [m.id, partner.id], why: p.why }); used.set(p.item.id, (used.get(p.item.id) || 0) + 1); });
        fit += 2 + (r.satisfied ? 2 : 0); done.add(m.id); done.add(partner.id); continue;
      }
    }
    const r = pickForMember(m, menu.items, capFor(m, taxEstimate), cuisineWord, used);
    done.add(m.id);
    if (!r) { unfit.push(m.id); continue; }
    r.picks.forEach((p) => { lines.push({ item: p.item, qty: 1, tags: [m.id], why: p.why }); used.set(p.item.id, (used.get(p.item.id) || 0) + 1); });
    fit += 1 + (r.satisfied ? 1 : 0);
  }
  // merge identical items for the same people into qty
  const merged = [];
  for (const l of lines) {
    const same = merged.find((x) => x.item.id === l.item.id && x.tags.join() === l.tags.join());
    if (same) same.qty += 1; else merged.push({ ...l });
  }
  return { restaurant, lines: merged, fit, unfit, itemTotal: merged.reduce((a, l) => a + l.item.price * l.qty, 0) };
}

/**
 * candidates: { [cuisineWord]: [{ restaurant, menu }] }
 * Returns { single, split } plans. `split` sends each member to the cuisine they voted/craved.
 */
// Anchored: one restaurant chosen already, one dish chosen already.
export function decideAnchored({ members, restaurant, menu, anchorItem, taxEstimate }) {
  return { single: planAt(restaurant, menu, members, null, taxEstimate, anchorItem), split: null };
}

export function decide({ members, winner, runnerUp, candidates, taxEstimate }) {
  const best = (cuisine, who) => {
    const plans = (candidates[cuisine] || []).map(({ restaurant, menu }) => planAt(restaurant, menu, who, cuisine, taxEstimate));
    plans.sort((a, b) => (a.unfit.length - b.unfit.length) || (b.fit - a.fit) || ((b.restaurant.rating || 0) - (a.restaurant.rating || 0)));
    return plans[0] || null;
  };
  const single = best(winner, members);
  let split = null;
  if (runnerUp) {
    const wantsRunner = members.filter((m) => m.vote === runnerUp || m.craving === runnerUp);
    const rest = members.filter((m) => !wantsRunner.includes(m));
    // keep share pairs together
    for (const m of [...wantsRunner]) {
      if (m.shareWith && !wantsRunner.find((x) => x.id === m.shareWith)) { wantsRunner.splice(wantsRunner.indexOf(m), 1); rest.push(m); }
    }
    if (wantsRunner.length && rest.length) {
      const a = best(winner, rest);
      const b = best(runnerUp, wantsRunner);
      if (a && b && !a.unfit.length && !b.unfit.length) split = [a, b];
    }
  }
  return { single, split };
}

// Instamart drinks: one big shared bottle if it suits the group, else singles.
export function pickDrinks(products, drinkers) {
  if (!drinkers.length) return null;
  const inStock = products.filter((p) => p.inStock && p.price);
  const big = inStock
    .filter((p) => /ltr|l\b/i.test(p.size || '') && !/x\s*[3-9]|x\s*1\d/i.test(p.size || '') && p.price <= 200)
    .sort((a, b) => b.price - a.price)[0];
  if (big && drinkers.length >= 3) return { product: big, qty: 1, tags: drinkers.map((d) => d.id), why: `one bottle, ${drinkers.length} of you share` };
  const single = inStock.filter((p) => p.price <= 40 && !/x\s*\d/i.test(p.size || '')).sort((a, b) => a.price - b.price)[0];
  if (single) return { product: single, qty: drinkers.length, tags: drinkers.map((d) => d.id), why: 'one each' };
  return big ? { product: big, qty: 1, tags: drinkers.map((d) => d.id), why: 'shared bottle' } : null;
}
