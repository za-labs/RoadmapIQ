# RoadmapIQ — Feature Revenue Intelligence

> Stop guessing what to build. RoadmapIQ turns your customer data into a prioritised feature roadmap, ranked by criteria you control.

RoadmapIQ is a product prioritisation tool for product managers, founders, and C-suite teams. It takes customer feature request data — enriched with ARR, churn risk scores, and renewal timelines — and produces a ranked feature build order based on three lenses simultaneously: revenue at risk, logo count, and customer urgency signals.

The output is not a static ranking. Every result is driven by filters the user controls: renewal horizon, customer segment, and churn risk scope. The tool rewards features that score consistently well across all three lenses, not just those that dominate on a single dimension.

---

## What it does

**Analysis tab** — generates a suggested build order using a blended rank across revenue protection, logo retention, and must-have signal. Includes a Gantt chart, a plain-English explanation of why each feature ranks where it does, and an AI-generated executive summary suitable for board or CEO-level communication.

**Cross-lens tab** — answers six specific strategic questions using the same dataset, each through a different lens. A cross-lens comparison table surfaces features that appear consistently near the top across multiple questions.

**Raw Data tab** — lets users explore the underlying dataset directly, filter by any column, and inspect the individual rows that drive the analysis.

**How to tab** — explains the tool, the dataset, and how to use each section.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Backend | Node.js, Express |
| AI | Anthropic Claude API (claude-sonnet) |
| Data | CSV parsing via csv-parse |
| Styling | Vanilla CSS with CSS custom properties, dual light/dark theme |
| Hosting | Vercel (frontend + serverless API) |
| Dev tooling | Vite HMR, Node --watch, concurrently |

No database. No external data dependencies beyond the Anthropic API. The dataset ships as a CSV file alongside the codebase.

---

## Dataset

The included dataset is synthetic mock data representing approximately 3,800 feature requests from 1,000 unique customers across Enterprise, Mid-Market, and SMB segments. Each record includes ARR, churn risk score (1 to 10), renewal date, requested feature, and urgency rating (Must-Have, Nice-to-Have, or Wishlist).

The dataset is designed to produce realistic prioritisation scenarios including conflicting signals between revenue concentration and logo breadth, must-have demand from smaller accounts, and urgency patterns that diverge from ARR ranking.

The dataset is pre-loaded at startup. There is no CSV upload feature.

---

## Running locally

### Prerequisites

- Node.js 18 or later
- An Anthropic API key (for the AI summary features)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/za-labs/roadmapiq.git
cd roadmapiq

# 2. Install dependencies
cd api && npm install && cd ..
cd frontend && npm install && cd ..
npm install

# 3. Add your API key
cp api/.env.example api/.env
# Open api/.env and set ANTHROPIC_API_KEY=your-key-here

# 4. Start the development server
npm run dev
```

Frontend runs at `http://localhost:5173` and backend at `http://localhost:3001`.

The AI features (Executive Summary on the Analysis tab) require a valid Anthropic API key. All other features — ranking, Gantt, cross-lens analysis — run entirely on local computation with no external API calls.

---

## Deploying to Vercel

The project is structured for zero-config Vercel deployment. The `vercel.json` at the root handles both the frontend static build and the Express API as serverless functions.

1. Push the repo to GitHub
2. Import the repo in Vercel
3. Add `ANTHROPIC_API_KEY` as an environment variable before deploying
4. Deploy — no build settings need changing

---

## Project context

This project was built as a portfolio piece to demonstrate product thinking, full-stack development, and AI integration in a real business context. The problem it solves — deciding which features to build next based on customer retention signals — is one that most SaaS product teams face without good tooling.

---

## Author

Built by [mizab.io](https://mizab.io)
