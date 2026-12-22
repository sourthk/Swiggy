import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { Img, VegDot, Src, Sheet, short } from '../ui.jsx';
import { SquadPicker } from './campus/shared.jsx';

// A restaurant page that works like Swiggy Food: live menu, ADD, cart.
export default function Restaurant({ ctx }) {
  const view = ctx.restaurantView;
  const base = view?.restaurant || {};
  const [menu, setMenu] = useState(ctx.menus[base.id] ? { data: ctx.menus[base.id], source: 'live' } : null);
  const [err, setErr] = useState(null);
  const [veg, setVeg] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [replace, setReplace] = useState(null);
  const [picking, setPicking] = useState(false);
  const [flash, setFlash] = useState(view?.dishId || null);
  const scroller = useRef(null);
  const quad = ctx.mode === 'campus';

  useEffect(() => {
    if (menu || !base.id) return;
    api.menu(base.id).then((m) => { setMenu(m); ctx.setMenus((x) => ({ ...x, [base.id]: m.data })); }).catch((e) => setErr(e.message));
  }, [base.id]); // eslint-disable-line

  // jump to the dish the student tapped
  useEffect(() => {
    if (!menu || !view?.dishId) return undefined;
    const t = setTimeout(() => {
      const el = document.getElementById(`dish-${view.dishId}`);
      if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 120, behavior: 'smooth' });
    }, 350);
    const t2 = setTimeout(() => setFlash(null), 2600);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [menu]); // eslint-disable-line

  const r = { ...base, name: base.name || menu?.data.restaurantName, image: base.image || menu?.data.image };
  const items = menu?.data.items || [];
  const shown = items.filter((i) => (!veg || i.veg) && (!q || i.name.toLowerCase().includes(q.toLowerCase())));
  const groups = useMemo(() => {
    const g = [];
    const idx = {};
    for (const it of shown) {
      const c = it.category || 'Menu';
      if (!(c in idx)) { idx[c] = g.length; g.push({ name: c, items: [] }); }
      g[idx[c]].items.push(it);
    }
    return g;
  }, [shown]);

  const cart = ctx.soloCart && ctx.soloCart.restaurant.id === r.id ? ctx.soloCart : null;
  const qtyOf = (id) => cart?.items.find((x) => x.item.id === id)?.qty || 0;
  const setQty = (item, qty) => {
    if (ctx.soloCart && ctx.soloCart.restaurant.id !== r.id && qty > 0) { setReplace(item); return; }
    ctx.setSoloCart((c) => {
      const cur = c && c.restaurant.id === r.id ? c.items : [];
      const has = cur.find((x) => x.item.id === item.id);
      const next = qty <= 0 ? cur.filter((x) => x.item.id !== item.id) : has ? cur.map((x) => (x.item.id === item.id ? { ...x, qty } : x)) : [...cur, { item, qty }];
      return next.length ? { restaurant: r, items: next } : null;
    });
  };
  const count = cart ? cart.items.reduce((a, x) => a + x.qty, 0) : 0;
  const total = cart ? cart.items.reduce((a, x) => a + x.qty * x.item.price, 0) : 0;

  const anchorItem = () => (cart?.items[0]?.item) || items.find((i) => i.id === String(view?.dishId)) || items.find((i) => i.bestseller && !i.hasVariants) || items.find((i) => !i.hasVariants);
  const jump = (name) => {
    const el = document.getElementById(`cat-${name}`);
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 104, behavior: 'smooth' });
  };

  if (!base.id) return <div className="screen"><div className="pad sub" style={{ padding: 20 }}>Pick a restaurant first.</div></div>;

  return (
    <div className="screen rest-screen" ref={scroller}>
      <div className="rs-top">
        <button className="rs-icon" onClick={ctx.back} aria-label="Back">‹</button>
        {searching
          ? <input autoFocus className="rs-search" placeholder={`Search in ${short(r.name || '')}`} value={q} onChange={(e) => setQ(e.target.value)} />
          : <div className="rs-title ellipsis">{short(r.name || '')}</div>}
        <button className="rs-icon sm" onClick={() => { setSearching(!searching); setQ(''); }} aria-label="Search">{searching ? '✕' : '🔍'}</button>
      </div>

      <div className="rs-hero">
        <Img className="rs-img" src={r.image} alt={r.name} />
        <div className="rs-card">
          <div className="between">
            <div className="rs-name">{r.name}</div>
            <Src kind={menu?.source || 'live'} />
          </div>
          <div className="rs-meta">
            {r.rating ? <span className="rating"><i>★</i>{r.rating}{r.ratingCount ? <small> ({r.ratingCount})</small> : ''}</span> : null}
            {r.costForTwo && <span> · {r.costForTwo}</span>}
          </div>
          {r.cuisines && <div className="rs-cuis ellipsis">{r.cuisines.slice(0, 3).join(', ')}</div>}
          <div className="rs-eta"><span className="eta-dot" /> {r.area || 'Near campus'}{r.etaRange ? ` · ${r.etaRange.toLowerCase()}` : ''}{r.distanceKm ? ` · ${r.distanceKm} km` : ''}</div>
          {quad && (
            <button className="rs-squad" onClick={() => setPicking(true)}>
              <span>👥</span><div className="grow"><b>Order with your squad</b><small>One cart, everyone pays their own share</small></div><span>›</span>
            </button>
          )}
        </div>
      </div>

      {menu && (
        <div className="rs-filters">
          <button className={`veg-toggle ${veg ? 'on' : ''}`} onClick={() => setVeg(!veg)}><VegDot veg /> Veg only</button>
          <div className="cat-scroll">
            {groups.slice(0, 12).map((g) => <button key={g.name} className="cat-chip" onClick={() => jump(g.name)}>{g.name}</button>)}
          </div>
        </div>
      )}

      {!menu && !err && [0, 1, 2, 3].map((i) => <div key={i} className="mi-row"><div className="grow"><div className="skel-line" /><div className="skel-line short" /></div><div className="mi-img skeleton" /></div>)}
      {err && <div className="notice amber" style={{ margin: 16 }}>Couldn't load this menu: {err}</div>}

      {groups.map((g) => (
        <div key={g.name} id={`cat-${g.name}`}>
          <div className="mi-cat">{g.name} <span>({g.items.length})</span></div>
          {g.items.map((it) => {
            const n = qtyOf(it.id);
            return (
              <div key={it.id} id={`dish-${it.id}`} className={`mi-row ${flash === it.id ? 'flash' : ''}`}>
                <div className="grow">
                  <div className="row" style={{ gap: 6 }}><VegDot veg={it.veg} />{it.bestseller && <span className="best">★ Bestseller</span>}</div>
                  <div className="mi-name">{it.name}</div>
                  <div className="mi-price">₹{it.price}</div>
                  {it.subcategory && <div className="tiny">{it.subcategory}</div>}
                </div>
                <div className="mi-right">
                  <Img className="mi-img" src={it.image} alt={it.name} />
                  {n === 0
                    ? <button className="mi-add" onClick={() => setQty(it, 1)}>ADD</button>
                    : <div className="mi-add qty-on"><button onClick={() => setQty(it, n - 1)}>−</button><span>{n}</span><button onClick={() => setQty(it, n + 1)}>+</button></div>}
                  {it.hasVariants && <div className="mi-custom">customisable</div>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      {menu && !groups.length && <div className="pad sub" style={{ padding: 20 }}>No dishes match.</div>}
      <div style={{ height: count ? 96 : 30 }} />

      {count > 0 && (
        <div className="cart-bar" onClick={() => ctx.go('cart')}>
          <div><b>{count} item{count > 1 ? 's' : ''} added</b><small>₹{total} plus taxes</small></div>
          <span>View cart ›</span>
        </div>
      )}

      <Sheet open={!!replace} onClose={() => setReplace(null)} title="Replace cart items?">
        <div className="sub">Your cart has dishes from {short(ctx.soloCart?.restaurant.name || '')}. Start a new cart from {short(r.name || '')}?</div>
        <div className="btn-pair" style={{ marginTop: 16 }}>
          <button className="btn-soft" onClick={() => setReplace(null)}>No</button>
          <button className="btn-strong" onClick={() => { ctx.setSoloCart({ restaurant: r, items: [{ item: replace, qty: 1 }] }); setReplace(null); }}>Replace</button>
        </div>
      </Sheet>
      <SquadPicker ctx={ctx} open={picking} onClose={() => setPicking(false)} onPick={(squadId) => {
        const it = anchorItem();
        ctx.startSquadOrder({ squadId, offer: null, anchor: it ? { dish: it, restaurant: r } : null });
      }} />
    </div>
  );
}
