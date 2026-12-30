"use client";

import { useActionState } from "react";
import { readerLoginAction, readerSignupAction } from "@/lib/actions/reader";
import SubmitButton from "@/components/admin/SubmitButton";

const field =
  "min-h-11 w-full rounded-md border border-rule bg-paper px-3 text-base";
const label = "mb-1 block text-sm font-medium";

export default function ReaderAuthForm({
  mode,
  initialError,
}: {
  mode: "login" | "signup";
  initialError?: string;
}) {
  const [state, action] = useActionState(
    mode === "login" ? readerLoginAction : readerSignupAction,
    null,
  );
  const error = state?.error ?? initialError;

  return (
    <form action={action} className="space-y-4">
      {error && (
        <p role="alert" className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark">
          {error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-md border border-green-700 bg-green-50 px-4 py-3 text-sm text-green-900">
          {state.ok}
        </p>
      )}
      {mode === "signup" && (
        <div>
          <label htmlFor="full_name" className={label}>
            আপনার নাম
          </label>
          <input id="full_name" name="full_name" required maxLength={80} autoComplete="name" className={field} />
        </div>
      )}
      <div>
        <label htmlFor="email" className={label}>
          ইমেইল
        </label>
        <input id="email" name="email" type="email" required autoComplete="username" className={field} />
      </div>
      <div>
        <label htmlFor="password" className={label}>
          পাসওয়ার্ড{mode === "signup" ? " (কমপক্ষে ১০ অক্ষর)" : ""}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 10 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={field}
        />
      </div>
      <SubmitButton
        className="min-h-12 w-full rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
      >
        {mode === "login" ? "লগইন" : "অ্যাকাউন্ট খুলুন"}
      </SubmitButton>
    </form>
  );
}
