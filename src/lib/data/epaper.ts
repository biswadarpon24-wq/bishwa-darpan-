import { createPublicClient } from "@/lib/supabase/public";

export type Epaper = {
  id: number;
  edition_date: string;
  title: string;
  pdf_path: string;
  cover_path: string | null;
};

export async function getEpapers(limit = 40): Promise<Epaper[]> {
  try {
    const { data } = await createPublicClient()
      .from("epapers")
      .select("id, edition_date, title, pdf_path, cover_path")
      .eq("is_published", true)
      .order("edition_date", { ascending: false })
      .limit(limit);
    return (data ?? []) as Epaper[];
  } catch {
    return [];
  }
}

export async function getEpaper(date: string): Promise<Epaper | null> {
  try {
    const { data } = await createPublicClient()
      .from("epapers")
      .select("id, edition_date, title, pdf_path, cover_path")
      .eq("edition_date", date)
      .eq("is_published", true)
      .maybeSingle();
    return (data as Epaper | null) ?? null;
  } catch {
    return null;
  }
}
