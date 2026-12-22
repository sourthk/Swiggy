import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class Guard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { console.error('App crashed:', err, info?.componentStack); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ color: '#fff', padding: 40, fontFamily: 'Inter, sans-serif', maxWidth: 560, margin: '60px auto' }}>
        <h2>Something broke on this screen</h2>
        <p style={{ opacity: 0.8 }}>Take a screenshot of this and send it to Claude.</p>
        <pre style={{ whiteSpace: 'pre-wrap', background: 'rgba(255,255,255,.08)', padding: 14, borderRadius: 10, fontSize: 12 }}>{String(this.state.err?.stack || this.state.err).slice(0, 1200)}</pre>
        <button onClick={() => location.reload()} style={{ padding: '10px 16px', borderRadius: 10, border: 0, background: '#fc8019', color: '#fff', fontWeight: 700 }}>Reload the app</button>
      </div>
    );
  }
}

createRoot(document.getElementById('root')).render(<Guard><App /></Guard>);
