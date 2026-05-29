# SupportOps AI — Development Handoff
> Quick-start guide for resuming development

---

## Where we are

**90% complete. Build is clean. Next task is Phase 4F.**

The product is a fully functional AI-native support operations platform:
- 7-page dark-mode app (Next.js 16, TypeScript, Tailwind CSS 4)
- 4-agent AI pipeline (Ticket Analysis → Escalation + Product Feedback + KB, in parallel)
- RAG Knowledge Base (pgvector, semantic search, auto-generation)
- 19-tool MCP server for Claude Desktop integration
- Supabase connected (3 tables, live data)
- Zendesk integration built (not yet configured)

---

## To resume immediately

### 1. Start the dev server
```bash
cd supportops-ai
npm run dev
```
App runs at http://localhost:3000

### 2. Verify the system is healthy
```
GET http://localhost:3000/api/health
```
Expected: `{ "configured": true, "healthy": true, "tables": [...] }`

### 3. Next task: Phase 4F

**Goal**: Redesign the Overview page into a Monday.com-style action-oriented workspace.

**Single file to change**: `components/overview/OverviewView.tsx`

**What changes**:
- Replace 12 KPI cards (3 rows) with a condensed 1-row Metrics Bar
- Promote AI Action Center from sidebar widget → full-width "AI Work Queue" at top
- Work Queue groups items by priority: Critical / High / Medium / Low
- Each item: title, signals, why-generated, primary CTA, secondary link
- Remove Ticket Volume chart from Overview (already on Analytics page)
- No backend changes needed

**Prompt to use**:
> "Implement Phase 4F. Redesign the Overview page information architecture inspired by Monday.com. Make the AI Work Queue the primary workspace (full width, top of page). Replace the 12 KPI cards with a condensed Metrics Bar (single horizontal row). Remove the chart (it belongs in Analytics). Keep all data fetches the same — only change the JSX layout and component structure in OverviewView.tsx. Use the existing dark mode design system. Run build after implementation."

---

## Critical things to do before deployment

1. **Rotate OpenAI API key** — exposed in chat history
   - Go to: platform.openai.com → API Keys
   - Revoke old, create new, update `.env.local`

2. **Rotate Supabase service_role key** — exposed in chat history
   - Go to: supabase.com → your project → Settings → API → Regenerate
   - Update `.env.local`

3. **Fix hnsw vector index** — currently using JS fallback for vector search
   ```sql
   -- Run in Supabase SQL Editor
   DROP INDEX IF EXISTS idx_kb_articles_embedding;
   CREATE INDEX idx_kb_articles_embedding ON kb_articles USING hnsw (embedding vector_cosine_ops);
   ```

4. **Configure Zendesk** (when ready) — add to `.env.local`:
   ```
   ZENDESK_SUBDOMAIN=yourcompany
   ZENDESK_EMAIL=admin@yourcompany.com
   ZENDESK_API_TOKEN=your-token
   ```

---

## Environment variables

File: `supportops-ai/.env.local`

```bash
OPENAI_API_KEY=sk-proj-...              # ROTATE THIS
NEXT_PUBLIC_SUPABASE_URL=https://pswzgzovofaziowomynd.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...        # ROTATE THIS
# Optional (Zendesk not yet configured):
# ZENDESK_SUBDOMAIN=
# ZENDESK_EMAIL=
# ZENDESK_API_TOKEN=
# ZENDESK_WEBHOOK_SECRET=
```

---

## Key file locations

| What | Where |
|---|---|
| Page components | `components/{overview,analyze,workflow,agents,analytics,kb,pm-insights,settings}/` |
| AI agents (prompts) | `lib/adapters/openai.ts` |
| Supabase client | `lib/supabase.ts` |
| DB operations | `lib/db/{tickets,insights,kb}.ts` |
| KB embeddings | `lib/adapters/embeddings.ts` |
| MCP server entry | `mcp/src/index.ts` |
| MCP tools | `mcp/src/tools/{ticket,kb,analytics,agent}-tools.ts` |
| MCP skills | `mcp/src/skills/{triage,kb-gap,pm-brief}.ts` |
| Schema SQL | `supabase/schema.sql` |
| Seed KB articles (15) | `lib/kb-articles.ts` |
| Seed insights data (20 tickets) | `lib/seed-insights.ts` |
| Full architecture | `PROJECT_STATE.md` |

---

## Architecture in one paragraph

Next.js 16 (App Router) frontend with 7 pages. All AI runs server-side via Next.js API routes calling OpenAI GPT-4o-mini. Supabase stores tickets (with JSONB agent outputs), product insights, and KB articles (with pgvector embeddings). The MCP server (`mcp/dist/index.js`) exposes 19 tools to Claude Desktop via stdio. The KB uses RAG: ticket text is embedded, compared against `kb_articles.embedding`, and GPT uses the retrieved articles as context before suggesting gaps. Zendesk integration is built (`/api/zendesk/import`, `/api/webhooks/zendesk`) but credentials aren't configured yet.

---

## Design system rules

- **Never use `bg-white`** — use `bg-[#111111]` for cards
- **Never use `border-gray-100`** — use `border-[#2a2a2a]`
- **Never use `text-gray-900`** — use `text-[#ededed]`
- **No `dark:` Tailwind classes** — all colors are hardcoded dark values
- **Semantic badges**: `bg-{color}-500/10 text-{color}-400 border-{color}-500/20`
- **Skeleton loaders**: use `animate-pulse` + `bg-[#1a1a1a]` shapes
- **Mobile sidebar**: handled by AppShell state → Sidebar `open` prop

---

## How the 4-agent pipeline works

```
POST /api/agents/run { agentId: "ticket-analysis", ticketText }
  → analyzeTicket(text) → TicketAnalysis (with confidence %)

POST /api/agents/run { agentId: "escalation", ticketText, analysisContext: <above> }
  → runEscalationAgent(text, analysis) → EscalationAgentOutput

POST /api/agents/run { agentId: "product-feedback", ticketText, analysisContext }
  → runProductFeedbackAgent(text, analysis) → ProductFeedbackAgentOutput
    (bugs[], featureRequests[], painPoints[], opportunities[])

POST /api/agents/run { agentId: "knowledge-base", ticketText, analysisContext }
  → RAG search first → runKBAgent(text + article context, analysis) → KBAgentOutput
```

Steps 2–4 run in parallel after step 1 completes. Full results saved to `tickets` table.

---

## Remaining phases at a glance

| Phase | What | Effort |
|---|---|---|
| **4F** (next) | Overview redesign — Monday.com work queue | 1 file, ~3 hours |
| **4G** | Dashboard simplification, polish | ~1 day |
| **5** | Zendesk activation, Slack alerts, PM hub | ~2 weeks |
| **6** | Scheduled agents, autonomous actions, audit trail | ~3 weeks |
