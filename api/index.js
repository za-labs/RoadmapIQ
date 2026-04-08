import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));

import express from 'express';
import cors from 'cors';
import { parse } from 'csv-parse/sync';
import { readFileSync as rfs } from 'fs';
import Anthropic from '@anthropic-ai/sdk';
import {
  aggregateFeatures, mergeWithMetadata, sortByMode,
  fillTimeline, computeCoverage, computePortfolioStats,
  buildSummaryContext, QUESTION_PRESETS, HORIZON_CONFIG, CHURN_AT_RISK,
} from './scoring.js';
import { getFeatures } from './features.js';

const app = express();
const client = new Anthropic();
app.use(cors());
app.use(express.json({ limit: '10mb' }));


let dataset = [];
try {
  dataset = parse(rfs(join(__dirname, '../saas_feature_requests_1400.csv'), 'utf8'), { columns: true, skip_empty_lines: true, trim: true });
  console.log(`Pre-loaded ${dataset.length} rows`);
} catch { console.log('No pre-loaded CSV'); }

// ── Input validation helpers ───────────────────────────────────────────────────
const VALID_MODES    = ['revenue', 'logos', 'pain'];
const VALID_HORIZONS = ['quarter', 'half', 'year'];
const VALID_SEGMENTS = ['Enterprise', 'Mid-Market', 'SMB'];

function validateRoadmapParams(body) {
  const mode      = VALID_MODES.includes(body.mode)    ? body.mode    : 'revenue';
  const horizon   = VALID_HORIZONS.includes(body.horizon) ? body.horizon : 'quarter';
  const atRiskOnly = typeof body.atRiskOnly === 'boolean' ? body.atRiskOnly : true;
  let segments = body.segments;
  if (!Array.isArray(segments) || segments.length === 0) {
    segments = null;
  } else {
    segments = segments.filter(s => VALID_SEGMENTS.includes(s));
    if (segments.length === 0) segments = null;
  }
  return { mode, horizon, atRiskOnly, segments };
}

