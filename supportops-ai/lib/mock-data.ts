import {
  Ticket,
  TrendPoint,
  CategoryStat,
  AnomalyAlert,
  AIInsight,
  KBGapSuggestion,
  ProductFeedbackItem,
  DashboardStats,
  TicketCategory,
} from "./types";

const categories: TicketCategory[] = [
  "Billing & Payments",
  "Bug Reports",
  "Feature Requests",
  "Onboarding",
  "Account Management",
  "Integration Issues",
  "Performance",
  "Data & Exports",
];

const customerNames = [
  "Sarah Chen", "Marcus Williams", "Priya Patel", "James O'Brien",
  "Emma Larsson", "Kenji Tanaka", "Fatima Al-Hassan", "Lucas Müller",
  "Ava Thompson", "Noah Garcia", "Isabelle Fontaine", "Raj Krishnamurthy",
  "Chloe Bennett", "Ethan Park", "Sofia Rossi", "Daniel Kim",
  "Mia Johnson", "Oliver Davies", "Amara Osei", "Liam Fitzgerald",
];

const agentNames = [
  "Alex Rivera", "Jordan Lee", "Morgan Chen", "Taylor Brooks", "Casey Morgan",
];

const subjectsByCategory: Record<TicketCategory, string[]> = {
  "Billing & Payments": [
    "Double charged on last invoice",
    "Cannot update payment method",
    "Need VAT invoice for Q4",
    "Subscription not reflecting discount",
    "Refund request for cancelled seats",
    "Credit card declined on renewal",
    "Pro-rated billing question",
    "Invoice shows wrong company name",
  ],
  "Bug Reports": [
    "Export to CSV crashes on large datasets",
    "Dashboard widgets not loading in Safari",
    "Search returns no results after filter applied",
    "Notifications not sending to Slack",
    "API returns 500 on pagination params",
    "Dark mode toggle breaks layout",
    "Date picker shows wrong timezone",
    "Bulk actions only apply to first 10 items",
  ],
  "Feature Requests": [
    "Add SAML SSO support",
    "Custom webhook events for ticket updates",
    "Bulk ticket assignment",
    "Public API for analytics data",
    "Two-factor authentication via SMS",
    "Custom ticket fields",
    "SLA policy templates",
    "Export reports to PDF",
  ],
  "Onboarding": [
    "How do I invite team members?",
    "Setting up first integration walkthrough",
    "What does the confidence score mean?",
    "How to configure email notifications",
    "Getting started with KB management",
    "Understanding ticket categories",
    "How to set up role-based permissions",
    "API key generation instructions",
  ],
  "Account Management": [
    "Change account owner",
    "Remove a team member who left",
    "Update billing contact email",
    "Transfer data to new organization",
    "Merge duplicate accounts",
    "Change plan from Growth to Starter",
    "Request data deletion under GDPR",
    "Update organization domain",
  ],
  "Integration Issues": [
    "Zendesk sync stopped 2 hours ago",
    "Intercom webhook not receiving events",
    "OAuth token expired - can't reconnect",
    "Missing tickets after CRM migration",
    "Slack integration posting duplicate messages",
    "Gmail connector not authenticating",
    "Salesforce sync delay over 30 minutes",
    "Webhooks failing with 401 errors",
  ],
  "Performance": [
    "Dashboard takes 20s to load",
    "Search is very slow on large datasets",
    "Bulk import times out after 5 minutes",
    "Report generation hangs on >1000 tickets",
    "API response time degraded today",
    "Memory leak in browser after long session",
    "Slow load times in EU region specifically",
    "Chart rendering lags with real-time data",
  ],
  "Data & Exports": [
    "Exported CSV missing custom fields",
    "Date format inconsistent in exports",
    "Cannot export more than 500 rows",
    "Analytics data doesn't match raw export",
    "Scheduled report not delivered",
    "Report shows data from wrong date range",
    "Column headers missing in bulk export",
    "Need raw data access for BI tool",
  ],
};

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function generateTickets(): Ticket[] {
  const tickets: Ticket[] = [];
  const statuses: Ticket["status"][] = ["open", "pending", "solved", "closed"];
  const priorities: Ticket["priority"][] = ["low", "normal", "high", "urgent"];

  for (let i = 0; i < 180; i++) {
    const category = randomFrom(categories);
    const subject = randomFrom(subjectsByCategory[category]);
    const status = randomFrom(statuses);
    const isResolved = status === "solved" || status === "closed";
    const createdDaysAgo = randomInt(0, 90);
    const customer = randomFrom(customerNames);
    const agent = randomFrom(agentNames);

    const sentimentByCategory: Record<TicketCategory, Ticket["sentiment"][]> = {
      "Billing & Payments": ["negative", "negative", "neutral"],
      "Bug Reports": ["negative", "negative", "neutral"],
      "Feature Requests": ["neutral", "positive", "neutral"],
      "Onboarding": ["neutral", "positive", "neutral"],
      "Account Management": ["neutral", "negative", "neutral"],
      "Integration Issues": ["negative", "negative", "neutral"],
      "Performance": ["negative", "negative", "negative"],
      "Data & Exports": ["negative", "neutral", "neutral"],
    };

    tickets.push({
      id: `TKT-${String(1000 + i).padStart(4, "0")}`,
      subject,
      body: `Customer reported: "${subject}". This ticket was automatically categorized and prioritized by SupportOps AI.`,
      status,
      priority: randomFrom(priorities),
      category,
      subcategory: subject.split(" ").slice(0, 3).join(" "),
      ticketType:
        category === "Bug Reports"
          ? "bug_report"
          : category === "Feature Requests"
          ? "feature_request"
          : category === "Billing & Payments"
          ? "billing"
          : "how_to",
      productArea: randomFrom([
        "Dashboard", "API", "Billing", "Integrations", "Settings",
        "Reports", "Onboarding", "Auth",
      ]),
      sentiment: randomFrom(sentimentByCategory[category]),
      urgency: randomFrom(priorities),
      confidence: parseFloat((0.7 + Math.random() * 0.29).toFixed(2)),
      customerEmail: `${customer.toLowerCase().replace(" ", ".")}@example.com`,
      customerName: customer,
      agentEmail: `${agent.toLowerCase().replace(" ", ".")}@supportops.ai`,
      agentName: agent,
      createdAt: daysAgo(createdDaysAgo),
      resolvedAt: isResolved ? daysAgo(createdDaysAgo - randomInt(1, 5)) : null,
      responseTimeHours: isResolved ? randomInt(1, 48) : null,
    });
  }

  return tickets.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export const mockTickets: Ticket[] = generateTickets();

export function getTrendData(): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const base = 12 + Math.sin(i * 0.4) * 4;
    const count = Math.max(4, Math.round(base + (Math.random() - 0.5) * 6));
    points.push({
      date: dateStr,
      count,
      resolved: Math.round(count * (0.6 + Math.random() * 0.3)),
    });
  }
  return points;
}

