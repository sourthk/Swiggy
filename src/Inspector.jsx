// Backend inspector for the public link. Watches the app's own /api requests
// and shows, per screen, which Swiggy MCP server and tool each click reaches.
// The presenter panel shows on localhost, or with ?presenter in the address.
import React, { useState, useSyncExternalStore } from 'react';
import './inspector.css';

export const PUBLIC = typeof window !== 'undefined'
  && !['localhost', '127.0.0.1'].includes(window.location.hostname)
  && !new URLSearchParams(window.location.search).has('presenter');

// ---- request log: wraps fetch so every real /api call is recorded
let log = [];
const listeners = new Set();
const emit = () => listeners.forEach((f) => f());
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
if (PUBLIC && !window.__inspector) {
  window.__inspector = true;
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/') || url.startsWith('/api/status')) return orig(input, init);
    const e = { id: Math.random(), method: (init && init.method) || 'GET', url, t0: performance.now(), at: new Date(), state: 'pending' };
    log = [e, ...log].slice(0, 14); emit();
    try {
      const res = await orig(input, init);
      const body = await res.clone().json().catch(() => null);
      Object.assign(e, { state: 'done', vc: res.headers.get('x-vercel-cache'), status: res.status, ms: Math.round(performance.now() - e.t0), body });
      return res;
    } catch (err) {
      Object.assign(e, { state: 'error', error: String(err.message || err) });
      throw err;
    } finally { log = [...log]; emit(); }
  };
}

// ---- which MCP tool an /api route reaches
const LAT = 19.125, LNG = 72.834;
function route(method, url) {
  const u = new URL(url, window.location.origin);
  const p = u.pathname, q = (k) => u.searchParams.get(k);
  let m;
  if (p === '/api/food/restaurants') return { server: 'food', tool: 'search_restaurants', args: { query: q('q'), addressId: '<campus>' } };
  if (p === '/api/food/dishes') return { server: 'food', tool: 'search_menu', args: { query: q('q'), addressId: '<campus>' } };
  if ((m = p.match(/^\/api\/food\/menu\/(.+)/))) return { server: 'food', tool: 'get_restaurant_menu', args: { restaurantId: m[1], pageSize: 8, page: '1..4' } };
  if (p === '/api/dineout/search') return { server: 'dineout', tool: 'search_restaurants_dineout', args: { query: q('q'), latitude: LAT, longitude: LNG, limit: 8 } };
  if ((m = p.match(/^\/api\/dineout\/slots\/(.+)/))) return { server: 'dineout', tool: 'get_available_slots', args: { restaurantId: m[1], date: q('date') || 'tomorrow' } };
  if (p === '/api/scenes/events') return { server: 'scenes', tool: 'discover_events', args: { latitude: LAT, longitude: LNG } };
  if (p === '/api/basket/price') return { server: null, tool: 'local: price from live menu', note: 'cart tools are off on the public link' };
  if (p === '/api/cleanup') return { server: null, tool: 'no-op', note: 'nothing to clean, cart never used' };
  return { server: null, tool: p };
}
const fmt = (o) => '{ ' + Object.entries(o || {}).map(([k, v]) => `${k}: ${typeof v === 'number' ? v : JSON.stringify(v)}`).join(', ') + ' }';
function summary(e) {
  const b = e.body;
  if (e.state === 'pending') return 'waiting for Swiggy…';
  if (e.state === 'error') return e.error;
  if (!b) return `HTTP ${e.status}`;
  if (b.error && !b.data) return b.error;
  if (b.publicEstimate) return `${(b.food || []).length} bill(s) priced from menu prices`;
  const d = b.data;
  const list = Array.isArray(d) ? d : d && (d.items || d.slots || d.events);
  if (Array.isArray(list)) return `${list.length} result${list.length === 1 ? '' : 's'}${list[0] && (list[0].name || list[0].eventName) ? ` · "${list[0].name || list[0].eventName}"` : ''}`;
  return 'ok';
}
const srcOf = (e) => ((e.body && e.body.cached) || e.vc === 'HIT' || e.vc === 'STALE' ? 'cache' : e.body && e.body.source) || (e.state === 'pending' ? 'pending' : '');

