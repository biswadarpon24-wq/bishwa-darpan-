"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createEpaperAction } from "@/lib/actions/epaper";
import ImageField from "@/components/admin/ImageField";
import { ui } from "@/components/admin/ui";

const MAX = 30 * 1024 * 1024;

// ই-পেপার আপলোড: PDF সরাসরি ব্রাউজার থেকে স্টোরেজে যায় (সর্বোচ্চ ৩০ MB)
export default function EpaperUploader() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setMessage({ kind: "error", text: "একটি PDF বাছুন" });
    if (file.type !== "application/pdf") return setMessage({ kind: "error", text: "শুধু PDF ফাইল চলবে" });
    if (file.size > MAX) return setMessage({ kind: "error", text: "ফাইল ৩০ MB-এর বেশি। PDF ছোট করে নিন" });

    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    const path = `${date}-${crypto.randomUUID().slice(0, 8)}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from("epaper")
      .upload(path, file, { contentType: "application/pdf", cacheControl: "31536000", upsert: false });
    if (uploadError) {
      setBusy(false);
      return setMessage({ kind: "error", text: "আপলোড হয়নি: " + uploadError.message });
    }

    const result = await createEpaperAction({ date, title, pdfPath: path, coverPath: cover });
    if (!result.ok) {
      await supabase.storage.from("epaper").remove([path]);
      setBusy(false);
      return setMessage({ kind: "error", text: result.error ?? "সংরক্ষণ হয়নি" });
    }
    setBusy(false);
    setMessage({ kind: "ok", text: "আপলোড হয়েছে। এখন তালিকা থেকে \"প্রকাশ করুন\" চাপুন।" });
    setTitle("");
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  return (
    <form onSubmit={submit} className={`${ui.card} space-y-3`}>
      <h2 className={ui.h2}>নতুন সংস্করণ</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={ui.label}>সংস্করণের তারিখ</label>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>শিরোনাম (যেমন: দৈনিক বিশ্বদর্পণ)</label>
          <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={ui.input} />
        </div>
      </div>
      <div>
        <label className={ui.label}>PDF ফাইল (সর্বোচ্চ ৩০ MB)</label>
        <input ref={fileRef} type="file" accept="application/pdf" required className="block w-full text-base" />
      </div>
      <ImageField label="প্রথম পাতার ছবি (ঐচ্ছিক, ছবির লাইব্রেরি থেকে)" value={cover} onChange={(path) => setCover(path)} />
      <button type="submit" disabled={busy} className={ui.btn}>
        {busy ? "আপলোড হচ্ছে… অপেক্ষা করুন" : "আপলোড করুন"}
      </button>
      {message && (
        <p role={message.kind === "error" ? "alert" : "status"} className="text-sm">
          {message.text}
        </p>
      )}
    </form>
  );
}
