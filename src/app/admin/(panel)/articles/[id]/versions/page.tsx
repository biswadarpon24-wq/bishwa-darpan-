import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatBnDateTime } from "@/lib/bangla";
import { plainText } from "@/lib/tiptap";
import type { ArticleStatus } from "@/lib/status";
import { restoreVersionAction } from "@/lib/actions/articles";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import StatusBadge from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "পুরোনো সংস্করণ" };

type Version = {
  id: number;
  title: string;
  body: unknown;
  status: ArticleStatus;
  saved_by: string | null;
  created_at: string;
};

export default async function VersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id: rawId }] = await Promise.all([params, requireStaff()]);
  const articleId = Number.parseInt(rawId, 10);
  if (!Number.isFinite(articleId)) notFound();

  const supabase = await createClient();
  const [{ data: article }, { data }] = await Promise.all([
    supabase.from("articles").select("id, title").eq("id", articleId).maybeSingle(),
    supabase
      .from("article_versions")
      .select("id, title, body, status, saved_by, created_at")
      .eq("article_id", articleId)
      .order("id", { ascending: false })
      .limit(50),
  ]);
  if (!article) notFound();

  const versions = (data ?? []) as Version[];
  const userIds = [...new Set(versions.map((v) => v.saved_by).filter((v): v is string => Boolean(v)))];
  const { data: people } = userIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", userIds)
    : { data: [] };
  const nameById = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name || ""]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className={ui.h1}>পুরোনো সংস্করণ</h1>
        <p className={ui.muted}>{article.title}</p>
        <Link href={`/admin/articles/${articleId}/edit`} className="text-sm underline">
          সম্পাদনায় ফিরুন
        </Link>
      </div>

      <ul className="space-y-3">
        {versions.length === 0 && <li className={ui.muted}>কোনো সংস্করণ জমা নেই।</li>}
        {versions.map((v) => (
          <li key={v.id} className={`${ui.card} space-y-2`}>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
              <StatusBadge status={v.status} />
              <span>{formatBnDateTime(v.created_at)}</span>
              {v.saved_by && <span>{nameById.get(v.saved_by) ?? ""}</span>}
            </div>
            <p className="font-bold">{v.title}</p>
            <p className="text-sm text-muted">{plainText(v.body).slice(0, 200)}…</p>
            <form action={restoreVersionAction}>
              <input type="hidden" name="version_id" value={v.id} />
              <input type="hidden" name="article_id" value={articleId} />
              <ConfirmSubmit
                className={ui.btnGhost}
                message="এই সংস্করণের শিরোনাম ও লেখা এখনকার খবরের জায়গায় বসবে। চালিয়ে যাবেন?"
              >
                এই সংস্করণ ফিরিয়ে আনুন
              </ConfirmSubmit>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
