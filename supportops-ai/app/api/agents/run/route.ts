import { NextRequest, NextResponse } from "next/server";
import {
  analyzeTicket,
  runEscalationAgent,
  runProductFeedbackAgent,
  runKBAgent,
} from "@/lib/adapters/openai";
import { TicketAnalysis } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { agentId, ticketText, analysisContext } = await req.json() as {
    agentId: string;
    ticketText: string;
    analysisContext?: TicketAnalysis;
  };

  if (!ticketText || typeof ticketText !== "string" || ticketText.trim().length < 10) {
    return NextResponse.json({ error: "Ticket text is too short." }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const text = ticketText.trim();

  try {
    switch (agentId) {
      case "ticket-analysis":
        return NextResponse.json(await analyzeTicket(text));
      case "escalation":
        return NextResponse.json(await runEscalationAgent(text, analysisContext));
      case "product-feedback":
        return NextResponse.json(await runProductFeedbackAgent(text, analysisContext));
      case "knowledge-base":
        return NextResponse.json(await runKBAgent(text, analysisContext));
      default:
        return NextResponse.json({ error: `Unknown agent: ${agentId}` }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Agent failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
