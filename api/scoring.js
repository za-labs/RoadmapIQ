// scoring.js — Pure math scoring engine. No AI.

const PRIORITY_WEIGHTS = { 'Must-Have': 1.0, 'Nice-to-Have': 0.5, 'Wishlist': 0.1 };
export const CHURN_AT_RISK = 5;

// FIX: REFERENCE_DATE drives all "renewing in the horizon" logic.
// It is intentionally pinned rather than derived from new Date() so that
// the mock dataset (which has renewal dates in 2026–2027) always produces
// meaningful results regardless of when the app is actually run.
// Change this if you replace the dataset with real customer data.
export const REFERENCE_DATE = new Date('2026-07-01');

export const HORIZON_CONFIG = {
  quarter: { label:'Next quarter',   weeks:13, months:3  },
  half:    { label:'Next 6 months',  weeks:26, months:6  },
  year:    { label:'Next 12 months', weeks:52, months:12 },
};

function getHorizonEnd(horizon) {
  const end = new Date(REFERENCE_DATE);
  end.setMonth(end.getMonth() + (HORIZON_CONFIG[horizon]?.months || 3));
  return end;
}

function inHorizon(dateStr, end) {
  const d = new Date(dateStr);
  return d >= REFERENCE_DATE && d <= end;
}

// ─── Core aggregation ─────────────────────────────────────────────────────────
export function aggregateFeatures(rows, {
  segments = null,
  horizon = 'quarter',
  atRiskOnly = false,
} = {}) {
  let filtered = rows;

  if (segments && segments.length > 0 && segments.length < 3) {
    filtered = filtered.filter(r => segments.includes(r.segment));
  }

  const horizonEnd = getHorizonEnd(horizon);
  filtered = filtered.filter(r => inHorizon(r.renewal_date, horizonEnd));

  if (atRiskOnly) {
    filtered = filtered.filter(r => parseFloat(r.churn_risk) >= CHURN_AT_RISK);
  }

  const featureMap = {};
  for (const row of filtered) {
    const feat = row.requested_feature;
    if (!feat) continue;
    if (!featureMap[feat]) {
      featureMap[feat] = {
        feature: feat,
        arr: 0, atRiskArr: 0,
        logos: 0,
        atRiskLogosSet: new Set(),   // kept internally; stripped before return
        urgencyWeightedArr: 0,
        mustHaveCount: 0, niceToHaveCount: 0, wishlistCount: 0,
        arrBySegment: { SMB: 0, 'Mid-Market': 0, Enterprise: 0 },
        customers: [],
      };
    }
    const f = featureMap[feat];
    const arr      = parseFloat(row.arr) || 0;
    const churn    = parseFloat(row.churn_risk) || 0;
    const priority = row.feature_priority || 'Wishlist';
    const pw       = PRIORITY_WEIGHTS[priority] ?? 0.1;
    const seg      = row.segment || 'SMB';

    f.arr += arr;
    if (churn >= CHURN_AT_RISK) {
      f.atRiskArr += arr;
      f.atRiskLogosSet.add(row.customer_name);
    }
    f.logos++;
    f.urgencyWeightedArr += arr * pw;
    if (priority === 'Must-Have')       f.mustHaveCount++;
    else if (priority === 'Nice-to-Have') f.niceToHaveCount++;
    else                                f.wishlistCount++;
    f.arrBySegment[seg] = (f.arrBySegment[seg] || 0) + arr;
    f.customers.push({ name: row.customer_name, arr, churn, segment: seg, priority, renewal_date: row.renewal_date });
  }

  // Convert internal Set to a plain count; drop the Set itself
  return Object.values(featureMap).map(({ atRiskLogosSet, ...f }) => ({
    ...f,
    atRiskLogosCount: atRiskLogosSet.size,
  }));
}

