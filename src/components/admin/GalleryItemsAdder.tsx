"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import MediaPicker from "@/components/admin/MediaPicker";
import { addGalleryItemsAction } from "@/lib/actions/galleries";
import type { MediaItem } from "@/lib/media";
import { ui } from "@/components/admin/ui";

// ছবির লাইব্রেরি থেকে এক এক করে ছবি বেছে গ্যালারিতে যোগ (বাছার পরেও পর্দা খোলা থাকে)
export default function GalleryItemsAdder({ galleryId }: { galleryId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(item: MediaItem) {
    startTransition(async () => {
      const result = await addGalleryItemsAction(galleryId, [
        { path: item.path, caption: item.caption, credit: item.credit },
      ]);
      setMessage(result.ok ? "ছবি যোগ হয়েছে" : (result.error ?? "যোগ করা যায়নি"));
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setOpen(true)} disabled={pending} className={ui.btn}>
        ছবি যোগ করুন
      </button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <MediaPicker
        open={open}
        onClose={() => {
          setOpen(false);
          router.refresh();
        }}
        onPick={pick}
      />
    </div>
  );
}
