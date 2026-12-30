"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/lib/upload-media";
import { ui } from "./ui";

// মিডিয়া লাইব্রেরির আপলোড ঘর: একসঙ্গে একাধিক ছবি, আপলোডের আগে ব্রাউজারেই ছোট করা হয়
export default function MediaUploader() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [credit, setCredit] = useState("");
  const [log, setLog] = useState<string[]>([]);

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    const lines: string[] = [];
    for (const file of Array.from(files)) {
      try {
        await uploadImage(file, { credit });
        lines.push(`✓ ${file.name}`);
      } catch (error) {
        lines.push(`✗ ${file.name}: ${error instanceof Error ? error.message : "ব্যর্থ"}`);
      }
      setLog([...lines]);
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  return (
    <div className={`${ui.card} space-y-3`}>
      <h2 className={ui.h2}>নতুন ছবি আপলোড</h2>
      <div>
        <label className={ui.label}>সব ছবির কৃতিত্ব (ঐচ্ছিক)</label>
        <input
          value={credit}
          onChange={(e) => setCredit(e.target.value)}
          maxLength={120}
          className={ui.input}
        />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={(e) => void onFiles(e.target.files)}
        className="block w-full text-base"
        aria-label="ছবি আপলোড"
      />
      {busy && <p className={ui.muted}>আপলোড হচ্ছে… একটু অপেক্ষা করুন</p>}
      {log.length > 0 && (
        <ul className="space-y-1 text-sm" aria-live="polite">
          {log.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
