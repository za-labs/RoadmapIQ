import { fmtArr } from '../utils/api.js';

export default function CoverageHero({ coverage, atRiskOnly }) {
  if (!coverage) return null;
  const { primaryArr, primaryLogos, mustHave } = coverage;
  const scopeNote = atRiskOnly ? 'churn ≥ 5' : 'all customers';

  return (
    <div className="coverage-hero">
      <div className="coverage-cell">
        <div className="cov-question">How much revenue does your plan cover?</div>
        <div className="cov-big">{primaryArr.pctOfCohort}<span>%</span></div>
        <div className="cov-sub">of cohort · {primaryArr.pctOfPortfolio}% of total portfolio</div>
        <div className="cov-note">{fmtArr(primaryArr.covered)} of {fmtArr(primaryArr.total)} · {scopeNote}</div>
      </div>

      <div className="coverage-cell">
        <div className="cov-question">How many accounts does your plan cover?</div>
        <div className="cov-big">{primaryLogos.pctOfCohort}<span>%</span></div>
        <div className="cov-sub">{primaryLogos.covered} of {primaryLogos.total} accounts</div>
        <div className="cov-note">{scopeNote} · renewing in horizon</div>
      </div>

      <div className="coverage-cell">
        <div className="cov-question">Does it address what customers actually need?</div>
        <div className="cov-big">{mustHave.pctOfCohort}<span>%</span></div>
        <div className="cov-sub">{mustHave.covered} of {mustHave.total} must-have requests covered</div>
        <div className="cov-note">Counts features customers marked as Must-Have — not weighted by ARR</div>
      </div>
    </div>
  );
}
