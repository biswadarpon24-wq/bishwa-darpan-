"use client";

import { useActionState } from "react";
import { aiAssistAction } from "@/lib/actions/ai";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export default function AiAssistant() {
  const [state, action] = useActionState(aiAssistAction, null);

  return (
    <div className="space-y-4">
      <form action={action} className={`${ui.card} space-y-3`}>
        <div>
          <label className={ui.label} htmlFor="task">
            কী করাতে চান
          </label>
          <select id="task" name="task" className={ui.input} defaultValue="summary">
            <option value="summary">সারাংশের প্রস্তাব</option>
            <option value="headlines">বিকল্প শিরোনাম</option>
            <option value="tags">ট্যাগের প্রস্তাব</option>
            <option value="review">বানান ও ভাষা পর্যালোচনা</option>
            <option value="translate_en">ইংরেজি অনুবাদের খসড়া</option>
          </select>
        </div>
        <div>
          <label className={ui.label} htmlFor="article_id">
            খবরের আইডি (সম্পাদনার পেজের ঠিকানার সংখ্যা)
          </label>
          <input id="article_id" name="article_id" inputMode="numeric" className={ui.input} />
        </div>
        <div>
          <label className={ui.label} htmlFor="text">
            অথবা এখানে লেখা পেস্ট করুন (সর্বোচ্চ ১২০০০ অক্ষর)
          </label>
          <textarea id="text" name="text" rows={8} maxLength={12000} className={ui.input} />
        </div>
        <SubmitButton className={ui.btn} pendingText="ভাবছে… ২০ সেকেন্ড পর্যন্ত লাগতে পারে">
          পাঠান
        </SubmitButton>
      </form>

      {state?.error && (
        <p role="alert" className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark">
          {state.error}
        </p>
      )}
      {state?.result && (
        <section className={`${ui.card} space-y-2`} aria-live="polite">
          <h2 className={ui.h2}>প্রস্তাব</h2>
          <p className="whitespace-pre-wrap">{state.result}</p>
          <p className="text-sm text-muted">
            এটি AI-র তৈরি খসড়া; ভুল বা বানানো তথ্য থাকতে পারে। প্রকাশের আগে সম্পাদক অবশ্যই যাচাই করবেন।
          </p>
        </section>
      )}
    </div>
  );
}