// ── Strip customer PII before sending to frontend ─────────────────────────────
function stripCustomers(features) {
  // atRiskLogos is already undefined after aggregation; destructure customers only
  return features.map(({ customers, ...rest }) => rest);
}

    dataset = parse(req.file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true });
    res.json({ success: true, rowCount: dataset.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/roadmap', (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const { mode, segments, horizon, atRiskOnly } = validateRoadmapParams(req.body);
    const features = getFeatures().filter(f => !f.internal);
    const agg = aggregateFeatures(dataset, { segments, horizon, atRiskOnly });
    const merged = mergeWithMetadata(agg, features);
    const sorted = sortByMode(merged, mode, atRiskOnly);
    const hw = HORIZON_CONFIG[horizon]?.weeks || 13;
    const timeline = fillTimeline(sorted, hw);
    const portfolioStats = computePortfolioStats(dataset, { segments, horizon, atRiskOnly });
    const coverage = computeCoverage(timeline.inside, portfolioStats, atRiskOnly);
    res.json({
      timeline: {
        inside:         stripCustomers(timeline.inside),
        outside:        stripCustomers(timeline.outside),
        usedWeeks:      timeline.usedWeeks,
        remainingWeeks: timeline.remainingWeeks,
        horizonWeeks:   timeline.horizonWeeks,
      },
      coverage, portfolioStats, mode, horizon, atRiskOnly,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/summarise', async (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const { mode, segments, horizon, atRiskOnly } = validateRoadmapParams(req.body);
    const features = getFeatures().filter(f => !f.internal);
    const agg = aggregateFeatures(dataset, { segments, horizon, atRiskOnly });
    const merged = mergeWithMetadata(agg, features);
    const sorted = sortByMode(merged, mode, atRiskOnly);
    const hw = HORIZON_CONFIG[horizon]?.weeks || 13;
    const timeline = fillTimeline(sorted, hw);
    const portfolioStats = computePortfolioStats(dataset, { segments, horizon, atRiskOnly });
    const coverage = computeCoverage(timeline.inside, portfolioStats, atRiskOnly);
    const context = buildSummaryContext(timeline.inside, coverage, portfolioStats, { mode, segments, horizon, atRiskOnly });
    const prompt = `You are a product strategy advisor. Write a clear, confident 2-3 paragraph executive summary of this feature roadmap plan.
Context: ${JSON.stringify(context)}
Guidelines: plain business English, cite coverage numbers, mention top at-risk accounts by name, third paragraph covers what's deferred, no bullet points, no mention of smart fill or algorithms, CEO/board tone.`;
    const resp = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 600,
      messages: [{ role: 'user', content: prompt }],
    });
    res.json({ summary: resp.content[0].text });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/questions', (req, res) => res.json(QUESTION_PRESETS));

app.post('/api/questions/:id', (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const preset = QUESTION_PRESETS.find(p => p.id === req.params.id);
    if (!preset) return res.status(404).json({ error: 'Not found' });
    const features = getFeatures().filter(f => !f.internal);
    const segFilter = preset.segment ? [preset.segment] : null;
    const agg = aggregateFeatures(dataset, { segments: segFilter, horizon: preset.horizon || 'year', atRiskOnly: true });
    let merged = mergeWithMetadata(agg, features).map(f => ({
      ...f, customers: undefined, atRiskLogos: undefined,
      arrPerWeek: f.weeks > 0 ? Math.round((f.atRiskArr||0)/f.weeks) : 0,
    }));
    const sorted = merged.filter(f => (f[preset.sortBy]||0) > 0).sort((a,b) => (b[preset.sortBy]||0)-(a[preset.sortBy]||0));
    res.json({ preset, features: sorted });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/rawdata', (req, res) => {
  if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
  res.json({ rows: dataset, columns: dataset.length ? Object.keys(dataset[0]) : [] });
});

app.get('/api/health', (req, res) => res.json({ ok: true, rows: dataset.length }));

// ── Custom plan endpoint ───────────────────────────────────────────────────────
app.post('/api/custom-preset', (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const { presetId } = req.body;
    if (typeof presetId !== 'string') return res.status(400).json({ error: 'presetId required' });
    const preset = QUESTION_PRESETS.find(p => p.id === presetId);
    if (!preset) return res.status(404).json({ error: 'Preset not found' });
    const features = getFeatures().filter(f => !f.internal);
    const segFilter = preset.segment ? [preset.segment] : null;
    const agg = aggregateFeatures(dataset, { segments: segFilter, horizon: preset.horizon, atRiskOnly: true });
    let merged = mergeWithMetadata(agg, features).map(f => ({
      ...f,
      arrPerWeek: f.weeks > 0 ? Math.round((f.atRiskArr||0)/f.weeks) : 0,
    }));
    const sorted = merged
      .filter(f => (f[preset.sortBy]||0) > 0)
      .sort((a,b) => (b[preset.sortBy]||0)-(a[preset.sortBy]||0));
    res.json({ preset, features: sorted });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ── Analyse a custom plan with Claude ─────────────────────────────────────────
app.post('/api/analyse-custom', async (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const { features: planFeatures, presetId, presetLabel, isCustom } = req.body;
    if (!Array.isArray(planFeatures)) return res.status(400).json({ error: 'features array required' });

    const allFeatures = getFeatures().filter(f => !f.internal);
    const agg = aggregateFeatures(dataset, { atRiskOnly: true, horizon: 'year' });
    const merged = mergeWithMetadata(agg, allFeatures);
    const featMap = Object.fromEntries(merged.map(f => [f.feature, f]));

    const enriched = planFeatures.map(f => {
      const data = featMap[f.name] || {};
      return {
        name: f.name,
        weeks: f.weeks,
        atRiskArr: Math.round(data.atRiskArr||0),
        logos: data.logos||0,
        atRiskLogos: data.atRiskLogosCount||0,
        mustHaveCount: data.mustHaveCount||0,
        arrPerWeek: f.weeks > 0 ? Math.round((data.atRiskArr||0)/f.weeks) : 0,
      };
    });

    const totalWeeks    = enriched.reduce((s,f) => s+f.weeks, 0);
    const totalAtRiskArr = enriched.reduce((s,f) => s+f.atRiskArr, 0);
    const totalLogos    = enriched.reduce((s,f) => s+f.atRiskLogos, 0);

    const seenCustomers = new Map();
    for (const pf of planFeatures) {
      const data = featMap[pf.name];
      if (!data) continue;
      for (const c of (data.customers||[])) {
        if (c.churn >= CHURN_AT_RISK && !seenCustomers.has(c.name)) {
          seenCustomers.set(c.name, { ...c, feature: pf.name });
        }
      }
    }
    const topAccounts = [...seenCustomers.values()].sort((a,b)=>b.arr-a.arr).slice(0,4);

    const planType = isCustom ? 'a custom drag-and-drop plan built by the user' : `the preset: "${presetLabel}"`;

    const prompt = `You are a product strategy advisor. Analyse this feature roadmap plan and write a confident 2-3 paragraph assessment.

Plan type: ${planType}
Total build weeks: ${totalWeeks}
Features in plan: ${JSON.stringify(enriched, null, 2)}
Top at-risk accounts covered: ${JSON.stringify(topAccounts, null, 2)}
Total at-risk ARR covered: $${Math.round(totalAtRiskArr/1000)}K
Total at-risk logos covered: ${totalLogos}

Guidelines:
- Lead with what this plan prioritises and why that makes sense (or doesn't)
- Cite specific numbers and account names
- Second paragraph: what this plan trades off — what high-value features or accounts are NOT in the plan
- Third paragraph: one concrete recommendation — what single change would most improve this plan
- Do NOT mention algorithms, smart fill, or internal mechanics
- Flowing paragraphs only, no bullet points
- Confident and direct tone`;

    const resp = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 700,
      messages: [{ role: 'user', content: prompt }],
    });
    res.json({ analysis: resp.content[0].text });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ── Insights endpoint — runs all 3 modes silently, diffs results, asks Claude ─
app.post('/api/insights', async (req, res) => {
  try {
    if (!dataset.length) return res.status(400).json({ error: 'No dataset loaded' });
    const { segments, horizon, atRiskOnly } = validateRoadmapParams(req.body);

    const features = getFeatures().filter(f => !f.internal);
    const hw = HORIZON_CONFIG[horizon]?.weeks || 13;

    // Run all three modes with the same filters
    const results = {};
    for (const mode of ['revenue', 'logos', 'pain']) {
      const agg        = aggregateFeatures(dataset, { segments, horizon, atRiskOnly });
      const merged     = mergeWithMetadata(agg, features);
      const sorted     = sortByMode(merged, mode, atRiskOnly);
      const timeline   = fillTimeline(sorted, hw);
      const portStats  = computePortfolioStats(dataset, { segments, horizon, atRiskOnly });
      const coverage   = computeCoverage(timeline.inside, portStats, atRiskOnly);
      results[mode] = {
        top5:         timeline.inside.slice(0,5).map(f => f.feature),
        arrPct:       coverage.primaryArr.pctOfCohort,
        logosPct:     coverage.primaryLogos.pctOfCohort,
        mustHavePct:  coverage.mustHave.pctOfCohort,
        usedWeeks:    timeline.usedWeeks,
      };
    }

    // Pure JS comparisons — no AI needed for these facts
    const revenueTop5   = new Set(results.revenue.top5);
    const logosTop5     = new Set(results.logos.top5);
    const painTop5      = new Set(results.pain.top5);

    const universalFeatures = results.revenue.top5.filter(f => logosTop5.has(f) && painTop5.has(f));
    const revVsLogosLogosDiff = results.revenue.logosPct - results.logos.logosPct;
    const onlyInPain = results.pain.top5.filter(f => !revenueTop5.has(f) && !logosTop5.has(f));

    const diff = {
      horizon,
      segments: segments ? segments.join(', ') : 'all segments',
      atRiskOnly,
      revenue:  results.revenue,
      logos:    results.logos,
      pain:     results.pain,
      universalFeatures,
      revVsLogosLogosDiff,   // positive means revenue mode covers MORE logos than logo mode
      onlyInPain,            // features only surfaced by must-have signal, not by ARR or logos
    };

    // Claude's only job: turn these numbers into plain English observations
    const prompt = `You are analysing a feature prioritisation tool. Here are computed comparisons across three ranking modes (revenue protection, logo protection, customer pain) for the same dataset and filters.

Data: ${JSON.stringify(diff, null, 2)}

Write exactly 2-3 short insights. Rules:
- Each insight is ONE sentence, max 25 words
- State only what the numbers directly show — no recommendations, no strategy advice
- If revVsLogosLogosDiff is positive, note that revenue mode covers more logos than logo mode does, and briefly say why this usually happens (ARR concentrated in accounts that share feature requests)
- If universalFeatures has entries, mention them as appearing across all three lenses
- If onlyInPain has entries, note that those features have strong customer demand but don't show up in revenue or logo rankings
- Plain language, no jargon, no bullet points — just the sentences separated by newlines
- Never say "I" or address the user directly`;

    const resp = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }],
    });

    const insights = resp.content[0].text
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    res.json({ insights, diff });
  } catch(e) { res.status(500).json({ error: e.message }); }
});


