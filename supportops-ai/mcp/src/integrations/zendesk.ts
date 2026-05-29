/**
 * ZendeskIntegration — implements BaseIntegration using the Next.js API routes.
 *
 * Env vars (same as the main app):
 *   ZENDESK_SUBDOMAIN, ZENDESK_EMAIL, ZENDESK_API_TOKEN
 *
 * The MCP server proxies all Zendesk calls through the Next.js app
 * so the Zendesk client code lives in one place.
 */

import { BaseIntegration, TicketFilter, ExternalTicket, NotificationPayload } from "./base.js";

const API = process.env.SUPPORTOPS_API_URL ?? "http://localhost:3000";

export class ZendeskIntegration extends BaseIntegration {
  readonly name = "zendesk";
  readonly description = "Zendesk Support — import tickets, trigger analysis, send notifications";

  private get isConfigured() {
    return !!(
      process.env.ZENDESK_SUBDOMAIN &&
      process.env.ZENDESK_EMAIL &&
      process.env.ZENDESK_API_TOKEN
    );
  }

  async fetchTickets(filter: TicketFilter = {}): Promise<ExternalTicket[]> {
    const res = await fetch(`${API}/api/zendesk/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        limit: filter.limit ?? 25,
        status: filter.status,
        analyze: true,
      }),
    });
    const data = (await res.json()) as { results?: Array<{ externalId: string; status: string; ticketId?: string }> };
    if (!res.ok) throw new Error((data as { error?: string }).error ?? "Import failed");

    // Return a summary — actual tickets are in Supabase
    return (data.results ?? [])
      .filter((r) => r.status === "imported")
      .map((r) => ({
        id: r.externalId.replace("zendesk:", ""),
        subject: `Ticket ${r.externalId}`,
        body: "",
        status: "open",
        priority: "normal",
        createdAt: new Date().toISOString(),
        source: "zendesk",
      }));
  }

  async pushNotification(_payload: NotificationPayload): Promise<void> {
    // Phase 3.2 — post internal note via Zendesk API
    throw new Error("Zendesk push notifications coming in Phase 3.2");
  }

  async healthCheck(): Promise<{ healthy: boolean; message: string }> {
    if (!this.isConfigured) {
      return { healthy: false, message: "Missing Zendesk environment variables" };
    }
    try {
      const res = await fetch(`${API}/api/zendesk/status`);
      const data = (await res.json()) as { healthy: boolean; account?: { name: string; ticketCount: number } };
      return {
        healthy: data.healthy,
        message: data.healthy
          ? `Connected to ${data.account?.name ?? "Zendesk"} — ${data.account?.ticketCount ?? 0} tickets`
          : "Zendesk connection failed",
      };
    } catch {
      return { healthy: false, message: "Could not reach Zendesk status endpoint" };
    }
  }
}
