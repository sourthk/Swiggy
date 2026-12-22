import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { Header, Src, Avatar, AvatarStack, Img, member, rs } from '../ui.jsx';
import { allocate } from '../lib/split.js';
import { parseCost } from './campus/shared.jsx';
import UpiPay from './UpiPay.jsx';

const iso = (d) => d.toISOString().slice(0, 10);
const TODAY = () => iso(new Date());
const TOMORROW = () => iso(new Date(Date.now() + 86400000));
const dayLabel = (d) => (d === TODAY() ? 'Today' : d === TOMORROW() ? 'Tomorrow' : d);

// Going out with the squad, end to end:
// plan (live Dineout slots) → squad replies → table booked → bill at the table, split and paid.
export default function Dine({ ctx }) {
  const view = ctx.dineView;
  const r = view?.restaurant;
  const [phase, setPhase] = useState('plan'); // plan | invite | booked | bill | paid
  const [day, setDay] = useState(TOMORROW());
  const [slots, setSlots] = useState(null);
  const [time, setTime] = useState(null);
  const squads = ctx.allSquads.filter((s) => s.members.includes(ctx.hostId) && !s.fresh);
  const [party, setParty] = useState(view?.squadId || ctx.squadId || 'solo');
  const [replies, setReplies] = useState({});
  const [booking, setBooking] = useState(false);
  const [bookingId] = useState(() => `DO${String(Date.now()).slice(-7)}`);
  const scroller = useRef(null);

  useEffect(() => {
    if (!r) return;
    setSlots(null); setTime(null);
    api.slots(r.id, day).then((x) => setSlots({ ...x.data, src: x.source })).catch(() => setSlots({ slots: [], deals: [], src: 'estimate' }));
  }, [r?.id, day]); // eslint-disable-line
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [phase]);

  const squad = squads.find((s) => s.id === party);
  const invited = squad ? squad.members : [ctx.hostId];
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!r) return <div className="screen"><Header title="Dineout" onBack={ctx.back} /><div className="pad sub" style={{ padding: 16 }}>Pick a place from Hangouts first.</div></div>;

  let times = (slots?.slots || []).filter((s) => s.meal === 'Dinner' || s.meal === 'Lunch');
  if (!times.length) times = slots?.slots || [];
  times = times.slice(0, 12);
  // Swiggy didn't answer: offer the usual evening times, confirmed at booking
  const fallback = slots && slots.src === 'estimate';
  if (fallback && !times.length) times = ['07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM', '09:30 PM'].map((t, i) => ({ time: t, ts: `f${i}`, meal: 'Dinner' }));
  const deals = (slots?.deals || []).filter((d, i, a) => a.findIndex((x) => x.title === d.title) === i).slice(0, 3);
  const pct = (() => { for (const d of deals) { const m = String(d.title).match(/(\d{1,2})\s*%/); if (m) return +m[1]; } return 20; })();
  const going = invited.filter((id) => id === ctx.hostId || replies[id] === 'in');
  const allReplied = invited.every((id) => id === ctx.hostId || replies[id]);

  const ask = () => {
    setPhase('invite');
    const others = invited.filter((id) => id !== ctx.hostId);
    const no = squad?.late;
    setReplies({});
    others.forEach((id, i) => timers.current.push(setTimeout(() => setReplies((x) => ({ ...x, [id]: id === no ? 'out' : 'in' })), 700 + i * 450)));
  };
  const book = () => {
    setBooking(true);
    timers.current.push(setTimeout(() => { setBooking(false); setPhase('booked'); }, 1200));
  };

  const title = phase === 'plan' ? 'Plan a table' : phase === 'invite' ? `Asking ${squad?.name}` : phase === 'booked' ? 'Table booked' : phase === 'bill' ? 'Pay the bill' : 'Bill paid';
  const onBack = phase === 'plan' ? ctx.back : phase === 'invite' ? () => setPhase('plan') : phase === 'bill' ? () => setPhase('booked') : () => ctx.goHome('campus', 'out');

  return (
    <div className="screen grey" ref={scroller}>
      <Header title={title} sub={`${r.name} · Dineout`} onBack={onBack} />

      <div className="dn-hero">
        <Img className="dn-img" src={r.image} alt={r.name} />
        <div className="grow">
          <div className="between"><b className="dn-name">{r.name}</b>{r.rating ? <span className="rating"><i>★</i>{r.rating}</span> : null}</div>
          <div className="tiny">{(r.cuisines || []).slice(0, 2).join(', ')} · {r.costForTwo} · {r.area}</div>
          {phase !== 'plan' && time && <div className="dn-when">{dayLabel(day)} · {time} · {going.length > 1 ? `${going.length} people` : 'table for 2'}</div>}
        </div>
      </div>

      {phase === 'plan' && (
        <>
          <div className="card flat">
            <div className="between"><span className="bold">When</span><Src kind={slots?.src || 'live'} /></div>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              {[TODAY(), TOMORROW()].map((d) => <button key={d} className={`chip ${day === d ? 'on' : ''}`} onClick={() => setDay(d)}>{dayLabel(d)}</button>)}
            </div>
            {!slots && <div className="row" style={{ marginTop: 10 }}><span className="spinner dark" /><span className="sub">Checking live tables…</span></div>}
            {slots && (
              <div className="dn-times">
                {times.map((s) => <button key={s.ts} className={`chip ${time === s.time ? 'on' : ''}`} onClick={() => setTime(s.time)}>{s.time}</button>)}
                {!times.length && <span className="tiny">No tables left that day. Try the other day.</span>}
                {fallback && <div className="tiny" style={{ width: '100%' }}>Couldn't reach Dineout just now: usual times shown, confirmed when you book.</div>}
              </div>
            )}
          </div>
          {deals.length > 0 && (
            <div className="card flat">
              <div className="bold" style={{ marginBottom: 4 }}>Offers here <Src kind={slots?.src || 'live'} /></div>
              {deals.map((d) => <div key={d.title} className="dn-deal">🏷️ <span className="grow">{d.title}</span><small>{d.type}</small></div>)}
              <div className="tiny" style={{ marginTop: 4 }}>Student Rewards: extra savings when you pay the bill on Swiggy.</div>
            </div>
          )}
          <div className="card flat">
            <div className="bold">Who's coming</div>
            <div className="dn-party">
              {squads.map((s) => (
                <button key={s.id} className={`dn-pick ${party === s.id ? 'on' : ''}`} onClick={() => setParty(s.id)}>
                  <span>{s.emoji}</span><b>{s.name}</b><small>{s.members.length} people</small>
                </button>
              ))}
              <button className={`dn-pick ${party === 'solo' ? 'on' : ''}`} onClick={() => setParty('solo')}><span>🙋</span><b>Just me</b><small>table for 2</small></button>
            </div>
            {squad && <div className="row" style={{ gap: 6, marginTop: 8 }}><AvatarStack ids={squad.members} size={20} max={7} /><span className="tiny">Everyone gets the plan and taps in or out</span></div>}
          </div>
          <div className="spacer" />
          <div className="primary-wrap">
            <button className="btn-primary" disabled={!time || booking} onClick={squad ? ask : book}>
              {!time ? 'Pick a time' : booking ? <><span className="spinner" />Booking…</> : squad ? `Ask ${squad.name} · ${time}` : `Book table · ${time}`}
            </button>
          </div>
        </>
      )}

      {phase === 'invite' && (
        <>
          <div className="card flat">
            <div className="between"><span className="bold">Replies</span><Src kind="mock" /></div>
            {invited.map((id) => {
              const m = member(id);
              const st = id === ctx.hostId ? 'in' : replies[id];
              return (
                <div key={id} className="dn-reply">
                  <Avatar id={id} size={30} dim={st === 'out'} />
                  <span className="grow">{m.you ? 'You' : m.name}</span>
                  {st === 'in' && <span className="dn-in">In ✓</span>}
                  {st === 'out' && <span className="dn-out">Can't make it</span>}
                  {!st && <span className="tiny pulse">Waiting…</span>}
                </div>
              );
            })}
            <div className="tiny" style={{ marginTop: 6 }}>Sent on Swiggy to {squad?.name}: {r.name}, {dayLabel(day)} at {time}.</div>
          </div>
          <div className="spacer" />
          <div className="primary-wrap">
            <button className="btn-primary" disabled={!allReplied || booking} onClick={book}>
              {booking ? <><span className="spinner" />Booking…</> : allReplied ? `Book table for ${going.length}` : `${going.length} in so far…`}
            </button>
          </div>
        </>
      )}

      {phase === 'booked' && (
        <>
          <div className="dn-ticket">
            <div className="dn-tk-top"><span>✓</span><div><b>Table confirmed</b><small>Booking ID {bookingId}</small></div></div>
            <div className="dn-tk-grid">
              <div><small>When</small><b>{dayLabel(day)}, {time}</b></div>
              <div><small>Guests</small><b>{going.length === 1 ? 2 : going.length}</b></div>
              <div><small>Booking fee</small><b>Free</b></div>
              <div><small>Offer</small><b>{pct}% off the bill</b></div>
            </div>
            {going.length > 1 && <div className="row" style={{ gap: 6, marginTop: 10 }}><AvatarStack ids={going} size={22} max={7} /><span className="tiny">{going.length} going · everyone got the details</span></div>}
          </div>
          <div className="btn-pair" style={{ margin: '0 16px' }}>
            <button className="btn-soft" onClick={() => ctx.say(`Directions to ${r.name} opened in Maps`)}>📍 Directions</button>
            <button className="btn-soft" onClick={() => ctx.say('Added to your calendar')}>🗓️ Add to calendar</button>
          </div>
          <div className="card flat" style={{ marginTop: 12 }}>
            <div className="bold">When the bill comes</div>
            <div className="sub" style={{ marginTop: 2 }}>Pay it here, not at the counter: the {pct}% offer applies, and Swiggy splits the bill so everyone pays their own part.</div>
          </div>
          <div className="notice amber" style={{ margin: '0 16px' }}>Prototype: no table was booked (book_table is never called).</div>
          <div className="spacer" />
          <div className="primary-wrap">
            <button className="btn-primary" onClick={() => setPhase('bill')}>At the table: pay the bill</button>
          </div>
        </>
      )}

      {(phase === 'bill' || phase === 'paid') && <BillSplit ctx={ctx} r={r} going={going.length ? going : [ctx.hostId]} pct={pct} phase={phase} setPhase={setPhase} bookingId={bookingId} />}
    </div>
  );
}

function BillSplit({ ctx, r, going, pct, phase, setPhase, bookingId }) {
  const per = Math.round((parseCost(r.costForTwo) || 1200) / 2 / 10) * 10;
  const people = going.length === 1 ? 2 : going.length;
  const [bill, setBill] = useState(String(per * people + 140));
  const [mode, setMode] = useState(going.length > 1 ? 'equal' : 'solo');
  const [custom, setCustom] = useState({});
  const [paying, setPaying] = useState(false);
  const [status, setStatus] = useState({});
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const billP = Math.round((parseFloat(bill) || 0) * 100);
  const off = billP >= 79900 ? Math.round(billP * pct / 100) : 0;
  const toPay = billP - off;
  const equal = useMemo(() => allocate(toPay, Object.fromEntries(going.map((id) => [id, 1]))), [toPay, going]);
  const shares = mode === 'solo' ? { [ctx.hostId]: toPay } : mode === 'equal' ? equal : Object.fromEntries(going.map((id) => [id, custom[id] ?? equal[id]]));
  const assigned = Object.values(shares).reduce((a, b) => a + b, 0);
  const gap = toPay - assigned;
  const bump = (id, d) => setCustom((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? equal[id]) + d) }));

  const paid = (receipt) => {
    setPaying(false);
    setPhase('paid');
    const st = { [ctx.hostId]: { at: receipt.at, how: receipt.app } };
    setStatus(st);
    going.filter((id) => id !== ctx.hostId).forEach((id, i) => timers.current.push(setTimeout(() => setStatus((x) => ({ ...x, [id]: { at: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), how: 'UPI' } })), 900 + i * 600)));
  };
  const allPaid = going.every((id) => status[id]);

  if (phase === 'paid') {
    return (
      <>
        <div className="ord-ok">
          <span>{allPaid ? '✓' : '…'}</span>
          <div className="grow"><b>{allPaid ? 'Bill settled' : 'Waiting for the squad'}</b><small>{rs(toPay)} to {r.name}{off ? ` · saved ${rs(off)}` : ''} · {bookingId}</small></div>
        </div>
        <div className="card flat">
          <div className="between" style={{ marginBottom: 4 }}><span className="bold">Who paid</span><Src kind="mock" /></div>
          {going.map((id) => (
            <div key={id} className="split-done">
              <Avatar id={id} size={28} />
              <span className="grow">{member(id).you ? 'You' : member(id).name}<small>{status[id] ? ` · paid ${status[id].at}` : ' · request sent'}</small></span>
              <b>{rs(shares[id] || 0)}</b>{status[id] ? <span className="dn-in" style={{ marginLeft: 6 }}>✓</span> : <span className="tiny pulse" style={{ marginLeft: 6 }}>…</span>}
            </div>
          ))}
        </div>
        {allPaid && <div className="saved-banner" style={{ margin: '0 16px' }}>🎉 {off ? `The squad saved ${rs(off)} with the ${pct}% Dineout offer.` : 'Paid on Swiggy.'} Show this screen at the counter.</div>}
        <div className="notice amber" style={{ margin: '12px 16px 0' }}>Prototype: no money moved. Squad payments are simulated.</div>
        <div className="spacer" />
        <div className="primary-wrap"><button className="btn-primary" disabled={!allPaid} onClick={() => ctx.goHome('campus', 'out')}>{allPaid ? 'Done' : 'Waiting for payments…'}</button></div>
      </>
    );
  }

  return (
    <>
      <div className="card flat">
        <div className="bold">Bill total from the restaurant</div>
        <div className="dn-bill"><span>₹</span><input inputMode="numeric" value={bill} onChange={(e) => { setBill(e.target.value.replace(/[^\d]/g, '').slice(0, 6)); setCustom({}); }} /></div>
        <div className="ln"><span>Bill</span><span>{rs(billP)}</span></div>
        <div className="ln disc"><span>Dineout offer · {pct}% off{billP < 79900 ? ' (bills over ₹799)' : ''}</span><span>{off ? `−${rs(off)}` : '₹0'}</span></div>
        <div className="ln"><span>Convenience fee</span><span>FREE</span></div>
        <div className="ln tot"><span>To pay</span><span>{rs(toPay)}</span></div>
      </div>

      {going.length > 1 && (
        <div className="card flat">
          <div className="between"><span className="bold">Split the bill</span><span className="tiny">{going.length} people</span></div>
          <div className="seg" style={{ marginTop: 8 }}>
            <button className={mode === 'equal' ? 'on' : ''} onClick={() => setMode('equal')}>Equally</button>
            <button className={mode === 'custom' ? 'on' : ''} onClick={() => setMode('custom')}>By what they had</button>
          </div>
          {going.map((id) => (
            <div key={id} className="split-done">
              <Avatar id={id} size={28} />
              <span className="grow">{member(id).you ? 'You' : member(id).name}</span>
              {mode === 'custom' && <span className="dn-step"><button onClick={() => bump(id, -1000)}>−</button><button onClick={() => bump(id, 1000)}>+</button></span>}
              <b style={{ minWidth: 70, textAlign: 'right' }}>{rs(shares[id] || 0)}</b>
            </div>
          ))}
          <div className={`tiny ${gap ? 'dn-gap' : ''}`} style={{ marginTop: 6 }}>{gap === 0 ? `Adds up exactly to ${rs(toPay)} ✓` : gap > 0 ? `${rs(gap)} still to assign` : `${rs(-gap)} over the bill`}</div>
        </div>
      )}
      <div className="pad tiny">Everyone pays Swiggy from their own UPI. Swiggy settles the restaurant; nobody pays for the whole table.</div>
      <div className="spacer" />
      <div className="primary-wrap">
        <button className="btn-primary" disabled={!toPay || gap !== 0} onClick={() => setPaying(true)}>
          {!toPay ? 'Enter the bill' : gap ? 'Make the split add up' : going.length > 1 ? `Send requests · pay my ${rs(shares[ctx.hostId])}` : `Pay ${rs(toPay)}`}
        </button>
      </div>
      <UpiPay open={paying} paise={shares[ctx.hostId] || 0} title={`${r.name} · Dineout bill`} sub={going.length > 1 ? 'Your share of the bill' : 'Bill after offer'} note={off ? `${pct}% Dineout offer applied` : null}
        onClose={() => setPaying(false)} onPaid={paid} />
    </>
  );
}
