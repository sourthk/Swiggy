// Tag-and-tick split engine. All money is handled in paise (integers) so every
// share adds up exactly to the bill Swiggy returns - no lost or extra paisa.

export const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
export const fromPaise = (p) => p / 100;

// Split `total` paise across ids by weight, largest-remainder method.
export function allocate(total, weights) {
  const ids = Object.keys(weights);
  const out = Object.fromEntries(ids.map((id) => [id, 0]));
  if (!ids.length || !total) return out;
  let w = ids.map((id) => Math.max(0, Number(weights[id]) || 0));
  let sum = w.reduce((a, b) => a + b, 0);
  if (sum <= 0) { w = ids.map(() => 1); sum = ids.length; }
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(total);
  const raw = w.map((x) => (abs * x) / sum);
  const floor = raw.map(Math.floor);
  let left = abs - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - floor[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; k < left; k++) floor[order[k % order.length][1]] += 1;
  ids.forEach((id, i) => { out[id] = sign * floor[i]; });
  return out;
}

const equalWeights = (ids) => Object.fromEntries(ids.map((id) => [id, 1]));

// Split one item line between the people tagged to it.
export function splitItem(item) {
  const total = toPaise(item.unitPrice) * (item.qty || 1);
  const tags = item.tags || [];
  if (!tags.length) return { shares: {}, total, unassigned: total, problem: 'Not tagged to anyone yet' };
  if (item.mode === 'percent') {
    const pct = Object.fromEntries(tags.map((id) => [id, Number(item.custom?.[id]) || 0]));
    const sum = Object.values(pct).reduce((a, b) => a + b, 0);
    return { shares: allocate(total, pct), total, unassigned: 0, problem: Math.abs(sum - 100) > 0.01 ? `Percentages add up to ${sum}%, not 100%` : null };
  }
  if (item.mode === 'amount') {
    const shares = {};
    let given = 0;
    for (const id of tags) { shares[id] = toPaise(item.custom?.[id] || 0); given += shares[id]; }
    const diff = total - given;
    return { shares, total, unassigned: diff, problem: diff !== 0 ? `₹${fromPaise(Math.abs(diff)).toFixed(2)} ${diff > 0 ? 'still unassigned' : 'over the item price'}` : null };
  }
  return { shares: allocate(total, equalWeights(tags)), total, unassigned: 0, problem: null };
}

// How an extra (fees / taxes / discount) is split, per section.
function splitExtra(amount, rule, ctx) {
  const { sectionPeople, orderPeople, itemShares, hostId, pickId } = ctx;
  if (!amount) return {};
  switch (rule) {
    case 'host': return { [hostId]: amount };
    case 'one': return { [pickId || hostId]: amount };
    case 'squad': return allocate(amount, equalWeights(orderPeople));
    case 'proportional': return allocate(amount, Object.fromEntries(sectionPeople.map((id) => [id, itemShares[id] || 0])));
    case 'section':
    default: return allocate(amount, equalWeights(sectionPeople));
  }
}

export const RULES = {
  fees: [
    { id: 'section', label: 'Only people who ordered from that place', short: 'Split by who ordered there' },
    { id: 'squad', label: 'Everyone in the order, equally', short: 'Everyone equally' },
    { id: 'proportional', label: 'By how much each person ordered', short: 'By order size' },
    { id: 'host', label: 'I cover it', short: 'Host covers' },
  ],
  taxes: [
    { id: 'proportional', label: 'By how much each person ordered', short: 'By order size' },
    { id: 'section', label: 'Equally, among people who ordered there', short: 'Equally' },
    { id: 'host', label: 'I cover it', short: 'Host covers' },
  ],
  discount: [
    { id: 'proportional', label: 'By how much each person ordered', short: 'By order size' },
    { id: 'section', label: 'Equally, among people who ordered there', short: 'Equally' },
    { id: 'one', label: 'Give it all to one person', short: 'To one person' },
  ],
};

/**
 * sections: [{ id, title, kind: 'food'|'im', items: [{key,name,unitPrice,qty,tags,mode,custom}],
 *              bill: { lines:[{label, amount, kind:'fee'|'tax'|'discount'}], toPay } | null,
 *              estimateTaxRate }]
 * rules: { fees, taxes, discount, discountTo }
 */
export function computeShares({ sections, memberIds, hostId, rules }) {
  const members = Object.fromEntries(memberIds.map((id) => [id, { items: 0, fees: 0, taxes: 0, discount: 0, total: 0, bySection: {} }]));
  const problems = [];
  const sectionTotals = {};

  // who is in the order at all (anyone tagged anywhere)
  const orderSet = new Set();
  for (const s of sections) for (const it of s.items) for (const id of it.tags || []) orderSet.add(id);
  const orderPeople = memberIds.filter((id) => orderSet.has(id));

  for (const s of sections) {
    const itemShares = {};
    let itemTotal = 0;
    for (const it of s.items) {
      const r = splitItem(it);
      itemTotal += r.total;
      if (r.problem) problems.push(`${it.name}: ${r.problem}`);
      for (const [id, p] of Object.entries(r.shares)) itemShares[id] = (itemShares[id] || 0) + p;
    }
    const sectionPeople = memberIds.filter((id) => (itemShares[id] || 0) > 0);

    let fees = 0; let taxes = 0; let discount = 0;
    // extraLines = sponsored campus offers layered on top of Swiggy's own bill
    const extra = s.extraLines || [];
    const extraTotal = extra.reduce((a, l) => a + toPaise(l.amount), 0);
    const lines = [...(s.bill?.lines || []), ...extra];
    for (const l of lines) {
      const p = toPaise(l.amount);
      if (l.kind === 'discount' || p < 0) discount += -Math.abs(p);
      else if (l.kind === 'tax') taxes += p;
      else if (l.kind === 'fee') fees += p;
    }
    let toPay;
    if (s.bill && s.bill.toPay != null) {
      toPay = toPaise(s.bill.toPay) + extraTotal;
      // Swiggy rounds the final bill; put the rounding with taxes so totals match exactly
      const rounding = toPay - (itemTotal + fees + taxes + discount);
      taxes += rounding;
    } else {
      taxes = Math.round(itemTotal * (s.estimateTaxRate ?? 0));
      toPay = itemTotal + fees + taxes + discount;
    }
    sectionTotals[s.id] = { itemTotal, fees, taxes, discount, toPay, estimated: !(s.bill && s.bill.toPay != null) };

    const ctx = { sectionPeople: sectionPeople.length ? sectionPeople : [hostId], orderPeople: orderPeople.length ? orderPeople : [hostId], itemShares, hostId, pickId: rules.discountTo };
    const feeSplit = splitExtra(fees, rules.fees, ctx);
    const taxSplit = splitExtra(taxes, rules.taxes, ctx);
    const discSplit = splitExtra(discount, rules.discount, ctx);

    for (const id of memberIds) {
      const row = { items: itemShares[id] || 0, fees: feeSplit[id] || 0, taxes: taxSplit[id] || 0, discount: discSplit[id] || 0 };
      row.total = row.items + row.fees + row.taxes + row.discount;
      if (!row.total && !row.items) continue;
      const m = members[id];
      m.bySection[s.id] = row;
      m.items += row.items; m.fees += row.fees; m.taxes += row.taxes; m.discount += row.discount; m.total += row.total;
    }
  }

  const grandTotal = Object.values(sectionTotals).reduce((a, b) => a + b.toPay, 0);
  const sumShares = Object.values(members).reduce((a, b) => a + b.total, 0);
  return { members, sectionTotals, grandTotal, balanced: grandTotal === sumShares, problems };
}
