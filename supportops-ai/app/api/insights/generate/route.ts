import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { ProductInsights } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase";
import { saveInsights } from "@/lib/db/insights";

export async function POST(req: NextRequest) {
  const insights: Omit<ProductInsights, "executiveSummary"> = await req.json();

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const topPainPoints = insights.painPoints
    .slice(0, 4)
    .map((p) => `"${p.title}" (${p.count} tickets, ${p.trend})`)
    .join("; ");

  const topFRs = insights.featureRequests
    .slice(0, 4)
    .map((f) => `"${f.title}" (${f.count} requests, priority ${f.priorityScore}/100)`)
    .join("; ");

  const trending = insights.trendingIssues
    .map((t) => `"${t.title}" (+${t.growthPercent}%, ${t.ticketCount} tickets, ${t.severity})`)
    .join("; ");

  const opportunities = insights.opportunities
    .slice(0, 3)
    .map((o) => `"${o.title}" (${o.signalCount} signals, business: ${o.businessImpact}, user: ${o.userImpact})`)
    .join("; ");

  const prompt = `You are a Chief Product Officer writing a weekly product intelligence brief.

Support data: ${insights.ticketsAnalyzed} tickets analysed, ${insights.periodLabel}.

Top pain points: ${topPainPoints}

Top feature requests: ${topFRs}

Trending issues (week-over-week growth): ${trending}

Top product opportunities: ${opportunities}

Write a concise executive summary (140-180 words) for the product team that:
1. Calls out the single most critical issue that needs immediate attention this week (name it specifically)
2. Identifies the highest-ROI opportunity with a concrete business case
3. Names specific features and uses the numbers provided
4. Ends with a clear recommendation for the next sprint focus

Write in direct, confident prose. No bullet points. No filler phrases like "it's clear that" or "it is worth noting". Speak as a CPO, not a consultant.`;

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      max_tokens: 350,
    });

    const executiveSummary = response.choices[0].message.content ?? "";

    // Persist snapshot to DB asynchronously
    if (isSupabaseConfigured()) {
      saveInsights({ ...insights, executiveSummary }).catch(
        (err) => console.error("[insights/generate] save failed:", err)
      );
    }

    return NextResponse.json({ executiveSummary });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
