@AGENTS.md

# SupportOps AI

AI-powered Support Operations intelligence platform. Turns support ticket data into actionable insights for decision-makers — not a ticketing tool, not an agent-reply system.

> **To resume after a break:** read `PROJECT_STATUS.md` first. It contains the exact next step, current blocker, and full roadmap state.

---

## Project Goals (Learning Milestones)
- Product Management
- APIs
- AI Agents
- MCP Integration
- Knowledge Management
- Process Improvement

## Target Users
- Support Managers · Support Operations Teams · Product Managers · Customer Success Teams

## Tech Stack
- Next.js 16 (App Router) + React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui + Recharts
- OpenAI API (GPT-4o mini)

## Principles
- Production-ready code
- Modular architecture — adapter pattern for all external services
- AI-first design
- Data-driven decision making
- MVP-first development

---

## Current Phase
**Phase 2 — OpenAI Integration** (in progress — blocked on API key)

## Pages
| Route | Status | Description |
|---|---|---|
| `/dashboard` | ✅ Done | Stats, charts, anomaly alerts, AI insight preview |
| `/tickets` | ✅ Done | 180 mock tickets, filterable/sortable table |
| `/analysis` | ✅ Done | Trend charts, anomaly alerts, insights feed |
| `/insights` | ✅ Done | Product feedback, KB gap suggestions |
| `/analyze` | ✅ Done | Paste-a-ticket → GPT analysis |

## Key Files
| File | Purpose |
|---|---|
| `PROJECT_STATUS.md` | Current progress, blockers, next steps — read this to resume |
| `lib/adapters/openai.ts` | `analyzeTicket()` — GPT-4o mini, JSON mode |
| `app/api/analyze/route.ts` | POST /api/analyze — server-side, key never exposed to client |
| `lib/mock-data.ts` | 180 seeded mock tickets (all data is currently mock) |
| `lib/types.ts` | All shared types including `TicketAnalysis` |
| `.env.local` | `OPENAI_API_KEY=` — never commit this file |

## Future Roadmap
| Phase | Item | Status |
|---|---|---|
| 2 | OpenAI Integration | 🔄 In progress |
| 3 | AI Agents (Ticket, KB, Feedback, Escalation) | Planned |
| 4 | Product Insights Engine | Planned |
| 5 | Supabase Database (replaces mock data) | Planned |
| 6 | MCP Integration | Planned |
| 7 | Production Deployment (Vercel) | Planned |

---

## Conventions
- New page: `app/<route>/page.tsx` (server component) + `components/<route>/<Name>View.tsx` (client component)
- New external service: create adapter in `lib/adapters/`
- API routes: `app/api/<name>/route.ts`
- Never expose `OPENAI_API_KEY` client-side — always via route handler
- All mock data lives in `lib/mock-data.ts`
