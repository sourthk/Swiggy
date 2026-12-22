// Public link: no presenter tools, just a short intro beside the phone.
// The presenter panel shows on localhost, or with ?presenter in the address.
import './public.css';

export const PUBLIC = typeof window !== 'undefined'
  && !['localhost', '127.0.0.1'].includes(window.location.hostname)
  && !new URLSearchParams(window.location.search).has('presenter');

export function PublicCard({ status, reset }) {
  const st = status?.status || {};
  const live = ['food', 'dineout', 'scenes'].some((k) => String(st[k] || '').startsWith('live') || st[k] === 'ready');
  return (
    <aside className="pub">
      <img className="pub-logo" src="/favicon.svg" alt="" />
      <div className="pub-kicker">Swiggy Food for Thought 2.0</div>
      <h1 className="pub-title">Swiggy Campus</h1>
      <p className="pub-lede">Ordering together, built for hostel life. Squads order from several restaurants in one go, split the bill fairly, and find places to eat out near campus.</p>
      <ol className="pub-steps">
        <li>Tap <b>Campus</b> in the top bar of the phone</li>
        <li>Pick SPJIMR and verify (tap <b>Use demo email</b>, then <b>Fill it</b>)</li>
        <li>Try a squad order, a solo order or a Dineout table</li>
      </ol>
      <div className="pub-live"><span className={`pub-dot ${live ? 'on' : ''}`} />{live ? 'Restaurants, menus and Dineout slots come live from Swiggy MCP' : 'Running on saved Swiggy data'}</div>
      <button className="pub-reset" onClick={reset}>Start over</button>
      <p className="pub-fine">Concept prototype. No real orders, bookings or payments are made.</p>
    </aside>
  );
}
