# SupportOps AI — Project State
> Generated: May 2026 | Overall Completion: ~90% | Current Phase: 4F

---

## 1. Architecture

### Frontend
- **Framework**: Next.js 16.2.6 (App Router, Turbopack)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS 4 — **Vercel Dark Mode design system**
  - Background: `#000000`, Surface: `#111111`, Border: `#2a2a2a`
  - Text primary: `#ededed`, muted: `#888888`
  - Accent: Indigo-500 (`#6366f1`)
- **Charts**: Recharts 3.8.1 (dark-mode configured via `globals.css`)
- **Icons**: Lucide React
- **Font**: Geist Sans + Geist Mono (Next.js Google Fonts)
- **Responsive**: Mobile sidebar drawer + responsive breakpoints (`sm/md/lg/xl`) — added Phase 4D

### Navigation (7 items, 2 groups)
```
Group 1 (Operations):
  Overview   /overview   ← merged Dashboard + Tickets + Analysis + Agents
  Analyze    /analyze
  Workflow   /workflow
  Agents     /agents     ← MCP tool registry + activity feed

Group 2 (Intelligence):
  Analytics  /analytics
  Insights   /insights   ← PM product intelligence engine
  Knowledge Base /kb     ← RAG-powered article library

Footer: Settings /settings (Zendesk setup)
```

### Retired routes (redirect to /overview)
`/dashboard` → `/overview` | `/tickets` → `/overview` | `/analysis` → `/overview`
`/agents` (old) → `/agents` (new) | `/pm-insights` → `/insights`

### Pages & Components
| Route | Component | Status |
|---|---|---|
| `/overview` | `OverviewView` | ✅ Phase 4C + 4E (skeleton loaders) |
| `/analyze` | `AnalyzeView` | ✅ Phase 4E (result skeleton) |
| `/workflow` | `WorkflowView` | ✅ Phase 4E (pipeline-ready state) |
| `/agents` | `AgentInfraView` | ✅ Phase 4B + 4E (tool registry skeleton) |
| `/analytics` | `AnalyticsView` | ✅ Phase 4E (chart skeleton + empty state) |
| `/insights` | `ProductInsightsView` | ✅ Phase 4E (section skeleton) |
| `/kb` | `KBView` | ✅ Phase 4E (article grid skeleton + empty state) |
| `/settings` | `ZendeskSetup` | ✅ Phase 3 Sprint 1 |

---

### Backend (Next.js API Routes)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/analyze` | POST | Single-ticket Ticket Analysis Agent |
| `/api/agents/run` | POST | Any agent by `agentId` + optional `analysisContext` |
| `/api/agents/status` | GET | MCP server health + live Supabase stats + activity feed |
| `/api/analytics` | GET `?period=7\|30` | Historical ticket trends (DB or mock fallback) |
| `/api/insights` | GET | Aggregated product insights (DB or seed fallback) |
| `/api/insights/generate` | POST | GPT executive summary → saves to `product_insights` |
| `/api/kb/search` | POST | Semantic/keyword KB search → `KBSearchResponse` |
| `/api/kb/generate` | POST | GPT article generation → embed → save to `kb_articles` |
| `/api/kb/seed` | POST | Embed + store 15 seed articles |
| `/api/overview` | GET | Stats + recent tickets (DB or mock fallback) |
| `/api/tickets` | POST | Save complete ticket + all agent outputs |
| `/api/health` | GET | Supabase connectivity + table row counts |
| `/api/zendesk/status` | GET | Zendesk API connection test |
| `/api/zendesk/import` | POST | Bulk ticket import from Zendesk |
| `/api/webhooks/zendesk` | POST | Real-time ticket webhook receiver |

---

### Supabase

**Project URL**: `https://pswzgzovofaziowomynd.supabase.co`

**⚠️ SECURITY NOTE**: Service role key was pasted in chat multiple times. **Rotate at supabase.com → Settings → API before any deployment.**

**Tables** (as of last verified state):

