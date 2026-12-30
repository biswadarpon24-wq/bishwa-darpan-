"use client";

import { useEffect, useState } from "react";
import { mediaUrl } from "@/lib/media";

type Ad = {
  id: number;
  title: string;
  kind: "image" | "adsense" | "affiliate";
  image_path: string | null;
  link_url: string | null;
  alt_text: string | null;
  adsense_slot_id: string | null;
  link_text: string | null;
  weight: number;
};

function pickWeighted(ads: Ad[]): Ad | null {
  if (ads.length === 0) return null;
  const total = ads.reduce((sum, ad) => sum + Math.max(1, ad.weight), 0);
  let roll = Math.random() * total;
  for (const ad of ads) {
    roll -= Math.max(1, ad.weight);
    if (roll <= 0) return ad;
  }
  return ads[0];
}

// বিজ্ঞাপনের জায়গা। পেজ ক্যাশ করা থাকে, তাই বিজ্ঞাপন আলাদা করে এনে বসানো হয়।
// বিজ্ঞাপন না থাকলে জায়গাটি গুটিয়ে যায়।
export default function AdSlot({
  slot,
  minHeight = 90,
  className = "",
}: {
  slot: string;
  minHeight?: number;
  className?: string;
}) {
  const [ad, setAd] = useState<Ad | null | undefined>(undefined);
  const [client, setClient] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/ads/${slot}`)
      .then((response) => response.json() as Promise<{ ads?: Ad[]; adsenseClient?: string | null }>)
      .then((json) => {
        if (cancelled) return;
        setClient(json.adsenseClient ?? null);
        setAd(pickWeighted(json.ads ?? []));
      })
      .catch(() => {
        if (!cancelled) setAd(null);
      });
    return () => {
      cancelled = true;
    };
  }, [slot]);

  // ইমপ্রেশন: প্রতি সেশনে প্রতি বিজ্ঞাপনে একবার
  useEffect(() => {
    if (!ad) return;
    const key = `ad:${ad.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // সংরক্ষণ বন্ধ থাকলে প্রতিবার গোনা হবে
    }
    void fetch("/api/ads/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ad.id, kind: "impression" }),
      keepalive: true,
    }).catch(() => undefined);
  }, [ad]);

  // AdSense স্ক্রিপ্ট একবার লোড ও বিজ্ঞাপন চালু
  useEffect(() => {
    if (!ad || ad.kind !== "adsense" || !client) return;
    const src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    if (!document.querySelector(`script[src="${src}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // বিজ্ঞাপন না এলেও সাইট ঠিক চলে
    }
  }, [ad, client]);

  if (ad === null) return null;

  return (
    <aside
      aria-label="বিজ্ঞাপন"
      className={`no-print ${className}`}
      style={ad === undefined ? { minHeight } : undefined}
    >
      {ad && (
        <>
          <p className="mb-1 text-xs text-muted">বিজ্ঞাপন</p>
          {ad.kind === "image" && ad.image_path && (
            <a
              href={`/api/ads/click/${ad.id}`}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              className="block"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(ad.image_path) ?? ""}
                alt={ad.alt_text || ad.title}
                loading="lazy"
                className="mx-auto h-auto max-w-full"
              />
            </a>
          )}
          {ad.kind === "affiliate" && ad.link_url && (
            <p>
              <a
                href={`/api/ads/click/${ad.id}`}
                target="_blank"
                rel="sponsored nofollow noopener noreferrer"
                className="font-medium text-brand underline"
              >
                {ad.link_text}
              </a>{" "}
              <span className="text-xs text-muted">(অ্যাফিলিয়েট লিংক: কেনাকাটা হলে আমরা কমিশন পেতে পারি)</span>
            </p>
          )}
          {ad.kind === "adsense" && client && ad.adsense_slot_id && (
            <ins
              className="adsbygoogle block"
              style={{ display: "block", minHeight }}
              data-ad-client={client}
              data-ad-slot={ad.adsense_slot_id}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
          )}
        </>
      )}
    </aside>
  );
}
