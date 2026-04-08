import { useState, useEffect, useMemo } from 'react';
import { api } from '../utils/api.js';

const PRIORITY_COLORS = { 'Must-Have':'var(--red)', 'Nice-to-Have':'var(--amber)', 'Wishlist':'var(--text-3)' };

export default function RawDataTab() {
  const [rows, setRows]       = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [segFilter, setSegFilter] = useState('all');
  const [priFilter, setPriFilter] = useState('all');
  const [sortCol, setSortCol]   = useState(null);
  const [sortDir, setSortDir]   = useState('asc');

  useEffect(() => {
    api.rawdata()
      .then(d => { setRows(d.rows); setColumns(d.columns); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let r = rows;
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(row =>
        (row.customer_name||'').toLowerCase().includes(q) ||
        (row.requested_feature||'').toLowerCase().includes(q)
      );
    }
    if (segFilter !== 'all') r = r.filter(row => row.segment === segFilter);
    if (priFilter !== 'all') r = r.filter(row => row.feature_priority === priFilter);
    if (sortCol) {
      r = [...r].sort((a,b) => {
        const av = a[sortCol]||'', bv = b[sortCol]||'';
        const an = parseFloat(av), bn = parseFloat(bv);
        if (!isNaN(an) && !isNaN(bn)) return sortDir==='asc'?an-bn:bn-an;
        return sortDir==='asc'?String(av).localeCompare(String(bv)):String(bv).localeCompare(String(av));
      });
    }
    return r;
  }, [rows, search, segFilter, priFilter, sortCol, sortDir]);

  const handleSort = (col) => {
    if (sortCol===col) setSortDir(d=>d==='asc'?'desc':'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  if (loading) return (
    <div style={{display:'flex',alignItems:'center',gap:10,padding:'32px',color:'var(--text-3)'}}>
      <div className="spinner" /> Loading raw data…
    </div>
  );

  return (
    <div className="raw-layout">
      <div className="raw-scroll">
        <div className="raw-inner">
          <div className="raw-filter-bar">
            <input
              className="raw-search"
              placeholder="Search customer or feature…"
              value={search}
              onChange={e=>setSearch(e.target.value)}
            />
            <select
              style={{padding:'6px 10px',background:'var(--bg-2)',border:'1px solid var(--border-mid)',borderRadius:'var(--radius)',color:'var(--text)',fontSize:'0.78rem'}}
              value={segFilter}
              onChange={e=>setSegFilter(e.target.value)}
            >
              <option value="all">All segments</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Mid-Market">Mid-Market</option>
              <option value="SMB">SMB</option>
            </select>
            <select
              style={{padding:'6px 10px',background:'var(--bg-2)',border:'1px solid var(--border-mid)',borderRadius:'var(--radius)',color:'var(--text)',fontSize:'0.78rem'}}
              value={priFilter}
              onChange={e=>setPriFilter(e.target.value)}
            >
              <option value="all">All priorities</option>
              <option value="Must-Have">Must-Have</option>
              <option value="Nice-to-Have">Nice-to-Have</option>
              <option value="Wishlist">Wishlist</option>
            </select>
            <span className="raw-count">{filtered.length} of {rows.length} rows</span>
          </div>

          <div style={{overflow:'auto',background:'var(--bg-2)',border:'1px solid var(--border-mid)',borderRadius:'var(--radius-lg)'}}>
            <table className="raw-table">
              <thead>
                <tr>
                  {columns.map(col => (
                    <th
                      key={col}
                      className={sortCol===col?'sorted':''}
                      onClick={()=>handleSort(col)}
                    >
                      {col.replace(/_/g,' ')}
                      {sortCol===col ? (sortDir==='asc'?' ↑':' ↓') : ' ↕'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 500).map((row, i) => (
                  <tr key={i}>
                    {columns.map(col => (
                      <td key={col} style={{
                        color: col==='feature_priority' ? PRIORITY_COLORS[row[col]]||'var(--text-2)'
                             : col==='churn_risk' && parseInt(row[col])>=7 ? 'var(--red)'
                             : col==='churn_risk' && parseInt(row[col])>=5 ? 'var(--amber)'
                             : 'var(--text-2)',
                        fontFamily: ['arr','churn_risk','engagement_score'].includes(col) ? 'var(--font-mono)' : 'inherit',
                        fontWeight: col==='feature_priority'&&row[col]==='Must-Have' ? 500 : 400,
                      }}>
                        {col==='arr' ? '$'+parseInt(row[col]||0).toLocaleString() : row[col]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length > 500 && (
              <div style={{padding:'10px 16px',fontSize:'0.75rem',color:'var(--text-3)',borderTop:'1px solid var(--border)'}}>
                Showing first 500 of {filtered.length} matching rows. Refine your search to see more.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