| Table | Rows | Purpose |
|---|---|---|
| `tickets` | 2 | One row per analyzed ticket. Stores ticket_text + all 4 agent JSONB outputs + external_id/url for Zendesk |
| `product_insights` | 2 | Cached aggregated insights snapshots from Generate Summary |
| `kb_articles` | 19 | 15 seed + 4 AI-generated articles. Has `vector(1536)` embedding column |

**Schema key details**:
```sql
tickets.analysis     JSONB  -- TicketAnalysis output
tickets.escalation   JSONB  -- EscalationAgentOutput
tickets.feedback     JSONB  -- ProductFeedbackAgentOutput (bugs/FRs/painPoints/opportunities)
tickets.kb           JSONB  -- KBAgentOutput
tickets.external_id  TEXT   -- "zendesk:12345" for Zendesk imports
tickets.source       TEXT   -- 'analyze' | 'workflow' | 'zendesk' | 'mcp'

kb_articles.embedding  vector(1536)  -- text-embedding-3-small
```

**pgvector**: Enabled. `match_kb_articles()` RPC function for cosine similarity search.

**⚠️ INDEX NOTE**: The `ivfflat` index was replaced with `hnsw` in `schema.sql` but the SQL hasn't been run in the live DB yet. Current search falls back to JavaScript cosine similarity computation (correct results, slower at scale). Run this SQL to fix:
```sql
DROP INDEX IF EXISTS idx_kb_articles_embedding;
CREATE INDEX idx_kb_articles_embedding ON kb_articles USING hnsw (embedding vector_cosine_ops);
```

**Graceful fallback**: All Supabase operations check `isSupabaseConfigured()`. If not configured, app runs on mock data — no errors thrown.

---

### MCP (Model Context Protocol)

**Location**: `supportops-ai/mcp/`
**SDK**: `@modelcontextprotocol/sdk ^1.12.1`
**Transport**: stdio
**Built**: `mcp/dist/` (compiled TypeScript)

**Tool registry** (16 tools + 3 skills = 19 total):

| Category | Tools |
|---|---|
| Ticket Tools (4) | `search_tickets`, `get_ticket`, `store_ticket`, `run_workflow` |
| Knowledge Base Tools (5) | `search_kb`, `list_kb_articles`, `get_kb_article`, `create_kb_article`, `find_kb_gaps` |
| Analytics Tools (4) | `get_analytics`, `get_product_insights`, `get_trending_issues`, `generate_summary` |
| Agent Tools (3) | `analyze_ticket`, `check_escalation`, `extract_feedback` |

**Skills** (multi-tool workflows):
- `triage_ticket` → analyze_ticket + check_escalation (with context)
- `fill_kb_gap` → search_kb → create_kb_article (if no exact match)
- `produce_pm_brief` → get_product_insights + generate_summary

**Integration framework**: `BaseIntegration` abstract class. `ZendeskIntegration` implemented (Phase 3 Sprint 1). Stubs for Intercom, Slack, HubSpot.

**MCP Validation** (last run): **19/19 PASS — 100% readiness score**

**Claude Desktop config path**:
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- macOS/Linux: `~/.claude/claude_desktop_config.json`

---

### RAG (Retrieval-Augmented Generation)

**Model**: OpenAI `text-embedding-3-small` (1536 dimensions)
**Vector store**: Supabase `pgvector`
**Threshold system**:
- `EXACT_THRESHOLD = 0.68` — same-topic match
- `RELATED_THRESHOLD = 0.40` — semantically adjacent

**Confidence levels** returned by `/api/kb/search`:
- `"exact"` → similarity ≥ 0.68 → show article
- `"related"` → similarity 0.40–0.68 → show dimmed + suggest generation
- `"none"` → below 0.40 → show "No article found" + pre-fill Generate form

**Fallback**: When Supabase not available → keyword search over `lib/kb-articles.ts` (15 seed articles). Same confidence levels computed from word-match ratios.

