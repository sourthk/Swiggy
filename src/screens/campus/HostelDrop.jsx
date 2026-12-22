import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Src, Img, VegDot, AvatarStack, Sheet, short } from '../../ui.jsx';
import { cache, parseCost, useFeed, DealSheet, SquadPicker, restOf } from './shared.jsx';

// Sub-tabs, like Food's All / Gourmet / Offers / Bolt row.
export const SUBTABS = [
  { id: 'all', ic: '✨', label: 'All' },
  { id: 'late', ic: '🌙', label: 'Night Owl' },
  { id: 'budget', ic: '🪙', label: 'Under ₹150' },
  { id: 'packs', ic: '🍱', label: 'Squad Packs' },
  { id: 'deals', ic: '🏷️', label: 'Deals' },
  { id: 'fav', ic: '🔥', label: 'Trending' },
];
const HINTS = ["Try 'biryani under ₹150'", "Try 'open till 3 am'", "Try 'momos for the wing'"];

function SearchRow({ ctx }) {
  const [hint, setHint] = useState(0);
  const [picking, setPicking] = useState(false);
  useEffect(() => { const t = setInterval(() => setHint((h) => (h + 1) % HINTS.length), 2600); return () => clearInterval(t); }, []);
  const val = ctx.campusQuery;
  const setVal = ctx.setCampusQuery;
  return (
    <div className="cp-srch-row">
      <label className="cp-srch">
        <span className="cp-srch-ic">⌕</span>
        <input value={val} placeholder={HINTS[hint]} onChange={(e) => { setVal(e.target.value); if (ctx.campusTab !== 'drop') ctx.setCampusTab('drop'); }} />
        {val && <button className="cp-x" onClick={() => setVal('')}>✕</button>}
      </label>
      <button className="cp-side" onClick={() => setPicking(true)}><span>👥</span>SQUAD</button>
      <SquadPicker ctx={ctx} open={picking} onClose={() => setPicking(false)} onPick={(squadId) => ctx.startSquadOrder({ squadId, offer: null })} />
    </div>
  );
}

// Everything inside the yellow Campus panel under the tabs.
export function CampusPanel({ ctx }) {
  const t = ctx.campusTab;
  return (
    <>
      <div className="cp-dots" />
      <SearchRow ctx={ctx} />
      {t === 'drop' && (
        <div className="cp-subtabs">
          {SUBTABS.map((s) => (
            <button key={s.id} className={ctx.hhTile === s.id ? 'on' : ''} onClick={() => ctx.setHhTile(s.id)}>
              <span className="si">{s.ic}</span>{s.label}
            </button>
          ))}
        </div>
      )}
      {t === 'drop' && ctx.hhTile === 'all' && !ctx.campusQuery && <CampusHero ctx={ctx} />}
      {t === 'cup' && <PanelLine kicker="CAMPUS CUP" big={<>Squads ranked by<br /><mark>who joins.</mark></>} />}
      {t === 'squads' && <PanelLine kicker="YOUR SQUADS" big={<>Order together.<br /><mark>Pay your own share.</mark></>} />}
      {t === 'out' && <PanelLine kicker="HANGOUTS" big={<>Plan the next<br /><mark>squad night.</mark></>} />}
    </>
  );
}

function PanelLine({ kicker, big }) {
  return <div className="cp-line"><small>{kicker}</small><div className="cp-big">{big}</div></div>;
}

