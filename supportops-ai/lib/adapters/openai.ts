import OpenAI from "openai";
import { TicketAnalysis, EscalationAgentOutput, ProductFeedbackAgentOutput, KBAgentOutput } from "@/lib/types";

// ─── Shared helpers ───────────────────────────────────────────────────────────

function buildUserMessage(ticketText: string, analysis?: TicketAnalysis): string {
  const base = `Support ticket:\n\n${ticketText}`;
  if (!analysis) return base;
  return (
    `${base}\n\n` +
    `---\n` +
    `Upstream Ticket Analysis (use this to inform and enrich your response):\n` +
    `- Summary: ${analysis.summary}\n` +
    `- Category: ${analysis.category}\n` +
    `- Priority: ${analysis.priority}\n` +
    `- Sentiment: ${analysis.sentiment}\n`
  );
}

function createClient() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

async function callGPT(systemPrompt: string, userMessage: string): Promise<string> {
  const client = createClient();
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    temperature: 0.2,
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("Empty response from OpenAI");
  return content;
}

// ─── Ticket Analysis Agent ────────────────────────────────────────────────────

const ANALYSIS_PROMPT = `You are an expert support operations analyst. Analyze the support ticket and return a JSON object with exactly these fields:

{
  "summary": "2-3 sentence summary of the customer's issue and context",
  "category": "one of: Billing & Payments | Bug Reports | Feature Requests | Onboarding | Account Management | Integration Issues | Performance | Data & Exports | Other",
  "priority": "one of: low | normal | high | urgent",
  "sentiment": "one of: positive | neutral | negative",
  "escalation": {
    "shouldEscalate": true or false,
    "reason": "brief explanation of why escalation is or isn't needed",
    "escalateTo": "e.g. Engineering, Billing Team, Account Manager — or null if no escalation needed"
  },
  "suggestedResponse": "a complete, professional, empathetic support reply ready to send to the customer",
  "confidence": integer 0-100 representing your confidence in this analysis
}

Priority guidelines:
- urgent: data loss, security issue, complete service outage, legal/compliance risk
- high: core feature broken, billing dispute, multiple users affected
- normal: degraded functionality, general questions, feature requests
- low: cosmetic issues, minor inconveniences, nice-to-have requests

Confidence guidelines:
- 90-100: complete ticket with clear context, unambiguous classification
- 70-89: sufficient information, minor ambiguity in one or two fields
- 50-69: partial information, educated guess on some fields
- below 50: very limited information, low certainty

Return only valid JSON. No markdown, no code blocks, no explanation.`;

export async function analyzeTicket(ticketText: string): Promise<TicketAnalysis> {
  const content = await callGPT(ANALYSIS_PROMPT, `Support ticket:\n\n${ticketText}`);
  return JSON.parse(content) as TicketAnalysis;
}

// ─── Escalation Agent ─────────────────────────────────────────────────────────

const ESCALATION_PROMPT = `You are an escalation specialist for a SaaS support team. Evaluate the support ticket and decide whether it requires escalation beyond standard L1 support.

When upstream ticket analysis context is provided, use it to inform your decision — do not re-classify from scratch.

Return a JSON object with exactly these fields:

{
  "shouldEscalate": true or false,
  "severity": "one of: low | medium | high | critical",
  "reason": "concise 1-2 sentence explanation of your decision",
  "escalateTo": "one of: L2 Support | Engineering | Billing Team | Account Manager | Legal/Compliance | Customer Success — or null if no escalation",
  "riskFactors": ["array of 2-4 specific signals detected that informed this decision"],
  "suggestedActions": ["array of 2-3 immediate actions the support agent should take right now"],
  "confidence": integer 0-100 representing your confidence in this escalation decision
}

Severity guidelines:
- critical: production outage, data loss, security breach, legal threat, enterprise churn imminent
- high: core feature broken, billing dispute, multiple users blocked, SLA breach risk, C-suite involved
- medium: degraded functionality, frustrated tone, feature broken for single user
- low: general inquiry, minor issue, no escalation required

Escalation routing:
- Engineering: confirmed bugs, API failures, data corruption, performance degradation
- Billing Team: payment failures, refund requests, billing disputes
- Account Manager: enterprise churn risk, executive-level contacts, commercial concerns
- Legal/Compliance: GDPR requests, data privacy concerns, legal threats
- Customer Success: at-risk accounts, onboarding failures, ongoing relationship issues
- L2 Support: complex technical issues not requiring engineering

Return only valid JSON. No markdown, no code blocks, no explanation.`;

export async function runEscalationAgent(
  ticketText: string,
  analysisContext?: TicketAnalysis
): Promise<EscalationAgentOutput> {
  const content = await callGPT(ESCALATION_PROMPT, buildUserMessage(ticketText, analysisContext));
  return JSON.parse(content) as EscalationAgentOutput;
}

// ─── Product Feedback Agent ───────────────────────────────────────────────────

