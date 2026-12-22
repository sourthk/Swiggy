import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { rs } from '../ui.jsx';

// Swiggy's payment page, simulated. Opens over the current screen, walks through
// choose method → approve in the UPI app → success, then hands back a receipt.
// No money moves: the prototype never calls a payment or order tool.
const APPS = [
  { id: 'gpay', name: 'Google Pay', ic: 'G', bg: '#fff', fg: '#4285F4' },
  { id: 'phonepe', name: 'PhonePe', ic: 'पे', bg: '#5F259F', fg: '#fff' },
  { id: 'paytm', name: 'Paytm', ic: 'P', bg: '#00BAF2', fg: '#fff' },
  { id: 'bhim', name: 'BHIM UPI', ic: 'B', bg: '#fff', fg: '#F37021' },
];

export default function UpiPay({ open, paise, title, sub, note, onClose, onPaid, methods = [] }) {
  const [step, setStep] = useState('choose'); // choose | approve | done
  const [app, setApp] = useState('gpay');
  const [secs, setSecs] = useState(0);
  const timers = useRef([]);
  const txn = useRef('');
  useEffect(() => {
    if (!open) { setStep('choose'); setSecs(0); }
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
  }, [open]);
  if (!open) return null;

  const chosen = APPS.find((a) => a.id === app);
  const liveUpi = methods.some((m) => /upi/i.test(m.group || ''));
  const pay = () => {
    setStep('approve'); setSecs(3);
    txn.current = `SWG${Date.now().toString().slice(-9)}`;
    [1, 2, 3].forEach((k) => timers.current.push(setTimeout(() => setSecs(3 - k), k * 800)));
    timers.current.push(setTimeout(() => setStep('done'), 2600));
  };
  const finish = () => onPaid({ app: chosen.name, txn: txn.current, at: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) });

  const node = (
    <div className="upi" onClick={(e) => e.stopPropagation()}>
      {step === 'choose' && (
        <>
          <div className="upi-top">
            <button className="upi-x" onClick={onClose} aria-label="Close">‹</button>
            <div className="grow"><b>Payment options</b><small>{title}</small></div>
          </div>
          <div className="upi-amt">
            <small>{sub || 'To pay'}</small>
            <div>{rs(paise)}</div>
            {note && <span>{note}</span>}
          </div>
          <div className="upi-sec">PAY BY ANY UPI APP {liveUpi && <em>offered by Swiggy for this cart</em>}</div>
          <div className="upi-list">
            {APPS.map((a) => (
              <button key={a.id} className={`upi-app ${app === a.id ? 'on' : ''}`} onClick={() => setApp(a.id)}>
                <span className="upi-ic" style={{ background: a.bg, color: a.fg }}>{a.ic}</span>
                <span className="grow">{a.name}</span>
                <span className={`radio ${app === a.id ? 'on' : ''}`} />
              </button>
            ))}
          </div>
          <div className="upi-sec">OTHER</div>
          <div className="upi-list">
            <div className="upi-app off"><span className="upi-ic" style={{ background: '#f2f2f4' }}>💳</span><span className="grow">Cards<small>Off in the prototype</small></span></div>
            <div className="upi-app off"><span className="upi-ic" style={{ background: '#f2f2f4' }}>💵</span><span className="grow">Pay on delivery<small>Not for shared bills: everyone pays upfront</small></span></div>
          </div>
          <div className="upi-foot">
            <button className="upi-pay" onClick={pay}>Pay {rs(paise)} with {chosen.name}</button>
            <div className="upi-safe">🔒 Paid to Swiggy as a merchant · simulated, no money moves</div>
          </div>
        </>
      )}
      {step === 'approve' && (
        <div className="upi-wait">
          <span className="upi-ic big" style={{ background: chosen.bg, color: chosen.fg }}>{chosen.ic}</span>
          <b>Approve {rs(paise)} in {chosen.name}</b>
          <p>A request from <u>swiggy@icici</u> is waiting in your app. Enter your UPI PIN there.</p>
          <div className="upi-ring"><span>{Math.max(secs, 0) || '✓'}</span></div>
          <small>Don't close this page</small>
        </div>
      )}
      {step === 'done' && (
        <div className="upi-wait ok">
          <div className="upi-tick">✓</div>
          <b>{rs(paise)} paid</b>
          <p>to Swiggy via {chosen.name}</p>
          <div className="upi-receipt">
            <div><span>Transaction ID</span><b>{txn.current}</b></div>
            <div><span>For</span><b>{title}</b></div>
          </div>
          <button className="upi-pay" onClick={finish}>Continue</button>
        </div>
      )}
    </div>
  );
  const root = document.getElementById('sheet-root');
  return root ? createPortal(node, root) : node;
}
