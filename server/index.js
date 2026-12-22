// Swiggy Campus prototype - backend.
// On your laptop (npm run dev): talks to Swiggy's MCP servers (Food, Dineout, Scenes)
// through mcp-remote, which handles the Swiggy login (phone + OTP in your browser).
// On Vercel (api/index.js): serves the saved Swiggy data in server/snapshots only.
// Never places orders, books tables or takes payments.

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'; import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { ADDRESS_ID, CAMPUS, SERVERS, PORT, ALLOWED_TOOLS } from './config.js';
import * as P from './parsers.js';
import { FIXTURES } from './fixtures.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAP_DIR = path.join(__dirname, 'snapshots');
try { fs.mkdirSync(SNAP_DIR, { recursive: true }); } catch { /* read-only file system (Vercel) */ }
// Vercel can't keep a Swiggy login or a local mcp-remote process alive, so a hosted
// copy always runs on saved data. Live Swiggy MCP works when you run it locally.
export const ON_VERCEL = !!process.env.VERCEL;
const TOKENS = { food: process.env.SWIGGY_FOOD_TOKEN || process.env.SWIGGY_TOKEN || '', dineout: process.env.SWIGGY_DINEOUT_TOKEN || process.env.SWIGGY_TOKEN || '', scenes: process.env.SWIGGY_SCENES_TOKEN || process.env.SWIGGY_TOKEN || '' }; const HOSTED = ON_VERCEL || process.env.HOSTED === '1'; const OFFLINE = (HOSTED && !Object.values(TOKENS).some(Boolean)) || process.argv.includes('--offline') || process.env.OFFLINE === '1'; const PUBLIC_TOOLS = { food: ['search_restaurants', 'search_menu', 'get_restaurant_menu'], dineout: ['search_restaurants_dineout', 'get_available_slots', 'get_restaurant_details'], scenes: ['discover_events'] };

// ---------------------------------------------------------------- MCP clients
const clients = {};   // name -> Client
const status = {};    // name -> 'connecting' | 'live' | 'error: ...' | 'offline'
if (OFFLINE) for (const name of Object.keys(SERVERS)) status[name] = 'offline'; else if (HOSTED) for (const name of Object.keys(SERVERS)) status[name] = TOKENS[name] ? 'ready' : 'offline';
const queues = {};    // name -> promise chain, so cart calls never overlap
const ready = {};     // name -> promise that settles when the connection attempt ends
const RAW_DIR = path.join(SNAP_DIR, 'raw');
try { fs.mkdirSync(RAW_DIR, { recursive: true }); } catch { /* read-only on Vercel */ }

function log(...a) { console.log('[swiggy]', ...a); }

const lastErr = {};   // name -> last useful line mcp-remote printed
const coolUntil = {}; // name -> time before which we don't contact Swiggy (after a 429)
const is429 = (t) => /\b429\b|too many requests|rate.?limit/i.test(String(t || ''));
const mins = (ms) => Math.max(1, Math.round(ms / 60000));

async function connectHosted(name) { if (!TOKENS[name]) throw new Error('no Swiggy token set on the server'); const transport = new StreamableHTTPClientTransport(new URL(SERVERS[name]), { requestInit: { headers: { Authorization: 'Bearer ' + TOKENS[name] } } }); const client = new Client({ name: 'swiggy-campus-prototype', version: '1.0.0' }); client.onclose = () => { if (clients[name] === client) delete clients[name]; }; try { await client.connect(transport, { timeout: 8000 }); clients[name] = client; status[name] = 'live'; log(name + ': connected over HTTP'); } catch (e) { try { await transport.close(); } catch { /* gone */ } const m = String(e?.message || e) + (e?.code ? ' [HTTP ' + e.code + ']' : ''); throw new Error(/401|unauthori[sz]ed|invalid.?token|expired/i.test(m) ? 'Swiggy token expired or invalid - update the tokens in Vercel' : m); } } async function connectOnce(name) { if (HOSTED) return connectHosted(name);
  lastErr[name] = '';
  const transport = new StdioClientTransport({
    command: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    args: ['mcp-remote', SERVERS[name], '--auth-timeout', '300'],
    stderr: 'pipe',
  });
  // show mcp-remote's output in the terminal, and keep the last error line for the presenter panel
  transport.stderr?.on('data', (buf) => {
    const text = String(buf);
    process.stderr.write(text.split('\n').filter(Boolean).map((l) => `[${name}] ${l}\n`).join(''));
    const bad = text.split('\n').map((l) => l.trim()).filter((l) => /error|fail|denied|EADDRINUSE|ENOTFOUND|ETIMEDOUT|401|403|429|expired|too many/i.test(l));
    if (bad.length) lastErr[name] = bad[bad.length - 1].slice(0, 160);
  });
  const client = new Client({ name: 'swiggy-campus-prototype', version: '1.0.0' });
  client.onclose = () => { if (clients[name] === client) { delete clients[name]; status[name] = 'error: connection dropped - press Reconnect'; } };
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    clients[name] = client;
    status[name] = 'live';
    log(`${name}: connected, ${tools.length} tools`);
  } catch (e) {
    try { await transport.close(); } catch { /* already gone */ } // never leave a half-open mcp-remote behind
    throw e;
  }
}

