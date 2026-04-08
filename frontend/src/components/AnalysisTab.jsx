import { useState, useEffect, useMemo } from 'react';
import { api, fmtArr } from '../utils/api.js';

const HORIZONS = [['quarter','Next quarter'],['half','Next 6 months'],['year','Next 12 months']];
const SEGMENTS = ['Enterprise','Mid-Market','SMB'];

const HORIZON_EXPLAIN = {
  quarter: 'next quarter',
  half:    'the next 6 months',
  year:    'the next 12 months',
};

// ── Dynamic filter summary ────────────────────────────────────────────────────
function filterSummary({ horizon, segments, atRiskOnly }) {
  const allSegs  = SEGMENTS.every(s => segments.includes(s));
  const segLabel = allSegs ? 'all segments' : segments.join(', ');
  // FIX: clearer wording when scope is all customers
  const scopeLabel = atRiskOnly
    ? 'at-risk customers only (churn score ≥ 5)'
    : 'all customers regardless of churn risk';
  return `Analysing ${segLabel} renewing in ${HORIZON_EXPLAIN[horizon] || horizon}, ${scopeLabel}.`;
}

// ── Combined ranking ──────────────────────────────────────────────────────────
function computeCombinedRanking(results) {
  const allFeatures = [...new Set([
    ...results.revenue.features.map(f => f.feature),
    ...results.logos.features.map(f => f.feature),
    ...results.pain.features.map(f => f.feature),
  ])];

  const PENALTY = 20;
  return allFeatures
    .map(feat => {
      const rRev  = results.revenue.features.findIndex(f => f.feature === feat);
      const rLog  = results.logos.features.findIndex(f => f.feature === feat);
      const rPain = results.pain.features.findIndex(f => f.feature === feat);
      const data  = results.revenue.features.find(f => f.feature === feat)
                 || results.logos.features.find(f => f.feature === feat)
                 || results.pain.features.find(f => f.feature === feat);
      return {
        feature: feat,
        revenue: rRev  >= 0 ? rRev  + 1 : PENALTY,
        logos:   rLog  >= 0 ? rLog  + 1 : PENALTY,
        pain:    rPain >= 0 ? rPain + 1 : PENALTY,
        data,
      };
    })
    .sort((a, b) => ((a.revenue+a.logos+a.pain)/3) - ((b.revenue+b.logos+b.pain)/3))
    .slice(0, 10);
}

// ── Lens colour ───────────────────────────────────────────────────────────────
function lensColor(feat) {
  const best = Math.min(feat.revenue, feat.logos, feat.pain);
  const winners = ['revenue','logos','pain'].filter(k => feat[k] === best);
  if (winners.length >= 2) return { color: 'rgba(56,189,248,0.8)',   label: 'Multi-lens'      };
  switch (winners[0]) {
    case 'revenue': return { color: 'rgba(74,222,128,0.8)',  label: 'Revenue-driven' };
    case 'logos':   return { color: 'rgba(251,191,36,0.8)',  label: 'Logo-driven'    };
    case 'pain':    return { color: 'rgba(248,113,113,0.8)', label: 'Pain-driven'    };
    default:        return { color: 'rgba(150,150,150,0.5)', label: ''               };
  }
}

// ── Per-feature justification ─────────────────────────────────────────────────
function justifyFeature(feat) {
  const d     = feat.data || {};
  const arr   = d.atRiskArr || 0;
  const logos = d.atRiskLogosCount || 0;
  const mh    = d.mustHaveCount || 0;
  const weeks = d.weeks || '?';
  const parts = [];
  if (feat.revenue <= 3) parts.push(`#${feat.revenue} for at-risk ARR${arr   ? ` (${fmtArr(arr)})`    : ''}`);
  if (feat.logos   <= 3) parts.push(`#${feat.logos} for at-risk logos${logos ? ` (${logos} accounts)` : ''}`);
  if (feat.pain    <= 3) parts.push(`#${feat.pain} for must-have requests${mh ? ` (${mh})`            : ''}`);
  if (parts.length === 0) parts.push('consistent mid-range signal across all three lenses');
  return `${weeks}w build — ${parts.join(', ')}.`;
}

