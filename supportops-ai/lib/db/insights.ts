import { getSupabase } from "@/lib/supabase";
import { ProductInsights } from "@/lib/types";

export async function saveInsights(
  insights: Omit<ProductInsights, "executiveSummary"> & { executiveSummary?: string | null }
): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.from("product_insights").insert({
    period_label: insights.periodLabel,
    tickets_analyzed: insights.ticketsAnalyzed,
    pain_points: insights.painPoints,
    feature_requests: insights.featureRequests,
    trending_issues: insights.trendingIssues,
    opportunities: insights.opportunities,
    executive_summary: insights.executiveSummary ?? null,
    generated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`saveInsights: ${error.message}`);
}

export async function getLatestInsights(): Promise<ProductInsights | null> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("product_insights")
    .select("*")
    .order("generated_at", { ascending: false })
    .limit(1)
    .single();

  if (error || !data) return null;

  return {
    painPoints: data.pain_points,
    featureRequests: data.feature_requests,
    trendingIssues: data.trending_issues,
    opportunities: data.opportunities,
    executiveSummary: data.executive_summary ?? null,
    ticketsAnalyzed: data.tickets_analyzed,
    periodLabel: data.period_label,
  };
}
