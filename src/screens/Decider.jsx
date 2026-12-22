import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Header, Src, AvatarStack, Img, VegDot, Card, SectionTitle, member, short } from '../ui.jsx';
import { decide, decideAnchored } from '../lib/decider.js';
import { DECIDER } from '../mockData.js';

let uid = 1;
const key = () => `k${Date.now().toString(36)}${uid++}`;

export default function Decider({ ctx }) {
  const { poll, members, taxEstimate, anchor, offer } = ctx;
  const POLL_NAMES = ctx.data.poll.names || {};
  let winner = poll?.winner || 'biryani';
  let runnerUp = poll?.runnerUp === undefined ? 'pizza' : poll.runnerUp;
  const [steps, setSteps] = useState([]);
  const [choice, setChoice] = useState('single');
  const [error, setError] = useState(null);
  const d = ctx.decision;

  const step = (text, src) => setSteps((s) => [...s, { text, src }]);

  useEffect(() => {
    if (ctx.decision) return;
    (async () => {
      try {
        // a sponsored offer stretches everyone's budget by their share of it
        const offerBoost = offer && offer.appliesTo === 'food' ? offer.value / members.length : 0;
        if (anchor) {
          const rid = anchor.restaurant.id;
          const m = ctx.menus[rid] ? { data: ctx.menus[rid], source: 'live' } : await api.menu(rid);
          ctx.setMenus((x) => ({ ...x, [rid]: m.data }));
          step(`Read ${short(anchor.restaurant.name)}'s full menu · ${m.data.items.length} dishes`, m.source);
          const drinks = null; const drinkSrc = null; const drinkShare = 0;
          const adjusted = members.map((x) => ({ ...x, budget: x.budget + offerBoost - (drinks && drinks.tags.includes(x.id) ? drinkShare : 0) }));
          const anchorItem = m.data.items.find((i) => i.id === String(anchor.dish.id)) || { ...anchor.dish, category: 'Trending', bestseller: true };
          const result = decideAnchored({ members: adjusted, restaurant: anchor.restaurant, menu: m.data, anchorItem, taxEstimate });
          if (offerBoost) step(`${offer.brand} offer: ₹${offer.value} off, about ₹${Math.round(offerBoost)} more for each of you`, 'mock');
          step(result.single.unfit.length ? `Fitted ${members.length - result.single.unfit.length} of ${members.length} budgets` : 'Filled the rest: every budget, veg/non-veg and craving matched', null);
          ctx.setDecision({ ...result, drinks, drinkSrc, dine: null, winner: 'anchor', runnerUp: null, anchored: true });
          return;
        }
        const menus = { ...ctx.menus };
        const sources = new Set();
        const loadCuisine = async (cuisine, n) => {
          const r = await api.restaurants(cuisine);
          sources.add(r.source);
          const picks = r.data.filter((x) => x.open && (x.rating ?? 4) >= 3.9 && (x.distanceKm ?? 3) <= 5).slice(0, n);
          step(`Found ${r.data.length} ${cuisine} places delivering to campus`, r.source);
          const out = [];
          for (const rest of picks) {
            try {
              const m = menus[rest.id] ? { data: menus[rest.id], source: 'live' } : await api.menu(rest.id);
              menus[rest.id] = m.data;
              sources.add(m.source);
              out.push({ restaurant: rest, menu: m.data });
            } catch { /* skip a menu that fails */ }
          }
          step(`Read ${out.length} full menus · ${out.reduce((a, x) => a + x.menu.items.length, 0)} dishes`, [...sources].includes('snapshot') ? 'snapshot' : 'live');
          return out;
        };
        const candidates = {};
        try { candidates[winner] = await loadCuisine(winner, DECIDER.restaurantsToRead); } catch { candidates[winner] = []; }
        if (!candidates[winner].length && winner !== 'biryani') {
          step(`Couldn't load ${POLL_NAMES[winner] || winner} places right now; trying biryani`, 'estimate');
          winner = 'biryani';
          candidates[winner] = await loadCuisine(winner, DECIDER.restaurantsToRead);
        }
        if (runnerUp && runnerUp !== winner) {
          try { candidates[runnerUp] = await loadCuisine(runnerUp, 2); } catch { runnerUp = null; }
        } else runnerUp = null;
        ctx.setMenus(menus);

        const drinks = null; const drinkSrc = null;

        const drinkShare = 0;
        const adjusted = members.map((m) => ({ ...m, budget: m.budget + offerBoost - (drinks && drinks.tags.includes(m.id) ? drinkShare : 0) }));
        const result = decide({ members: adjusted, winner, runnerUp, candidates, taxEstimate });
        if (!result.single) throw new Error('Swiggy returned no menus we could use. Check the Terminal window, then go back and try again.');
        step(result.single.unfit.length ? `Fitted ${members.length - result.single.unfit.length} of ${members.length} budgets` : 'Matched every budget, veg/non-veg and craving', null);

        let dine = null;
        try {
          const dres = await api.dineout(DECIDER.dineoutQuery);
          const top = [...dres.data].sort((a, b) => (b.rating || 0) - (a.rating || 0)).find((x) => parseInt(String(x.costForTwo).replace(/\D/g, ''), 10) <= 1000) || dres.data[0];
          if (top) {
            const slots = await api.slots(top.id).catch(() => null);
            dine = { restaurant: top, slots: slots?.data || null, source: dres.source };
            step(`Dineout: tables free tomorrow at ${top.name}`, dres.source);
          }
        } catch { /* optional */ }

        ctx.setDecision({ ...result, drinks, drinkSrc, dine, winner, runnerUp });
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []); // eslint-disable-line

  const build = () => {
    const plans = choice === 'split' && d.split ? d.split : [d.single];
    const offerLine = offer ? [{ label: `${offer.brand} · ${offer.title}`, amount: -offer.value, kind: 'discount', sponsored: true }] : [];
    const sections = plans.map((p, pi) => ({
      id: `food-${p.restaurant.id}`,
      kind: 'food',
      title: p.restaurant.name,
      restaurant: p.restaurant,
      items: p.lines.map((l) => ({ key: key(), id: l.item.id, name: l.item.name, unitPrice: l.item.price, qty: l.qty, tags: [...l.tags], mode: 'equal', custom: {}, veg: l.item.veg, image: l.item.image, why: l.why })),
      bill: null,
      estimateTaxRate: taxEstimate,
      extraLines: offer && offer.appliesTo === 'food' && pi === 0 ? offerLine : [],
    }));
    ctx.setSections(sections);
    ctx.go('basket');
  };

  return (
    <div className="screen">
      <Header title="✨ Squad Decider" sub={anchor ? `Starting from ${anchor.dish.name}` : `Most want ${(POLL_NAMES[d?.winner || winner] || winner).toLowerCase()} · ${members.length} budgets · 1 basket`} onBack={ctx.back} />
      {!d && (
        <Card className="flat">
          {steps.map((s, i) => (
            <div key={i} className="step-line"><span className="tick">✓</span><span className="grow">{s.text}</span><Src kind={s.src} /></div>
          ))}
          {!error && <div className="step-line"><span className="spinner dark" /><span className="sub">Reading live Swiggy menus near campus…</span></div>}
          {error && <div className="notice amber">{error}</div>}
        </Card>
      )}

      {d && (
        <>
          <div className="pad" style={{ paddingTop: 12 }}>
            <div className="bold" style={{ fontSize: 18 }}>{d.anchored ? `${ctx.squad.name}'s order at ${short(d.single.restaurant.name)}` : `Two ways to feed ${ctx.squad.name}`}</div>
            <div className="sub">Everyone gets something different, all within their budget. <Src kind="live" title="Restaurants, dishes and prices are live from Swiggy" /></div>
          </div>
          {offer && <div className="pad" style={{ marginTop: 6 }}><span className="pill orange">{offer.burst} · {offer.title} applied</span></div>}
          <PlanCard on={choice === 'single'} onClick={() => setChoice('single')} title={d.anchored ? 'Everyone gets something different' : 'One restaurant, one rider'} plans={[d.single]} members={members} taxEstimate={taxEstimate} badge={d.anchored ? 'One rider' : 'Simplest'} offerShare={offer && offer.appliesTo === 'food' ? offer.value / members.length : 0} />
          {d.split && <PlanCard on={choice === 'split'} onClick={() => setChoice('split')} title={`Two restaurants: ${namesFor(d.split[1])} get ${(POLL_NAMES[d.runnerUp] || d.runnerUp).toLowerCase()}`} plans={d.split} members={members} taxEstimate={taxEstimate} badge="Everyone's craving" />}

          {d.dine && (
            <>
              <SectionTitle right={<Src kind={d.dine.source} />}>Or go out tomorrow?</SectionTitle>
              <Card className="flat">
                <div className="between">
                  <div>
                    <div className="bold">{d.dine.restaurant.name} · Dineout</div>
                    <div className="sub">{d.dine.restaurant.cuisines?.slice(0, 2).join(', ')} · {d.dine.restaurant.costForTwo} · {d.dine.restaurant.area}</div>
                  </div>
                  <span className="rating"><i>★</i>{d.dine.restaurant.rating}</span>
                </div>
                {d.dine.slots && (
                  <>
                    <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {d.dine.slots.slots.filter((s) => s.meal === 'Dinner').slice(2, 7).map((s) => <span key={s.ts} className="pill">{s.time}</span>)}
                    </div>
                    <div className="tiny" style={{ marginTop: 8 }}>{d.dine.slots.deals.map((x) => x.title).slice(0, 2).join(' · ')}</div>
                  </>
                )}
                <button className="btn-link" onClick={() => ctx.openDine(d.dine.restaurant, { squadId: ctx.squad.id })}>Plan this with {ctx.squad.name} →</button>
              </Card>
            </>
          )}
          <div className="spacer" />
          <div className="primary-wrap"><button className="btn-primary" onClick={build}>Build squad basket</button></div>
        </>
      )}
    </div>
  );
}

function namesFor(plan) {
  const ids = [...new Set(plan.lines.flatMap((l) => l.tags))];
  return ids.map((id) => (member(id).you ? 'you' : member(id).name)).join(' & ');
}

function PlanCard({ on, onClick, title, plans, members, taxEstimate, badge, offerShare = 0 }) {
  const per = {};
  plans.forEach((p) => p.lines.forEach((l) => l.tags.forEach((id) => { per[id] = (per[id] || 0) + (l.item.price * l.qty) / l.tags.length; })));
  return (
    <div className={`plan ${on ? 'on' : ''}`} onClick={onClick}>
      <div className="between">
        <div className="row"><span className={`radio ${on ? 'on' : ''}`} /><span className="ptitle">{title}</span></div>
        <span className="pill orange">{badge}</span>
      </div>
      {plans.map((p) => (
        <div key={p.restaurant.id} style={{ marginTop: 10 }}>
          <div className="row" style={{ gap: 8 }}>
            <Img className="thumb" src={p.restaurant.image} alt={p.restaurant.name} />
            <div className="grow">
              <div className="bold ellipsis" style={{ fontSize: 13.5 }}>{p.restaurant.name}</div>
              <div className="tiny">★ {p.restaurant.rating} · {p.restaurant.etaRange?.toLowerCase()} · {p.restaurant.distanceKm} km</div>
            </div>
          </div>
          {p.lines.map((l) => (
            <div key={l.item.id + l.tags.join()} className="pick">
              <VegDot veg={l.item.veg} />
              <div className="grow">
                <div>{l.qty > 1 ? `${l.qty} × ` : ''}{l.item.name} <span className="bold">₹{l.item.price * l.qty}</span>{l.anchor && <span className="pill orange" style={{ marginLeft: 6 }}>Your pick</span>}</div>
                <div className="why">{l.why}</div>
              </div>
              <AvatarStack ids={l.tags} size={22} />
            </div>
          ))}
        </div>
      ))}
      {plans.some((p) => p.unfit.length > 0) && (
        <div className="notice amber" style={{ marginTop: 8 }}>
          Nothing here fits {plans.flatMap((p) => p.unfit).map((id) => member(id).name).join(', ')}'s budget. Add something for them in the basket, or raise their budget.
        </div>
      )}
      <div className="divider" />
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {members.filter((m) => per[m.id]).map((m) => (
          <span key={m.id} className="pill">{m.you ? 'You' : m.name} ~₹{Math.round(per[m.id] * (1 + taxEstimate) - offerShare)}<span style={{ color: 'var(--green)' }}>✓</span></span>
        ))}
      </div>
      <div className="tiny" style={{ marginTop: 6 }}>Estimates incl. ~{Math.round(taxEstimate * 100)}% taxes. Exact bill comes live from Swiggy next.</div>
    </div>
  );
}
