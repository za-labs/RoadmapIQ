import { useState, useEffect, useRef } from 'react';
import { barClass, DIFF_COLORS } from '../utils/api.js';

// ── API helpers ───────────────────────────────────────────────────────────────
async function apiPost(url, body) {
  const r = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json()).error);
  return r.json();
}

// ── Preset definitions ────────────────────────────────────────────────────────
const PRESETS = [
  { id:'enterprise-arr-q1',   stmt:'I want to focus on features requested by enterprise customers at risk, renewing next quarter, weighted by ARR' },
  { id:'all-arr-half',        stmt:'I want to focus on features protecting all-customer ARR at risk over the next 6 months' },
  { id:'enterprise-musthave', stmt:'I want to focus on features enterprise customers say they genuinely need (must-have signal)' },
  { id:'urgency-weighted',    stmt:'I want to focus on features with the strongest urgency-weighted demand across all segments' },
  { id:'at-risk-logos',       stmt:'I want to focus on features affecting the most at-risk accounts regardless of their size' },
  { id:'fastest-wins',        stmt:'I want to focus on features that give the fastest return on build investment' },
];

// ── Scrollable Gantt ──────────────────────────────────────────────────────────
const ROW_H = 24, ROW_GAP = 3, WPX = 14; // pixels per week

