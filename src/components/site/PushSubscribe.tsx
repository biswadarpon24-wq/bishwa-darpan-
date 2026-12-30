"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

// ব্রাউজার নোটিফিকেশন চালু করার বোতাম (আইফোনে শুধু হোমস্ক্রিনে যোগ করা অ্যাপে কাজ করে)
export default function PushSubscribe() {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "on" | "denied" | "error">("idle");

  useEffect(() => {
    const ok =
      Boolean(key) &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    setSupported(ok);
    if (ok && Notification.permission === "granted") setState("on");
    if (ok && Notification.permission === "denied") setState("denied");
  }, [key]);

  async function enable() {
    if (!key) return;
    setState("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      setState(response.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  if (!supported) return null;

  return (
    <div className="text-sm">
      {state === "on" ? (
        <p>নোটিফিকেশন চালু আছে ✓</p>
      ) : (
        <button
          type="button"
          onClick={enable}
          disabled={state === "busy"}
          className="min-h-11 rounded-md border border-white/50 px-4 hover:bg-white/10 disabled:opacity-60"
        >
          {state === "busy" ? "অপেক্ষা করুন…" : "ব্রেকিং নিউজের নোটিফিকেশন চালু করুন"}
        </button>
      )}
      {state === "denied" && <p className="mt-1">ব্রাউজারের সেটিংসে নোটিফিকেশনের অনুমতি বন্ধ আছে।</p>}
      {state === "error" && <p className="mt-1">চালু করা যায়নি। পরে চেষ্টা করুন।</p>}
    </div>
  );
}
