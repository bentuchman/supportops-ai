import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { isSupabaseConfigured } from "@/lib/supabase";
import { createEmbedding } from "@/lib/adapters/embeddings";
import { saveKBArticle, inferCategory, inferTags } from "@/lib/db/kb";

export async function POST(req: NextRequest) {
  const { title, description, relatedArticles = [] } = await req.json();

  if (!title || typeof title !== "string" || title.trim().length < 3) {
    return NextResponse.json({ error: "title is required." }, { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY not configured." }, { status: 500 });
  }

  const relatedContext =
    relatedArticles.length > 0
      ? `\n\nThese related articles already exist — do not duplicate their content:\n${relatedArticles
          .map((a: string, i: number) => `${i + 1}. ${a}`)
          .join("\n")}`
      : "";

  const prompt = `You are a technical writer for a SaaS support knowledge base.

Title: ${title.trim()}
${description ? `Gap description: ${description}` : ""}${relatedContext}

Write a clear, helpful KB article in plain prose — no markdown headers or bullet lists, just clean paragraphs. Include:
1. What this feature/topic is and why it matters to the customer
2. Step-by-step instructions or explanation (be specific)
3. Common problems and how to resolve them

Under 300 words. Second-person ("you", "your"). Be direct and practical.`;

  let content: string;
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 500,
    });
    content = response.choices[0].message.content ?? "";
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const category = inferCategory(title);
  const tags = inferTags(title, content);

  // Embed and save to Supabase when available → makes article searchable immediately
  if (isSupabaseConfigured()) {
    try {
      const embeddingText = `${title.trim()}\n\n${content}`;
      const embedding = await createEmbedding(embeddingText);
      const id = await saveKBArticle({ title: title.trim(), content, category, tags, embedding });
      return NextResponse.json({
        title: title.trim(),
        content,
        category,
        tags,
        id,
        saved: true,
      });
    } catch (err) {
      console.error("[kb/generate] save failed:", err);
      // Return the generated content even if save fails
    }
  }

  return NextResponse.json({
    title: title.trim(),
    content,
    category,
    tags,
    id: null,
    saved: false,
  });
}
