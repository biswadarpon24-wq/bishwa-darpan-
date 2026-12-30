"use client";

import { useEffect } from "react";

// সার্ভিস ওয়ার্কার চালু করে (অফলাইন পেজ ও পুশ নোটিফিকেশনের জন্য)
export default function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
