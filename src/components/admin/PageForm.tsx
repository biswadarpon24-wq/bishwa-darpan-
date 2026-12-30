"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import RichEditor from "@/components/editor/RichEditor";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";
import { deletePageAction, savePageAction } from "@/lib/actions/pages";

type Props = {
  initial: {
    id: number | null;
    slug: string;
    title: string;
    body: unknown;
    is_published: boolean;
    show_in_footer: boolean;
    sort_order: number;
  };
  canDelete: boolean;
};

export default function PageForm({ initial, canDelete }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [id, setId] = useState(initial.id);
  const [slug, setSlug] = useState(initial.slug);
  const [title, setTitle] = useState(initial.title);
  const [published, setPublished] = useState(initial.is_published);
  const [inFooter, setInFooter] = useState(initial.show_in_footer);
  const [order, setOrder] = useState(initial.sort_order);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const bodyRef = useRef<unknown>(initial.body);

  function save() {
    startTransition(async () => {
      const result = await savePageAction({
        id,
        slug,
        title,
        body: bodyRef.current,
        is_published: published,
        show_in_footer: inFooter,
        sort_order: order,
      });
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({ kind: "ok", text: "সংরক্ষিত হয়েছে" });
      if (id === null) {
        setId(result.id);
        router.replace(`/admin/pages/${result.id}`);
      }
    });
  }

  return (
    <div className="space-y-5">
      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-md border px-4 py-3 text-sm ${
            message.kind === "error"
              ? "border-brand bg-brand/10 text-brand-dark"
              : "border-green-700 bg-green-50 text-green-900"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={ui.label}>পেজের শিরোনাম</label>
          <input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>ঠিকানার অংশ (ইংরেজিতে, যেমন: about)</label>
          <input
            value={slug}
            readOnly={id !== null}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            className={`${ui.input} ${id !== null ? "bg-panel" : ""}`}
          />
        </div>
      </div>

      <div>
        <span className={ui.label}>পেজের লেখা</span>
        <RichEditor initialContent={initial.body} onChange={(json) => (bodyRef.current = json)} />
      </div>

      <div className={`${ui.card} space-y-3`}>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-5 w-5" />
          প্রকাশিত (পাঠক দেখতে পাবেন)
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={inFooter} onChange={(e) => setInFooter(e.target.checked)} className="h-5 w-5" />
          ফুটারের লিংকে দেখান
        </label>
        <div>
          <label className={ui.label}>ফুটারে ক্রম (ছোট সংখ্যা আগে)</label>
          <input
            type="number"
            value={order}
            onChange={(e) => setOrder(Number(e.target.value) || 0)}
            className={`${ui.input} max-w-40`}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={pending} onClick={save} className={ui.btn}>
          {pending ? "অপেক্ষা করুন…" : "সংরক্ষণ করুন"}
        </button>
      </div>

      {canDelete && id !== null && (
        <form action={deletePageAction}>
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit className={ui.btnDanger} message="এই পেজ মুছে ফেলবেন?">
            পেজ মুছুন
          </ConfirmSubmit>
        </form>
      )}
    </div>
  );
}