const PRODUCT_FEEDBACK_PROMPT = `You are a product intelligence analyst for a SaaS support team. Extract ALL product feedback signals from support tickets so the product team can prioritize their roadmap.

A single ticket may contain MULTIPLE signals — for example, a bug AND a feature request. Extract every signal present.

When upstream ticket analysis context is provided, use it to focus your extraction — don't re-classify from scratch.

Return a JSON object with exactly these fields:

{
  "bugs": [
    {
      "title": "short title — max 8 words",
      "description": "1-2 sentences about what is broken and the customer impact"
    }
  ],
  "featureRequests": [
    {
      "title": "short title — max 8 words",
      "description": "1-2 sentences about what the customer wants and why it matters"
    }
  ],
  "painPoints": [
    {
      "title": "short title — max 8 words",
      "description": "1-2 sentences about the friction or frustration with existing behaviour"
    }
  ],
  "opportunities": [
    {
      "title": "short title — max 8 words",
      "description": "1-2 sentences on the product opportunity this ticket reveals for the PM team"
    }
  ],
  "productArea": "one of: Dashboard | Billing | API | Integrations | Onboarding | Reporting | Account Management | Data Export | Performance | Authentication | Other",
  "priority": "one of: low | medium | high | critical",
  "themes": ["array of 2-4 short lowercase tags like 'sso', 'oauth', 'rate-limiting', 'bulk-export'"],
  "pmSummary": "2-3 sentences written for a product manager — what does this ticket reveal about unmet customer needs?",
  "confidence": integer 0-100 representing your confidence in this extraction
}

Signal definitions:
- bugs: things that are BROKEN — previously worked or should work but don't
- featureRequests: explicit customer asks for new or improved functionality ("it would be great if...", "can you add...", "we need...")
- painPoints: friction with EXISTING behaviour that is not necessarily broken — workflows that are slow, confusing, or incomplete
- opportunities: broader strategic product opportunities implied by the signals above — ALWAYS derive at least one when bugs, featureRequests, or painPoints are non-empty. Think one level up: if a customer asks for Microsoft login, the opportunity is "Expand multi-provider authentication"; if exports are broken, the opportunity might be "Invest in export reliability infrastructure"

Return empty arrays [] only for types with no signals. The opportunities array should almost never be empty when other signals exist. Return only valid JSON. No markdown, no code blocks, no explanation.`;

export async function runProductFeedbackAgent(
  ticketText: string,
  analysisContext?: TicketAnalysis
): Promise<ProductFeedbackAgentOutput> {
  const content = await callGPT(PRODUCT_FEEDBACK_PROMPT, buildUserMessage(ticketText, analysisContext));
  return JSON.parse(content) as ProductFeedbackAgentOutput;
}

// ─── Knowledge Base Agent ─────────────────────────────────────────────────────

const KB_PROMPT = `You are a knowledge base strategist for a SaaS support team. Analyse support tickets to identify self-service documentation gaps.

When upstream ticket analysis context is provided, use the category and summary to focus your gap assessment.

Return a JSON object with exactly these fields:

{
  "hasGap": true or false,
  "gapSummary": "1-2 sentences describing the documentation gap — or empty string if no gap",
  "suggestedArticleTitle": "title for an article that would prevent this ticket — or empty string if no gap",
  "suggestedOutline": ["array of 3-5 section headings the article should include — or empty array if no gap"],
  "relatedTopics": ["array of 2-4 related topics the same customer might search for next"],
  "searchKeywords": ["array of 3-5 keywords a frustrated customer would type into a help centre search"],
  "confidence": integer 0-100 representing your confidence in this gap assessment
}

A KB gap EXISTS when:
- The customer is asking a procedural question (how do I do X?)
- The customer is confused about how a feature works
- The customer encountered an error with a documentable workaround
- The customer is unaware of an existing feature that solves their problem

A KB gap does NOT exist when:
- The issue is a confirmed platform bug requiring engineering
- The request is for a feature that does not yet exist
- The problem requires account-specific manual intervention

Return only valid JSON. No markdown, no code blocks, no explanation.`;

export async function runKBAgent(
  ticketText: string,
  analysisContext?: TicketAnalysis
): Promise<KBAgentOutput> {
  // RAG: search existing KB articles to give the agent real context
  let ragContext = "";
  try {
    const { isSupabaseConfigured } = await import("@/lib/supabase");
    if (isSupabaseConfigured() && process.env.OPENAI_API_KEY) {
      const { createEmbedding } = await import("@/lib/adapters/embeddings");
      const { searchKBArticles } = await import("@/lib/db/kb");
      const embedding = await createEmbedding(ticketText.slice(0, 2000));
      const hits = await searchKBArticles(embedding, 0.6, 3);
      if (hits.length > 0) {
        ragContext =
          `\n\nExisting KB articles retrieved (similarity search):\n` +
          hits
            .map((h, i) => `${i + 1}. "${h.title}" (${h.category}, similarity ${Math.round(h.similarity * 100)}%)\n   ${h.content.slice(0, 200)}…`)
            .join("\n") +
          `\n\nA KB gap exists ONLY if the ticket reveals something NOT covered by these articles.`;
      }
    }
  } catch {
    // RAG unavailable — fall through to standard KB agent
  }

  const userMessage = buildUserMessage(ticketText, analysisContext) + ragContext;
  const content = await callGPT(KB_PROMPT, userMessage);
  return JSON.parse(content) as KBAgentOutput;
}