function CampusHero({ ctx }) {
  const feed = useFeed(ctx.data);
  const [deal, setDeal] = useState(null);
  const [splitInfo, setSplitInfo] = useState(false);
  const [picking, setPicking] = useState(false);
  const pics = feed ? Object.values(feed.restaurants).filter((r) => r.image).slice(0, 10) : [];
  const offer = ctx.data.offers[0];
  return (
    <>
      <div className="cp-hero">
        <div className="cp-kick">EXAM WEEK AT {ctx.data.campus.name}</div>
        <div className="cp-head">Order as a <mark>wing.</mark><br />Pay as <span className="cp-u">you.</span></div>
        <div className="cp-strip"><div className="cp-strip-row">{[...pics, ...pics].map((r, i) => <Img key={i} className="cp-strip-img" src={r.image} alt={r.name} />)}</div></div>
      </div>
      <div className="cp-tiles">
        <button className="cp-tile t1" onClick={() => setSplitInfo(true)}>
          <b>One cart, everyone pays</b><span className="cp-tile-big">SPLIT<br />THE BILL</span>
          <span className="cp-split-mini"><i>₹212</i><i>₹248</i><i>₹190</i></span>
        </button>
        <button className="cp-tile t2" onClick={() => setDeal(offer)}>
          <b>Squads of 5+</b><span className="cp-tile-big">₹150<br />OFF</span><span className="cp-burst">after 11 pm</span>
        </button>
        <button className="cp-tile t3" onClick={() => ctx.setHhTile('late')}>
          <b>Open past</b><span className="cp-tile-big">1 AM</span><span className="cp-tile-em">🌙</span>
        </button>
        <button className="cp-tile t4" onClick={() => ctx.setHhTile('budget')}>
          <b>Pocket money</b><span className="cp-tile-big">₹150</span><span className="cp-tile-em">🪙</span>
        </button>
      </div>
      <div className="cp-powered">
        <span>POWERED BY</span>
        {ctx.data.offers.map((o) => <button key={o.id} className="cp-brand" onClick={() => setDeal(o)}>{o.brand}</button>)}
      </div>
      <StreakStrip ctx={ctx} />
      <DealSheet ctx={ctx} offer={deal} onClose={() => setDeal(null)} />
      <SplitSheet ctx={ctx} open={splitInfo} onClose={() => setSplitInfo(false)} onStart={() => { setSplitInfo(false); setPicking(true); }} />
      <SquadPicker ctx={ctx} open={picking} onClose={() => setPicking(false)} onPick={(squadId) => ctx.startSquadOrder({ squadId, offer: null })} />
    </>
  );
}

// The campus streak, kept small: one line, taps through to the Cup.
export function StreakStrip({ ctx }) {
  const s = ctx.data.campus.streak;
  const today = s.today + (ctx.campus.lastEffects ? 6 : 0);
  return (
    <button className="cp-streak" onClick={() => ctx.setCampusTab('cup')}>
      <span>🔥 Campus streak · day {s.days}</span>
      <span className="cp-streak-bar"><i style={{ width: `${Math.min(100, (today / s.target) * 100)}%` }} /></span>
      <b>{today}/{s.target}</b>
    </button>
  );
}

