import { createPublicClient } from "@/lib/supabase/public";

export type PollOption = { id: number; label: string };
export type ActivePoll = {
  id: number;
  question: string;
  closed: boolean;
  options: PollOption[];
};

export type GalleryRow = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  created_at: string;
};

export type GalleryItem = {
  id: number;
  path: string;
  caption: string | null;
  credit: string | null;
};

export type VideoRow = {
  id: number;
  title: string;
  url: string;
  description: string | null;
  created_at: string;
};

// হোমপেজের সর্বশেষ সক্রিয় পোল
export async function getActivePoll(): Promise<ActivePoll | null> {
  try {
    const sb = createPublicClient();
    const { data: poll } = await sb
      .from("polls")
      .select("id, question, closes_at")
      .eq("is_active", true)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!poll) return null;
    const { data: options } = await sb
      .from("poll_options")
      .select("id, label")
      .eq("poll_id", poll.id)
      .order("sort_order")
      .order("id");
    if (!options || options.length < 2) return null;
    return {
      id: poll.id as number,
      question: poll.question as string,
      closed: poll.closes_at ? new Date(poll.closes_at as string).getTime() < Date.now() : false,
      options: options as PollOption[],
    };
  } catch {
    return null;
  }
}

export async function getGalleries(): Promise<GalleryRow[]> {
  try {
    const { data } = await createPublicClient()
      .from("galleries")
      .select("id, slug, title, description, created_at")
      .eq("is_published", true)
      .order("id", { ascending: false })
      .limit(60);
    return (data ?? []) as GalleryRow[];
  } catch {
    return [];
  }
}

export async function getGallery(
  slug: string,
): Promise<{ gallery: GalleryRow; items: GalleryItem[] } | null> {
  try {
    const sb = createPublicClient();
    const { data: gallery } = await sb
      .from("galleries")
      .select("id, slug, title, description, created_at")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!gallery) return null;
    const { data: items } = await sb
      .from("gallery_items")
      .select("id, path, caption, credit")
      .eq("gallery_id", gallery.id)
      .order("sort_order")
      .order("id");
    return { gallery: gallery as GalleryRow, items: (items ?? []) as GalleryItem[] };
  } catch {
    return null;
  }
}

export async function getGalleryCovers(ids: number[]): Promise<Map<number, string>> {
  const covers = new Map<number, string>();
  if (ids.length === 0) return covers;
  try {
    const { data } = await createPublicClient()
      .from("gallery_items")
      .select("gallery_id, path, sort_order, id")
      .in("gallery_id", ids)
      .order("sort_order")
      .order("id");
    for (const row of (data ?? []) as { gallery_id: number; path: string }[]) {
      if (!covers.has(row.gallery_id)) covers.set(row.gallery_id, row.path);
    }
  } catch {
    // কভার ছাড়াই দেখানো হবে
  }
  return covers;
}

export async function getVideos(): Promise<VideoRow[]> {
  try {
    const { data } = await createPublicClient()
      .from("videos")
      .select("id, title, url, description, created_at")
      .eq("is_published", true)
      .order("id", { ascending: false })
      .limit(60);
    return (data ?? []) as VideoRow[];
  } catch {
    return [];
  }
}

export async function getVideo(id: number): Promise<VideoRow | null> {
  try {
    const { data } = await createPublicClient()
      .from("videos")
      .select("id, title, url, description, created_at")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();
    return (data as VideoRow | null) ?? null;
  } catch {
    return null;
  }
}
