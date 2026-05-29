import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const agentToolDefinitions = [
  {
    name: "analyze_ticket",
    description:
      "Run the Ticket Analysis Agent on a support ticket. Returns: summary, category, priority, sentiment, escalation recommendation, and a suggested customer response. Confidence score included.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: {
          type: "string",
          description: "Full text of the support ticket to analyse",
        },
      },
    },
  },
  {
    name: "check_escalation",
    description:
      "Run the Escalation Agent on a support ticket. Detects risk factors (VIP account, SLA breach, production outage) and returns: escalation decision, severity, team to route to, risk factors, and suggested actions.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: {
          type: "string",
          description: "Support ticket text to evaluate for escalation",
        },
        analysis_context: {
          type: "object",
          description: "Optional: pass the output of analyze_ticket to enrich the escalation decision",
        },
      },
    },
  },
  {
    name: "extract_feedback",
    description:
      "Run the Product Feedback Agent on a support ticket. Extracts all product signals: bugs, feature requests, pain points, and product opportunities. A single ticket may contain multiple signals of different types.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: {
          type: "string",
          description: "Support ticket text to extract product signals from",
        },
        analysis_context: {
          type: "object",
          description: "Optional: output from analyze_ticket to provide category and priority context",
        },
      },
    },
  },
];

export async function handleAgentTool(name: string, args: Record<string, unknown>) {
  try {
    switch (name) {
      case "analyze_ticket": {
        const result = await apiClient.runAgent({
          agentId: "ticket-analysis",
          ticketText: String(args.ticket_text),
        });
        return text(result);
      }

      case "check_escalation": {
        const result = await apiClient.runAgent({
          agentId: "escalation",
          ticketText: String(args.ticket_text),
          analysisContext: args.analysis_context,
        });
        const r = result as {
          shouldEscalate: boolean;
          severity: string;
          escalateTo: string | null;
          reason: string;
          riskFactors: string[];
          suggestedActions: string[];
          confidence: number;
        };
        return text({
          decision: r.shouldEscalate ? `ESCALATE → ${r.escalateTo}` : "NO ESCALATION",
          severity: r.severity,
          reason: r.reason,
          risk_factors: r.riskFactors,
          suggested_actions: r.suggestedActions,
          confidence: `${r.confidence}%`,
        });
      }

      case "extract_feedback": {
        const result = await apiClient.runAgent({
          agentId: "product-feedback",
          ticketText: String(args.ticket_text),
          analysisContext: args.analysis_context,
        });
        const r = result as {
          bugs: Array<{ title: string; description: string }>;
          featureRequests: Array<{ title: string; description: string }>;
          painPoints: Array<{ title: string; description: string }>;
          opportunities: Array<{ title: string; description: string }>;
          productArea: string;
          priority: string;
          themes: string[];
          pmSummary: string;
          confidence: number;
        };

        const totalSignals = r.bugs.length + r.featureRequests.length + r.painPoints.length;

        return text({
          product_area: r.productArea,
          priority: r.priority,
          confidence: `${r.confidence}%`,
          signal_count: totalSignals,
          bugs: r.bugs,
          feature_requests: r.featureRequests,
          pain_points: r.painPoints,
          opportunities: r.opportunities,
          themes: r.themes,
          pm_summary: r.pmSummary,
        });
      }

      default:
        return error(`Unknown agent tool: ${name}`);
    }
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