export function getCategoryStats(): CategoryStat[] {
  const counts: Record<string, number> = {};
  for (const t of mockTickets) {
    counts[t.category] = (counts[t.category] || 0) + 1;
  }

  return categories.map((cat) => ({
    category: cat,
    count: counts[cat] || 0,
    change: parseFloat(((Math.random() - 0.4) * 40).toFixed(1)),
    sentiment: parseFloat((Math.random() * 40 + 40).toFixed(1)),
  }));
}

export const mockAnomalies: AnomalyAlert[] = [
  {
    id: "ANO-001",
    category: "Integration Issues",
    severity: "spike",
    message:
      "Integration Issues tickets up 340% in the last 24 hours. Likely linked to the Zendesk API outage reported this morning.",
    ticketCount: 23,
    changePercent: 340,
    detectedAt: daysAgo(0),
  },
  {
    id: "ANO-002",
    category: "Performance",
    severity: "notable",
    message:
      "Performance complaints increased 80% over the last 7 days, concentrated in EU region customers.",
    ticketCount: 18,
    changePercent: 80,
    detectedAt: daysAgo(1),
  },
  {
    id: "ANO-003",
    category: "Billing & Payments",
    severity: "critical",
    message:
      "Billing-related negative sentiment at highest point this quarter. 12 refund requests in 48 hours — review renewal pricing change.",
    ticketCount: 31,
    changePercent: 210,
    detectedAt: daysAgo(2),
  },
];

