"use server";

import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, mailConfigured, sendMail } from "@/lib/mailer";
import { absoluteUrl } from "@/lib/seo";
import { articlePath } from "@/lib/urls";
import { getSiteSettings } from "@/lib/data/site";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const NEWSLETTER = "/admin/newsletter";
const BATCH = 25; // এক চাপে সর্বোচ্চ কতজনকে পাঠানো হবে (সার্ভারের সময়সীমার জন্য)
const PARALLEL = 5;

type Admin = ReturnType<typeof createAdminClient>;

function startOfTodayDhaka(): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
  return new Date(`${day}T00:00:00+06:00`).toISOString();
}

async function loadDigest(admin: Admin, sponsor: string | null) {
  const [{ data: articles }, { data: categories }, settings] = await Promise.all([
    admin
      .from("articles")
      .select("id, title, slug, summary, category_id")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(8),
    admin.from("categories").select("id, slug"),
    getSiteSettings(),
  ]);
  const catSlug = new Map(((categories ?? []) as { id: number; slug: string }[]).map((c) => [c.id, c.slug]));
  const items = ((articles ?? []) as {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    category_id: number | null;
  }[]).map((a) => ({
    title: a.title,
    summary: a.summary,
    url: absoluteUrl(articlePath(a, a.category_id ? catSlug.get(a.category_id) : null)),
  }));

  const build = (unsubscribeUrl: string) => {
    const list = items
      .map(
        (i) =>
          `<li style="margin-bottom:14px"><a href="${i.url}" style="font-size:18px;font-weight:bold;color:#b4121b;text-decoration:none">${escapeHtml(i.title)}</a>${
            i.summary ? `<br><span style="color:#444">${escapeHtml(i.summary)}</span>` : ""
          }</li>`,
      )
      .join("");
    const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;line-height:1.6">
<h1 style="border-bottom:4px solid #b4121b;padding-bottom:8px">${escapeHtml(settings.name)}</h1>
${sponsor ? `<p style="background:#f2f2f2;padding:10px;font-size:13px"><b>স্পনসর:</b> ${escapeHtml(sponsor)}</p>` : ""}
<ol style="padding-left:20px">${list}</ol>
<hr>
<p style="font-size:12px;color:#666"><a href="${unsubscribeUrl}">নিউজলেটার বন্ধ করুন</a></p>
</div>`;
    const text =
      `${settings.name}\n\n` +
      (sponsor ? `স্পনসর: ${sponsor}\n\n` : "") +
      items.map((i, n) => `${n + 1}. ${i.title}\n${i.url}`).join("\n\n") +
      `\n\nনিউজলেটার বন্ধ করুন: ${unsubscribeUrl}\n`;
    return { html, text };
  };

  return { count: items.length, build };
}

export async function sendDigestAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(NEWSLETTER, "error", "অনুমতি নেই");
  if (!mailConfigured()) back(NEWSLETTER, "error", "ইমেইল (SMTP) সেট করা নেই। .env.example দেখুন");
  if (!hasAdminClient()) back(NEWSLETTER, "error", "SUPABASE_SECRET_KEY সেট করা নেই");

  const subject = str(formData, "subject").slice(0, 150) || "আজকের সেরা খবর";
  const sponsor = str(formData, "sponsor").slice(0, 300) || null;

  const admin = createAdminClient();
  const digest = await loadDigest(admin, sponsor);
  if (digest.count === 0) back(NEWSLETTER, "error", "পাঠানোর মতো প্রকাশিত খবর নেই");

  const today = startOfTodayDhaka();
  const { data: subs } = await admin
    .from("subscribers")
    .select("id, email, unsubscribe_token")
    .eq("status", "confirmed")
    .or(`last_digest_at.is.null,last_digest_at.lt.${today}`)
    .order("id")
    .limit(BATCH);

  const list = (subs ?? []) as { id: number; email: string; unsubscribe_token: string }[];
  if (list.length === 0) back(NEWSLETTER, "ok", "আজকের ডাইজেস্ট সবাইকে পাঠানো হয়ে গেছে (বা পাঠানোর মতো সাবস্ক্রাইবার নেই)");

  let sent = 0;
  let failed = 0;
  for (let i = 0; i < list.length; i += PARALLEL) {
    const chunk = list.slice(i, i + PARALLEL);
    const results = await Promise.allSettled(
      chunk.map(async (sub) => {
        const unsubscribe = absoluteUrl(`/newsletter/unsubscribe?token=${sub.unsubscribe_token}`);
        const { html, text } = digest.build(unsubscribe);
        await sendMail({ to: sub.email, subject, html, text, unsubscribeUrl: unsubscribe });
        await admin
          .from("subscribers")
          .update({ last_digest_at: new Date().toISOString() })
          .eq("id", sub.id);
      }),
    );
    results.forEach((r) => (r.status === "fulfilled" ? (sent += 1) : (failed += 1)));
  }

  back(
    NEWSLETTER,
    failed > 0 ? "error" : "ok",
    `${sent}জনকে পাঠানো হয়েছে${failed > 0 ? `, ${failed}টি ব্যর্থ (ইমেইল সেটিংস দেখুন)` : ""}। বাকি থাকলে আবার "পাঠান" চাপুন।`,
  );
}

export async function sendTestDigestAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(NEWSLETTER, "error", "অনুমতি নেই");
  if (!mailConfigured()) back(NEWSLETTER, "error", "ইমেইল (SMTP) সেট করা নেই");
  if (!hasAdminClient()) back(NEWSLETTER, "error", "SUPABASE_SECRET_KEY সেট করা নেই");

  const to = str(formData, "to").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) back(NEWSLETTER, "error", "সঠিক ইমেইল দিন");

  const subject = str(formData, "subject").slice(0, 150) || "আজকের সেরা খবর";
  const sponsor = str(formData, "sponsor").slice(0, 300) || null;
  const digest = await loadDigest(createAdminClient(), sponsor);
  if (digest.count === 0) back(NEWSLETTER, "error", "পাঠানোর মতো প্রকাশিত খবর নেই");

  const { html, text } = digest.build(absoluteUrl("/newsletter/unsubscribe?token=test"));
  try {
    await sendMail({ to, subject: `[পরীক্ষা] ${subject}`, html, text });
  } catch {
    back(NEWSLETTER, "error", "পাঠানো যায়নি। SMTP তথ্য ঠিক আছে কিনা দেখুন");
  }
  back(NEWSLETTER, "ok", "পরীক্ষামূলক ইমেইল পাঠানো হয়েছে");
}

export async function deleteSubscriberAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(NEWSLETTER, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(NEWSLETTER, "error", "তথ্য পাওয়া যায়নি");
  const admin = createAdminClient();
  await admin.from("subscribers").delete().eq("id", id);
  back(NEWSLETTER, "ok", "সাবস্ক্রাইবার মুছে ফেলা হয়েছে");
}
