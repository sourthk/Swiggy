import React, { useEffect, useState } from 'react';
import { Header, Src, rs, short } from '../ui.jsx';

// Live-order tracking, simulated on a fast clock so a demo sees the whole run in ~40 s.
export const STAGES = [
  { at: 0, t: 'Order placed', s: 'Restaurant has your order' },
  { at: 5, t: 'Preparing', s: 'The kitchen is cooking' },
  { at: 14, t: 'Picked up', s: 'Rider has the food' },
  { at: 20, t: 'On the way', s: 'Heading to campus' },
  { at: 34, t: 'At the gate', s: 'Meet the rider at the main gate' },
];
const RIDERS = [['Ravi', '4.9'], ['Sameer', '4.8'], ['Imran', '4.9'], ['Deepak', '4.7']];

export function useClock(startAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  return Math.max(0, (now - (startAt || now)) / 1000);
}

export function TrackCard({ title, sub, etaRange, startAt, index = 0, gate, otp, store = false }) {
  const el = useClock(startAt) - index * 3;
  const stage = STAGES.reduce((a, s, i) => (el >= s.at ? i : a), 0);
  const total = STAGES[STAGES.length - 1].at;
  const p = Math.max(0, Math.min(1, el / total));
  const ride = Math.max(0, Math.min(1, (el - STAGES[2].at) / (total - STAGES[2].at)));
  const mins = parseInt(String(etaRange || '30').match(/\d+/g)?.slice(-1)[0] || '30', 10);
  const left = Math.max(1, Math.round(mins * (1 - p)));
  const done = stage === STAGES.length - 1;
  const [rider, rating] = RIDERS[index % RIDERS.length];
  // rider position along the path restaurant (40,110) → campus (300,40)
  const x = 40 + (300 - 40) * ride, y = 110 - 70 * ride - Math.sin(ride * Math.PI) * 18;
  return (
    <div className="trk">
      <svg className="trk-map" viewBox="0 0 340 150" aria-hidden="true">
        <rect width="340" height="150" fill="#EEF2EC" />
        <path d="M0 70 H340 M0 120 H340 M90 0 V150 M210 0 V150 M280 0 V150" stroke="#fff" strokeWidth="9" />
        <path d="M40 110 Q170 92 300 40" stroke="#1d1d1d" strokeWidth="3" strokeDasharray="6 6" fill="none" opacity=".35" />
        <path d="M40 110 Q170 92 300 40" stroke="#FF5200" strokeWidth="4" fill="none" strokeDasharray="330" strokeDashoffset={330 - 330 * ride} style={{ transition: 'stroke-dashoffset .5s linear' }} />
        <circle cx="40" cy="110" r="9" fill="#fff" stroke="#1d1d1d" strokeWidth="2" /><text x="40" y="114" fontSize="10" textAnchor="middle">{store ? '🛒' : '🍳'}</text>
        <circle cx="300" cy="40" r="11" fill="#FFD60A" stroke="#1d1d1d" strokeWidth="2" /><text x="300" y="44" fontSize="11" textAnchor="middle">🎓</text>
        {stage >= 2 && <g style={{ transition: 'transform .5s linear' }} transform={`translate(${x} ${y})`}><circle r="12" fill="#fff" stroke="#FF5200" strokeWidth="2.5" /><text y="4" fontSize="12" textAnchor="middle">🛵</text></g>}
      </svg>
      <div className="trk-body">
        <div className="between">
          <div className="grow">
            <div className="trk-eta">{done ? `Rider at ${gate}` : stage < 2 ? `Arriving in ${left} mins` : `${left} min${left > 1 ? 's' : ''} away`}</div>
            <div className="tiny">{title}{sub ? ` · ${sub}` : ''}</div>
          </div>
          <Src kind="mock" title="Tracking is simulated" />
        </div>
        <div className="trk-steps">
          {STAGES.map((s, i) => (
            <div key={s.t} className={`trk-step ${i < stage ? 'done' : i === stage ? 'now' : ''}`}>
              <i />
              <div><b>{store && i === 1 ? 'Packing' : s.t}</b>{i === stage && <small>{i === STAGES.length - 1 && gate ? `Meet the rider at the ${gate}` : store && i < 2 ? (i === 0 ? 'The store has your order' : 'Picking your items off the shelf') : s.s}</small>}</div>
            </div>
          ))}
        </div>
        {stage >= 2 && (
          <div className="trk-rider">
            <span className="trk-av">🧑🏽</span>
            <div className="grow"><b>{rider}</b><small>★ {rating} · your delivery partner</small></div>
            {otp && <span className="trk-otp">OTP <b>{otp}</b></span>}
          </div>
        )}
      </div>
    </div>
  );
}

