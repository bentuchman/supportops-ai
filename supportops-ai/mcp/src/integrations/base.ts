/**
 * BaseIntegration — abstract contract for all future external integrations.
 *
 * Each integration adapter (Zendesk, Intercom, Slack…) extends this class.
 * The MCP server discovers registered integrations via the IntegrationRegistry.
 */

export interface TicketFilter {
  status?: "open" | "pending" | "solved";
  priority?: "low" | "normal" | "high" | "urgent";
  since?: string;   // ISO date
  limit?: number;
}

export interface ExternalTicket {
  id: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  createdAt: string;
  source: string;   // e.g. "zendesk", "intercom"
  externalUrl?: string;
}

export interface NotificationPayload {
  channel: string;   // e.g. "#support-alerts"
  message: string;
  urgency?: "info" | "warning" | "critical";
}

export abstract class BaseIntegration {
  abstract readonly name: string;
  abstract readonly description: string;

  /** Pull tickets from the external system */
  abstract fetchTickets(filter: TicketFilter): Promise<ExternalTicket[]>;

  /** Send a notification back to the external system */
  abstract pushNotification(payload: NotificationPayload): Promise<void>;

  /** Human-readable health status */
  abstract healthCheck(): Promise<{ healthy: boolean; message: string }>;

  metadata() {
    return { name: this.name, description: this.description };
  }
}
