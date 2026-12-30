"use client";

import { useEffect, useRef, useState } from "react";
import MediaPicker from "@/components/admin/MediaPicker";
import { mediaUrl, type MediaItem } from "@/lib/media";
import { uploadImage } from "@/lib/upload-media";
import { ui } from "@/components/admin/ui";

const SIZES = {
  square: { w: 1080, h: 1080, label: "চতুর্ভুজ (১০৮০×১০৮০)" },
  landscape: { w: 1200, h: 630, label: "ফেসবুক শেয়ার (১২০০×৬৩০)" },
  story: { w: 1080, h: 1920, label: "স্টোরি / রিলস (১০৮০×১৯২০)" },
} as const;
type SizeKey = keyof typeof SIZES;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("ছবি লোড হয়নি"));
    img.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// নিউজ-কার্ড তৈরির টুল: ব্রাউজারেই আঁকা হয়, তাই বাংলা হরফ ঠিকমতো জোড়া লাগে
export default function CardMaker({ siteName, logoUrl }: { siteName: string; logoUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [headline, setHeadline] = useState("");
  const [tag, setTag] = useState("");
  const [size, setSize] = useState<SizeKey>("square");
  const [bgSrc, setBgSrc] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = SIZES[size];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const family = probeRef.current ? getComputedStyle(probeRef.current).fontFamily : "serif";
    const text = headline.trim() || "এখানে শিরোনাম লিখুন";
    try {
      await document.fonts.load(`700 48px ${family}`, `${text}${siteName}${tag}`);
    } catch {
      // ফন্ট না এলে ব্রাউজারের বিকল্প ফন্টে আঁকা হবে
    }

    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, w, h);

    if (bgSrc) {
      try {
        const img = await loadImage(bgSrc);
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } catch {
        setStatus("ব্যাকগ্রাউন্ড ছবি লোড হয়নি");
      }
    }

    const gradient = ctx.createLinearGradient(0, h * 0.2, 0, h);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.9)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // ওপরের লাল পট্টি: লোগো ও নাম
    const barH = Math.min(130, Math.round(h * 0.09));
    ctx.fillStyle = "#b4121b";
    ctx.fillRect(0, 0, w, barH);
    let x = 32;
    try {
      const logo = await loadImage(logoUrl);
      const lh = barH * 0.72;
      const lw = (lh * logo.width) / logo.height;
      ctx.drawImage(logo, x, (barH - lh) / 2, lw, lh);
      x += lw + 18;
    } catch {
      // লোগো না পেলে শুধু নাম
    }
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(barH * 0.46)}px ${family}`;
    ctx.fillText(siteName, x, barH / 2);

    // শিরোনাম (নিচ থেকে ওপরে বসে; লম্বা হলে হরফ ছোট হয়)
    const maxWidth = w - 96;
    let fontSize = Math.round(w * 0.075);
    let lines: string[] = [];
    for (; fontSize >= 28; fontSize -= 2) {
      ctx.font = `700 ${fontSize}px ${family}`;
      lines = wrapLines(ctx, text, maxWidth);
      if (lines.length * fontSize * 1.45 <= h * 0.5) break;
    }
    const lineHeight = fontSize * 1.45;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    let y = h - 80 - (lines.length - 1) * lineHeight;
    for (const line of lines) {
      ctx.fillText(line, 48, y);
      y += lineHeight;
    }

    // ক্যাটাগরির লেবেল
    if (tag.trim()) {
      ctx.font = `700 ${Math.round(fontSize * 0.5)}px ${family}`;
      const label = tag.trim();
      const tw = ctx.measureText(label).width;
      const ty = h - 80 - (lines.length - 1) * lineHeight - fontSize * 1.5;
      ctx.fillStyle = "#b4121b";
      ctx.fillRect(48, ty - fontSize * 0.55, tw + 36, fontSize * 0.9);
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 66, ty - fontSize * 0.1);
      ctx.textBaseline = "alphabetic";
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void draw(), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headline, tag, size, bgSrc]);

  function onFile(file: File | undefined) {
    if (file) setBgSrc(URL.createObjectURL(file));
  }

  function download() {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) {
        setStatus("কার্ড বানানো যায়নি (ছবিটি অন্য সাইটের হলে নিরাপত্তা-বাধা থাকতে পারে)");
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "news-card.png";
      link.click();
    }, "image/png");
  }

  function saveToLibrary() {
    setBusy(true);
    canvasRef.current?.toBlob(async (blob) => {
      if (!blob) {
        setStatus("কার্ড বানানো যায়নি");
        setBusy(false);
        return;
      }
      try {
        await uploadImage(new File([blob], "news-card.png", { type: "image/png" }), { credit: siteName });
        setStatus("কার্ডটি ছবির লাইব্রেরিতে সংরক্ষিত হয়েছে");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "সংরক্ষণ হয়নি");
      }
      setBusy(false);
    }, "image/png");
  }

  function pick(item: MediaItem) {
    setBgSrc(mediaUrl(item.path));
    setPickerOpen(false);
  }

  return (
    <div className="space-y-4">
      <span ref={probeRef} className="font-headline sr-only" aria-hidden="true">
        ক
      </span>

      <div className={`${ui.card} space-y-3`}>
        <div>
          <label className={ui.label} htmlFor="headline">
            শিরোনাম
          </label>
          <textarea
            id="headline"
            rows={3}
            maxLength={200}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={ui.input}
          />
        </div>
        <div>
          <label className={ui.label} htmlFor="tag">
            লেবেল (যেমন: ব্রেকিং, রাজনীতি; ঐচ্ছিক)
          </label>
          <input id="tag" maxLength={30} value={tag} onChange={(e) => setTag(e.target.value)} className={ui.input} />
        </div>
        <div>
          <label className={ui.label} htmlFor="size">
            মাপ
          </label>
          <select id="size" value={size} onChange={(e) => setSize(e.target.value as SizeKey)} className={ui.input}>
            {Object.entries(SIZES).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ui.btnGhost} onClick={() => setPickerOpen(true)}>
            লাইব্রেরি থেকে ছবি
          </button>
          <label className={`${ui.btnGhost} cursor-pointer`}>
            ফোন থেকে ছবি
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {bgSrc && (
            <button type="button" className={ui.btnGhost} onClick={() => setBgSrc(null)}>
              ছবি সরান
            </button>
          )}
        </div>
      </div>

      <canvas ref={canvasRef} className="h-auto w-full max-w-md rounded-md border border-rule" aria-label="কার্ডের প্রিভিউ" />

      <div className="flex flex-wrap gap-2">
        <button type="button" className={ui.btn} onClick={download}>
          PNG ডাউনলোড
        </button>
        <button type="button" className={ui.btnGhost} onClick={saveToLibrary} disabled={busy}>
          {busy ? "সংরক্ষণ হচ্ছে…" : "ছবির লাইব্রেরিতে রাখুন"}
        </button>
      </div>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}

      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={pick} />
    </div>
  );
}
