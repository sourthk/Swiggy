import React from 'react';
import { Header, Src, Avatar, Card, SectionTitle, VegDot, short } from '../ui.jsx';

export default function SquadOrder({ ctx }) {
  const { anchor, offer, setOffer, members, data, campus } = ctx;
  const size = members.length;
  return (
    <div className="screen grey">
      <Header title={`New ${ctx.squad.name} order`} sub={`${size} people · ${anchor ? short(anchor.restaurant.name) : 'everyone picks, the Decider builds the cart'}`} onBack={ctx.back} />

      {anchor ? (
        <Card className="flat">
          <div className="tiny" style={{ marginBottom: 6 }}>STARTING WITH <Src kind="live" /></div>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <VegDot veg={anchor.dish.veg} />
            <div className="grow">
              <div className="bold">{anchor.dish.name}</div>
              <div className="sub">{anchor.restaurant.name} · ₹{anchor.dish.price}</div>
              <div className="tiny">Picked by you · the Decider fills the rest for everyone</div>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="flat">
          <div className="bold">No dish picked yet</div>
          <div className="sub">Everyone sends their budget, veg/non-veg and craving from the invite. The Decider builds one cart that fits all of them.</div>
        </Card>
      )}

      <SectionTitle>Who's in</SectionTitle>
      <Card className="flat">
        <div className="member-grid">
          {members.map((m) => (
            <div key={m.id} className="member-chip"><Avatar id={m.id} size={38} />{m.you ? 'You' : m.name}<span className="tiny">₹{m.budget}</span></div>
          ))}
        </div>
        <div className="tiny" style={{ marginTop: 8 }}>Each person set budget, veg/non-veg and craving on their own phone.</div>
      </Card>

      <SectionTitle>Student deals for this order</SectionTitle>
      {data.offers.map((o) => {
        const on = offer?.id === o.id;
        const ok = size >= o.minSquad;
        return (
          <div key={o.id} className={`offer-row ${on ? 'on' : ''}`} onClick={() => ok && setOffer(on ? null : o)}>
            <div className="offer-dot" style={{ background: o.color, color: o.ink }}>{o.brand[0]}</div>
            <div className="grow">
              <div className="row" style={{ gap: 6 }}><span className="bold">{o.burst}</span><span className="sponsored dark">{o.brand}</span></div>
              <div className="sub">{o.title} · {o.text}</div>
              <div className="tiny">{o.validity} · {campus.offerUsed[o.id]} squads used{!ok ? ` · needs ${o.minSquad}+` : ''}</div>
            </div>
            <button className={`add-btn ${on ? 'applied' : ''}`} disabled={!ok}>{on ? 'Applied ✓' : 'Apply'}</button>
          </div>
        );
      })}
      {offer && <div className="pad tiny" style={{ marginTop: 6 }}>Shows as its own line on the bill, split the way you choose for offers. Swiggy's own best coupon still applies on top.</div>}
      <div className="spacer" />
      <div className="primary-wrap">
        {anchor
          ? <button className="btn-primary" onClick={() => ctx.go('decider')}>✨ Let the Decider fill the rest</button>
          : <button className="btn-primary" onClick={() => ctx.go('poll')}>Collect everyone's picks</button>}
      </div>
    </div>
  );
}
