const API_BASE = 'https://api.exchangerate.host';
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24h

export async function fetchSymbols() {
  const cached = getCache('symbols');
  if (cached) return cached;
  const res = await fetch(`${API_BASE}/symbols`);
  if (!res.ok) throw new Error('Failed to fetch symbols');
  const json = await res.json();
  const symbols = json.symbols || {};
  setCache('symbols', symbols);
  return symbols;
}

export async function convertAmount(from, to, amount) {
  const url = `${API_BASE}/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(amount)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Conversion API error');
  return await res.json();
}

export async function historicalRate(from, to, date) {
  // date must be YYYY-MM-DD
  const url = `${API_BASE}/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=1&date=${encodeURIComponent(date)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Historical API error');
  return await res.json();
}

function setCache(key, value) {
  try {
    localStorage.setItem(`cc:${key}`, JSON.stringify({ts: Date.now(), v: value}));
  } catch (e) { /* ignore */ }
}

function getCache(key) {
  try {
    const raw = localStorage.getItem(`cc:${key}`);
    if (!raw) return null;
    const {ts, v} = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) {
      localStorage.removeItem(`cc:${key}`);
      return null;
    }
    return v;
  } catch (e) { return null; }
}
