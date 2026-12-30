import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { articleStatuses, statusLabels, type ArticleStatus } from "@/lib/status";
import { canWriteRole } from "@/lib/roles";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import Flash from "@/components/admin/Flash";
import StatusBadge from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "খবর" };

const PAGE_SIZE = 20;

type SP = Promise<{ ok?: string; error?: string; status?: string; q?: string; page?: string }>;

type Row = {
  id: number;
  title: string;
  status: ArticleStatus;
  category_id: number | null;
  author_id: string;
  updated_at: string;
};

export default async function ArticlesPage({ searchParams }: { searchParams: SP }) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const status = articleStatuses.includes(sp.status as ArticleStatus) ? (sp.status as ArticleStatus) : "";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  let query = supabase
    .from("articles")
    .select("id, title, status, category_id, author_id, updated_at", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);

  const { data, count } = await query;
  const rows = (data ?? []) as Row[];

  const authorIds = [...new Set(rows.map((r) => r.author_id))];
  const [{ data: authors }, { data: categories }] = await Promise.all([
    authorIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", authorIds)
      : Promise.resolve({ data: [] }),
    supabase.from("categories").select("id, name"),
  ]);
  const authorName = new Map(
    ((authors ?? []) as { id: string; full_name: string | null }[]).map((a) => [a.id, a.full_name || "(নাম নেই)"]),
  );
  const categoryName = new Map(((categories ?? []) as { id: number; name: string }[]).map((c) => [c.id, c.name]));

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return `/admin/articles${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={ui.h1}>খবর</h1>
        {canWriteRole(viewer.role) && (
          <Link href="/admin/articles/new" className={ui.btn}>
            নতুন খবর
          </Link>
        )}
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <form method="get" className={`${ui.card} grid gap-3 sm:grid-cols-[1fr_auto_auto]`}>
        <input name="q" defaultValue={q} placeholder="শিরোনামে খুঁজুন" className={ui.input} aria-label="শিরোনামে খুঁজুন" />
        <select name="status" defaultValue={status} className={ui.input} aria-label="অবস্থা">
          <option value="">সব অবস্থা</option>
          {articleStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
        <button type="submit" className={ui.btnGhost}>
          খুঁজুন
        </button>
      </form>

      <p className={ui.muted}>মোট {toBnNumber(count ?? 0)}টি খবর</p>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>কোনো খবর পাওয়া যায়নি।</li>}
        {rows.map((row) => (
          <li key={row.id} className={ui.card}>
            <Link href={`/admin/articles/${row.id}/edit`} className="font-headline text-lg font-bold hover:underline">
              {row.title}
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <StatusBadge status={row.status} />
              <span>{row.category_id ? categoryName.get(row.category_id) ?? "—" : "ক্যাটাগরি নেই"}</span>
              <span>{authorName.get(row.author_id) ?? ""}</span>
              <span>{formatBnDateTime(row.updated_at)}</span>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav aria-label="পাতা" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={link(page - 1)} className={ui.btnGhost}>
              ← আগের পাতা
            </Link>
          ) : (
            <span />
          )}
          <span className={ui.muted}>
            {toBnNumber(page)} / {toBnNumber(totalPages)}
          </span>
          {page < totalPages ? (
            <Link href={link(page + 1)} className={ui.btnGhost}>
              পরের পাতা →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
