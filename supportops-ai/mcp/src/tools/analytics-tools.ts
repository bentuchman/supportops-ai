import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const analyticsToolDefinitions = [
  {
    name: "get_analytics",
    description:
      "Get historical support analytics for the last 7 or 30 days. Returns ticket volume, top issue categories, sentiment trends, feature request velocity, and escalation rates.",
    inputSchema: {
      type: "object",
      properties: {
        period: {
          type: "number",
          enum: [7, 30],
          description: "Time window in days (default 30)",
        },
      },
    },
  },
  {
    name: "get_product_insights",
    description:
      "Get aggregated product intelligence from support ticket history: top pain points (with ticket counts and trend direction), top feature requests (with priority scores), trending issues, and product opportunities.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_trending_issues",
    description:
      "Get the issues with the highest week-over-week growth rate. Returns title, growth percentage, ticket count, product area, and severity for each trending issue.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Max issues to return (default 4)",
        },
      },
    },
  },
  {
    name: "generate_summary",
    description:
      "Generate a GPT-4o mini executive summary from the current product insights. Returns a 150-word brief written for a product manager with a sprint focus recommendation.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

export async function handleAnalyticsTool(name: string, args: Record<string, unknown>) {
  try {
    switch (name) {
      case "get_analytics": {
        const period = (args.period === 7 ? 7 : 30) as 7 | 30;
        const data = await apiClient.getAnalytics(period);
        const d = data as {
          period: number;
          ticketCount: number;
          topIssues: Array<{ category: string; count: number; pct: number }>;
          summary: { topCategory: string; negativeRate: number; frRate: number; escalationRate: number };
          volumeOverTime: unknown[];
          sentimentTrend: unknown[];
          frVelocity: unknown[];
          escalationTrend: unknown[];
        };

        return text({
          period: `Last ${d.period} days`,
          ticket_count: d.ticketCount,
          summary: d.summary,
          top_categories: d.topIssues.slice(0, 5),
          volume_chart: `${d.volumeOverTime.length} data points (use get full data for charts)`,
        });
      }

      case "get_product_insights": {
        const data = await apiClient.getInsights();
        const d = data as {
          painPoints: Array<{ title: string; count: number; trend: string; productArea: string }>;
          featureRequests: Array<{ title: string; count: number; priorityScore: number; productArea: string }>;
          trendingIssues: Array<{ title: string; growthPercent: number; severity: string }>;
          opportunities: Array<{ title: string; businessImpact: string; signalCount: number }>;
          ticketsAnalyzed: number;
          periodLabel: string;
        };

        return text({
          period: d.periodLabel,
          tickets_analyzed: d.ticketsAnalyzed,
          top_pain_points: d.painPoints.slice(0, 5).map((p) => ({
            title: p.title,
            tickets: p.count,
            trend: p.trend,
            area: p.productArea,
          })),
          top_feature_requests: d.featureRequests.slice(0, 5).map((f) => ({
            title: f.title,
            requests: f.count,
            priority_score: f.priorityScore,
            area: f.productArea,
          })),
          trending_issues: d.trendingIssues.map((t) => ({
            title: t.title,
            growth: `+${t.growthPercent}%`,
            severity: t.severity,
          })),
          top_opportunities: d.opportunities.slice(0, 3).map((o) => ({
            title: o.title,
            business_impact: o.businessImpact,
            signals: o.signalCount,
          })),
        });
      }

      case "get_trending_issues": {
        const data = await apiClient.getInsights();
        const d = data as {
          trendingIssues: Array<{
            title: string;
            growthPercent: number;
            ticketCount: number;
            productArea: string;
            severity: string;
          }>;
        };
        const limit = Number(args.limit ?? 4);
        return text({
          trending_issues: d.trendingIssues.slice(0, limit),
        });
      }

      case "generate_summary": {
        const insights = await apiClient.getInsights();
        const result = await apiClient.generateSummary(insights);
        return text({
          executive_summary: result.executiveSummary,
          generated_by: "GPT-4o mini",
          tip: "This summary is based on the current product_insights data in Supabase (or seed data if DB is empty).",
        });
      }

      default:
        return error(`Unknown analytics tool: ${name}`);
    }
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
