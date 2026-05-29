import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";

type ActivityType = "ticket_analysis" | "workflow_run" | "kb_article";

interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  meta: string;
  timestamp: string;
}

export async function GET() {
  const openaiOk = !!process.env.OPENAI_API_KEY;
  const supabaseOk = isSupabaseConfigured();
  const heartbeat = new Date().toISOString();

  let stats = { totalTickets: 0, analyzedTickets: 0, workflowTickets: 0, kbArticles: 0, lastAnalysis: null as string | null, lastWorkflow: null as string | null };
  let activity: ActivityEvent[] = [];

  if (supabaseOk) {
    try {
      const { getSupabase } = await import("@/lib/supabase");
      const sb = getSupabase();

      const [total, analyzed, workflow, kb, recentTickets, recentKB] = await Promise.allSettled([
        sb.from("tickets").select("*", { count: "exact", head: true }),
        sb.from("tickets").select("*", { count: "exact", head: true }).not("analysis", "is", null),
        sb.from("tickets").select("*", { count: "exact", head: true }).eq("source", "workflow"),
        sb.from("kb_articles").select("*", { count: "exact", head: true }),
        sb.from("tickets")
          .select("id, ticket_text, source, analysis, analyzed_at, created_at")
          .not("analysis", "is", null)
          .order("analyzed_at", { ascending: false })
          .limit(8),
        sb.from("kb_articles")
          .select("id, title, category, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      stats = {
        totalTickets: total.status === "fulfilled" ? (total.value.count ?? 0) : 0,
        analyzedTickets: analyzed.status === "fulfilled" ? (analyzed.value.count ?? 0) : 0,
        workflowTickets: workflow.status === "fulfilled" ? (workflow.value.count ?? 0) : 0,
        kbArticles: kb.status === "fulfilled" ? (kb.value.count ?? 0) : 0,
        lastAnalysis: recentTickets.status === "fulfilled" ? ((recentTickets.value.data as any)?.[0]?.analyzed_at ?? null) : null,
        lastWorkflow: null,
      };

      // Build merged activity feed
      const ticketEvents: ActivityEvent[] = recentTickets.status === "fulfilled"
        ? (recentTickets.value.data as any[]).map((row) => {
            const a = row.analysis ?? {};
            const subject = String(row.ticket_text).split("\n")[0].replace(/^Subject:\s*/i, "").slice(0, 60);
            const isWorkflow = row.source === "workflow";
            return {
              id: row.id,
              type: (isWorkflow ? "workflow_run" : "ticket_analysis") as ActivityType,
              title: isWorkflow ? "4-agent workflow completed" : subject || "Ticket analyzed",
              meta: isWorkflow
                ? `Analysis → Escalation → Feedback → KB · ${a.category ?? "—"}`
                : `${a.category ?? "—"} · ${a.priority ?? "—"} · ${a.confidence ?? "—"}% confidence`,
              timestamp: row.analyzed_at ?? row.created_at,
            };
          })
        : [];

      const kbEvents: ActivityEvent[] = recentKB.status === "fulfilled"
        ? (recentKB.value.data as any[]).map((row) => ({
            id: row.id,
            type: "kb_article" as ActivityType,
            title: row.title,
            meta: `${row.category ?? "General"} · AI Generated`,
            timestamp: row.created_at,
          }))
        : [];

      // Merge and sort by timestamp descending, take latest 10
      activity = [...ticketEvents, ...kbEvents]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 10);

      if (stats.workflowTickets > 0) {
        stats.lastWorkflow = ticketEvents.find((e) => e.type === "workflow_run")?.timestamp ?? null;
      }
    } catch {
      // fall through
    }
  }

  return NextResponse.json({
    heartbeat,
    server: { name: "supportops-ai", version: "1.0.0", transport: "stdio", toolCount: 16, skillCount: 3, integrationCount: 1 },
    services: { openai: openaiOk, supabase: supabaseOk, nextjsApi: process.env.SUPPORTOPS_API_URL ?? "http://localhost:3000" },
    stats,
    activity,
  });
}