export const mockInsights: AIInsight[] = [
  {
    id: "INS-001",
    type: "weekly_summary",
    title: "Weekly Support Intelligence — May 19–25",
    summary:
      "This week saw a 23% increase in total ticket volume, driven primarily by integration failures and a spike in billing complaints following the Q2 renewal cycle. Bug reports held steady, but performance tickets rose sharply among EU-region customers, suggesting a possible infrastructure issue. Response times improved 18% week-over-week thanks to better KB coverage.",
    keyPoints: [
      "Integration Issues up 340% — linked to Zendesk API instability on May 22",
      "Billing complaints peaked at 31 tickets in 48hrs around Q2 renewal sends",
      "EU performance tickets tripled — escalate to infrastructure team",
      "Feature requests for SAML SSO now account for 28% of all FR tickets",
      "Customer sentiment in Onboarding category improved +12 pts this week",
    ],
    periodStart: daysAgo(7),
    periodEnd: daysAgo(0),
    ticketsAnalyzed: 142,
    createdAt: daysAgo(0),
  },
  {
    id: "INS-002",
    type: "daily_summary",
    title: "Daily Digest — May 25",
    summary:
      "Today's support queue contained 19 new tickets. High-urgency items include 4 billing disputes and 3 API error reports. Sentiment is predominantly negative in Integration Issues. Recommend prioritizing the Zendesk sync failure affecting 7 enterprise accounts.",
    keyPoints: [
      "19 tickets today — 6 high priority, 2 urgent",
      "Zendesk sync failure affecting 7 enterprise accounts — needs immediate escalation",
      "4 billing disputes related to double-charge incident — finance team alerted",
      "API 500 errors reported by 3 separate customers on pagination endpoints",
    ],
    periodStart: daysAgo(1),
    periodEnd: daysAgo(0),
    ticketsAnalyzed: 19,
    createdAt: daysAgo(0),
  },
  {
    id: "INS-003",
    type: "weekly_summary",
    title: "Weekly Support Intelligence — May 12–18",
    summary:
      "A quieter week with 98 total tickets, 11% below the 30-day average. Onboarding tickets spiked mid-week following the v2.4 release, with customers asking about new dashboard features. Bug reports related to the CSV export fix are now trending down after last week's patch.",
    keyPoints: [
      "98 tickets — 11% below monthly average",
      "Onboarding questions up 45% post v2.4 release — update help docs",
      "CSV export bug reports declining following May 14 patch",
      "First 'praise' ticket cluster in 30 days — new UI well received",
      "Average resolution time hit 8.2 hours — best this quarter",
    ],
    periodStart: daysAgo(14),
    periodEnd: daysAgo(7),
    ticketsAnalyzed: 98,
    createdAt: daysAgo(7),
  },
];

export const mockKBGaps: KBGapSuggestion[] = [
  {
    id: "KB-001",
    gapDescription:
      "No KB article covers SAML SSO setup. This topic appears in 31 tickets over the last 30 days, always resulting in agent-written custom replies.",
    suggestedTitle: "How to configure SAML SSO for your organization",
    suggestedOutline: [
      "Prerequisites: admin role required",
      "Step 1: Generate your SAML metadata URL",
      "Step 2: Configure your Identity Provider (Okta, Azure AD, Google Workspace)",
      "Step 3: Test the SAML assertion",
      "Troubleshooting common errors",
    ],
    ticketCount: 31,
    category: "Feature Requests",
    status: "new",
    createdAt: daysAgo(1),
  },
  {
    id: "KB-002",
    gapDescription:
      "Webhook authentication failures have no troubleshooting guide. 18 tickets this month, average resolution time 6.4 hours — far above the 2.1hr average.",
    suggestedTitle: "Troubleshooting webhook authentication errors (401/403)",
    suggestedOutline: [
      "Understanding webhook authentication",
      "Common causes of 401 errors",
      "How to rotate webhook secrets",
      "Testing webhooks with the built-in debugger",
      "Contacting support if errors persist",
    ],
    ticketCount: 18,
    category: "Integration Issues",
    status: "new",
    createdAt: daysAgo(2),
  },
  {
    id: "KB-003",
    gapDescription:
      "EU data residency and GDPR compliance questions are handled ad-hoc. 14 tickets with no self-service path, creating legal risk if answers are inconsistent.",
    suggestedTitle: "Data residency options and GDPR compliance",
    suggestedOutline: [
      "Where your data is stored by default",
      "Requesting EU data residency (Growth/Enterprise plans)",
      "Data deletion and right-to-erasure requests",
      "Our data processing agreements (DPA)",
      "SOC 2 and ISO 27001 certification status",
    ],
    ticketCount: 14,
    category: "Account Management",
    status: "accepted",
    createdAt: daysAgo(5),
  },
  {
    id: "KB-004",
    gapDescription:
      "No documentation for the bulk import API. 22 tickets this month asking about format, limits, and error handling.",
    suggestedTitle: "Bulk ticket import via API — format, limits & error handling",
    suggestedOutline: [
      "Supported import formats (JSON, CSV)",
      "Rate limits and batch sizes",
      "Required vs optional fields",
      "Error response codes and how to handle them",
      "Monitoring import job status",
    ],
    ticketCount: 22,
    category: "Data & Exports",
    status: "new",
    createdAt: daysAgo(3),
  },
];

