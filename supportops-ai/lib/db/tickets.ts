import { getSupabase } from "@/lib/supabase";
import {
  TicketAnalysis,
  EscalationAgentOutput,
  ProductFeedbackAgentOutput,
  KBAgentOutput,
} from "@/lib/types";

export interface TicketRow {
  id: string;
  ticket_text: string;
  source: string;
  analysis: TicketAnalysis | null;
  escalation: EscalationAgentOutput | null;
  feedback: ProductFeedbackAgentOutput | null;
  kb: KBAgentOutput | null;
  analyzed_at: string;
  created_at: string;
}

export interface SaveTicketInput {
  ticketText: string;
  source: "analyze" | "workflow" | "test-mode" | "zendesk" | "mcp" | "mcp-test";
  analysis?: TicketAnalysis;
  escalation?: EscalationAgentOutput;
  feedback?: ProductFeedbackAgentOutput;
  kb?: KBAgentOutput;
  externalId?: string;   // e.g. "zendesk:12345"
  externalUrl?: string;  // link back to source
}

export async function saveTicket(input: SaveTicketInput): Promise<string> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("tickets")
    .insert({
      ticket_text: input.ticketText,
      source: input.source,
      analysis: input.analysis ?? null,
      escalation: input.escalation ?? null,
      feedback: input.feedback ?? null,
      kb: input.kb ?? null,
      external_id: input.externalId ?? null,
      external_url: input.externalUrl ?? null,
      analyzed_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) throw new Error(`saveTicket: ${error.message}`);
  return data.id as string;
}

export async function getTicketsWithFeedback(): Promise<TicketRow[]> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("tickets")
    .select("*")
    .not("feedback", "is", null)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`getTicketsWithFeedback: ${error.message}`);
  return (data ?? []) as TicketRow[];
}
