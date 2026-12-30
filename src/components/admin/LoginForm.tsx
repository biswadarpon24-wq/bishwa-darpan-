"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions/auth";
import SubmitButton from "./SubmitButton";
import { ui } from "./ui";

export default function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action] = useActionState(loginAction, null);
  const error = state?.error ?? initialError;

  return (
    <form action={action} className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark"
        >
          {error}
        </p>
      )}
      <div>
        <label htmlFor="email" className={ui.label}>
          ইমেইল
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={ui.input}
        />
      </div>
      <div>
        <label htmlFor="password" className={ui.label}>
          পাসওয়ার্ড
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={ui.input}
        />
      </div>
      <SubmitButton className={`${ui.btn} w-full`} pendingText="লগইন হচ্ছে…">
        লগইন
      </SubmitButton>
    </form>
  );
}
