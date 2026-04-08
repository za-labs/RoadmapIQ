import { MODE_LABELS, HORIZON_LABELS } from '../utils/api.js';

const SEGMENTS = ['Enterprise','Mid-Market','SMB'];
const SEG_COLORS = { Enterprise:'var(--seg-ent)', 'Mid-Market':'var(--seg-mid)', SMB:'var(--seg-smb)' };

const MODE_EXPLAIN = {
  revenue: 'Ranks features by ARR from at-risk customers renewing in the horizon. One $500K account outweighs fifty $10K ones. Use this when protecting revenue is the priority.',
  logos:   'Ranks features by number of distinct at-risk accounts renewing in the horizon. Every customer counts equally regardless of size. Use this when retaining relationships matters more than ARR.',
  pain:    'Ranks features by how many customers marked them Must-Have, regardless of churn or ARR. Use this to find genuine product gaps — what customers say they actually need.',
};

const HORIZON_EXPLAIN = {
  quarter: 'Scores customers renewing Jul–Sep 2026 · 13-week build window starting Q3 2026',
  half:    'Scores customers renewing Jul–Dec 2026 · 26-week build window starting Q3 2026',
  year:    'Scores customers renewing Jul 2026–Jun 2027 · 52-week build window starting Q3 2026',
};

function fmtM(n) {
  if (!n) return '—';
  if (n >= 1e6) return '$'+(n/1e6).toFixed(1)+'M';
  if (n >= 1e3) return '$'+Math.round(n/1e3)+'K';
  return '$'+Math.round(n);
}

export default function DecisionBar({ state, onChange, loading, stats }) {
  const { mode, segments, horizon, atRiskOnly } = state;
  const allSegs = SEGMENTS.every(s => segments.includes(s));

  const toggleSeg = (seg) => {
    if (allSegs) { onChange({ segments: [seg] }); return; }
    const next = segments.includes(seg) ? segments.filter(s => s !== seg) : [...segments, seg];
    if (next.length === 0) return;
    if (next.length === 3) { onChange({ segments: [...SEGMENTS] }); return; }
    onChange({ segments: next });
  };

  const segContext = () => {
    const label = allSegs ? 'all segments' : segments.join(' + ');
    if (!stats?.totalArr) return label;
    const pct = stats.grandArr ? Math.round(stats.totalArr / stats.grandArr * 100) : null;
    const scopeNote = atRiskOnly ? ' · at-risk only' : '';
    return `${label}${scopeNote} · ${fmtM(stats.totalArr)} ARR in horizon${pct !== null ? ` (${pct}% of total portfolio)` : ''}`;
  };

  return (
    <div className="decision-bar">
      <div style={{display:'flex',alignItems:'flex-start',gap:0,maxWidth:1280,width:'100%'}}>

        {/* Optimise for */}
        <div className="db-group" style={{flex:3,minWidth:0}}>
          <div className="db-label">Optimise for</div>
          <div className="db-options">
            {Object.entries(MODE_LABELS).map(([k,l]) => (
              <button key={k} className={`db-opt ${mode===k?'active':''}`} onClick={()=>onChange({mode:k})}>{l}</button>
            ))}
          </div>
          <div className="db-explain">{MODE_EXPLAIN[mode]}</div>
        </div>

        <div className="db-sep"/>

        {/* Customer scope */}
        <div className="db-group" style={{flex:2,minWidth:0,paddingLeft:16}}>
          <div className="db-label">Customer scope</div>
          <div className="db-options">
            <button className={`db-opt ${atRiskOnly?'active':''}`}  onClick={()=>onChange({atRiskOnly:true})}>At-risk only</button>
            <button className={`db-opt ${!atRiskOnly?'active':''}`} onClick={()=>onChange({atRiskOnly:false})}>All customers</button>
          </div>
          <div className="db-explain">
            {atRiskOnly
              ? 'Only customers with churn score ≥ 5 feed the scoring and coverage metrics.'
              : 'All customers in the horizon feed the scoring. At-risk breakdown still shown in metrics.'}
          </div>
        </div>

        <div className="db-sep"/>

        {/* Segments */}
        <div className="db-group" style={{flex:2,minWidth:0,paddingLeft:16}}>
          <div className="db-label">Segments</div>
          <div className="db-options">
            <button className={`db-opt ${allSegs?'active':''}`} onClick={()=>onChange({segments:[...SEGMENTS]})}>All</button>
            {SEGMENTS.map(s => (
              <button key={s}
                className={`db-opt ${segments.includes(s)&&!allSegs?'active':''}`}
                style={segments.includes(s)&&!allSegs?{background:`${SEG_COLORS[s]}22`,borderColor:SEG_COLORS[s],color:SEG_COLORS[s]}:{}}
                onClick={()=>toggleSeg(s)}
              >
                <span style={{display:'inline-block',width:6,height:6,borderRadius:'50%',marginRight:4,background:segments.includes(s)?SEG_COLORS[s]:'var(--border-mid)',flexShrink:0}}/>
                {s}
              </button>
            ))}
          </div>
          <div className="db-explain">{segContext()}</div>
        </div>

        <div className="db-sep"/>

        {/* Time horizon */}
        <div className="db-group" style={{flex:2,minWidth:0,paddingLeft:16}}>
          <div className="db-label">Time horizon</div>
          <div className="db-options">
            {Object.entries(HORIZON_LABELS).map(([k,l]) => (
              <button key={k} className={`db-opt ${horizon===k?'active':''}`} onClick={()=>onChange({horizon:k})}>{l}</button>
            ))}
          </div>
          <div className="db-explain">{HORIZON_EXPLAIN[horizon]}</div>
        </div>

        {loading && <div className="spinner" style={{alignSelf:'center',marginLeft:16,flexShrink:0}}/>}

      </div>
    </div>
  );
}
