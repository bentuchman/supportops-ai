/**
 * Zendesk REST API client.
 * Uses email:token Basic Auth — no OAuth required for server-side access.
 *
 * Required env vars:
 *   ZENDESK_SUBDOMAIN  — "acme" for acme.zendesk.com
 *   ZENDESK_EMAIL      — admin email address
 *   ZENDESK_API_TOKEN  — generated in Zendesk Admin → Apps & Integrations → API → Zendesk API
 */

export interface ZendeskTicket {
  id: number;
  subject: string;
  description: string;    // first comment body
  status: "new" | "open" | "pending" | "hold" | "solved" | "closed";
  priority: "urgent" | "high" | "normal" | "low" | null;
  created_at: string;     // ISO 8601
  updated_at: string;
  requester_id: number;
  assignee_id: number | null;
  url: string;
  tags: string[];
}

export interface ZendeskAccountInfo {
  subdomain: string;
  name: string;
  ticketCount: number;
}

export interface ZendeskFetchOptions {
  limit?: number;         // max tickets to fetch (default 100)
  status?: string;        // "open", "pending", "solved", etc.
  since?: string;         // ISO date — only tickets created after this
  sortBy?: "created_at" | "updated_at";
  sortOrder?: "asc" | "desc";
}

function isConfigured(): boolean {
  return !!(
    process.env.ZENDESK_SUBDOMAIN &&
    process.env.ZENDESK_EMAIL &&
    process.env.ZENDESK_API_TOKEN
  );
}

function getAuthHeader(): string {
  const email = process.env.ZENDESK_EMAIL!;
  const token = process.env.ZENDESK_API_TOKEN!;
  return "Basic " + Buffer.from(`${email}/token:${token}`).toString("base64");
}

function baseUrl(): string {
  return `https://${process.env.ZENDESK_SUBDOMAIN}.zendesk.com/api/v2`;
}

async function zdFetch<T>(path: string): Promise<T> {
  if (!isConfigured()) {
    throw new Error("Zendesk is not configured. Set ZENDESK_SUBDOMAIN, ZENDESK_EMAIL, and ZENDESK_API_TOKEN.");
  }
  const res = await fetch(`${baseUrl()}${path}`, {
    headers: {
      Authorization: getAuthHeader(),
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Zendesk API error ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const ZendeskClient = {
  isConfigured,

  async healthCheck(): Promise<{ healthy: boolean; account?: ZendeskAccountInfo; error?: string }> {
    if (!isConfigured()) {
      return { healthy: false, error: "Missing ZENDESK_SUBDOMAIN, ZENDESK_EMAIL, or ZENDESK_API_TOKEN" };
    }
    try {
      const data = await zdFetch<{ account_settings: { account: { name: string; subdomain: string } } }>(
        "/account_settings.json"
      );
      const countData = await zdFetch<{ count: { value: number } }>("/tickets/count.json");
      return {
        healthy: true,
        account: {
          subdomain: process.env.ZENDESK_SUBDOMAIN!,
          name: data.account_settings?.account?.name ?? process.env.ZENDESK_SUBDOMAIN!,
          ticketCount: countData.count?.value ?? 0,
        },
      };
    } catch (err) {
      return { healthy: false, error: err instanceof Error ? err.message : "Unknown error" };
    }
  },

  async fetchTickets(opts: ZendeskFetchOptions = {}): Promise<ZendeskTicket[]> {
    const {
      limit = 100,
      status,
      since,
      sortBy = "created_at",
      sortOrder = "desc",
    } = opts;

    const params = new URLSearchParams({
      per_page: String(Math.min(limit, 100)),
      sort_by: sortBy,
      sort_order: sortOrder,
    });

    // Use search API if filters are applied
    if (status || since) {
      let query = "type:ticket";
      if (status) query += ` status:${status}`;
      if (since) query += ` created>${since}`;
      params.set("query", query);

      const data = await zdFetch<{ results: ZendeskTicket[] }>(
        `/search.json?${params}`
      );
      return data.results ?? [];
    }

    // Otherwise use the tickets list endpoint
    const data = await zdFetch<{ tickets: ZendeskTicket[] }>(
      `/tickets.json?${params}`
    );
    return data.tickets ?? [];
  },

  async fetchTicket(id: number): Promise<ZendeskTicket> {
    const data = await zdFetch<{ ticket: ZendeskTicket }>(`/tickets/${id}.json`);
    return data.ticket;
  },

  /** Build the ticket_text string from Zendesk subject + description */
  formatTicketText(ticket: ZendeskTicket): string {
    const subject = ticket.subject ? `Subject: ${ticket.subject}\n\n` : "";
    const body = ticket.description ?? "(no description)";
    const meta = [
      ticket.status ? `Status: ${ticket.status}` : null,
      ticket.priority ? `Priority: ${ticket.priority}` : null,
      ticket.tags?.length ? `Tags: ${ticket.tags.join(", ")}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    return `${subject}${body}${meta ? `\n\n[${meta}]` : ""}`.trim();
  },

  /** External ID format — namespaced to prevent collisions with other sources */
  externalId(ticketId: number): string {
    return `zendesk:${ticketId}`;
  },

  externalUrl(ticketId: number): string {
    return `https://${process.env.ZENDESK_SUBDOMAIN}.zendesk.com/agent/tickets/${ticketId}`;
  },
};