// Swiggy answers 429 when it gets too many requests in a short time. Hammering it
// makes the block last longer, so on a 429 we stop, use saved data, and try again
// on our own after a growing pause (2, 5, then 10 minutes).
const COOL_STEPS = [2, 5, 10].map((m) => m * 60000);
const coolTry = {};
const retryTimer = {};
function coolDown(name) {
  const step = COOL_STEPS[Math.min(coolTry[name] || 0, COOL_STEPS.length - 1)];
  coolTry[name] = (coolTry[name] || 0) + 1;
  coolUntil[name] = Date.now() + step;
  status[name] = `cooling: Swiggy is limiting requests (429). Using saved data; reconnecting by itself in ${mins(step)} min`;
  log(`${name}: Swiggy said "too many requests". Pausing ${mins(step)} min, then trying again by itself.`);
  clearTimeout(retryTimer[name]);
  retryTimer[name] = setTimeout(() => { if (!clients[name]) connect(name); }, step + name.length * 4000);
}

let connectChain = Promise.resolve(); // one connection attempt at a time, across all three servers
function connect(name) {
  connectChain = connectChain.catch(() => {}).then(() => connectNow(name));
  return connectChain;
}
async function connectNow(name) {
  if (OFFLINE) { status[name] = 'offline'; return; }
  if (clients[name]) return;
  if (coolUntil[name] > Date.now()) return; // still cooling down after a 429
  for (let attempt = 1; attempt <= (HOSTED ? 1 : 2); attempt++) {
    status[name] = attempt === 1 ? 'connecting' : 'connecting (try 2 of 2)';
    try { await connectOnce(name); coolTry[name] = 0; return; } catch (e) {
      const why = lastErr[name] || e?.message || String(e);
      log(`${name}: could not connect (try ${attempt}) -`, why);
      if (is429(why) || is429(e?.message) || is429(JSON.stringify(e?.data || ''))) { coolDown(name); return; }
      status[name] = 'error: ' + why;
      if (HOSTED) { coolUntil[name] = Date.now() + 60000; return; } if (attempt < 2) await new Promise((r) => setTimeout(r, 8000));
    }
  }
  log(`${name}: still not connected. The app uses saved Swiggy data. Press Reconnect in the presenter panel, or run "npm run fresh-login".`);
}

async function call(server, tool, args = {}) {
  if (!ALLOWED_TOOLS[server]?.includes(tool)) throw new Error(`Tool ${server}.${tool} is not allowed in this prototype`); if (HOSTED && !PUBLIC_TOOLS[server]?.includes(tool)) throw new Error(tool + ' is not used on the public site'); if (HOSTED && !clients[server] && !OFFLINE) await connect(server);
  // still logging in? wait for it instead of failing
  if (!clients[server] && ready[server] && !OFFLINE) await Promise.race([ready[server], new Promise((r) => setTimeout(r, 240000))]);
  const client = clients[server];
  if (!client) throw new Error(`${server} is not connected (${status[server] || 'not started'})`);
  if (coolUntil[server] > Date.now()) throw new Error(`${server}: Swiggy asked us to slow down; using saved data for ${mins(coolUntil[server] - Date.now())} min`);
  const run = async () => {
    let res;
    try { res = await client.callTool({ name: tool, arguments: args }, undefined, { timeout: HOSTED ? 12000 : 60000 }); } catch (e) {
      if (is429(e?.message) || e?.code === 429) { coolUntil[server] = Date.now() + 120000; status[server] = 'live (Swiggy asked us to slow down: saved data for 2 min)'; setTimeout(() => { if (clients[server]) status[server] = 'live'; }, 120000); }
      throw e;
    }
    // keep the last raw answer per tool, for troubleshooting
    try { fs.writeFileSync(path.join(RAW_DIR, `${server}_${tool}.json`), JSON.stringify(res, null, 1)); } catch { /* ignore */ }
    if (res.isError) {
      const msg = P.texts(res).join(' ').slice(0, 300) || `${tool} failed`;
      if (is429(msg)) { coolUntil[server] = Date.now() + 120000; status[server] = 'live (Swiggy asked us to slow down: saved data for 2 min)'; setTimeout(() => { if (clients[server]) status[server] = 'live'; }, 120000); }
      throw new Error(msg);
    }
    return res;
  };
  const prev = queues[server] || Promise.resolve();
  const next = prev.catch(() => {}).then(run);
  queues[server] = next.catch(() => {});
  return next;
}

