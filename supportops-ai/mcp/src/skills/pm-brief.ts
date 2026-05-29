/**
 * PM Brief Skill
 * Combines: get_product_insights → generate_summary
 * One call delivers a complete PM executive brief.
 */
import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const pmBriefSkillDefinition = {
  name: "produce_pm_brief",
  description:
    "Generate a complete product manager brief in one step. Fetches current product insights (pain points, feature requests, trending issues, opportunities) then generates a 150-word GPT executive summary with a sprint recommendation.",
  inputSchema: {
    type: "object",
    properties: {},
  },
};

export async function handlePMBriefSkill() {
  try {
    const insights = await apiClient.getInsights();
    const summary = await apiClient.generateSummary(insights);

    const d = insights as {
      ticketsAnalyzed: number;
      periodLabel: string;
      painPoints: Array<{ title: string; count: number }>;
      featureRequests: Array<{ title: string; count: number; priorityScore: number }>;
      trendingIssues: Array<{ title: string; growthPercent: number; severity: string }>;
    };

    return text({
      period: d.periodLabel,
      tickets_analyzed: d.ticketsAnalyzed,

      top_pain_point: d.painPoints[0]?.title ?? "—",
      top_feature_request: `${d.featureRequests[0]?.title ?? "—"} (priority: ${d.featureRequests[0]?.priorityScore ?? "—"}/100)`,
      critical_trending: d.trendingIssues.filter((t) => t.severity === "critical").map((t) => t.title),

      executive_summary: summary.executiveSummary,
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