// ─── Portfolio stats ──────────────────────────────────────────────────────────
export function computePortfolioStats(rows, { segments = null, horizon = 'quarter', atRiskOnly = false } = {}) {
  let filtered = rows;
  if (segments && segments.length > 0 && segments.length < 3) {
    filtered = filtered.filter(r => segments.includes(r.segment));
  }
  const horizonEnd = getHorizonEnd(horizon);
  filtered = filtered.filter(r => inHorizon(r.renewal_date, horizonEnd));
  if (atRiskOnly) filtered = filtered.filter(r => parseFloat(r.churn_risk) >= CHURN_AT_RISK);

  const seen = new Set();
  let totalArr = 0, atRiskArr = 0, totalLogos = 0, atRiskLogos = 0;
  for (const row of filtered) {
    if (seen.has(row.customer_name)) continue;
    seen.add(row.customer_name);
    const arr   = parseFloat(row.arr) || 0;
    const churn = parseFloat(row.churn_risk) || 0;
    totalArr += arr;
    totalLogos++;
    if (churn >= CHURN_AT_RISK) { atRiskArr += arr; atRiskLogos++; }
  }

  let totalMustHave = 0;
  for (const row of filtered) {
    if (row.feature_priority === 'Must-Have') totalMustHave++;
  }

  const allSeen = new Set();
  let grandArr = 0;
  for (const row of rows) {
    if (allSeen.has(row.customer_name)) continue;
    allSeen.add(row.customer_name);
    grandArr += parseFloat(row.arr) || 0;
  }

  return {
    totalArr:     Math.round(totalArr),
    atRiskArr:    Math.round(atRiskArr),
    totalLogos,
    atRiskLogos,
    totalMustHave,
    grandArr:     Math.round(grandArr),
  };
}

// ─── Merge with feature metadata ──────────────────────────────────────────────
export function mergeWithMetadata(aggregated, featureMetadata) {
  const metaMap = Object.fromEntries(featureMetadata.map(f => [f.name, f]));
  return aggregated.map(f => {
    const meta = metaMap[f.feature] || {};
    return { id: meta.id || f.feature, feature: f.feature, difficulty: meta.difficulty || 'Unknown', weeks: meta.weeks ?? null, ...f };
  });
}

// ─── Sort by mode ──────────────────────────────────────────────────────────────
export function sortByMode(features, mode, atRiskOnly) {
  return [...features].sort((a, b) => {
    if (mode === 'revenue') {
      const aVal = atRiskOnly ? (a.atRiskArr||0) : (a.arr||0);
      const bVal = atRiskOnly ? (b.atRiskArr||0) : (b.arr||0);
      return bVal - aVal;
    }
    if (mode === 'logos') {
      const aVal = atRiskOnly ? (a.atRiskLogosCount||0) : (a.logos||0);
      const bVal = atRiskOnly ? (b.atRiskLogosCount||0) : (b.logos||0);
      return bVal - aVal;
    }
    if (mode === 'pain') {
      return (b.mustHaveCount||0) - (a.mustHaveCount||0);
    }
    return 0;
  });
}

// ─── Fill timeline ─────────────────────────────────────────────────────────────
export function fillTimeline(sortedFeatures, horizonWeeks) {
  const inside = [], outside = [];
  let usedWeeks = 0;
  for (const f of sortedFeatures) {
    const w = f.weeks || 0;
    if (!w) { outside.push({ ...f, placement: 'no-estimate' }); continue; }
    if (usedWeeks + w <= horizonWeeks) {
      inside.push({ ...f, placement: 'inside', startWeek: usedWeeks, endWeek: usedWeeks + w });
      usedWeeks += w;
    } else { outside.push({ ...f, placement: 'outside' }); }
  }
  const remaining = horizonWeeks - usedWeeks;
  if (remaining > 0) {
    const fitIdx = outside.findIndex(f => f.weeks && f.weeks <= remaining && f.placement === 'outside');
    if (fitIdx >= 0) {
      const fit = outside.splice(fitIdx, 1)[0];
      inside.push({ ...fit, placement: 'smart-fill', startWeek: usedWeeks, endWeek: usedWeeks + fit.weeks });
      usedWeeks += fit.weeks;
    }
  }
  return { inside, outside, usedWeeks, remainingWeeks: horizonWeeks - usedWeeks, horizonWeeks };
}

