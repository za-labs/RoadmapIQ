import { useState, useEffect } from 'react';
import { api, fmtArr, fmtPct } from '../utils/api.js';
import MiniGantt from './MiniGantt.jsx';

function CrossLensExplainer() {
  const [open, setOpen] = useState(true);
  return (
    <div className="how-it-works" style={{marginBottom:20}}>
      <button className="how-it-works-toggle" onClick={() => setOpen(o => !o)}>
        <span>{open ? '▲' : '▼'}</span>
        How the cross-lens view works
      </button>
      {open && (
        <div className="how-it-works-body fade-up">
          <div className="hiw-section">
            <div className="hiw-text">
              This tab answers six specific strategic questions using your customer data. Each question applies a different lens: enterprise ARR at risk next quarter, all-customer ARR over six months, must-have signal from enterprise, urgency-weighted demand across all segments, at-risk logo count, and fastest return on build investment.<br/><br/>
              The bar chart on the left of each panel shows how features rank on that question. The Gantt on the right shows the build sequence if you were to prioritise accordingly. The cross-lens comparison table at the top shows ranks side by side across all six questions. Features that appear consistently near the top across multiple questions are your strongest candidates regardless of how you prioritise.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const PANEL_COLORS = ['#1a56db','#0f766e','#b45309','#6c2bd9','#b91c1c','#0f766e'];

// Must match backend QUESTION_PRESETS ids exactly
const LENS_KEYS = [
  { id:'enterprise-arr-q1',   short:'Enterprise ARR · next quarter' },
  { id:'all-arr-half',        short:'All segments ARR · 6 months' },
  { id:'enterprise-musthave', short:'Enterprise must-have signal' },
  { id:'urgency-weighted',    short:'Urgency-weighted ARR · all' },
  { id:'at-risk-logos',       short:'At-risk logo count · all' },
  { id:'fastest-wins',        short:'Fastest return · ARR/build week' },
];

const FMT = {
  atRiskArr:          v => fmtArr(v),
  mustHaveCount:      v => `${v} cos.`,
  urgencyWeightedArr: v => fmtArr(v),
  atRiskLogosCount:   v => `${v}`,
  arrPerWeek:         v => fmtArr(v)+'/wk',
};

function RankPill({ rank }) {
  const cls = rank===1?'rank-1':rank<=3?'rank-2':'rank-other';
  return <span className={`rank-pill ${cls}`}>{rank}</span>;
}

function MiniBarChart({ features, sortBy, color }) {
  const top = [...features].filter(f=>(f[sortBy]??0)>0).sort((a,b)=>(b[sortBy]??0)-(a[sortBy]??0)).slice(0,10);
  if (!top.length) return <div style={{color:'var(--text-3)',fontSize:'0.72rem'}}>No data.</div>;
  const total = top.reduce((s,f)=>s+(f[sortBy]??0),0);
  const max = top[0][sortBy]??1;
  const fmt = FMT[sortBy]||(v=>v);
  return (
    <div>
      {top.map(f => {
        const val = f[sortBy]??0;
        const pct = fmtPct(val, total);
        return (
          <div key={f.feature} className="mini-bar-row">
            <div className="mini-bar-label" title={f.feature}>{f.feature}</div>
            <div className="mini-bar-track"><div className="mini-bar-fill" style={{width:`${Math.round(val/max*100)}%`,background:color}}/></div>
            <div className="mini-bar-val">{fmt(val)}{pct&&<span style={{fontSize:'0.6rem',color:'var(--text-3)',marginLeft:2}}>({pct})</span>}</div>
          </div>
        );
      })}
    </div>
  );
}

function CrossLensTable({ allData }) {
  if (!allData.length) return null;
  const allFeats = [...new Set(allData.flatMap(d => d.features.slice(0,10).map(f=>f.feature)))];
  const rankMap = {};
  allFeats.forEach(feat => {
    rankMap[feat] = {};
    allData.forEach(({ preset, features }) => {
      const idx = features.findIndex(f=>f.feature===feat);
      rankMap[feat][preset.id] = idx>=0 ? idx+1 : null;
    });
  });
  const sorted = allFeats.sort((a,b) => {
    const ar = Object.values(rankMap[a]).filter(Boolean);
    const br = Object.values(rankMap[b]).filter(Boolean);
    return (ar.reduce((s,v)=>s+v,0)/(ar.length||1)) - (br.reduce((s,v)=>s+v,0)/(br.length||1));
  }).slice(0,12);

  return (
    <div className="cross-lens-card fade-up">
      <div className="cross-lens-header">
        <h3>Cross-lens rank comparison</h3>
        <span style={{fontSize:'0.7rem',color:'var(--text-3)'}}>lower rank = higher priority across that question</span>
      </div>
      <div className="cross-lens-scroll">
        <table className="cross-table">
          <thead>
            <tr>
              <th>Feature</th>
              {LENS_KEYS.map(l => <th key={l.id}>{l.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {sorted.map(feat => {
              const ranks = LENS_KEYS.map(l => rankMap[feat][l.id]);
              const topCount = ranks.filter(r => r&&r<=3).length;
              return (
                <tr key={feat}>
                  <td>
                    <span style={{display:'inline-block',width:6,height:6,borderRadius:'50%',marginRight:5,background:topCount>=4?'#15803d':topCount>=2?'#1a56db':'var(--border-mid)',verticalAlign:'middle'}}/>
                    {feat}
                  </td>
                  {ranks.map((r,i) => (
                    <td key={i}>{r ? <RankPill rank={r}/> : <span style={{color:'var(--text-3)'}}>—</span>}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function QuestionPanel({ preset, index }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let c = false; setLoading(true);
    api.questionData(preset.id)
      .then(d => { if (!c) { setData(d); setLoading(false); }})
      .catch(() => { if (!c) setLoading(false); });
    return () => { c = true; };
  }, [preset.id]);

  const color = PANEL_COLORS[index % PANEL_COLORS.length];
  const features = (data?.features || []).map(f => ({
    ...f,
    arrPerWeek: f.weeks > 0 ? Math.round((f.atRiskArr||0)/f.weeks) : 0,
  }));

  const SORT_LABELS = {
    atRiskArr:          'top features by at-risk ARR',
    mustHaveCount:      'top features by must-have count',
    urgencyWeightedArr: 'top features by urgency-weighted ARR',
    atRiskLogosCount:   'top features by at-risk logos',
    arrPerWeek:         'top features by at-risk ARR / build week',
  };

  return (
    <div className="question-panel fade-up" style={{animationDelay:`${index*40}ms`}}>
      <div className="qp-header">
        <div className="qp-num">{index+1}</div>
        <div className="qp-question">{preset.question}</div>
        {loading && <div className="spinner" style={{width:12,height:12,borderWidth:1.5,marginLeft:'auto',flexShrink:0}}/>}
      </div>
      <div className="qp-body">
        <div className="qp-chart">
          <div className="qp-sublabel">{SORT_LABELS[preset.sortBy]||preset.sortBy}</div>
          <MiniBarChart features={features} sortBy={preset.sortBy} color={color}/>
        </div>
        <div className="qp-gantt">
          <div className="qp-sublabel">build sequence · priority order</div>
          <MiniGantt features={features.slice(0,10)}/>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard2() {
  const [presets, setPresets] = useState([]);
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.questions().then(async ps => {
      setPresets(ps);
      const results = await Promise.allSettled(ps.map(p => api.questionData(p.id)));
      const loaded = results.map((r,i) => r.status==='fulfilled'
        ? { preset:ps[i], features:r.value.features.map(f=>({...f,arrPerWeek:f.weeks>0?Math.round((f.atRiskArr||0)/f.weeks):0})) }
        : null
      ).filter(Boolean);
      setAllData(loaded);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="d2-layout">
      <div className="d2-inner">
        {loading ? (
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'20px 0',color:'var(--text-3)'}}>
            <div className="spinner"/>Loading…
          </div>
        ) : (
          <>
            <CrossLensExplainer />
            <CrossLensTable allData={allData}/>
            {presets.map((p,i) => <QuestionPanel key={p.id} preset={p} index={i}/>)}
          </>
        )}
        <div style={{height:28}}/>
      </div>
    </div>
  );
}
