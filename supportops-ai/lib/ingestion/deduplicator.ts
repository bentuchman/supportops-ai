import { getSupabase } from "@/lib/supabase";

/**
 * Check whether an external ticket has already been imported.
 * Returns the existing row ID if found, null otherwise.
 */
export async function findExisting(externalId: string): Promise<string | null> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("tickets")
    .select("id")
    .eq("external_id", externalId)
    .single();
  if (error || !data) return null;
  return data.id as string;
}
