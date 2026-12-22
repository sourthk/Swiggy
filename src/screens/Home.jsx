import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Sheet } from '../ui.jsx';
import CampusHome, { CampusPanel } from './campus/HostelDrop.jsx';
import OutAbout from './campus/OutAbout.jsx';
import SquadsTab from './campus/SquadsTab.jsx';
import CupTab from './campus/CupTab.jsx';
import Wrapped from './campus/Wrapped.jsx';
import Coach from './Coach.jsx';

// The Swiggy app home. Food, Instamart, Dineout and Scenes are static screens taken
// from the real app; Campus is the new fifth section and the working prototype.
const TABS = [
  { id: 'food', label: 'Food', icon: '/swiggy/ic-food.png' },
  { id: 'im', label: 'Instamart', icon: '/swiggy/ic-im.png', badge: '19 mins' },
  { id: 'dineout', label: 'Dineout', icon: '/swiggy/ic-dineout.png' },
  { id: 'scenes', label: 'Scenes', icon: '/swiggy/ic-scenes.png' },
  { id: 'campus', label: 'Campus', emoji: '🎓', isNew: true },
];

export default function Home({ ctx }) {
  const v = ctx.vertical;
  const campus = v === 'campus';
  const scroller = useRef(null);
  const [campusSheet, setCampusSheet] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [v, ctx.campusTab, ctx.hhTile]);

  return (
    <>
      <div className={`screen home-screen v-${v}`} ref={scroller}>
        <div className="sw-hd">
          <div className="sw-top">
            <div className="sw-loc" onClick={() => (campus ? setCampusSheet(true) : null)}>
              <div className="sw-loc1">{v === 'im' ? '19 mins' : 'College'} <span className="chev-r">›</span></div>
              <div className="sw-loc2">{v === 'im' ? 'To College: ' : ''}602B, B-27, SPJIMR, Andheri West, SPJIMR &amp; Bhavans</div>
            </div>
            {campus
              ? <button className="sw-wrapped" onClick={() => setWrapped(true)} aria-label="Campus Wrapped"><span className="sw-wr-ring"><span>🎁</span></span><b>Wrapped</b></button>
              : <span className="sw-free"><b>FREE</b><i /></span>}
            <button className="sw-menu" onClick={() => ctx.go('account')} aria-label="Account">
              <span className="sw-one sw-me">K</span><span className="sw-burger"><i /><i /><i /></span>
            </button>
          </div>
          <div className="sw-tabs">
            {TABS.map((t) => (
              <button key={t.id} className={`sw-tab ${v === t.id ? 'on' : ''} t-${t.id}`} onClick={() => (v === t.id ? scroller.current?.scrollTo({ top: 0, behavior: 'smooth' }) : ctx.openVertical(t.id))}>
                <span className="sw-ic">{t.icon ? <img src={t.icon} alt="" /> : <span className="sw-emoji">{t.emoji}</span>}</span>
                {t.badge && v !== t.id && <span className="sw-badge">{t.badge}</span>}
                {t.isNew && v !== t.id && <span className="sw-new">NEW</span>}
                <span className="sw-lab">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {!campus && (
          <div className="sw-static" onClick={() => ctx.say(`Static ${TABS.find((t) => t.id === v).label} screen from the Swiggy app. Tap Campus for the prototype.`)}>
            <img src={`/swiggy/${v}.jpg`} alt={`Swiggy ${v}`} />
          </div>
        )}

        {campus && (
          <>
            <div className="cp-panel"><CampusPanel ctx={ctx} /></div>
            <div key={`${ctx.campusTab}-${ctx.hhTile}`} className="cp-body">
              {ctx.campusTab === 'drop' && <CampusHome ctx={ctx} />}
              {ctx.campusTab === 'squads' && <SquadsTab ctx={ctx} />}
              {ctx.campusTab === 'out' && <OutAbout ctx={ctx} />}
              {ctx.campusTab === 'cup' && <CupTab ctx={ctx} />}
            </div>
          </>
        )}
      </div>

      {campus && (
        <nav className="cp-nav">
          {ctx.data.campusTabs.map((t) => (
            <button key={t.id} className={ctx.campusTab === t.id ? 'on' : ''} onClick={() => {
              if (ctx.campusTab === t.id) { scroller.current?.scrollTo({ top: 0, behavior: 'smooth' }); if (t.id === 'drop') { ctx.setHhTile('all'); ctx.setCampusQuery(''); } return; }
              ctx.setCampusTab(t.id);
            }}>
              <span className="ni">{t.icon}</span>{t.label}
            </button>
          ))}
          <button className="cp-promo" onClick={() => { ctx.setCampusTab('drop'); ctx.setHhTile('deals'); }}>
            <small>DEALS</small><b>₹120 OFF</b>
          </button>
        </nav>
      )}

      {ctx.coach && !ctx.verified && v === 'food' && <Coach />}
      {wrapped && <Wrapped ctx={ctx} onClose={() => setWrapped(false)} />}
      <Sheet open={campusSheet} onClose={() => setCampusSheet(false)} title="Your campus">
        <div className="ob-campus on">
          <div className="ob-cicon">SPJ</div>
          <div className="grow"><div className="bold">{ctx.data.campus.name}</div><div className="tiny">Verified · {ctx.verifiedEmail || ctx.data.account.email}</div></div>
          <span className="pill camp">Current</span>
        </div>
        <div className="tiny" style={{ margin: '10px 2px 12px' }}>Moved campus or joined a new programme? Switch and verify again.</div>
        <div className="btn-pair">
          <button className="btn-soft" onClick={() => setCampusSheet(false)}>Stay</button>
          <button className="btn-strong" onClick={() => { setCampusSheet(false); ctx.signOut(); }}>Switch campus</button>
        </div>
      </Sheet>
    </>
  );
}
