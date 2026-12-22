import React, { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Src, Sheet, AvatarStack } from '../../ui.jsx';
import { cache, parseCost, to24 } from './shared.jsx';

const CHIP_IDS = ['study', 'hours', 'celebrate'];
const PRICE_STEPS = [400, 600, 800, 1000, 1200, 1500, 2000, 2500];
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

// Hangouts: live Dineout tables near campus, filtered for students, sent to a squad.
export default function OutAbout({ ctx }) {
  const h = ctx.data.outAbout;
  const [chip, setChip] = useState('study');
  const [res, setRes] = useState(cache.out.study || null);
  const [maxCost, setMaxCost] = useState(null); // null = any price

  useEffect(() => {
    if (cache.out[chip]) { setRes(cache.out[chip]); return; }
    setRes(null);
    (async () => {
      const d = await api.dineout(h.queries[chip]).catch(() => ({ data: [], source: 'estimate' }));
      let items = d.data;
      if (chip === 'study') items = [...items].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      if (chip === 'hours') {
        const [from, to] = ctx.data.chips.dineoutStudentWindow;
        const top = items.slice(0, 3);
        items = [];
        for (const r of top) {
          const sl = await api.slots(r.id, tomorrow()).catch(() => null);
          const within = (sl?.data.slots || []).filter((s) => { const t = to24(s.time); return t >= from && t < to; });
          items.push({ ...r, slots: within.slice(0, 4), deal: sl?.data.deals.find((x) => !/free/i.test(x.type))?.title });
        }
      }
      const out = { src: d.source, items: items.slice(0, 12) };
      cache.out[chip] = out;
      setRes(out);
    })();
  }, [chip]); // eslint-disable-line

  const shown = (res?.items || []).filter((x) => !maxCost || (parseCost(x.costForTwo) || 99999) <= maxCost).slice(0, 8);
  return (
    <>
      <div className="sec-h">
        <div><div className="sec-t">{h.title}</div><div className="tiny">{h.sub}</div></div>
        <Src kind={res?.src || 'live'} />
      </div>
      <div className="hscroll chips">
        {CHIP_IDS.map((id) => <button key={id} className={`chip ${chip === id ? 'on' : ''}`} onClick={() => setChip(id)}>{h.chips[id]}</button>)}
      </div>
      <div className="price-filter">
        <div className="between">
          <span className="bold">Cost for two</span>
          <span className="pf-val">{maxCost ? `Up to ₹${maxCost}` : 'Any price'}</span>
        </div>
        <input type="range" min="0" max={PRICE_STEPS.length} step="1" value={maxCost ? PRICE_STEPS.indexOf(maxCost) : PRICE_STEPS.length}
          style={{ '--pf': `${((maxCost ? PRICE_STEPS.indexOf(maxCost) : PRICE_STEPS.length) / PRICE_STEPS.length) * 100}%` }}
          onChange={(e) => { const i = +e.target.value; setMaxCost(i >= PRICE_STEPS.length ? null : PRICE_STEPS[i]); }} />
        <div className="pf-quick">
          {[500, 800, 1200].map((v) => <button key={v} className={maxCost === v ? 'on' : ''} onClick={() => setMaxCost(maxCost === v ? null : v)}>Under ₹{v}</button>)}
          <button className={!maxCost ? 'on' : ''} onClick={() => setMaxCost(null)}>Any</button>
        </div>
      </div>
      {!res && [0, 1, 2].map((i) => <div key={i} className="hang-card"><div className="hang-ic skeleton" /><div className="grow"><div className="skel-line" /><div className="skel-line short" /></div></div>)}
      {shown.map((r) => (
        <div key={r.id} className="hang-card tappable" onClick={() => ctx.openDine(r)}>
          <div className="hang-ic">{chip === 'celebrate' ? '🎉' : '☕'}</div>
          <div className="grow">
            <div className="between"><span className="bold ellipsis">{r.name}</span><span className="rating"><i>★</i>{r.rating}</span></div>
            <div className="tiny ellipsis">{(r.cuisines || []).slice(0, 2).join(', ')} · {r.costForTwo} · {r.area}</div>
            {r.slots && (
              <div className="row" style={{ gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                {r.slots.length ? r.slots.map((s) => <span key={s.ts} className="pill">{s.time}</span>) : <span className="tiny">No 3–7 pm tables tomorrow</span>}
              </div>
            )}
            {r.deal && <div className="tiny" style={{ color: 'var(--green)', marginTop: 3 }}>{r.deal}</div>}
          </div>
          <span className="chev">›</span>
        </div>
      ))}
      {res && !shown.length && (
        <div className="mart-empty">{res.items.length ? `Nothing here under ₹${maxCost} for two. ` : 'Nothing matched right now. '}{res.items.length > 0 && <button className="btn-link" onClick={() => setMaxCost(null)}>Show all prices</button>}</div>
      )}
      <div style={{ height: 24 }} />
      <ScenesStrip ctx={ctx} />
    </>
  );
}

// Events near campus from Swiggy Scenes (discover_events, read-only). Shown only
// when Scenes answers; nothing is booked from the prototype.
const EV_IC = ['🎤', '🎸', '😂', '🎧', '🎭', '🏏'];
function ScenesStrip({ ctx }) {
  const [ev, setEv] = useState(cache.events);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (cache.events) return;
    api.events().then((r) => { cache.events = { list: r.data, src: r.source }; setEv(cache.events); }).catch(() => { cache.events = { list: [], src: 'estimate' }; setEv(cache.events); });
  }, []);
  if (!ev || !ev.list.length) return null;
  return (
    <>
      <div className="sec-h" style={{ marginTop: 18 }}>
        <div><div className="sec-t">Events near campus</div><div className="tiny">From Swiggy Scenes · plan one with your squad</div></div>
        <Src kind={ev.src} />
      </div>
      <div className="ev-row">
        {ev.list.map((e, i) => (
          <button key={e.id} className="ev-card" onClick={() => setOpen(e)}>
            <span className="ev-ic">{EV_IC[i % EV_IC.length]}</span>
            <b>{e.name}</b>
            <small>{[e.venue, e.area].filter(Boolean).join(' · ')}</small>
            <span className="ev-meta">{e.date}{e.price ? ` · ${e.price}` : ''}</span>
          </button>
        ))}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name}>
        {open && (
          <>
            <div className="sub">{[open.venue, open.area].filter(Boolean).join(' · ')}</div>
            <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {open.date && <span className="pill">📅 {open.date}</span>}
              {open.price && <span className="pill">🎟️ {open.price}</span>}
            </div>
            <div className="tiny" style={{ margin: '10px 0 14px' }}>Tickets are booked on Swiggy Scenes. The prototype only shows events; it never books one.</div>
            <div className="btn-pair">
              <button className="btn-soft" onClick={() => { setOpen(null); ctx.openVertical('scenes'); }}>Open Scenes</button>
              <button className="btn-strong" onClick={() => { setOpen(null); ctx.say(`Sent to ${ctx.squad?.name || 'your squad'}: ${open.name}`); }}>Ask my squad</button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}

// Live slots for a Dineout restaurant; on Campus the time goes to a squad to vote on.
export function PlanSheet({ ctx, r, onClose, solo = false }) {
  const [slots, setSlots] = useState(null);
  const [pick, setPick] = useState(null);
  const [day, setDay] = useState(tomorrow());
  const [squadId, setSquadId] = useState(ctx.squadId);
  useEffect(() => {
    setSlots(null); setPick(null);
    if (!r) return;
    api.slots(r.id, day).then((x) => setSlots({ ...x.data, src: x.source })).catch(() => setSlots({ slots: [], deals: [], src: 'estimate' }));
  }, [r?.id, day]); // eslint-disable-line
  if (!r) return null;
  let times = (slots?.slots || []).filter((s) => s.meal === 'Dinner').slice(2, 10);
  if (!times.length) times = (slots?.slots || []).slice(0, 8);
  const squads = ctx.allSquads.filter((s) => s.members.includes(ctx.hostId) && !s.fresh);
  const squad = squads.find((s) => s.id === squadId) || squads[0];
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Sheet open onClose={onClose} title={<>{r.name} <Src kind={slots?.src || 'live'} /></>}>
      <div className="sub">{(r.cuisines || []).slice(0, 2).join(', ')} · {r.costForTwo} · {r.area}</div>
      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <button className={`chip ${day === today ? 'on' : ''}`} onClick={() => setDay(today)}>Today</button>
        <button className={`chip ${day === tomorrow() ? 'on' : ''}`} onClick={() => setDay(tomorrow())}>Tomorrow</button>
      </div>
      {!slots && <div className="row" style={{ marginTop: 10 }}><span className="spinner dark" /><span className="sub">Checking tables…</span></div>}
      {slots && (
        <>
          <div className="flabel">Pick a time</div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {times.map((s) => <button key={s.ts} className={`chip ${pick === s.time ? 'on' : ''}`} onClick={() => setPick(s.time)}>{s.time}</button>)}
            {!times.length && <span className="tiny">No tables left that day. Try the other day.</span>}
          </div>
          {slots.deals.slice(0, 2).map((d) => <div key={d.itemId || d.title} className="tiny" style={{ color: 'var(--green)', marginTop: 6 }}>• {d.title}</div>)}
        </>
      )}
      {!solo && squad && (
        <>
          <div className="flabel">Send to</div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {squads.map((s) => <button key={s.id} className={`chip ${squad.id === s.id ? 'on' : ''}`} onClick={() => setSquadId(s.id)}>{s.emoji} {s.name}</button>)}
          </div>
          <div className="row" style={{ gap: 6, marginTop: 8 }}><AvatarStack ids={squad.members} size={20} max={6} /><span className="tiny">Everyone taps in, then one person books</span></div>
        </>
      )}
      <div className="btn-pair" style={{ marginTop: 14 }}>
        <button className="btn-soft" onClick={onClose}>Cancel</button>
        <button className="btn-strong" disabled={!pick} onClick={() => { onClose(); ctx.say(solo ? `${pick} held for you. Prototype: no table is booked.` : `Sent to ${squad.name}: ${r.name}, ${pick}`); }}>
          {!pick ? 'Pick a time' : solo ? `Hold ${pick}` : `Send ${pick} to squad`}
        </button>
      </div>
    </Sheet>
  );
}