// ---- what each screen does
const S = {
  static: { t: 'Swiggy home (static)', d: 'A screenshot of the real Swiggy app. Nothing here calls the backend. The prototype starts at the Campus tab.',
    flow: [['ui', 'Phone UI', 'static image']], code: '// no request on this tab\n// tap Campus to start the prototype' },
  onboard: { t: 'Student verification', d: 'Location, college list and email code run in the browser. In production this step would check Swiggy Student Rewards.',
    flow: [['ui', 'Onboarding'], ['sim', 'Email code', 'checked in the browser'], ['logic', 'verified = true', 'app state']],
    code: "const ok = code === campus.demoCode;   // simulated\nif (ok) setVerified(true);\n// production: Swiggy Student Rewards status" },
  'home:campus:drop': { t: 'Hostel Drop', d: 'Cravings and late-night picks. Dishes and restaurants are live searches on Swiggy Food around the saved campus address. Open hours and order counts are sample data.',
    flow: [['ui', 'Tap a craving'], ['api', 'GET /api/food/dishes?q=…'], ['fn', 'Vercel function', '10 min cache'], ['mcp', 'mcp.swiggy.com/food', 'Bearer token'], ['tool', 'search_menu', '+ search_restaurants'], ['logic', 'parseDishes()', 'price, veg, rating']],
    code: "const res = await food.callTool({\n  name: 'search_menu',\n  arguments: { query: craving, addressId: CAMPUS }\n});\nconst dishes = parseDishes(res)\n  .filter((d) => d.price <= budget);" },
  'home:campus:out': { t: 'Hangouts', d: 'Restaurants and free tables near SPJIMR come live from Swiggy Dineout. Events come from Swiggy Scenes, read-only.',
    flow: [['ui', 'Hangouts tab'], ['api', 'GET /api/dineout/search'], ['fn', 'Vercel function'], ['mcp', 'mcp.swiggy.com/dineout'], ['tool', 'search_restaurants_dineout', 'then get_available_slots'], ['mcp', 'mcp.swiggy.com/scenes'], ['tool', 'discover_events', 'read-only']],
    code: "await dineout.callTool({ name: 'search_restaurants_dineout',\n  arguments: { query, latitude: 19.125, longitude: 72.834, limit: 8 } });\nawait dineout.callTool({ name: 'get_available_slots',\n  arguments: { restaurantId, date, latitude, longitude } });\nawait scenes.callTool({ name: 'discover_events',\n  arguments: { latitude, longitude } });" },
  'home:campus:squads': { t: 'Squads', d: 'Squads and members are sample data in the browser. Creating a squad only changes local state.',
    flow: [['ui', 'Squads tab'], ['sim', 'Sample squads', 'campus-data.json'], ['logic', 'React state', 'no request']],
    code: '// no request\nconst squads = [...SQUADS, ...campus.newSquads];\n// production: stored per verified student' },
  'home:campus:cup': { t: 'Campus Cup', d: 'Leaderboards are sample data. Scores count people joining orders, never money spent.',
    flow: [['ui', 'Cup tab'], ['sim', 'Scores', 'sample data'], ['logic', 'Rank', 'in the browser']],
    code: '// no request\nconst ranked = squads.sort((a, b) => b.joins - a.joins);' },
  restaurant: { t: 'Restaurant menu', d: 'The full menu, read page by page from Swiggy Food until a page adds nothing new.',
    flow: [['ui', 'Open restaurant'], ['api', 'GET /api/food/menu/:id'], ['fn', 'Vercel function', 'up to 4 pages'], ['mcp', 'mcp.swiggy.com/food'], ['tool', 'get_restaurant_menu'], ['logic', 'parseMenu()', 'dedupe items']],
    code: "for (let page = 1; page <= 4; page++) {\n  const res = await food.callTool({ name: 'get_restaurant_menu',\n    arguments: { restaurantId, addressId, pageSize: 8, page } });\n  const items = parseMenu(res).items;\n  if (!items.length) break;\n  menu.push(...items);\n}" },
  cart: { t: 'Cart and bill', d: 'On the public link the bill is worked out from live menu prices, because cart tools would change a real Swiggy cart. The local build prices it in the real cart and then empties it.',
    flow: [['ui', 'Cart'], ['api', 'POST /api/basket/price'], ['fn', 'Vercel function'], ['logic', 'Menu-price bill', 'public link'], ['stop', 'update_food_cart, get_food_cart', 'local build only']],
    code: "// local build only, never on the public link:\nawait food.callTool({ name: 'update_food_cart', arguments: { restaurantId, addressId, cartItems } });\nawait food.callTool({ name: 'fetch_food_coupons', arguments: { restaurantId, addressId } });\nconst bill = await food.callTool({ name: 'get_food_cart', arguments: { addressId } });\nawait food.callTool({ name: 'flush_food_cart', arguments: {} });" },
  squadorder: { t: 'Squad order', d: 'Start a group order from a deal. The restaurant and dish are live; deal values are sample brand offers.',
    flow: [['ui', 'Pick a deal'], ['api', 'GET /api/food/restaurants'], ['mcp', 'mcp.swiggy.com/food'], ['tool', 'search_restaurants'], ['sim', 'Brand deal', 'sample values']],
    code: "const res = await food.callTool({ name: 'search_restaurants',\n  arguments: { query: deal.dish, addressId: CAMPUS } });\nconst anchor = parseRestaurants(res)[0];" },
  poll: { t: 'Squad poll', d: "Each member gives a budget, diet and craving. In the demo the other members' answers are sample data.",
    flow: [['ui', 'Poll'], ['sim', 'Member replies', 'sample data'], ['logic', 'Constraints', 'budget, veg, craving']],
    code: 'const constraints = members.map((m) => ({\n  id: m.id, budget: m.budget, veg: m.veg, craving: m.craving\n}));' },
  decider: { t: 'Decider', d: 'Builds one cart where everyone gets something they asked for within their budget. It is a rules engine running on live menus, not an LLM.',
    flow: [['ui', 'Decide for us'], ['api', 'GET /api/food/menu/:id', 'each candidate restaurant'], ['mcp', 'mcp.swiggy.com/food'], ['tool', 'get_restaurant_menu'], ['logic', 'Decider rules', 'filter, score, assign'], ['ui', 'One cart']],
    code: '// simplified\nfor (const m of members) {\n  const options = items\n    .filter((i) => (!m.veg || i.veg) && i.price <= m.budget)\n    .map((i) => ({ i, score: match(i, m.craving) * 3 + (i.bestseller ? 1 : 0) }));\n  pick[m.id] = best(options);   // cheapest wins a tie\n}' },
  basket: { t: 'Group bill and split', d: 'One bill per restaurant. Items go to whoever ordered them, delivery is split inside each restaurant, taxes and discounts in proportion.',
    flow: [['ui', 'Bill'], ['api', 'POST /api/basket/price'], ['logic', 'computeShares()', 'lib/split.js'], ['ui', 'Share per person']],
    code: "// lib/split.js\nconst shares = computeShares(sections, {\n  fees: 'section',\n  taxes: 'proportional',\n  discount: 'proportional'\n});   // to the paisa; shares always add up to the bill" },
  pay: { t: 'Pay your share', d: 'Each member pays Swiggy for their own share. No shared wallet, no money moves between friends. The payment page is simulated.',
    flow: [['ui', 'Pay'], ['sim', 'UPI page', 'simulated'], ['logic', 'Paid status', 'per member']],
    code: '// each member pays Swiggy directly (simulated here)\nfor (const m of members) await pay(m.id, shares[m.id]);\n// the host can cover someone: shares[host] += shares[m.id]' },
  placed: { t: 'Order placed: stops here', d: 'The prototype stops before ordering. place_food_order is not on the allowed tool list, so the server refuses it. Tracking is simulated.',
    flow: [['ui', 'Place order'], ['stop', 'place_food_order', 'blocked by allowlist'], ['sim', 'Tracking', 'simulated clock']],
    code: "// server/config.js\nALLOWED_TOOLS.food = ['search_restaurants', 'search_menu', 'get_restaurant_menu' /* … */];\n// place_food_order is not listed, so it can never be called" },
  order: { t: 'Solo order: stops here', d: 'Payment and tracking are simulated. No order reaches Swiggy.',
    flow: [['ui', 'Pay'], ['stop', 'place_food_order', 'blocked by allowlist'], ['sim', 'Tracking', 'simulated clock']],
    code: '// payment page and rider tracking are simulated\nstartClock(STAGES);   // placed > preparing > picked up > at the gate' },
  dine: { t: 'Dineout night', d: 'The restaurant and its time slots come live from Swiggy Dineout. Squad replies, booking and bill payment are simulated; book_table is never called.',
    flow: [['ui', 'Plan a table'], ['api', 'GET /api/dineout/slots/:id'], ['mcp', 'mcp.swiggy.com/dineout'], ['tool', 'get_available_slots'], ['stop', 'book_table', 'blocked by allowlist']],
    code: "const res = await dineout.callTool({ name: 'get_available_slots',\n  arguments: { restaurantId, date, latitude, longitude } });\nconst slots = parseSlots(res);\n// book_table is not in ALLOWED_TOOLS" },
  squad: { t: 'Squad', d: 'Your regular group. Sample data in the browser.', flow: [['ui', 'Squad'], ['sim', 'Members', 'sample data']], code: '// no request' },
  account: { t: 'Account', d: 'Account page with the Campus section and privacy controls. No backend calls.', flow: [['ui', 'Account'], ['logic', 'Consent settings', 'app state']], code: '// no request\nsetConsent({ ...consent, boards: false });' },
};

