import React from 'react';
import { Header, Avatar, SectionTitle } from '../ui.jsx';

export default function Squad({ ctx }) {
  const { squad, members, campus } = ctx;
  const rank = Object.entries(campus.squadScores).sort((a, b) => b[1] - a[1]).findIndex(([id]) => id === squad.id) + 1;
  return (
    <div className="screen">
      <Header title={`${squad.emoji} ${squad.name}`} sub={`${squad.kind} · ${members.length} members${squad.listed === false ? ' · private' : ''}`} onBack={ctx.back} />
      <div className="squad-top">
        <div className="member-grid">
          {members.map((m) => (
            <div key={m.id} className="member-chip"><Avatar id={m.id} size={40} />{m.you ? 'You' : m.name}</div>
          ))}
        </div>
        <div className="stat-row">
          <div className="stat"><div className="tiny">Squad Score</div><div className="n">{(campus.squadScores[squad.id] ?? squad.score).toLocaleString('en-IN')}</div></div>
          <div className="stat"><div className="tiny">Campus Cup</div><div className="n">{rank && squad.listed !== false ? `#${rank}` : '🔒'}</div></div>
          <div className="stat"><div className="tiny">Orders together</div><div className="n">{campus.squadOrders[squad.id] ?? 3}</div></div>
        </div>
      </div>

      <SectionTitle>Recent squad orders</SectionTitle>
      <div className="pad">
        {[
          ['🧾', squad.lastOrder.split(' · ')[0], `${squad.lastOrder.split(' · ')[1] || 'Last week'} · ${members.length - 1} joined · split by item`],
          ['🍛', 'Biryani run', 'Tue 11:48 PM · 5 joined · split by item'],
          ['🍕', 'Case-prep pizza', 'Sun 9:10 PM · 6 joined · split by item'],
          ['🥟', 'Momos + chai', 'Fri 1:05 AM · 4 joined · split equally'],
        ].slice(0, 3).map(([e, t, s]) => (
          <div key={t} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
            <div className="squad-emoji" style={{ width: 38, height: 38, fontSize: 18 }}>{e}</div>
            <div className="grow"><div className="bold" style={{ fontSize: 14 }}>{t}</div><div className="sub">{s}</div></div>
          </div>
        ))}
      </div>

      <div className="pad" style={{ marginTop: 14 }}>
        <button className="btn-soft" style={{ width: '100%' }} onClick={() => ctx.say(`Invite link copied: swiggy.com/campus/join/${squad.id}`)}>Invite friends to {squad.name}</button>
      </div>
      <div className="spacer" />
      <div className="primary-wrap"><button className="btn-primary" onClick={() => ctx.startSquadOrder({ squadId: squad.id, offer: null })}>Start a squad order</button></div>
    </div>
  );
}
