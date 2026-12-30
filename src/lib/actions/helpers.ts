import { redirect } from "next/navigation";

// কাজ শেষে একই পেজে ফিরে বার্তা দেখানো
export function back(
  path: string,
  kind: "ok" | "error",
  message: string,
): never {
  redirect(`${path}?${kind}=${encodeURIComponent(message)}`);
}

export function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export function intOrNull(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

// datetime-local ঘরের মান (যেমন 2026-12-23T10:30) ঢাকার সময় হিসেবে পড়া
export function parseDhakaLocal(value: string): Date | null {
  if (!value) return null;
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${withSeconds}+06:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}
