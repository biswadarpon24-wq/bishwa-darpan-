import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasPublishingRole } from "@/lib/roles";
import { formatBnDateTime } from "@/lib/bangla";
import { addLiveUpdateAction, deleteLiveUpdateAction, toggleLiveAction } from "@/lib/actions/live";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "লাইভ ব্লগ" };

export default async function LiveAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id: rawId }, sp, viewer] = await Promise.all([params, searchParams, requireStaff()]);
  if (!hasPublishingRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const [{ data: article }, { data: updates }] = await Promise.all([
    supabase.from("articles").select("id, title, status, is_live").eq("id", id).maybeSingle(),
    supabase.from("live_updates").select("id, body, created_at").eq("article_id", id).order("id", { ascending: false }).limit(100),
  ]);
  if (!article) notFound();
  const rows = (updates ?? []) as { id: number; body: string; created_at: string }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className={ui.h1}>লাইভ ব্লগ</h1>
        <p className={ui.muted}>{article.title}</p>
        <Link href={`/admin/articles/${id}/edit`} className="text-sm underline">
          খবর সম্পাদনায় ফিরুন
        </Link>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={`${ui.card} space-y-3`}>
        <p>
          লাইভ ব্লগ: <b>{article.is_live ? "চালু" : "বন্ধ"}</b>
          {article.status !== "published" && <span className={ui.muted}> (খবরটি প্রকাশিত না হলে পাঠক দেখবেন না)</span>}
        </p>
        <form action={toggleLiveAction}>
          <input type="hidden" name="article_id" value={id} />
          <input type="hidden" name="on" value={article.is_live ? "0" : "1"} />
          <SubmitButton className={article.is_live ? ui.btnGhost : ui.btn}>
            {article.is_live ? "লাইভ বন্ধ করুন" : "লাইভ চালু করুন"}
          </SubmitButton>
        </form>
      </section>

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন আপডেট</h2>
        <form action={addLiveUpdateAction} className="space-y-3">
          <input type="hidden" name="article_id" value={id} />
          <textarea name="body" rows={4} required maxLength={3000} className={ui.input} aria-label="আপডেট" />
          <SubmitButton className={ui.btn}>আপডেট দিন</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো আপডেট নেই।</li>}
        {rows.map((row) => (
          <li key={row.id} className={`${ui.card} space-y-2`}>
            <p className="text-sm font-bold text-brand">{formatBnDateTime(row.created_at)}</p>
            <p className="whitespace-pre-line">{row.body}</p>
            <form action={deleteLiveUpdateAction}>
              <input type="hidden" name="id" value={row.id} />
              <input type="hidden" name="article_id" value={id} />
              <ConfirmSubmit className={ui.btnDanger} message="আপডেটটি মুছে ফেলবেন?">
                মুছুন
              </ConfirmSubmit>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
