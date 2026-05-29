/**
 * Triage Skill
 * Combines: analyze_ticket → check_escalation
 * Returns a complete triage decision: classification + routing.
 */
import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const triageSkillDefinition = {
  name: "triage_ticket",
  description:
    "Full triage workflow: runs Ticket Analysis then Escalation Agent with the analysis context. Returns a single structured triage decision — category, priority, sentiment, escalation routing, and immediate action steps.",
  inputSchema: {
    type: "object",
    required: ["ticket_text"],
    properties: {
      ticket_text: {
        type: "string",
        description: "Support ticket to triage",
      },
    },
  },
};

export async function handleTriageSkill(args: Record<string, unknown>) {
  try {
    const ticketText = String(args.ticket_text);

    // Step 1: classify
    const analysis = await apiClient.runAgent({ agentId: "ticket-analysis", ticketText });
    const a = analysis as {
      summary: string;
      category: string;
      priority: string;
      sentiment: string;
      escalation: { shouldEscalate: boolean; reason: string; escalateTo: string | null };
      suggestedResponse: string;
      confidence: number;
    };

    // Step 2: escalation check (enriched with analysis)
    const esc = await apiClient.runAgent({
      agentId: "escalation",
      ticketText,
      analysisContext: analysis,
    });
    const e = esc as {
      shouldEscalate: boolean;
      severity: string;
      escalateTo: string | null;
      riskFactors: string[];
      suggestedActions: string[];
      confidence: number;
    };

    return text({
      // Classification
      category: a.category,
      priority: a.priority,
      sentiment: a.sentiment,
      summary: a.summary,
      analysis_confidence: `${a.confidence}%`,

      // Routing
      escalate: e.shouldEscalate,
      severity: e.severity,
      route_to: e.escalateTo ?? "L1 Support",
      escalation_confidence: `${e.confidence}%`,

      // Action
      risk_factors: e.riskFactors,
      immediate_actions: e.suggestedActions,
      suggested_response: a.suggestedResponse,
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
