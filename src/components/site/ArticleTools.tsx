"use client";

import { useEffect, useState } from "react";

const SCALES = [0.9, 1, 1.15, 1.3, 1.5];

// শেয়ার, লিংক কপি, লেখার আকার ছোট-বড় এবং প্রিন্ট
export default function ArticleTools({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [scaleIndex, setScaleIndex] = useState(1);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("article-scale-index"));
      if (Number.isInteger(saved) && saved >= 0 && saved < SCALES.length) {
        setScaleIndex(saved);
      }
    } catch {
      // ডিফল্ট আকারেই থাকবে
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--article-scale", String(SCALES[scaleIndex]));
    try {
      localStorage.setItem("article-scale-index", String(scaleIndex));
    } catch {
      // উপেক্ষা
    }
  }, [scaleIndex]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("লিংক কপি করুন:", url);
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(title);
  const btn =
    "inline-flex min-h-11 items-center justify-center rounded-md border border-rule bg-paper px-3 text-sm font-medium hover:bg-panel";

  return (
    <div className="no-print flex flex-wrap items-center gap-2" role="group" aria-label="শেয়ার ও সরঞ্জাম">
      <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}>
        Facebook
      </a>
      <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}>
        WhatsApp
      </a>
      <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`}>
        X
      </a>
      <button type="button" className={btn} onClick={copy}>
        {copied ? "কপি হয়েছে ✓" : "লিংক কপি"}
      </button>
      <span className="mx-1 hidden h-6 w-px bg-rule sm:block" aria-hidden="true" />
      <button
        type="button"
        className={btn}
        disabled={scaleIndex === 0}
        onClick={() => setScaleIndex((i) => Math.max(0, i - 1))}
        aria-label="লেখা ছোট করুন"
      >
        অ−
      </button>
      <button
        type="button"
        className={btn}
        disabled={scaleIndex === SCALES.length - 1}
        onClick={() => setScaleIndex((i) => Math.min(SCALES.length - 1, i + 1))}
        aria-label="লেখা বড় করুন"
      >
        অ+
      </button>
      <button type="button" className={btn} onClick={() => window.print()}>
        প্রিন্ট
      </button>
    </div>
  );
}
