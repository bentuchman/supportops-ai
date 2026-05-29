import { getSupabase, isConfigured } from "../lib/supabase.js";
import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const kbToolDefinitions = [
  {
    name: "search_kb",
    description:
      "Semantically search the knowledge base using vector embeddings. Returns the most relevant articles with similarity scores and a confidence level (exact / related / none).",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string", description: "Search query — describe what you're looking for" },
        limit: { type: "number", description: "Max articles to return (default 5)" },
      },
    },
  },
  {
    name: "list_kb_articles",
    description:
      "List all articles in the knowledge base. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description:
            "Filter by category: Authentication, API, Data Export, Integrations, Billing, Onboarding, Dashboard, Performance, Reports, Account Management",
        },
      },
    },
  },
  {
    name: "get_kb_article",
    description: "Fetch the full content of a single KB article by its ID.",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string", description: "UUID of the KB article" },
      },
    },
  },
  {
    name: "create_kb_article",
    description:
      "Generate a new KB article using GPT-4o mini, embed it, and save it to the database. The article becomes immediately searchable after creation.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string", description: "Title for the new article" },
        description: {
          type: "string",
          description: "Optional description of the gap this article should fill",
        },
      },
    },
  },
  {
    name: "find_kb_gaps",
    description:
      "Run the Knowledge Base Agent on a support ticket to detect documentation gaps — topics the ticket raises that have no matching KB article. Returns the gap description, a suggested article title, and an article outline.",
    inputSchema: {
      type: "object",
      required: ["ticket_text"],
      properties: {
        ticket_text: { type: "string", description: "Support ticket text to analyse for KB gaps" },
      },
    },
  },
];

export async function handleKBTool(name: string, args: Record<string, unknown>) {
  try {
    switch (name) {
      case "search_kb": {
        const result = await apiClient.searchKB(String(args.query), Number(args.limit ?? 5));
        const resp = result as {
          confidence: string;
          exactMatches: unknown[];
          relatedMatches: unknown[];
          suggestGeneration: boolean;
          suggestedTitle: string;
          source: string;
        };

        const matches = [...(resp.exactMatches ?? []), ...(resp.relatedMatches ?? [])];

        if (matches.length === 0) {
          return text({
            confidence: resp.confidence,
            message: `No articles found for "${args.query}"`,
            suggestion: resp.suggestGeneration
              ? `Consider creating: "${resp.suggestedTitle}" — use create_kb_article`
              : undefined,
          });
        }

        return text({
          confidence: resp.confidence,
          source: resp.source,
          articles: matches,
          ...(resp.suggestGeneration && {
            gap_detected: true,
            suggested_title: resp.suggestedTitle,
          }),
        });
      }

      case "list_kb_articles": {
        if (!isConfigured()) return text("Supabase not configured — KB not available.");
        const sb = getSupabase();
        let query = sb
          .from("kb_articles")
          .select("id, title, category, tags, created_at")
          .order("category")
          .order("title");

        if (args.category) {
          query = query.eq("category", args.category);
        }

        const { data, error: err } = await query;
        if (err) return error(err.message);

        const articles = (data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          category: row.category,
          tags: row.tags,
          created_at: row.created_at,
        }));

        return text({ count: articles.length, articles });
      }

      case "get_kb_article": {
        if (!isConfigured()) return text("Supabase not configured.");
        const sb = getSupabase();
        const { data, error: err } = await sb
          .from("kb_articles")
          .select("id, title, content, category, tags, created_at")
          .eq("id", args.id)
          .single();

        if (err) return error(err.message);
        if (!data) return text(`No article found with id: ${args.id}`);
        return text(data);
      }

      case "create_kb_article": {
        const result = await apiClient.generateKBArticle(
          String(args.title),
          args.description ? String(args.description) : undefined
        );
        const resp = result as { title: string; content: string; category: string; tags: string[]; id: string | null; saved: boolean };

        return text({
          title: resp.title,
          category: resp.category,
          tags: resp.tags,
          id: resp.id,
          saved: resp.saved,
          message: resp.saved
            ? `Article saved and indexed. Future searches for related topics will now find it.`
            : `Article generated but not saved — configure Supabase to enable storage.`,
          content_preview: resp.content.slice(0, 200) + "…",
        });
      }

      case "find_kb_gaps": {
        const result = await apiClient.runAgent({
          agentId: "knowledge-base",
          ticketText: String(args.ticket_text),
        });
        const resp = result as {
          hasGap: boolean;
          gapSummary: string;
          suggestedArticleTitle: string;
          suggestedOutline: string[];
          searchKeywords: string[];
          confidence: number;
        };

        if (!resp.hasGap) {
          return text({
            has_gap: false,
            confidence: resp.confidence,
            message: "No KB gap detected — the ticket topic appears to be covered by existing documentation.",
          });
        }

        return text({
          has_gap: true,
          confidence: resp.confidence,
          gap_summary: resp.gapSummary,
          suggested_article_title: resp.suggestedArticleTitle,
          suggested_outline: resp.suggestedOutline,
          search_keywords: resp.searchKeywords,
          next_step: `Use create_kb_article with title "${resp.suggestedArticleTitle}" to fill this gap.`,
        });
      }

      default:
        return error(`Unknown KB tool: ${name}`);
    }
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
