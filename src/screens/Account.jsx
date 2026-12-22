import React, { useState } from 'react';
import { Avatar } from '../ui.jsx';
import { ConsentSheet } from './campus/Consent.jsx';
import Wrapped from './campus/Wrapped.jsx';

// Swiggy-style account page with the Campus section.
export default function Account({ ctx }) {
  const { data, verified } = ctx;
  const a = data.account;
  const [privacy, setPrivacy] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const soon = (what) => ctx.say(`${what} is part of the regular Swiggy app`);

  return (
    <div className="screen grey acct">
      <div className="acct-top">
        <button className="iconbtn" onClick={ctx.back} aria-label="Back">‹</button>
        <div className="row" style={{ gap: 12, marginTop: 6 }}>
          <Avatar id="kabir" size={52} />
          <div className="grow">
            <div className="acct-name">{a.name.toUpperCase()}</div>
            <div className="tiny">{a.phone} · {verified ? ctx.verifiedEmail || a.email : 'kabir@gmail.com'}</div>
          </div>
          <button className="btn-link" onClick={() => soon('Editing your profile')}>EDIT</button>
        </div>
      </div>

      <div className="acct-sec-t">SWIGGY CAMPUS</div>
      {verified ? (
        <div className="acct-card">
          <div className="acct-row" onClick={() => ctx.goHome('campus', 'drop')}>
            <span className="acct-ic camp">🎓</span>
            <div className="grow"><div className="bold">{data.campus.name} · {a.programme}</div><div className="tiny">Verified with {a.verifiedVia} · {ctx.verifiedEmail || a.email}</div></div>
            <span className="pill camp">Verified</span>
          </div>
          <Row ic="🎁" t="Campus Wrapped" s={`${data.campusWrapped.period} · your month on campus`} onClick={() => setWrapped(true)} />
          <Row ic="👥" t="My squads" s={`${ctx.allSquads.filter((s) => s.members.includes(ctx.hostId)).length} squads`} onClick={() => { ctx.go('home', { vertical: 'campus', tab: 'squads' }); }} />
          <Row ic="🛡️" t="Boards & privacy" s="Name on boards, listed or private squads" onClick={() => setPrivacy(true)} />
          <Row ic="🔁" t="Switch campus" s={`Verified at ${data.campus.name}`} onClick={() => ctx.signOut()} last />
        </div>
      ) : (
        <div className="acct-card" onClick={() => ctx.openVertical('campus')}>
          <div className="row"><span className="acct-ic camp">🎓</span><div className="grow"><b>Get Swiggy Campus</b><div className="tiny">Verify you're a student to unlock squad orders and student deals</div></div><span className="chev">›</span></div>
        </div>
      )}

      <div className="acct-sec-t">MY ACCOUNT</div>
      <div className="acct-card">
        <Row ic="📍" t="Addresses" s="Hostel · Home" onClick={() => soon('Addresses')} />
        <Row ic="💳" t="Payments & refunds" s="UPI, cards, Swiggy Money" onClick={() => soon('Payments')} />
        <Row ic="❤️" t="Favourites" s="Restaurants you saved" onClick={() => soon('Favourites')} />
        <Row ic="⭐" t="Swiggy One" s="Free delivery and extra offers" onClick={() => soon('Swiggy One')} last />
      </div>

      <div className="acct-sec-t">PAST ORDERS</div>
      <div className="acct-card">
        <Row ic="🍛" t="Biryani run · Wing B" s="Tue 11:48 PM · squad order · your share ₹212" onClick={() => soon('Order history')} />
        <Row ic="🍕" t="La Pino'z Pizza" s="Sun 9:10 PM · ₹349" onClick={() => soon('Order history')} last />
      </div>
      <button className="acct-logout" onClick={() => ctx.say('Logging out is off in the prototype')}>LOGOUT</button>
      <div style={{ height: 30 }} />
      {wrapped && <Wrapped ctx={ctx} onClose={() => setWrapped(false)} />}
      <ConsentSheet ctx={ctx} open={privacy} onClose={() => setPrivacy(false)} intro={false} />
    </div>
  );
}

function Row({ ic, t, s, onClick, last }) {
  return (
    <div className={`acct-row ${last ? 'last' : ''}`} onClick={onClick}>
      <span className="acct-ic">{ic}</span>
      <div className="grow"><div className="bold">{t}</div><div className="tiny">{s}</div></div>
      <span className="chev">›</span>
    </div>
  );
}
