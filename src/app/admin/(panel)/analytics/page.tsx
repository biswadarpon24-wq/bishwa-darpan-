import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { formatBnDate, toBnNumber } from "@/lib/bangla";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "অ্যানালিটিক্স" };

const RANGES = [7, 30, 90];
const SOURCE_LABEL: Record<string, string> = {
  direct: "সরাসরি / অন্যান্য পেজ",
  google: "গুগল",
  facebook: "ফেসবুক",
  social: "অন্য সোশ্যাল",
  other: "অন্য ওয়েবসাইট",
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 7;
  const supabase = await createClient();
  const [daily, top, byCategory, byAuthor, sources] = await Promise.all([
    supabase.rpc("analytics_daily", { p_days: days }),
    supabase.rpc("analytics_top_articles", { p_days: days, p_limit: 10 }),
    supabase.rpc("analytics_by_category", { p_days: days }),
    supabase.rpc("analytics_by_author", { p_days: days }),
    supabase.rpc("analytics_sources", { p_days: days }),
  ]);

  const dailyRows = ((daily.data ?? []) as { d: string; total: number }[]).map((r) => ({ d: r.d, total: Number(r.total) }));
  const total = dailyRows.reduce((s, r) => s + r.total, 0);
  const max = Math.max(1, ...dailyRows.map((r) => r.total));
  const topRows = (top.data ?? []) as { article_id: number; title: string; total: number }[];
  const catRows = (byCategory.data ?? []) as { category_name: string; total: number }[];
  const authorRows = (byAuthor.data ?? []) as { author_name: string; articles: number; total: number }[];
  const sourceRows = (sources.data ?? []) as { source: string; total: number }[];
  const sourceTotal = sourceRows.reduce((s, r) => s + Number(r.total), 0);

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>অ্যানালিটিক্স</h1>
      <p className={ui.muted}>
        এগুলো সাইটের নিজস্ব গণনা (প্রতি সেশনে খবর খোলা একবার করে গোনা হয়)। বট ও ব্লকার-ব্যবহারকারীদের কারণে আসল সংখ্যা থেকে কিছুটা আলাদা হতে পারে।
        পঠন-সংখ্যা গণনা শুরু হওয়ার আগের কোনো তথ্য নেই।
      </p>

      <nav aria-label="সময়কাল" className="flex gap-2">
        {RANGES.map((r) => (
          <Link key={r} href={`/admin/analytics?days=${r}`} className={r === days ? ui.btn : ui.btnGhost}>
            {toBnNumber(r)} দিন
          </Link>
        ))}
      </nav>

      {(daily.error || top.error) && (
        <p role="alert" className="text-sm text-brand-dark">
          তথ্য আনা যায়নি। ফেজ ৩-এর SQL (0006) চালানো হয়েছে কিনা দেখুন।
        </p>
      )}

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-1`}>মোট পঠন: {toBnNumber(total)}</h2>
        <ul className="mt-3 space-y-1" aria-label="দিনভিত্তিক পঠন">
          {dailyRows.length === 0 && <li className={ui.muted}>এখনো কোনো তথ্য নেই।</li>}
          {dailyRows.map((r) => (
            <li key={r.d} className="flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0">{formatBnDate(new Date(`${r.d}T12:00:00+06:00`))}</span>
              <span className="h-3 rounded bg-brand" style={{ width: `${Math.max(2, Math.round((r.total / max) * 100))}%` }} aria-hidden="true" />
              <span className="shrink-0 font-medium">{toBnNumber(r.total)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-2`}>সবচেয়ে বেশি পঠিত খবর</h2>
        <ol className="space-y-2">
          {topRows.length === 0 && <li className={ui.muted}>তথ্য নেই।</li>}
          {topRows.map((r, i) => (
            <li key={r.article_id} className="flex gap-3">
              <span className="font-bold text-brand">{toBnNumber(i + 1)}</span>
              <Link href={`/admin/articles/${r.article_id}/edit`} className="min-w-0 flex-1 hover:underline">
                {r.title}
              </Link>
              <span className="shrink-0 font-medium">{toBnNumber(Number(r.total))}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={ui.card}>
          <h2 className={`${ui.h2} mb-2`}>ক্যাটাগরি অনুযায়ী</h2>
          <ul className="space-y-1 text-sm">
            {catRows.length === 0 && <li className={ui.muted}>তথ্য নেই।</li>}
            {catRows.map((r) => (
              <li key={r.category_name} className="flex justify-between gap-2">
                <span>{r.category_name}</span>
                <span className="font-medium">{toBnNumber(Number(r.total))}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={ui.card}>
          <h2 className={`${ui.h2} mb-2`}>পাঠক কোথা থেকে এসেছেন</h2>
          <ul className="space-y-1 text-sm">
            {sourceRows.length === 0 && <li className={ui.muted}>তথ্য নেই।</li>}
            {sourceRows.map((r) => (
              <li key={r.source} className="flex justify-between gap-2">
                <span>{SOURCE_LABEL[r.source] ?? r.source}</span>
                <span className="font-medium">
                  {toBnNumber(Number(r.total))} ({toBnNumber(sourceTotal ? Math.round((Number(r.total) / sourceTotal) * 100) : 0)}%)
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-2`}>লেখক অনুযায়ী</h2>
        <ul className="space-y-1 text-sm">
          {authorRows.length === 0 && <li className={ui.muted}>তথ্য নেই।</li>}
          {authorRows.map((r) => (
            <li key={r.author_name} className="flex justify-between gap-2">
              <span>
                {r.author_name} <span className="text-muted">({toBnNumber(Number(r.articles))}টি খবর)</span>
              </span>
              <span className="font-medium">{toBnNumber(Number(r.total))}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
