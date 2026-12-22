import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Header, Src, Avatar, AvatarStack, Img, VegDot, Card, SectionTitle, Sheet, Seg, member, rs, short } from '../ui.jsx';
import { RULES, splitItem } from '../lib/split.js';
import { PAY } from '../mockData.js';

let uid = 1000;

export default function Basket({ ctx }) {
  const { sections, updateSections, shares, rules, setRules, pricing, members, hostId } = ctx;
  const [editing, setEditing] = useState(null); // { sid, key }
  const [adding, setAdding] = useState(null);   // sid
  const [showRules, setShowRules] = useState(false);

  useEffect(() => { if (pricing.state === 'idle' && sections.length) ctx.priceBasket(); }, []); // eslint-disable-line

  const allTagged = sections.every((s) => s.items.every((i) => i.tags.length));
  const problems = shares.problems;
  const riders = sections.length;
  const liveCount = sections.filter((s) => s.bill && s.billSource === 'live').length;
  const snapCount = sections.filter((s) => s.bill && s.billSource === 'snapshot').length;
  const allLive = liveCount === sections.length;
  const at = pricing.at ? new Date(pricing.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '';

  const lock = () => {
    const amounts = {}; const status = {};
    for (const m of members) {
      const t = shares.members[m.id]?.total || 0;
      if (t > 0) { amounts[m.id] = t; status[m.id] = m.id === hostId ? 'you' : 'requested'; }
    }
    ctx.setPay({ lockedAt: Date.now(), endsAt: Date.now() + PAY.lockSeconds * 1000, amounts, status, paidAt: {}, grand: shares.grandTotal });
    ctx.go('pay');
  };

  let primary;
  if (pricing.state === 'loading') primary = <button className="btn-primary" disabled><span className="spinner" />Getting the live bill from Swiggy…</button>;
  else if (!allTagged || problems.length) primary = <button className="btn-primary" disabled>Tag every item to someone first</button>;
  else if (pricing.state !== 'done') primary = <button className="btn-primary dark" onClick={() => ctx.priceBasket()}>Refresh live bill from Swiggy</button>;
  else primary = <button className="btn-primary" onClick={lock}>Lock prices & send requests · {rs(shares.grandTotal)}</button>;

  return (
    <div className="screen grey">
      <Header title="Squad basket" sub={`${sections.reduce((a, s) => a + s.items.length, 0)} items · ${riders} ${riders > 1 ? 'deliveries' : 'delivery'} · ${ctx.squad.name}`} onBack={ctx.back} />
      <div style={{ margin: '12px 16px 0' }}>
        {pricing.state === 'loading' && <div className="notice amber">Pricing each restaurant live on Swiggy, one cart at a time…</div>}
        {pricing.state === 'done' && allLive && <div className="notice green">Live bill from Swiggy at {at}: real fees, taxes and the best coupon. Carts emptied after pricing.</div>}
        {pricing.state === 'done' && !allLive && <div className="notice amber">{liveCount ? `${liveCount} of ${sections.length} bills are live from Swiggy. ` : ''}{snapCount ? 'Some use the last saved Swiggy bill. ' : ''}{sections.length - liveCount - snapCount ? 'Taxes and fees are estimated here; the final bill is confirmed at checkout.' : ''}</div>}
        {pricing.state === 'stale' && <div className="notice amber">Basket changed, so refresh the live bill before locking.</div>}
        {pricing.state === 'error' && <div className="notice amber">Couldn't reach Swiggy ({pricing.error}). Showing estimates.</div>}
        {pricing.errors?.length > 0 && <div className="notice amber" style={{ marginTop: 6 }}>{pricing.errors.join(' · ')}</div>}
      </div>

      {sections.map((s, si) => (
        <div key={s.id} className="bsec">
          <div className="bsec-head">
            <Img className="img" src={s.restaurant.image || s.items[0]?.image} alt={s.title} />
            <div className="grow">
              <div className="bold ellipsis">{s.title}</div>
              <div className="tiny">Delivery {si + 1} of {riders} · own rider · {s.restaurant.etaRange?.toLowerCase() || '30 mins'}</div>
            </div>
            <Src kind={s.bill ? s.billSource : 'estimate'} />
          </div>
          {s.items.map((it) => <ItemRow key={it.key} it={it} onClick={() => setEditing({ sid: s.id, key: it.key })} />)}
          {s.kind === 'food' && <div style={{ padding: '4px 14px 10px' }}><button className="btn-link" onClick={() => setAdding(s.id)}>+ Add from {short(s.title)} menu</button></div>}
          {s.missing?.length > 0 && <div className="notice amber" style={{ margin: '0 14px 10px' }}>Not available right now: {s.missing.join(', ')}</div>}
          <Bill s={s} total={shares.sectionTotals[s.id]} />
        </div>
      ))}

      <SectionTitle right={<button className="btn-link" onClick={() => setShowRules(true)}>Change</button>}>How extras are split <Src kind="mock" /></SectionTitle>
      <Card className="flat" onClick={() => setShowRules(true)}>
        <RuleLine label="Delivery & fees" value={RULES.fees.find((r) => r.id === rules.fees).short} />
        <RuleLine label="Taxes & charges" value={RULES.taxes.find((r) => r.id === rules.taxes).short} />
        <RuleLine label="Offers & coupons" value={rules.discount === 'one' ? `All to ${member(rules.discountTo).name}` : RULES.discount.find((r) => r.id === rules.discount).short} />
      </Card>

      <SectionTitle right={<Src kind={pricing.state === 'done' && allLive ? 'mixed' : 'estimate'} title="Split of the Swiggy bill" />}>Who pays what</SectionTitle>
      <Card className="flat">
        {members.filter((m) => shares.members[m.id]?.total).map((m) => {
          const x = shares.members[m.id];
          return (
            <div key={m.id} className="share-row">
              <Avatar id={m.id} size={32} />
              <div className="grow">
                <div className="bold">{m.you ? 'You' : m.name}</div>
                <div className="share-break">items {rs(x.items)} · fees {rs(x.fees)} · taxes {rs(x.taxes)}{x.discount ? ` · offer ${rs(x.discount)}` : ''}</div>
              </div>
              <div className="bold" style={{ fontSize: 16 }}>{rs(x.total)}</div>
            </div>
          );
        })}
        <div className="divider" />
        <div className="between"><span className="sub">{shares.balanced ? 'Shares add up exactly to the Swiggy bill' : 'Check the split'}</span><span className="bold">{rs(shares.grandTotal)} {shares.balanced ? <span style={{ color: 'var(--green)' }}>✓</span> : ''}</span></div>
        {problems.map((p) => <div key={p} className="untagged" style={{ marginTop: 4 }}>{p}</div>)}
      </Card>
      <div className="spacer" />
      <div className="primary-wrap">{primary}</div>

      <ItemSheet ctx={ctx} editing={editing} onClose={() => setEditing(null)} />
      <AddSheet ctx={ctx} sid={adding} onClose={() => setAdding(null)} />
      <RulesSheet open={showRules} onClose={() => setShowRules(false)} rules={rules} setRules={setRules} members={members} />
    </div>
  );
}

function RuleLine({ label, value }) {
  return <div className="between" style={{ padding: '5px 0', fontSize: 13.5 }}><span className="sub">{label}</span><span className="bold">{value}</span></div>;
}

function ItemRow({ it, onClick }) {
  const r = splitItem(it);
  const each = it.tags.length > 1 && it.mode === 'equal' ? ` · ${rs(Math.round(r.total / it.tags.length))} each` : '';
  return (
    <div className="bitem" onClick={onClick}>
      <VegDot veg={it.veg} />
      <div className="grow">
        <div className="nm">{it.qty > 1 ? `${it.qty} × ` : ''}{it.name}{it.size ? ` · ${it.size}` : ''}</div>
        <div className="tagline">
          {it.tags.length ? <AvatarStack ids={it.tags} size={22} /> : <span className="untagged">Tap to tag who's eating this</span>}
          {it.tags.length > 1 && <span className="tag-mode">{it.mode === 'equal' ? `split ${it.tags.length} ways` : it.mode === 'percent' ? 'split by %' : 'split by ₹'}{each}</span>}
          {it.why && it.tags.length === 1 && <span className="tiny">{it.why}</span>}
        </div>
      </div>
      <div className="bold" style={{ fontSize: 13.5 }}>{rs(r.total)}</div>
    </div>
  );
}

function Bill({ s, total }) {
  if (!total) return null;
  const base = s.bill ? s.bill.lines : s.kind === 'im'
    ? [{ label: 'Handling & delivery fees', amount: 0, kind: 'note', note: 'added when priced live' }]
    : [{ label: `Taxes & charges (est. ${Math.round((s.estimateTaxRate || 0) * 100)}%)`, amount: total.taxes / 100, kind: 'tax' }];
  const lines = [...base, ...(s.extraLines || [])];
  return (
    <div className="bill">
      <div className="ln"><span>Item total</span><span>{rs(total.itemTotal)}</span></div>
      {lines.map((l) => (
        <div key={l.label} className={`ln ${l.kind === 'discount' ? 'disc' : ''}`}>
          <span>{l.label}{l.sponsored && <span className="sponsored dark" style={{ marginLeft: 4 }}>Sponsored</span>}{l.sponsored && <Src kind="mock" />}{l.note ? <span className="tiny"> · {l.note}</span> : ''}</span>
          <span>{l.kind === 'note' ? '' : l.amount === 0 && l.kind === 'fee' ? 'FREE' : rs(Math.round(l.amount * 100))}</span>
        </div>
      ))}
      {s.appliedCoupon && <div className="tiny" style={{ color: 'var(--green)' }}>Best coupon picked by Swiggy: {s.appliedCoupon}</div>}
      <div className="ln tot"><span>To pay · {short(s.title)}</span><span>{rs(total.toPay)}</span></div>
    </div>
  );
}

function ItemSheet({ ctx, editing, onClose }) {
  const { sections, updateSections, members } = ctx;
  const sec = editing && sections.find((s) => s.id === editing.sid);
  const it = sec && sec.items.find((i) => i.key === editing.key);
  if (!it) return null;
  const patch = (p) => updateSections((all) => all.map((s) => (s.id !== sec.id ? s : { ...s, items: s.items.map((i) => (i.key === it.key ? { ...i, ...p } : i)) })));
  const remove = () => { updateSections((all) => all.map((s) => (s.id !== sec.id ? s : { ...s, items: s.items.filter((i) => i.key !== it.key) }))); onClose(); };
  const toggle = (id) => {
    const tags = it.tags.includes(id) ? it.tags.filter((t) => t !== id) : [...it.tags, id];
    patch({ tags });
  };
  const setMode = (mode) => {
    const custom = {};
    const total = it.unitPrice * it.qty;
    if (mode === 'percent') it.tags.forEach((id, i) => { custom[id] = i === 0 ? 100 - Math.floor(100 / it.tags.length) * (it.tags.length - 1) : Math.floor(100 / it.tags.length); });
    if (mode === 'amount') it.tags.forEach((id, i) => { custom[id] = i === 0 ? +(total - Math.floor(total / it.tags.length) * (it.tags.length - 1)).toFixed(2) : Math.floor(total / it.tags.length); });
    patch({ mode, custom });
  };
  const r = splitItem(it);
  return (
    <Sheet open onClose={onClose} title={it.name}>
      <div className="between" style={{ marginBottom: 12 }}>
        <span className="sub">{rs(Math.round(it.unitPrice * 100))} each · {sec.title}</span>
        <div className="qty">
          <button onClick={() => (it.qty > 1 ? patch({ qty: it.qty - 1 }) : remove())}>−</button>
          <span>{it.qty}</span>
          <button onClick={() => patch({ qty: it.qty + 1 })}>+</button>
        </div>
      </div>
      <div className="bold" style={{ marginBottom: 8 }}>Who's eating this?</div>
      <div className="tagpick">
        {members.map((m) => (
          <button key={m.id} className={it.tags.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}><Avatar id={m.id} size={24} />{m.you ? 'You' : m.name}</button>
        ))}
      </div>
      {it.tags.length > 1 && (
        <>
          <div className="bold" style={{ margin: '16px 0 8px' }}>How should they split it?</div>
          <Seg value={it.mode || 'equal'} onChange={setMode} options={[{ id: 'equal', label: 'Equally' }, { id: 'amount', label: 'By ₹ amount' }, { id: 'percent', label: 'By %' }]} />
          <div style={{ marginTop: 10 }}>
            {it.tags.map((id) => (
              <div key={id} className="between" style={{ padding: '6px 0' }}>
                <span className="row"><Avatar id={id} size={24} />{member(id).you ? 'You' : member(id).name}</span>
                {it.mode === 'amount' || it.mode === 'percent' ? (
                  <span className="row" style={{ gap: 6 }}>
                    <input className="input small" type="number" value={it.custom?.[id] ?? ''} onChange={(e) => patch({ custom: { ...it.custom, [id]: e.target.value } })} />
                    <span className="sub">{it.mode === 'percent' ? '%' : '₹'}</span>
                  </span>
                ) : <span className="bold">{rs(r.shares[id] || 0)}</span>}
              </div>
            ))}
            {r.problem && <div className="untagged">{r.problem}</div>}
          </div>
        </>
      )}
      <div className="row" style={{ marginTop: 16, gap: 10 }}>
        <button className="btn-ghost" onClick={remove}>Remove item</button>
        <button className="btn-primary" style={{ flex: 1, padding: 12 }} onClick={onClose}>Done</button>
      </div>
    </Sheet>
  );
}

function AddSheet({ ctx, sid, onClose }) {
  const sec = sid && ctx.sections.find((s) => s.id === sid);
  const [menu, setMenu] = useState(null);
  const [q, setQ] = useState('');
  const rid = sec?.restaurant?.id;
  useEffect(() => {
    if (!rid) return;
    if (ctx.menus[rid]) { setMenu({ data: ctx.menus[rid], source: 'live' }); return; }
    api.menu(rid).then((m) => { setMenu(m); ctx.setMenus((x) => ({ ...x, [rid]: m.data })); }).catch(() => setMenu({ data: { items: [] }, source: 'estimate' }));
  }, [rid]); // eslint-disable-line
  const items = useMemo(() => (menu?.data.items || []).filter((i) => !i.hasVariants && (!q || i.name.toLowerCase().includes(q.toLowerCase()))).slice(0, 40), [menu, q]);
  if (!sec) return null;
  const add = (i) => {
    ctx.updateSections((all) => all.map((s) => (s.id !== sid ? s : { ...s, items: [...s.items, { key: `a${uid++}`, id: i.id, name: i.name, unitPrice: i.price, qty: 1, tags: [ctx.hostId], mode: 'equal', custom: {}, veg: i.veg, image: i.image }] })));
    ctx.say(`Added ${i.name} - tagged to you, tap to change`);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={<>{sec.title} menu <Src kind={menu?.source} /></>}>
      <input className="input" placeholder="Search this menu" value={q} onChange={(e) => setQ(e.target.value)} />
      {!menu && <div className="sub" style={{ padding: 12 }}>Loading live menu…</div>}
      {items.map((i) => (
        <div key={i.id} className="menu-pick">
          <VegDot veg={i.veg} />
          <div className="grow"><div style={{ fontSize: 13.5, fontWeight: 600 }}>{i.name}</div><div className="tiny">₹{i.price}{i.bestseller ? ' · Bestseller' : ''}</div></div>
          <button className="add-btn" onClick={() => add(i)}>ADD</button>
        </div>
      ))}
      {menu && <div className="tiny" style={{ marginTop: 8 }}>Items with size choices are hidden in the prototype.</div>}
    </Sheet>
  );
}

function RulesSheet({ open, onClose, rules, setRules, members }) {
  return (
    <Sheet open={open} onClose={onClose} title="How should extras be split?">
      <div className="sub" style={{ marginBottom: 6 }}>Applies to each restaurant's bill separately: two places mean two riders and two delivery fees.</div>
      <div className="rule-row">
        <div className="bold">Delivery & platform fees</div>
        <select value={rules.fees} onChange={(e) => setRules({ ...rules, fees: e.target.value })}>{RULES.fees.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
      </div>
      <div className="rule-row">
        <div className="bold">Taxes & charges</div>
        <select value={rules.taxes} onChange={(e) => setRules({ ...rules, taxes: e.target.value })}>{RULES.taxes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
      </div>
      <div className="rule-row">
        <div className="bold">Offers & coupons</div>
        <select value={rules.discount} onChange={(e) => setRules({ ...rules, discount: e.target.value })}>{RULES.discount.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
        {rules.discount === 'one' && (
          <select value={rules.discountTo} onChange={(e) => setRules({ ...rules, discountTo: e.target.value })}>{members.map((m) => <option key={m.id} value={m.id}>{m.you ? 'You' : m.name}</option>)}</select>
        )}
      </div>
      <button className="btn-primary" style={{ marginTop: 14 }} onClick={onClose}>Done</button>
    </Sheet>
  );
}
