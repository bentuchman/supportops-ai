import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { mockTickets, mockDashboardStats, mockAnomalies } from "@/lib/mock-data";
import { Ticket } from "@/lib/types";

export async function GET() {
  if (isSupabaseConfigured()) {
    try {
      const { getSupabase } = await import("@/lib/supabase");
      const sb = getSupabase();

      const { data: rows, error } = await sb
        .from("tickets")
        .select("id, ticket_text, source, external_id, external_url, analysis, escalation, analyzed_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100);

      if (!error && rows && rows.length > 0) {
        const dbTickets: Ticket[] = rows.map((row) => {
          const a = row.analysis ?? {};
          const esc = row.escalation ?? {};
          const firstLine = String(row.ticket_text).split("\n")[0].replace(/^Subject:\s*/i, "").slice(0, 100);
          return {
            id: row.external_id ?? row.id.slice(0, 8).toUpperCase(),
            subject: firstLine,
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
            customerName: a.customerName ?? "",
            agentEmail: "",
            agentName: "",
            createdAt: row.created_at,
            resolvedAt: null,
            responseTimeHours: null,
          } as Ticket;
        });

        const open = dbTickets.filter((t) => t.status === "open" || t.status === "pending").length;
        const negative = dbTickets.filter((t) => t.sentiment === "negative").length;
        const urgent = dbTickets.filter((t) => t.priority === "urgent").length;

        return NextResponse.json({
          source: "database",
          stats: {
            totalTickets: dbTickets.length,
            openTickets: open,
            resolvedThisWeek: 0,
            avgResponseHours: 0,
            csat: 0,
            aiInsightsGenerated: dbTickets.length,
            ticketDelta: 0,
            resolutionDelta: 0,
            responseDelta: 0,
            csatDelta: 0,
          },
          recentTickets: dbTickets.slice(0, 10),
          anomalies: [],
        });
      }
    } catch {
      // Fall through to mock data
    }
  }

  // Fallback: mock data
  return NextResponse.json({
    source: "mock",
    stats: mockDashboardStats,
    recentTickets: mockTickets.slice(0, 10),
    anomalies: mockAnomalies,
  });
}
