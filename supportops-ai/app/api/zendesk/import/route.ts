import { NextRequest, NextResponse } from "next/server";
import { ZendeskClient } from "@/lib/adapters/zendesk";
import { processBatch } from "@/lib/ingestion/pipeline";

export async function POST(req: NextRequest) {
  if (!ZendeskClient.isConfigured()) {
    return NextResponse.json(
      { error: "Zendesk is not configured. Add ZENDESK_SUBDOMAIN, ZENDESK_EMAIL, ZENDESK_API_TOKEN to .env.local" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const limit = Math.min(Number(body.limit ?? 25), 100);
  const status = body.status as string | undefined;   // "open", "pending", etc.
  const since = body.since as string | undefined;     // ISO date
  const analyze = body.analyze !== false;             // default true

  try {
    // Fetch from Zendesk
    const tickets = await ZendeskClient.fetchTickets({ limit, status, since });

    if (tickets.length === 0) {
      return NextResponse.json({ imported: 0, skipped: 0, failed: 0, total: 0, message: "No tickets found with the given filters." });
    }

    // Run ingestion pipeline (normalize → deduplicate → save → analyze)
    const stats = await processBatch(tickets, { analyze, concurrency: 3 });

    return NextResponse.json({
      ...stats,
      message: `Processed ${stats.total} tickets: ${stats.imported} imported, ${stats.skipped} skipped (already imported), ${stats.failed} failed.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
