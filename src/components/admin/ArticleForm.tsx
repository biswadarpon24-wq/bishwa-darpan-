"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import RichEditor from "@/components/editor/RichEditor";
import ImageField from "@/components/admin/ImageField";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";
import { deleteArticleAction, saveArticleAction } from "@/lib/actions/articles";
import type { ArticleInput, SaveIntent } from "@/lib/article-types";
import { makeSlug } from "@/lib/slug";
import { statusLabels, type ArticleStatus } from "@/lib/status";

type CategoryOption = { id: number; name: string; parent_id: number | null };

type Props = {
  initial: ArticleInput;
  initialStatus: ArticleStatus | null;
  isEditor: boolean;
  categories: CategoryOption[];
  tagSuggestions: string[];
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function timeLabel() {
  return new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" });
}

export default function ArticleForm({
  initial,
  initialStatus,
  isEditor,
  categories,
  tagSuggestions,
}: Props) {
  const [pending, startTransition] = useTransition();

  const [articleId, setArticleId] = useState<number | null>(initial.id);
  const [status, setStatus] = useState<ArticleStatus | null>(initialStatus);
  const [title, setTitle] = useState(initial.title);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [summary, setSummary] = useState(initial.summary);
  const [slug, setSlug] = useState(initial.slug);
  const [categoryId, setCategoryId] = useState<number | null>(initial.category_id);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [imagePath, setImagePath] = useState<string | null>(initial.feature_image_path);
  const [imageCaption, setImageCaption] = useState(initial.feature_image_caption);
  const [imageCredit, setImageCredit] = useState(initial.feature_image_credit);
  const [seoTitle, setSeoTitle] = useState(initial.seo_title);
  const [seoDescription, setSeoDescription] = useState(initial.seo_description);
  const [isBreaking, setIsBreaking] = useState(initial.is_breaking);
  const [isSponsored, setIsSponsored] = useState(initial.is_sponsored);
  const [sponsorName, setSponsorName] = useState(initial.sponsor_name);
  const [breakingLocal, setBreakingLocal] = useState("");
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const bodyRef = useRef<unknown>(initial.body);
  const slugTouched = useRef(Boolean(initial.slug));

  // তারিখ-সময়ের ঘর ব্রাউজারের নিজস্ব সময় অঞ্চলে দেখানো হয়, তাই লোডের পরে বসে
  useEffect(() => {
    setBreakingLocal(toLocalInput(initial.breaking_until));
    setScheduledLocal(toLocalInput(initial.scheduled_at));
  }, [initial.breaking_until, initial.scheduled_at]);

  function buildInput(): ArticleInput {
    return {
      id: articleId,
      title,
      subtitle,
      summary,
      slug,
      category_id: categoryId,
      tags: tagsText
        .split(/[,،]/)
        .map((t) => t.trim())
        .filter(Boolean),
      feature_image_path: imagePath,
      feature_image_caption: imageCaption,
      feature_image_credit: imageCredit,
      body: bodyRef.current,
      seo_title: seoTitle,
      seo_description: seoDescription,
      is_breaking: isBreaking,
      breaking_until: fromLocalInput(breakingLocal),
      scheduled_at: fromLocalInput(scheduledLocal),
      is_sponsored: isSponsored,
      sponsor_name: sponsorName,
    };
  }

  function submit(intent: SaveIntent, silent = false) {
    startTransition(async () => {
      const result = await saveArticleAction(buildInput(), intent);
      if (!result.ok) {
        setMessage({
          kind: "error",
          text: silent ? `স্বয়ংক্রিয় সেভ হয়নি: ${result.error}` : result.error,
        });
        return;
      }
      setDirty(false);
      setStatus(result.status);
      setMessage({
        kind: "ok",
        text: silent ? `স্বয়ংক্রিয় সেভ হয়েছে (${timeLabel()})` : result.message,
      });
      if (articleId === null) {
        setArticleId(result.id);
        window.history.replaceState(null, "", `/admin/articles/${result.id}/edit`);
      }
    });
  }

  // স্বয়ংক্রিয় সেভ: প্রতি ৩০ সেকেন্ডে, শুধু খসড়া অবস্থায় (প্রকাশিত খবর নিজে থেকে বদলায় না)
  const latest = useRef({ submit, dirty, pending, status, hasTitle: false });
  useEffect(() => {
    latest.current = { submit, dirty, pending, status, hasTitle: title.trim().length > 0 };
  });
  useEffect(() => {
    const timer = window.setInterval(() => {
      const s = latest.current;
      if (!s.dirty || s.pending || !s.hasTitle) return;
      if (s.status !== null && s.status !== "draft") return;
      s.submit("save", true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // না-সেভ-করা লেখা থাকলে পেজ ছাড়ার আগে সতর্কতা
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const mark = () => setDirty(true);

  const topLevel = categories.filter((c) => c.parent_id === null);
  const categoryOptions: { id: number; label: string }[] = [];
  for (const parent of topLevel) {
    categoryOptions.push({ id: parent.id, label: parent.name });
    for (const child of categories.filter((c) => c.parent_id === parent.id)) {
      categoryOptions.push({ id: child.id, label: `— ${child.name}` });
    }
  }

  const canDelete = articleId !== null && (isEditor || status === "draft");

  return (
    <div className="space-y-5 pb-28">
      <div className="flex flex-wrap items-center gap-3">
        <p className={ui.muted}>
          অবস্থা: <b className="text-ink">{status ? statusLabels[status] : "নতুন খবর"}</b>
          {dirty ? " · সেভ করা হয়নি" : ""}
        </p>
        {articleId !== null && (
          <>
            <a href={`/admin/articles/${articleId}/preview`} target="_blank" rel="noreferrer" className="text-sm underline">
              প্রিভিউ
            </a>
            <a href={`/admin/articles/${articleId}/versions`} className="text-sm underline">
              পুরোনো সংস্করণ
            </a>
          </>
        )}
      </div>

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-md border px-4 py-3 text-sm ${
            message.kind === "error"
              ? "border-brand bg-brand/10 text-brand-dark"
              : "border-green-700 bg-green-50 text-green-900"
          }`}
        >
          {message.text}
        </p>
      )}

      <div>
        <label htmlFor="title" className={ui.label}>
          শিরোনাম *
        </label>
        <textarea
          id="title"
          rows={2}
          maxLength={300}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched.current) setSlug(makeSlug(e.target.value));
            mark();
          }}
          className={`${ui.input} font-headline text-2xl font-bold`}
        />
      </div>

      <div>
        <label htmlFor="subtitle" className={ui.label}>
          উপশিরোনাম (ঐচ্ছিক)
        </label>
        <input
          id="subtitle"
          maxLength={400}
          value={subtitle}
          onChange={(e) => {
            setSubtitle(e.target.value);
            mark();
          }}
          className={ui.input}
        />
      </div>

      <section className={ui.card}>
        <ImageField
          label="প্রধান ছবি"
          value={imagePath}
          onChange={(path, item) => {
            setImagePath(path);
            if (item) {
              if (item.caption && !imageCaption) setImageCaption(item.caption);
              if (item.credit && !imageCredit) setImageCredit(item.credit);
            }
            mark();
          }}
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ui.label}>ছবির ক্যাপশন</label>
            <input
              value={imageCaption}
              onChange={(e) => {
                setImageCaption(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
          <div>
            <label className={ui.label}>ছবির কৃতিত্ব</label>
            <input
              value={imageCredit}
              onChange={(e) => {
                setImageCredit(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
        </div>
      </section>

      <div>
        <span className={ui.label}>খবরের লেখা</span>
        <RichEditor
          initialContent={initial.body}
          onChange={(json) => {
            bodyRef.current = json;
            mark();
          }}
        />
      </div>

      <div>
        <label htmlFor="summary" className={ui.label}>
          সারাংশ (হোমপেজ ও গুগলে দেখানো হয়, সর্বোচ্চ ৬০০ অক্ষর)
        </label>
        <textarea
          id="summary"
          rows={3}
          maxLength={600}
          value={summary}
          onChange={(e) => {
            setSummary(e.target.value);
            mark();
          }}
          className={ui.input}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className={ui.label}>
            ক্যাটাগরি (প্রকাশের জন্য আবশ্যক)
          </label>
          <select
            id="category"
            value={categoryId ?? ""}
            onChange={(e) => {
              setCategoryId(e.target.value ? Number(e.target.value) : null);
              mark();
            }}
            className={ui.input}
          >
            <option value="">— বেছে নিন —</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tags" className={ui.label}>
            ট্যাগ (কমা দিয়ে আলাদা করুন)
          </label>
          <input
            id="tags"
            list="tag-suggestions"
            value={tagsText}
            onChange={(e) => {
              setTagsText(e.target.value);
              mark();
            }}
            className={ui.input}
          />
          <datalist id="tag-suggestions">
            {tagSuggestions.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
      </div>

      {isEditor && (
        <section className={`${ui.card} space-y-4`}>
          <h2 className={ui.h2}>প্রকাশের নিয়ন্ত্রণ</h2>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={isBreaking}
              onChange={(e) => {
                setIsBreaking(e.target.checked);
                mark();
              }}
              className="h-5 w-5"
            />
            ব্রেকিং নিউজ হিসেবে চিহ্নিত করুন
          </label>
          {isBreaking && (
            <div>
              <label className={ui.label}>ব্রেকিং থাকবে যতক্ষণ (ফাঁকা রাখলে ৬ ঘণ্টা)</label>
              <input
                type="datetime-local"
                value={breakingLocal}
                onChange={(e) => {
                  setBreakingLocal(e.target.value);
                  mark();
                }}
                className={ui.input}
              />
            </div>
          )}
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={isSponsored}
              onChange={(e) => {
                setIsSponsored(e.target.checked);
                mark();
              }}
              className="h-5 w-5"
            />
            স্পনসরড কনটেন্ট (পাঠক &quot;স্পনসরড&quot; লেবেল দেখবেন)
          </label>
          {isSponsored && (
            <div>
              <label className={ui.label}>স্পনসরের নাম (ঐচ্ছিক)</label>
              <input
                value={sponsorName}
                maxLength={100}
                onChange={(e) => {
                  setSponsorName(e.target.value);
                  mark();
                }}
                className={ui.input}
              />
            </div>
          )}
          <div>
            <label className={ui.label}>শিডিউল করে প্রকাশের সময় (ঐচ্ছিক)</label>
            <input
              type="datetime-local"
              value={scheduledLocal}
              onChange={(e) => {
                setScheduledLocal(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
        </section>
      )}

      <details className={ui.card}>
        <summary className="cursor-pointer font-medium">স্লাগ ও SEO (ঐচ্ছিক)</summary>
        <div className="mt-3 space-y-3">
          <div>
            <label className={ui.label}>URL-এর অংশ (স্লাগ)</label>
            <input
              value={slug}
              onChange={(e) => {
                slugTouched.current = true;
                setSlug(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
          <div>
            <label className={ui.label}>গুগলে দেখানোর শিরোনাম (ফাঁকা থাকলে মূল শিরোনাম)</label>
            <input
              value={seoTitle}
              maxLength={120}
              onChange={(e) => {
                setSeoTitle(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
          <div>
            <label className={ui.label}>গুগলে দেখানোর বিবরণ (ফাঁকা থাকলে সারাংশ)</label>
            <textarea
              rows={2}
              maxLength={300}
              value={seoDescription}
              onChange={(e) => {
                setSeoDescription(e.target.value);
                mark();
              }}
              className={ui.input}
            />
          </div>
        </div>
      </details>

      {canDelete && (
        <form action={deleteArticleAction}>
          <input type="hidden" name="id" value={articleId ?? ""} />
          <ConfirmSubmit className={ui.btnDanger} message="এই খবরটি চিরতরে মুছে ফেলবেন?">
            খবর মুছে ফেলুন
          </ConfirmSubmit>
        </form>
      )}

      <div
        role="group"
        aria-label="সংরক্ষণ ও প্রকাশের বোতাম"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-paper p-3"
      >
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto">
          <button type="button" disabled={pending} onClick={() => submit("save")} className={ui.btnGhost}>
            {pending ? "অপেক্ষা করুন…" : status === "published" ? "আপডেট সংরক্ষণ" : "সেভ করুন"}
          </button>

          {!isEditor && (
            <button type="button" disabled={pending} onClick={() => submit("submit_review")} className={ui.btn}>
              রিভিউয়ে জমা দিন
            </button>
          )}

          {isEditor && status !== "published" && (
            <button type="button" disabled={pending} onClick={() => submit("publish")} className={ui.btn}>
              এখনই প্রকাশ করুন
            </button>
          )}
          {isEditor && status !== "published" && status !== "scheduled" && (
            <button type="button" disabled={pending || !scheduledLocal} onClick={() => submit("schedule")} className={ui.btnGhost}>
              শিডিউল করুন
            </button>
          )}
          {isEditor && (status === "in_review" || status === "scheduled") && (
            <button type="button" disabled={pending} onClick={() => submit("return_draft")} className={ui.btnGhost}>
              {status === "scheduled" ? "শিডিউল বাতিল" : "খসড়ায় ফেরত দিন"}
            </button>
          )}
          {isEditor && status === "published" && (
            <button type="button" disabled={pending} onClick={() => submit("unpublish")} className={ui.btnDanger}>
              প্রত্যাহার করুন
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
