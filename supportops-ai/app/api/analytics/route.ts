import { NextRequest, NextResponse } from "next/server";
import { mockTickets } from "@/lib/mock-data";
import { computeAnalytics } from "@/lib/analytics";
import { isSupabaseConfigured } from "@/lib/supabase";
import { Ticket } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("period") ?? "30";
  const period = (raw === "7" ? 7 : 30) as 7 | 30;

  let tickets: Ticket[] = mockTickets;

  // When DB is available, prefer real ticket data
  if (isSupabaseConfigured()) {
    try {
      const { getSupabase } = await import("@/lib/supabase");
      const sb = getSupabase();
      const days = period === 7 ? 7 : 30;
      const { data, error } = await sb
        .from("tickets")
        .select("id, ticket_text, analysis, escalation, created_at")
        .gte("created_at", new Date(Date.now() - days * 864e5).toISOString());

      if (!error && data && data.length > 0) {
        // Map DB rows to Ticket shape (using analysis output where available)
        tickets = data.map((row) => {
          const a = row.analysis ?? {};
          const esc = row.escalation ?? {};
          return {
            id: row.id,
            subject: row.ticket_text.slice(0, 80),
            body: row.ticket_text,
            status: "open" as const,
            priority: a.priority ?? "normal",
            category: a.category ?? "Other",
            subcategory: "",
            ticketType: a.category === "Feature Requests" ? "feature_request" : "how_to",
            productArea: "",
            sentiment: a.sentiment ?? "neutral",
            urgency: esc.shouldEscalate ? "urgent" : "normal",
            confidence: a.confidence ?? 0,
            customerEmail: "",
            customerName: "",
            agentEmail: "",
            agentName: "",
            createdAt: row.created_at,
            resolvedAt: null,
            responseTimeHours: null,
          } as Ticket;
        });
      }
    } catch {
      // Fall through to mock data
    }
  }

  return NextResponse.json(computeAnalytics(tickets, period));
}
