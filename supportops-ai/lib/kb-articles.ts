export interface SeedArticle {
  title: string;
  content: string;
  category: string;
  tags: string[];
}

export const KB_SEED_ARTICLES: SeedArticle[] = [
  {
    title: "Setting Up Single Sign-On (SSO) with Google",
    category: "Authentication",
    tags: ["sso", "google", "oauth", "login"],
    content: `Single Sign-On lets your team log in to SupportOps AI using their existing Google Workspace accounts, eliminating separate passwords.

To enable Google SSO: navigate to Settings → Authentication → SSO Providers and click "Connect Google". You will need your Google Workspace domain name and a super-admin account to authorise the OAuth consent screen.

Once configured, users visiting your login page will see a "Sign in with Google" button. New users are automatically provisioned on first login. If a user's Google account is suspended, they lose access immediately. To troubleshoot failed logins, check the Authentication Logs under Settings → Security.`,
  },
  {
    title: "API Rate Limits: Understanding Your Quota",
    category: "API",
    tags: ["api", "rate-limit", "429", "quota"],
    content: `Every account has an API rate limit that controls how many requests can be made per minute. Exceeding this limit returns a 429 Too Many Requests response.

Default limits by plan: Starter — 60 req/min, Growth — 300 req/min, Business — 1,000 req/min, Enterprise — custom.

To handle rate limits gracefully: implement exponential backoff, cache responses where possible, and batch API calls using the bulk endpoints. The response headers X-RateLimit-Remaining and X-RateLimit-Reset tell you how many requests remain and when the window resets.

If your integration requires a higher limit, contact support to discuss a temporary increase or upgrade to a higher plan. Rate limit increases are reviewed within 1 business day.`,
  },
  {
    title: "Exporting Data: Formats, Limits and Best Practices",
    category: "Data Export",
    tags: ["export", "csv", "json", "download"],
    content: `SupportOps AI supports exporting ticket data in CSV and JSON formats. Exports are generated asynchronously and delivered via download link to your registered email.

Export limits by plan: Starter — 10k rows per export, Growth — 100k rows, Business/Enterprise — unlimited. Large exports may take up to 10 minutes to process.

Best practices: apply date and category filters before exporting to reduce file size. For regular reporting, use the Scheduled Exports feature (Growth plan and above) to receive exports automatically.

If an export appears to produce an empty file, check the filter settings — an overly narrow filter returning zero results is the most common cause. Exports containing special characters are encoded in UTF-8 with BOM for compatibility with Excel.`,
  },
  {
    title: "Scheduled Exports: Automating Your Reporting Workflow",
    category: "Data Export",
    tags: ["scheduled-export", "automation", "email", "reporting"],
    content: `Scheduled Exports let you automatically generate and distribute ticket data on a recurring basis without manual action.

To set up a scheduled export: go to Data → Exports → Scheduled and click "New Schedule". Configure the frequency (daily, weekly, monthly), the time of day, and the recipient email addresses. You can also specify filters to export only specific ticket categories or date ranges.

Scheduled exports are available on Growth plan and above. Reports are sent as email attachments — for large datasets, a download link valid for 7 days is provided instead.

Common use cases: weekly leadership summaries, monthly billing data for finance, and daily open ticket lists for operations teams.`,
  },
  {
    title: "Webhook Configuration and Troubleshooting",
    category: "Integrations",
    tags: ["webhook", "integration", "events", "retry"],
    content: `Webhooks let external systems receive real-time notifications when events occur in SupportOps AI, such as new tickets, status changes, or escalations.

To create a webhook: navigate to Settings → Integrations → Webhooks and click "Add Endpoint". Provide the HTTPS endpoint URL and select which events to subscribe to. A shared secret is generated for payload verification.

Delivery: each event is sent as an HTTP POST with a JSON payload. If your endpoint returns a non-2xx status, SupportOps AI retries with exponential backoff up to 3 times over 24 hours. Failed deliveries are visible in the Webhook Delivery Log.

To verify webhook signatures: compute HMAC-SHA256 of the raw request body using your shared secret and compare it to the X-SupportOps-Signature header. This protects against spoofed requests.`,
  },
  {
    title: "Managing Billing and Subscription Changes",
    category: "Billing",
    tags: ["billing", "subscription", "invoice", "payment"],
    content: `Your billing details and subscription plan are managed under Settings → Billing. Plan changes take effect immediately; prorated amounts are applied to the next invoice.

Invoices are generated on the 1st of each month and sent to the billing email address on file. To download past invoices, go to Settings → Billing → Invoice History. Invoices are available in PDF format.

To update your payment method: click "Manage Payment" and enter the new card details. Changes apply to future charges only; the previous card is charged for any outstanding balance.

For billing disputes or incorrect charges, contact our billing team with your invoice number. We aim to resolve billing queries within 1 business day. VAT/tax invoices are available for EU customers upon request.`,
  },
  {
    title: "Onboarding Checklist for New Accounts",
    category: "Onboarding",
    tags: ["onboarding", "setup", "getting-started", "checklist"],
    content: `Welcome to SupportOps AI. This checklist covers the essential steps to get your account fully configured.

Step 1 — Invite your team: Go to Settings → Team and invite colleagues by email. Assign roles: Admin (full access), Analyst (read + export), Agent (ticket view only).

Step 2 — Connect your support channel: Integrate with Zendesk, Intercom, or Freshdesk under Settings → Integrations to automatically import tickets.

Step 3 — Configure AI agents: Navigate to Workflow and run your first orchestration to verify the agents are classifying tickets correctly for your use case.

Step 4 — Set up exports or scheduled reports: Configure how and when you want ticket data delivered.

Step 5 — Review your first Insights report: After 7+ days of ticket data, visit Insights to see AI-generated product intelligence.`,
  },
  {
    title: "Troubleshooting Login and Authentication Issues",
    category: "Authentication",
    tags: ["login", "auth", "troubleshooting", "password"],
    content: `If you or a team member cannot log in, follow these steps before contacting support.

For password-based login issues: use the "Forgot password" link on the login page. Reset emails are sent within 2 minutes; check your spam folder if it does not arrive.

For SSO login failures: ensure your browser accepts third-party cookies and is not blocking the identity provider's domain. Incognito mode helps isolate browser extension conflicts. If the error message says "Email not found", your account may not be provisioned — ask your admin to verify your email is on the approved domain list.

For "Account suspended" errors: contact your account admin. Admins can reinstate access under Settings → Team → Suspended Accounts.

If you are locked out entirely, contact support with your registered email and company name.`,
  },
  {
    title: "API Authentication: Keys and Best Practices",
    category: "API",
    tags: ["api-key", "authentication", "security", "tokens"],
    content: `SupportOps AI uses API keys for authenticating server-to-server requests. Each key is tied to a workspace and inherits the permissions of the role it was created under.

To create an API key: navigate to Settings → API Keys → New Key. Give the key a descriptive name (e.g., "production-sync"), select the permission scope (read-only or read-write), and set an optional expiry date.

Security best practices: never expose API keys in client-side code, browser extensions, or public repositories. Store keys in environment variables or a secrets manager. Rotate keys every 90 days or immediately if a compromise is suspected.

To revoke a key: click the three-dot menu next to the key name and select "Revoke". Revocation is immediate. If a key is compromised, revoke it first and then audit recent API activity in Settings → Audit Log.`,
  },
  {
    title: "Setting Up Third-Party Integrations",
    category: "Integrations",
    tags: ["integration", "zendesk", "intercom", "slack", "api"],
    content: `SupportOps AI connects to your existing tools to import tickets and export insights automatically.

Available native integrations: Zendesk, Intercom, Freshdesk, HubSpot, Slack (notifications), and email-to-ticket.

To connect Zendesk: go to Settings → Integrations → Zendesk and enter your subdomain and a Zendesk API token (generated in Zendesk under Admin → Apps & Integrations → Zendesk API). Select the ticket fields you want imported and whether to sync historical tickets.

Custom integrations: use the REST API and webhooks to build your own connection. The API is documented at api.supportops.ai/docs. Rate limits apply per the plan limits described in the API Rate Limits article.`,
  },
  {
    title: "Understanding Dashboard Metrics and Charts",
    category: "Dashboard",
    tags: ["dashboard", "metrics", "charts", "csat"],
    content: `The Overview dashboard displays real-time and historical metrics about your support operations.

Key metrics: Total Tickets (all tickets in the selected period), Open / Pending (tickets awaiting action), Resolved This Week (tickets moved to solved or closed), Avg Response Time (time between ticket creation and first agent reply), and CSAT Score (customer satisfaction, collected via post-resolution surveys).

The Ticket Volume chart shows daily submission and resolution counts for the last 30 days. A widening gap between the two lines indicates a backlog is forming.

The Agent Health section shows each AI agent's current status and confidence score — this reflects how confidently the agent has been classifying tickets in recent runs. A confidence below 70% suggests the ticket distribution may have shifted and the agents may need review.`,
  },
  {
    title: "Managing Team Roles and Permissions",
    category: "Account Management",
    tags: ["roles", "permissions", "team", "admin"],
    content: `SupportOps AI uses role-based access control with three default roles.

Admin: full access including billing, settings, user management, API key creation, and data deletion. Admins can downgrade their own role but cannot delete their account if they are the sole admin.

Analyst: can view all ticket data, run AI agents, export reports, and manage integrations. Cannot access billing or create API keys.

Agent: read-only access to tickets and dashboards. Cannot export data or run AI agents. Useful for frontline support staff who need visibility without being able to modify settings.

Custom roles are available on the Enterprise plan. To change a team member's role, go to Settings → Team, click the role badge next to their name, and select the new role. Changes take effect on next login.`,
  },
  {
    title: "Performance Optimisation: Working with Large Datasets",
    category: "Performance",
    tags: ["performance", "large-data", "optimisation", "pagination"],
    content: `When working with large ticket volumes, following these guidelines ensures fast load times and reliable exports.

Dashboard filters: apply date ranges and category filters before loading the ticket table. The default view loads the most recent 50 tickets; use pagination to access older records.

API pagination: use the cursor-based pagination parameter next_cursor returned in API responses. Avoid fetching all tickets in a single request — page through in batches of 100–500.

Exports: for datasets over 50,000 rows, exports are queued and processed asynchronously. You will receive an email when the export is ready. Progress is visible in Data → Exports → Queue.

If dashboard charts are loading slowly, try reducing the date range. Charts compute aggregations on the fly; shorter ranges are significantly faster for large accounts.`,
  },
  {
    title: "CSAT Surveys: Collecting Customer Feedback",
    category: "Reports",
    tags: ["csat", "survey", "feedback", "customer-satisfaction"],
    content: `Customer Satisfaction (CSAT) surveys are automatically sent when a ticket is marked as resolved. The default survey asks: "How satisfied were you with the support you received?" with a 1–5 star rating.

To configure surveys: go to Settings → CSAT → Survey Settings. You can customise the email subject, sender name, the question text, and the delay before sending (default: 30 minutes after resolution).

CSAT responses are visible in the Overview dashboard and in the detailed Reports section. Individual responses are linked to their source ticket.

Best practices: keep surveys short (1 question achieves the highest response rates). Send immediately after resolution for best recall. Follow up on 1–2 star ratings within 24 hours to recover dissatisfied customers.`,
  },
  {
    title: "Data Retention and GDPR Compliance",
    category: "Account Management",
    tags: ["gdpr", "data-retention", "privacy", "deletion"],
    content: `SupportOps AI retains ticket data for 24 months by default. Enterprise accounts can configure custom retention periods under Settings → Data & Privacy.

Right to erasure (GDPR Article 17): to delete a customer's personal data, go to Settings → Data & Privacy → Data Deletion Requests and enter the customer's email. All associated tickets, analytics, and agent outputs are permanently deleted within 30 days.

Data processing: SupportOps AI processes ticket content using OpenAI's API. Data sent to OpenAI is not used for model training (we use the API with the data-opt-out setting). Refer to our Data Processing Agreement for details.

For data export requests: customers can request an export of all their personal data under Settings → Data & Privacy → Export Customer Data.`,
  },
];
