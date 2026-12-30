"use client";

import { useState } from "react";
import { mediaUrl, type MediaItem } from "@/lib/media";
import MediaPicker from "./MediaPicker";
import { ui } from "./ui";

// একটি ছবি বাছাইয়ের ঘর। name দিলে ফর্মের সঙ্গে ছবির পথ জমা হয়।
export default function ImageField({
  label,
  value,
  onChange,
  name,
}: {
  label: string;
  value: string | null;
  onChange?: (path: string | null, item?: MediaItem) => void;
  name?: string;
}) {
  const [path, setPath] = useState<string | null>(value);
  const [open, setOpen] = useState(false);
  const url = mediaUrl(path);

  function set(next: string | null, item?: MediaItem) {
    setPath(next);
    onChange?.(next, item);
  }

  return (
    <div>
      <span className={ui.label}>{label}</span>
      {name && <input type="hidden" name={name} value={path ?? ""} />}
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="বাছাই করা ছবি"
          className="mb-2 max-h-56 w-full rounded-md border border-rule object-contain"
        />
      ) : (
        <p className={`${ui.muted} mb-2`}>কোনো ছবি বাছা হয়নি</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(true)} className={ui.btnGhost}>
          {url ? "ছবি বদলান" : "ছবি বাছুন"}
        </button>
        {url && (
          <button type="button" onClick={() => set(null)} className={ui.btnGhost}>
            ছবি সরান
          </button>
        )}
      </div>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onPick={(item) => {
          set(item.path, item);
          setOpen(false);
        }}
      />
    </div>
  );
}
