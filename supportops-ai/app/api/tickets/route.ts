import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { saveTicket, SaveTicketInput } from "@/lib/db/tickets";

export async function POST(req: NextRequest) {
  const body: SaveTicketInput = await req.json();

  if (!body.ticketText || typeof body.ticketText !== "string" || body.ticketText.trim().length < 10) {
    return NextResponse.json({ error: "ticketText is too short." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ id: null, skipped: true });
  }

  try {
    const id = await saveTicket({
      ticketText: body.ticketText,
      source: body.source ?? "unknown",
      analysis: body.analysis,
      escalation: body.escalation,
      feedback: body.feedback,
      kb: body.kb,
    });
    return NextResponse.json({ id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Save failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
