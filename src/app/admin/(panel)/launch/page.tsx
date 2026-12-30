import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "@/lib/roles";
import { mergeSettings } from "@/lib/types";
import { siteConfig } from "@/lib/site-config";
import { toBnNumber } from "@/lib/bangla";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "লঞ্চ চেকলিস্ট" };

type Check = { label: string; ok: boolean; hint: string; href?: string; optional?: boolean };

const REQUIRED_PAGES = [
  ["about", "আমাদের সম্পর্কে"],
  ["contact", "যোগাযোগ"],
  ["privacy-policy", "গোপনীয়তা নীতি"],
  ["editorial-policy", "সম্পাদকীয় নীতি"],
  ["corrections-policy", "ভুল সংশোধন নীতি"],
] as const;

export default async function LaunchPage() {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const [settingsRes, catRes, pubRes, pagesRes, adminsRes, factorsRes, slotRes] = await Promise.all([
    supabase.from("settings").select("value").eq("key", "site").maybeSingle(),
    supabase.from("categories").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("static_pages").select("slug, is_published"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).in("role", ["super_admin", "admin"]).eq("is_active", true),
    supabase.auth.mfa.listFactors(),
    supabase.from("homepage_slots").select("slot").not("article_id", "is", null),
  ]);

  const settings = mergeSettings(settingsRes.data?.value);
  const published = new Set(
    ((pagesRes.data ?? []) as { slug: string; is_published: boolean }[]).filter((p) => p.is_published).map((p) => p.slug),
  );
  const publicUrl = siteConfig.url;
  const customDomain =
    Boolean(process.env.NEXT_PUBLIC_SITE_URL) && !/netlify\.app|localhost/.test(publicUrl);

  const checks: Check[] = [
    {
      label: "নিজস্ব ডোমেইন সাইটে সেট করা (NEXT_PUBLIC_SITE_URL)",
      ok: customDomain,
      hint: "Netlify-র Environment variables-এ আপনার ডোমেইন বসান (যেমন https://example.com), তারপর আবার ডিপ্লয় করুন। না হলে সাইটম্যাপ ও শেয়ার-লিংকে ভুল ঠিকানা যাবে। বর্তমান: " + publicUrl,
    },
    {
      label: "কর্মী যোগ করার গোপন চাবি (SUPABASE_SECRET_KEY) সেট করা",
      ok: Boolean(process.env.SUPABASE_SECRET_KEY),
      hint: "Netlify-র Environment variables-এ যোগ করুন।",
    },
    {
      label: `কমপক্ষে ৫টি সক্রিয় ক্যাটাগরি (এখন ${toBnNumber(catRes.count ?? 0)}টি)`,
      ok: (catRes.count ?? 0) >= 5,
      hint: "ক্যাটাগরি পেজ থেকে যোগ করুন বা সক্রিয় করুন।",
      href: "/admin/categories",
    },
    {
      label: `কমপক্ষে ২০টি প্রকাশিত খবর (এখন ${toBnNumber(pubRes.count ?? 0)}টি)`,
      ok: (pubRes.count ?? 0) >= 20,
      hint: "খালি সাইট পাঠক ও গুগল দুজনের কাছেই দুর্বল। লঞ্চের আগে ভালো সংখ্যক খবর রাখুন।",
      href: "/admin/articles",
    },
    ...REQUIRED_PAGES.map(([slug, title]): Check => ({
      label: `"${title}" পেজ প্রকাশিত`,
      ok: published.has(slug),
      hint: "পেজ লিখে \"প্রকাশিত\" টিক দিন। গোপনীয়তা নীতি প্রকাশের আগে আইনজীবীর পরামর্শ নেওয়া ভালো।",
      href: "/admin/pages",
    })),
    {
      label: "যোগাযোগের ইমেইল সেটিংসে দেওয়া",
      ok: Boolean(settings.contact_email),
      hint: "সেটিংস পেজে দিন; ফুটারে দেখা যাবে।",
      href: "/admin/settings",
    },
    {
      label: "কমপক্ষে ২ জন সক্রিয় অ্যাডমিন",
      ok: (adminsRes.count ?? 0) >= 2,
      hint: "একজনের অ্যাকাউন্ট আটকে গেলে যেন বিকল্প থাকে।",
      href: "/admin/users",
    },
    {
      label: "আপনার অ্যাকাউন্টে ২-ধাপ যাচাই চালু",
      ok: (factorsRes.data?.totp ?? []).length > 0,
      hint: "নিরাপত্তা পেজ থেকে চালু করুন। সব কর্মীকেও চালু করতে বলুন।",
      href: "/admin/security",
    },
    {
      label: "হোমপেজের লিড খবর নিজে বাছা (ঐচ্ছিক)",
      ok: (slotRes.data ?? []).length > 0,
      hint: "না বাছলে সর্বশেষ খবর নিজে থেকে বসে।",
      href: "/admin/homepage",
      optional: true,
    },
    {
      label: "লোগো সেটিংস থেকে আপলোড করা (ঐচ্ছিক; public/logo.png থাকলেও চলবে)",
      ok: Boolean(settings.logo_path),
      hint: "সেটিংস পেজে লোগো বাছুন।",
      href: "/admin/settings",
      optional: true,
    },
    {
      label: "Google Search Console-এর যাচাই-কোড বসানো (ঐচ্ছিক)",
      ok: Boolean(settings.google_verification),
      hint: "Search Console থেকে HTML-ট্যাগ পদ্ধতির কোড সেটিংসে বসান।",
      href: "/admin/settings",
      optional: true,
    },
  ];

  const required = checks.filter((c) => !c.optional);
  const passed = required.filter((c) => c.ok).length;

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>লঞ্চ চেকলিস্ট</h1>
      <p className={ui.muted}>
        স্বয়ংক্রিয় যাচাই: {toBnNumber(passed)} / {toBnNumber(required.length)} আবশ্যক কাজ সম্পন্ন। 
        এটি শুধু সেটআপ দেখে; গতি, আপটাইম বা গুগলে আসার কোনো নিশ্চয়তা নয়।
      </p>

      <ul className="space-y-3">
        {checks.map((check) => (
          <li key={check.label} className={`${ui.card} flex gap-3`}>
            <span
              aria-hidden="true"
              className={`mt-0.5 text-xl font-bold ${check.ok ? "text-green-700" : check.optional ? "text-muted" : "text-brand"}`}
            >
              {check.ok ? "✓" : "✗"}
            </span>
            <div className="min-w-0">
              <p className="font-medium">
                {check.label}
                <span className="sr-only">{check.ok ? " : সম্পন্ন" : " : বাকি"}</span>
              </p>
              {!check.ok && (
                <p className={ui.muted}>
                  {check.hint}{" "}
                  {check.href && (
                    <Link href={check.href} className="underline">
                      এখানে যান
                    </Link>
                  )}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <section className={`${ui.card} space-y-2`}>
        <h2 className={ui.h2}>হাতে করে যাচাই করার কাজ</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>ফোনে (ধীর নেটে) ও কম্পিউটারে হোমপেজ, ক্যাটাগরি, খবরের পেজ খুলে দেখা</li>
          <li>PageSpeed Insights-এ হোমপেজ ও একটি খবরের স্কোর দেখা</li>
          <li>Facebook Sharing Debugger-এ একটি খবরের লিংক দিয়ে শেয়ার-ছবি ঠিক আসছে কিনা দেখা</li>
          <li>Search Console-এ সাইট যোগ করে sitemap.xml ও news-sitemap.xml জমা দেওয়া</li>
          <li>ব্যাকআপ ফাইল নামিয়ে একটি পরীক্ষামূলক প্রজেক্টে ফেরানোর অভ্যাস করে দেখা (docs/restore.md)</li>
          <li>Uptime মনিটর বসানো এবং ইমেইলে সতর্কতা আসছে কিনা দেখা</li>
        </ul>
        <p className={ui.muted}>বিস্তারিত docs/launch-checklist.md ফাইলে আছে।</p>
      </section>
    </div>
  );
}
