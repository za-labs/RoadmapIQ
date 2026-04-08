import { useMemo } from 'react';
const ROW_H=17, ROW_GAP=3, QUARTERS=4;
const START = new Date('2026-07-01');
const BAR_COLOR = 'rgba(26,86,219,0.65)';

export default function MiniGantt({ features }) {
  const totalWeeks = QUARTERS * 13;
  const rows = useMemo(() => {
    let cursor = new Date(START);
    return features.filter(f => (f.weeks??0) > 0).slice(0,10).map(f => {
      const s = new Date(cursor), e = new Date(cursor);
      e.setDate(e.getDate() + (f.weeks||1)*7);
      cursor = new Date(e);
      return { ...f, start:s, end:e };
    });
  }, [features]);

  const ticks = useMemo(() => {
    const res = [], d = new Date(START);
    let prev = '';
    for (let q=0; q<=QUARTERS; q++) {
      const t = new Date(d); t.setMonth(t.getMonth()+q*3);
      const l = `Q${Math.floor(t.getMonth()/3)+1}'${String(t.getFullYear()).slice(2)}`;
      if (l !== prev) { res.push({ pct:q/QUARTERS*100, label:l }); prev=l; }
    }
    return res;
  }, []);

  const chartH = rows.length * (ROW_H + ROW_GAP);
  if (!rows.length) return <div style={{color:'var(--text-3)',fontSize:'0.7rem'}}>No build weeks.</div>;

  return (
    <div style={{width:'100%'}}>
      <div style={{position:'relative',width:'100%'}}>
        {ticks.map(t => (
          <div key={t.label} style={{position:'absolute',left:`${t.pct}%`,top:0,bottom:20,borderLeft:'1px solid var(--border)',pointerEvents:'none'}}/>
        ))}
        <div style={{position:'relative',height:chartH}}>
          {rows.map((f,i) => {
            const sw = Math.max(0,(f.start-START)/(1000*60*60*24*7));
            const ew = Math.min(totalWeeks,(f.end-START)/(1000*60*60*24*7));
            const lp = sw/totalWeeks*100, wp = Math.max((ew-sw)/totalWeeks*100, 0.5);
            return (
              <div key={f.id||f.feature} style={{position:'absolute',left:`${lp}%`,width:`${wp}%`,top:i*(ROW_H+ROW_GAP),display:'flex',alignItems:'center'}}>
                <div style={{width:'100%',height:ROW_H,borderRadius:2,background:BAR_COLOR,display:'flex',alignItems:'center',padding:'0 4px',fontSize:'0.6rem',color:'rgba(255,255,255,0.9)',overflow:'hidden',whiteSpace:'nowrap'}} title={f.feature}>
                  {wp>12?f.feature:''}
                </div>
                {wp<=12&&<div style={{position:'absolute',left:'calc(100% + 3px)',fontSize:'0.58rem',color:'var(--text-3)',whiteSpace:'nowrap',fontFamily:'var(--font-mono)',top:'50%',transform:'translateY(-50%)'}}>{f.feature}</div>}
              </div>
            );
          })}
        </div>
        <div style={{display:'flex',position:'relative',height:16,marginTop:2,borderTop:'1px solid var(--border)',paddingTop:2}}>
          {ticks.map(t => (
            <div key={t.label} style={{position:'absolute',left:`${t.pct}%`,fontSize:'0.58rem',color:'var(--text-3)',fontFamily:'var(--font-mono)',paddingLeft:2,whiteSpace:'nowrap'}}>{t.label}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
