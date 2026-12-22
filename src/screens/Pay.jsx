import React, { useEffect, useRef, useState } from 'react';
import { Header, Src, Avatar, Card, Sheet, Countdown, member, rs } from '../ui.jsx';
import { PAY } from '../mockData.js';
import { computeShares } from '../lib/split.js';
import UpiPay from './UpiPay.jsx';

const timeNow = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export default function Pay({ ctx }) {
  const { pay, setPay, members, hostId, pricing } = ctx;
  const [paySheet, setPaySheet] = useState(false);
  const [coverFor, setCoverFor] = useState(null);
  const [timeUp, setTimeUp] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [repricing, setRepricing] = useState(false);
  const timers = useRef([]);
  // everyone except the squad's usual late payer pays within a few seconds (simulated)
  const others = members.filter((m) => m.id !== hostId && m.id !== ctx.squad.late);
  const paysAfter = Object.fromEntries(others.map((m, i) => [m.id, 2.2 + i * Math.min(1.5, 8 / Math.max(1, others.length))]));

  const markPaid = (id, extra = {}) => setPay((p) => ({ ...p, status: { ...p.status, [id]: 'paid' }, paidAt: { ...p.paidAt, [id]: timeNow() }, ...extra }));

  // squadmates paying from their own phones (simulated)
  useEffect(() => {
    if (!pay) return undefined;
    Object.entries(paysAfter).forEach(([id, sec]) => {
      if (pay.status[id] === 'requested') timers.current.push(setTimeout(() => markPaid(id), sec * 1000));
    });
    return () => timers.current.forEach(clearTimeout);
  }, []); // eslint-disable-line

  // top-ups after a drop are paid quickly
  useEffect(() => {
    if (!pay) return;
    Object.entries(pay.status).filter(([, s]) => s === 'topup').forEach(([id]) => {
      timers.current.push(setTimeout(() => markPaid(id), 1800));
    });
  }, [pay?.status]); // eslint-disable-line

  const open = pay ? Object.entries(pay.status).filter(([, s]) => ['requested', 'you', 'topup'].includes(s)) : [];
  const done = pay && open.length === 0;

  useEffect(() => {
    if (done && !placing) {
      setPlacing(true);
      setTimeout(() => { ctx.setPlacedAt(Date.now()); ctx.go('placed', { replace: true }); }, 1800);
    }
  }, [done]); // eslint-disable-line

  if (!pay) return <div className="screen"><Header title="Pay" onBack={ctx.back} /><div className="pad sub" style={{ padding: 16 }}>Build a basket first.</div></div>;

  const ids = Object.keys(pay.status);
  const paidCount = ids.filter((id) => ['paid', 'covered', 'dropped'].includes(pay.status[id])).length;
  const late = ids.filter((id) => id !== hostId && pay.status[id] === 'requested');
  const othersDone = ids.filter((id) => id !== hostId && !late.includes(id)).length === ids.length - 1 - late.length;
  const showDecision = late.length > 0 && (timeUp || Object.keys(paysAfter).every((id) => pay.status[id] !== 'requested'));

  const cover = (id) => {
    setPay((p) => ({ ...p, status: { ...p.status, [id]: 'covered' }, coveredAmount: { ...(p.coveredAmount || {}), [id]: p.amounts[id] } }));
    setCoverFor(null);
    ctx.say(`Covered ${member(id).name}. Only you can see this.`);
  };

  const drop = async (id) => {
    setRepricing(true);
    const next = ctx.sections
      .map((s) => ({ ...s, items: s.items.filter((i) => !(i.tags.length === 1 && i.tags[0] === id)).map((i) => (i.tags.includes(id) ? { ...i, tags: i.tags.filter((t) => t !== id) } : i)) }))
      .filter((s) => s.items.length);
    const priced = (await ctx.priceBasket(next)) || next;
    const res = computeShares({ sections: priced, memberIds: members.map((m) => m.id), hostId, rules: ctx.rules });
    setPay((p) => {
      const status = { ...p.status, [id]: 'dropped' };
      const amounts = { ...p.amounts, [id]: 0 };
      const topups = {};
      for (const m of members) {
        if (m.id === id || !(m.id in p.status)) continue;
        const nt = res.members[m.id]?.total || 0;
        const diff = nt - (p.amounts[m.id] || 0);
        amounts[m.id] = nt;
        if (p.status[m.id] === 'paid' && diff > 0) { status[m.id] = 'topup'; topups[m.id] = diff; }
      }
      return { ...p, status, amounts, topups, grand: res.grandTotal };
    });
    setRepricing(false);
    ctx.say(`Dropped ${member(id).name}'s items · bill re-priced live`);
  };

  return (
    <div className="screen">
      <Header title="Split the bill" sub={`${ctx.squad.name} · everyone pays Swiggy their own share`} onBack={done || placing ? undefined : ctx.back} />
      <div className="lockbar">
        <div style={{ fontSize: 24 }}>🔒</div>
        <div className="grow">
          <div className="tiny" style={{ color: '#c9cbd6' }}>Prices locked · order places on the last payment</div>
          <div className="t">{done ? 'All paid' : <Countdown endsAt={pay.endsAt} onEnd={() => setTimeUp(true)} />}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="tiny" style={{ color: '#c9cbd6' }}>{paidCount}/{ids.length} done</div>
          <div className="bold">{rs(pay.grand)}</div>
        </div>
      </div>

      <Card className="flat">
        <div className="between" style={{ marginBottom: 4 }}><span className="bold">Payment requests</span><Src kind="mock" /></div>
        {ids.map((id) => {
          const s = pay.status[id];
          const m = member(id);
          return (
            <div key={id} className="payrow">
              <Avatar id={id} size={36} dim={s === 'dropped'} />
              <div className="grow">
                <div className="bold">{m.you ? 'You' : m.name}</div>
                {s === 'requested' && <div className={`status pending ${timeUp ? '' : 'pulse'}`}>{timeUp ? 'Didn\'t pay in time' : 'Request sent · waiting'}</div>}
                {s === 'paid' && <div className="status paid">Paid ✓ · UPI · {pay.paidAt[id]}</div>}
                {s === 'topup' && <div className="status pending pulse">Top-up {rs(pay.topups?.[id] || 0)} requested</div>}
                {s === 'covered' && <div className="status covered">Covered by you · only you see this</div>}
                {s === 'dropped' && <div className="status dropped">Items dropped</div>}
                {s === 'you' && <div className="status pending">Your share</div>}
              </div>
              {s === 'you'
                ? <button className="add-btn" style={{ color: '#fff', background: 'var(--orange)', borderColor: 'var(--orange)' }} onClick={() => setPaySheet(true)}>Pay {rs(pay.amounts[id])}</button>
                : <div className={`bold ${s === 'dropped' ? 'tiny' : ''}`}>{s === 'dropped' ? '-' : rs(pay.amounts[id])}</div>}
            </div>
          );
        })}
      </Card>

      {showDecision && late.map((id) => (
        <Card key={id} className="flat" >
          <div className="bold">{member(id).name} hasn't paid {rs(pay.amounts[id])} yet</div>
          <div className="sub" style={{ margin: '2px 0 10px' }}>{timeUp ? 'Timer\'s up.' : 'Everyone else is done.'} The order is waiting on this one.</div>
          <div className="btn-pair">
            <button className="btn-soft" disabled={repricing} onClick={() => drop(id)}>{repricing ? 'Re-pricing…' : `Drop ${member(id).name}'s items`}</button>
            <button className="btn-strong" onClick={() => setCoverFor(id)}>Cover silently</button>
          </div>
          <button className="btn-link" style={{ marginTop: 6 }} onClick={() => ctx.say(`Swiggy nudged ${member(id).name}: "${ctx.squad.name}'s order is waiting on you"`)}>Send a nudge instead</button>
          <div className="tiny" style={{ marginTop: 4 }}>If nobody acts before the timer ends, the order is cancelled and everyone who paid is refunded automatically.</div>
        </Card>
      ))}

      {placing && (
        <Card className="flat">
          <div className="row"><span className="spinner dark" /><span className="bold">Everyone's in. Placing the order…</span></div>
        </Card>
      )}

      <div className="pad tiny" style={{ marginTop: 6 }}>Each person pays Swiggy as a merchant from their own UPI app. No pooled wallet, no person-to-person transfers, and Swiggy never collects on the host's behalf.</div>
      <div className="spacer" />
      {pay.status[hostId] === 'you' && (
        <div className="primary-wrap"><button className="btn-primary" onClick={() => setPaySheet(true)}>Pay your share · {rs(pay.amounts[hostId])}</button></div>
      )}

      <UpiPay open={paySheet} paise={pay.amounts[hostId] || 0} title={`Your share · ${ctx.squad.name}`} sub="Your share of the squad order" methods={pricing.paymentOptions || []}
        note="Split to the rupee: your items + your part of fees and taxes"
        onClose={() => setPaySheet(false)} onPaid={(r) => { markPaid(hostId, { hostTxn: r }); setPaySheet(false); }} />
      <CoverSheet id={coverFor} amount={coverFor ? pay.amounts[coverFor] : 0} onClose={() => setCoverFor(null)} onConfirm={cover} />
    </div>
  );
}

function CoverSheet({ id, amount, onClose, onConfirm }) {
  if (!id) return null;
  const m = member(id);
  return (
    <Sheet open onClose={onClose} title={`Cover ${m.name}'s ${rs(amount)}?`}>
      <div className="notice" style={{ marginBottom: 12 }}>Silent: the squad only sees the order go through. Nobody sees who covered whom.</div>
      <div className="tiny" style={{ marginBottom: 12 }}>You pay Swiggy {rs(amount)} more from your UPI. Sorting it out with {m.name} is between you two; Swiggy doesn't track or chase it.</div>
      <div className="btn-pair">
        <button className="btn-soft" onClick={onClose}>Cancel</button>
        <button className="btn-strong" onClick={() => onConfirm(id)}>Cover {rs(amount)}</button>
      </div>
    </Sheet>
  );
}
