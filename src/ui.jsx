import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PEOPLE } from './mockData.js';

export const short = (name = '') => String(name).split(/\s*[-–]\s|\s\(/)[0].trim();
export const member = (id) => PEOPLE.find((m) => m.id === id) || { id, name: id, color: '#999' };
export const rs = (paise) => {
  const v = paise / 100;
  const s = Math.abs(v) % 1 === 0 ? Math.abs(v).toLocaleString('en-IN') : Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${v < 0 ? '−' : ''}₹${s}`;
};
export const rupee = (r) => rs(Math.round(r * 100));

// LIVE / MOCK / SNAPSHOT / ESTIMATE labels. Hidden when labels are switched off.
export const LabelsContext = React.createContext(false);
export function Src({ kind, title }) {
  const on = React.useContext(LabelsContext);
  if (!on || !kind) return null;
  const map = {
    live: ['LIVE', 'src-live', 'Live from Swiggy MCP'],
    mock: ['MOCK', 'src-mock', 'Simulated for the prototype'],
    snapshot: ['SNAPSHOT', 'src-snap', 'Last good live answer from Swiggy MCP'],
    estimate: ['ESTIMATE', 'src-est', 'Estimated until the live bill loads'],
    mixed: ['LIVE + MOCK', 'src-mixed', 'Live Swiggy data with a simulated layer on top'],
  };
  const [text, cls, tip] = map[kind] || map.mock;
  return <span className={`src ${cls}`} title={title || tip}>{text}</span>;
}

export function Avatar({ id, size = 28, ring, dim, label }) {
  const m = member(id);
  return (
    <span className={`avatar ${dim ? 'dim' : ''}`} style={{ width: size, height: size, background: m.color, fontSize: size * 0.42, boxShadow: ring ? `0 0 0 2px #fff, 0 0 0 4px ${ring}` : undefined }} title={m.name}>
      {label ?? m.name[0]}
    </span>
  );
}

export function AvatarStack({ ids, size = 26, max = 6 }) {
  return (
    <span className="avatar-stack">
      {ids.slice(0, max).map((id) => <Avatar key={id} id={id} size={size} ring="#fff" />)}
      {ids.length > max && <span className="avatar more" style={{ width: size, height: size }}>+{ids.length - max}</span>}
    </span>
  );
}

export function VegDot({ veg }) {
  if (veg == null) return null;
  return <span className={`vegdot ${veg ? 'veg' : 'nonveg'}`} title={veg ? 'Veg' : 'Non-veg'}><i /></span>;
}

export function Header({ title, sub, onBack, right }) {
  return (
    <div className="hdr">
      {onBack && <button className="iconbtn" onClick={onBack} aria-label="Back">‹</button>}
      <div className="hdr-text">
        <div className="hdr-title">{title}</div>
        {sub && <div className="hdr-sub">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function Primary({ children, onClick, disabled, busy, tone }) {
  return (
    <div className="primary-wrap">
      <button className={`btn-primary ${tone || ''}`} onClick={onClick} disabled={disabled || busy}>
        {busy ? <span className="spinner" /> : null}{children}
      </button>
    </div>
  );
}

// Bottom sheets always render into the phone's top layer, so no parent can clip or shift them.
export function Sheet({ open, onClose, title, children }) {
  if (!open) return null;
  const node = (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" />
        {title && <div className="sheet-title">{title}</div>}
        {children}
      </div>
    </div>
  );
  const root = typeof document !== 'undefined' && document.getElementById('sheet-root');
  return root ? createPortal(node, root) : node;
}

export function Toast({ text }) {
  if (!text) return null;
  return <div className="toast">{text}</div>;
}

export function Countdown({ endsAt, onEnd }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.round((endsAt - now) / 1000));
  useEffect(() => { if (left === 0 && onEnd) onEnd(); }, [left]); // eslint-disable-line
  return <span className="mono">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>;
}

export function Img({ src, alt, className }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <div className={`img-fallback ${className || ''}`}>{(alt || '?')[0]}</div>;
  return <img className={className} src={src} alt={alt || ''} onError={() => setBad(true)} loading="lazy" />;
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Card({ children, className, onClick }) {
  return <div className={`card ${className || ''} ${onClick ? 'tappable' : ''}`} onClick={onClick}>{children}</div>;
}

export function SectionTitle({ children, right }) {
  return <div className="sec-title"><span>{children}</span>{right}</div>;
}
