/**
 * KB Gap Skill
 * Combines: search_kb → if no exact match → create_kb_article
 * Detects missing documentation and fills it automatically.
 */
import { apiClient } from "../lib/api-client.js";
import { text, error } from "../lib/format.js";

export const kbGapSkillDefinition = {
  name: "fill_kb_gap",
  description:
    "Detect and fill knowledge base gaps. Searches the KB for the query; if no exact article is found, generates a new article with GPT-4o mini, embeds it, and saves it so future searches find it immediately.",
  inputSchema: {
    type: "object",
    required: ["query"],
    properties: {
      query: {
        type: "string",
        description: "Topic or question to check against the KB",
      },
      auto_create: {
        type: "boolean",
        description:
          "If true and no exact match found, automatically generate and save an article (default true)",
      },
    },
  },
};

export async function handleKBGapSkill(args: Record<string, unknown>) {
  try {
    const query = String(args.query);
    const autoCreate = args.auto_create !== false;

    // Step 1: search
    const searchResult = await apiClient.searchKB(query, 3);
    const sr = searchResult as {
      confidence: string;
      exactMatches: Array<{ title: string; similarity: number }>;
      relatedMatches: Array<{ title: string; similarity: number }>;
      suggestGeneration: boolean;
      suggestedTitle: string;
    };

    if (sr.confidence === "exact") {
      return text({
        outcome: "covered",
        message: `KB already covers this topic.`,
        matched_articles: sr.exactMatches,
      });
    }

    // Gap detected
    if (!autoCreate) {
      return text({
        outcome: "gap_detected",
        message: `No exact article found for "${query}".`,
        related_articles: sr.relatedMatches,
        suggested_title: sr.suggestedTitle,
        next_step: "Call fill_kb_gap with auto_create: true, or use create_kb_article directly.",
      });
    }

    // Step 2: generate + save
    const created = await apiClient.generateKBArticle(sr.suggestedTitle, `User searched for: ${query}`);
    const c = created as { title: string; content: string; category: string; id: string | null; saved: boolean };

    return text({
      outcome: "gap_filled",
      article_title: c.title,
      category: c.category,
      saved: c.saved,
      id: c.id,
      related_articles_found: sr.relatedMatches.length,
      message: c.saved
        ? `Article created and indexed. Searching for "${query}" will now find it.`
        : `Article generated but not saved — Supabase not configured.`,
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err));
  }
}
