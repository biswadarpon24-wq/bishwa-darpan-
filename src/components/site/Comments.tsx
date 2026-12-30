"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatBnDateTime } from "@/lib/bangla";

type Row = {
  id: number;
  parent_id: number | null;
  body: string;
  created_at: string;
  author_name: string;
};

// কমেন্ট: খবরের পেজ ক্যাশ করা থাকে, তাই কমেন্ট দেখতে চাইলে তবেই আলাদা করে আনা হয়
export default function Comments({ articleId }: { articleId: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const [{ data: session }, { data }] = await Promise.all([
      supabase.auth.getSession(),
      supabase
        .from("comment_feed")
        .select("id, parent_id, body, created_at, author_name")
        .eq("article_id", articleId)
        .order("created_at", { ascending: true })
        .limit(300),
    ]);
    setUserId(session.session?.user.id ?? null);
    setRows((data ?? []) as Row[]);
    setLoading(false);
  }, [articleId]);

  async function openComments() {
    setOpen(true);
    await load();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const text = body.trim();
    if (text.length < 2) {
      setMessage({ kind: "error", text: "কমেন্ট খুব ছোট" });
      return;
    }
    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("comments")
      .insert({ article_id: articleId, user_id: userId, body: text, parent_id: replyTo });
    setBusy(false);
    if (error) {
      setMessage({ kind: "error", text: error.message });
      return;
    }
    setBody("");
    setReplyTo(null);
    setMessage({ kind: "ok", text: "ধন্যবাদ। মডারেটর দেখার পর আপনার কমেন্ট প্রকাশিত হবে।" });
  }

  async function report(commentId: number) {
    const reason = window.prompt("কেন রিপোর্ট করছেন? (ঐচ্ছিক)");
    if (reason === null) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("comment_reports")
      .insert({ comment_id: commentId, reason: reason.trim().slice(0, 300) || null });
    window.alert(
      error
        ? error.code === "23505"
          ? "আপনি আগেই এটি রিপোর্ট করেছেন"
          : "রিপোর্ট করতে লগইন করতে হবে"
        : "রিপোর্টের জন্য ধন্যবাদ",
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={openComments}
        className="min-h-11 rounded-md border border-rule bg-paper px-4 font-medium hover:bg-panel"
      >
        কমেন্ট দেখুন ও লিখুন
      </button>
    );
  }

  const top = rows.filter((r) => r.parent_id === null);
  const replies = (id: number) => rows.filter((r) => r.parent_id === id);

  const renderRow = (row: Row, nested: boolean) => (
    <li key={row.id} className={nested ? "ml-5 border-l-2 border-rule pl-3" : ""}>
      <p className="text-sm font-bold">
        {row.author_name}{" "}
        <span className="font-normal text-muted">· {formatBnDateTime(row.created_at)}</span>
      </p>
      <p className="whitespace-pre-line">{row.body}</p>
      <div className="mt-1 flex gap-4 text-sm text-muted">
        {!nested && userId && (
          <button type="button" className="underline" onClick={() => setReplyTo(row.id)}>
            উত্তর দিন
          </button>
        )}
        <button type="button" className="underline" onClick={() => report(row.id)}>
          রিপোর্ট
        </button>
      </div>
    </li>
  );

  return (
    <section aria-labelledby="comments-title" className="space-y-4">
      <h2 id="comments-title" className="border-t-[3px] border-brand pt-2 text-2xl font-bold">
        কমেন্ট
      </h2>
      {loading && <p className="text-muted">লোড হচ্ছে…</p>}
      {!loading && top.length === 0 && <p className="text-muted">এখনো কোনো কমেন্ট নেই।</p>}
      <ul className="space-y-4">
        {top.map((row) => (
          <div key={row.id} className="space-y-3">
            {renderRow(row, false)}
            {replies(row.id).length > 0 && (
              <ul className="space-y-3">{replies(row.id).map((r) => renderRow(r, true))}</ul>
            )}
          </div>
        ))}
      </ul>

      {userId ? (
        <form onSubmit={submit} className="space-y-2">
          {replyTo !== null && (
            <p className="text-sm">
              একটি কমেন্টের উত্তর দিচ্ছেন{" "}
              <button type="button" className="underline" onClick={() => setReplyTo(null)}>
                বাতিল
              </button>
            </p>
          )}
          <label htmlFor="comment-body" className="block text-sm font-medium">
            আপনার মতামত
          </label>
          <textarea
            id="comment-body"
            rows={4}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-md border border-rule bg-paper px-3 py-2 text-base"
          />
          <p className="text-xs text-muted">
            শালীন ভাষায় লিখুন। সব কমেন্ট মডারেটরের অনুমোদনের পর প্রকাশিত হয়।
          </p>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
          >
            {busy ? "পাঠানো হচ্ছে…" : "কমেন্ট পাঠান"}
          </button>
          {message && (
            <p role={message.kind === "error" ? "alert" : "status"} className="text-sm">
              {message.text}
            </p>
          )}
        </form>
      ) : (
        <p>
          কমেন্ট করতে{" "}
          <Link href="/account/login" className="font-medium text-brand underline">
            লগইন
          </Link>{" "}
          বা{" "}
          <Link href="/account/signup" className="font-medium text-brand underline">
            সাইন-আপ
          </Link>{" "}
          করুন।
        </p>
      )}
    </section>
  );
}
