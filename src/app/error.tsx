"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">কিছু একটা ভুল হয়েছে</h1>
      <p className="mt-3 text-muted">দুঃখিত, পেজটি এখন দেখানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-12 rounded-md bg-brand px-6 font-bold text-on-brand hover:bg-brand-dark"
      >
        আবার চেষ্টা করুন
      </button>
    </div>
  );
}
