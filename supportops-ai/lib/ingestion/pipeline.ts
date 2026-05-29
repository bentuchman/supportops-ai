/**
 * Ingestion pipeline — the heart of the Zendesk integration.
 *
 * For each raw Zendesk ticket:
 *   1. Normalize → ticket_text + metadata
 *   2. Deduplicate by external_id (skip if already imported)
 *   3. Save to Supabase (source: "zendesk")
 *   4. Analyze via Ticket Analysis Agent
 *   5. Update Supabase row with analysis output
 */

import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { ZendeskClient, ZendeskTicket } from "@/lib/adapters/zendesk";
import { analyzeTicket } from "@/lib/adapters/openai";
import { findExisting } from "@/lib/ingestion/deduplicator";

export interface IngestionResult {
  externalId: string;
  status: "imported" | "skipped" | "failed";
  ticketId?: string;
  error?: string;
}

export interface PipelineStats {
  total: number;
  imported: number;
  skipped: number;
  failed: number;
  results: IngestionResult[];
}

/** Process a single Zendesk ticket through the full pipeline. */
export async function processZendeskTicket(
  raw: ZendeskTicket,
  options: { analyze?: boolean } = {}
): Promise<IngestionResult> {
  const externalId = ZendeskClient.externalId(raw.id);
  const externalUrl = ZendeskClient.externalUrl(raw.id);
  const ticketText = ZendeskClient.formatTicketText(raw);

  // Step 2: deduplicate
  if (isSupabaseConfigured()) {
    const existing = await findExisting(externalId);
    if (existing) {
      return { externalId, status: "skipped" };
    }
  }

  try {
    // Step 3: save to Supabase
    let ticketId: string | undefined;

    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data, error } = await sb
        .from("tickets")
        .insert({
          ticket_text: ticketText,
          source: "zendesk",
          external_id: externalId,
          external_url: externalUrl,
          analyzed_at: null,
        })
        .select("id")
        .single();

      if (error) throw new Error(error.message);
      ticketId = data.id as string;
    }

    // Step 4: analyze (if OpenAI key is available)
    if (options.analyze !== false && process.env.OPENAI_API_KEY) {
      try {
        const analysis = await analyzeTicket(ticketText);

        // Step 5: update with analysis
        if (isSupabaseConfigured() && ticketId) {
          const sb = getSupabase();
          await sb
            .from("tickets")
            .update({ analysis, analyzed_at: new Date().toISOString() })
            .eq("id", ticketId);
        }
      } catch (analysisErr) {
        // Analysis failure doesn't fail the import — ticket is saved, just unanalyzed
        console.error(`[pipeline] analysis failed for ${externalId}:`, analysisErr);
      }
    }

    return { externalId, status: "imported", ticketId };
  } catch (err) {
    return {
      externalId,
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Process a batch of Zendesk tickets.
 * Runs with bounded concurrency (default 3) to stay within rate limits.
 */
export async function processBatch(
  tickets: ZendeskTicket[],
  options: { analyze?: boolean; concurrency?: number } = {}
): Promise<PipelineStats> {
  const { concurrency = 3 } = options;
  const results: IngestionResult[] = [];

  // Process in chunks to avoid hammering OpenAI
  for (let i = 0; i < tickets.length; i += concurrency) {
    const chunk = tickets.slice(i, i + concurrency);
    const chunkResults = await Promise.allSettled(
      chunk.map((t) => processZendeskTicket(t, options))
    );
    for (const r of chunkResults) {
      results.push(
        r.status === "fulfilled"
          ? r.value
          : { externalId: "unknown", status: "failed", error: (r as PromiseRejectedResult).reason?.message }
      );
    }
  }

  return {
    total: results.length,
    imported: results.filter((r) => r.status === "imported").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    failed: results.filter((r) => r.status === "failed").length,
    results,
  };
}
