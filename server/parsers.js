// Turns Swiggy MCP tool results into clean JSON for the app.
// Some Swiggy tools answer in JSON, others in formatted text. These parsers
// were written against real responses captured on 17 Dec 2026.

export function texts(result) {
  return (result?.content || []).filter((c) => c.type === 'text').map((c) => c.text);
}

export function firstJson(result) {
  // Prefer JSON that Swiggy puts in the text blocks (same as in Claude), then structuredContent.
  for (const t of texts(result)) {
    const s = t.trim();
    const start = s.search(/[[{]/);
    if (start === -1) continue;
    for (const cand of [s, s.slice(start)]) {
      try { return JSON.parse(cand); } catch { /* keep looking */ }
    }
  }
  const sc = result?.structuredContent;
  if (sc && typeof sc === 'object') return sc.data && typeof sc.data === 'object' ? sc.data : sc;
  return null;
}

// structured fields sometimes arrive as objects, e.g. rating: { value: "4.5", count: 0 }
export const num = (v) => {
  if (v == null || v === '') return null;
  if (typeof v === 'object') return num(v.value ?? v.rating ?? v.avgRating ?? null);
  const n = Number(String(v).replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : null;
};
const str = (v) => (v == null ? null : typeof v === 'object' ? String(v.text ?? v.value ?? v.name ?? '') : String(v));

const rupees = (s) => (s == null ? null : Number(String(s).replace(/[₹,\s]/g, '')));
const cleanName = (n) => String(n || '').replace(/\s*\(Ad\)\s*$/, '').trim();

// ---------- Food ----------

export function parseRestaurants(result) {
  const j = firstJson(result);
  const list = j?.restaurants || [];
  return list.map((r) => ({
    id: String(r.id),
    name: cleanName(r.name),
    cuisines: (Array.isArray(r.cuisines) ? r.cuisines : []).map((c) => String(c).trim()),
    rating: num(r.avgRating ?? r.rating),
    ratingCount: str(r.totalRatings),
    costForTwo: str(r.costForTwo),
    area: str(r.areaName ?? r.area),
    distanceKm: num(r.distanceKm),
    etaMins: num(r.deliveryTimeMinutes),
    etaRange: str(r.deliveryTimeRange),
    image: r.imageUrl ?? null,
    open: (r.availabilityStatus || 'OPEN') === 'OPEN',
    veg: !!r.veg,
  }));
}

// "1. Chicken Biryani [500 gm] (Boneless) - ₹577 | Non-veg | 4.6★ | ITC Master Chef Creations (restaurantId: 1162876) (ID: 178300075) [has addons]"
const DISH_RE = /^\s*\d+\.\s+(.+?)\s+-\s+₹([\d.,]+)\s+\|\s+(Veg|Non-veg)\s+\|\s+(?:([\d.]+)★\s+\|\s+)?(.+?)\s+\(restaurantId:\s*(\d+)\)\s+\(ID:\s*(\d+)\)(.*)$/;

export function parseDishes(result) {
  const out = [];
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const m = line.match(DISH_RE);
      if (!m) continue;
      out.push({
        id: m[7],
        name: m[1].trim(),
        price: rupees(m[2]),
        veg: m[3] === 'Veg',
        rating: m[4] ? Number(m[4]) : null,
        restaurantName: cleanName(m[5]),
        restaurantId: m[6],
        hasAddons: /has addons/.test(m[8] || ''),
      });
    }
  }
  if (out.length) return out;
  const j = firstJson(result);
  const list = j?.dishes || j?.items || [];
  return list.map((d) => ({
    id: String(d.id ?? d.menu_item_id ?? ''),
    name: str(d.name),
    price: num(d.price ?? d.finalPrice),
    veg: d.isVeg ?? d.veg ?? null,
    rating: num(d.rating),
    restaurantId: String(d.restaurantId ?? ''),
    restaurantName: cleanName(str(d.restaurantName)),
    hasAddons: !!d.hasAddons,
  })).filter((d) => d.id && d.price);
}

// "  - Paneer Hyderabadi Biryani (430 Gms) - ₹359 | Veg, Bestseller, has addons [image: url] (ID: 184507530)"
const MENU_ITEM_RE = /^\s*-\s+(.+?)\s+-\s+₹([\d.,]+)\s+\|\s+([^[(]+?)\s*(?:\[image:\s*([^\]]+)\])?\s*\(ID:\s*(\d+)\)\s*$/;

export function parseMenu(result) {
  const out = { restaurantName: null, restaurantId: null, image: null, totalCategories: null, perPage: null, items: [] };
  let category = null; let sub = null;
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const head = line.match(/^Menu for (.+?) \(ID: (\d+)\)(?: \[image: ([^\]]+)\])?/);
      if (head) { out.restaurantName = cleanName(head[1]); out.restaurantId = head[2]; out.image = head[3] || null; continue; }
      const pg = line.match(/^Page \d+ - (\d+) of (\d+) categories/);
      if (pg) { out.perPage = Number(pg[1]); out.totalCategories = Number(pg[2]); continue; }
      const h3 = line.match(/^\s*###\s+(.+)$/);
      if (h3) { sub = h3[1].trim(); continue; }
      const h2 = line.match(/^\s*##\s+(.+)$/);
      if (h2) { category = h2[1].trim(); sub = null; continue; }
      const m = line.match(MENU_ITEM_RE);
      if (!m) continue;
      const flags = m[3].split(',').map((f) => f.trim().toLowerCase());
      out.items.push({
        id: m[5], name: m[1].trim(), price: rupees(m[2]), veg: flags[0] === 'veg',
        bestseller: flags.includes('bestseller'), hasVariants: flags.includes('has variants'), hasAddons: flags.includes('has addons'),
        image: m[4] ? m[4].trim() : null, category, subcategory: sub,
      });
    }
  }
  if (out.items.length) return dedupe(out);

  // structured fallback
  const j = firstJson(result);
  const cats = j?.categories || j?.menu?.categories || [];
  out.restaurantName = cleanName(str(j?.restaurantName ?? j?.restaurant?.name)) || null;
  out.restaurantId = j?.restaurantId != null ? String(j.restaurantId) : null;
  const pag = j?.pagination || j;
  out.totalCategories = num(pag?.totalCategories ?? pag?.total);
  out.perPage = num(pag?.pageSize ?? pag?.perPage);
  if (out.totalCategories == null && (pag?.hasMore || pag?.totalPages > 1)) { out.totalCategories = 99; out.perPage = 8; }
  const walk = (cat, parentName) => {
    const cname = str(cat.name ?? cat.title ?? cat.categoryName) || parentName || null;
    for (const it of cat.items || cat.dishes || []) {
      const flags = String(it.flags || it.tags || '').toLowerCase();
      out.items.push({
        id: String(it.id ?? it.menu_item_id), name: str(it.name), price: num(it.price ?? it.finalPrice),
        veg: !!(it.isVeg ?? it.veg ?? /\bveg\b/.test(flags)), bestseller: !!(it.isBestseller ?? it.bestseller),
        hasVariants: !!(it.hasVariants || it.variants?.length || it.variantsV2?.length || it.variations?.length),
        hasAddons: !!(it.hasAddons || it.addons?.length), image: it.imageUrl || it.image || null,
        category: parentName || cname, subcategory: parentName ? cname : null,
      });
    }
    for (const subc of cat.subCategories || cat.subcategories || cat.categories || []) walk(subc, cname);
  };
  cats.forEach((c) => walk(c, null));
  out.items = out.items.filter((i) => i.id && i.price);
  return dedupe(out);
}

function dedupe(menu) {
  const seen = new Map();
  for (const it of menu.items) {
    if (!seen.has(it.id)) seen.set(it.id, it);
    else if (seen.get(it.id).category === 'Recommended') seen.set(it.id, { ...it, bestseller: it.bestseller || seen.get(it.id).bestseller });
  }
  menu.items = [...seen.values()];
  return menu;
}

// Food cart text:
// "  - Afghani Chicken Tikka Mini Biryani Bowl x2 - ₹478 for 2 (₹239 each) (ID: 210861061)"
// "Item total: ₹837" / "Delivery: FREE" / "Taxes & charges: ₹112.56" / "Coupon (FLAT125): -₹124.99" / "TO PAY: ₹950"
export function parseFoodCart(result) {
  const j = firstJson(result);
  const cart = { restaurantId: null, restaurantName: null, items: [], lines: [], itemTotal: null, toPay: null, coupon: null, raw: texts(result).join('\n') };
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const r = line.match(/^Restaurant:\s+(.+?)\s+\(ID:\s*(\d+)\)/);
      if (r) { cart.restaurantName = cleanName(r[1]); cart.restaurantId = r[2]; continue; }
      const it = line.match(/^\s*-\s+(.+?)(?:\s+x(\d+))?\s+-\s+₹([\d.,]+)(?:\s+for\s+\d+\s+\(₹([\d.,]+)\s+each\))?\s+\(ID:\s*(\d+)\)/);
      if (it) {
        const qty = it[2] ? Number(it[2]) : 1;
        cart.items.push({ id: it[5], name: it[1].trim(), qty, lineTotal: rupees(it[3]), unit: it[4] ? rupees(it[4]) : rupees(it[3]) / qty });
        continue;
      }
      const coupon = line.match(/^Coupon\s*\(([^)]+)\):\s*-\s*₹([\d.,]+)/i);
      if (coupon) { cart.coupon = { code: coupon[1], amount: rupees(coupon[2]) }; cart.lines.push({ label: `Coupon ${coupon[1]}`, amount: -rupees(coupon[2]), kind: 'discount' }); continue; }
      const pay = line.match(/^TO PAY:\s*₹([\d.,]+)/i);
      if (pay) { cart.toPay = rupees(pay[1]); continue; }
      const itemTotal = line.match(/^Item total:\s*₹([\d.,]+)/i);
      if (itemTotal) { cart.itemTotal = rupees(itemTotal[1]); continue; }
      const kv = line.match(/^([A-Za-z][A-Za-z &/'-]{2,40}):\s*(-?)\s*(FREE|₹[\d.,]+)\s*$/);
      if (kv) {
        const label = kv[1].trim();
        const amount = kv[3] === 'FREE' ? 0 : (kv[2] ? -1 : 1) * rupees(kv[3]);
        cart.lines.push({ label, amount, kind: classifyLine(label, amount) });
      }
    }
  }
  if (cart.toPay == null && j && j.billBreakdown) {
    for (const li of j.billBreakdown.lineItems || []) {
      const amount = rupees(li.value);
      if (/item total/i.test(li.label)) { cart.itemTotal = amount; continue; }
      cart.lines.push({ label: li.label, amount, kind: classifyLine(li.label, amount) });
    }
    cart.toPay = rupees(j.billBreakdown.toPay?.value);
  }
  return cart;
}

export function classifyLine(label, amount) {
  const l = label.toLowerCase();
  if (amount < 0 || /coupon|discount|offer|saving/.test(l)) return 'discount';
  if (/tax|gst|charges/.test(l)) return 'tax';
  return 'fee';
}

// "  - FLAT125 [✅ APPLICABLE] - Save ₹124 on this order! (code: uuid)"
export function parseCoupons(result) {
  const out = [];
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const m = line.match(/^\s*-\s+(\S+)\s+\[(.+?)\]\s+-\s+(.+?)(?:\s+\(code:\s*([^)]+)\))?\s*$/);
      if (!m) continue;
      const save = m[3].match(/Save ₹([\d.,]+)/i);
      out.push({ code: m[1], applicable: /APPLICABLE/.test(m[2]) && !/NOT/.test(m[2]), text: m[3].trim(), saves: save ? rupees(save[1]) : null });
    }
  }
  return out;
}

