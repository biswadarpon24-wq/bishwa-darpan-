"use client";

import { useEffect } from "react";

// পাঠক কোথা থেকে এসেছেন (সোজা, গুগল, ফেসবুক, অন্য সোশ্যাল, অন্য): শুধু এই পাঁচ ধরনই গোনা হয়
function classifySource(): "direct" | "google" | "facebook" | "social" | "other" {
  const referrer = document.referrer;
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host === window.location.hostname.replace(/^www\./, "")) return "direct";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host)) return "facebook";
    if (/(^|\.)(t\.co|twitter\.com|x\.com|instagram\.com|youtube\.com|whatsapp\.com|wa\.me|telegram\.org|t\.me)$/.test(host)) {
      return "social";
    }
    return "other";
  } catch {
    return "direct";
  }
}

// পাঠক খবর খুললে একবার (প্রতি সেশনে) পঠন-সংখ্যা বাড়ায়
export default function ViewCounter({ id }: { id: number }) {
  useEffect(() => {
    const key = `viewed:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // সেশন-সংরক্ষণ বন্ধ থাকলে প্রতিবারই গোনা হবে
    }
    void fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, source: classifySource() }),
      keepalive: true,
    }).catch(() => undefined);
  }, [id]);

  return null;
}
