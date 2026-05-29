import { NextResponse } from "next/server";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

interface TableStatus {
  table: string;
  exists: boolean;
  rowCount: number | null;
  error?: string;
}

async function countTable(sb: ReturnType<typeof getSupabase>, table: string): Promise<TableStatus> {
  try {
    const { count, error } = await sb
      .from(table)
      .select("*", { count: "exact", head: true });
    if (error) return { table, exists: false, rowCount: null, error: error.message };
    return { table, exists: true, rowCount: count ?? 0 };
  } catch (err) {
    return {
      table,
      exists: false,
      rowCount: null,
      error: err instanceof Error ? err.message : "unknown",
    };
  }
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      message: "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set in .env.local",
    });
  }

  const sb = getSupabase();
  const tables = ["tickets", "product_insights", "kb_articles"];
  const results = await Promise.all(tables.map((t) => countTable(sb, t)));

  const allExist = results.every((r) => r.exists);

  return NextResponse.json({
    configured: true,
    healthy: allExist,
    tables: results,
    checkedAt: new Date().toISOString(),
  });
}
