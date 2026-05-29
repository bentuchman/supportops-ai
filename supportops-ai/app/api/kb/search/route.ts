import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { createEmbedding } from "@/lib/adapters/embeddings";
import { searchWithConfidence } from "@/lib/db/kb";
import { KB_SEED_ARTICLES } from "@/lib/kb-articles";
import { KBSearchResponse, SearchConfidence } from "@/lib/types";

// ─── Keyword fallback (no Supabase) ──────────────────────────────────────────
// Scores: title match → 0.90, content/tag match → 0.65

// Exact threshold for keyword scoring: ≥60% of query words must appear in title
const KEYWORD_EXACT_TITLE_RATIO = 0.6;
const KEYWORD_EXACT_MIN_SCORE = 0.88;

function keywordSearch(query: string, limit: number): KBSearchResponse {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  if (words.length === 0) {
    return { confidence: "none", exactMatches: [], relatedMatches: [], suggestGeneration: true, suggestedTitle: query, source: "keyword" };
  }

  const scored = KB_SEED_ARTICLES.map((a, i) => {
    const titleLower = a.title.toLowerCase();
    const haystack = `${a.content} ${a.tags.join(" ")}`.toLowerCase();
    const titleHits = words.filter((w) => titleLower.includes(w)).length;
    const contentHits = words.filter((w) => haystack.includes(w)).length;
    const titleRatio = titleHits / words.length;

    // Score: requires most query words in title to be "exact"-level
    const similarity =
      titleRatio >= KEYWORD_EXACT_TITLE_RATIO
        ? 0.85 + titleRatio * 0.1          // ≥60% title match → 0.91+
        : titleHits > 0
        ? 0.58 + titleRatio * 0.25         // partial title hit → 0.58–0.73
        : contentHits > 0
        ? 0.42 + (contentHits / words.length) * 0.1  // content only → 0.42–0.52
        : 0;

    return {
      id: `seed-${i}`,
      title: a.title,
      content: a.content,
      category: a.category,
      tags: a.tags,
      createdAt: new Date().toISOString(),
      similarity,
    };
  })
    .filter((r) => r.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);

  const exactMatches = scored.filter((r) => r.similarity >= KEYWORD_EXACT_MIN_SCORE);
  const relatedMatches = scored.filter((r) => r.similarity < KEYWORD_EXACT_MIN_SCORE);

  const confidence: SearchConfidence =
    exactMatches.length > 0 ? "exact" : relatedMatches.length > 0 ? "related" : "none";

  // Build a readable suggested title
  const capitalized = query.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  const suggestedTitle =
    /\b(sso|auth|login|sign.?in)\b/i.test(query)
      ? `Setting Up ${capitalized}`
      : /\berror|fail|broken\b/i.test(query)
      ? `Troubleshooting: ${capitalized}`
      : `Guide to ${capitalized}`;

  return {
    confidence,
    exactMatches,
    relatedMatches: confidence === "exact" ? [] : relatedMatches,
    suggestGeneration: confidence !== "exact",
    suggestedTitle,
    source: "keyword",
  };
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const { query, limit = 5 } = await req.json();

  if (!query || typeof query !== "string" || query.trim().length < 3) {
    return NextResponse.json({ error: "Query too short." }, { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY not configured." }, { status: 500 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(keywordSearch(query.trim(), limit));
  }

  try {
    const embedding = await createEmbedding(query.trim());
    const result = await searchWithConfidence(embedding, query.trim());
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
