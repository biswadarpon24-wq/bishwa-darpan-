"use client";

import { useActionState } from "react";
import { mfaLoginAction } from "@/lib/actions/security";
import SubmitButton from "./SubmitButton";
import { ui } from "./ui";

export default function MfaLoginForm() {
  const [state, action] = useActionState(mfaLoginAction, null);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p
          role="alert"
          className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark"
        >
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="code" className={ui.label}>
          অথেনটিকেটর অ্যাপের ৬ সংখ্যার কোড
        </label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          className={`${ui.input} text-center text-2xl tracking-widest`}
        />
      </div>
      <SubmitButton className={`${ui.btn} w-full`} pendingText="যাচাই হচ্ছে…">
        যাচাই করুন
      </SubmitButton>
    </form>
  );
}