// ----------------------------------------------------- snapshots (fallback)
// Every good live answer is saved. If Swiggy is unreachable (or a restaurant
// has closed at 2am), the app uses the last snapshot and labels it SNAPSHOT.
const keyFile = (key) => path.join(SNAP_DIR, key.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 120) + '.json');

const SNAP_VERSION = 2; // bump when parsers change, so older snapshots are ignored
const memSnap = {}; function saveSnap(key, data) { memSnap[key] = { v: SNAP_VERSION, savedAt: new Date().toISOString(), data };
  try { fs.writeFileSync(keyFile(key), JSON.stringify({ v: SNAP_VERSION, savedAt: new Date().toISOString(), data })); } catch { /* ignore */ }
}
function loadSnap(key) {
  try {
    const s = JSON.parse(fs.readFileSync(keyFile(key), 'utf8'));
    return s.v === SNAP_VERSION ? s : null;
  } catch { return null; }
}

// Answers younger than this are reused instead of asking Swiggy again. Keeps the
// prototype well under Swiggy's request limits while browsing back and forth.
const FRESH_MS = 10 * 60000;
async function liveOrSnapshot(key, fetcher, fixtureParse) {
  const recent = memSnap[key] || loadSnap(key);
  if (recent && !OFFLINE && Date.now() - new Date(recent.savedAt).getTime() < FRESH_MS) {
    return { source: 'live', fetchedAt: recent.savedAt, data: recent.data, cached: true };
  }
  try {
    const data = await fetcher();
    saveSnap(key, data);
    return { source: 'live', fetchedAt: new Date().toISOString(), data };
  } catch (e) {
    const snap = loadSnap(key);
    if (snap) return { source: 'snapshot', fetchedAt: snap.savedAt, data: snap.data, error: e.message };
    if (fixtureParse) {
      const data = fixtureParse();
      if (data) return { source: 'snapshot', fetchedAt: '2026-12-17T21:30:00+05:30', data, error: e.message };
    }
    throw e;
  }
}

const fixture = (k, parser) => () => (FIXTURES[k] ? parser(FIXTURES[k]) : null);

// ---------------------------------------------------------------- the API
const app = express();
app.use(express.json());

const wrap = (fn) => async (req, res) => {
  try { const out = await fn(req); if (HOSTED && req.method === 'GET') res.set('Cache-Control', out && out.source === 'live' ? 'public, s-maxage=900, stale-while-revalidate=86400' : 'public, s-maxage=60'); res.json(out); } catch (e) { log('error:', e.message); res.status(502).json({ error: e.message }); }
};

app.get('/api/status', (_req, res) => res.json({ status, campus: CAMPUS, addressId: HOSTED ? null : ADDRESS_ID, offline: OFFLINE, hosted: HOSTED })); app.get('/api/health', async (_req, res) => { const out = {}; for (const name of Object.keys(SERVERS)) out[name] = TOKENS[name] || !HOSTED ? null : 'no token set'; try { await call('food', 'search_restaurants', { addressId: ADDRESS_ID, query: 'pizza' }); out.food = 'live'; } catch (e) { out.food = e.message; } out.dineout = status.dineout; out.scenes = status.scenes; res.json({ hosted: HOSTED, offline: OFFLINE, swiggy: out, checkedAt: new Date().toISOString() }); });

// Presenter panel "Reconnect": retry any Swiggy server that isn't live, one at a time.
let reconnecting = false;
app.post('/api/reconnect', (_req, res) => { if (HOSTED) { for (const n of Object.keys(SERVERS)) delete coolUntil[n]; return res.json({ ok: true }); }
  if (OFFLINE) return res.json({ ok: false, offline: true });
  const cooling = Object.keys(SERVERS).filter((n) => !clients[n] && coolUntil[n] > Date.now());
  if (cooling.length) return res.json({ ok: false, cooling: true, waitMin: Math.max(...cooling.map((n) => mins(coolUntil[n] - Date.now()))) });
  if (!reconnecting) {
    reconnecting = true;
    (async () => {
      for (const name of Object.keys(SERVERS)) {
        if (clients[name]) continue;
        try { await clients[name]?.close(); } catch { /* ignore */ }
        await connect(name);
      }
      reconnecting = false;
    })();
  }
  res.json({ ok: true });
});

