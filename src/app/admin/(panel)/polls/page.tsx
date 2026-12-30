import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import { createPollAction, deletePollAction, togglePollAction } from "@/lib/actions/polls";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "পোল" };

type Poll = { id: number; question: string; is_active: boolean; closes_at: string | null; created_at: string };
type Result = { option_id: number; label: string; votes: number };

export default async function PollsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("polls")
    .select("id, question, is_active, closes_at, created_at")
    .order("id", { ascending: false })
    .limit(30);
  const polls = (data ?? []) as Poll[];

  const results = await Promise.all(
    polls.map(async (poll) => {
      const { data: rows } = await supabase.rpc("poll_results", { p_poll_id: poll.id });
      return [poll.id, ((rows ?? []) as Result[]).map((r) => ({ ...r, votes: Number(r.votes) }))] as const;
    }),
  );
  const resultsById = new Map(results);

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>পোল / জরিপ</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন পোল</h2>
        <form action={createPollAction} className="space-y-3">
          <div>
            <label className={ui.label}>প্রশ্ন</label>
            <input name="question" required maxLength={300} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>অপশন (প্রতি লাইনে একটি, ২ থেকে ৮টি)</label>
            <textarea name="options" rows={4} required className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>ভোট বন্ধের সময় (ঐচ্ছিক)</label>
            <input name="closes_at" type="datetime-local" className={ui.input} />
          </div>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="is_active" defaultChecked className="h-5 w-5" />
            এখনই হোমপেজে চালু করুন
          </label>
          <SubmitButton className={ui.btn}>পোল তৈরি করুন</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {polls.length === 0 && <li className={ui.muted}>এখনো কোনো পোল নেই।</li>}
        {polls.map((poll) => {
          const rows = resultsById.get(poll.id) ?? [];
          const total = rows.reduce((s, r) => s + r.votes, 0);
          return (
            <li key={poll.id} className={`${ui.card} space-y-3`}>
              <p className="font-bold">{poll.question}</p>
              <p className={ui.muted}>
                {poll.is_active ? "চালু" : "বন্ধ"} · {formatBnDateTime(poll.created_at)}
                {poll.closes_at ? ` · ভোট বন্ধ: ${formatBnDateTime(poll.closes_at)}` : ""}
              </p>
              <ul className="space-y-1 text-sm">
                {rows.map((r) => (
                  <li key={r.option_id}>
                    {r.label}: {toBnNumber(r.votes)} ({toBnNumber(total ? Math.round((r.votes / total) * 100) : 0)}%)
                  </li>
                ))}
                <li className="text-muted">মোট ভোট: {toBnNumber(total)}</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <form action={togglePollAction}>
                  <input type="hidden" name="id" value={poll.id} />
                  <input type="hidden" name="active" value={poll.is_active ? "0" : "1"} />
                  <SubmitButton className={ui.btnGhost}>{poll.is_active ? "বন্ধ করুন" : "চালু করুন"}</SubmitButton>
                </form>
                <form action={deletePollAction}>
                  <input type="hidden" name="id" value={poll.id} />
                  <ConfirmSubmit className={ui.btnDanger} message="পোল ও এর সব ভোট মুছে ফেলবেন?">
                    মুছুন
                  </ConfirmSubmit>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