// What "Split the bill" means, in three steps, before starting.
function SplitSheet({ ctx, open, onClose, onStart }) {
  return (
    <Sheet open={open} onClose={onClose} title="Split the bill">
      <div className="split-how">
        <div><span>1</span><p><b>One cart for the squad.</b> Everyone adds their budget and craving from their own phone.</p></div>
        <div><span>2</span><p><b>Split to the rupee.</b> Each person's share covers their items, plus a fair cut of delivery and taxes.</p></div>
        <div><span>3</span><p><b>Everyone pays Swiggy directly</b> from their own UPI. Nobody fronts the full amount or chases friends.</p></div>
      </div>
      <div className="split-eg">
        <div className="between"><span className="bold">Wing B · biryani night</span><span className="bold">₹1,240</span></div>
        <div className="split-eg-row">{[['You', 212], ['Rohan', 248], ['Priya', 190], ['Arjun', 205], ['Sneha', 196], ['Ananya', 189]].map(([n, a]) => <span key={n}><b>₹{a}</b>{n}</span>)}</div>
      </div>
      <div className="btn-pair" style={{ marginTop: 14 }}>
        <button className="btn-soft" onClick={onClose}>Not now</button>
        <button className="btn-strong" onClick={onStart}>Pick a squad</button>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- body
export default function CampusHome({ ctx }) {
  const { data, campus } = ctx;
  const feed = useFeed(data);
  const [deal, setDeal] = useState(null);
  const [picking, setPicking] = useState(false);
  const [seg, setSeg] = useState('trend');
  const fx = campus.lastEffects;
  const sub = ctx.hhTile;
  const q = ctx.campusQuery.trim().toLowerCase();

  if (q) return <SearchResults ctx={ctx} feed={feed} q={q} />;

  return (
    <>
      {fx && sub === 'all' && (
        <div className="fx">
          <b>{fx.squadName}'s order is in.</b> +{fx.gained} Squad Score{fx.after && fx.after < fx.before ? ` · Campus Cup #${fx.before} → #${fx.after}` : ''}
        </div>
      )}

      {sub === 'all' && (
        <>
          <div className="cp-seg">
            <button className={seg === 'trend' ? 'on' : ''} onClick={() => setSeg('trend')}>TRENDING ON CAMPUS</button>
            <button className={seg === 'new' ? 'on' : ''} onClick={() => setSeg('new')}>NEW NEAR CAMPUS</button>
          </div>
          <div className="cp-cards">
            {!feed && [0, 1, 2].map((i) => <div key={i} className="cp-card"><div className="cp-card-img skeleton" /></div>)}
            {feed && seg === 'trend' && feed.dishes.slice(0, 8).map((d, i) => {
              const c = data.trending.counts[i] || { orders: 90 };
              return (
                <div key={d.id} className="cp-card" onClick={() => ctx.openRestaurant(restOf(feed, d.restaurantId, d.restaurantName), d.id)}>
                  <div className="cp-card-img">
                    <Img className="img" src={d.image} alt={d.name} />
                    <span className="cp-rank">#{i + 1}</span>
                    <div className="cp-ov"><b>{(c.orders + (campus.dishBumps[d.id] || 0)).toLocaleString('en-IN')} ORDERS</b><small>THIS WEEK ON CAMPUS</small></div>
                  </div>
                  <div className="cp-card-nm"><VegDot veg={d.veg} /> {d.name}</div>
                  <div className="cp-card-sub">{short(d.restaurantName)} · ₹{d.price}</div>
                </div>
              );
            })}
            {feed && seg === 'new' && feed.places.map((p, i) => (
              <div key={p.id} className="cp-card" onClick={() => ctx.openRestaurant(p)}>
                <div className="cp-card-img">
                  <Img className="img" src={p.image} alt={p.name} />
                  <span className="cp-rank new">NEW</span>
                  <div className="cp-ov"><b>{data.newNearCampus.openedLabels[i % data.newNearCampus.openedLabels.length].toUpperCase()}</b>{i === data.newNearCampus.boostIndex && <span className="cp-ad">AD</span>}</div>
                </div>
                <div className="cp-card-nm">{short(p.name)}</div>
                <div className="cp-card-sub">★ {p.rating} · {p.etaRange?.toLowerCase()}</div>
              </div>
            ))}
          </div>
          {seg === 'trend' && <div className="privacy">Campus totals, shown when 20+ students ordered a dish. Nobody sees what you order.</div>}

          <div className="cp-bubble" onClick={() => setPicking(true)}>
            <AvatarStack ids={ctx.members.map((m) => m.id)} size={30} max={4} />
            <div className="grow">
              <b>Ordering with your wing?</b>
              <span>One cart that fits everyone's budget. Each person pays their own share.</span>
            </div>
            <span className="cp-go">Start</span>
          </div>

          <div className="cp-sec"><div className="cp-sec-t">STUDENT DEALS</div><span className="tiny">Funded by brands · verified students only</span></div>
          <div className="cp-deals">
            {data.offers.map((o, i) => (
              <div key={o.id} className={`cp-deal d${i}`} onClick={() => setDeal(o)}>
                <div className="cp-deal-brand">{o.brand} <span>SPONSORED</span></div>
                <div className="cp-deal-big">{o.burst}</div>
                <div className="cp-deal-t">{o.title}</div>
                <div className="cp-deal-art">{o.art}</div>
              </div>
            ))}
          </div>
          <div className="privacy">Brand deals on Campus never include alcohol, tobacco or energy drinks.</div>
        </>
      )}

      {sub === 'deals' && <DealsList ctx={ctx} feed={feed} onDeal={setDeal} />}
      {['late', 'budget', 'packs', 'fav'].includes(sub) && <TileList ctx={ctx} feed={feed} chip={sub} />}
      <div style={{ height: 28 }} />

      <DealSheet ctx={ctx} offer={deal} onClose={() => setDeal(null)} />
      <SquadPicker ctx={ctx} open={picking} onClose={() => setPicking(false)} onPick={(squadId) => ctx.startSquadOrder({ squadId, offer: null })} />
    </>
  );
}

function DealsList({ ctx, feed, onDeal }) {
  const newPlace = feed?.places?.[ctx.data.newNearCampus.boostIndex] || feed?.places?.[0];
  return (
    <>
      <div className="cp-sec"><div className="cp-sec-t">STUDENT DEALS</div><span className="tiny">Funded by brands and restaurants</span></div>
      {ctx.data.offers.map((o, i) => (
        <div key={o.id} className={`cp-deal wide d${i}`} onClick={() => onDeal(o)}>
          <div className="cp-deal-brand">{o.brand} <span>SPONSORED</span></div>
          <div className="cp-deal-big">{o.burst}</div>
          <div className="cp-deal-t">{o.title} · {o.text}</div>
          <div className="cp-deal-art">{o.art}</div>
        </div>
      ))}
      {newPlace && (
        <div className="cp-deal wide d3" onClick={() => ctx.openRestaurant(newPlace)}>
          <div className="cp-deal-brand">New near campus <span>AD</span></div>
          <div className="cp-deal-big">{short(newPlace.name)}</div>
          <div className="cp-deal-t">★ {newPlace.rating} · {newPlace.etaRange?.toLowerCase()} · see the menu</div>
          <div className="cp-deal-art">☕</div>
        </div>
      )}
      <div className="privacy">Brand deals on Campus never include alcohol, tobacco or energy drinks.</div>
    </>
  );
}

function SearchResults({ ctx, feed, q }) {
  const all = feed ? Object.values(feed.restaurants) : [];
  const rest = all.filter((r) => `${r.name} ${r.cuisines.join(' ')}`.toLowerCase().includes(q));
  const dishes = (feed?.dishes || []).filter((d) => d.name.toLowerCase().includes(q));
  return (
    <>
      <div className="cp-sec"><div className="cp-sec-t">RESULTS FOR “{q.toUpperCase()}”</div></div>
      {dishes.map((d) => (
        <div key={d.id} className="cp-row" onClick={() => ctx.openRestaurant(restOf(feed, d.restaurantId, d.restaurantName), d.id)}>
          <Img className="cp-row-img" src={d.image} alt={d.name} />
          <div className="grow"><b><VegDot veg={d.veg} /> {d.name}</b><span>{short(d.restaurantName)} · ₹{d.price}</span></div>
        </div>
      ))}
      {rest.map((r) => (
        <div key={r.id} className="cp-row" onClick={() => ctx.openRestaurant(r)}>
          <Img className="cp-row-img" src={r.image} alt={r.name} />
          <div className="grow"><b>{short(r.name)}</b><span>★ {r.rating} · {r.costForTwo} · {r.etaRange?.toLowerCase()}</span></div>
        </div>
      ))}
      {feed && !rest.length && !dishes.length && <div className="pad sub" style={{ padding: 16 }}>Nothing near campus matches “{q}”.</div>}
    </>
  );
}

const LIST_COPY = {
  late: ['OPEN PAST 1 AM', 'Live restaurants near SPJIMR. Late hours are simulated.'],
  budget: ['UNDER ₹150 A HEAD', "From Swiggy's live cost for two."],
  packs: ['SQUAD PACKS', 'Family packs and combos to split.'],
  fav: ['TRENDING ON CAMPUS', 'Most ordered by SPJIMR students this week.'],
};

function TileList({ ctx, feed, chip }) {
  const [res, setRes] = useState(cache.chips[chip] || null);
  const all = useMemo(() => (feed ? Object.values(feed.restaurants).filter((r) => r.open) : []), [feed]);

  useEffect(() => {
    if (!feed) return;
    if (cache.chips[chip]) { setRes(cache.chips[chip]); return; }
    setRes(null);
    (async () => {
      let out;
      if (chip === 'late') {
        const hours = ctx.data.chips.lateNightHours;
        out = { kind: 'rest', src: 'live', items: all.filter((r) => /roll|burger|biryani|fast|snack|wrap|chinese/i.test(r.cuisines.join(' '))).slice(0, 6).map((r, i) => ({ ...r, tag: `OPEN ${hours[i % hours.length].toUpperCase()}` })) };
      } else if (chip === 'budget') {
        out = { kind: 'rest', src: 'live', items: all.filter((r) => (parseCost(r.costForTwo) || 999) <= 300).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6).map((r) => ({ ...r, tag: `₹${Math.round(parseCost(r.costForTwo) / 2)} A HEAD` })) };
      } else if (chip === 'fav') {
        out = { kind: 'dish', src: feed.dishSrc, items: feed.dishes.slice(0, 6).map((d, i) => ({ ...d, tag: `${(ctx.data.trending.counts[i]?.orders || 90) + (ctx.campus.dishBumps[d.id] || 0)} ORDERS` })) };
      } else {
        const food = (list) => list.filter((x) => x.price >= 400 && !/ice cream|kulfi|scoop|dessert|\d+\s?(g|gm|kg|ml)\b/i.test(`${x.name} ${x.restaurantName}`));
        const d = await api.dishes('family pack').catch(() => ({ data: [], source: 'estimate' }));
        let items = food(d.data);
        if (items.length < 4) {
          const more = await api.dishes('combo').catch(() => ({ data: [] }));
          items = [...items, ...food(more.data).filter((x) => !items.find((y) => y.id === x.id))];
        }
        out = { kind: 'dish', src: d.source, items: items.slice(0, 6).map((x) => ({ ...x, tag: 'FEEDS 3–4' })) };
      }
      cache.chips[chip] = out;
      setRes(out);
    })();
  }, [chip, feed]); // eslint-disable-line

  const [title, note] = LIST_COPY[chip];
  return (
    <>
      <div className="cp-sec"><div><div className="cp-sec-t">{title}</div><span className="tiny">{note}</span></div><Src kind={res?.src || 'live'} /></div>
      {!res && [0, 1, 2].map((i) => <div key={i} className="cp-big-card"><div className="cp-big-img skeleton" /><div className="grow"><div className="skel-line" /><div className="skel-line short" /></div></div>)}
      {res?.items.map((x) => {
        const isDish = res.kind === 'dish';
        const r = isDish ? restOf(feed, x.restaurantId, x.restaurantName) : x;
        return (
          <div key={x.id} className="cp-big-card" onClick={() => (isDish ? ctx.openRestaurant(r, x.id) : ctx.openRestaurant(x))}>
            <div className="cp-big-img">
              <Img className="img" src={x.image || r.image} alt={x.name} />
              <div className="cp-ov sm"><b>{x.tag}</b></div>
            </div>
            <div className="grow">
              <div className="cp-big-nm">{isDish && <VegDot veg={x.veg} />} {isDish ? x.name : short(x.name)}</div>
              <div className="cp-big-meta">{isDish ? `${short(x.restaurantName)} · ₹${x.price}` : `★ ${x.rating} · ${x.etaRange?.toLowerCase()}`}</div>
              {!isDish && <div className="cp-big-sub">{x.cuisines.slice(0, 3).join(', ')} · {x.costForTwo}</div>}
            </div>
          </div>
        );
      })}
      {res && !res.items.length && <div className="sub" style={{ padding: '8px 16px' }}>Nothing matched right now.</div>}
    </>
  );
}
