"use client";

import { useRef, useState, useTransition } from "react";
import RichEditor from "@/components/editor/RichEditor";
import { ui } from "@/components/admin/ui";
import { saveTranslationAction } from "@/lib/actions/translations";
import { makeSlug } from "@/lib/slug";

export default function TranslationForm({
  articleId,
  initial,
}: {
  articleId: number;
  initial: { title: string; summary: string; slug: string; body: unknown; isPublished: boolean };
}) {
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState(initial.title);
  const [summary, setSummary] = useState(initial.summary);
  const [slug, setSlug] = useState(initial.slug);
  const [published, setPublished] = useState(initial.isPublished);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const bodyRef = useRef<unknown>(initial.body);
  const slugTouched = useRef(Boolean(initial.slug));

  function save() {
    startTransition(async () => {
      const result = await saveTranslationAction({
        articleId,
        title,
        summary,
        slug,
        body: bodyRef.current,
        isPublished: published,
      });
      setMessage(result.ok ? { kind: "ok", text: "সংরক্ষিত হয়েছে" } : { kind: "error", text: result.error });
    });
  }

  return (
    <div className="space-y-4">
      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-md border px-4 py-3 text-sm ${
            message.kind === "error" ? "border-brand bg-brand/10 text-brand-dark" : "border-green-700 bg-green-50 text-green-900"
          }`}
        >
          {message.text}
        </p>
      )}
      <div>
        <label className={ui.label}>English title</label>
        <input
          value={title}
          maxLength={300}
          lang="en"
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched.current) setSlug(makeSlug(e.target.value));
          }}
          className={ui.input}
        />
      </div>
      <div>
        <label className={ui.label}>English summary (optional)</label>
        <textarea value={summary} rows={3} maxLength={600} lang="en" onChange={(e) => setSummary(e.target.value)} className={ui.input} />
      </div>
      <div>
        <span className={ui.label}>English text</span>
        <RichEditor initialContent={initial.body} onChange={(json) => (bodyRef.current = json)} />
      </div>
      <div>
        <label className={ui.label}>URL part (slug)</label>
        <input
          value={slug}
          onChange={(e) => {
            slugTouched.current = true;
            setSlug(e.target.value);
          }}
          className={ui.input}
        />
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-5 w-5" />
        প্রকাশিত (মূল বাংলা খবরও প্রকাশিত থাকলে পাঠক দেখবেন)
      </label>
      <button type="button" disabled={pending} onClick={save} className={ui.btn}>
        {pending ? "অপেক্ষা করুন…" : "সংরক্ষণ করুন"}
      </button>
    </div>
  );
}
