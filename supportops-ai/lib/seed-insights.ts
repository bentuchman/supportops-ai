/**
 * Seed data: pre-computed ProductFeedbackAgentOutput for 20 realistic tickets.
 * In Phase 5 this file is replaced by a Supabase query — the aggregator below
 * stays unchanged.
 */

import {
  ProductFeedbackAgentOutput,
  ProductInsights,
  InsightTrend,
  InsightImpact,
} from "@/lib/types";

const SEED_FEEDBACK: ProductFeedbackAgentOutput[] = [
  // ─── Auth cluster ──────────────────────────────────────────────────────────
  {
    bugs: [{ title: "Google login broken post-update", description: "Google OAuth stopped working for a subset of users after the last authentication service update." }],
    featureRequests: [{ title: "Microsoft SSO login support", description: "Customer requests Microsoft/Azure AD login as an alternative to Google for their enterprise org." }],
    painPoints: [],
    opportunities: [{ title: "Expand SSO provider coverage", description: "Adding Microsoft and other enterprise identity providers directly unblocks enterprise sales." }],
    productArea: "Authentication", priority: "high",
    themes: ["sso", "oauth"], pmSummary: "Auth breakage plus FR for MSFT SSO.", confidence: 95,
  },
  {
    bugs: [{ title: "Google OAuth intermittent failures", description: "Several users report random Google login failures requiring page refresh to resolve." }],
    featureRequests: [{ title: "Microsoft SSO login support", description: "Another enterprise customer requesting Microsoft login as a prerequisite for procurement." }],
    painPoints: [{ title: "No fallback login option during SSO outage", description: "When SSO fails there is no way to log in with email/password, completely locking users out." }],
    opportunities: [{ title: "Invest in auth resilience and provider breadth", description: "Single-provider dependence creates risk and limits enterprise eligibility." }],
    productArea: "Authentication", priority: "high",
    themes: ["sso", "oauth", "fallback"], pmSummary: "Repeated auth failures and SSO lock-in risk.", confidence: 91,
  },
  {
    bugs: [],
    featureRequests: [{ title: "Microsoft SSO login support", description: "Third enterprise prospect blocked from purchasing due to lack of Microsoft AD integration." }],
    painPoints: [{ title: "Only one SSO provider supported", description: "Customers with Microsoft-only environments cannot use the product at all." }],
    opportunities: [{ title: "Unlock enterprise segment with multi-provider SSO", description: "3 deals blocked by this single gap. MSFT SSO alone could unlock ~$120k ARR." }],
    productArea: "Authentication", priority: "critical",
    themes: ["sso", "enterprise"], pmSummary: "3 lost deals due to missing MSFT SSO.", confidence: 98,
  },
  {
    bugs: [],
    featureRequests: [
      { title: "Magic link / passwordless login", description: "Customer wants email magic links for their less technical team members." },
      { title: "Microsoft SSO login support", description: "Requesting Microsoft login alongside Google for mixed-identity org." },
    ],
    painPoints: [{ title: "Password reset flow too many steps", description: "Password reset requires 5 steps. Customers abandon it and contact support instead." }],
    opportunities: [{ title: "Modernise authentication experience", description: "Passwordless + multi-provider would reduce auth support tickets by an estimated 60%." }],
    productArea: "Authentication", priority: "medium",
    themes: ["sso", "passwordless", "ux"], pmSummary: "Demand for modern auth patterns growing.", confidence: 88,
  },

  // ─── Export cluster ────────────────────────────────────────────────────────
  {
    bugs: [{ title: "CSV exports silently producing empty files", description: "Export completes without error but file is empty. Started after the v2.4.1 deployment." }],
    featureRequests: [{ title: "Scheduled recurring exports", description: "Customer wants daily/weekly exports emailed automatically to their data team." }],
    painPoints: [{ title: "No progress indicator or error message during export", description: "Export runs for minutes then delivers an empty file with no explanation." }],
    opportunities: [{ title: "Export pipeline reliability and automation", description: "Reliable, scheduled exports are the single most requested workflow automation." }],
    productArea: "Data Export", priority: "critical",
    themes: ["csv", "export", "scheduling"], pmSummary: "Silent export failure blocking data workflows.", confidence: 97,
  },
  {
    bugs: [{ title: "CSV export times out after 30 seconds", description: "Any export over 5,000 rows hits a 30s server timeout and fails silently." }],
    featureRequests: [{ title: "Scheduled recurring exports", description: "Needs automatic weekly export to S3 bucket for data pipeline." }],
    painPoints: [{ title: "No export size limit documentation", description: "Users don't know there's a 5k row limit until they hit it." }],
    opportunities: [{ title: "Async export pipeline with large-file support", description: "Moving to async processing removes the timeout constraint and enables scheduling." }],
    productArea: "Data Export", priority: "high",
    themes: ["csv", "export", "async"], pmSummary: "Export timeout plus undocumented limits.", confidence: 93,
  },
  {
    bugs: [{ title: "CSV exports silently producing empty files", description: "Second report of empty CSV exports. CTO flagged this as blocking their Monday board reporting." }],
    featureRequests: [{ title: "PDF report export", description: "Needs to export the main dashboard as a PDF for weekly stakeholder email." }],
    painPoints: [{ title: "Export modal requires too many steps", description: "Setting up a date range filter requires 4 modal screens. Confusing and slow." }],
    opportunities: [{ title: "Redesign export UX for one-click workflows", description: "Streamlined export with saved templates would reduce export-related support by ~40%." }],
    productArea: "Data Export", priority: "high",
    themes: ["csv", "pdf", "ux"], pmSummary: "Export reliability + UX friction compounding.", confidence: 94,
  },
  {
    bugs: [],
    featureRequests: [
      { title: "Scheduled recurring exports", description: "Automate Monday morning export to be emailed to 8 team members." },
      { title: "PDF report export", description: "PDF version of weekly summary report for executive distribution." },
    ],
    painPoints: [{ title: "No way to share dashboard views with non-users", description: "Stakeholders who don't have accounts can't receive dashboard data." }],
    opportunities: [{ title: "Build a reporting and distribution layer", description: "Scheduled exports + PDF + shareable links would make the product useful for non-logged-in stakeholders." }],
    productArea: "Reporting", priority: "high",
    themes: ["pdf", "scheduling", "sharing"], pmSummary: "Multiple reporting distribution FRs from one customer.", confidence: 90,
  },
  {
    bugs: [{ title: "CSV exports silently producing empty files", description: "Third confirmed report. Data team blocked for 3 days. Escalated to CTO." }],
    featureRequests: [{ title: "Scheduled recurring exports", description: "Recurring exports would reduce manual work and avoid relying on the broken ad-hoc export." }],
    painPoints: [{ title: "Slow export performance on large datasets", description: "250k row exports take 8+ minutes with no progress indication." }],
    opportunities: [{ title: "Position export reliability as enterprise differentiator", description: "Reliable, fast, scheduled exports are table stakes for enterprise data workflows." }],
    productArea: "Data Export", priority: "critical",
    themes: ["csv", "performance", "scheduling"], pmSummary: "Third empty export report. CTO escalation. Critical.", confidence: 99,
  },

  // ─── API / Developer cluster ───────────────────────────────────────────────
  {
    bugs: [{ title: "429 rate limit errors on production sync", description: "Automated sync job getting 40% error rate without changes on their end. Business plan customer." }],
    featureRequests: [{ title: "API usage dashboard with rate limit visibility", description: "Developers need to see current usage vs. quota in real time to manage their integrations." }],
    painPoints: [{ title: "No warning before hitting API rate limits", description: "429 errors appear without any prior warning, causing production failures for automated workflows." }],
    opportunities: [{ title: "Developer experience: API observability layer", description: "Usage dashboard + proactive alerts would reduce API-related support tickets significantly." }],
    productArea: "API", priority: "critical",
    themes: ["rate-limiting", "api", "devex"], pmSummary: "Production 429 errors blocking customer automation.", confidence: 95,
  },
  {
    bugs: [{ title: "Webhook events failing to deliver", description: "Webhook deliveries silently failing for custom payload formats. No retry or error notification." }],
    featureRequests: [{ title: "Configurable webhook retry policy", description: "Needs exponential backoff retries with configurable max attempts and failure notifications." }],
    painPoints: [{ title: "No webhook delivery status log", description: "Impossible to tell if webhooks are being delivered or failing without logging into receiving server." }],
    opportunities: [{ title: "Robust webhook infrastructure with observability", description: "Reliable webhooks are the backbone of customer integrations. Failures here cause cascading incidents." }],
    productArea: "Integrations", priority: "high",
    themes: ["webhooks", "reliability", "devex"], pmSummary: "Silent webhook failures breaking integrations.", confidence: 92,
  },
  {
    bugs: [],
    featureRequests: [{ title: "API usage dashboard with rate limit visibility", description: "Second request for a real-time API usage view. Developer team managing 3 integrations." }],
    painPoints: [
      { title: "No warning before hitting API rate limits", description: "Second report. Customer only discovers quota exhaustion when integrations start failing." },
      { title: "API documentation lacks working examples", description: "Reference docs exist but no runnable examples for common use cases like pagination and filtering." },
    ],
    opportunities: [{ title: "API platform investment signals developer growth", description: "Multiple DX requests suggest the API customer segment is growing and underserved." }],
    productArea: "API", priority: "medium",
    themes: ["rate-limiting", "docs", "api"], pmSummary: "DX gaps showing up across API customer segment.", confidence: 87,
  },

  // ─── Onboarding cluster ────────────────────────────────────────────────────
  {
    bugs: [],
    featureRequests: [{ title: "Interactive guided setup wizard", description: "Step-by-step setup wizard to replace current documentation-heavy onboarding." }],
    painPoints: [
      { title: "Initial configuration too complex for non-technical users", description: "Takes 3+ support tickets to complete initial setup. Users give up and churn in week 1." },
      { title: "No default templates to start from", description: "Blank slate onboarding requires users to build everything from scratch." },
    ],
    opportunities: [{ title: "Self-serve onboarding overhaul", description: "A guided wizard could cut first-week churn by 30% based on current drop-off patterns." }],
    productArea: "Onboarding", priority: "high",
    themes: ["onboarding", "wizard", "templates"], pmSummary: "Onboarding complexity driving week-1 churn.", confidence: 94,
  },
  {
    bugs: [],
    featureRequests: [
      { title: "Interactive guided setup wizard", description: "A Loom-style interactive walkthrough for the first login experience." },
      { title: "Video tutorial library", description: "Short 2-3 minute video walkthroughs for each major feature." },
    ],
    painPoints: [{ title: "No in-app help or contextual guidance", description: "Users struggle without any in-product tooltips, hints, or help panels." }],
    opportunities: [{ title: "In-product education layer", description: "Contextual help + video tutorials would reduce onboarding tickets and increase feature adoption." }],
    productArea: "Onboarding", priority: "medium",
    themes: ["onboarding", "education", "ux"], pmSummary: "Multiple education gap FRs from new accounts.", confidence: 89,
  },
  {
    bugs: [],
    featureRequests: [{ title: "Interactive guided setup wizard", description: "Customer abandoned setup twice. A wizard would have guided them through the required steps." }],
    painPoints: [
      { title: "Initial configuration too complex for non-technical users", description: "Marketing manager couldn't complete setup. Required engineering involvement." },
    ],
    opportunities: [{ title: "Segment onboarding by user role", description: "A non-technical track vs. admin track would reduce friction for the majority of users." }],
    productArea: "Onboarding", priority: "high",
    themes: ["onboarding", "wizard", "personas"], pmSummary: "Non-technical user persona completely underserved.", confidence: 91,
  },

  // ─── Dashboard/Reporting cluster ──────────────────────────────────────────
  {
    bugs: [{ title: "Trend charts not rendering on Firefox", description: "All charts on the main dashboard show blank placeholders in Firefox 121+. Chrome unaffected." }],
    featureRequests: [{ title: "Custom dashboard builder", description: "Customer wants to build a custom view showing only their 4 key metrics without the default layout." }],
    painPoints: [{ title: "Default dashboard not customisable", description: "Dashboard is fixed. Different teams need different metrics but can't configure their own views." }],
    opportunities: [{ title: "Configurable analytics layer", description: "A custom dashboard builder would increase daily active usage and differentiate against rigid competitors." }],
    productArea: "Dashboard", priority: "high",
    themes: ["dashboard", "customisation", "charts"], pmSummary: "Firefox chart bug plus strong custom dashboard demand.", confidence: 92,
  },
  {
    bugs: [],
    featureRequests: [
      { title: "Custom dashboard builder", description: "PM team wants drag-and-drop widgets to build their own leadership-facing dashboard." },
      { title: "PDF report export", description: "Export current dashboard state as a PDF for investor reporting." },
    ],
    painPoints: [{ title: "Dashboard doesn't remember layout preferences", description: "Every session resets to default view. No persistence of custom sorting or filters." }],
    opportunities: [{ title: "Analytics expansion for PM and leadership use cases", description: "Custom dashboards + PDF export + layout persistence would make this the reporting hub for leadership." }],
    productArea: "Dashboard", priority: "medium",
    themes: ["dashboard", "pdf", "persistence"], pmSummary: "Multiple dashboard customisation requests from PM personas.", confidence: 88,
  },

  // ─── Billing cluster ──────────────────────────────────────────────────────
  {
    bugs: [{ title: "Invoice total incorrect for annual plan", description: "Customer was charged monthly rate × 12 instead of the discounted annual price. $340 overcharge." }],
    featureRequests: [{ title: "Annual billing option with discount", description: "Customer wants to prepay annually at a discount to simplify their AP process." }],
    painPoints: [{ title: "No billing history or invoice download", description: "Finance team cannot download past invoices from the portal. Must email support each time." }],
    opportunities: [{ title: "Self-serve billing portal", description: "Invoice download, plan management, and payment method updates would eliminate ~20% of support tickets." }],
    productArea: "Billing", priority: "high",
    themes: ["billing", "annual", "invoices"], pmSummary: "Billing overcharge plus missing self-serve billing features.", confidence: 96,
  },
  {
    bugs: [],
    featureRequests: [
      { title: "Annual billing option with discount", description: "Second request for annual billing. Customer's procurement process requires annual contracts." },
      { title: "Pricing calculator for custom seat counts", description: "Cannot estimate cost before contacting sales for custom seat tiers." },
    ],
    painPoints: [{ title: "Pricing unclear for mid-market seat counts", description: "Pricing page only shows 5-seat and 50-seat options. 20-seat customers have no clear price." }],
    opportunities: [{ title: "Transparent pricing and self-serve upgrade flow", description: "Pricing clarity and self-serve annual contracts would reduce sales friction and increase conversion." }],
    productArea: "Billing", priority: "medium",
    themes: ["billing", "pricing", "annual"], pmSummary: "Pricing opacity and annual billing gaps blocking mid-market.", confidence: 90,
  },
];

