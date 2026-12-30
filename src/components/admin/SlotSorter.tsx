"use client";

import { useState } from "react";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

type Slot = { key: string; label: string };
type Option = { id: number; title: string };

// হোমপেজের স্লট সাজানো: প্রতিটি জায়গায় খবর বাছা, এবং ↑ ↓ বোতামে দুই জায়গার খবর অদলবদল
// (ফোনে টেনে-আনার চেয়ে বোতাম নির্ভরযোগ্য, তাই টানাটানির বদলে বোতাম রাখা হয়েছে)
export default function SlotSorter({
  slots,
  options,
  initial,
  action,
}: {
  slots: readonly Slot[];
  options: Option[];
  initial: Record<string, number | null>;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(slots.map((s) => [s.key, initial[s.key] ? String(initial[s.key]) : ""])),
  );

  function swap(a: string, b: string) {
    setValues((v) => ({ ...v, [a]: v[b], [b]: v[a] }));
  }

  return (
    <form action={action} className="space-y-4">
      {slots.map((slot, index) => (
        <div key={slot.key}>
          <label className={ui.label} htmlFor={slot.key}>
            {slot.label}
          </label>
          <div className="flex gap-2">
            <select
              id={slot.key}
              name={slot.key}
              value={values[slot.key]}
              onChange={(e) => setValues((v) => ({ ...v, [slot.key]: e.target.value }))}
              className={ui.input}
            >
              <option value="">স্বয়ংক্রিয়</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={ui.btnGhost}
              aria-label={`${slot.label} উপরে সরান`}
              disabled={index === 0}
              onClick={() => swap(slot.key, slots[index - 1].key)}
            >
              ↑
            </button>
            <button
              type="button"
              className={ui.btnGhost}
              aria-label={`${slot.label} নিচে সরান`}
              disabled={index === slots.length - 1}
              onClick={() => swap(slot.key, slots[index + 1].key)}
            >
              ↓
            </button>
          </div>
        </div>
      ))}
      <SubmitButton className={ui.btn}>হোমপেজ হালনাগাদ করুন</SubmitButton>
    </form>
  );
}
