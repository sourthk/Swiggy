import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const DURATION = 5200; // ms per story

function CountUp({ to, ms = 1400, prefix = '', suffix = '' }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(to * e));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{prefix}{v.toLocaleString('en-IN')}{suffix}</>;
}

// Campus Wrapped: the month on campus as stories. Each story is a full-bleed scene.
function slidesFor(ctx) {
  const w = ctx.data.campusWrapped;
  const rank = (ctx.campus.squadScores[ctx.squadId] === undefined) ? 1 : Object.entries(ctx.campus.squadScores).sort((a, b) => b[1] - a[1]).findIndex(([id]) => id === ctx.squadId) + 1;
  return [
    {
      bg: '#121212', fg: '#FFD15C', key: 'intro',
      body: (
        <>
          <div className="wr-blob b1" /><div className="wr-blob b2" /><div className="wr-blob b3" />
          <div className="wr-kicker d1">{w.period}</div>
          <div className="wr-huge d2">{ctx.data.campus.name}</div>
          <div className="wr-outline d3">Wrapped</div>
          <div className="wr-line d4">Your campus, told in orders.</div>
        </>
      ),
    },
    {
      bg: '#FFD15C', fg: '#121212', key: 'orders',
      body: (
        <>
          <div className="wr-ringdeco" />
          <div className="wr-kicker d1">Together, {ctx.data.campus.name} placed</div>
          <div className="wr-num d2"><CountUp to={w.orders} /></div>
          <div className="wr-big d3">orders this month</div>
          <div className="wr-line d4">That's {w.perStudent} a student. And a {w.streakDays}-day campus streak.</div>
        </>
      ),
    },
    {
      bg: '#FF5200', fg: '#fff', key: 'biryani',
      body: (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`wr-float f${i}`}>🍛</span>)}
          <div className="wr-kicker d1">The campus craving</div>
          <div className="wr-num d2"><CountUp to={w.biryanis} /></div>
          <div className="wr-big d3">biryanis</div>
          <div className="wr-line d4">Number one for {w.biryaniWeeks} weeks straight. Nothing else came close.</div>
        </>
      ),
    },
    {
      bg: '#0E1046', fg: '#fff', key: 'night',
      body: (
        <>
          {Array.from({ length: 22 }).map((_, i) => <i key={i} className="wr-star" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, animationDelay: `${(i % 7) * 0.3}s` }} />)}
          <div className="wr-moon" />
          <div className="wr-kicker d1">Peak craving hour</div>
          <div className="wr-num d2">{w.peakTime}</div>
          <div className="wr-line d3">On <b><CountUp to={w.lateNights} ms={1100} /></b> nights, someone ordered after 3 am.</div>
          <div className="wr-line d4">Exams, probably.</div>
        </>
      ),
    },
    {
      bg: '#FFF3C4', fg: '#121212', key: 'top',
      body: (
        <>
          <div className="wr-kicker d1">Top 5 on campus</div>
          <div className="wr-list">
            {w.topDishes.map((d, i) => (
              <div key={d} className="wr-li" style={{ animationDelay: `${0.5 + i * 0.25}s` }}><span>{i + 1}</span>{d}</div>
            ))}
          </div>
          <div className="wr-line d5">And {w.newPlaces} new places tried.</div>
        </>
      ),
    },
    {
      bg: '#121212', fg: '#fff', key: 'squads',
      body: (
        <>
          <div className="wr-stripes" />
          <div className="wr-kicker d1">Top squad this month</div>
          <div className="wr-huge d2" style={{ fontSize: 46 }}>{w.topSquad}</div>
          <div className="wr-line d3">Your squad, {ctx.squad.name}, finished</div>
          <div className="wr-num d4" style={{ color: '#FFD15C' }}>#{rank}</div>
          <div className="wr-line d5">Points came from joining orders, never from ₹ spent.</div>
        </>
      ),
    },
    {
      bg: '#FFD15C', fg: '#121212', key: 'you',
      body: (
        <>
          <div className="wr-owl">🦉</div>
          <div className="wr-kicker d1">Your campus personality</div>
          <div className="wr-huge d2" style={{ fontSize: 50 }}>{w.you.persona}</div>
          <div className="wr-line d3">{w.you.personaLine}</div>
          <div className="wr-chips d4"><span>{w.you.squadOrders} squad orders</span><span>{w.you.orders} orders</span><span>{w.you.newPlaces} new places</span></div>
        </>
      ),
    },
    {
      bg: '#121212', fg: '#fff', key: 'share', share: true,
      body: (
        <>
          <div className="wr-card d1">
            <div className="wr-card-top">{ctx.data.campus.name} WRAPPED · {w.period.toUpperCase()}</div>
            <div className="wr-card-grid">
              <div><b>{w.orders.toLocaleString('en-IN')}</b><span>orders</span></div>
              <div><b>{w.biryanis.toLocaleString('en-IN')}</b><span>biryanis</span></div>
              <div><b>{w.peakTime}</b><span>peak hour</span></div>
              <div><b>#{rank}</b><span>{ctx.squad.name}</span></div>
            </div>
            <div className="wr-card-me">I'm a <b>{w.you.persona}</b> 🦉</div>
            <div className="wr-card-foot">swiggy campus</div>
          </div>
        </>
      ),
    },
  ];
}

export default function Wrapped({ ctx, onClose }) {
  const slides = slidesFor(ctx);
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  const paused = useRef(false);
  const last = useRef(performance.now());

  useEffect(() => {
    setP(0);
    last.current = performance.now();
  }, [i]);

  useEffect(() => {
    let raf;
    const tick = (t) => {
      const dt = t - last.current;
      last.current = t;
      if (!paused.current && !slides[i].share) {
        setP((x) => {
          const n = x + dt / DURATION;
          if (n >= 1) { setTimeout(() => setI((k) => Math.min(slides.length - 1, k + 1)), 0); return 1; }
          return n;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i]); // eslint-disable-line

  const s = slides[i];
  const tap = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    if (x < r.width * 0.33) setI((k) => Math.max(0, k - 1));
    else setI((k) => Math.min(slides.length - 1, k + 1));
  };

  const node = (
    <div className="wr" style={{ background: s.bg, color: s.fg }}>
      <div className="wr-bars">
        {slides.map((_, k) => <i key={k}><b style={{ width: `${k < i ? 100 : k === i ? (s.share ? 100 : p * 100) : 0}%`, background: s.fg }} /></i>)}
      </div>
      <div className="wr-top">
        <span className="wr-brand" style={{ color: s.fg }}>🎓 Campus Wrapped</span>
        <button className="wr-x" style={{ color: s.fg }} onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div
        className="wr-stage"
        key={s.key}
        onClick={s.share ? undefined : tap}
        onPointerDown={() => { paused.current = true; }}
        onPointerUp={() => { paused.current = false; last.current = performance.now(); }}
        onPointerLeave={() => { paused.current = false; }}
      >
        {s.body}
      </div>
      {s.share && (
        <div className="wr-actions">
          <button className="wr-share" onClick={() => ctx.say('Story card saved. Post it from Instagram.')}>Share to Instagram</button>
          <button className="wr-again" onClick={() => setI(0)}>Watch again</button>
        </div>
      )}
    </div>
  );
  const root = document.getElementById('sheet-root');
  return root ? createPortal(node, root) : node;
}
