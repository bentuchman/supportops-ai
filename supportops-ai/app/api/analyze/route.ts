import { NextRequest, NextResponse } from "next/server";
import { analyzeTicket } from "@/lib/adapters/openai";
import { isSupabaseConfigured } from "@/lib/supabase";
import { saveTicket } from "@/lib/db/tickets";

export async function POST(req: NextRequest) {
  const { ticketText } = await req.json();

  if (!ticketText || typeof ticketText !== "string" || ticketText.trim().length < 10) {
    return NextResponse.json({ error: "Ticket text is too short." }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your_openai_api_key_here") {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  try {
    const analysis = await analyzeTicket(ticketText.trim());

    // Persist to DB asynchronously — never blocks the response
    if (isSupabaseConfigured()) {
      saveTicket({ ticketText: ticketText.trim(), source: "analyze", analysis }).catch(
        (err) => console.error("[analyze] save failed:", err)
      );
    }

    return NextResponse.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
