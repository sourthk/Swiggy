import assert from 'node:assert/strict';
import * as P from '../server/parsers.js';
import { FIXTURES } from '../server/fixtures.js';

const t = (text) => ({ content: [{ type: 'text', text }] });

const rs = P.parseRestaurants(FIXTURES.food_restaurants_biryani);
assert.ok(rs.length >= 5);
assert.equal(rs[1].name, 'House of Biryan- Biryani, Kepsa and More (HOB)');

const dishes = P.parseDishes(FIXTURES.food_dishes_biryani);
assert.ok(dishes.length >= 8, 'dishes parsed: ' + dishes.length);
assert.equal(dishes[0].price, 577);
assert.equal(dishes[0].restaurantId, '1162876');

const menu = P.parseMenu(FIXTURES.food_menu_815277);
assert.equal(menu.restaurantId, '815277');
assert.ok(menu.items.length > 20, 'menu items: ' + menu.items.length);
const paneer = menu.items.find((i) => i.id === '184507530');
assert.equal(paneer.price, 359); assert.equal(paneer.veg, true); assert.equal(paneer.bestseller, true);
assert.ok(menu.items.find((i) => i.id === '180986508').hasVariants);

const cart = P.parseFoodCart(t(`Restaurant: House of Biryan- Biryani, Kepsa and More (HOB) (ID: 815277)
Items (2):
  - Paneer Hyderabadi Biryani (430 Gms) - ₹305.39 (ID: 184507530)
  - Afghani Chicken Tikka Mini Biryani Bowl x2 - ₹406.62 for 2 (₹203.31 each) (ID: 210861061)

Item total: ₹837
Delivery: FREE
Taxes & charges: ₹104.09
Coupon (FLAT125): -₹124.99
TO PAY: ₹816`));
assert.equal(cart.itemTotal, 837);
assert.equal(cart.toPay, 816);
assert.equal(cart.items[1].qty, 2);
assert.deepEqual(cart.lines.map((l) => l.kind), ['fee', 'tax', 'discount']);
assert.equal(cart.coupon.code, 'FLAT125');

const coupons = P.parseCoupons(t(`Found 5 coupons (2 applicable):
**Best coupon**
  - FLAT125 [✅ APPLICABLE] - Save ₹124 on this order! (code: 67815e57-9baf-49ec-9a45-a96ca5af76a5)
  - FLAT175 [❌ NOT APPLICABLE] - Add ₹162 more to get a Flat ₹175 off (code: 89333ace)`));
assert.equal(coupons.length, 2);
assert.equal(coupons[0].applicable, true); assert.equal(coupons[0].saves, 124);
assert.equal(coupons[1].applicable, false);

// Scenes discover_events (shape from the Swiggy MCP reference)
const ev = P.parseEvents({ structuredContent: { data: { events: [{ eventId: 'e1', eventName: 'Comedy Night', venueName: 'The Habitat', area: 'Khar', date: 'Sat, 27 Dec', price: '₹499 onwards' }], collectionChips: [] } } });
assert.equal(ev.length, 1); assert.equal(ev[0].name, 'Comedy Night'); assert.equal(ev[0].venue, 'The Habitat');
assert.equal(P.parseEvents({ content: [{ type: 'text', text: JSON.stringify({ success: true, data: { events: [{ eventId: 'e2', eventName: 'Indie Gig' }] } }) }] })[0].name, 'Indie Gig');

const dine = P.parseDineout(FIXTURES.dineout_search_cafe);
assert.equal(dine.length, 6); assert.equal(dine[1].name, 'Kefi');

const slots = P.parseSlots(FIXTURES.dineout_slots_1259354);
assert.equal(slots.deals.length, 3);
assert.ok(slots.slots.length >= 5);

const addrs = P.parseAddresses(t('Found 5 saved addresses (page 1 of 1, showing 5):\n4. [College] Sarthak Dhama: 602B, B-27, SPJIMR ... India. (SPJIMR & Bhavans College) (ID: d8s5ccc1d96uh269kom0__ASPS_wRXWu4Ap4evrzqWzq)'));
assert.equal(addrs[0].label, 'College');

console.log('parser tests passed on real Swiggy responses');
