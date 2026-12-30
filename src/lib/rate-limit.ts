import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";

// পাঠকের নাম-না-জানা অনুরোধ (ভুল রিপোর্ট, নিউজলেটার, পোল ভোট, পুশ) সামলানোর জন্য।
// আইপি সরাসরি রাখা হয় না; গোপন চাবি মিশিয়ে হ্যাশ করে রাখা হয়।

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-nf-client-connection-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

export function hashValue(value: string): string {
  const salt = process.env.SUPABASE_SECRET_KEY ?? "bishwa-darpan";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 40);
}

// সীমার মধ্যে থাকলে true দেয় ও গণনা বাড়ায়। গোপন চাবি সেট না থাকলে false (সুবিধাটি বন্ধ থাকে)।
export async function allowRequest(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  if (!hasAdminClient()) return false;
  const admin = createAdminClient();
  const since = new Date(Date.now() - windowSeconds * 1000).toISOString();

  const { count } = await admin
    .from("rate_limits")
    .select("key", { count: "exact", head: true })
    .eq("key", key)
    .gte("created_at", since);
  if ((count ?? 0) >= limit) return false;

  await admin.from("rate_limits").insert({ key });
  if (Math.random() < 0.02) {
    await admin
      .from("rate_limits")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * 86400_000).toISOString());
  }
  return true;
}
