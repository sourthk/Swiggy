import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { api } from './api.js'; import { PUBLIC, Inspector } from './Inspector.jsx';
import { DATA, HOST_ID, SQUADS, DECIDER, membersOf } from './mockData.js';
import { computeShares } from './lib/split.js';
import { LabelsContext, Toast } from './ui.jsx';
import Home from './screens/Home.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Restaurant from './screens/Restaurant.jsx';
import Cart from './screens/Cart.jsx';
import Squad from './screens/Squad.jsx';
import SquadOrder from './screens/SquadOrder.jsx';
import Poll from './screens/Poll.jsx';
import Decider from './screens/Decider.jsx';
import Basket from './screens/Basket.jsx';
import Pay from './screens/Pay.jsx';
import Placed from './screens/Placed.jsx';
import Account from './screens/Account.jsx';
import SoloOrder from './screens/Track.jsx';
import Dine from './screens/Dine.jsx';

// The demo path the judge recommended: Swiggy home → Campus → deal → Decider → split pay → Cup.
export const STEPS = [
  { id: 'home', label: '0 · Swiggy home (Food tab)', vertical: 'food', fresh: true },
  { id: 'onboard', label: '1 · Tap Campus: first-time verification', fresh: true },
  { id: 'home', label: '2 · Campus home: streak, deals, trending', vertical: 'campus', tab: 'drop' },
  { id: 'squadorder', label: '3 · Squad order with a deal' },
  { id: 'decider', label: '4 · Decider builds one cart' },
  { id: 'basket', label: '5 · Basket, split to the rupee' },
  { id: 'pay', label: '6 · Everyone pays their own share' },
  { id: 'placed', label: '7 · Order placed, split shown, live tracking' },
  { id: 'home', label: '8 · Campus Cup: squad moves up', vertical: 'campus', tab: 'cup' },
  { id: 'home', label: '9 · Hangouts: book a table, split the bill', vertical: 'campus', tab: 'out' },
  { id: 'home', label: 'Squads', vertical: 'campus', tab: 'squads' },
  { id: 'home', label: 'Instamart tab (static)', vertical: 'im' },
  { id: 'home', label: 'Dineout tab (static)', vertical: 'dineout' },
  { id: 'home', label: 'Scenes tab (static)', vertical: 'scenes' },
];