**KB generation flow**:
1. User searches → `"none"` or `"related"` → clicks "Generate & Save"
2. GPT-4o mini writes article from title + description + related article context
3. `createEmbedding(title + content)` → 1536-dim vector
4. `saveKBArticle(...)` → stored in `kb_articles` with embedding
5. Next search for same topic → `"exact"` confidence ✅

**Seed articles** (15): `lib/kb-articles.ts` — covers Authentication, API, Data Export, Integrations, Billing, Onboarding, Dashboard, Performance, Reports, Account Management.

---

### AI Agents (4-agent pipeline)

All agents share `lib/adapters/openai.ts` — uses `gpt-4o-mini`, `response_format: json_object`, `temperature: 0.2`.

| Agent | Function | Output shape | Context passing |
|---|---|---|---|
| Ticket Analysis | `analyzeTicket()` | summary, category, priority, sentiment, escalation, suggestedResponse, confidence | — (Step 1) |
| Escalation | `runEscalationAgent()` | shouldEscalate, severity, reason, escalateTo, riskFactors, suggestedActions, confidence | Receives TicketAnalysis |
| Product Feedback | `runProductFeedbackAgent()` | bugs[], featureRequests[], painPoints[], opportunities[], productArea, priority, themes, pmSummary, confidence | Receives TicketAnalysis |
| Knowledge Base | `runKBAgent()` | hasGap, gapSummary, suggestedArticleTitle, suggestedOutline, searchKeywords, confidence | Receives TicketAnalysis + **RAG context** (vector search) |

**Orchestration flow** (Workflow page + `/api/agents/run`):
```
Step 1: Ticket Analysis (sequential)
    ↓ passes analysisContext
Step 2: Escalation + Product Feedback + KB Agent (parallel, Promise.allSettled)
    ↓ all outputs saved to Supabase tickets table
```

**`buildUserMessage(ticketText, analysis?)`** helper — enriches downstream agent prompts with upstream analysis context.

---

## 2. Completed Phases

### Phase 1 — Core Platform ✅
- Next.js 16 + TypeScript + Tailwind CSS 4 scaffold
- 5 pages: Dashboard, Ticket Intelligence, AI Analysis, Product Insights, Analyze Ticket
- 180 mock tickets (realistic seed data spanning 0–90 days)
- shadcn/ui + Recharts installed
- Dark sidebar (Linear aesthetic, `bg-[#0f0f10]`)

### Phase 2 — AI Intelligence Layer ✅
- OpenAI SDK installed
- `lib/adapters/openai.ts` — 4 agents with structured JSON output
- `app/api/analyze/route.ts` — single-ticket analysis endpoint
- `app/api/agents/run/route.ts` — multi-agent endpoint with context passing
- `/workflow` page — 4-agent orchestration with execution chain visualization
- `/agents` page (original) — 4 agent cards with confidence + test mode
- **Product Feedback Agent redesign**: multi-signal extraction (bugs[], featureRequests[], painPoints[], opportunities[])
- **PM Insights Engine** (`/pm-insights`): aggregated product intelligence from 20 seed ticket outputs
- `app/api/insights/generate/route.ts` — GPT executive summary
- All agents return `confidence: number`

### Phase 3 — Supabase + MCP + RAG ✅

**Supabase Integration**:
- 3 tables: `tickets`, `product_insights`, `kb_articles`
- `lib/supabase.ts`, `lib/db/tickets.ts`, `lib/db/insights.ts`, `lib/db/kb.ts`
- Save paths wired: `/api/analyze` (analyze path), `WorkflowView` (workflow path)
- Graceful fallback to mock/seed data when unconfigured

**RAG Knowledge Base**:
- pgvector enabled, `match_kb_articles()` RPC function
- `lib/adapters/embeddings.ts` — `createEmbedding()` via `text-embedding-3-small`
- Two-threshold confidence scoring (exact/related/none)
- KB agent enriched with RAG context before gap detection
- 15 seed articles + AI article generation + re-index on save

