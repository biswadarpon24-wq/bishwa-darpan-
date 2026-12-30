"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// লগইন-করা পাঠকের জন্য: খবর সংরক্ষণ (বুকমার্ক) এবং পড়ার ইতিহাস জমা
export default function BookmarkButton({ articleId }: { articleId: number }) {
  const [state, setState] = useState<"loading" | "anon" | "off" | "on">("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        if (!cancelled) setState("anon");
        return;
      }
      const { count } = await supabase
        .from("bookmarks")
        .select("article_id", { count: "exact", head: true })
        .eq("article_id", articleId);
      await supabase
        .from("reading_history")
        .upsert(
          { user_id: user.id, article_id: articleId, read_at: new Date().toISOString() },
          { onConflict: "user_id,article_id" },
        );
      if (!cancelled) setState((count ?? 0) > 0 ? "on" : "off");
    })();
    return () => {
      cancelled = true;
    };
  }, [articleId]);

  async function toggle() {
    setBusy(true);
    const supabase = createClient();
    if (state === "on") {
      const { error } = await supabase.from("bookmarks").delete().eq("article_id", articleId);
      if (!error) setState("off");
    } else {
      const { error } = await supabase.from("bookmarks").insert({ article_id: articleId });
      if (!error) setState("on");
    }
    setBusy(false);
  }

  if (state === "loading") return null;
  if (state === "anon") {
    return (
      <Link href="/account/login" className="no-print text-sm underline">
        লগইন করে খবরটি সংরক্ষণ করুন
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={state === "on"}
      className="no-print inline-flex min-h-11 items-center rounded-md border border-rule bg-paper px-3 text-sm font-medium hover:bg-panel disabled:opacity-60"
    >
      {state === "on" ? "সংরক্ষিত ✓ (সরাতে চাপুন)" : "খবরটি সংরক্ষণ করুন"}
    </button>
  );
}
