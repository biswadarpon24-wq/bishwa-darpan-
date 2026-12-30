import "server-only";
import { createClient } from "@/lib/supabase/server";

// খবরের ফর্মের জন্য ক্যাটাগরি ও ট্যাগের তালিকা
export async function getFormSupport() {
  const supabase = await createClient();
  const [{ data: categories }, { data: tags }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, parent_id")
      .order("sort_order")
      .order("id"),
    supabase.from("tags").select("name").order("name").limit(300),
  ]);
  return {
    categories: (categories ?? []) as {
      id: number;
      name: string;
      parent_id: number | null;
    }[],
    tagSuggestions: ((tags ?? []) as { name: string }[]).map((t) => t.name),
  };
}