**MCP Server** (`mcp/` directory):
- 16 tools across 4 categories + 3 skills = 19 total
- `BaseIntegration` + `ZendeskIntegration` (Phase 3 Sprint 1)
- Validated 19/19 PASS, 100% readiness score
- Claude Desktop config documented

**Zendesk Integration** (Sprint 1):
- `lib/adapters/zendesk.ts` — full REST API client (email:token auth)
- `lib/ingestion/pipeline.ts` — normalize → deduplicate → analyze → save
- `/api/zendesk/status`, `/api/zendesk/import`, `/api/webhooks/zendesk`
- Deduplication by `external_id` ("zendesk:12345" format)
- `tickets.external_id` and `tickets.external_url` columns added

### Phase 4A — Dark Mode ✅
- Full Vercel dark palette applied across all 9 components
- `globals.css`: CSS variables, dark body background, custom scrollbar, Recharts grid override
- `AppShell`: `bg-[#000000]`
- All cards: `bg-[#111111] border-[#2a2a2a]`
- All semantic badges converted: `bg-{color}-50` → `bg-{color}-500/10`, `text-{color}-700` → `text-{color}-400`
- Chart tooltips: `bg-[#1a1a1a] border-[#333]`
- Sidebar: improved active state + indigo dot indicator + logo glow

### Phase 4B — Agents Center ✅
- `/agents` (old redirect removed) → new `AgentInfraView` component
- MCP Server Status card with services health, registry counts, heartbeat, Claude Desktop config copy
- Tool Registry: 4 collapsible category cards with tool rows (name, description, status, last run, executions, success rate bar)
- Skills Registry: 3 cards with execution chain, tools used, stats
- Agent Activity Feed: live from Supabase (ticket analyses + workflow runs + KB articles merged by timestamp)
- `app/api/agents/status/route.ts` with heartbeat + activity data

### Phase 4C — AI KPI Dashboard ✅
- **3-row KPI structure** replacing the flat 6-card strip:
  - Row 1 (Executive): Ticket Volume (`text-4xl`) + Resolution Time + CSAT + Escalation Rate — each with left accent border
  - Row 2 (AI Intelligence): AI Coverage + Knowledge Gaps + Agent Actions + Trending Issues
  - Row 3 (Product Intelligence): Feature Requests + Top Pain Point + Most Requested + Insights Generated
- **AI Action Center** replaces "Active Alerts": 5 action types (KB Gap, Escalation, Product Signal, Trending, Recommendation) with type labels, urgency badges, hover-reveal CTAs
- Fetches from 3 endpoints in parallel: `/api/overview`, `/api/analytics?period=7`, `/api/insights`
- Demo fallback when real data is unavailable

### Phase 4D — Responsive Layout ✅
- **Mobile sidebar drawer**: hamburger in `lg:hidden` top bar → `w-72` fixed overlay with `translate-x` animation + `bg-black/70` backdrop
- **AppShell**: mobile top bar with hamburger + logo
- **All page padding**: `p-8` → `p-4 sm:p-6 lg:p-8`
- **All fixed grids made responsive**:
  - `grid-cols-6` → `grid-cols-2 sm:grid-cols-3 lg:grid-cols-6`
  - `grid-cols-4` → `grid-cols-2 lg:grid-cols-4`
  - `grid-cols-3` → `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`
  - `grid-cols-2` → `grid-cols-1 lg:grid-cols-2`
- **Workflow Step 2**: `grid-cols-3` → `grid-cols-1 sm:grid-cols-3`
- **Recent Tickets table**: `overflow-x-auto` + `min-w-[600px]` + column hiding on mobile

