import React, { useEffect, useState } from 'react';
import { Header, Src, Card, Avatar, rs, member, short } from '../ui.jsx';
import { TrackCard } from './Track.jsx';

// Squad order after the last payment: who paid what, then live tracking per delivery.
export default function Placed({ ctx }) {
  const { sections, shares, pay, placedAt } = ctx;
  const [view, setView] = useState(0);
  useEffect(() => { if (placedAt) ctx.applyOrderEffects(); }, [placedAt]); // eslint-disable-line

  const ids = pay ? Object.keys(pay.status) : [];
  const covered = ids.filter((id) => pay.status[id] === 'covered');
  const paidN = ids.filter((id) => pay.status[id] === 'paid').length;
  const foodN = sections.filter((s) => s.kind === 'food').length;
  const s = sections[Math.min(view, sections.length - 1)];
  const home = (tab) => ctx.goHome('campus', tab);
  const fx = ctx.campus.lastEffects;

  return (
    <div className="screen grey">
      <Header title="Order placed" sub={`${ctx.squad.name} · ${rs(pay?.grand || shares.grandTotal)} · split ${ids.filter((id) => pay.status[id] !== 'dropped').length} ways`} onBack={() => home('drop')} />
      <div className="ord-ok">
        <span>✓</span>
        <div className="grow"><b>Everyone's paid. Order's in.</b><small>{paidN} paid by UPI{covered.length ? ` · ${covered.length} covered by you` : ''} · {foodN} deliver{foodN > 1 ? 'ies' : 'y'} for {ctx.members.length} people</small></div>
      </div>

      {sections.length > 1 && (
        <div className="trk-tabs">
          {sections.map((x, i) => <button key={x.id} className={view === i ? 'on' : ''} onClick={() => setView(i)}>{short(x.title)}</button>)}
        </div>
      )}
      {s && <TrackCard key={s.id} title={short(s.title)} sub={`${s.items.length} items · rider ${view + 1}`} etaRange={s.restaurant.etaRange} startAt={placedAt} index={view} gate={`${ctx.data.campus.name} main gate`} otp={['4821', '7390', '1156'][view % 3]} />}

      <Card className="flat">
        <div className="between" style={{ marginBottom: 4 }}><span className="bold">How the bill was split</span><Src kind="mixed" /></div>
        {ids.map((id) => {
          const st = pay.status[id];
          const m = member(id);
          return (
            <div key={id} className="split-done">
              <Avatar id={id} size={28} dim={st === 'dropped'} />
              <span className="grow">{m.you ? 'You' : m.name}{st === 'covered' ? <small> · covered by you</small> : st === 'dropped' ? <small> · items dropped</small> : <small> · paid {pay.paidAt[id] || ''}</small>}</span>
              <b>{st === 'dropped' ? '-' : rs(pay.amounts[id])}</b>
            </div>
          );
        })}
        <div className="ln tot" style={{ marginTop: 6 }}><span>Total to Swiggy</span><span>{rs(pay.grand)}</span></div>
        {covered.length > 0 && <div className="tiny" style={{ marginTop: 4 }}>Only you can see that you covered {covered.map((id) => member(id).name).join(', ')}.</div>}
      </Card>

      {fx && (
        <Card className="flat">
          <div className="bold">This order on campus <Src kind="mock" /></div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            <span className="pill green">+{fx.gained} Squad Score</span>
            {fx.after && <span className="pill green">Campus Cup #{fx.after}{fx.after < fx.before ? ` (up from #${fx.before})` : ''}</span>}
            {fx.offer && <span className="pill green">{fx.offer} used</span>}
          </div>
        </Card>
      )}

      <div className="notice amber" style={{ margin: '0 16px' }}>
        <b>Prototype stops before ordering.</b> Live, Swiggy would now place {foodN} food order{foodN > 1 ? 's' : ''}. No real order was placed and no money moved.
      </div>
      <div className="spacer" />
      <div className="primary-wrap">
        <div className="btn-pair">
          <button className="btn-soft" onClick={() => home('cup')}>See Campus Cup</button>
          <button className="btn-strong" onClick={() => home('drop')}>Back to Campus</button>
        </div>
      </div>
    </div>
  );
}