// ── Gantt ─────────────────────────────────────────────────────────────────────
const ROW_H    = 22;
const ROW_GAP  = 5;
const BAR_AREA = 620;   // px for bars only
const LABEL_W  = 160;   // px reserved for outside-bar labels
const CANVAS_W = BAR_AREA + LABEL_W;
const CHAR_PX  = 6.2;   // approx px per character at 10px font
const START    = new Date('2026-07-01');
const LEGEND   = [
  { label:'Revenue-driven', color:'rgba(74,222,128,0.8)'  },
  { label:'Logo-driven',    color:'rgba(251,191,36,0.8)'  },
  { label:'Pain-driven',    color:'rgba(248,113,113,0.8)' },
  { label:'Multi-lens',     color:'rgba(56,189,248,0.8)'  },
];

function AnalysisGantt({ ranked }) {
  const features = ranked.filter(f => (f.data?.weeks || 0) > 0);
  if (!features.length) return <div style={{color:'var(--text-3)',fontSize:'0.78rem'}}>No build estimates.</div>;

  let cursor = 0;
  const bars = features.map(f => {
    const w = f.data.weeks;
    const b = { ...f, startW: cursor };
    cursor += w;
    return b;
  });
  const totalWeeks = cursor;
  const pxPerWeek  = BAR_AREA / totalWeeks;

  const ticks = [];
  for (let q = 0; q * 13 <= totalWeeks; q++) {
    const w = q * 13;
    const d = new Date(START);
    d.setMonth(d.getMonth() + q * 3);
    ticks.push({ px: Math.round(w * pxPerWeek), label: `Q${Math.floor(d.getMonth()/3)+1}'${String(d.getFullYear()).slice(2)}` });
  }

  const chartH = features.length * (ROW_H + ROW_GAP);

  return (
    <div style={{width:'100%',overflowX:'auto'}}>
      <div style={{position:'relative',width:CANVAS_W}}>
        {/* Gridlines — within bar area only */}
        {ticks.map(t => (
          <div key={t.label} style={{position:'absolute',left:t.px,top:0,height:chartH,width:1,background:'var(--border)',pointerEvents:'none'}}/>
        ))}
        {/* Bars + labels */}
        <div style={{position:'relative',height:chartH}}>
          {bars.map((f, i) => {
            const left       = Math.round(f.startW * pxPerWeek);
            const barPx      = Math.max(Math.round(f.data.weeks * pxPerWeek), 4);
            const top        = i * (ROW_H + ROW_GAP);
            const { color }  = lensColor(f);
            const textPx     = f.feature.length * CHAR_PX + 12;
            const fitsInside = barPx >= textPx;
            const labelLeft  = left + barPx + 6;
            const labelMaxW  = CANVAS_W - labelLeft - 4;
            return (
              <div key={f.feature} style={{position:'absolute',top,left:0,width:CANVAS_W,height:ROW_H}}>
                {/* Bar */}
                <div style={{position:'absolute',left,width:barPx,height:ROW_H,borderRadius:3,background:color,display:'flex',alignItems:'center',padding:'0 6px',boxSizing:'border-box',overflow:'hidden'}} title={f.feature}>
                  {fitsInside && <span style={{fontSize:'0.68rem',color:'rgba(0,0,0,0.65)',whiteSpace:'nowrap'}}>{f.feature}</span>}
                </div>
                {/* Outside label */}
                {!fitsInside && labelMaxW > 30 && (
                  <div style={{position:'absolute',left:labelLeft,top:'50%',transform:'translateY(-50%)',fontSize:'0.68rem',color:'var(--text-2)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:labelMaxW}}>
                    {f.feature}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* Axis — full canvas width so last label never clips */}
        <div style={{position:'relative',height:16,marginTop:4,borderTop:'1px solid var(--border)',width:CANVAS_W}}>
          {ticks.map((t, idx) => {
            const isLast = idx === ticks.length - 1;
            const leftPos = isLast ? Math.min(t.px, CANVAS_W - 36) : t.px;
            return (
              <div key={t.label} style={{position:'absolute',left:leftPos,fontSize:'0.6rem',color:'var(--text-3)',fontFamily:'var(--font-mono)',paddingTop:3,paddingLeft:3,whiteSpace:'nowrap'}}>
                {t.label}
              </div>
            );
          })}
        </div>
        {/* Legend */}
        <div style={{display:'flex',gap:14,marginTop:10,flexWrap:'wrap',alignItems:'center'}}>
          {LEGEND.map(({label,color}) => (
            <div key={label} style={{display:'flex',alignItems:'center',gap:4,fontSize:'0.62rem',color:'var(--text-3)'}}>
              <div style={{width:8,height:8,borderRadius:2,background:color}}/>{label}
            </div>
          ))}
          <span style={{fontSize:'0.62rem',color:'var(--text-3)',marginLeft:'auto',fontFamily:'var(--font-mono)'}}>{totalWeeks}w total</span>
        </div>
      </div>
    </div>
  );
}

// ── How it works dropdown ─────────────────────────────────────────────────────
function HowItWorks() {
  const [open, setOpen] = useState(true);
  return (
    <div className="how-it-works">
      <button className="how-it-works-toggle" onClick={() => setOpen(o => !o)}>
        <span>{open ? '▲' : '▼'}</span>
        Analysis criteria
      </button>
      {open && (
        <div className="how-it-works-body fade-up">
          <div className="hiw-section">
            <div className="hiw-text">
              This tab provides a suggested feature development roadmap based on your preferences. Use the filters below to allocate resources towards a specific renewal time horizon, customer segment, and churn risk scope.<br/><br/>
              The suggested build order is based on a blended feature rank that evaluates at-risk ARR, logo count, and customer urgency signals from the raw data, for customers renewing over the selected horizon.<br/><br/>
              A feature that scores well on all three is a much stronger signal than one that only dominates on one of them. The combined ranking rewards consistency across all three views, rather than just a high score on a single dimension.<br/><br/>
              Use the Executive Summary button at the bottom to generate a board-ready paragraph.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Executive summary ─────────────────────────────────────────────────────────
function ExecutiveSummary({ ranked, state }) {
  const [output, setOutput]   = useState(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true); setOutput(null);
    try {
      const payload = ranked.map((f, i) => ({
        rank: i + 1, feature: f.feature,
        weeks: f.data?.weeks || 0,
        atRiskArr: Math.round(f.data?.atRiskArr || 0),
        atRiskLogos: f.data?.atRiskLogosCount || 0,
        mustHave: f.data?.mustHaveCount || 0,
        drivenBy: lensColor(f).label,
      }));
      const allSegs  = SEGMENTS.every(s => state.segments.includes(s));
      const segLabel = allSegs ? 'all segments' : state.segments.join(', ');
      const r = await fetch('/api/executive-summary', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ranked: payload, horizon: state.horizon, segments: segLabel, atRiskOnly: state.atRiskOnly }),
      });
      const d = await r.json();
      setOutput(d.summary);
    } catch(e) { setOutput(`Error: ${e.message}`); }
    finally { setLoading(false); }
  };

  return (
    <div style={{marginTop:28}}>
      <button className="summarise-btn" onClick={generate} disabled={loading || ranked.length === 0}>
        {loading ? <><div className="spinner" style={{width:14,height:14,borderWidth:1.5}}/>Generating…</> : '✦ Generate Executive Summary'}
      </button>
      {output && (
        <div className="summary-output fade-up" style={{marginTop:12}}>
          {output.split('\n\n').filter(Boolean).map((p,i) => <p key={i}>{p}</p>)}
        </div>
      )}
    </div>
  );
}

// ── Filter bar ────────────────────────────────────────────────────────────────
function FilterBar({ state, onChange }) {
  const { horizon, segments, atRiskOnly } = state;

  const toggleSeg = seg => {
    const isActive = segments.includes(seg);
    if (isActive) {
      const next = segments.filter(s => s !== seg);
      if (next.length === 0) return;
      onChange({ segments: next });
    } else {
      const next = [...segments, seg];
      onChange({ segments: next.length === 3 ? [...SEGMENTS] : next });
    }
  };

  return (
    <div className="insight-filter-bar">
      <div className="insight-filter-group">
        <span className="insight-filter-label">Horizon</span>
        <div className="insight-filter-opts">
          {HORIZONS.map(([k,l]) => (
            <button key={k} className={`insight-filter-btn ${horizon===k?'active':''}`} onClick={() => onChange({ horizon: k })}>{l}</button>
          ))}
        </div>
      </div>
      <div className="insight-filter-group">
        <span className="insight-filter-label">Segment</span>
        <div className="insight-filter-opts">
          {SEGMENTS.map(s => (
            <button key={s} className={`insight-filter-btn ${segments.includes(s)?'active':''}`} onClick={() => toggleSeg(s)}>{s}</button>
          ))}
        </div>
      </div>
      <div className="insight-filter-group">
        <span className="insight-filter-label">Scope</span>
        <div className="insight-filter-opts">
          <button className={`insight-filter-btn ${atRiskOnly?'active':''}`}  onClick={() => onChange({ atRiskOnly: true  })}>At-risk only</button>
          <button className={`insight-filter-btn ${!atRiskOnly?'active':''}`} onClick={() => onChange({ atRiskOnly: false })}>All customers</button>
        </div>
      </div>
      <div className="filter-criteria-line">
        <span className="filter-criteria-label">Criteria selected:</span>
        <span className="filter-criteria-value">{filterSummary(state)}</span>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
const DEFAULT = { horizon: 'quarter', segments: [...SEGMENTS], atRiskOnly: true };

export default function AnalysisTab() {
  const [state, setState]     = useState(DEFAULT);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const stateKey = JSON.stringify(state);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    const { horizon, segments, atRiskOnly } = state;
    Promise.all([
      api.roadmap({ mode:'revenue', segments, horizon, atRiskOnly }),
      api.roadmap({ mode:'logos',   segments, horizon, atRiskOnly }),
      api.roadmap({ mode:'pain',    segments, horizon, atRiskOnly }),
    ]).then(([rev, log, pai]) => {
      if (cancelled) return;
      setResults({
        horizon,
        revenue: { top5: rev.timeline.inside.slice(0,5).map(f=>f.feature), features: rev.timeline.inside, logosPct: rev.coverage.primaryLogos.pctOfCohort },
        logos:   { top5: log.timeline.inside.slice(0,5).map(f=>f.feature), features: log.timeline.inside, logosPct: log.coverage.primaryLogos.pctOfCohort },
        pain:    { top5: pai.timeline.inside.slice(0,5).map(f=>f.feature), features: pai.timeline.inside, logosPct: pai.coverage.primaryLogos.pctOfCohort },
      });
      setLoading(false);
    }).catch(e => { if (!cancelled) { setError(e.message); setLoading(false); } });
    return () => { cancelled = true; };
  }, [stateKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const ranked = useMemo(() => results ? computeCombinedRanking(results) : [], [results]);
  const update = patch => setState(s => ({ ...s, ...patch }));

  return (
    <div className="analysis-layout">
      <div className="analysis-inner">

        <HowItWorks />

        <div className="filter-instruction">
          Select your criteria <span className="filter-chevron">›</span>
        </div>

        <FilterBar state={state} onChange={update} />

        {error && <div className="insight-error">{error}</div>}

        {/* Gantt */}
        {!loading && ranked.length > 0 && (
          <div style={{marginBottom:28}}>
            <div className="analysis-section-label">Suggested build order — combined ranking across all three lenses</div>
            <div className="analysis-gantt-card">
              <AnalysisGantt ranked={ranked} />
            </div>
          </div>
        )}

        {loading && (
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'32px 0',color:'var(--text-3)',fontSize:'0.82rem'}}>
            <div className="spinner"/>Calculating…
          </div>
        )}

        {/* Why this order */}
        {!loading && ranked.length > 0 && (
          <div>
            <div className="analysis-section-label">Why this order</div>
            <div className="justification-list">
              {ranked.map((f, i) => (
                <div key={f.feature} className="justification-row fade-up" style={{animationDelay:`${i*25}ms`}}>
                  <div className="justification-rank">{i+1}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div className="justification-name">{f.feature}</div>
                    <div className="justification-reason">{justifyFeature(f)}</div>
                  </div>
                  <div className="justification-lens-badge" style={{background:lensColor(f).color}}>{lensColor(f).label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Executive summary */}
        {!loading && ranked.length > 0 && (
          <ExecutiveSummary ranked={ranked} state={state} />
        )}

      </div>
    </div>
  );
}