export function parsePaymentOptions(result) {
  const j = firstJson(result);
  if (j && Array.isArray(j.allMethods)) {
    return j.allMethods.filter((m) => m.enabled !== false).map((m) => ({ id: m.id, group: m.groupName, name: m.displayName }));
  }
  return [];
}

// ---------- Instamart ----------

export function parseProducts(result) {
  const j = firstJson(result);
  const out = [];
  for (const p of j?.products || []) {
    for (const v of p.variations || []) {
      out.push({
        name: p.displayName,
        brand: p.brand || v.brandName || null,
        spinId: v.spinId,
        skuId: v.skuId,
        size: v.quantityDescription,
        price: v.price?.offerPrice ?? v.price?.mrp ?? null,
        mrp: v.price?.mrp ?? null,
        image: v.imageUrl || null,
        inStock: v.isInStockAndAvailable !== false && p.inStock !== false,
      });
    }
  }
  return out;
}

export function parseImCart(result) {
  const j = firstJson(result) || {};
  const lines = (j.billBreakdown?.lineItems || []).map((li) => {
    const amount = rupees(li.value);
    return { label: li.label, amount, note: li.note || null, kind: /item total/i.test(li.label) ? 'items' : classifyLine(li.label, amount) };
  });
  return {
    items: (j.items || []).map((i) => ({ spinId: i.spinId, skuId: i.skuId, name: i.itemName, size: i.itemVariant, qty: i.quantity, unit: i.discountedFinalPrice, image: i.imageUrl })),
    lines,
    toPay: rupees(j.billBreakdown?.toPay?.value ?? j.cartTotalAmount),
    address: j.selectedAddressDetails?.address || null,
  };
}