const KW = /(\/\/.*$)|('[^']*'|"[^"]*"|`[^`]*`)|\b(await|const|let|for|if|of|new|return|break|async)\b|\b(\d+(?:\.\d+)?)\b/gm;
function hl(code) {
  const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(KW, (all, c, s, k, n) => (c ? `<i class="t-c">${c}</i>` : s ? `<i class="t-s">${s}</i>` : k ? `<i class="t-k">${k}</i>` : `<i class="t-n">${n}</i>`));
}

const LEGEND = [['ui', 'UI'], ['api', 'API route'], ['fn', 'function'], ['mcp', 'MCP server'], ['tool', 'tool'], ['logic', 'logic'], ['sim', 'simulated'], ['stop', 'blocked']];

export function Inspector({ status, reset, screen, vertical, campusTab }) {
  const entries = useSyncExternalStore(subscribe, () => log);
  const [open, setOpen] = useState(null);
  const key = screen === 'home' ? (vertical === 'campus' ? `home:campus:${campusTab}` : 'static') : screen;
  const info = S[key] || S.static;
  const st = (status && status.status) || {};
  const busy = entries.find((e) => e.state === 'pending');
  const busyServer = busy && route(busy.method, busy.url).server;
  const live = entries.filter((e) => srcOf(e) === 'live').length;
  const cached = entries.filter((e) => srcOf(e) === 'cache').length;
  return (
    <aside className="ins">
      <div className="ins-top">
        <span className="ins-title"><img src="/favicon.svg" alt="" />swiggy-campus <b>/ backend</b></span>
        <span className="ins-env">vercel function</span>
      </div>
      <div className="ins-mcp">
        {['food', 'dineout', 'scenes'].map((k) => {
          const v = String(st[k] || '');
          const ok = v.startsWith('live') || v === 'ready';
          return <span key={k} className={`i-chip ${ok ? 'i-ok' : ''} ${busyServer === k ? 'i-busy' : ''}`}><i />mcp.swiggy.com/{k}</span>;
        })}
      </div>

      <div className="ins-sec">
        <div className="ins-h"><span>screen</span><code>{key}</code></div>
        <div className="ins-name">{info.t}</div>
        <p className="ins-d">{info.d}</p>
      </div>

      <div className="ins-sec">
        <div className="ins-h"><span>request path</span></div>
        <ol className="i-flow">
          {info.flow.map(([k, label, sub], i) => (
            <li key={i} className={`i-n k-${k} ${busy && (k === 'mcp' || k === 'tool' || k === 'api' || k === 'fn') ? 'i-on' : ''}`}>
              <i className="i-dot" /><span className="i-lab">{label}</span>{sub && <span className="i-sub">{sub}</span>}
            </li>
          ))}
        </ol>
        <div className="i-legend">{LEGEND.map(([k, l]) => <span key={k} className={`k-${k}`}><i />{l}</span>)}</div>
      </div>

      <div className="ins-sec">
        <div className="ins-h"><span>code</span><code>server/index.js</code></div>
        <pre className="i-code" dangerouslySetInnerHTML={{ __html: hl(info.code) }} />
      </div>

      <div className="ins-sec i-grow">
        <div className="ins-h"><span>network</span><code>{entries.length} calls · {live} live · {cached} cached</code></div>
        <div className="i-net">
          {!entries.length && <div className="i-empty">No requests yet. Open Campus and tap around: every call to Swiggy shows up here.</div>}
          {entries.map((e) => {
            const r = route(e.method, e.url);
            const src = srcOf(e);
            return (
              <div key={e.id} className={`i-req i-${e.state}`} onClick={() => setOpen(open === e.id ? null : e.id)}>
                <div className="i-r1">
                  <span className="i-tm">{e.at.toLocaleTimeString('en-GB')}</span>
                  <span className="i-mt">{e.method}</span>
                  <span className="i-ur">{decodeURIComponent(e.url)}</span>
                  <span className="i-st">{e.status || '…'}</span>
                  {e.ms != null && <span className="i-ms">{e.ms}ms</span>}
                  {src && <span className={`i-src s-${src}`}>{src === 'snapshot' ? 'saved' : src}</span>}
                </div>
                <div className="i-r2">{r.server ? <>→ <b>{r.server}</b>.{r.tool}({fmt(r.args)})</> : <>→ {r.tool}{r.note ? `  // ${r.note}` : ''}</>}</div>
                <div className="i-r3">← {summary(e)}</div>
                {open === e.id && e.body && <pre className="i-json">{JSON.stringify(e.body, null, 1).slice(0, 900)}</pre>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="ins-foot">
        <span>Read-only Swiggy MCP. No orders, bookings or payments are made.</span>
        <button onClick={reset}>restart demo</button>
      </div>
    </aside>
  );
}
