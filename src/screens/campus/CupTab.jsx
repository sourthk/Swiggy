import React, { useEffect, useState } from 'react';
import { Card } from '../../ui.jsx';
import { ConsentSheet } from './Consent.jsx';
import { StreakStrip } from './HostelDrop.jsx';

// The campus streak sits in the Campus panel: it extends Swiggy's existing Campus Streaks.
export function StreakHero({ ctx }) {
  const s = ctx.data.campus.streak;
  const today = s.today + (ctx.campus.lastEffects ? 6 : 0);
  return (
    <div className="cp-line">
      <small>CAMPUS STREAK · DAY {s.days}</small>
      <div className="cp-big">{today}<span className="of">/{s.target}</span> orders today</div>
      <div className="cp-meter big"><i style={{ width: `${Math.min(100, (today / s.target) * 100)}%` }} /></div>
      <div className="cp-line-sub">{s.target - today > 0 ? `${s.target - today} more in ${s.hoursLeft} hours: everyone who ordered gets Swiggy Cash` : 'Target hit: Swiggy Cash for everyone who ordered'}</div>
    </div>
  );
}

// Campus Cup: squads ranked by people joining orders, plus campus vs campus.
export default function CupTab({ ctx }) {
  const { data, campus, consent } = ctx;
  const [tab, setTab] = useState('mine');
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!consent.asked) { const t = setTimeout(() => setAsk(true), 350); return () => clearTimeout(t); } return undefined; }, []); // eslint-disable-line

  const mineIds = new Set(ctx.allSquads.filter((s) => s.members.includes(ctx.hostId)).map((s) => s.id));
  const nameOf = (s) => ctx.allSquads.find((x) => x.id === s.id)?.name || s.name;
  const isPrivate = (id) => consent.squadListed[id] === false;
  const rows = data.cup.squads
    .filter((s) => !isPrivate(s.id))
    .map((s) => ({ ...s, name: nameOf(s), score: campus.squadScores[s.id], orders: campus.squadOrders[s.id] }))
    .sort((a, b) => b.score - a.score);
  const hidden = data.cup.squads.filter((s) => isPrivate(s.id) && mineIds.has(s.id));
  const fx = campus.lastEffects;
  const jumped = (id) => fx && fx.after && fx.after < fx.before && ctx.squadId === id;
  const top3 = rows.slice(0, 3);
  const myRows = ctx.allSquads.filter((s) => mineIds.has(s.id) && !s.fresh).map((s) => {
    const i = rows.findIndex((r) => r.id === s.id);
    const r = rows[i];
    return r ? { ...r, rank: i + 1, ahead: rows[i - 1] } : { id: s.id, name: s.name, rank: null, priv: isPrivate(s.id) };
  }).sort((a, b) => (a.rank || 99) - (b.rank || 99));
  const listedN = myRows.filter((r) => r.rank).length;
  const showAs = { name: 'Shown as Kabir', initials: 'Shown as K.', anon: 'Anonymous' }[consent.display] || 'Shown as K.';

  return (
    <div id="sec-cup">
      <div className="cup-hero">
        <div className="cup-kicker">CAMPUS CUP · DECEMBER</div>
        <div className="cup-big">Ends in {data.cup.endsInDays} days</div>
        <div className="cup-prize">🎁 {data.cup.prize}</div>
        <div className="podium">
          {[1, 0, 2].map((i) => top3[i] && (
            <div key={top3[i].id} className={`pod p${i + 1} ${mineIds.has(top3[i].id) ? 'mine' : ''}`}>
              <div className="pod-name">{top3[i].name}</div>
              <div className="pod-bar"><b>{i + 1}</b><span>{top3[i].score.toLocaleString('en-IN')}</span></div>
            </div>
          ))}
        </div>
      </div>

      <button className="cup-me" onClick={() => setAsk(true)}>
        <span className="cup-me-ic">👁</span>
        <span className="grow"><b>How I show up on boards</b><small>{showAs} · {listedN} of {myRows.length} squads ranked</small></span>
        <span className="cup-me-go">Change</span>
      </button>

      <div className="cup-tabs" role="tablist">
        {[['mine', '🏠', 'My squads'], ['squads', '🏆', `Squads at ${data.campus.name}`], ['campuses', '🎓', 'Campus vs campus']].map(([id, ic, label]) => (
          <button key={id} role="tab" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><span>{ic}</span>{label}</button>
        ))}
      </div>

      {tab === 'mine' && (
        <div className="cup-mine">
          {myRows.map((r) => (
            <div key={r.id} className="cup-sq">
              <div className="between">
                <div className="row" style={{ gap: 10 }}>
                  <span className="cup-rank">{r.rank ? `#${r.rank}` : '🔒'}</span>
                  <div><b>{r.name}</b><small>{r.rank ? `${r.score.toLocaleString('en-IN')} points · ${r.orders} orders this month` : (r.priv ? 'Private squad · not ranked' : 'Not on the board yet: one squad order puts it there')}</small></div>
                </div>
                {jumped(r.id) && <span className="mv up">▲ moved up</span>}
              </div>
              {r.rank && (
                <>
                  <div className="cup-bar"><i style={{ width: `${Math.min(100, (r.score / (rows[0]?.score || 1)) * 100)}%` }} /></div>
                  <div className="tiny">{r.rank === 1 ? 'Top of the campus. Keep ordering together to hold it.' : `${(r.ahead.score - r.score + 1).toLocaleString('en-IN')} points to pass ${r.ahead.name} for #${r.rank - 1}`}</div>
                </>
              )}
              <button className="cta-pill" style={{ marginTop: 10 }} onClick={() => ctx.startSquadOrder({ squadId: r.id, offer: null })}>Order together · +60 points</button>
            </div>
          ))}
          <div className="tiny" style={{ padding: '4px 4px 0' }}>Points come from people joining squad orders, capped per day. Money spent never counts.</div>
        </div>
      )}

      {tab !== 'mine' && (
        <Card className="flat cup-board">
          {tab === 'squads' && (
            <>
              <div className="lb-row head"><span style={{ width: 30 }}>#</span><span className="grow">Squad</span><span className="c">Points</span><span className="c">Orders</span><span className="c">Joined</span></div>
              {rows.map((r, i) => (
                <div key={r.id} className={`lb-row ${mineIds.has(r.id) ? 'you' : ''} ${jumped(r.id) ? 'jump' : ''}`}>
                  <span className={`lb-rk r${i + 1}`}>{i + 1}</span>
                  <span className="grow lb-nm"><span className="ellipsis">{r.name}</span>{mineIds.has(r.id) && <em className="lb-you">yours</em>}</span>
                  <span className="c mono">{r.score.toLocaleString('en-IN')}</span><span className="c mono">{r.orders}</span><span className="c mono">{r.joinRate}%</span>
                </div>
              ))}
              {hidden.map((h) => <div key={h.id} className="tiny" style={{ marginTop: 6 }}>🔒 {nameOf(h)} is private, so it isn't ranked.</div>)}
            </>
          )}
          {tab === 'campuses' && (
            <>
              <div className="tiny" style={{ marginBottom: 2 }}>Mumbai campuses this month · {data.cup.streakNote}</div>
              {data.cup.campuses.map((c, i) => (
                <div key={c.name} className={`lb-row ${c.you ? 'you' : ''}`}><span className={`lb-rk r${i + 1}`}>{i + 1}</span><span className="grow">{c.name}{c.you && <em className="lb-you">you</em>}</span><span className="mono">{c.score.toLocaleString('en-IN')}</span><span className="c">🔥{c.streak}d</span></div>
              ))}
            </>
          )}
        </Card>
      )}
      <StreakStrip ctx={ctx} />
      <div style={{ height: 24 }} />
      <ConsentSheet ctx={ctx} open={ask} onClose={() => setAsk(false)} intro={!consent.asked} />
    </div>
  );
}
