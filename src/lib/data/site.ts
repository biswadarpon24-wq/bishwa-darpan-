import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { mergeSettings, type SiteSettings } from "@/lib/types";

export type Category = {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  sort_order: number;
};

// ডাটাবেসে সমস্যা হলেও যেন পুরো সাইট বসে না যায়, তাই ব্যর্থ হলে ফাঁকা ফল দেওয়া হয়
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const { data } = await createPublicClient()
      .from("settings")
      .select("value")
      .eq("key", "site")
      .maybeSingle();
    return mergeSettings(data?.value);
  } catch {
    return mergeSettings(null);
  }
});

export const getCategories = cache(async (): Promise<Category[]> => {
  try {
    const { data } = await createPublicClient()
      .from("categories")
      .select("id, name, slug, parent_id, sort_order")
      .order("sort_order")
      .order("id");
    return (data ?? []) as Category[];
  } catch {
    return [];
  }
});

export const getFooterPages = cache(
  async (): Promise<{ slug: string; title: string }[]> => {
    try {
      const { data } = await createPublicClient()
        .from("static_pages")
        .select("slug, title")
        .eq("show_in_footer", true)
        .order("sort_order")
        .order("id");
      return (data ?? []) as { slug: string; title: string }[];
    } catch {
      return [];
    }
  },
);
