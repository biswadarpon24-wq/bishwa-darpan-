"use server";

import { requireStaff } from "@/lib/auth";
import { isAdminRole, isEditorRole } from "@/lib/roles";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { generateVapidKeys, getWebPush, pushConfigured } from "@/lib/push";
import { absoluteUrl } from "@/lib/seo";
import { articlePath } from "@/lib/urls";
import { back, intOrNull, str } from "@/lib/actions/helpers";

export type KeyState = { error?: string; publicKey?: string; privateKey?: string } | null;

const PUSH = "/admin/push";
const LIMIT = 400; // এক চাপে সর্বোচ্চ কতজনকে পাঠানো হবে
const PARALLEL = 25;

// VAPID চাবির জোড়া তৈরি। প্রাইভেট চাবি শুধু একবার দেখানো হয়; Netlify-তে বসিয়ে রাখুন।
export async function generateVapidAction(
  _prev: KeyState,
  _formData: FormData,
): Promise<KeyState> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) return { error: "শুধু অ্যাডমিন চাবি তৈরি করতে পারেন" };
  try {
    const keys = generateVapidKeys();
    return { publicKey: keys.publicKey, privateKey: keys.privateKey };
  } catch {
    return { error: "চাবি তৈরি করা যায়নি" };
  }
}

export async function sendPushAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(PUSH, "error", "অনুমতি নেই");
  if (!pushConfigured()) back(PUSH, "error", "পুশের চাবি (VAPID) সেট করা নেই");
  if (!hasAdminClient()) back(PUSH, "error", "SUPABASE_SECRET_KEY সেট করা নেই");

  const articleId = intOrNull(formData, "article_id");
  if (articleId === null) back(PUSH, "error", "একটি খবর বাছুন");

  const admin = createAdminClient();
  const { data: article } = await admin
    .from("articles")
    .select("id, title, slug, summary, category_id")
    .eq("id", articleId)
    .eq("status", "published")
    .maybeSingle();
  if (!article) back(PUSH, "error", "প্রকাশিত খবর পাওয়া যায়নি");

  let categorySlug: string | null = null;
  if (article.category_id) {
    const { data: cat } = await admin.from("categories").select("slug").eq("id", article.category_id).maybeSingle();
    categorySlug = (cat?.slug as string | undefined) ?? null;
  }

  const custom = str(formData, "message").slice(0, 140);
  const payload = JSON.stringify({
    title: (article.title as string).slice(0, 120),
    body: custom || ((article.summary as string | null) ?? "").slice(0, 140),
    url: absoluteUrl(articlePath({ id: article.id as number, slug: article.slug as string }, categorySlug)),
  });

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .order("id")
    .limit(LIMIT);
  const list = (subs ?? []) as { id: number; endpoint: string; p256dh: string; auth: string }[];
  if (list.length === 0) back(PUSH, "error", "এখনো কোনো ব্রাউজার সাবস্ক্রাইব করেনি");

  const webpush = getWebPush();
  let sent = 0;
  let failed = 0;
  const dead: number[] = [];

  for (let i = 0; i < list.length; i += PARALLEL) {
    const chunk = list.slice(i, i + PARALLEL);
    const results = await Promise.allSettled(
      chunk.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 3600 },
        ),
      ),
    );
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        sent += 1;
      } else {
        failed += 1;
        const code = (result.reason as { statusCode?: number } | undefined)?.statusCode;
        if (code === 404 || code === 410) dead.push(chunk[index].id);
      }
    });
  }

  if (dead.length > 0) {
    await admin.from("push_subscriptions").delete().in("id", dead);
  }

  back(
    PUSH,
    "ok",
    `${sent}টি ব্রাউজারে পাঠানো হয়েছে, ${failed}টি ব্যর্থ${dead.length ? ` (${dead.length}টি মেয়াদোত্তীর্ণ সাবস্ক্রিপশন মুছে ফেলা হয়েছে)` : ""}। প্রথম ${LIMIT}টি সাবস্ক্রিপশনে পাঠানো হয়।`,
  );
}
