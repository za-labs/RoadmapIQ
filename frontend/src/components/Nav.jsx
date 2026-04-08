export default function Nav({ theme, switchTheme, tab, setTab, showTabs }) {
  return (
    <nav className="app-nav">
      <div className="nav-top-row">
        <div className="nav-left">
          <div className="wordmark">Roadmap<span>IQ</span></div>
          <div className="built-by-line">
            Built by <a className="built-by-link" href="https://mizab.io" target="_blank" rel="noopener noreferrer">mizab.io</a>
          </div>
        </div>
        <div className="nav-center">
          <p className="nav-tagline">Stop guessing what to build. RoadmapIQ turns your customer data into a ranked feature roadmap, built around your priorities.</p>
          {showTabs && (
            <div className="nav-tabs">
              <button className={`nav-tab ${tab==='analysis' ?'active':''}`} onClick={()=>setTab('analysis')}>Analysis</button>
              <button className={`nav-tab ${tab==='crosslens'?'active':''}`} onClick={()=>setTab('crosslens')}>Cross-lens</button>
              <button className={`nav-tab ${tab==='howtouse' ?'active':''}`} onClick={()=>setTab('howtouse')}>How to</button>
              <button className={`nav-tab ${tab==='raw'      ?'active':''}`} onClick={()=>setTab('raw')}>Raw Data</button>
            </div>
          )}
        </div>
        <div className="nav-right">
          <button className="nav-btn" onClick={()=>window.print()}>⎙ PDF</button>
          <button className="nav-btn" onClick={switchTheme}>{theme==='theme-a'?'◑ dark':'◐ light'}</button>
        </div>
      </div>
    </nav>
  );
}
