import React, { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Sheet, AvatarStack } from '../../ui.jsx';
import { membersOf } from '../../mockData.js';

// Live data shared by the Campus tabs, cached for the session so switching tabs is instant.
export const cache = { feed: null, finale: null, chips: {}, out: {}, events: null, dineHome: null };
export const parseCost = (c) => parseInt(String(c || '').replace(/[^\d]/g, ''), 10) || null;
export function to24(t) { const m = String(t).match(/(\d+):(\d+)\s*([AP]M)/); if (!m) return 0; let h = +m[1] % 12; if (m[3] === 'PM') h += 12; return h + +m[2] / 60; }

// Trending dishes + restaurants near campus (live), loaded once.
export async function loadFeed(data) {
  if (cache.feed) return cache.feed;
  const qs = data.trending.queries;
  const restLists = await Promise.allSettled(qs.map((q) => api.restaurants(q)));
  const dishLists = await Promise.allSettled(qs.map((q) => api.dishes(q)));
  const restaurants = {};
  let src = 'live';
  restLists.forEach((r) => { if (r.status === 'fulfilled') { if (r.value.source !== 'live') src = 'snapshot'; r.value.data.forEach((x) => { restaurants[x.id] = x; }); } });
  const byQuery = dishLists.map((r) => (r.status === 'fulfilled' ? r.value.data : []));
  dishLists.forEach((r) => { if (r.status === 'fulfilled' && r.value.source !== 'live') src = 'snapshot'; });
  const fallbackImg = restLists.map((r) => (r.status === 'fulfilled' ? r.value.data.find((x) => x.image)?.image : null));
  const picked = [];
  const seen = new Set();
  const add = (d, qi) => { if (!d || seen.has(d.id) || picked.length >= 8) return; seen.add(d.id); picked.push({ ...d, image: d.image || restaurants[d.restaurantId]?.image || fallbackImg[qi] || null }); };
  // #1 is a shareable biryani (₹300-450) so the squad demo has a dish for two
  add(byQuery[0].find((d) => d.price >= 300 && d.price <= 450), 0);
  for (let i = 0; i < 6; i++) byQuery.forEach((list, qi) => add(list[i], qi));
  let places = { data: [], source: 'live' };
  try { places = await api.restaurants('cafe'); } catch { /* ignore */ }
  places.data.forEach((x) => { restaurants[x.id] = restaurants[x.id] || x; });
  cache.feed = { dishes: picked, restaurants, dishSrc: picked.length ? src : null, places: places.data.filter((p) => p.open).slice(0, 6), placeSrc: places.source };
  return cache.feed;
}

export function useFeed(data) {
  const [feed, setFeed] = useState(cache.feed);
  useEffect(() => { if (!cache.feed) loadFeed(data).then(setFeed).catch(() => {}); }, []); // eslint-disable-line
  return feed;
}

// A restaurant object good enough to open its page, even when we only know id + name.
export const restOf = (feed, id, name) => feed?.restaurants[id] || { id, name };

// Pick which squad to order with.
export function SquadPicker({ ctx, open, onClose, onPick, minSize = 1, title = 'Order with which squad?' }) {
  if (!open) return null;
  const mine = ctx.allSquads.filter((s) => s.members.includes(ctx.hostId) && !s.fresh);
  return (
    <Sheet open onClose={onClose} title={title}>
      {mine.map((s) => {
        const ok = s.members.length >= minSize;
        return (
          <div key={s.id} className={`paymethod ${ok ? '' : 'off'}`} onClick={() => {
            if (!ok) { ctx.say(`This deal needs a squad of ${minSize}+`); return; }
            onClose(); onPick(s.id);
          }}>
            <span className="sq-emoji">{s.emoji}</span>
            <div className="grow">
              <div className="bold">{s.name}</div>
              <div className="row" style={{ gap: 6, marginTop: 3 }}><AvatarStack ids={s.members} size={18} max={5} /><span className="tiny">{s.members.length} people</span></div>
            </div>
            <span className="go-chip">{ok ? 'Pick' : `${minSize}+ only`}</span>
          </div>
        );
      })}
    </Sheet>
  );
}

export function DealSheet({ ctx, offer, onClose }) {
  const [picking, setPicking] = useState(false);
  if (!offer) return null;
  return (
    <>
      <Sheet open={!picking} onClose={onClose} title={null}>
        <div className="deal-hero" style={{ background: `linear-gradient(135deg, ${offer.color}, ${offer.color}cc)` }}>
          <div className="deal-brand">{offer.brand} <span className="sponsored">Sponsored</span></div>
          <div className="deal-title">{offer.burst}</div>
          <div className="deal-text">{offer.title} · {offer.text}</div>
          <div className="art">{offer.art}</div>
        </div>
        <div className="deal-terms">
          {offer.terms.map((t) => <div key={t} className="row"><span className="tick-s">✓</span><span>{t}</span></div>)}
          <div className="row"><span className="tick-s">⏱</span><span>{offer.validity}</span></div>
        </div>
        <div className="deal-proof">{ctx.campus.offerUsed[offer.id]} {ctx.data.campus.name} squads used this</div>
        <div className="tiny" style={{ marginTop: 8 }}>{offer.brand} pays for this discount. Swiggy shows it only to verified students.</div>
        <div className="btn-pair" style={{ marginTop: 14 }}>
          <button className="btn-soft" onClick={onClose}>Not now</button>
          <button className="btn-strong" onClick={() => setPicking(true)}>Use with a squad</button>
        </div>
      </Sheet>
      <SquadPicker ctx={ctx} open={picking} minSize={offer.minSquad} onClose={() => { setPicking(false); onClose(); }}
        onPick={(squadId) => ctx.startSquadOrder({ offer, squadId, anchor: null })} />
    </>
  );
}

export const squadMembers = (ctx, id) => membersOf(ctx.allSquads.find((s) => s.id === id));
