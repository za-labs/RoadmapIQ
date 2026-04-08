import { useState, useEffect } from 'react';
import Nav from './components/Nav.jsx';
import Dashboard2 from './components/Dashboard2.jsx';
import RawDataTab from './components/RawDataTab.jsx';
import AnalysisTab from './components/AnalysisTab.jsx';
import HowToUseTab from './components/HowToUseTab.jsx';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('pipeline-theme') || 'theme-a');
  const [tab, setTab]     = useState('analysis');

  useEffect(() => { document.body.className = theme; }, [theme]);

  const switchTheme = () => {
    const n = theme === 'theme-a' ? 'theme-e' : 'theme-a';
    setTheme(n); localStorage.setItem('pipeline-theme', n);
  };

  return (
    <>
      <Nav theme={theme} switchTheme={switchTheme} tab={tab} setTab={setTab} showTabs/>
      <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
        {tab === 'howtouse'  && <HowToUseTab/>}
        {tab === 'analysis'  && <AnalysisTab/>}
        {tab === 'crosslens' && <Dashboard2/>}
        {tab === 'raw'       && <RawDataTab/>}
      </div>
    </>
  );
}