export const mockProductFeedback: ProductFeedbackItem[] = [
  {
    id: "PF-001",
    type: "feature_request",
    title: "SAML / SSO Support",
    description:
      "31 customers explicitly requested SAML SSO integration, primarily enterprise accounts on Growth and above plans. Common IdPs mentioned: Okta (18), Azure AD (9), Google Workspace (4). Many cited this as a blocker for company-wide rollout.",
    productArea: "Auth",
    ticketCount: 31,
    sentiment: "neutral",
    priority: "critical",
    createdAt: daysAgo(1),
    ticketIds: mockTickets.slice(0, 31).map((t) => t.id),
  },
  {
    id: "PF-002",
    type: "bug",
    title: "CSV Export Crashes on Large Datasets",
    description:
      "19 unique customers reported the CSV export failing or timing out when exporting more than ~500 rows. Affects Data & Exports heavily. Customers are using workarounds (smaller date ranges, manual pagination) but frustration is high.",
    productArea: "Reports",
    ticketCount: 19,
    sentiment: "negative",
    priority: "high",
    createdAt: daysAgo(2),
    ticketIds: mockTickets.slice(31, 50).map((t) => t.id),
  },
  {
    id: "PF-003",
    type: "pain_point",
    title: "Webhook Setup Complexity",
    description:
      "Customers consistently struggle to set up and maintain webhook integrations. Pain points: unclear error messages (401/403), no built-in debugger, secrets management is non-intuitive. 18 tickets, avg resolution 6.4 hours.",
    productArea: "Integrations",
    ticketCount: 18,
    sentiment: "negative",
    priority: "high",
    createdAt: daysAgo(3),
    ticketIds: mockTickets.slice(50, 68).map((t) => t.id),
  },
  {
    id: "PF-004",
    type: "feature_request",
    title: "Public Analytics API",
    description:
      "15 customers want to pull SupportOps AI analytics data into their own BI tools (Tableau, Looker, Metabase). Current workaround is CSV exports, which customers find insufficient for real-time dashboards.",
    productArea: "API",
    ticketCount: 15,
    sentiment: "neutral",
    priority: "medium",
    createdAt: daysAgo(4),
    ticketIds: mockTickets.slice(68, 83).map((t) => t.id),
  },
  {
    id: "PF-005",
    type: "pain_point",
    title: "Slow Dashboard Load Times (EU Region)",
    description:
      "EU-based customers reporting dashboard load times of 15–25 seconds, compared to <2 seconds for US customers. 12 tickets in 7 days. Customers are comparing to competitors. Infrastructure team should investigate CDN/edge configuration.",
    productArea: "Dashboard",
    ticketCount: 12,
    sentiment: "negative",
    priority: "high",
    createdAt: daysAgo(5),
    ticketIds: mockTickets.slice(83, 95).map((t) => t.id),
  },
  {
    id: "PF-006",
    type: "praise",
    title: "New Onboarding Flow Well Received",
    description:
      "Following the v2.4 release, 9 customers sent positive feedback about the new onboarding wizard. Common praise: 'much clearer', 'set up in 10 minutes', 'finally makes sense'. Onboarding ticket volume down 30% compared to prior release cycle.",
    productArea: "Onboarding",
    ticketCount: 9,
    sentiment: "positive",
    priority: "low",
    createdAt: daysAgo(6),
    ticketIds: mockTickets.slice(95, 104).map((t) => t.id),
  },
];

export const mockDashboardStats: DashboardStats = {
  totalTickets: 180,
  openTickets: mockTickets.filter((t) => t.status === "open" || t.status === "pending").length,
  resolvedThisWeek: mockTickets.filter(
    (t) =>
      t.resolvedAt &&
      new Date(t.resolvedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length,
  avgResponseHours: 9.4,
  csat: 4.2,
  aiInsightsGenerated: 3,
  ticketDelta: 23,
  resolutionDelta: 8,
  responseDelta: -18,
  csatDelta: 0.3,
};