### Phase 4E — Empty States & Loading States ✅
- **Overview loading**: Full layout skeleton (3 KPI rows + chart + action center + agent health + table)
- **Analytics loading**: Chart skeleton (4 KPI cards + 4 chart rectangles + escalation)
- **Analytics empty**: "No tickets in this period" with period-switch CTA
- **PM Insights loading**: Section skeleton (stats strip + 2 section cards + trending + opportunities)
- **KB library loading**: 9-card article grid skeleton matching actual card structure
- **KB library empty**: "KB is empty" with Seed + View All CTAs
- **Agents tool registry loading**: 4 category card skeletons with simulated tool rows
- **Workflow waiting**: "Pipeline ready" state with visual agent chain diagram
- **Analyze results loading**: Layout-matching skeleton (Summary → Classification → Escalation → Response)

---

## 3. Current Status

```
Overall completion:  ~90%
Current phase:       4F (not yet started)
Last completed:      Phase 4E — Empty States & Loading States
Build status:        ✅ CLEAN (31 pages, 0 TypeScript errors)
```

**Live system checks** (verified):
- OpenAI API: ✅ Connected (key set in `.env.local`)
- Supabase: ✅ Connected (`pswzgzovofaziowomynd.supabase.co`)
- MCP server: ✅ Starts, 19 tools registered
- All 31 pages build without errors

**⚠️ Known environment security issues**:
- `OPENAI_API_KEY` was pasted in chat — rotate at platform.openai.com
- `SUPABASE_SERVICE_ROLE_KEY` was pasted in chat — rotate at supabase.com → Settings → API

---

## 4. Remaining Roadmap

### Phase 4F — AI Action Center Upgrade (NEXT)
Redesign the Overview page information architecture inspired by Monday.com:
- AI Work Queue as primary workspace (replaces scattered KPI cards)
- Work items grouped by priority: Critical / High / Medium / Low
- Each item: title, signals, why-generated, primary CTA, secondary link
- Metrics Bar: condensed single-row strip (replaces 12 KPI cards)
- Remove Ticket Volume chart from Overview (lives in Analytics)
- **File to change**: `components/overview/OverviewView.tsx` only
- **No backend changes**

### Phase 4G — Dashboard Simplification
Following Phase 4F:
- Remove redundant sections post-redesign
- Polish transitions and micro-interactions
- Final visual hierarchy review

### Phase 5 — Production Intelligence

**Product Intelligence Hub**:
- Historical analytics linked to real ticket data
- PM-facing trend reports
- Competitive insight tracking

**Ticket Import System**:
- Zendesk webhook activation (currently built, needs testing with real account)
- Historical backfill endpoint (large batches, rate-limited queue)
- Ticket deduplication monitoring dashboard

**Slack Integration** (`Phase 3.2`):
- `lib/adapters/slack.ts` — Incoming Webhooks
- Alert on escalation detection
- Weekly PM brief auto-post
- `/api/webhooks/slack` for interactive button callbacks

### Phase 6 — Autonomous Operations

**Scheduled Agents**:
- Cron-triggered batch analysis (all open tickets)
- Daily KB gap scan
- Weekly PM brief auto-generation
- Store to `scheduled_runs` Supabase table

**Autonomous Actions**:
- Auto-create KB article when gap confidence > 90%
- Auto-escalate to Slack when severity = critical
- Auto-create Jira story from feature request clusters (Phase 3.3)
- Human-in-the-loop approval flow with audit trail

**AI Operations Center**:
- Agent execution history and audit trail
- Automation rule builder (trigger → condition → action)
- Kill switch / dry-run mode per automation type
- `automation_logs` Supabase table

---

## 5. MCP Summary

| Metric | Value |
|---|---|
| Total tools | 16 |
| Total skills | 3 |
| Total registered (tools + skills) | 19 |
| Last validation run | 19/19 PASS |
| MCP readiness score | **100%** |
| Integrations | 1 (ZendeskIntegration — stub, Phase 3.2) |
| Transport | stdio |
| Claude Desktop compatible | ✅ |

