# SupportOps AI

A production-ready AI-powered support intelligence platform. Turns high-volume support ticket data into actionable insights — helping support managers, ops teams, product managers, and customer success teams make better decisions.

Built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4.

---

## Features

- **Dashboard** — Key metrics, ticket volume trends, category breakdown, anomaly alerts, and the latest AI-generated insight summary
- **Ticket Intelligence** — Filterable, sortable table of AI-classified tickets with sentiment, priority, category, and confidence scores
- **AI Analysis** — Trend detection, anomaly alerts, radar chart, weekly trends, and an interactive AI insights feed
- **Product Insights** — Extracted feature requests, bugs, and pain points from support tickets; KB gap suggestions with accept/dismiss actions

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI Components | shadcn/ui + Radix UI |
| Charts | Recharts |
| Icons | Lucide React |
| Fonts | Geist (via next/font) |

---

## Getting Started

### Prerequisites

- Node.js 18.18 or later
- npm 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/bentuchman/supportops-ai.git
cd supportops-ai/supportops-ai

# Install dependencies
npm install
```

### Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The app redirects to `/dashboard` by default.

### Build for Production

```bash
npm run build
npm run start
```

### Type Checking

```bash
npx tsc --noEmit
```

---

## Project Structure

```
supportops-ai/
├── app/
│   ├── layout.tsx          # Root layout (fonts, metadata)
│   ├── page.tsx            # Redirects to /dashboard
│   ├── dashboard/page.tsx  # Dashboard page
│   ├── tickets/page.tsx    # Ticket Intelligence page
│   ├── analysis/page.tsx   # AI Analysis page
│   └── insights/page.tsx   # Product Insights page
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx    # Page wrapper with sidebar
│   │   └── Sidebar.tsx     # Navigation sidebar
│   ├── dashboard/
│   │   └── DashboardView.tsx
│   ├── tickets/
│   │   └── TicketsView.tsx
│   ├── analysis/
│   │   └── AnalysisView.tsx
│   └── insights/
│       └── InsightsView.tsx
└── lib/
    ├── types.ts            # TypeScript types
    ├── mock-data.ts        # Realistic mock data (180 tickets)
    └── utils.ts            # cn(), formatDate(), formatRelativeTime()
```

---

## Architecture Notes

### Integration Adapter Pattern
All external dependencies (ticket sources, AI providers, notifications) are designed as swappable interfaces. The MVP ships with mock data. Real integrations (Zendesk, OpenAI, Resend) are added by implementing the adapter interface — no core logic changes required.

### Mock Data
`lib/mock-data.ts` seeds 180 realistic tickets across 8 categories with varied sentiment, priority, and customer profiles. All analytics, trend detection, and insights run on this stored data — the full product works end-to-end with no external APIs required.

### Planned Integrations (Post-MVP)
- **Zendesk** — webhook ingestion + historical backfill
- **OpenAI API** — GPT-4o for classification, insight generation, embeddings
- **Resend** — transactional email for daily/weekly digests
- **CRM systems** — HubSpot, Salesforce account-level ticket data

---

## Pages

| Route | Page |
|---|---|
| `/` | Redirects to `/dashboard` |
| `/dashboard` | Overview metrics, volume chart, anomaly alerts, latest insight |
| `/tickets` | Filterable ticket table with AI classifications |
| `/analysis` | Trend charts, anomaly alerts, AI insights feed |
| `/insights` | Product feedback extraction, KB gap suggestions |

---

## License

MIT