// After a solo order is paid: confirmation, then tracking until it reaches the gate.
export default function SoloOrder({ ctx }) {
  const o = ctx.lastOrder;
  const el = useClock(o?.placedAt);
  const [rated, setRated] = useState(0);
  if (!o) return <div className="screen"><Header title="Your order" onBack={() => ctx.go('home', { replace: true })} /><div className="pad sub" style={{ padding: 16 }}>No order yet.</div></div>;
  const delivered = el >= STAGES[STAGES.length - 1].at;
  const home = () => { ctx.setLastOrder(null); ctx.goHome(o.campus ? 'campus' : 'food'); };
  return (
    <div className="screen grey">
      <Header title={delivered ? 'Your order is here' : 'Order placed'} sub={`${short(o.restaurant.name)} · ${rs(o.paise)} paid via ${o.paid.app}`} onBack={home} />
      <div className="ord-ok">
        <span>✓</span>
        <div className="grow"><b>Paid {rs(o.paise)}</b><small>Txn {o.paid.txn} · {o.paid.at}</small></div>
      </div>
      <TrackCard store={o.kind === 'im'} title={short(o.restaurant.name)} sub={`${o.count} item${o.count > 1 ? 's' : ''}`} etaRange={o.restaurant.etaRange} startAt={o.placedAt} gate={`${ctx.data.campus.name} main gate`} otp="4821" />
      <div className="card flat">
        <div className="bold" style={{ marginBottom: 6 }}>Order summary</div>
        {o.items.map((x) => <div key={x.item.id} className="ln"><span>{x.qty} × {x.item.name}</span><span>₹{x.qty * x.item.price}</span></div>)}
        <div className="ln tot"><span>Paid</span><span>{rs(o.paise)}</span></div>
        <div className="tiny" style={{ marginTop: 4 }}>Delivering to College: 602B, B-27, SPJIMR &amp; Bhavans, Andheri West</div>
      </div>
      {delivered && (
        <div className="card flat" style={{ textAlign: 'center' }}>
          <div className="bold">{o.kind === 'im' ? 'How was your order?' : 'How was the food?'}</div>
          <div className="stars">{[1, 2, 3, 4, 5].map((n) => <button key={n} className={n <= rated ? 'on' : ''} onClick={() => { setRated(n); ctx.say('Thanks! Your rating helps other students pick.'); }}>★</button>)}</div>
        </div>
      )}
      <div className="notice amber" style={{ margin: '0 16px' }}>Prototype: no order was sent to Swiggy and no money moved. Tracking is simulated.</div>
      {o.campus && o.kind !== 'im' && !delivered && (
        <div className="squad-nudge" style={{ marginTop: 12 }} onClick={() => ctx.say('Next time, tap SQUAD to order with your wing and split the bill.')}>
          <div className="grow"><b>Friends ordered separately tonight?</b><div className="tiny">One squad order means one rider and a split bill. Try SQUAD next time.</div></div>
        </div>
      )}
      <div className="spacer" />
      <div className="primary-wrap"><button className="btn-primary" onClick={home}>{delivered ? 'Done' : `Back to ${o.campus ? 'Campus' : 'Swiggy'}`}</button></div>
    </div>
  );
}
