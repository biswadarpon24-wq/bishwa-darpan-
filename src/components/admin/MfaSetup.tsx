"use client";

import { useActionState } from "react";
import {
  enrollMfaAction,
  verifyMfaEnrollAction,
} from "@/lib/actions/security";
import SubmitButton from "./SubmitButton";
import { ui } from "./ui";

export default function MfaSetup() {
  const [enroll, enrollAction] = useActionState(enrollMfaAction, null);
  const [verify, verifyAction] = useActionState(verifyMfaEnrollAction, null);

  if (!enroll?.factorId) {
    return (
      <form action={enrollAction} className="space-y-3">
        {enroll?.error && (
          <p role="alert" className="text-sm text-brand-dark">
            {enroll.error}
          </p>
        )}
        <SubmitButton className={ui.btn}>২-ধাপ যাচাই চালু করুন</SubmitButton>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>
          ফোনে একটি অথেনটিকেটর অ্যাপ (যেমন Google Authenticator বা Microsoft
          Authenticator) রাখুন।
        </li>
        <li>
          একই ফোনে থাকলে নিচের বাটনে চাপ দিন, অথবা অ্যাপে &quot;কী দিয়ে যোগ করুন&quot;
          বেছে এই গোপন কী বসান।
        </li>
        <li>অ্যাপ যে ৬ সংখ্যার কোড দেখাবে সেটি নিচে লিখে নিশ্চিত করুন।</li>
      </ol>

      {enroll.uri && (
        <a href={enroll.uri} className={ui.btnGhost}>
          অথেনটিকেটর অ্যাপে খুলুন
        </a>
      )}

      <div className="rounded-md bg-panel p-3">
        <p className="text-xs text-muted">গোপন কী (কাউকে দেখাবেন না):</p>
        <p className="break-all font-mono text-base font-bold select-all">
          {enroll.secret}
        </p>
      </div>

      {enroll.qr && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={enroll.qr}
          alt="অথেনটিকেটর অ্যাপের QR কোড"
          className="h-44 w-44 rounded-md border border-rule bg-white p-2"
        />
      )}

      <form action={verifyAction} className="space-y-3">
        <input type="hidden" name="factorId" value={enroll.factorId} />
        <div>
          <label htmlFor="mfa-code" className={ui.label}>
            ৬ সংখ্যার কোড
          </label>
          <input
            id="mfa-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            required
            className={`${ui.input} max-w-xs text-center text-2xl tracking-widest`}
          />
        </div>
        {verify?.error && (
          <p role="alert" className="text-sm text-brand-dark">
            {verify.error}
          </p>
        )}
        <SubmitButton className={ui.btn} pendingText="যাচাই হচ্ছে…">
          নিশ্চিত করুন
        </SubmitButton>
      </form>
    </div>
  );
}
