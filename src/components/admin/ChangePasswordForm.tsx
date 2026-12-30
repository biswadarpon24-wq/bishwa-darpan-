"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/lib/actions/security";
import SubmitButton from "./SubmitButton";
import { ui } from "./ui";

export default function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, null);

  return (
    <form action={action} className="space-y-3">
      {state?.error && (
        <p role="alert" className="text-sm text-brand-dark">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-green-800">
          {state.ok}
        </p>
      )}
      <div>
        <label htmlFor="new-password" className={ui.label}>
          নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={ui.input}
        />
      </div>
      <div>
        <label htmlFor="confirm-password" className={ui.label}>
          আবার লিখুন
        </label>
        <input
          id="confirm-password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={ui.input}
        />
      </div>
      <SubmitButton className={ui.btn}>পাসওয়ার্ড বদলান</SubmitButton>
    </form>
  );
}
