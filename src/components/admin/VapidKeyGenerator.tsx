"use client";

import { useActionState } from "react";
import { generateVapidAction } from "@/lib/actions/push-admin";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

// ওয়েব পুশের চাবির জোড়া তৈরি। প্রাইভেট চাবি শুধু এখানে একবার দেখানো হয়।
export default function VapidKeyGenerator() {
  const [state, action] = useActionState(generateVapidAction, null);

  return (
    <div className="space-y-3">
      <form action={action}>
        <SubmitButton className={ui.btnGhost}>নতুন চাবি তৈরি করুন</SubmitButton>
      </form>
      {state?.error && (
        <p role="alert" className="text-sm text-brand-dark">
          {state.error}
        </p>
      )}
      {state?.publicKey && state.privateKey && (
        <div className="space-y-3 rounded-md bg-panel p-3 text-sm">
          <p className="font-bold text-brand-dark">
            এই চাবি এখনই Netlify-র Environment variables-এ বসান। প্রাইভেট চাবি আর দেখানো হবে না এবং কাউকে দেখাবেন না।
          </p>
          <div>
            <p className="font-medium">NEXT_PUBLIC_VAPID_PUBLIC_KEY</p>
            <p className="break-all font-mono select-all">{state.publicKey}</p>
          </div>
          <div>
            <p className="font-medium">VAPID_PRIVATE_KEY</p>
            <p className="break-all font-mono select-all">{state.privateKey}</p>
          </div>
          <p>বসানোর পর সাইট আবার ডিপ্লয় করতে হবে। আগে চাবি বসানো থাকলে নতুন চাবি বসালে পুরোনো সব সাবস্ক্রিপশন অকেজো হয়ে যাবে।</p>
        </div>
      )}
    </div>
  );
}
