import { getSupabase } from "@/lib/supabase";
import { KBArticle, KBSearchResult, KBSearchResponse, SearchConfidence } from "@/lib/types";

// ─── Auto-categorise generated articles ──────────────────────────────────────

export function inferCategory(title: string): string {
  const t = title.toLowerCase();
  if (/sso|saml|oauth|azure|microsoft.*log|google.*log|auth|sign.?in|ldap|okta|identity|passw|mfa|2fa/.test(t)) return "Authentication";
  if (/api|rate.?limit|webhook|sdk|endpoint|token|rest|graphql/.test(t)) return "API";
  if (/export|csv|download|pdf|report|scheduled.?export/.test(t)) return "Data Export";
  if (/bill|invoice|payment|subscription|plan|pricing/.test(t)) return "Billing";
  if (/onboard|getting.?start|setup|install|first.*account|welcome/.test(t)) return "Onboarding";
  if (/integrat|connect|sync|zapier|slack|zendesk|hubspot|salesforce/.test(t)) return "Integrations";
  if (/dashboard|chart|metric|widget|analytics/.test(t)) return "Dashboard";
  if (/perform|slow|speed|load|timeout|large.?dataset/.test(t)) return "Performance";
  if (/role|permiss|team|member|admin|access/.test(t)) return "Account Management";
  return "General";
}

export function inferTags(title: string, content: string): string[] {
  const s = `${title} ${content}`.toLowerCase();
  const patterns: [RegExp, string][] = [
    [/azure.?ad|azure active directory/g, "azure-ad"],
    [/microsoft/g, "microsoft"],
    [/sso|single sign.?on/g, "sso"],
    [/saml/g, "saml"],
    [/oauth/g, "oauth"],
    [/rate.?limit/g, "rate-limiting"],
    [/\b429\b/g, "429"],
    [/webhook/g, "webhooks"],
    [/export/g, "export"],
    [/\bcsv\b/g, "csv"],
    [/\bpdf\b/g, "pdf"],
    [/billing|invoice/g, "billing"],
    [/\bapi\b/g, "api"],
    [/onboard/g, "onboarding"],
    [/2fa|mfa|two.factor/g, "mfa"],
  ];
  const found = new Set<string>();
  for (const [rx, tag] of patterns) {
    rx.lastIndex = 0;
    if (rx.test(s)) found.add(tag);
  }
  return [...found].slice(0, 6);
}

// ─── Two-threshold confidence search ─────────────────────────────────────────

const EXACT_THRESHOLD = 0.68;   // same-topic vector match
const RELATED_THRESHOLD = 0.40; // semantically adjacent — show rather than hide

function deriveSuggestedTitle(query: string): string {
  const q = query.trim();
  const lower = q.toLowerCase();
  // If it looks like a topic phrase rather than a question, prefix "Setting Up" or leave as-is
  if (/^(how|what|why|where|when|can|does|is)\b/i.test(q)) return q;
  if (/\b(login|sso|auth|sign.?in)\b/.test(lower)) return `Setting Up ${q}`;
  if (/\berror|fail|broken|issue\b/.test(lower)) return `Troubleshooting: ${q}`;
  return `Guide to ${q}`;
}

export async function searchWithConfidence(
  embedding: number[],
  query: string
): Promise<KBSearchResponse> {
  // Pass 1: exact matches
  const exactMatches = await searchKBArticles(embedding, EXACT_THRESHOLD, 3);
  if (exactMatches.length > 0) {
    return {
      confidence: "exact",
      exactMatches,
      relatedMatches: [],
      suggestGeneration: false,
      suggestedTitle: deriveSuggestedTitle(query),
      source: "vector",
    };
  }
  // Pass 2: related matches
  const relatedMatches = await searchKBArticles(embedding, RELATED_THRESHOLD, 3);
  const confidence: SearchConfidence = relatedMatches.length > 0 ? "related" : "none";
  return {
    confidence,
    exactMatches: [],
    relatedMatches,
    suggestGeneration: true,
    suggestedTitle: deriveSuggestedTitle(query),
    source: "vector",
  };
}

export interface SaveArticleInput {
  title: string;
  content: string;
  category: string;
  tags: string[];
  embedding: number[];
}

export async function saveKBArticle(input: SaveArticleInput): Promise<string> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("kb_articles")
    .insert({
      title: input.title,
      content: input.content,
      category: input.category,
      tags: input.tags,
      embedding: `[${input.embedding.join(",")}]`,
    })
    .select("id")
    .single();
  if (error) throw new Error(`saveKBArticle: ${error.message}`);
  return data.id as string;
}

// Pure JS cosine similarity — bypasses index issues entirely
function cosine(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot  += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

export async function searchKBArticles(
  embedding: number[],
  threshold = 0.65,
  limit = 3
): Promise<KBSearchResult[]> {
  const sb = getSupabase();

  // Try the RPC function first (uses DB-side vector index)
  try {
    const { data, error } = await sb.rpc("match_kb_articles", {
      query_embedding: `[${embedding.join(",")}]`,
      match_threshold: threshold,
      match_count: limit,
    });
    if (!error && data && (data as unknown[]).length > 0) {
      return ((data ?? []) as Array<{
        id: string; title: string; content: string;
        category: string; tags: string[]; similarity: number;
      }>).map((row) => ({
        id: row.id, title: row.title, content: row.content,
        category: row.category, tags: row.tags ?? [],
        createdAt: new Date().toISOString(), similarity: row.similarity,
      }));
    }
  } catch {
    // Fall through to JS similarity
  }

  // Fallback: fetch all embeddings and compute similarity in JS.
  // Bypasses ivfflat index issues on small tables.
  const { data: rows, error: fetchError } = await sb
    .from("kb_articles")
    .select("id, title, content, category, tags, embedding, created_at")
    .not("embedding", "is", null);

  if (fetchError || !rows) return [];

  return rows
    .map((row) => {
      const raw = row.embedding as string;
      const stored = raw.slice(1, -1).split(",").map(Number);
      const similarity = cosine(embedding, stored);
      return {
        id: row.id as string,
        title: row.title as string,
        content: row.content as string,
        category: row.category as string,
        tags: (row.tags as string[]) ?? [],
        createdAt: row.created_at as string,
        similarity,
      };
    })
    .filter((r) => r.similarity > threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

export async function getAllKBArticles(): Promise<KBArticle[]> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("kb_articles")
    .select("id, title, content, category, tags, created_at")
    .order("category")
    .order("title");
  if (error) throw new Error(`getAllKBArticles: ${error.message}`);
  return ((data ?? []) as Array<{
    id: string; title: string; content: string;
    category: string; tags: string[]; created_at: string;
  }>).map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags ?? [],
    createdAt: row.created_at,
  }));
}

export async function getKBArticleCount(): Promise<number> {
  const sb = getSupabase();
  const { count, error } = await sb
    .from("kb_articles")
    .select("*", { count: "exact", head: true });
  if (error) return 0;
  return count ?? 0;
}
