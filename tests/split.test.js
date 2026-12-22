import assert from 'node:assert/strict';
import { computeShares, allocate } from '../src/lib/split.js';

// The worked example from the brief:
// A pizza 300, B burger 180, C fries 120, D+E share biryani 400, fees 60 split equally.
const sections = [{
  id: 's1', title: 'Test', kind: 'food',
  items: [
    { key: 1, name: 'Pizza', unitPrice: 300, qty: 1, tags: ['A'] },
    { key: 2, name: 'Burger', unitPrice: 180, qty: 1, tags: ['B'] },
    { key: 3, name: 'Fries', unitPrice: 120, qty: 1, tags: ['C'] },
    { key: 4, name: 'Biryani for two', unitPrice: 400, qty: 1, tags: ['D', 'E'] },
  ],
  bill: { lines: [{ label: 'Delivery & fees', amount: 60, kind: 'fee' }], toPay: 1060 },
}];
const r = computeShares({ sections, memberIds: ['A', 'B', 'C', 'D', 'E'], hostId: 'A', rules: { fees: 'section', taxes: 'proportional', discount: 'proportional' } });
assert.equal(r.members.A.total, 31200);
assert.equal(r.members.B.total, 19200);
assert.equal(r.members.C.total, 13200);
assert.equal(r.members.D.total, 21200);
assert.equal(r.members.E.total, 21200);
assert.ok(r.balanced);

// "I cover delivery"
const r2 = computeShares({ sections, memberIds: ['A', 'B', 'C', 'D', 'E'], hostId: 'A', rules: { fees: 'host', taxes: 'proportional', discount: 'proportional' } });
assert.equal(r2.members.A.total, 36000);
assert.equal(r2.members.D.total, 20000);
assert.ok(r2.balanced);

// Real HOB bill from 17 Dec: 837 items, taxes 104.09, coupon -124.99, to pay 816
const hob = [{
  id: 'hob', title: 'HOB', kind: 'food',
  items: [
    { key: 1, name: 'Paneer Hyderabadi Biryani', unitPrice: 359, qty: 1, tags: ['P'] },
    { key: 2, name: 'Mini bowl', unitPrice: 239, qty: 2, tags: ['S', 'N'] },
  ],
  bill: { lines: [{ label: 'Delivery', amount: 0, kind: 'fee' }, { label: 'Taxes & charges', amount: 104.09, kind: 'tax' }, { label: 'Coupon FLAT125', amount: -124.99, kind: 'discount' }], toPay: 816 },
}];
const r3 = computeShares({ sections: hob, memberIds: ['P', 'S', 'N'], hostId: 'P', rules: { fees: 'section', taxes: 'proportional', discount: 'proportional' } });
assert.ok(r3.balanced, 'HOB bill must balance to ₹816');
assert.equal(r3.members.P.total + r3.members.S.total + r3.members.N.total, 81600);

// custom percentages and amounts
const pct = [{ id: 'x', items: [{ key: 1, name: 'Platter', unitPrice: 300, qty: 1, tags: ['A', 'B'], mode: 'percent', custom: { A: 70, B: 30 } }], bill: { lines: [], toPay: 300 } }];
const r4 = computeShares({ sections: pct, memberIds: ['A', 'B'], hostId: 'A', rules: { fees: 'section', taxes: 'proportional', discount: 'proportional' } });
assert.equal(r4.members.A.total, 21000);
assert.equal(r4.members.B.total, 9000);

const amt = [{ id: 'x', items: [{ key: 1, name: 'Platter', unitPrice: 300, qty: 1, tags: ['A', 'B'], mode: 'amount', custom: { A: 100, B: 150 } }], bill: { lines: [], toPay: 300 } }];
const r5 = computeShares({ sections: amt, memberIds: ['A', 'B'], hostId: 'A', rules: { fees: 'section', taxes: 'proportional', discount: 'proportional' } });
assert.equal(r5.problems.length, 1, 'should flag ₹50 unassigned');

// allocate never loses a paisa
const a = allocate(1000, { a: 1, b: 1, c: 1 });
assert.equal(a.a + a.b + a.c, 1000);

console.log('split tests passed: brief example gives D and E ₹212 each; real HOB bill balances to ₹816');

// Sponsored campus offer on top of Swiggy's bill
const withOffer = [{ ...sections[0], extraLines: [{ label: 'FizzUp offer', amount: -150, kind: 'discount' }] }];
const r6 = computeShares({ sections: withOffer, memberIds: ['A', 'B', 'C', 'D', 'E'], hostId: 'A', rules: { fees: 'section', taxes: 'proportional', discount: 'proportional' } });
assert.equal(r6.grandTotal, 91000);
assert.ok(r6.balanced);
console.log('offer test passed: ₹150 campus offer comes off a ₹1,060 bill → ₹910, split by order size');
