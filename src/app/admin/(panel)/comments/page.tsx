import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole, isModeratorRole } from "@/lib/roles";
import { formatBnDateTime } from "@/lib/bangla";
import {
  deleteCommentAction,
  dismissReportAction,
  moderateCommentAction,
  saveBannedWordsAction,
} from "@/lib/actions/comments";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "কমেন্ট মডারেশন" };

const TABS = [
  ["pending", "অপেক্ষমাণ"],
  ["approved", "অনুমোদিত"],
  ["spam", "স্প্যাম"],
  ["rejected", "বাতিল"],
] as const;

type Row = {
  id: number;
  body: string;
  status: string;
  created_at: string;
  user_id: string;
  article_id: number;
  articles: { title: string } | { title: string }[] | null;
};

export default async function CommentsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; status?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isModeratorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু মডারেটর, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const status = TABS.some(([key]) => key === sp.status) ? (sp.status as string) : "pending";
  const supabase = await createClient();

  const [{ data }, { data: reports }, { data: banned }] = await Promise.all([
    supabase
      .from("comments")
      .select("id, body, status, created_at, user_id, article_id, articles(title)")
      .eq("status", status)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("comment_reports")
      .select("id, comment_id, reason, created_at, comments(body)")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("settings").select("value").eq("key", "comments").maybeSingle(),
  ]);

  const rows = (data ?? []) as Row[];
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const { data: people } = userIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", userIds)
    : { data: [] };
  const nameOf = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name || "(নাম নেই)"]));
  const titleOf = (r: Row) => (Array.isArray(r.articles) ? r.articles[0]?.title : r.articles?.title) ?? `খবর #${r.article_id}`;

  const words = ((banned?.value as { banned_words?: string[] } | null)?.banned_words ?? []).join("\n");

  const button = (id: number, next: string, label: string, kind: "btn" | "ghost" = "ghost") => (
    <form action={moderateCommentAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={next} />
      <input type="hidden" name="from" value={status} />
      <SubmitButton className={kind === "btn" ? ui.btn : ui.btnGhost}>{label}</SubmitButton>
    </form>
  );

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>কমেন্ট মডারেশন</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <nav aria-label="অবস্থা" className="flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/comments?status=${key}`}
            aria-current={key === status ? "page" : undefined}
            className={key === status ? ui.btn : ui.btnGhost}
          >
            {label}
          </Link>
        ))}
      </nav>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এই তালিকায় কিছু নেই।</li>}
        {rows.map((row) => (
          <li key={row.id} className={`${ui.card} space-y-2`}>
            <p className="text-sm text-muted">
              {nameOf.get(row.user_id)} · {formatBnDateTime(row.created_at)} · {titleOf(row)}
            </p>
            <p className="whitespace-pre-line">{row.body}</p>
            <div className="flex flex-wrap gap-2">
              {row.status !== "approved" && button(row.id, "approved", "অনুমোদন", "btn")}
              {row.status !== "rejected" && button(row.id, "rejected", "বাতিল")}
              {row.status !== "spam" && button(row.id, "spam", "স্প্যাম")}
              <form action={deleteCommentAction}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="from" value={status} />
                <ConfirmSubmit className={ui.btnDanger} message="কমেন্টটি চিরতরে মুছে ফেলবেন?">
                  মুছুন
                </ConfirmSubmit>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>পাঠকদের রিপোর্ট করা কমেন্ট</h2>
        {(reports ?? []).length === 0 ? (
          <p className={ui.muted}>কোনো রিপোর্ট নেই।</p>
        ) : (
          <ul className="space-y-3">
            {((reports ?? []) as unknown as {
              id: number;
              comment_id: number;
              reason: string | null;
              created_at: string;
              comments: { body: string } | { body: string }[] | null;
            }[]).map((r) => (
              <li key={r.id} className="border-t border-rule pt-3 first:border-0 first:pt-0">
                <p className="whitespace-pre-line">
                  {(Array.isArray(r.comments) ? r.comments[0]?.body : r.comments?.body) ?? "(কমেন্ট মুছে গেছে)"}
                </p>
                <p className={ui.muted}>
                  কারণ: {r.reason || "দেওয়া হয়নি"} · কমেন্ট #{r.comment_id} · {formatBnDateTime(r.created_at)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {button(r.comment_id, "spam", "স্প্যাম করুন")}
                  <form action={dismissReportAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <SubmitButton className={ui.btnGhost}>রিপোর্ট সরান</SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdminRole(viewer.role) && (
        <section className={`${ui.card} space-y-3`}>
          <h2 className={ui.h2}>নিষিদ্ধ শব্দ (প্রতি লাইনে একটি)</h2>
          <p className={ui.muted}>এই শব্দ থাকলে কমেন্ট নিজে থেকে &quot;স্প্যাম&quot; তালিকায় যাবে। একাধিক লিংক থাকলেও স্প্যাম ধরা হয়।</p>
          <form action={saveBannedWordsAction} className="space-y-3">
            <textarea name="words" rows={5} defaultValue={words} className={ui.input} />
            <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
