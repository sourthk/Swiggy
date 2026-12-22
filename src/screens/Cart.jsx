import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Header, Img, VegDot, Src, rs, short } from '../ui.jsx';
import { SquadPicker } from './campus/shared.jsx';
import UpiPay from './UpiPay.jsx';

// Solo cart: live bill from Swiggy, best coupon, payment methods. Stops before placing.
export default function Cart({ ctx }) {
  const cart = ctx.soloCart;
  const [bill, setBill] = useState(null);
  const [paying, setPaying] = useState(false);
  const [picking, setPicking] = useState(false);
  const seq = useRef(0);
  const quad = ctx.mode === 'campus';
  const sig = cart ? cart.items.map((x) => `${x.item.id}x${x.qty}`).join('-') : '';

  useEffect(() => {
    if (!cart) return undefined;
    const my = ++seq.current;
    setBill((b) => (b ? { ...b, loading: true } : { loading: true }));
    const t = setTimeout(async () => {
      try {
        const r = await api.priceBasket({ food: [{ restaurantId: cart.restaurant.id, restaurantName: cart.restaurant.name, items: cart.items.map((x) => ({ id: x.item.id, qty: x.qty })), coupon: 'best' }], im: [] });
        if (my !== seq.current) return;
        const f = r.food[0];
        if (f?.data) {
          const missing = cart.items.filter((x) => f.data.cart.items.length && !f.data.cart.items.find((c) => c.id === String(x.item.id))).map((x) => x.item.name);
          setBill({ cart: f.data.cart, source: f.source, coupon: f.data.applied, methods: r.paymentOptions || [], missing });
        } else setBill(estimate(cart, f?.error));
      } catch (e) { if (my === seq.current) setBill(estimate(cart, e.message)); }
    }, 450);
    return () => clearTimeout(t);
  }, [sig]); // eslint-disable-line

  if (!cart) {
    return (
      <div className="screen">
        <Header title="Cart" onBack={ctx.back} />
        <div className="empty"><div style={{ fontSize: 44 }}>🛒</div><div className="bold">Your cart is empty</div><div className="sub">Add something from a restaurant menu.</div></div>
      </div>
    );
  }

  const setQty = (item, qty) => ctx.setSoloCart((c) => {
    const next = qty <= 0 ? c.items.filter((x) => x.item.id !== item.id) : c.items.map((x) => (x.item.id === item.id ? { ...x, qty } : x));
    return next.length ? { ...c, items: next } : null;
  });
  const itemSum = cart.items.reduce((a, x) => a + x.qty * x.item.price, 0);
  const toPay = bill?.cart?.toPay ?? bill?.toPay;
  const saved = bill?.cart ? -bill.cart.lines.filter((l) => l.kind === 'discount').reduce((a, l) => a + l.amount, 0) : 0;
  const methods = bill?.methods?.length ? bill.methods : [];
  const groups = [...new Set(methods.map((m) => m.group))];

  return (
    <div className="screen grey">
      <Header title={short(cart.restaurant.name)} sub={cart.restaurant.etaRange ? `Delivery in ${cart.restaurant.etaRange.toLowerCase()}` : 'Cart'} onBack={ctx.back} />

      <div className="card flat">
        {cart.items.map((x) => (
          <div key={x.item.id} className="cart-line">
            <VegDot veg={x.item.veg} />
            <div className="grow">
              <div className="bold" style={{ fontSize: 13.5 }}>{x.item.name}</div>
              <div className="tiny">₹{x.item.price}{x.item.hasVariants ? ' · regular size' : ''}</div>
            </div>
            <div className="mi-add qty-on small"><button onClick={() => setQty(x.item, x.qty - 1)}>−</button><span>{x.qty}</span><button onClick={() => setQty(x.item, x.qty + 1)}>+</button></div>
            <div className="bold cart-amt">₹{x.qty * x.item.price}</div>
          </div>
        ))}
        <button className="btn-link" onClick={ctx.back}>+ Add more items</button>
      </div>

      {bill?.missing?.length > 0 && <div className="notice amber" style={{ margin: '0 16px 10px' }}>Swiggy needs a size choice for {bill.missing.join(', ')}. Remove it or pick another dish.</div>}

      {saved > 0 && <div className="saved-banner">🎉 You save ₹{saved} on this order{bill.coupon ? ` with ${bill.coupon}` : ''}</div>}

      {quad && (
        <div className="squad-nudge" onClick={() => setPicking(true)}>
          <div className="grow"><b>Ordering for friends too?</b><div className="tiny">Turn this into a squad order. Everyone pays their own share, delivery fee split.</div></div>
          <span className="go-chip">Make it squad</span>
        </div>
      )}

      <div className="card flat bill-card">
        <div className="between" style={{ marginBottom: 6 }}><span className="bold">Bill details</span><Src kind={bill?.source || 'live'} /></div>
        {!bill?.cart && !bill?.estimate && <div className="row"><span className="spinner dark" /><span className="sub">Getting the live bill from Swiggy…</span></div>}
        {bill?.cart && (
          <div className={bill.loading ? 'dim' : ''}>
            <div className="ln"><span>Item total</span><span>₹{bill.cart.itemTotal ?? itemSum}</span></div>
            {bill.cart.lines.map((l) => <div key={l.label} className={`ln ${l.kind === 'discount' ? 'disc' : ''}`}><span>{l.label}</span><span>{l.amount === 0 ? 'FREE' : rs(Math.round(l.amount * 100))}</span></div>)}
            <div className="ln tot"><span>To pay</span><span>₹{bill.cart.toPay}</span></div>
          </div>
        )}
        {bill?.estimate && (
          <div className={bill.loading ? 'dim' : ''}>
            <div className="ln"><span>Item total</span><span>₹{itemSum}</span></div>
            <div className="ln"><span>Delivery fee (est.)</span><span>{bill.delivery ? `₹${bill.delivery}` : 'FREE'}</span></div>
            <div className="ln"><span>Taxes & charges (est.)</span><span>₹{bill.taxes}</span></div>
            <div className="ln tot"><span>To pay (estimate)</span><span>₹{bill.toPay}</span></div>
            <div className="tiny" style={{ marginTop: 4 }}>Swiggy didn't answer, so this is an estimate.</div>
          </div>
        )}
      </div>

      <div className="card flat">
        <div className="bold" style={{ marginBottom: 4 }}>Deliver to</div>
        <div className="row"><span style={{ fontSize: 20 }}>🏠</span><div className="grow"><div className="bold" style={{ fontSize: 13.5 }}>College</div><div className="tiny">602B, B-27, SPJIMR &amp; Bhavans, Andheri West · your saved Swiggy address</div></div></div>
      </div>

      <div className="card flat">
        <div className="between"><span className="bold">Payment</span>{methods.length > 0 && <Src kind="live" />}</div>
        <div className="tiny" style={{ marginTop: 2 }}>UPI{groups.length ? `, ${groups.filter((g) => !/upi/i.test(g)).slice(0, 3).join(', ')}` : ''} on the next screen. Swiggy shows only methods available for this cart.</div>
      </div>
      <div className="spacer" />
      <div className="primary-wrap">
        <button className="btn-primary" disabled={!bill || bill.loading || (!bill.cart && !bill.estimate) || bill.missing?.length > 0} onClick={() => setPaying(true)}>
          {!bill || bill.loading ? <><span className="spinner" />Getting the bill…</> : bill.missing?.length ? 'Fix the item above first' : `Proceed to pay · ₹${toPay ?? itemSum}`}
        </button>
      </div>

      <UpiPay open={paying} paise={Math.round((toPay ?? itemSum) * 100)} title={short(cart.restaurant.name)} sub="To pay for your order" methods={methods}
        note={saved > 0 ? `You save ₹${saved} on this order` : null}
        onClose={() => setPaying(false)}
        onPaid={(paid) => {
          ctx.setLastOrder({ kind: 'solo', restaurant: cart.restaurant, items: cart.items, count: cart.items.reduce((a, x) => a + x.qty, 0), paise: Math.round((toPay ?? itemSum) * 100), paid, placedAt: Date.now(), campus: quad });
          ctx.setSoloCart(null);
          setPaying(false);
          ctx.go('order', { replace: true });
        }} />
      <SquadPicker ctx={ctx} open={picking} onClose={() => setPicking(false)} onPick={(squadId) => {
        const it = cart.items[0].item;
        ctx.startSquadOrder({ squadId, offer: null, anchor: { dish: it, restaurant: cart.restaurant } });
      }} />
    </div>
  );
}

function estimate(cart, error) {
  const items = cart.items.reduce((a, x) => a + x.qty * x.item.price, 0);
  const delivery = items >= 199 ? 0 : 35;
  const taxes = Math.round(items * 0.05 + 12);
  return { estimate: true, source: 'estimate', delivery, taxes, toPay: items + delivery + taxes, error, methods: [] };
}
