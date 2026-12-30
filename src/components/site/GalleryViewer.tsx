"use client";

import { useEffect, useState } from "react";
import { toBnNumber } from "@/lib/bangla";

type Item = { src: string; caption: string | null; credit: string | null };

// ফটো গ্যালারির স্লাইডার: বড় ছবি, আগে/পরে বোতাম, কীবোর্ডের তীর, নিচে ছোট ছবির সারি
export default function GalleryViewer({ items }: { items: Item[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (event.key === "ArrowRight") setIndex((i) => Math.min(items.length - 1, i + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length]);

  if (items.length === 0) return <p className="text-muted">এই গ্যালারিতে এখনো ছবি নেই।</p>;
  const current = items[index];
  const btn =
    "min-h-11 rounded-md border border-rule bg-paper px-4 font-medium hover:bg-panel disabled:opacity-40";

  return (
    <div className="space-y-3">
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.src} alt={current.caption ?? ""} className="max-h-[75dvh] w-full rounded-md bg-panel object-contain" />
        {(current.caption || current.credit) && (
          <figcaption className="mt-1 text-sm text-muted">
            {[current.caption, current.credit].filter(Boolean).join(" | ")}
          </figcaption>
        )}
      </figure>
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={btn} disabled={index === 0} onClick={() => setIndex(index - 1)}>
          ← আগের
        </button>
        <span className="text-sm text-muted">
          {toBnNumber(index + 1)} / {toBnNumber(items.length)}
        </span>
        <button type="button" className={btn} disabled={index === items.length - 1} onClick={() => setIndex(index + 1)}>
          পরের →
        </button>
      </div>
      <ul className="flex gap-2 overflow-x-auto pb-2" aria-label="সব ছবি">
        {items.map((item, i) => (
          <li key={item.src + i} className="shrink-0">
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`ছবি ${toBnNumber(i + 1)}`}
              aria-current={i === index}
              className={`block overflow-hidden rounded border-2 ${i === index ? "border-brand" : "border-transparent"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.src} alt="" loading="lazy" className="h-16 w-24 object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