function CustomGantt({ features }) {
  if (!features.length) return (
    <div style={{padding:'20px',color:'var(--text-3)',fontSize:'0.78rem'}}>No features selected.</div>
  );
  let cursor = 0;
  const bars = features.map(f => {
    const start = cursor;
    const end   = cursor + (f.weeks||1);
    cursor = end;
    return { ...f, start, end };
  });
  const totalWeeks = cursor;
  const totalPx    = Math.max(totalWeeks * WPX, 400);
  const chartH     = features.length * (ROW_H + ROW_GAP);

  // Quarter markers from Q3 2026
  const ticks = [];
  for (let q = 0; q <= Math.ceil(totalWeeks/13)+1; q++) {
    const w = q * 13;
    if (w > totalWeeks + 13) break;
    const d = new Date('2026-07-01');
    d.setMonth(d.getMonth() + q*3);
    ticks.push({ w, label:`${d.getFullYear()} Q${Math.floor(d.getMonth()/3)+1}` });
  }

  return (
    <div className="custom-gantt-scroll">
      <div className="custom-gantt-inner" style={{width:totalPx+120}}>
        {/* Grid lines */}
        {ticks.map(t => (
          <div key={t.label} style={{position:'absolute',left:t.w*WPX,top:0,bottom:20,width:1,background:'var(--border)',pointerEvents:'none'}}/>
        ))}
        {/* Bars */}
        <div style={{position:'relative',height:chartH}}>
          {bars.map((f,i) => {
            const left = f.start * WPX;
            const width = Math.max(f.weeks * WPX, 6);
            const top   = i * (ROW_H + ROW_GAP);
            const cls   = barClass(f.difficulty);
            const labelFits = width > 80;
            return (
              <div key={f.id||f.name||i} style={{position:'absolute',left,width,top,display:'flex',alignItems:'center'}}>
                <div className={`tl-bar ${cls}`} style={{width:'100%',height:ROW_H}} title={`${f.name} — ${f.weeks}w`}>
                  {labelFits ? f.name : ''}
                </div>
                {!labelFits && (
                  <div style={{position:'absolute',left:'calc(100% + 4px)',fontSize:'0.68rem',fontFamily:'var(--font-mono)',color:'var(--text-2)',whiteSpace:'nowrap',top:'50%',transform:'translateY(-50%)'}}>
                    {f.name}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* Axis */}
        <div style={{position:'relative',height:20,marginTop:4,borderTop:'1px solid var(--border)'}}>
          {ticks.map(t => (
            <div key={t.label} style={{position:'absolute',left:t.w*WPX,fontSize:'0.62rem',color:'var(--text-3)',fontFamily:'var(--font-mono)',paddingTop:3,paddingLeft:3,whiteSpace:'nowrap'}}>
              {t.label}
            </div>
          ))}
        </div>
        {/* Legend */}
        <div style={{display:'flex',gap:10,marginTop:8,flexWrap:'wrap'}}>
          {[['Easy','bar-easy'],['Moderate','bar-moderate'],['Hard','bar-hard']].map(([l,c])=>(
            <div key={l} style={{display:'flex',alignItems:'center',gap:4,fontSize:'0.65rem',color:'var(--text-3)'}}>
              <div className={c} style={{width:8,height:8,borderRadius:2}}/>{l}
            </div>
          ))}
          <span style={{fontSize:'0.65rem',color:'var(--text-3)',marginLeft:'auto',fontFamily:'var(--font-mono)'}}>
            {features.reduce((s,f)=>s+(f.weeks||0),0)}w total
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Draggable list ────────────────────────────────────────────────────────────
function DragList({ items, setItems }) {
  const dragIdx = useRef(null);
  const [overIdx, setOverIdx] = useState(null);

  const onDragStart = (i) => { dragIdx.current = i; };
  const onDragOver  = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const onDrop      = (i) => {
    if (dragIdx.current === null || dragIdx.current === i) { setOverIdx(null); return; }
    const next = [...items];
    const [moved] = next.splice(dragIdx.current, 1);
    next.splice(i, 0, moved);
    setItems(next);
    dragIdx.current = null;
    setOverIdx(null);
  };
  const onDragEnd = () => { dragIdx.current = null; setOverIdx(null); };

  const totalWeeks = items.reduce((s,f)=>s+(f.weeks||0),0);
  const maxReasonable = 52;
  const fillPct = Math.min(totalWeeks / maxReasonable * 100, 100);
  const overCapacity = totalWeeks > maxReasonable;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%'}}>
      <div className="drag-list" style={{flex:1,overflowY:'auto'}}>
        {items.map((f,i) => (
          <div
            key={f.id||f.name}
            className={`drag-item ${overIdx===i?'drag-over':''}`}
            draggable
            onDragStart={()=>onDragStart(i)}
            onDragOver={e=>onDragOver(e,i)}
            onDrop={()=>onDrop(i)}
            onDragEnd={onDragEnd}
          >
            <span className="drag-handle">⠿</span>
            <span className="drag-rank">{i+1}</span>
            <div className="drag-diff" style={{background:DIFF_COLORS[f.difficulty]||'rgba(150,150,150,0.5)'}}/>
            <span className="drag-name">{f.name}</span>
            <span className="drag-weeks">{f.weeks}w</span>
          </div>
        ))}
      </div>
      <div className="capacity-bar-wrap">
        <div className="capacity-bar-label">{totalWeeks}w total · drag to reorder</div>
        <div className="capacity-bar-track">
          <div className="capacity-bar-fill" style={{width:`${fillPct}%`,background:overCapacity?'var(--red)':'var(--accent)'}}/>
        </div>
      </div>
    </div>
  );
}

// ── Analysis panel ────────────────────────────────────────────────────────────
function AnalysisPanel({ features, presetId, presetLabel, isCustom }) {
  const [output, setOutput]   = useState(null);
  const [loading, setLoading] = useState(false);

  const analyse = async () => {
    setLoading(true); setOutput(null);
    try {
      const res = await apiPost('/api/analyse-custom', {
        features: features.map(f => ({ name:f.name, weeks:f.weeks })),
        presetId, presetLabel, isCustom,
      });
      setOutput(res.analysis);
    } catch(e) { setOutput(`Error: ${e.message}`); }
    finally { setLoading(false); }
  };

  return (
    <>
      <button className="analyse-btn" onClick={analyse} disabled={loading||!features.length}>
        {loading ? <><div className="spinner" style={{width:14,height:14,borderWidth:1.5}}/>Analysing…</> : '✦ Analyse this plan'}
      </button>
      {output && (
        <div className="analyse-output fade-up">
          {output.split('\n\n').filter(Boolean).map((p,i) => <p key={i}>{p}</p>)}
        </div>
      )}
    </>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function CustomTab() {
  const [activePreset, setActivePreset]   = useState(null);
  const [presetFeatures, setPresetFeatures] = useState([]);
  const [presetLoading, setPresetLoading] = useState(false);

  // Custom drag list — starts with all features in default order
  const [allFeatures, setAllFeatures] = useState([]);
  useEffect(() => {
    fetch('/api/questions')
      .then(r=>r.json())
      .catch(()=>[]);
    // Load all features for drag list
    fetch('/api/roadmap', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'revenue',segments:null,horizon:'year',atRiskOnly:true})})
      .then(r=>r.json())
      .then(d => {
        // Use the sorted list from roadmap as initial order
        const feats = d.sorted || [];
        setAllFeatures(feats.map(f => ({ id:f.id, name:f.feature, weeks:f.weeks, difficulty:f.difficulty })));
      })
      .catch(()=>{});
  }, []);

  const selectPreset = async (preset) => {
    if (activePreset === preset.id) { setActivePreset(null); setPresetFeatures([]); return; }
    setActivePreset(preset.id);
    setPresetLoading(true);
    try {
      const res = await apiPost('/api/custom-preset', { presetId: preset.id });
      setPresetFeatures(res.features.map(f => ({ id:f.id, name:f.feature, weeks:f.weeks, difficulty:f.difficulty })));
    } catch {}
    finally { setPresetLoading(false); }
  };

  const activePresetDef = PRESETS.find(p => p.id === activePreset);

  return (
    <div className="custom-layout">
      <div className="custom-inner">

        {/* Section 1: Preset cards */}
        <div className="custom-section-title">Select a focus — or build your own below</div>
        <div className="preset-grid">
          {PRESETS.map((p,i) => (
            <div
              key={p.id}
              className={`preset-card ${activePreset===p.id?'active':''}`}
              onClick={()=>selectPreset(p)}
            >
              <div className="num">0{i+1}</div>
              <div className="stmt">{p.stmt}</div>
            </div>
          ))}
        </div>

        {/* Preset Gantt */}
        {activePreset && (
          <div className="builder-panel" style={{marginBottom:32}}>
            <div className="builder-panel-header">
              <h3>Preset plan · {activePresetDef?.stmt?.slice(0,60)}…</h3>
              {presetLoading && <div className="spinner" style={{width:12,height:12,borderWidth:1.5}}/>}
            </div>
            <div className="builder-panel-body">
              <CustomGantt features={presetFeatures}/>
            </div>
            <AnalysisPanel
              features={presetFeatures}
              presetId={activePreset}
              presetLabel={activePresetDef?.stmt}
              isCustom={false}
            />
          </div>
        )}

        {/* Section 2: Custom drag */}
        <div className="custom-section-title">Build your own plan — drag to reorder</div>
        <div className="custom-builder">
          {/* Left: drag list */}
          <div className="builder-panel" style={{minHeight:520}}>
            <div className="builder-panel-header">
              <h3>Feature order</h3>
              <span style={{fontSize:'0.68rem',color:'var(--text-3)'}}>drag to reprioritise</span>
            </div>
            <div className="builder-panel-body" style={{overflow:'hidden'}}>
              {allFeatures.length > 0
                ? <DragList items={allFeatures} setItems={setAllFeatures}/>
                : <div style={{padding:'20px',color:'var(--text-3)',fontSize:'0.78rem'}}>Loading features…</div>
              }
            </div>
          </div>

          {/* Right: live Gantt */}
          <div className="builder-panel" style={{minHeight:520}}>
            <div className="builder-panel-header">
              <h3>Your custom roadmap · Q3 2026 →</h3>
              <span style={{fontSize:'0.68rem',color:'var(--text-3)'}}>updates as you drag</span>
            </div>
            <div className="builder-panel-body">
              <CustomGantt features={allFeatures}/>
            </div>
            <AnalysisPanel
              features={allFeatures}
              isCustom={true}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