// ---------- Dineout ----------

// "1. Blondie House - American, Bakery | 3.9★ | ₹2000 for two | Andheri West (ID: 1460550)"
export function parseDineout(result) {
  const out = [];
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const m = line.match(/^\s*\d+\.\s+(.+?)\s+-\s+(.+?)\s+\|\s+([\d.]+)★\s+\|\s+(₹[\d,]+ for two)\s+\|\s+(.+?)\s+\(ID:\s*(\d+)\)/);
      if (m) out.push({ id: m[6], name: m[1].trim(), cuisines: m[2].split(',').map((c) => c.trim()), rating: Number(m[3]), costForTwo: m[4], area: m[5].trim() });
    }
  }
  if (out.length) return out;
  const j = firstJson(result);
  return (j?.restaurants || []).map((r) => ({
    id: String(r.id), name: str(r.name), cuisines: Array.isArray(r.cuisines) ? r.cuisines.map(String) : [],
    rating: num(r.rating ?? r.avgRating), costForTwo: str(r.costForTwo), area: str(r.area ?? r.locality) || '', offer: str(r.offer),
  }));
}

// Pulls the first date's slots and its deals out of get_available_slots text.
export function parseSlots(result) {
  const out = { dates: [], deals: [], slots: [] };
  let firstDate = null;
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const deal = line.match(/^\s*(\d{4}-\d{2}-\d{2})\s+\[(FREE|PAID[^\]]*)\]:\s*slotId=(\d+),\s*itemId="([^"]+)"(?:\s+-\s+"([^"]+)")?/);
      if (deal) {
        if (!firstDate) firstDate = deal[1];
        if (deal[1] === firstDate) out.deals.push({ date: deal[1], type: deal[2], slotId: Number(deal[3]), itemId: deal[4], title: deal[5] || (deal[2] === 'FREE' ? 'Free table reservation' : deal[2]) });
        continue;
      }
      const head = line.match(/^Slots for (\d{4}-\d{2}-\d{2}):/);
      if (head) { out.dates.push(head[1]); continue; }
      const grp = line.match(/^\s*(Breakfast|Lunch|Dinner):\s*(.+)$/);
      if (grp && out.dates.length === 1) {
        for (const s of grp[2].split(',')) {
          const sm = s.trim().match(/^(\d{1,2}:\d{2}\s*[AP]M)→(\d+)/);
          if (sm) out.slots.push({ meal: grp[1], time: sm[1], ts: Number(sm[2]) });
        }
      }
    }
  }
  return out;
}

// ---------- Addresses ----------
export function parseAddresses(result) {
  const out = [];
  for (const t of texts(result)) {
    for (const line of t.split('\n')) {
      const m = line.match(/^\s*\d+\.\s+\[([^\]]*)\]\s+(.+?)\s+\(ID:\s*([^)]+)\)\s*$/);
      if (m) out.push({ label: m[1], text: m[2], id: m[3] });
    }
  }
  return out;
}

// ---------- Scenes ----------
// discover_events -> data: { events: [{ eventId, eventName, venueName, area, date, price }], collectionChips }
export function parseEvents(result) {
  let data = result?.structuredContent?.data;
  if (!data) {
    for (const t of texts(result)) {
      try { const j = JSON.parse(t); data = j.data || j; if (data?.events) break; } catch { /* not JSON */ }
    }
  }
  const events = Array.isArray(data?.events) ? data.events : [];
  return events.filter((e) => e && e.eventName).slice(0, 10).map((e) => ({
    id: String(e.eventId || e.eventName), name: e.eventName, venue: e.venueName || '', area: e.area || '', date: e.date || '', price: e.price || '',
  }));
}
