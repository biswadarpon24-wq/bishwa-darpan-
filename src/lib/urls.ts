// খবরের স্থায়ী ঠিকানা: /ক্যাটাগরি/আইডি/স্লাগ। আইডি ঠিক থাকলে শিরোনাম বদলালেও পুরোনো লিংক কাজ করে।
export function articlePath(
  article: { id: number; slug: string },
  categorySlug: string | null | undefined,
): string {
  return `/${categorySlug || "news"}/${article.id}/${encodeURIComponent(article.slug)}`;
}

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function categoryPath(slug: string, page = 1): string {
  return page > 1 ? `/${slug}/page/${page}` : `/${slug}`;
}

// ?page=৩ জাতীয় মান থেকে নিরাপদ পাতা-সংখ্যা
export function parsePage(value: string | undefined): number {
  const n = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n >= 1 && n <= 10000 ? n : 1;
}

export function withPage(base: string, page: number): string {
  return page > 1 ? `${base}${base.includes("?") ? "&" : "?"}page=${page}` : base;
}
