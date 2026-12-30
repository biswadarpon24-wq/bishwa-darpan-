"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mediaUrl, type MediaItem } from "@/lib/media";
import { uploadImage } from "@/lib/upload-media";
import { ui } from "./ui";

const PAGE = 24;

// ছবি বাছা বা নতুন ছবি আপলোডের পর্দা (ফোনে নিচ থেকে উঠে আসে)
export default function MediaPicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (item: MediaItem) => void;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [credit, setCredit] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (offset: number) => {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("media")
      .select("id, path, caption, credit, alt, width, height")
      .order("id", { ascending: false })
      .range(offset, offset + PAGE - 1);
    setLoading(false);
    if (error) {
      setStatus("ছবির তালিকা আনা যায়নি");
      return;
    }
    const rows = (data ?? []) as MediaItem[];
    setItems((prev) => (offset === 0 ? rows : [...prev, ...rows]));
    setHasMore(rows.length === PAGE);
  }, []);

  useEffect(() => {
    if (open) {
      setStatus("");
      void load(0);
    }
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setStatus("");
    const uploaded: MediaItem[] = [];
    const problems: string[] = [];
    for (const file of Array.from(files)) {
      try {
        uploaded.push(await uploadImage(file, { credit }));
      } catch (error) {
        problems.push(
          `${file.name}: ${error instanceof Error ? error.message : "আপলোড হয়নি"}`,
        );
      }
    }
    setItems((prev) => [...uploaded.reverse(), ...prev]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    setStatus(
      problems.length
        ? problems.join(" | ")
        : `${uploaded.length}টি ছবি আপলোড হয়েছে। ছবিতে চাপ দিয়ে বেছে নিন।`,
    );
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="ছবি বাছুন"
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-xl bg-paper p-4 sm:rounded-xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className={ui.h2}>ছবি বাছুন বা আপলোড করুন</h2>
          <button type="button" onClick={onClose} className={ui.btnGhost}>
            বন্ধ করুন
          </button>
        </div>

        <div className="mb-4 space-y-3 rounded-md bg-panel p-3">
          <div>
            <label className={ui.label}>ছবির কৃতিত্ব (ঐচ্ছিক, যেমন: ছবি: নাম / সংস্থা)</label>
            <input
              value={credit}
              onChange={(e) => setCredit(e.target.value)}
              className={ui.input}
              maxLength={120}
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={(e) => void handleFiles(e.target.files)}
            className="block w-full text-base"
            aria-label="ছবি আপলোড"
          />
          {uploading && <p className={ui.muted}>আপলোড হচ্ছে… একটু অপেক্ষা করুন</p>}
        </div>

        {status && (
          <p role="status" className="mb-3 text-sm">
            {status}
          </p>
        )}

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onPick(item)}
                className="block w-full overflow-hidden rounded-md border border-rule text-left hover:border-brand"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl(item.path) ?? ""}
                  alt={item.alt || item.caption || "ছবি"}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
                <span className="block truncate px-2 py-1 text-xs text-muted">
                  {item.caption || item.credit || "(ক্যাপশন নেই)"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {items.length === 0 && !loading && (
          <p className={ui.muted}>এখনো কোনো ছবি নেই। উপরে থেকে আপলোড করুন।</p>
        )}

        {hasMore && (
          <div className="mt-4 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => void load(items.length)}
              className={ui.btnGhost}
            >
              {loading ? "আনা হচ্ছে…" : "আরও দেখুন"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
