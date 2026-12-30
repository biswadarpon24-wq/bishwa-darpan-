"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { id: number; title: string; href: string };

// ব্রেকিং নিউজ: প্রতি ৬০ সেকেন্ডে নতুন খবর আছে কিনা দেখে (পেজ ক্যাশ হলেও টিকার সবসময় টাটকা)
export default function BreakingTicker() {
  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/breaking");
        if (!response.ok) return;
        const json = (await response.json()) as { items?: Item[] };
        if (!cancelled) setItems(json.items ?? []);
      } catch {
        // নেটওয়ার্ক সমস্যায় আগের তালিকাই থাকে
      }
    }
    void load();
    const timer = window.setInterval(load, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (items.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      6000,
    );
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;
  const item = items[index % items.length];

  return (
    <div
      role="region"
      aria-label="ব্রেকিং নিউজ"
      className="no-print border-b border-rule bg-panel"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <span className="shrink-0 rounded bg-brand px-3 py-0.5 text-sm font-bold text-on-brand">
          ব্রেকিং
        </span>
        <Link href={item.href} className="truncate hover:underline">
          {item.title}
        </Link>
      </div>
    </div>
  );
}
