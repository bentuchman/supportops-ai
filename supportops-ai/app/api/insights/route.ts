import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getTicketsWithFeedback } from "@/lib/db/tickets";
import { getProductInsights, aggregateFromFeedbackOutputs } from "@/lib/seed-insights";
import { ProductFeedbackAgentOutput } from "@/lib/types";

export async function GET() {
  // Try DB first
  if (isSupabaseConfigured()) {
    try {
      const rows = await getTicketsWithFeedback();
      if (rows.length > 0) {
        const feedbackOutputs = rows
          .map((r) => r.feedback)
          .filter((f): f is ProductFeedbackAgentOutput => f !== null);
        return NextResponse.json(aggregateFromFeedbackOutputs(feedbackOutputs));
      }
    } catch {
      // DB error — fall through to seed data
    }
  }

  // Fallback: seed data
  return NextResponse.json(getProductInsights());
}
