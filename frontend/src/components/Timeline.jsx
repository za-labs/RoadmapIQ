import { useRef, useEffect, useMemo } from 'react';
import { HORIZON_WEEKS } from '../utils/api.js';

const ROW_H = 26, ROW_GAP = 3, TOTAL_QUARTERS = 6, LABEL_THRESHOLD = 8;
const START_DATE = new Date('2026-07-01');
const BAR_COLOR = 'rgba(26,86,219,0.65)';

function quarterLabel(qOffset) {
  const d = new Date(START_DATE);
  d.setMonth(d.getMonth() + qOffset * 3);
  return `${d.getFullYear()} Q${Math.floor(d.getMonth()/3)+1}`;
}

export default function Timeline({ timeline, horizon, refreshKey }) {
  const ref = useRef();
  const horizonWeeks = HORIZON_WEEKS[horizon] || 13;
  const totalWeeks = TOTAL_QUARTERS * 13;

  useEffect(() => {
    if (ref.current) {
      ref.current.classList.remove('refreshing');
      void ref.current.offsetWidth;
      ref.current.classList.add('refreshing');
    }
  }, [refreshKey]);

  const ticks = useMemo(() => {
    const res = [];
    for (let q = 0; q <= TOTAL_QUARTERS; q++) res.push({ pct: q/TOTAL_QUARTERS*100, label: quarterLabel(q) });
    return res;
  }, []);

  const { inside = [], outside = [] } = timeline || {};
  const horizonPct = horizonWeeks / totalWeeks * 100;
  const chartH = Math.max(inside.length * (ROW_H + ROW_GAP), 32);

  return (
    <div className="timeline-wrap" ref={ref}>
      <div style={{position:'relative',width:'100%'}}>
        {ticks.map(t => (
          <div key={t.label} className="tl-gridline" style={{left:`${t.pct}%`, top:0, height:chartH+28}}/>
        ))}
        <div className="tl-horizon-line" style={{left:`${horizonPct}%`, height:chartH}}/>

        <div style={{position:'relative', height:chartH}}>
          {inside.map((f, i) => {
            const lp = f.startWeek / totalWeeks * 100;
            const wp = Math.max((f.endWeek - f.startWeek) / totalWeeks * 100, 0.3);
            const top = i * (ROW_H + ROW_GAP);
            const labelFits = wp > LABEL_THRESHOLD;
            return (
              <div key={f.id||f.feature} style={{position:'absolute', top, left:`${lp}%`, width:`${wp}%`, display:'flex', alignItems:'center'}}>
                <div
                  className="tl-bar"
                  style={{width:'100%', background:BAR_COLOR}}
                  title={`${f.feature} — ${f.weeks}w`}
                >
                  {labelFits ? f.feature : ''}
                </div>
                {!labelFits && (
                  <div className="tl-bar-label-out" style={{left:'calc(100% + 4px)'}}>{f.feature}</div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{position:'relative', height:22, marginTop:4, borderTop:'1px solid var(--border)'}}>
          {ticks.map(t => (
            <div key={t.label} className="tl-tick" style={{left:`${t.pct}%`}}>{t.label}</div>
          ))}
        </div>
      </div>

      {outside.filter(f => f.placement==='outside').length > 0 && (
        <div style={{marginTop:12}}>
          <div className="tl-backlog-label">Not in this horizon</div>
          <div style={{display:'flex', flexWrap:'wrap', gap:5, marginTop:5}}>
            {outside.filter(f => f.placement==='outside').map(f => (
              <div
                key={f.feature}
                className="tl-bar"
                style={{position:'relative', opacity:0.35, height:22, flexShrink:0, maxWidth:200, width:'auto', cursor:'default', background:BAR_COLOR}}
                title={`${f.feature} — ${f.weeks}w`}
              >
                {f.feature}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
