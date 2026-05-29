import { getSupabase, isConfigured } from "../lib/supabase.js";
import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const ticketToolDefinitions = [
  {
    name: "search_tickets",
    description:
      "Search support tickets stored in Supabase. Filter by keyword, category, priority, or source. Returns ticket text, analysis output, and metadata.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Full-text keyword to search in ticket_text",
        },
        category: {
          type: "string",
          description: "Filter by category e.g. 'Bug Reports', 'Data & Exports'",
        },
        priority: {
          type: "string",
          enum: ["low", "normal", "high", "urgent"],
          description: "Filter by AI-classified priority",
        },
        source: {
          type: "string",
          enum: ["analyze", "workflow", "test-mode"],
          description: "Filter by how the ticket was analyzed",
        },
        limit: {
          type: "number",
          description: "Max results (default 10, max 50)",
        },
      },
    },
  },
  {
    name: "get_ticket",
    description:
      "Fetch a single ticket by ID including all agent outputs: analysis, escalation decision, product feedback, and KB gap assessment.",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string", description: "UUID of the ticket" },
      },
    },
  },
  {
    name: "store_ticket",
    description:
      "Save a new support ticket to the database. Optionally run it through the analysis agent before storing.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: { type: "string", description: "Full text of the support ticket" },
        analyze: {
          type: "boolean",
          description: "If true, run the Ticket Analysis Agent before storing (default false)",
        },
      },
    },
  },
  {
    name: "run_workflow",
    description:
      "Run the full 4-agent orchestration pipeline on a ticket: Analysis → Escalation + Product Feedback + KB Agent (parallel, with context). Returns all four outputs.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: {
          type: "string",
          description: "Full text of the support ticket to process",
        },
      },
    },
  },
];

export async function handleTicketTool(name: string, args: Record<string, unknown>) {
  try {
    switch (name) {
      case "search_tickets": {
        if (!isConfigured()) return text("Supabase not configured — no tickets stored yet.");
        const sb = getSupabase();
        let query = sb
          .from("tickets")
          .select("id, ticket_text, source, analysis, escalation, created_at")
          .order("created_at", { ascending: false })
          .limit(Math.min(Number(args.limit ?? 10), 50));

        if (args.query) {
          query = query.ilike("ticket_text", `%${args.query}%`);
        }
        if (args.source) {
          query = query.eq("source", args.source);
        }

        const { data, error: err } = await query;
        if (err) return error(err.message);

        const filtered = (data ?? []).filter((row) => {
          const a = row.analysis as Record<string, unknown> | null;
          if (args.category && a?.category !== args.category) return false;
          if (args.priority && a?.priority !== args.priority) return false;
          return true;
        });

        if (filtered.length === 0) return text("No tickets found matching your filters.");

        const rows = filtered.map((row) => {
          const a = row.analysis as Record<string, unknown> | null;
          return {
            id: row.id,
            preview: String(row.ticket_text).slice(0, 120) + "…",
            source: row.source,
            category: a?.category ?? "—",
            priority: a?.priority ?? "—",
            sentiment: a?.sentiment ?? "—",
            created_at: row.created_at,
          };
        });

        return text({ count: rows.length, tickets: rows });
      }

      case "get_ticket": {
        if (!isConfigured()) return text("Supabase not configured.");
        const sb = getSupabase();
        const { data, error: err } = await sb
          .from("tickets")
          .select("*")
          .eq("id", args.id)
          .single();
        if (err) return error(err.message);
        if (!data) return text(`No ticket found with id: ${args.id}`);
        return text(data);
      }

      case "store_ticket": {
        if (!isConfigured()) return text("Supabase not configured — cannot store ticket.");
        const ticketText = String(args.ticket_text);
        let analysis: unknown = null;

        if (args.analyze) {
          const result = await apiClient.runAgent({
            agentId: "ticket-analysis",
            ticketText,
          });
          analysis = result;
        }

        const sb = getSupabase();
        const { data, error: err } = await sb
          .from("tickets")
          .insert({
            ticket_text: ticketText,
            source: "mcp",
            analysis: analysis ?? null,
            analyzed_at: analysis ? new Date().toISOString() : null,
          })
          .select("id")
          .single();

        if (err) return error(err.message);
        return text({
          stored: true,
          id: data.id,
          analyzed: !!analysis,
        });
      }

      case "run_workflow": {
        const ticketText = String(args.ticket_text);

        // Step 1: analysis
        const analysis = await apiClient.runAgent({ agentId: "ticket-analysis", ticketText });

        // Step 2: parallel downstream agents with context
        const [escalation, feedback, kb] = await Promise.allSettled([
          apiClient.runAgent({ agentId: "escalation", ticketText, analysisContext: analysis }),
          apiClient.runAgent({ agentId: "product-feedback", ticketText, analysisContext: analysis }),
          apiClient.runAgent({ agentId: "knowledge-base", ticketText, analysisContext: analysis }),
        ]);

        // Persist to DB if configured
        if (isConfigured()) {
          const sb = getSupabase();
          await sb.from("tickets").insert({
            ticket_text: ticketText,
            source: "mcp",
            analysis,
            escalation: escalation.status === "fulfilled" ? escalation.value : null,
            feedback: feedback.status === "fulfilled" ? feedback.value : null,
            kb: kb.status === "fulfilled" ? kb.value : null,
            analyzed_at: new Date().toISOString(),
          });
        }

        return text({
          analysis,
          escalation: escalation.status === "fulfilled" ? escalation.value : { error: (escalation as PromiseRejectedResult).reason?.message },
          product_feedback: feedback.status === "fulfilled" ? feedback.value : { error: (feedback as PromiseRejectedResult).reason?.message },
          kb_assessment: kb.status === "fulfilled" ? kb.value : { error: (kb as PromiseRejectedResult).reason?.message },
        });
      }

      default:
        return error(`Unknown ticket tool: ${name}`);
    }
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
