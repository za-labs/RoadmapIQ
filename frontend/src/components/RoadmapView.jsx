import { useState, useEffect, useRef } from 'react';
import { api, HORIZON_LABELS, HORIZON_WEEKS } from '../utils/api.js';
import DecisionBar from './DecisionBar.jsx';
import CoverageHero from './CoverageHero.jsx';
import Timeline from './Timeline.jsx';

const DEFAULT = { mode:'revenue', segments:['Enterprise','Mid-Market','SMB'], horizon:'quarter', atRiskOnly:true };

const MODE_SHORT = {
  revenue: (ar) => ar ? 'revenue protection · at-risk customers' : 'revenue protection · all customers',
  logos:   (ar) => ar ? 'logo protection · at-risk customers'    : 'logo protection · all customers',
  pain:    ()   => 'customer pain · must-have requests',
};

export default function RoadmapView() {
  const [state, setState]             = useState(DEFAULT);
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);
  const [refreshKey, setRefreshKey]   = useState(0);
  const [summary, setSummary]         = useState(null);
  const [summarising, setSummarising] = useState(false);

  const stateKey = JSON.stringify(state);

  // FIX: include stateKey in the dependency array so the effect only fires
  // when the filter state actually changes, not on every render.
  // Previously had no dependency array, causing an infinite loop:
  // setLoading → re-render → effect fires → setLoading → …
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api.roadmap(state).then(d => {
      if (cancelled) return;
      setData(d);
      setRefreshKey(k => k + 1);
      setLoading(false);
    }).catch(e => {
      if (cancelled) return;
      setError(e.message || 'Unknown error');
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [stateKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (patch) => setState(s => ({ ...s, ...patch }));

  const handleSummarise = async () => {
    setSummarising(true); setSummary(null);
    try {
      const r = await api.summarise(state);
      setSummary(r.summary);
    } catch(e) { setSummary(`Error: ${e.message}`); }
    finally { setSummarising(false); }
  };

  const horizonWeeks = HORIZON_WEEKS[state.horizon] || 13;
  const modeShort = MODE_SHORT[state.mode]?.(state.atRiskOnly) || state.mode;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%',overflow:'hidden'}}>
      <DecisionBar
        state={state}
        onChange={update}
        loading={loading}
        stats={data?.portfolioStats}
      />

      {error && (
        <div style={{padding:'12px 24px',background:'rgba(200,30,30,0.08)',color:'var(--red)',fontSize:'0.78rem',borderBottom:'1px solid var(--border)'}}>
          {error}
        </div>
      )}

      {data && (
        <CoverageHero
          coverage={data.coverage}
          portfolioStats={data.portfolioStats}
          mode={data.mode}
          atRiskOnly={data.atRiskOnly}
          key={refreshKey}
        />
      )}

      {data && (
        <div className="gantt-summary">
          {modeShort} · {data.timeline.usedWeeks}w planned of {data.timeline.horizonWeeks}w horizon
          {data.timeline.remainingWeeks > 0 && ` · ${data.timeline.remainingWeeks}w remaining`}
        </div>
      )}

      <div style={{flex:1,overflowY:'auto'}}>
        {data && (
          <Timeline
            inside={data.timeline.inside}
            outside={data.timeline.outside}
            horizonWeeks={data.timeline.horizonWeeks}
            usedWeeks={data.timeline.usedWeeks}
            key={refreshKey}
          />
        )}

        {!data && !loading && !error && (
          <div style={{padding:'40px 24px',color:'var(--text-3)',fontSize:'0.82rem',textAlign:'center'}}>
            Loading roadmap…
          </div>
        )}

        {loading && !data && (
          <div style={{padding:'40px 24px',display:'flex',justifyContent:'center'}}>
            <div className="spinner"/>
          </div>
        )}

        {data && (
          <div className="summarise-wrap">
            <button
              className="summarise-btn"
              onClick={handleSummarise}
              disabled={summarising}
            >
              {summarising
                ? <><div className="spinner" style={{width:14,height:14,borderWidth:1.5}}/>Generating summary…</>
                : '✦ Summarise this plan'}
            </button>
            {summary && (
              <div className="summary-output fade-up">
                {summary.split('\n\n').filter(Boolean).map((p,i) => <p key={i}>{p}</p>)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