// What the presenter says on each screen: what's live, what it does for students, what it earns Swiggy.
const WHY = {
  'home:food': { live: 'Static screenshot of the real Swiggy Food tab.', user: 'The normal Swiggy app. Campus is the fifth tab, not a new app.', swiggy: 'Zero new install. Campus is found where student orders already start, next to Food, Instamart, Dineout and Scenes.' },
  'home:im': { live: 'Static screenshot of Instamart. Campus does not use Instamart.', user: 'Same app, same tabs.', swiggy: 'Shown so Campus sits in the real app, tab for tab.' },
  'home:dineout': { live: 'Static screenshot of Dineout.', user: 'Same app, same tabs.', swiggy: 'Campus Hangouts sends students into Dineout for squad nights.' },
  'home:scenes': { live: 'Static screenshot of Scenes.', user: 'Same app, same tabs.', swiggy: 'Campus sits after Scenes; each section keeps its own colour, shared shapes.' },
  'home:campus:drop': { live: 'LIVE restaurants, dishes, family packs, photos. Simulated: late hours, order counts, brand deals, streak.', user: '"What\'s open at 1 am that I can afford?" in one tap, plus squad deals.', swiggy: 'Off-peak (11 pm–2 am) orders; Powered-by and deal slots sold to brands, shown only to verified students: ad revenue per student.' },
  'home:campus:squads': { live: 'Simulated squads and members.', user: 'The same wing orders together every week without a WhatsApp thread.', swiggy: 'Retention, and new users: every squad member who pays is a transacting account.' },
  'home:campus:out': { live: 'LIVE Dineout restaurants near campus, and events from Swiggy Scenes (read-only).', user: '"Where do we go after exams?" with student prices.', swiggy: 'Dineout cross-sell and filled 3–7 pm dead slots for restaurants.' },
  'home:campus:cup': { live: 'Simulated scores. Extends Swiggy\'s existing Campus Streaks.', user: 'Bragging rights, a Dineout squad night prize.', swiggy: 'Orders per user per month. Score counts people joining, never money spent.' },
  onboard: { live: 'Simulated: location prompt, college list, email code. In production: Swiggy Student Rewards status.', user: 'Verified once, student prices stay with real students.', swiggy: 'A verified student base: the audience brands pay to reach.' },
  restaurant: { live: 'LIVE full menu (get_restaurant_menu).', user: 'Order like normal Swiggy, or turn it into a squad order.', swiggy: 'Solo-to-group conversion: one order becomes five.' },
  cart: { live: 'LIVE bill, best coupon, payment methods. Stops before placing.', user: 'Real price, no surprises.', swiggy: 'Same checkout, with a nudge that raises order value.' },
  squadorder: { live: 'LIVE dish and restaurant. Simulated: brand deal values.', user: 'Pick a deal that only works for groups.', swiggy: 'Brand-funded discount pushes squads to 5+ people: higher order value at no cost to Swiggy.' },
  poll: { live: 'Simulated: each member\'s budget, diet, craving arriving from their phone.', user: 'Everyone says what they want in 3 taps, no arguing.', swiggy: 'Shorter time to order, fewer abandoned group plans.' },
  decider: { live: 'LIVE menus; rules-based Decider on live data.', user: 'One cart where everyone gets something different and stays inside budget.', swiggy: 'Group cart completion rate and order value; Instamart attach.' },
  basket: { live: 'LIVE bill per restaurant, best coupon. Simulated: deal line.', user: 'Exact share for each person, to the paisa.', swiggy: 'One delivery instead of six: lower delivery cost per rupee of order, which funds student deals.' },
  pay: { live: 'LIVE payment methods. Simulated: payment page, requests and payments.', user: 'Nobody fronts ₹1,500 and chases friends.', swiggy: 'Completion rate; every payer is an active Swiggy account. Swiggy never holds the group\'s money.' },
  placed: { live: 'STOPS before ordering: no real order. Simulated tracking.', user: 'Order in, everyone paid, rider on the way.', swiggy: 'One rider, one drop for the whole squad: lower delivery cost per order.' },
  order: { live: 'Simulated: payment page and tracking. Bill came LIVE from Swiggy in the cart.', user: 'Pay in two taps, watch the rider reach the gate.', swiggy: 'Same checkout students already trust; the squad nudge turns the next solo order into a group one.' },
  dine: { live: 'LIVE Dineout restaurant, slots and deals. Simulated: squad replies, booking, bill payment.', user: 'Plan the night with the squad, book once, split the bill at the table.', swiggy: 'Dineout bookings and bill payments on Swiggy; restaurants fill weekday tables.' },
  squad: { live: 'Simulated squad.', user: 'Your regular group, one tap to reorder together.', swiggy: 'Repeat group orders: frequency.' },
  account: { live: 'Swiggy account with the Campus section.', user: 'Privacy controls for boards.', swiggy: 'Trust and DPDP consent captured up front.' },
};

const CAMPUS_SCREENS = new Set(['onboard', 'squad', 'squadorder', 'poll', 'decider', 'basket', 'pay', 'placed', 'dine']);

const initialCampus = () => ({
  squadScores: Object.fromEntries(DATA.cup.squads.map((s) => [s.id, s.score])),
  squadOrders: Object.fromEntries(DATA.cup.squads.map((s) => [s.id, s.orders])),
  offerUsed: Object.fromEntries(DATA.offers.map((o) => [o.id, o.squadsUsed])),
  dishBumps: {},
  newSquads: [],
  lastEffects: null,
});

const initialConsent = () => ({
  asked: false,
  display: 'initials',
  squadListed: Object.fromEntries(SQUADS.map((s) => [s.id, s.listed])),
});

