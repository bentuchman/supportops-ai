/**
 * Zendesk Webhook Receiver
 *
 * Zendesk Setup:
 *   Admin → Settings → Integrations → Webhooks → Create webhook
 *   URL:     https://your-domain.com/api/webhooks/zendesk
 *   Method:  POST
 *   Format:  JSON
 *   Auth:    Add header X-Zendesk-Webhook-Secret: <ZENDESK_WEBHOOK_SECRET>
 *
 *   Then create Triggers:
 *   Admin → Objects and rules → Business rules → Triggers → Add trigger
 *   Condition: Ticket is created (or updated)
 *   Action:    Notify webhook → select the webhook above
 *   Payload:   {"ticket_id": "{{ticket.id}}"}
 *
 * For local dev: use ngrok or Cloudflare tunnel to expose localhost:3000
 */

import { NextRequest, NextResponse } from "next/server";
import { ZendeskClient } from "@/lib/adapters/zendesk";
import { processZendeskTicket } from "@/lib/ingestion/pipeline";

export async function POST(req: NextRequest) {
  // Verify webhook secret if configured
  const secret = process.env.ZENDESK_WEBHOOK_SECRET;
  if (secret) {
    const incoming = req.headers.get("x-zendesk-webhook-secret");
    if (incoming !== secret) {
      return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const ticketId = body.ticket_id ?? body.id;
  if (!ticketId) {
    return NextResponse.json({ error: "Missing ticket_id in payload" }, { status: 400 });
  }

  if (!ZendeskClient.isConfigured()) {
    return NextResponse.json({ error: "Zendesk not configured" }, { status: 500 });
  }

  try {
    // Fetch the full ticket from Zendesk API
    const ticket = await ZendeskClient.fetchTicket(Number(ticketId));

    // Run through ingestion pipeline
    const result = await processZendeskTicket(ticket, { analyze: true });

    return NextResponse.json({
      ticketId: String(ticketId),
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing failed";
    console.error("[webhook/zendesk]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
