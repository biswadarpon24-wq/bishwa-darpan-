// শিরোনাম বা নাম থেকে URL-এর অংশ (বাংলা অক্ষর রেখে)
export function makeSlug(input: string): string {
  return input
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

// সাইটের নিজস্ব পথের সঙ্গে ধাক্কা লাগবে, এমন নাম ক্যাটাগরির স্লাগ হতে পারবে না
export const RESERVED_SLUGS = [
  "admin",
  "api",
  "search",
  "tag",
  "author",
  "p",
  "archive",
  "rss",
  "rss-xml",
  "sitemap",
  "robots",
  "news-sitemap",
  "page",
  "_next",
  "static",
  "public",
  "login",
  "logout",
  "account",
  "auth",
  "gallery",
  "video",
  "poll",
  "newsletter",
  "epaper",
  "en",
  "support",
  "offline",
  "manifest",
  "icon",
  "sw",
];

// ক্যাটাগরির স্লাগ শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন
export function isValidCategorySlug(slug: string): boolean {
  return (
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !RESERVED_SLUGS.includes(slug)
  );
}
