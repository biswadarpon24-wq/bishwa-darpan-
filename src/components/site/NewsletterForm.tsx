"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const json = (await response.json()) as { message?: string; error?: string };
      if (response.ok) {
        setMessage({ kind: "ok", text: json.message ?? "ধন্যবাদ" });
        setEmail("");
      } else {
        setMessage({ kind: "error", text: json.error ?? "পাঠানো যায়নি" });
      }
    } catch {
      setMessage({ kind: "error", text: "নেটওয়ার্ক সমস্যা। পরে চেষ্টা করুন" });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-2">
      <label htmlFor="nl-email" className="block text-sm font-medium">
        প্রতিদিনের সেরা খবর ইমেইলে পেতে
      </label>
      <div className="flex">
        <input
          id="nl-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="আপনার ইমেইল"
          autoComplete="email"
          className="min-h-11 w-full rounded-l-md border-0 bg-white px-3 text-base text-black"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 shrink-0 rounded-r-md bg-brand px-4 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "…" : "যোগ দিন"}
        </button>
      </div>
      {/* বটের জন্য ফাঁদ: মানুষ এটি দেখে না */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      {message && (
        <p role={message.kind === "error" ? "alert" : "status"} className="text-sm text-white">
          {message.text}
        </p>
      )}
    </form>
  );
}
