import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// First-visit demo hint: dims the Food home, spotlights the Campus tab and
// sends a swirl of genie clouds up to it. Clicks pass straight through, so
// tapping Campus works as normal and the hint disappears.
export default function Coach() {
  const [box, setBox] = useState(null);
  useEffect(() => {
    let raf;
    const measure = () => {
      const phone = document.querySelector('.phone');
      const tab = document.querySelector('.sw-tab.t-campus');
      if (phone && tab) {
        const pr = phone.getBoundingClientRect(), tr = tab.getBoundingClientRect();
        const k = pr.width / phone.offsetWidth || 1; // the phone is scaled with CSS zoom
        const nb = { x: Math.round((tr.left - pr.left) / k), y: Math.round((tr.top - pr.top) / k), w: Math.round(tr.width / k), h: Math.round(tr.height / k), W: phone.offsetWidth, H: phone.offsetHeight };
        setBox((b) => (b && Object.keys(nb).every((key) => b[key] === nb[key]) ? b : nb));
      }
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, []);
  const root = document.getElementById('sheet-root');
  if (!box || !root) return null;

  const { x, y, w, h, W, H } = box;
  const cx = x + w / 2, by = y + h;           // Campus tab centre, bottom edge
  const sx = W / 2 + 20, sy = 318;            // where the swirl starts, above the card
  // a curl that loops once, then rises to the tab
  const path = `M ${sx} ${sy} C ${sx - 70} ${sy - 30}, ${sx - 40} ${sy - 104}, ${sx + 10} ${sy - 86}
    C ${sx + 56} ${sy - 70}, ${sx + 30} ${sy - 22}, ${sx - 2} ${sy - 44}
    C ${sx - 30} ${sy - 64}, ${cx - 40} ${by + 46}, ${cx} ${by + 12}`;

  return createPortal(
    <div className="coach" aria-live="polite">
      <svg className="coach-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <defs>
          <mask id="coach-hole">
            <rect width={W} height={H} fill="#fff" />
            <rect x={x - 5} y={y - 5} width={w + 10} height={h + 8} rx="20" fill="#000" />
          </mask>
          <filter id="coach-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" /></filter>
          <filter id="coach-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4" /></filter>
          <linearGradient id="coach-trail" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity=".15" />
            <stop offset="1" stopColor="#FFD15C" stopOpacity=".95" />
          </linearGradient>
          <marker id="coach-head" viewBox="0 0 20 20" refX="10" refY="10" markerWidth="11" markerHeight="11" orient="auto-start-reverse">
            <path d="M3 3 L17 10 L3 17 Q7 10 3 3 Z" fill="#FFD15C" />
          </marker>
        </defs>

        <rect width={W} height={H} fill="rgba(12,6,2,.66)" mask="url(#coach-hole)" />
        {/* spotlight rings round the Campus tab */}
        <rect className="coach-ring" x={x - 5} y={y - 5} width={w + 10} height={h + 8} rx="20" />
        <rect className="coach-ring r2" x={x - 5} y={y - 5} width={w + 10} height={h + 8} rx="20" />

        {/* the swirl: a soft glow, a flowing dashed trail and an arrowhead */}
        <g className="coach-float">
          <path d={path} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="14" strokeLinecap="round" filter="url(#coach-soft)" />
          <path d={path} className="coach-dash" fill="none" stroke="url(#coach-trail)" strokeWidth="4" strokeLinecap="round" markerEnd="url(#coach-head)" filter="url(#coach-glow)" />
          {/* genie clouds drifting up the swirl */}
          {[0, 0.45, 0.9, 1.35, 1.8].map((d, i) => (
            <g key={i} opacity="0">
              <animateMotion dur="2.25s" begin={`${d}s`} repeatCount="indefinite" path={path} rotate="0" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .4 1" />
              <animate attributeName="opacity" values="0;.85;.7;0" keyTimes="0;.2;.75;1" dur="2.25s" begin={`${d}s`} repeatCount="indefinite" />
              <circle r={7 + (i % 3) * 2} fill="#fff" fillOpacity=".55" filter="url(#coach-soft)" />
              <circle cx="-7" cy="3" r={5 + (i % 2) * 2} fill="#fff" fillOpacity=".45" filter="url(#coach-soft)" />
              <circle cx="7" cy="4" r="5" fill="#FFE7A8" fillOpacity=".5" filter="url(#coach-soft)" />
            </g>
          ))}
        </g>
        {/* sparkles */}
        {[[cx - 46, by + 30, 0], [cx + 34, by + 54, .6], [sx - 70, sy - 70, 1.1], [sx + 50, sy - 16, .3], [cx + 18, y - 14, .9]].map(([px, py, d], i) => (
          <text key={i} x={px} y={py} className="coach-spark" style={{ animationDelay: `${d}s` }}>✦</text>
        ))}
      </svg>

      <div className="coach-card" style={{ top: sy + 14 }}>
        <small>New on Swiggy</small>
        <b>Tap <mark>Campus</mark> to begin</b>
        <span>The fifth section, built for college students.</span>
      </div>
    </div>,
    root,
  );
}
