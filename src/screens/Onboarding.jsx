import React, { useEffect, useMemo, useRef, useState } from 'react';

const PERSONAL = /@(gmail|yahoo|outlook|hotmail|icloud|rediffmail|live|proton(mail)?)\./i;

function km(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// First time a student opens the Campus tab.
export default function Onboarding({ ctx, startAt = 'intro', onDone }) {
  const ob = ctx.data.onboarding;
  const [step, setStep] = useState(startAt);
  const [loc, setLoc] = useState(startAt === 'campus' ? 'denied' : 'ask'); // ask | allowed | denied
  const [campus, setCampus] = useState(null);
  const [q, setQ] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { ctx.setBarTone(step === 'intro' ? 'cream' : ''); }, [step]); // eslint-disable-line

  const list = useMemo(() => {
    const all = ob.campuses.map((c) => ({ ...c, id: c.id || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), dist: km(ob.userLocation, c) }));
    const f = all.filter((c) => !q || `${c.name} ${c.full || ''} ${c.city}`.toLowerCase().includes(q.toLowerCase()));
    const alpha = [...f].sort((a, b) => a.name.localeCompare(b.name));
    if (loc !== 'allowed' || q) return { near: [], rest: alpha };
    const near = [...f].filter((c) => c.dist < 25).sort((a, b) => a.dist - b.dist);
    return { near, rest: alpha.filter((c) => !near.includes(c)) };
  }, [ob, q, loc]);

  const fullEmail = campus?.domain ? `${email.trim()}@${campus.domain}` : email.trim();
  const sendCode = () => {
    if (campus.domain) {
      if (!/^[a-z0-9._-]+$/i.test(email.trim())) { setErr('Just the part before @, like kabir.pgdm26'); return; }
    } else if (!/^[^@\s]+@[^@\s]+\.[a-z.]{2,}$/i.test(email.trim()) || PERSONAL.test(email)) {
      setErr('Use your official college email, not a personal one'); return;
    }
    setErr(''); setBusy(true);
    setTimeout(() => { setBusy(false); setStep('code'); }, 900);
  };
  const verify = (c = code) => {
    if (c !== ob.demoCode) { setErr('That code doesn\'t match. Check your college inbox.'); return; }
    setErr(''); setBusy(true);
    setTimeout(() => { setBusy(false); setStep('done'); }, 800);
  };
  const first = (fullEmail.split('@')[0].split(/[._-]/)[0] || 'there').replace(/^\w/, (x) => x.toUpperCase());

  return (
    <div className="screen ob ob2">
      {step !== 'intro' && step !== 'done' && (
        <div className="ob-topbar">
          <button className="ob-back" onClick={() => {
            setErr(''); setBusy(false);
            if (step === 'campus' && startAt === 'campus') { ctx.back(); return; }
            setStep(step === 'code' ? 'email' : step === 'email' ? 'campus' : 'intro');
          }} aria-label="Back">‹</button>
          <span>{step === 'campus' ? (startAt === 'campus' ? 'Switch campus' : 'Choose your campus') : step === 'email' ? 'Wrong campus? Go back' : 'Change email'}</span>
          <i className="ob-steps"><b className={step === 'campus' ? 'on' : 'done'} /><b className={step === 'email' ? 'on' : step === 'code' ? 'done' : ''} /><b className={step === 'code' ? 'on' : ''} /></i>
        </div>
      )}

      {step === 'intro' && (
        <div className="obi">
          <div className="ob2-hero">
            <div className="bg-pin">🎓</div>
            <button className="ob-close" onClick={ctx.back} aria-label="Close">✕</button>
            <div className="ob2-badge">🎓 Swiggy Campus · NEW</div>
            <div className="ob2-title">Swiggy, built<br />for <mark>your campus.</mark></div>
            <div className="ob2-sub">{ctx.data.brand.tagline} Only for verified college students.</div>
          </div>
          <div className="ob2-feats">
            {ob.features.map((f, i) => (
              <div key={f.big} className="ob2-feat" style={{ animationDelay: `${0.08 * i}s` }}>
                <div className="ic">{f.icon}</div>
                <b>{f.big}</b>
                <span>{f.small}</span>
                {f.demo && <div className="ob2-split"><em>₹1,240</em><i>→</i><u>₹212</u><u>₹248</u><u>₹190</u><u>+3</u></div>}
              </div>
            ))}
          </div>
          <div className="primary-wrap"><button className="btn-primary" onClick={() => setStep('campus')}>Find my campus</button></div>
        </div>
      )}

      {step === 'campus' && (
        <div className="ob-wrap">
          <div className="ob-title sm">Which campus are you on?</div>
          <div className="ob-search"><span>🔍</span><input placeholder="Search IITs, IIMs, NITs, your college…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {loc === 'allowed' && !q && <div className="ob-loc">📍 Near {ob.userLocation.label}</div>}
          {loc === 'denied' && !q && <div className="ob-loc muted">All campuses, A to Z · <button className="btn-link" onClick={() => setLoc('ask')}>Use my location</button></div>}
          {list.near.map((c) => <CampusRow key={c.id} c={c} dist onPick={() => { setCampus(c); setStep('email'); setErr(''); setEmail(''); }} />)}
          {list.near.length > 0 && <div className="ob-group">All campuses</div>}
          {list.rest.map((c, i) => {
            const letter = c.name[0].toUpperCase();
            const showLetter = loc !== 'allowed' && !q && (i === 0 || list.rest[i - 1].name[0].toUpperCase() !== letter);
            return (
              <React.Fragment key={c.id}>
                {showLetter && <div className="ob-letter">{letter}</div>}
                <CampusRow c={c} onPick={() => { setCampus(c); setStep('email'); setErr(''); setEmail(''); }} />
              </React.Fragment>
            );
          })}
          {!list.near.length && !list.rest.length && <div className="sub" style={{ padding: 12 }}>No campus matches “{q}”.</div>}

          {loc === 'ask' && (
            <div className="ios-scrim">
              <div className="ios-alert">
                <div className="ios-body">
                  <div className="ios-title">Allow “Swiggy” to use your location?</div>
                  <div className="ios-text">Swiggy uses it to show campuses near you. You can still search any college.</div>
                  <div className="ios-map"><span>📍</span></div>
                </div>
                <button onClick={() => setLoc('allowed')}>Allow Once</button>
                <button onClick={() => setLoc('allowed')}>Allow While Using App</button>
                <button onClick={() => setLoc('denied')}>Don't Allow</button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'email' && campus && (
        <div className="ob-wrap">
          <div className="ob-kicker">{campus.name} · <button className="btn-link" onClick={() => { setStep('campus'); setErr(''); }}>Change</button></div>
          <div className="ob-title sm">Verify you study here</div>
          {campus.domain && <>
          <div className="sr-card" onClick={() => { if (busy) return; setBusy(true); setEmail(ob.defaultHandle); setTimeout(() => { setBusy(false); setStep('done'); }, 900); }}>
            <span className="sr-ic">🎓</span>
            <div className="grow"><b>Continue with Swiggy Student Rewards</b><div className="tiny">This account is already verified for {campus.name}</div></div>
            {busy ? <span className="spinner dark" /> : <span className="chev">›</span>}
          </div>
          <div className="ob-or"><span>or verify with your college email</span></div>
          </>}
          <div className="ob-sub left">{campus.domain ? `Only official @${campus.domain} addresses can join ${campus.name} on Swiggy Campus.` : `Use the email ${campus.name} gave you. Personal emails won't work.`}</div>
          {campus.domain ? (
            <div className={`ob-email ${err ? 'bad' : ''}`}>
              <input autoFocus placeholder={ob.defaultHandle} value={email} onChange={(e) => { setEmail(e.target.value.replace(/@.*/, '')); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && email && sendCode()} />
              <span>@{campus.domain}</span>
            </div>
          ) : (
            <div className={`ob-email ${err ? 'bad' : ''}`}>
              <input autoFocus placeholder="you@yourcollege.ac.in" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && email && sendCode()} />
            </div>
          )}
          {err && <div className="ob-err">{err}</div>}
          {campus.domain && !email && <button className="btn-link" onClick={() => setEmail(ob.defaultHandle)}>Use demo email</button>}
          <div className="tiny" style={{ marginTop: 12 }}>We send a 6-digit code to this inbox. It's only used to confirm you study here.</div>
          <div className="primary-wrap"><button className="btn-primary" disabled={!email || busy} onClick={sendCode}>{busy ? <><span className="spinner" />Sending code</> : 'Send code'}</button></div>
        </div>
      )}

      {step === 'code' && (
        <div className="ob-wrap">
          <div className="ob-title sm">Enter the 6-digit code</div>
          <div className="ob-sub left">Sent to <b>{fullEmail}</b></div>
          <CodeBoxes value={code} onChange={(v) => { setCode(v); setErr(''); if (v.length === 6) verify(v); }} />
          {err && <div className="ob-err">{err}</div>}
          <div className="ob-demo">Demo code <b>{ob.demoCode}</b> <button className="btn-link" onClick={() => { setCode(ob.demoCode); verify(ob.demoCode); }}>Fill it</button></div>
          <div className="primary-wrap"><button className="btn-primary" disabled={code.length < 6 || busy} onClick={() => verify()}>{busy ? <><span className="spinner" />Verifying</> : 'Verify'}</button></div>
        </div>
      )}

      {step === 'done' && (
        <div className="ob-wrap ob-done">
          <div className="done-mark">✓</div>
          <div className="ob-title sm" style={{ textAlign: 'center' }}>You're in, {first}</div>
          <div className="ob-sub" style={{ textAlign: 'center' }}>{campus.name} · {fullEmail}</div>
          {!campus.domain && <div className="notice amber" style={{ margin: '14px 0 0' }}>The prototype pilots at SPJIMR, so you'll see SPJIMR's campus. At launch, each campus gets its own deals, squads and Cup.</div>}
          <div className="primary-wrap"><button className="btn-primary" onClick={() => onDone({ campus, email: fullEmail })}>Open Swiggy Campus</button></div>
        </div>
      )}
    </div>
  );
}

// IIT / NMIMS / SPJIMR stay as they are; other names become initials (Anna University -> AU)
function initials(name) {
  const words = name.replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
  if (/^[A-Z][A-Za-z&.]{1,5}$/.test(words[0]) && words[0].replace(/[^A-Z]/g, '').length >= 2) return words[0].replace(/\./g, '');
  return words.filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('').slice(0, 3);
}

function CampusRow({ c, dist, onPick }) {
  return (
    <div className="ob-campus" onClick={onPick}>
      <div className={`ob-cicon ${initials(c.name).length > 4 ? 'xs' : ''}`}>{initials(c.name)}</div>
      <div className="grow"><div className="bold ellipsis">{c.name}</div><div className="tiny ellipsis">{c.city}</div></div>
      {dist && <span className="tiny">{c.dist < 1 ? 'You\'re here' : `${c.dist.toFixed(1)} km`}</span>}
      <span className="ob-chev">›</span>
    </div>
  );
}

function CodeBoxes({ value, onChange }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="ob-code" onClick={() => ref.current?.focus()}>
      {Array.from({ length: 6 }).map((_, i) => <span key={i} className={i === value.length ? 'cur' : ''}>{value[i] || ''}</span>)}
      <input ref={ref} inputMode="numeric" value={value} maxLength={6} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
    </div>
  );
}
