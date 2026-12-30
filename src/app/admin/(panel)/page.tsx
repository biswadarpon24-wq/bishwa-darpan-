import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { articleStatuses, statusLabels, type ArticleStatus } from "@/lib/status";
import { canWriteRole, hasPublishingRole, isAdminRole, roleLabels } from "@/lib/roles";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import StatusBadge from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ড্যাশবোর্ড" };

type Row = { id: number; title: string; status: ArticleStatus; updated_at: string };

export default async function DashboardPage() {
  const viewer = await requireStaff();
  const supabase = await createClient();

  // সময় হয়ে যাওয়া শিডিউল-করা খবর প্রকাশ করে নেওয়া
  await supabase.rpc("publish_due_articles");

  const counts = await Promise.all(
    articleStatuses.map(async (status) => {
      const { count } = await supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      return { status, count: count ?? 0 };
    }),
  );

  const editor = hasPublishingRole(viewer.role);
  const [{ data: review }, { data: mine }] = await Promise.all([
    editor
      ? supabase
          .from("articles")
          .select("id, title, status, updated_at")
          .eq("status", "in_review")
          .order("updated_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: null }),
    canWriteRole(viewer.role)
      ? supabase
          .from("articles")
          .select("id, title, status, updated_at")
          .eq("author_id", viewer.id)
          .order("updated_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: null }),
  ]);

  const warnings: string[] = [];
  if (isAdminRole(viewer.role) && !process.env.SUPABASE_SECRET_KEY) {
    warnings.push(
      "SUPABASE_SECRET_KEY সেট করা নেই, তাই \"ব্যবহারকারী\" পেজ থেকে কর্মী যোগ করা যাবে না। Netlify-র Environment variables-এ যোগ করুন।",
    );
  }

  const renderList = (rows: Row[] | null) =>
    rows && rows.length > 0 ? (
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id} className={`${ui.card} flex flex-wrap items-center gap-2`}>
            <Link href={`/admin/articles/${row.id}/edit`} className="font-medium hover:underline">
              {row.title}
            </Link>
            <StatusBadge status={row.status} />
            <span className={ui.muted}>{formatBnDateTime(row.updated_at)}</span>
          </li>
        ))}
      </ul>
    ) : (
      <p className={ui.muted}>কিছু নেই।</p>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className={ui.h1}>স্বাগতম{viewer.fullName ? `, ${viewer.fullName}` : ""}</h1>
        <p className={ui.muted}>আপনার রোল: {roleLabels[viewer.role]}</p>
      </div>

      {warnings.map((warning) => (
        <p
          key={warning}
          role="alert"
          className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark"
        >
          {warning}
        </p>
      ))}

      {canWriteRole(viewer.role) && (
        <Link href="/admin/articles/new" className={`${ui.btn} w-full sm:w-auto`}>
          নতুন খবর লিখুন
        </Link>
      )}

      <section aria-labelledby="counts-title">
        <h2 id="counts-title" className={`${ui.h2} mb-3`}>
          খবরের অবস্থা
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {counts.map(({ status, count }) => (
            <li key={status} className={ui.card}>
              <Link href={`/admin/articles?status=${status}`} className="block">
                <p className="text-3xl font-bold">{toBnNumber(count)}</p>
                <p className={ui.muted}>{statusLabels[status]}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {editor && (
        <section aria-labelledby="review-title">
          <h2 id="review-title" className={`${ui.h2} mb-3`}>
            রিভিউয়ের অপেক্ষায়
          </h2>
          {renderList(review as Row[] | null)}
        </section>
      )}

      {canWriteRole(viewer.role) && (
        <section aria-labelledby="mine-title">
          <h2 id="mine-title" className={`${ui.h2} mb-3`}>
            আমার সাম্প্রতিক খবর
          </h2>
          {renderList(mine as Row[] | null)}
        </section>
      )}
    </div>
  );
}
