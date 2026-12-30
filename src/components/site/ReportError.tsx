"use client";

import { useState } from "react";

// "ভুল রিপোর্ট করুন": পাঠক খবরের ভুল জানালে সম্পাদকের কাছে যায়
export default function ReportError({ articleId, pageUrl }: { articleId: number; pageUrl: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, pageUrl, message, contact, website }),
      });
      const json = (await response.json()) as { error?: string };
      if (response.ok) {
        setResult({ kind: "ok", text: "ধন্যবাদ। আপনার জানানো তথ্য সম্পাদকের কাছে পৌঁছেছে।" });
        setMessage("");
        setContact("");
      } else {
        setResult({ kind: "error", text: json.error ?? "পাঠানো যায়নি" });
      }
    } catch {
      setResult({ kind: "error", text: "নেটওয়ার্ক সমস্যা। পরে চেষ্টা করুন" });
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-muted underline">
        ভুল পেয়েছেন? রিপোর্ট করুন
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-md border border-rule p-4">
      <p className="font-medium">খবরে কী ভুল আছে?</p>
      <textarea
        required
        rows={3}
        minLength={5}
        maxLength={2000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        aria-label="ভুলের বিবরণ"
        className="w-full rounded-md border border-rule bg-paper px-3 py-2 text-base"
      />
      <input
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        maxLength={200}
        placeholder="আপনার ইমেইল বা ফোন (ঐচ্ছিক)"
        aria-label="যোগাযোগ"
        className="w-full rounded-md border border-rule bg-paper px-3 py-2 text-base"
      />
      <input
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "পাঠানো হচ্ছে…" : "পাঠান"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-3 underline">
          বন্ধ করুন
        </button>
      </div>
      {result && (
        <p role={result.kind === "error" ? "alert" : "status"} className="text-sm">
          {result.text}
        </p>
      )}
    </form>
  );
}