const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));

// ── Executive summary endpoint ────────────────────────────────────────────────
app.post('/api/executive-summary', async (req, res) => {
  try {
    const { ranked, horizon, segments, atRiskOnly } = req.body;
    if (!ranked?.length) return res.status(400).json({ error: 'No ranked features provided' });

    const horizonLabel = { quarter:'next quarter', half:'the next 6 months', year:'the next 12 months' }[horizon] || horizon;
    const scopeLabel   = atRiskOnly ? 'at-risk customers only' : 'all customers';
    const top5         = ranked.slice(0, 5);
    const totalWeeks   = ranked.reduce((s,f) => s + (f.weeks||0), 0);
    const totalArr     = ranked.reduce((s,f) => s + (f.atRiskArr||0), 0);
    const totalLogos   = ranked.reduce((s,f) => s + (f.atRiskLogos||0), 0);

    const prompt = `You are a product strategy advisor presenting to a CEO or board. Based on the following feature prioritisation analysis, write a single confident paragraph of 4-5 sentences.

Filters applied: ${segments}, ${horizonLabel}, ${scopeLabel}
Top ranked features: ${JSON.stringify(top5, null, 2)}
Total build time for full list: ${totalWeeks} weeks
Total at-risk ARR covered: $${Math.round(totalArr/1000)}K across ${totalLogos} at-risk accounts

Guidelines:
- Open with the single clearest recommendation — what to build first and why
- Name 2-3 specific features and cite real numbers (ARR at risk, number of accounts)
- One sentence on what the data says about the overall pattern — whether signals are aligned or divergent across revenue, logos, and customer demand
- Close with what the consequence is of not acting — frame it as retention risk, not product backlog
- Plain business English, no jargon, no bullet points, no mention of algorithms, scoring modes, or lenses
- Confident and direct — this is advice, not a report`;

    const resp = await client.messages.create({
      model:      'claude-sonnet-4-20250514',
      max_tokens: 400,
      messages:   [{ role: 'user', content: prompt }],
    });
    res.json({ summary: resp.content[0].text });
  } catch(e) { res.status(500).json({ error: e.message }); }
});
