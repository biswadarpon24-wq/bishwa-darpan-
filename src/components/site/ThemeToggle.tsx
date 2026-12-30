"use client";

import { useEffect, useState } from "react";

// ডার্ক/লাইট মোড। পছন্দটি ব্রাউজারে মনে থাকে।
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // ব্রাউজার সংরক্ষণ বন্ধ থাকলে শুধু এই পেজে কাজ করবে
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      className="min-h-11 shrink-0 rounded-md border border-rule bg-paper px-3 text-sm font-medium hover:bg-panel"
    >
      {dark ? "লাইট মোড" : "ডার্ক মোড"}
    </button>
  );
}
