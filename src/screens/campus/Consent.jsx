import React, { useState } from 'react';
import { Sheet } from '../../ui.jsx';

// How you and your squads show up on campus boards. Shown as a pop-up the
// first time you open the Campus Cup, and again from Account > Privacy.
export function ConsentSheet({ ctx, open, onClose, intro = true }) {
  const { consent, setConsent, data } = ctx;
  const mine = ctx.allSquads.filter((s) => s.members.includes(ctx.hostId) && !s.fresh);
  const [display, setDisplay] = useState(consent.display);
  const [listed, setListed] = useState(consent.squadListed);
  const [names, setNames] = useState(Object.fromEntries(mine.map((s) => [s.id, s.name])));
  if (!open) return null;
  const save = () => {
    setConsent((c) => ({ ...c, asked: true, display, squadListed: listed, names: { ...(c.names || {}), ...names } }));
    onClose();
    ctx.say('Saved. Change it any time in Account › Boards & privacy');
  };
  return (
    <Sheet open onClose={() => { setConsent((c) => ({ ...c, asked: true })); onClose(); }} title={intro ? 'Before you see the boards' : 'Boards & privacy'}>
      {intro && <div className="sub" style={{ marginBottom: 10 }}>The Campus Cup ranks squads on campus. You choose what others see. Orders and amounts are never shown.</div>}
      <div className="flabel">How you appear</div>
      {data.consent.displayOptions.map((o) => (
        <div key={o.id} className={`opt-row ${display === o.id ? 'on' : ''}`} onClick={() => setDisplay(o.id)}>
          <span className={`radio ${display === o.id ? 'on' : ''}`} />
          <div className="grow"><div className="bold">{o.label}</div><div className="tiny">{o.sub}</div></div>
        </div>
      ))}
      <div className="flabel">Your squads on the board</div>
      {mine.map((s) => (
        <div key={s.id} className="sq-consent">
          <span className="sq-emoji sm">{s.emoji}</span>
          <input className="input sq-name" value={names[s.id] ?? s.name} onChange={(e) => setNames((n) => ({ ...n, [s.id]: e.target.value }))} aria-label={`Name for ${s.name}`} />
          <button className={`vis ${listed[s.id] !== false ? 'on' : ''}`} onClick={() => setListed((l) => ({ ...l, [s.id]: l[s.id] === false }))}>{listed[s.id] !== false ? 'Listed' : '🔒 Private'}</button>
        </div>
      ))}
      <div className="tiny" style={{ marginTop: 6 }}>Private squads keep their score and history to members only. Renaming changes it for everyone in the squad.</div>
      <div className="btn-pair" style={{ marginTop: 14 }}>
        <button className="btn-soft" onClick={() => { setDisplay('anon'); setListed(Object.fromEntries(mine.map((s) => [s.id, false]))); }}>Keep it all private</button>
        <button className="btn-strong" onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}
