/**
 * Thin HTTP client that proxies AI-heavy operations to the Next.js app.
 * Set SUPPORTOPS_API_URL to wherever the Next.js dev server is running
 * (default: http://localhost:3000).
 */

const BASE = process.env.SUPPORTOPS_API_URL ?? "http://localhost:3000";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok || (data as { error?: string }).error) {
    throw new Error(
      (data as { error?: string }).error ?? `HTTP ${res.status} from ${path}`
    );
  }
  return data;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  const data = (await res.json()) as T;
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${path}`);
  return data;
}

// ─── Agent runner ──────────────────────────────────────────────────────────────

export interface AgentRunParams {
  agentId: "ticket-analysis" | "escalation" | "product-feedback" | "knowledge-base";
  ticketText: string;
  analysisContext?: unknown;
}

export const apiClient = {
  runAgent: (params: AgentRunParams) =>
    post<Record<string, unknown>>("/api/agents/run", params),

  searchKB: (query: string, limit = 5) =>
    post<Record<string, unknown>>("/api/kb/search", { query, limit }),

  generateKBArticle: (title: string, description?: string) =>
    post<Record<string, unknown>>("/api/kb/generate", { title, description }),

  getInsights: () => get<Record<string, unknown>>("/api/insights"),

  getAnalytics: (period: 7 | 30) =>
    get<Record<string, unknown>>(`/api/analytics?period=${period}`),

  generateSummary: (insights: unknown) =>
    post<{ executiveSummary: string }>("/api/insights/generate", insights),
};