// ─── Aggregation function ─────────────────────────────────────────────────────
// Pure function — deterministic aggregation with no API calls.
// Replace `SEED_FEEDBACK` with a DB query in Phase 5.

export function getProductInsights(): Omit<ProductInsights, "executiveSummary"> {
  // ── Aggregate pain points ──────────────────────────────────────────────────
  const ppMap = new Map<string, { count: number; description: string; productArea: string; trend: ProductInsights["painPoints"][number]["trend"]; trendPercent: number }>();

  const ppNorm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

  // Manual cluster keys matching the seed titles
  const PP_CLUSTERS: Record<string, { key: string; trend: "rising" | "stable" | "falling"; trendPercent: number }> = {
    "no progress indicator or error message during export": { key: "pp-export-feedback", trend: "rising", trendPercent: 127 },
    "export modal requires too many steps": { key: "pp-export-feedback", trend: "rising", trendPercent: 127 },
    "slow export performance on large datasets": { key: "pp-export-feedback", trend: "rising", trendPercent: 127 },
    "no way to share dashboard views with non-users": { key: "pp-sharing", trend: "stable", trendPercent: 0 },
    "no warning before hitting api rate limits": { key: "pp-rate-limit", trend: "rising", trendPercent: 64 },
    "initial configuration too complex for non-technical users": { key: "pp-onboarding", trend: "stable", trendPercent: 12 },
    "no in-app help or contextual guidance": { key: "pp-onboarding", trend: "stable", trendPercent: 12 },
    "no fallback login option during sso outage": { key: "pp-auth", trend: "rising", trendPercent: 85 },
    "only one sso provider supported": { key: "pp-auth", trend: "rising", trendPercent: 85 },
    "api documentation lacks working examples": { key: "pp-docs", trend: "stable", trendPercent: 0 },
    "webhook events failing to deliver": { key: "pp-webhook", trend: "rising", trendPercent: 43 },
    "no webhook delivery status log": { key: "pp-webhook", trend: "rising", trendPercent: 43 },
    "default dashboard not customisable": { key: "pp-dashboard", trend: "stable", trendPercent: 5 },
    "dashboard doesnt remember layout preferences": { key: "pp-dashboard", trend: "stable", trendPercent: 5 },
    "no billing history or invoice download": { key: "pp-billing", trend: "stable", trendPercent: 0 },
    "pricing unclear for mid-market seat counts": { key: "pp-billing", trend: "stable", trendPercent: 0 },
    "no export size limit documentation": { key: "pp-export-feedback", trend: "rising", trendPercent: 127 },
    "password reset flow too many steps": { key: "pp-auth", trend: "rising", trendPercent: 85 },
  };

  for (const output of SEED_FEEDBACK) {
    for (const pp of output.painPoints) {
      const norm = ppNorm(pp.title);
      const cluster = Object.entries(PP_CLUSTERS).find(([k]) => norm.includes(k.slice(0, 20)));
      const key = cluster ? cluster[1].key : `pp-${norm.slice(0, 20)}`;
      const meta = cluster ? cluster[1] : { trend: "stable" as const, trendPercent: 0 };
      const existing = ppMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        ppMap.set(key, { count: 1, description: pp.description, productArea: output.productArea, ...meta });
      }
    }
  }

  // ── Aggregate feature requests ────────────────────────────────────────────
  const frMap = new Map<string, { count: number; description: string; productArea: string; priorityScore: number }>();

  const FR_CLUSTERS: Record<string, { key: string; priorityScore: number }> = {
    "scheduled recurring exports": { key: "fr-scheduled-exports", priorityScore: 88 },
    "microsoft sso login support": { key: "fr-msft-sso", priorityScore: 84 },
    "interactive guided setup wizard": { key: "fr-onboarding-wizard", priorityScore: 76 },
    "api usage dashboard with rate limit visibility": { key: "fr-api-dashboard", priorityScore: 72 },
    "custom dashboard builder": { key: "fr-custom-dashboard", priorityScore: 67 },
    "pdf report export": { key: "fr-pdf-export", priorityScore: 61 },
    "annual billing option with discount": { key: "fr-annual-billing", priorityScore: 55 },
    "configurable webhook retry policy": { key: "fr-webhook-retry", priorityScore: 53 },
    "magic link  passwordless login": { key: "fr-passwordless", priorityScore: 48 },
    "pricing calculator for custom seat counts": { key: "fr-pricing-calc", priorityScore: 44 },
    "video tutorial library": { key: "fr-video-tutorials", priorityScore: 42 },
  };

  for (const output of SEED_FEEDBACK) {
    for (const fr of output.featureRequests) {
      const norm = ppNorm(fr.title);
      const cluster = Object.entries(FR_CLUSTERS).find(([k]) => norm.includes(k.slice(0, 20)));
      const key = cluster ? cluster[1].key : `fr-${norm.slice(0, 20)}`;
      const score = cluster ? cluster[1].priorityScore : 40;
      const existing = frMap.get(key);
      if (existing) {
        existing.count += 1;
        existing.priorityScore = Math.min(100, existing.priorityScore + 3);
      } else {
        frMap.set(key, { count: 1, description: fr.description, productArea: output.productArea, priorityScore: score });
      }
    }
  }

  // Convert to sorted arrays
  const painPoints = [...ppMap.entries()]
    .map(([id, v]) => ({ id, title: id.replace("pp-", "").replace(/-/g, " "), ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  const featureRequests = [...frMap.entries()]
    .map(([id, v]) => ({
      id,
      title: id.replace("fr-", "").replace(/-/g, " "),
      ...v,
    }))
    .sort((a, b) => b.count - a.count || b.priorityScore - a.priorityScore)
    .slice(0, 8);

  // Fix titles to be readable (replace key slugs with real descriptions from first occurrence)
  const ppTitles: Record<string, string> = {
    "pp-export-feedback": "Export failures, UX friction & no error feedback",
    "pp-rate-limit": "No API rate limit warnings before 429 errors",
    "pp-onboarding": "Initial setup too complex for non-technical users",
    "pp-auth": "SSO limitations & login reliability issues",
    "pp-webhook": "Webhook delivery failures with no status visibility",
    "pp-dashboard": "Dashboard not customisable or persistent",
    "pp-docs": "API documentation lacks working examples",
    "pp-billing": "Billing transparency and self-serve gaps",
    "pp-sharing": "No way to share data with non-account users",
  };

  const frTitles: Record<string, string> = {
    "fr-scheduled-exports": "Scheduled & automated recurring exports",
    "fr-msft-sso": "Microsoft SSO / Azure AD login",
    "fr-onboarding-wizard": "Interactive guided onboarding wizard",
    "fr-api-dashboard": "API usage dashboard & rate limit alerts",
    "fr-custom-dashboard": "Custom dashboard builder",
    "fr-pdf-export": "PDF report export",
    "fr-annual-billing": "Annual billing option with discount",
    "fr-webhook-retry": "Configurable webhook retry policy",
    "fr-passwordless": "Magic link / passwordless login",
    "fr-pricing-calc": "Pricing calculator for seat tiers",
    "fr-video-tutorials": "In-product video tutorial library",
  };

  const resolvedPPs = painPoints.map((pp) => ({ ...pp, title: ppTitles[pp.id] ?? pp.title }));
  const resolvedFRs = featureRequests.map((fr) => ({ ...fr, title: frTitles[fr.id] ?? fr.title }));

  // ── Trending issues (bugs growing fastest) ────────────────────────────────
  const trendingIssues = [
    {
      id: "ti-csv",
      title: "CSV export silent failures",
      description: "Exports complete without error but produce empty or truncated files. 3 separate CTO-level escalations in 7 days. Correlates with v2.4.1 deployment.",
      growthPercent: 127,
      ticketCount: 5,
      productArea: "Data Export",
      severity: "critical" as const,
    },
    {
      id: "ti-google-sso",
      title: "Google login broken",
      description: "Google OAuth failing for a subset of users after the authentication service update. Random failures suggest a session-handling race condition.",
      growthPercent: 85,
      ticketCount: 4,
      productArea: "Authentication",
      severity: "high" as const,
    },
    {
      id: "ti-429",
      title: "API 429 rate limit errors",
      description: "Business plan customers hitting rate limits unexpectedly. Automated workflows failing in production. Possible undocumented quota change in the last release.",
      growthPercent: 64,
      ticketCount: 3,
      productArea: "API",
      severity: "high" as const,
    },
    {
      id: "ti-webhook",
      title: "Webhook delivery failures",
      description: "Custom payload webhooks failing silently with no retry or notification. Customers discovering failures only when checking their receiving systems hours later.",
      growthPercent: 43,
      ticketCount: 2,
      productArea: "Integrations",
      severity: "medium" as const,
    },
  ];

  // ── Product opportunities ─────────────────────────────────────────────────
  const opportunities = [
    {
      id: "opp-exports",
      title: "Build a best-in-class export experience",
      description: "Export is simultaneously the most broken, most complained-about, and most requested feature area. A single sprint addressing reliability, async processing, scheduling, and UX clarity could eliminate an estimated 35% of all support tickets.",
      businessImpact: "critical" as const,
      userImpact: "critical" as const,
      signalCount: 11,
      relatedAreas: ["Data Export", "Reporting"],
    },
    {
      id: "opp-auth",
      title: "Expand SSO to unlock enterprise growth",
      description: "Microsoft SSO is explicitly requested by 4 separate customers, at least 3 of whom are blocked from purchasing. This is a direct revenue unlock, not a quality-of-life improvement. Single engineering sprint estimated to unlock ~$120–180k ARR.",
      businessImpact: "critical" as const,
      userImpact: "high" as const,
      signalCount: 7,
      relatedAreas: ["Authentication"],
    },
    {
      id: "opp-onboarding",
      title: "Redesign onboarding to reduce week-1 churn",
      description: "New user setup complexity is the leading cause of week-1 churn. 3 separate tickets from customers who required multiple support interactions before becoming productive. A guided wizard with role-based tracks would cut first-week drop-off and support contacts.",
      businessImpact: "high" as const,
      userImpact: "critical" as const,
      signalCount: 6,
      relatedAreas: ["Onboarding"],
    },
    {
      id: "opp-devex",
      title: "Invest in developer experience infrastructure",
      description: "API rate limit visibility, webhook reliability, and documentation gaps are creating friction across the developer segment. A focused DX sprint — usage dashboard, webhook logs, working code examples — would reduce API-related tickets and accelerate integration adoption.",
      businessImpact: "high" as const,
      userImpact: "high" as const,
      signalCount: 5,
      relatedAreas: ["API", "Integrations"],
    },
    {
      id: "opp-reporting",
      title: "Build reporting tools for leadership use cases",
      description: "Custom dashboards, PDF export, and scheduled distribution are converging into a clear 'leadership reporting' use case. Addressing these together would make the product indispensable for PMs and executives — not just analysts.",
      businessImpact: "high" as const,
      userImpact: "medium" as const,
      signalCount: 4,
      relatedAreas: ["Dashboard", "Reporting"],
    },
  ];

  return {
    painPoints: resolvedPPs,
    featureRequests: resolvedFRs,
    trendingIssues,
    opportunities,
    ticketsAnalyzed: SEED_FEEDBACK.length,
    periodLabel: "May 2026",
  };
}

// ─── Real-data aggregator ─────────────────────────────────────────────────────
// Called when DB tickets exist. Groups by the first 28 chars of the lowercase
// title — good enough to cluster minor GPT phrasing variations without
// requiring embeddings.

function clusterKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim()
    .slice(0, 28);
}

function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function aggregateFromFeedbackOutputs(
  outputs: ProductFeedbackAgentOutput[]
): Omit<ProductInsights, "executiveSummary"> {
  if (outputs.length === 0) return getProductInsights();

  type Bucket = { title: string; count: number; description: string; productArea: string };

  const ppMap = new Map<string, Bucket>();
  const frMap = new Map<string, Bucket & { priorityScore: number }>();
  const bugMap = new Map<string, Bucket>();
  const oppMap = new Map<string, Bucket>();

  for (const output of outputs) {
    const baseScore: Record<string, number> = {
      critical: 82, high: 70, medium: 56, low: 40,
    };
    const score = baseScore[output.priority] ?? 55;

    for (const pp of output.painPoints) {
      const k = clusterKey(pp.title);
      const b = ppMap.get(k);
      if (b) b.count++;
      else ppMap.set(k, { title: pp.title, count: 1, description: pp.description, productArea: output.productArea });
    }
    for (const fr of output.featureRequests) {
      const k = clusterKey(fr.title);
      const b = frMap.get(k);
      if (b) { b.count++; b.priorityScore = Math.min(100, b.priorityScore + 5); }
      else frMap.set(k, { title: fr.title, count: 1, description: fr.description, productArea: output.productArea, priorityScore: score });
    }
    for (const bug of output.bugs) {
      const k = clusterKey(bug.title);
      const b = bugMap.get(k);
      if (b) b.count++;
      else bugMap.set(k, { title: bug.title, count: 1, description: bug.description, productArea: output.productArea });
    }
    for (const opp of output.opportunities) {
      const k = clusterKey(opp.title);
      const b = oppMap.get(k);
      if (b) b.count++;
      else oppMap.set(k, { title: opp.title, count: 1, description: opp.description, productArea: output.productArea });
    }
  }

  const periodLabel = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const painPoints = [...ppMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((b, i) => ({
      id: `pp-${i}`,
      title: capFirst(b.title),
      description: b.description,
      productArea: b.productArea,
      count: b.count,
      trend: (b.count >= 3 ? "rising" : "stable") as InsightTrend,
      trendPercent: b.count >= 3 ? (b.count - 1) * 25 : 0,
    }));

  const featureRequests = [...frMap.values()]
    .sort((a, b) => b.count - a.count || b.priorityScore - a.priorityScore)
    .slice(0, 8)
    .map((b, i) => ({
      id: `fr-${i}`,
      title: capFirst(b.title),
      description: b.description,
      productArea: b.productArea,
      count: b.count,
      priorityScore: b.priorityScore,
    }));

  const trendingIssues = [...bugMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((b, i) => ({
      id: `ti-${i}`,
      title: capFirst(b.title),
      description: b.description,
      productArea: b.productArea,
      ticketCount: b.count,
      growthPercent: b.count * 45,
      severity: (b.count >= 3 ? "critical" : b.count >= 2 ? "high" : "medium") as "critical" | "high" | "medium",
    }));

  const opportunities = [...oppMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((b, i) => ({
      id: `opp-${i}`,
      title: capFirst(b.title),
      description: b.description,
      signalCount: b.count,
      relatedAreas: [b.productArea],
      businessImpact: (b.count >= 3 ? "critical" : b.count >= 2 ? "high" : "medium") as InsightImpact,
      userImpact: "high" as InsightImpact,
    }));

  return {
    painPoints,
    featureRequests,
    trendingIssues,
    opportunities,
    ticketsAnalyzed: outputs.length,
    periodLabel,
  };
}