app.get('/api/food/restaurants', wrap(async (req) => {
  const q = String(req.query.q || 'biryani');
  return liveOrSnapshot(`food_restaurants_${q}`,
    async () => P.parseRestaurants(await call('food', 'search_restaurants', { query: q, addressId: ADDRESS_ID })),
    fixture(`food_restaurants_${q}`, P.parseRestaurants));
}));

app.get('/api/food/dishes', wrap(async (req) => {
  const q = String(req.query.q || 'biryani');
  return liveOrSnapshot(`food_dishes_${q}`,
    async () => P.parseDishes(await call('food', 'search_menu', { query: q, addressId: ADDRESS_ID })),
    fixture(`food_dishes_${q}`, P.parseDishes));
}));

app.get('/api/food/menu/:id', wrap(async (req) => {
  const id = String(req.params.id);
  return liveOrSnapshot(`food_menu_${id}`, async () => {
    const first = P.parseMenu(await call('food', 'get_restaurant_menu', { restaurantId: id, addressId: ADDRESS_ID, pageSize: 8, page: 1 }));
    // read up to 4 pages; stop early when Swiggy says there are no more, or a page adds nothing new
    const known = first.totalCategories != null;
    const pages = known ? Math.min(4, Math.ceil(first.totalCategories / (first.perPage || 8))) : 4;
    for (let p = 2; p <= pages; p++) {
      const more = P.parseMenu(await call('food', 'get_restaurant_menu', { restaurantId: id, addressId: ADDRESS_ID, pageSize: 8, page: p }));
      const have = new Set(first.items.map((i) => i.id));
      const fresh = more.items.filter((i) => !have.has(i.id));
      if (!fresh.length) break;
      first.items.push(...fresh);
    }
    const seen = new Set();
    first.items = first.items.filter((i) => (seen.has(i.id) ? false : seen.add(i.id)));
    if (!first.items.length) throw new Error('Menu came back empty');
    return first;
  }, fixture(`food_menu_${id}`, P.parseMenu));
}));

// Prices a whole squad basket live, one restaurant at a time (a Swiggy cart
// holds one restaurant), then empties the cart.
// body: { food: [{restaurantId, restaurantName, items:[{id, qty}], coupon: 'best'|'none'}] }
app.post('/api/basket/price', wrap(async (req) => {
  const { food = [] } = req.body || {};
  const result = { food: [], paymentOptions: [], errors: [] }; if (HOSTED) { result.publicEstimate = true; for (const order of food) { const key = 'price_' + order.restaurantId + '_' + order.items.map((i) => i.id + 'x' + i.qty).sort().join('-') + '_' + (order.coupon || 'best'); const snap = loadSnap(key); result.food.push(snap ? { restaurantId: order.restaurantId, source: 'snapshot', fetchedAt: snap.savedAt, data: snap.data } : { restaurantId: order.restaurantId, source: 'estimate', data: null }); if (snap?.data?.paymentOptions?.length) result.paymentOptions = snap.data.paymentOptions; } return result; }
  let touched = false; // did we actually put anything in the real Swiggy carts?
  for (const order of food) {
    const key = `price_${order.restaurantId}_${order.items.map((i) => i.id + 'x' + i.qty).sort().join('-')}_${order.coupon || 'best'}`;
    try {
      const priced = await liveOrSnapshot(key, async () => {
        touched = true;
        await call('food', 'update_food_cart', {
          restaurantId: order.restaurantId, restaurantName: order.restaurantName, addressId: ADDRESS_ID,
          cartItems: order.items.map((i) => ({ menu_item_id: String(i.id), quantity: i.qty })),
        });
        let coupons = [];
        let applied = null;
        try {
          coupons = P.parseCoupons(await call('food', 'fetch_food_coupons', { restaurantId: order.restaurantId, addressId: ADDRESS_ID }));
          const best = coupons.filter((c) => c.applicable).sort((a, b) => (b.saves || 0) - (a.saves || 0))[0];
          if (best && order.coupon !== 'none') {
            await call('food', 'apply_food_coupon', { couponCode: best.code, addressId: ADDRESS_ID });
            applied = best.code;
          }
        } catch (e) { log('coupons skipped:', e.message); }
        const cart = P.parseFoodCart(await call('food', 'get_food_cart', { addressId: ADDRESS_ID, restaurantName: order.restaurantName }));
        let paymentOptions = [];
        try { paymentOptions = P.parsePaymentOptions(await call('food', 'get_payment_options', { addressId: ADDRESS_ID })); } catch { /* optional */ }
        return { cart, coupons, applied, paymentOptions };
      });
      result.food.push({ restaurantId: order.restaurantId, ...priced });
      if (priced.data.paymentOptions?.length) result.paymentOptions = priced.data.paymentOptions;
    } catch (e) {
      result.errors.push(`${order.restaurantName}: ${e.message}`);
      result.food.push({ restaurantId: order.restaurantId, source: 'estimate', data: null, error: e.message });
    }
  }
  // leave the real account clean
  if (touched) await call('food', 'flush_food_cart', {}).catch(() => {});
  return result;
}));