export default function App() {
  const [screen, setScreen] = useState('home');
  const [vertical, setVertical] = useState('food');
  const [history, setHistory] = useState([]);
  const [mode, setMode] = useState('food'); // 'campus' when a restaurant/cart was opened from Campus
  const [labels, setLabels] = useState(false);
  const [status, setStatus] = useState(null);
  const [toast, setToast] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [barTone, setBarTone] = useState('campus');
  useEffect(() => {
    const fit = () => setZoom(Math.min(1, (window.innerHeight - 40) / 878, (window.innerWidth - (window.innerWidth > 820 ? 380 : 24)) / 420));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const [verified, setVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState(null);
  const [onboardStart, setOnboardStart] = useState('intro');
  const [campusTab, setCampusTab] = useState('drop');
  const [hhTile, setHhTile] = useState('all');
  const [campusQuery, setCampusQuery] = useState('');
  const [consent, setConsent] = useState(initialConsent);

  const [restaurantView, setRestaurantView] = useState(null);
  const [soloCart, setSoloCart] = useState(null);
  const [squadId, setSquadId] = useState('wingb');
  const [anchor, setAnchor] = useState(null);
  const [offer, setOffer] = useState(null);
  const [poll, setPoll] = useState(null);
  const [decision, setDecision] = useState(null);
  const [sections, setSections] = useState([]);
  const [rules, setRules] = useState({ fees: 'section', taxes: 'proportional', discount: 'proportional', discountTo: HOST_ID });
  const [pricing, setPricing] = useState({ state: 'idle' });
  const [menus, setMenus] = useState({});
  const [pay, setPay] = useState(null);
  const [placedAt, setPlacedAt] = useState(null);
  const [campus, setCampus] = useState(initialCampus);
  const [lastOrder, setLastOrder] = useState(null);
  const [coach, setCoach] = useState(true); // first-visit hint pointing at the Campus tab
  const [dineView, setDineView] = useState(null);

  const allSquads = useMemo(() => [...SQUADS, ...campus.newSquads].map((s) => ({ ...s, name: consent.names?.[s.id] || s.name, listed: consent.squadListed[s.id] ?? s.listed })), [campus.newSquads, consent]);
  const squad = allSquads.find((s) => s.id === squadId) || SQUADS[0];
  const members = useMemo(() => membersOf(squad), [squad]);

  useEffect(() => {
    let alive = true;
    const tick = () => api.status().then((s) => alive && setStatus(s)).catch(() => alive && setStatus(null));
    tick();
    const t = setInterval(tick, 4000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const say = useCallback((t, ms = 2400) => { setToast(t); setTimeout(() => setToast(null), ms); }, []);

  const go = useCallback((s, opts = {}) => {
    if (!opts.replace) setHistory((h) => [...h, { screen, vertical }]);
    setScreen(s);
    if (opts.vertical) setVertical(opts.vertical);
    if (opts.tab) setCampusTab(opts.tab);
    setTimeout(() => document.querySelector('.screen')?.scrollTo(0, 0), 0);
  }, [screen, vertical]);

  const back = useCallback(() => {
    setHistory((h) => {
      let prev = h[h.length - 1] || { screen: 'home', vertical };
      let rest = h.slice(0, -1);
      while (prev.screen === 'onboard' && rest.length) { prev = rest[rest.length - 1]; rest = rest.slice(0, -1); }
      if (prev.screen === 'onboard') prev = { screen: 'home', vertical: 'food' };
      setScreen(prev.screen);
      setVertical(prev.vertical);
      return rest;
    });
  }, [vertical]);

  // After an order or booking finishes: back to a home tab with a clean history,
  // so Back never re-opens a paid order.
  const goHome = useCallback((v = 'campus', tab) => {
    setHistory([]); setScreen('home'); setVertical(v);
    if (tab) setCampusTab(tab);
    setTimeout(() => document.querySelector('.screen')?.scrollTo(0, 0), 0);
  }, []);

  const openDine = useCallback((restaurant, opts = {}) => {
    setDineView({ restaurant, squadId: opts.squadId || null, key: Date.now() });
    go('dine');
  }, [go]);

  // Tapping a folder tab. Campus asks for verification the first time.
  const openVertical = useCallback((v) => {
    if (v === 'campus') setCoach(false);
    if (v === 'campus' && !verified) { setOnboardStart('intro'); go('onboard'); return; }
    if (screen === 'onboard') { setVertical(v); go('home', { vertical: v, replace: true }); return; }
    setVertical(v);
    if (screen !== 'home') go('home', { vertical: v });
  }, [verified, go, screen]);

  const openRestaurant = useCallback((restaurant, dishId = null) => {
    setMode(vertical === 'campus' || CAMPUS_SCREENS.has(screen) ? 'campus' : 'food');
    setRestaurantView({ restaurant, dishId });
    go('restaurant');
  }, [go, vertical, screen]);

  const shares = useMemo(() => computeShares({ sections, memberIds: members.map((m) => m.id), hostId: HOST_ID, rules }), [sections, rules, members]);

  const updateSections = useCallback((fn) => {
    setSections((s) => fn(s));
    setPricing((p) => (p.state === 'done' ? { ...p, state: 'stale' } : p));
  }, []);

  const priceBasket = useCallback(async (secs) => {
    const list = secs || sections;
    setPricing((p) => ({ ...p, state: 'loading' }));
    const food = list.filter((s) => s.kind === 'food' && s.items.length).map((s) => {
      const agg = {};
      for (const it of s.items) agg[it.id] = (agg[it.id] || 0) + it.qty;
      return { restaurantId: s.restaurant.id, restaurantName: s.restaurant.name, items: Object.entries(agg).map(([id, qty]) => ({ id, qty })), coupon: 'best' };
    });
    try {
      const res = await api.priceBasket({ food });
      const next = list.map((s) => {
        if (s.kind === 'food') {
          const r = res.food.find((f) => f.restaurantId === s.restaurant.id);
          if (!r || !r.data) return { ...s, bill: null, billSource: 'estimate', billError: r?.error || null };
          const cart = r.data.cart;
          const missing = s.items.filter((it) => cart.items.length && !cart.items.find((c) => c.id === String(it.id)));
          return { ...s, bill: { lines: cart.lines.filter((l) => l.kind), toPay: cart.toPay, itemTotal: cart.itemTotal }, billSource: r.source, coupons: r.data.coupons, appliedCoupon: r.data.applied, billError: null, missing: missing.map((m) => m.name) };
        }
        return s;
      });
      setSections(next);
      setPricing({ state: 'done', at: Date.now(), paymentOptions: res.paymentOptions || [], errors: res.errors || [] });
      return next;
    } catch (e) {
      setPricing({ state: 'error', error: e.message });
      say('Could not reach Swiggy - using estimates');
      return null;
    }
  }, [sections, say]);

  const applyOrderEffects = useCallback(() => {
    setCampus((c) => {
      if (c.lastEffects && c.lastEffects.placedAt === placedAt) return c;
      const joined = pay ? Object.values(pay.status).filter((s) => s !== 'dropped').length : members.length;
      const gained = joined * DATA.play.pointsPerJoin;
      const sid = squad.id;
      const inCup = sid in c.squadScores;
      const rankOf = (scores) => Object.entries(scores).sort((a, b) => b[1] - a[1]).findIndex(([id]) => id === sid) + 1;
      const before = inCup ? rankOf(c.squadScores) : null;
      const squadScores = inCup ? { ...c.squadScores, [sid]: c.squadScores[sid] + gained } : c.squadScores;
      const after = inCup ? rankOf(squadScores) : null;
      const offerUsed = offer ? { ...c.offerUsed, [offer.id]: c.offerUsed[offer.id] + 1 } : c.offerUsed;
      const dishBumps = { ...c.dishBumps };
      for (const s of sections) for (const it of s.items) dishBumps[it.id] = (dishBumps[it.id] || 0) + it.qty;
      return {
        ...c, squadScores, offerUsed, dishBumps,
        squadOrders: inCup ? { ...c.squadOrders, [sid]: c.squadOrders[sid] + 1 } : c.squadOrders,
        lastEffects: { placedAt, gained, before, after, squadName: squad.name, offer: offer?.title || null },
      };
    });
  }, [placedAt, pay, sections, offer, squad, members.length]);

  useEffect(() => {
    const e = campus.lastEffects;
    if (e && e.after && e.after < e.before) say(`🏆 ${e.squadName} moved up to #${e.after} in the Campus Cup`, 3200);
  }, [campus.lastEffects]); // eslint-disable-line

  const startSquadOrder = useCallback((opts = {}) => {
    setAnchor(opts.anchor || null);
    if (opts.offer !== undefined) setOffer(opts.offer);
    if (opts.squadId) setSquadId(opts.squadId);
    setPoll(null); setDecision(null); setSections([]); setPricing({ state: 'idle' }); setPay(null); setPlacedAt(null);
    go('squadorder');
  }, [go]);

  // Switching campus keeps you verified until the new campus is verified; Back cancels.
  const signOut = () => { setOnboardStart('campus'); go('onboard'); };
  const finishOnboarding = (r) => {
    setVerified(true); setVerifiedEmail(r.email); setCampusTab('drop');
    setHistory((h) => h.filter((x) => x.screen !== 'onboard'));
    setScreen('home'); setVertical('campus');
  };

  const reset = () => {
    setScreen('home'); setVertical('food'); setHistory([]); setMode('food'); setPoll(null); setDecision(null); setSections([]); setPricing({ state: 'idle' });
    setPay(null); setPlacedAt(null); setAnchor(null); setOffer(null); setCampus(initialCampus()); setConsent(initialConsent()); setLastOrder(null); setDineView(null);
    setCoach(true); setVerified(false); setOnboardStart('intro'); setCampusTab('drop'); setHhTile('all'); setCampusQuery(''); setSoloCart(null); setRestaurantView(null); setSquadId('wingb');
    setRules({ fees: 'section', taxes: 'proportional', discount: 'proportional', discountTo: HOST_ID });
  };

  const ctx = {
    go, back, goHome, say, screen, mode, setMode, coach, lastOrder, setLastOrder, dineView, openDine, vertical, openVertical,
    verified, setVerified, verifiedEmail, setVerifiedEmail, onboardStart, signOut, finishOnboarding, setBarTone,
    campusTab, setCampusTab, hhTile, setHhTile, campusQuery, setCampusQuery, consent, setConsent,
    squad, squadId, setSquadId, allSquads, members, hostId: HOST_ID, data: DATA,
    restaurantView, openRestaurant, soloCart, setSoloCart,
    anchor, setAnchor, offer, setOffer, startSquadOrder,
    poll, setPoll, decision, setDecision,
    sections, setSections, updateSections, rules, setRules, shares,
    pricing, priceBasket, menus, setMenus,
    pay, setPay, placedAt, setPlacedAt,
    campus, setCampus, applyOrderEffects,
    taxEstimate: DECIDER.taxEstimate, status,
  };

  const Screen = { home: Home, onboard: OnboardScreen, restaurant: Restaurant, cart: Cart, squad: Squad, squadorder: SquadOrder, poll: Poll, decider: Decider, basket: Basket, pay: Pay, placed: Placed, account: Account, order: SoloOrder, dine: Dine }[screen] || Home;
  const campusTheme = (screen === 'home' && vertical === 'campus') || CAMPUS_SCREENS.has(screen) || ((screen === 'restaurant' || screen === 'cart' || screen === 'order') && mode === 'campus');
  const bar = screen === 'home' ? vertical : screen === 'onboard' ? barTone : '';
  const whyKey = screen === 'home' ? (vertical === 'campus' ? `home:campus:${campusTab}` : `home:${vertical}`) : screen;
  const time = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: false });

  return (
    <LabelsContext.Provider value={labels}>
      <div className="stage">
        <div className={`phone ${campusTheme ? 'campus' : ''}`} style={{ zoom }}>
          <div className={`statusbar ${bar}`}><span>{time}</span><span className="island" /><span className="sb-r">●●● 🔋</span></div>
          <Screen ctx={ctx} key={screen} />
          <div id="sheet-root" />
          <Toast text={toast} />
        </div>
        <Panel status={status} labels={labels} setLabels={setLabels} screen={screen} vertical={vertical} campusTab={campusTab} go={go} reset={reset}
          ready={{ sections: sections.length > 0, pay: !!pay }} verified={verified} why={WHY[whyKey]}
          skipLogin={() => { setVerified(true); setVerifiedEmail(DATA.account.email); }}
          fresh={() => { setVerified(false); setOnboardStart('intro'); }} />
      </div>
    </LabelsContext.Provider>
  );
}

function OnboardScreen({ ctx }) {
  return <Onboarding ctx={ctx} startAt={ctx.onboardStart} onDone={ctx.finishOnboarding} />;
}

function Panel({ status, labels, setLabels, screen, vertical, campusTab, go, reset, ready, verified, why, skipLogin, fresh }) { if (PUBLIC) return <Inspector status={status} reset={reset} screen={screen} vertical={vertical} campusTab={campusTab} />;
  const st = status?.status || {};
  const dot = (v) => { v = String(v || ''); return !v ? 'err' : v.startsWith('live') ? 'live' : v.startsWith('connecting') ? 'connecting' : (v === 'offline' || v.startsWith('cooling')) ? 'offline' : 'err'; };
  const [waitNote, setWaitNote] = useState('');
  const name = { food: 'Swiggy Food', dineout: 'Dineout', scenes: 'Scenes' };
  const [retrying, setRetrying] = useState(false);
  const bad = ['food', 'dineout', 'scenes'].filter((k) => String(st[k] || '').startsWith('error'));
  const cooling = ['food', 'dineout', 'scenes'].filter((k) => String(st[k] || '').startsWith('cooling'));
  const canJump = (s) => {
    if (['home', 'onboard', 'squadorder', 'decider'].includes(s.id)) return true;
    if (s.id === 'basket') return ready.sections;
    return ready.pay;
  };
  const isCur = (s) => screen === s.id && (s.id !== 'home' || (s.vertical === vertical && (vertical !== 'campus' || s.tab === campusTab)));
  return (
    <div className="panel">
      <h3>Presenter panel</h3>
      <div className="muted">Outside the phone - crop it out of the recording.</div>
      <div className="box">
        <div className="bold" style={{ color: '#fff', marginBottom: 4 }}>Swiggy MCP connection</div>
        {!status && <div className="muted">Backend not running. Start it with <b>npm run dev</b>.</div>}
        {status && ['food', 'dineout', 'scenes'].map((k) => (
          <div className="row" key={k}><span><span className={`dot ${dot(st[k])}`} />{name[k]}</span><span className="muted">{st[k] === 'live' ? 'live' : st[k] === 'offline' ? 'saved data' : String(st[k] || '').startsWith('connecting') ? st[k] : String(st[k] || '').startsWith('cooling') ? 'paused · saved data' : String(st[k] || '').startsWith('live (') ? 'live · slowing down' : 'not connected'}</span></div>
        ))}
        {status && cooling.length > 0 && (
          <div className="panel-note">Swiggy is limiting requests right now (error 429). The app keeps working on saved Swiggy data and reconnects by itself in a few minutes. Don't restart it or run fresh-login: every new attempt resets Swiggy's limit.</div>
        )}
        {status && bad.length > 0 && (
          <>
            <div className="panel-err">{bad.map((k) => <div key={k}><b>{name[k]}:</b> {String(st[k]).replace(/^error:\s*/, '')}</div>)}</div>
            <div className="muted" style={{ fontSize: 12, margin: '6px 0' }}>The app keeps working on saved Swiggy data. To go live: press Reconnect and finish the Swiggy login in the browser tab that opens. Still red? Stop the app (Ctrl+C) and run <b>npm run fresh-login</b>.</div>
            <button className="panel-btn" disabled={retrying} onClick={() => { setRetrying(true); api.reconnect().then((r) => { setWaitNote(r?.cooling ? `Swiggy asked us to wait. Trying again by itself in about ${r.waitMin} min.` : ''); }).catch(() => {}).finally(() => setTimeout(() => setRetrying(false), 4000)); }}>{retrying ? 'Reconnecting…' : 'Reconnect to Swiggy'}</button>
            {waitNote && <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{waitNote}</div>}
          </>
        )}
      </div>
      {why && (
        <div className="box why">
          <div className="bold" style={{ color: '#fff', marginBottom: 4 }}>Why this screen exists</div>
          <div className="why-row"><b>Student</b>{why.user}</div>
          <div className="why-row"><b>Swiggy</b>{why.swiggy}</div>
          <div className="why-row muted"><b>Data</b>{why.live}</div>
        </div>
      )}
      <div className="box">
        <div className="row"><span>Start the demo over</span><button onClick={reset}>Reset</button></div>
        <div className="row"><span>Campus login</span>{verified ? <button onClick={fresh}>Show again</button> : <button onClick={skipLogin}>Skip</button>}</div>
        <div className="row"><span>LIVE / simulated tags</span><button className={labels ? 'on' : ''} onClick={() => setLabels(!labels)}>{labels ? 'On' : 'Off'}</button></div>
      </div>
      <div className="box steps">
        <div className="bold" style={{ color: '#fff', marginBottom: 4 }}>Demo path</div>
        {STEPS.map((s, i) => (
          <button key={i} className={isCur(s) ? 'cur' : ''} disabled={!canJump(s)} style={{ opacity: canJump(s) ? 1 : 0.4 }} onClick={() => {
            if (s.fresh) fresh();
            if (s.vertical === 'campus' && !verified) skipLogin();
            go(s.id, { vertical: s.vertical, tab: s.tab });
          }}>{s.label}</button>
        ))}
      </div>
    </div>
  );
}
