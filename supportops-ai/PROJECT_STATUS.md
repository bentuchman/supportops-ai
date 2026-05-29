# SupportOps AI — Project Status

## Current Phase
**Phase 2 — OpenAI Integration**

## Current Blocker
`OPENAI_API_KEY` is not configured.
A previous API key was exposed and **must be revoked** at platform.openai.com before continuing.
A new key must be created and pasted into `.env.local`.

---

## Completed

### Planning & Architecture
- [x] PRD, user personas, system architecture
- [x] Database design
- [x] Technical roadmap (7 phases)
- [x] MVP scope defined
- [x] GitHub repository setup (`bentuchman/supportops-ai`)

### Frontend — MVP (Phase 1)
- [x] Next.js 16 + TypeScript + Tailwind CSS 4 scaffold
- [x] shadcn/ui + Recharts installed
- [x] Dark sidebar layout (Linear/Stripe aesthetic)
- [x] `/dashboard` — stats, area chart, category bar chart, anomaly alerts, AI insight preview
- [x] `/tickets` — 180 mock tickets, filterable/sortable table, pagination
- [x] `/analysis` — trend detection, anomaly alerts, radar chart, AI insights feed
- [x] `/insights` — product feedback extraction, KB gap suggestions with accept/dismiss
- [x] `/analyze` — paste-a-ticket UI with results panel

### OpenAI Integration (Phase 2 — COMPLETE ✅)
- [x] `openai` SDK installed
- [x] `lib/adapters/openai.ts` — `analyzeTicket()` using GPT-4o mini + JSON mode
- [x] `app/api/analyze/route.ts` — POST route handler, server-side key, error handling
- [x] `.env.local` configured with valid `OPENAI_API_KEY`
- [x] `.gitignore` verified (`.env*` pattern covers `.env.local`)
- [x] `CLAUDE.md` updated with full project context and conventions
- [x] `/analyze` page verified — GPT-4o mini returns all 6 fields

### AI Agent Center (Phase 3 — in progress)
- [x] `app/agents/page.tsx` — Agent Center page
- [x] `components/agents/AgentsView.tsx` — overview with 4 agent cards, status, confidence, last output
- [x] `lib/adapters/openai.ts` — `runEscalationAgent()`, `runProductFeedbackAgent()`, `runKBAgent()` added
- [x] `lib/types.ts` — `EscalationAgentOutput`, `ProductFeedbackAgentOutput`, `KBAgentOutput` types added
- [x] `app/api/agents/run/route.ts` — dispatches all 4 agent types from single endpoint
- [x] `components/agents/AgentTestMode.tsx` — test mode: paste a ticket, all 4 agents analyze it in parallel with real GPT-4o mini calls
- [x] Sidebar updated with "AI Agents" nav item

### Real Agent Orchestration (Phase 3 — continued)
- [x] `lib/types.ts` — `confidence: number` added to all 4 agent output types
- [x] `lib/adapters/openai.ts` — refactored: shared `callGPT()`, `buildUserMessage()` helper, context params on 3 downstream agents, confidence in all 4 prompts
- [x] `app/api/agents/run/route.ts` — accepts and forwards `analysisContext` to downstream adapters
- [x] `components/workflow/WorkflowView.tsx` — full orchestration UI: execution chain visualization, pipeline nodes with confidence bars, output panels with upstream context badges
- [x] `app/workflow/page.tsx` — dedicated workflow page
- [x] Sidebar updated with "Workflow" nav item

---

## Immediate Next Steps (resume here)

**⚠️ Security reminder:** Revoke the current `OPENAI_API_KEY` at platform.openai.com (it was pasted into chat) and replace it before deploying.

1. **Test** `/workflow` end-to-end: http://localhost:3000/workflow → "Load example" → "Run Orchestration"
2. **Verify** confidence scores appear in pipeline nodes and output cards
3. **Verify** the blue "Context from Ticket Analysis" badge appears in downstream agent panels
4. **Next:** Wire "Run Now" on agent cards to batch-process the 180 mock tickets and store history

---

## Future Roadmap

### Phase 3 — AI Agents
- [ ] Ticket Analysis Agent — classifies and enriches every incoming ticket
- [ ] Knowledge Base Agent — surfaces relevant KB articles per ticket
- [ ] Product Feedback Agent — clusters FRs and pain points automatically
- [ ] Escalation Agent — monitors for anomalies and triggers escalation workflows

### Phase 4 — Product Insights Engine
- [ ] Automated weekly product feedback report generation
- [ ] Trend-to-roadmap mapping suggestions
- [ ] PM dashboard view

### Phase 5 — Database Integration (Supabase)
- [ ] Replace all mock data with real PostgreSQL + pgvector
- [ ] Ticket ingestion pipeline
- [ ] Embeddings stored in pgvector for semantic search

### Phase 6 — MCP Integration
- [ ] Connect AI agents to external tools via Model Context Protocol
- [ ] Zendesk MCP adapter
- [ ] KB management via MCP

### Phase 7 — Production Deployment (Vercel)
- [ ] Environment variable configuration
- [ ] Vercel deployment
- [ ] Custom domain setup

---

## Project Structure (key files)

```
supportops-ai/
├── app/
│   ├── api/analyze/route.ts     ← POST /api/analyze (OpenAI call)
│   ├── dashboard/page.tsx
│   ├── tickets/page.tsx
│   ├── analysis/page.tsx
│   ├── insights/page.tsx
│   └── analyze/page.tsx         ← Paste-a-ticket UI
├── components/
│   ├── layout/Sidebar.tsx
│   ├── dashboard/DashboardView.tsx
│   ├── tickets/TicketsView.tsx
│   ├── analysis/AnalysisView.tsx
│   ├── insights/InsightsView.tsx
│   └── analyze/AnalyzeView.tsx
└── lib/
    ├── adapters/openai.ts        ← analyzeTicket() adapter
    ├── mock-data.ts              ← 180 seeded tickets
    ├── types.ts                  ← all shared types incl. TicketAnalysis
    └── utils.ts
```

---

## How to Resume

When returning to this project, say:
> "I am back, continue from PROJECT_STATUS.md"

Claude will load this file and continue from **Immediate Next Steps** above without re-planning.