// ─── Coverage stats ───────────────────────────────────────────────────────────
export function computeCoverage(insideFeatures, portfolioStats, atRiskOnly) {
  const { totalArr, atRiskArr, totalLogos, atRiskLogos, grandArr } = portfolioStats;

  const seenAll    = new Map();
  const seenAtRisk = new Map();
  for (const f of insideFeatures) {
    for (const c of (f.customers || [])) {
      if (!seenAll.has(c.name)) seenAll.set(c.name, c);
      if (c.churn >= CHURN_AT_RISK && !seenAtRisk.has(c.name)) seenAtRisk.set(c.name, c);
    }
  }

  const covArr        = [...seenAll.values()].reduce((s,c) => s+c.arr, 0);
  const covAtRiskArr  = [...seenAtRisk.values()].reduce((s,c) => s+c.arr, 0);
  const covLogos      = seenAll.size;
  const covAtRiskLogos = seenAtRisk.size;

  let covMustHave = 0;
  for (const f of insideFeatures) covMustHave += f.mustHaveCount || 0;

  // FIX: cap at 100 to prevent >100% when a customer requested multiple features
  // (feature-level ARR sums can exceed portfolio-level unique-customer ARR totals)
  const pct = (n, d) => d > 0 ? Math.min(Math.round(n/d*100), 100) : 0;

  const primaryArr        = atRiskOnly ? covAtRiskArr  : covArr;
  const primaryArrTotal   = atRiskOnly ? atRiskArr     : totalArr;
  const primaryLogos      = atRiskOnly ? covAtRiskLogos : covLogos;
  const primaryLogosTotal = atRiskOnly ? atRiskLogos   : totalLogos;

  return {
    primaryArr: {
      covered:        Math.round(primaryArr),
      total:          primaryArrTotal,
      pctOfCohort:    pct(primaryArr, primaryArrTotal),
      pctOfPortfolio: pct(primaryArr, grandArr),
    },
    primaryLogos: {
      covered:     primaryLogos,
      total:       primaryLogosTotal,
      pctOfCohort: pct(primaryLogos, primaryLogosTotal),
    },
    mustHave: {
      covered:     covMustHave,
      total:       portfolioStats.totalMustHave || 1,
      pctOfCohort: pct(covMustHave, portfolioStats.totalMustHave || 1),
    },
    atRiskOnly,
  };
}

// ─── Question presets ─────────────────────────────────────────────────────────
export const QUESTION_PRESETS = [
  { id:'enterprise-arr-q1',   question:'Which features protect enterprise ARR at risk next quarter?',             segment:'Enterprise', horizon:'quarter', sortBy:'atRiskArr'          },
  { id:'all-arr-half',        question:'Which features protect all-customer ARR at risk next 6 months?',          segment:null,         horizon:'half',    sortBy:'atRiskArr'          },
  { id:'enterprise-musthave', question:'Which features have the strongest must-have signal from enterprise?',     segment:'Enterprise', horizon:'year',    sortBy:'mustHaveCount'      },
  { id:'urgency-weighted',    question:'Which features carry the most urgency-weighted ARR across all segments?', segment:null,         horizon:'year',    sortBy:'urgencyWeightedArr' },
  { id:'at-risk-logos',       question:'Which features affect the most at-risk logos regardless of size?',       segment:null,         horizon:'year',    sortBy:'atRiskLogosCount'   },
  { id:'fastest-wins',        question:'Which features give the fastest return on build investment?',            segment:null,         horizon:'half',    sortBy:'arrPerWeek'         },
];

// ─── AI summary context ───────────────────────────────────────────────────────
export function buildSummaryContext(insideFeatures, coverage, portfolioStats, filters) {
  const { mode, segments, horizon, atRiskOnly } = filters;
  const horizonLabel = HORIZON_CONFIG[horizon]?.label || horizon;
  const segLabel     = (!segments || segments.length === 3) ? 'all segments' : segments.join(' + ');
  const modeLabel    = { revenue:'revenue protection', logos:'logo protection', pain:'customer pain (must-have requests)' }[mode] || mode;
  const scopeLabel   = atRiskOnly ? `at-risk customers only (churn ≥ ${CHURN_AT_RISK})` : 'all customers';

  const seenAtRisk = new Map();
  for (const f of insideFeatures) {
    for (const c of (f.customers || [])) {
      if (c.churn >= CHURN_AT_RISK && !seenAtRisk.has(c.name)) seenAtRisk.set(c.name, { ...c, feature: f.feature });
    }
  }
  const topAtRisk = [...seenAtRisk.values()].sort((a,b) => b.arr-a.arr).slice(0, 3);

  return {
    mode:       modeLabel,
    scope:      scopeLabel,
    segments:   segLabel,
    horizon:    horizonLabel,
    atRiskOnly,
    featuresInPlan: insideFeatures
      .filter(f => f.placement !== 'smart-fill')
      .map(f => ({ feature: f.feature, weeks: f.weeks, atRiskArr: Math.round(f.atRiskArr||0), mustHaveCount: f.mustHaveCount||0 })),
    coverage: {
      arrPct:       coverage.primaryArr.pctOfCohort,
      arrCovered:   coverage.primaryArr.covered,
      arrTotal:     coverage.primaryArr.total,
      logosPct:     coverage.primaryLogos.pctOfCohort,
      logosCovered: coverage.primaryLogos.covered,
      logosTotal:   coverage.primaryLogos.total,
      mustHavePct:  coverage.mustHave.pctOfCohort,
    },
    topAtRiskAccounts: topAtRisk,
    totalWeeks: insideFeatures.reduce((s,f) => s+(f.weeks||0), 0),
  };
}
