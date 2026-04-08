const B = '/api';

// FIX: catch cases where the server returns a non-JSON body (e.g. 502 gateway errors)
// so we always get a readable error message rather than a silent parse failure
async function safeJson(r) {
  try { return await r.json(); } catch { return { error: r.statusText || `HTTP ${r.status}` }; }
}

async function _get(u) {
  const r = await fetch(u);
  const data = await safeJson(r);
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

async function _post(u, d) {
  const r = await fetch(u, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(d) });
  const data = await safeJson(r);
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export const api = {
  roadmap:     (p)  => _post(`${B}/roadmap`, p),
  summarise:   (p)  => _post(`${B}/summarise`, p),
  questions:   ()   => _get(`${B}/questions`),
  questionData:(id) => _post(`${B}/questions/${id}`, {}),
  rawdata:     ()   => _get(`${B}/rawdata`),
  health:      ()   => _get(`${B}/health`),
  insights:    (p)  => _post(`${B}/insights`, p),
};

export const customApi = {
  preset:  (presetId) => _post('/api/custom-preset', { presetId }),
  analyse: (body)     => _post('/api/analyse-custom', body),
};

export function fmtArr(n) {
  if (n==null||isNaN(n)) return '—';
  if (n>=1e6) return '$'+(n/1e6).toFixed(1)+'M';
  if (n>=1e3) return '$'+(n/1e3).toFixed(0)+'K';
  return n>0?'$'+Math.round(n):'—';
}
export function fmtPct(n,t) { if(!t||!n) return ''; return (n/t*100).toFixed(1)+'%'; }
export const DIFF_COLORS = { Easy:'rgba(74,222,128,0.8)', Moderate:'rgba(251,191,36,0.8)', Hard:'rgba(248,113,113,0.8)', Unknown:'rgba(150,150,150,0.6)' };
export function barClass(d) { return ({Easy:'bar-easy',Moderate:'bar-moderate',Hard:'bar-hard'})[d]||'bar-unknown'; }
export const MODE_LABELS   = { revenue:'Revenue protection', logos:'Logo protection', pain:'Customer pain' };
export const HORIZON_LABELS = { quarter:'Next quarter', half:'Next 6 months', year:'Next 12 months' };
export const HORIZON_WEEKS  = { quarter:13, half:26, year:52 };
