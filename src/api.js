// Thin client for the local backend. Every response says where its data came
// from: 'live' (Swiggy MCP just now) or 'snapshot' (last good live answer).

async function get(url) {
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

const q = encodeURIComponent;

export const api = {
  status: () => get('/api/status'),
  reconnect: () => post('/api/reconnect', {}),
  restaurants: (query) => get(`/api/food/restaurants?q=${q(query)}`),
  dishes: (query) => get(`/api/food/dishes?q=${q(query)}`),
  menu: (id) => get(`/api/food/menu/${q(id)}`),
  events: () => get('/api/scenes/events'),
  dineout: (query) => get(`/api/dineout/search?q=${q(query)}`),
  slots: (id, date) => get(`/api/dineout/slots/${q(id)}${date ? `?date=${q(date)}` : ''}`),
  priceBasket: (body) => post('/api/basket/price', body),
  cleanup: () => post('/api/cleanup', {}),
};
