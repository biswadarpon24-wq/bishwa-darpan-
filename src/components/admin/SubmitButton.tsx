"use client";

import { useFormStatus } from "react-dom";

// চাপ দেওয়ার পর "অপেক্ষা করুন…" দেখায়, ফলে ফোনে ভুলে দুইবার চাপা পড়ে না।
export default function SubmitButton({
  children,
  className,
  pendingText = "অপেক্ষা করুন…",
}: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
