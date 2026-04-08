import { useEffect } from 'react';
export default function HelpDrawer({ onClose }) {
  useEffect(() => { const h = e => { if (e.key==='Escape') onClose(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  const sections = [
    { title: 'The three modes', entries: [
      { term: 'Revenue protection', def: 'Ranks features by ARR from customers with churn ≥ 5 who are renewing in the selected horizon. One large at-risk account outweighs many small ones.' },
      { term: 'Logo protection',    def: 'Ranks features by number of at-risk accounts (churn ≥ 5) renewing in the horizon. Every customer counts equally regardless of size.' },
      { term: 'Customer pain',      def: 'Ranks features by how many customers marked them as Must-Have, regardless of churn score or ARR. Surfaces genuine product blockers.' },
    ]},
    { title: 'The three metrics', entries: [
      { term: 'Revenue coverage %', def: 'What % of ARR from customers renewing in your horizon is addressed by features in your build plan. Two figures: % of the selected cohort, and % of total portfolio ARR.' },
      { term: 'At-risk accounts %', def: 'What % of accounts with churn ≥ 5 renewing in your horizon have at least one of their requests in the build plan. At-risk is defined as churn score ≥ 5.' },
      { term: 'Urgency-weighted demand %', def: 'Each customer\'s ARR is multiplied by their request priority (Must-Have ×1.0, Nice-to-Have ×0.5, Wishlist ×0.1) before computing coverage. A high score means you\'re building what customers said they genuinely need — not just what large accounts casually mentioned.' },
    ]},
    { title: 'The time horizon', entries: [
      { term: 'Next quarter',    def: 'Scores customers renewing Jul–Sep 2026. Plans a 13-week build window starting Q3 2026.' },
      { term: 'Next 6 months',   def: 'Scores customers renewing Jul–Dec 2026. Plans a 26-week build window.' },
      { term: 'Next 12 months',  def: 'Scores customers renewing Jul 2026–Jun 2027. Plans a 52-week build window.' },
    ]},
    { title: 'The Gantt', entries: [
      { term: 'Build sequence',  def: 'Features are slotted in priority order until the horizon fills. One sequential engineering team assumed.' },
      { term: 'Smart fill',      def: 'If weeks remain after the top-ranked features are placed, the highest-impact feature that fits the remaining capacity is slotted in automatically.' },
      { term: 'Not in horizon',  def: 'Features ranked but too large to fit are shown as greyed chips below the timeline. They are next in line when capacity opens.' },
    ]},
    { title: 'Summarise this plan', entries: [
      { term: 'What it does', def: 'Sends your current filter state, coverage numbers, and top at-risk accounts to Claude and returns a 2-3 paragraph plain-English summary suitable for sharing with a CEO or in a planning meeting.' },
    ]},
  ];
  return (
    <>
      <div className="help-backdrop" onClick={onClose}/>
      <div className="help-drawer">
        <div className="help-drawer-header">
          <h2>How this works</h2>
          <button style={{fontSize:'0.85rem',color:'var(--text-3)',padding:'2px 6px'}} onClick={onClose}>✕</button>
        </div>
        <div className="help-drawer-body">
          {sections.map(s => (
            <div key={s.title} className="help-section">
              <h3>{s.title}</h3>
              {s.entries.map(e => (
                <div key={e.term} className="help-entry">
                  <div className="term">{e.term}</div>
                  <div className="def">{e.def}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
