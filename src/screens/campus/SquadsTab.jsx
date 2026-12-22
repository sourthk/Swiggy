import React, { useState } from 'react';
import { AvatarStack, Sheet, Seg } from '../../ui.jsx';

// Squads: every squad you're in, create one, the Squad Tab.
export default function SquadsTab({ ctx }) {
  const { campus, setCampus, hostId, setConsent } = ctx;
  const [create, setCreate] = useState(false);
  const squads = ctx.allSquads.filter((s) => s.members.includes(hostId));

  const open = (s) => {
    if (s.fresh) { ctx.say('Waiting for friends to join from your invite link'); return; }
    ctx.setSquadId(s.id); ctx.go('squad');
  };

  return (
    <>
      <div className="sec-h">
        <div><div className="sec-t">Your squads</div><div className="tiny">{squads.length} squads · histories stay inside each squad</div></div>
        <button className="sq-create" onClick={() => setCreate(true)}><span>＋</span>Create squad</button>
      </div>
      {squads.map((s, i) => (
        <div key={s.id} className="squad-row pop-in" style={{ animationDelay: `${i * 0.05}s` }}>
          <div className="row tappable" onClick={() => open(s)}>
            <div className="sq-emoji">{s.emoji}</div>
            <div className="grow">
              <div className="bold">{s.name} {s.listed === false && <span className="lock-tag">🔒 Private</span>}</div>
              <div className="tiny">{s.kind} · {s.members.length} {s.members.length === 1 ? 'member' : 'members'}</div>
              <div className="tiny ellipsis">{s.fresh ? 'Invite link shared' : `Last: ${s.lastOrder}`}</div>
            </div>
            <span className="chev">›</span>
          </div>
          <div className="between" style={{ marginTop: 10 }}>
            <div className="row" style={{ gap: 6 }}>
              <AvatarStack ids={s.members} size={24} max={6} />
            </div>
            {s.fresh
              ? <button className="btn-soft sm" onClick={() => ctx.say('Invite link copied')}>Copy invite</button>
              : <button className="cta-pill" onClick={() => ctx.startSquadOrder({ squadId: s.id, offer: null })}>Order together</button>}
          </div>
        </div>
      ))}
      <div className="tiny" style={{ padding: '12px 16px 0' }}>See how your squads rank on campus in the Cup.</div>

      <div style={{ height: 24 }} />

      <CreateSquad ctx={ctx} open={create} onClose={() => setCreate(false)} onCreate={(sq, vis, display) => {
        setCampus((c) => ({ ...c, newSquads: [...c.newSquads, sq] }));
        setConsent((c) => ({ ...c, display, squadListed: { ...c.squadListed, [sq.id]: vis === 'listed' } }));
        setCreate(false);
        ctx.say('Squad created · invite link copied');
      }} />
    </>
  );
}

function CreateSquad({ ctx, open, onClose, onCreate }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('wing');
  const [vis, setVis] = useState('listed');
  const [display, setDisplay] = useState(ctx.consent.display);
  const emoji = { wing: '🏠', club: '🧩', friends: '🍕' }[kind];
  const label = { wing: 'Hostel wing', club: 'Club', friends: 'Friend gang' }[kind];
  const close = () => { setStep(1); onClose(); };
  return (
    <Sheet open={open} onClose={close} title={step === 1 ? 'Create a squad' : 'Who sees it?'}>
      {step === 1 && (
        <>
          <label className="flabel">Squad name</label>
          <input className="input" placeholder="e.g. Wing C night shift" value={name} onChange={(e) => setName(e.target.value)} />
          <label className="flabel">What kind?</label>
          <Seg value={kind} onChange={setKind} options={[{ id: 'wing', label: '🏠 Wing' }, { id: 'club', label: '🧩 Club' }, { id: 'friends', label: '🍕 Friends' }]} />
          <div className="tiny" style={{ margin: '10px 0 14px' }}>3–30 verified {ctx.data.campus.name} students. Friends join from a WhatsApp link.</div>
          <div className="btn-pair">
            <button className="btn-soft" onClick={close}>Cancel</button>
            <button className="btn-strong" disabled={!name.trim()} onClick={() => setStep(2)}>Next</button>
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <div className={`opt-row ${vis === 'listed' ? 'on' : ''}`} onClick={() => setVis('listed')}>
            <span className={`radio ${vis === 'listed' ? 'on' : ''}`} />
            <div className="grow"><div className="bold">List it in the Campus Cup</div><div className="tiny">Campus sees the squad name and score</div></div>
          </div>
          <div className={`opt-row ${vis === 'private' ? 'on' : ''}`} onClick={() => setVis('private')}>
            <span className={`radio ${vis === 'private' ? 'on' : ''}`} />
            <div className="grow"><div className="bold">Keep it private</div><div className="tiny">Only members see anything</div></div>
          </div>
          <label className="flabel">You appear as</label>
          <Seg value={display} onChange={setDisplay} options={[{ id: 'name', label: 'Name' }, { id: 'initials', label: 'Initials' }, { id: 'anon', label: 'Anonymous' }]} />
          <div className="tiny" style={{ margin: '10px 0 14px' }}>Nobody ever sees what you ordered or what you paid.</div>
          <div className="btn-pair">
            <button className="btn-soft" onClick={() => setStep(1)}>Back</button>
            <button className="btn-strong" onClick={() => { onCreate({ id: `new${Date.now()}`, name: name.trim(), emoji, kind: label, members: [ctx.hostId], score: 0, lastOrder: 'No orders yet', fresh: true }, vis, display); setName(''); setStep(1); }}>Create & copy invite</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