**Last validation results** (from conversation):
- `search_tickets` PASS | `get_ticket` PASS | `store_ticket` PASS | `run_workflow` PASS
- `search_kb` PASS | `list_kb_articles` PASS | `get_kb_article` PASS | `create_kb_article` PASS | `find_kb_gaps` PASS
- `get_analytics` PASS | `get_product_insights` PASS | `get_trending_issues` PASS | `generate_summary` PASS
- `analyze_ticket` PASS | `check_escalation` PASS | `extract_feedback` PASS
- `triage_ticket` PASS | `fill_kb_gap` PASS | `produce_pm_brief` PASS

---

## 6. Supabase Summary

| Item | Status | Details |
|---|---|---|
| Connection | ✅ Live | `pswzgzovofaziowomynd.supabase.co` |
| `tickets` table | ✅ 2 rows | external_id + external_url columns added for Zendesk |
| `product_insights` table | ✅ 2 rows | Snapshot cache from Generate Summary |
| `kb_articles` table | ✅ 19 rows | 15 seed + 4 AI-generated |
| pgvector extension | ✅ Enabled | |
| `match_kb_articles()` function | ✅ Deployed | Cosine similarity, threshold param |
| Embeddings stored | ✅ Yes | `vector(1536)` column in `kb_articles` |
| RAG search working | ✅ Yes | Via JS cosine fallback (hnsw fix pending) |
| hnsw index | ⚠️ Pending SQL | `schema.sql` updated but SQL not yet run in live DB |

**Vector search fix** (run in Supabase SQL Editor):
```sql
DROP INDEX IF EXISTS idx_kb_articles_embedding;
CREATE INDEX idx_kb_articles_embedding ON kb_articles USING hnsw (embedding vector_cosine_ops);
```

**Environment variables** (`.env.local`):
```
OPENAI_API_KEY=sk-proj-...         ← rotate (exposed in chat)
NEXT_PUBLIC_SUPABASE_URL=https://pswzgzovofaziowomynd.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   ← rotate (exposed in chat)
ZENDESK_SUBDOMAIN=                 ← not yet configured
ZENDESK_EMAIL=                     ← not yet configured
ZENDESK_API_TOKEN=                 ← not yet configured
```

---

## 7. Important Notes

### Design System
- **Theme**: Full dark mode — Vercel palette (not hybrid light/dark)
- **No `dark:` Tailwind classes used** — all colors are hardcoded dark values
- **Color system**: Defined as hex literals in CSS + Tailwind classes. No CSS variable theme layer yet (added to roadmap for Phase 4G).
- **Fonts**: Geist Sans (UI) + Geist Mono (code/tool names) — Next.js Google Fonts
- **Shadows**: Removed in dark mode (`shadow-none`). Light glow effects via `shadow-[0_0_12px_rgba(...)]` only on the logo.
- **Semantic badge pattern**: `bg-{color}-500/10 text-{color}-400 border-{color}-500/20`

### Responsive Status
- ✅ Mobile sidebar drawer (hamburger + fixed overlay)
- ✅ All KPI grids responsive (`sm/lg` breakpoints)
- ✅ All chart grids responsive
- ✅ Tables: `overflow-x-auto` + column hiding on small screens
- ✅ Page padding: `p-4 sm:p-6 lg:p-8` throughout
- ⚠️ Some complex Workflow output panels may still overflow on very small screens (< 360px)

### Known UX Improvements (backlog)
1. **Phase 4F** (immediate): AI Action Center → Work Queue redesign
2. **hnsw SQL** must be run to fix vector index (cosmetic only — search still works)
3. **API key rotation** required before production deployment
4. **Seed data disclaimer** on Insights page — when `periodLabel === "May 2026"`, show "Demo data" banner
5. **Agent confidence scores** are currently hardcoded in `AgentInfraView.tsx`. Phase 5 will compute real averages from `tickets.analysis.confidence` column.
6. **Zendesk not connected** — credentials not set in `.env.local`. Settings page at `/settings` has full setup instructions.
7. **Chart XAxis labels** may overlap on 7-day view at narrow widths — minor visual issue.
