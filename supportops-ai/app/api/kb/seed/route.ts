import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { KB_SEED_ARTICLES } from "@/lib/kb-articles";
import { createEmbedding } from "@/lib/adapters/embeddings";
import { saveKBArticle, getKBArticleCount } from "@/lib/db/kb";

export async function POST() {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY not configured." }, { status: 500 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
  }

  const existing = await getKBArticleCount();
  if (existing > 0) {
    return NextResponse.json({ seeded: 0, message: `Already seeded (${existing} articles exist).` });
  }

  const results: string[] = [];
  for (const article of KB_SEED_ARTICLES) {
    try {
      const embeddingText = `${article.title}\n\n${article.content}`;
      const embedding = await createEmbedding(embeddingText);
      const id = await saveKBArticle({ ...article, embedding });
      results.push(id);
    } catch (err) {
      console.error(`[kb/seed] failed on "${article.title}":`, err);
    }
  }

  return NextResponse.json({ seeded: results.length, total: KB_SEED_ARTICLES.length });
}