// Scenes: events near campus, read-only (discover_events). Nothing is booked.
app.get('/api/scenes/events', wrap(async () => liveOrSnapshot('scenes_events',
  async () => P.parseEvents(await call('scenes', 'discover_events', { latitude: CAMPUS.lat, longitude: CAMPUS.lng })))));

app.get('/api/dineout/search', wrap(async (req) => {
  const q = String(req.query.q || 'cafe');
  return liveOrSnapshot(`dineout_search_${q}`,
    async () => P.parseDineout(await call('dineout', 'search_restaurants_dineout', { query: q, latitude: CAMPUS.lat, longitude: CAMPUS.lng, limit: 8 })),
    fixture(`dineout_search_${q}`, P.parseDineout));
}));

app.get('/api/dineout/slots/:id', wrap(async (req) => {
  const id = String(req.params.id);
  const date = String(req.query.date || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  return liveOrSnapshot(`dineout_slots_${id}_${date}`,
    async () => P.parseSlots(await call('dineout', 'get_available_slots', { restaurantId: id, date, latitude: CAMPUS.lat, longitude: CAMPUS.lng })),
    // no saved answer for that date: use the latest saved slots for this restaurant
    () => {
      const files = fs.readdirSync(SNAP_DIR).filter((f) => f.startsWith(`dineout_slots_${id}`) && f.endsWith('.json'))
        .map((f) => ({ f, t: fs.statSync(path.join(SNAP_DIR, f)).mtimeMs })).sort((a, b) => b.t - a.t);
      for (const { f } of files) { try { const j = JSON.parse(fs.readFileSync(path.join(SNAP_DIR, f), 'utf8')); if (j?.data) return j.data; } catch { /* next */ } }
      return fixture(`dineout_slots_${id}`, P.parseSlots)();
    });
}));

app.post('/api/cleanup', wrap(async () => { if (HOSTED) return { ok: true };
  await call('food', 'flush_food_cart', {}).catch(() => {});
  return { ok: true };
}));

// Serve the built app if it exists (npm run build), otherwise Vite serves it.
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) app.use(express.static(dist));

if (!ON_VERCEL) {
  app.listen(PORT, '127.0.0.1', () => {
    log(`API on http://localhost:${PORT}`);
    if (OFFLINE) log('OFFLINE mode: using saved snapshots only');
  });

  // Connect one at a time so the three Swiggy logins don't open at once.
  (async () => {
    let release = {};
    for (const name of Object.keys(SERVERS)) ready[name] = new Promise((r) => { release[name] = r; });
    for (const name of Object.keys(SERVERS)) {
      log(`connecting to Swiggy ${name}... (a browser tab may open for login)`);
      await connect(name);
      release[name]();
    }
    if (clients.food) {
      try {
        const addrs = P.parseAddresses(await call('food', 'get_addresses', { latitude: CAMPUS.lat, longitude: CAMPUS.lng }));
        const match = addrs.find((a) => a.id === ADDRESS_ID);
        if (match) log(`using saved address "${match.label}": ${match.text.slice(0, 70)}...`);
        else {
          log('WARNING: the address in server/config.js is not on this Swiggy account. Saved addresses:');
          addrs.forEach((a) => log(`  [${a.label}] ${a.text.slice(0, 60)}...  ID: ${a.id}`));
        }
      } catch (e) { log('could not list addresses:', e.message); }
    }
    log('ready. Open http://localhost:5173');
  })();

  process.on('SIGINT', () => process.exit(0));
}

export default app;
