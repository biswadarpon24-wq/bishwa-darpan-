"use client";

import { useEffect, useState } from "react";
import { formatBnDateTime } from "@/lib/bangla";

type Item = { id: number; body: string; created_at: string };

// লাইভ ব্লগ: প্রতি ৩০ সেকেন্ডে নতুন আপডেট খোঁজে (পেজ রিফ্রেশ লাগে না)
export default function LiveFeed({ articleId }: { articleId: number }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch(`/api/live/${articleId}`);
        if (!response.ok) return;
        const json = (await response.json()) as { items?: Item[] };
        if (!cancelled) setItems(json.items ?? []);
      } catch {
        // আগের তালিকাই থাকে
      }
    }
    void load();
    const timer = window.setInterval(load, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [articleId]);

  return (
    <section aria-label="লাইভ আপডেট" className="mt-6 rounded-md border-2 border-brand p-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <span className="rounded bg-brand px-2 py-0.5 text-sm text-on-brand">লাইভ</span>
        সর্বশেষ আপডেট
      </h2>
      <ol aria-live="polite" className="mt-3 space-y-4">
        {items.length === 0 && <li className="text-muted">এখনো কোনো আপডেট নেই।</li>}
        {items.map((item) => (
          <li key={item.id} className="border-t border-rule pt-3 first:border-0 first:pt-0">
            <p className="text-sm font-bold text-brand">{formatBnDateTime(item.created_at)}</p>
            <p className="whitespace-pre-line">{item.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
