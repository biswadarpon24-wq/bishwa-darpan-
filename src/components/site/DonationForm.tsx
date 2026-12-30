"use client";

import { useState } from "react";

const field = "min-h-11 w-full rounded-md border border-rule bg-paper px-3 text-base";

export default function DonationForm() {
  const [values, setValues] = useState({ name: "", amount: "", method: "bkash", txn_id: "", phone: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, amount: Number(values.amount) }),
      });
      const json = (await response.json()) as { error?: string };
      if (response.ok) {
        setMessage({ kind: "ok", text: "ধন্যবাদ। আপনার তথ্য পৌঁছেছে। লেনদেন মিলিয়ে দেখার পর আমরা নিশ্চিত করব।" });
        setValues({ name: "", amount: "", method: "bkash", txn_id: "", phone: "", note: "", website: "" });
      } else {
        setMessage({ kind: "error", text: json.error ?? "জমা দেওয়া যায়নি" });
      }
    } catch {
      setMessage({ kind: "error", text: "নেটওয়ার্ক সমস্যা। পরে চেষ্টা করুন" });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-muted">টাকা পাঠানোর পর নিচের ঘরগুলো পূরণ করে লেনদেনের তথ্য জানান।</p>
      <div>
        <label className="mb-1 block text-sm font-medium">আপনার নাম (ঐচ্ছিক)</label>
        <input value={values.name} onChange={set("name")} maxLength={100} className={field} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">পরিমাণ (টাকা)</label>
          <input required type="number" min={1} step="any" inputMode="decimal" value={values.amount} onChange={set("amount")} className={field} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">কোন মাধ্যমে পাঠিয়েছেন</label>
          <select value={values.method} onChange={set("method")} className={field}>
            <option value="bkash">বিকাশ</option>
            <option value="nagad">নগদ</option>
            <option value="rocket">রকেট</option>
            <option value="bank">ব্যাংক</option>
            <option value="other">অন্য</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">লেনদেনের আইডি (TrxID)</label>
        <input required value={values.txn_id} onChange={set("txn_id")} maxLength={60} className={field} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">আপনার ফোন নম্বর (ঐচ্ছিক, যোগাযোগের জন্য)</label>
        <input value={values.phone} onChange={set("phone")} maxLength={30} inputMode="tel" className={field} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">বার্তা (ঐচ্ছিক)</label>
        <textarea value={values.note} onChange={set("note")} rows={2} maxLength={500} className={`${field} py-2`} />
      </div>
      <input
        value={values.website}
        onChange={set("website")}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      <button
        type="submit"
        disabled={busy}
        className="min-h-12 w-full rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
      >
        {busy ? "জমা হচ্ছে…" : "তথ্য জমা দিন"}
      </button>
      {message && (
        <p role={message.kind === "error" ? "alert" : "status"} className="text-sm">
          {message.text}
        </p>
      )}
    </form>
  );
}
