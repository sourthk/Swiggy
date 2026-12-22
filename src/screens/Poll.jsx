import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Header, Avatar, Card, SectionTitle, VegDot } from '../ui.jsx';
import { POLL } from '../mockData.js';

// Everyone's picks: each member sets budget, veg/non-veg and craving on their own phone.
// Any craving is allowed; the most-wanted one decides where the Decider looks first.
export default function Poll({ ctx }) {
  const { members, hostId } = ctx;
  const host = members.find((m) => m.id === hostId);
  const [picks, setPicks] = useState(ctx.poll?.votes || {});
  const [mine, setMine] = useState(ctx.poll?.votes?.[hostId] || null);
  const [notes, setNotes] = useState([]);
  const nid = useRef(0);
  const timers = useRef([]);

  const notify = (n) => {
    const id = ++nid.current;
    setNotes((x) => [...x.slice(-1), { ...n, id }]);
    timers.current.push(setTimeout(() => setNotes((x) => x.filter((y) => y.id !== id)), 2800));
  };

  // squadmates' picks land one by one while picks are being collected (simulated)
  useEffect(() => {
    if (!ctx.poll) {
      members.filter((m) => m.id !== hostId).forEach((m, i) => timers.current.push(setTimeout(() => {
        setPicks((v) => ({ ...v, [m.id]: m.vote }));
        notify({ who: m.id, text: `${m.name} picked ${POLL.names[m.vote]}`, ic: POLL.icons[m.vote], sub: `₹${m.budget} budget · ${m.diet === 'veg' ? 'veg' : 'non-veg'}` });
      }, (1.1 + i * 0.9) * 1000)));
    }
    return () => timers.current.forEach(clearTimeout);
  }, []); // eslint-disable-line

  const all = { ...picks, ...(mine ? { [hostId]: mine } : {}) };
  const done = members.every((m) => all[m.id]);
  const count = (o) => Object.values(all).filter((v) => v === o).length;
  const ranked = [...POLL.options].filter((o) => count(o) > 0)
    .sort((a, b) => count(b) - count(a) || POLL.options.indexOf(a) - POLL.options.indexOf(b));
  const tally = ranked.map((o) => `${POLL.icons[o]} ${count(o)}`).join('  ');

  // one last note when the final pick lands
  const announced = useRef(false);
  useEffect(() => {
    if (done && !announced.current && !ctx.poll) {
      announced.current = true;
      timers.current.push(setTimeout(() => notify({ who: null, ic: '✅', text: `All ${members.length} picks are in`, sub: `Most want ${POLL.names[ranked[0]]}. Build the cart when ready.` }), 600));
    }
  }, [done]); // eslint-disable-line

  const go = () => {
    ctx.setPoll({ votes: all, winner: ranked[0], runnerUp: ranked[1] || null });
    ctx.go('decider');
  };

  const root = document.getElementById('sheet-root');
  return (
    <div className="screen">
      <Header title="Everyone's picks" sub={`${ctx.squad.name} · ${Object.keys(all).length} of ${members.length} in`} onBack={ctx.back} />
      <Card className="flat">
        <div className="bold">{POLL.question}</div>
        <div className="tiny" style={{ marginTop: 2 }}>Pick anything. The squad's favourite decides the restaurant; everyone still gets a dish they like.</div>
        <div className="crave-grid">
          {POLL.options.map((o) => (
            <button key={o} className={`crave ${mine === o ? 'on' : ''}`} onClick={() => setMine(o)}>
              <span>{POLL.icons[o]}</span>{POLL.names[o]}
              {count(o) > 0 && <i>{count(o)}</i>}
            </button>
          ))}
        </div>
        <div className="tiny" style={{ marginTop: 10 }}>Your budget ₹{host.budget} · {host.diet === 'veg' ? 'veg' : 'non-veg'}. Friends set theirs in 3 taps from the invite.</div>
      </Card>

      <SectionTitle right={<span className="tiny">{tally}</span>}>The squad</SectionTitle>
      <Card className="flat">
        {members.map((m) => {
          const p = all[m.id];
          return (
            <div key={m.id} className={`pref-row ${p ? 'in' : ''}`} style={{ opacity: p ? 1 : 0.45 }}>
              <Avatar id={m.id} size={30} />
              <div className="grow">
                <div className="bold">{m.you ? 'You' : m.name} {m.shareWith && members.find((x) => x.id === m.shareWith) && <span className="pill" style={{ marginLeft: 4 }}>shares with {members.find((x) => x.id === m.shareWith).name}</span>}</div>
                <div className="sub">{p ? <><VegDot veg={m.diet === 'veg'} /> {m.diet === 'veg' ? 'Veg' : 'Non-veg'} · {POLL.labels[p]}</> : 'Choosing…'}</div>
              </div>
              <div className="bold">{p ? `₹${m.budget}` : ''}</div>
            </div>
          );
        })}
        <div className="tiny" style={{ marginTop: 8 }}>Budget is per head, including taxes and fees.</div>
      </Card>
      <div className="spacer" />
      <div className="primary-wrap">
        <button className="btn-primary" disabled={!done} onClick={go}>
          {done ? `✨ Build the cart · most want ${POLL.names[ranked[0]]}` : !mine ? 'Pick your craving' : 'Waiting for the squad…'}
        </button>
      </div>

      {root && createPortal(
        <div className="notifs">
          {notes.map((n) => (
            <div key={n.id} className="notif">
              {n.who ? <Avatar id={n.who} size={34} /> : <span className="notif-ic">{n.ic}</span>}
              <div className="grow"><b>{n.text} {n.who && n.ic}</b><small>{n.sub}</small></div>
              <span className="notif-app">Swiggy · now</span>
            </div>
          ))}
        </div>, root)}
    </div>
  );
}
