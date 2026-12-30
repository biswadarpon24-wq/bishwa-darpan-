import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { mailConfigured } from "@/lib/mailer";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import { deleteSubscriberAction, sendDigestAction, sendTestDigestAction } from "@/lib/actions/newsletter";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "নিউজলেটার" };

export default async function NewsletterAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const countOf = async (status: string) => {
    const { count } = await supabase
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("status", status);
    return count ?? 0;
  };
  const [confirmed, pending, unsubscribed] = await Promise.all([
    countOf("confirmed"),
    countOf("pending"),
    countOf("unsubscribed"),
  ]);
  const { data: recent } = await supabase
    .from("subscribers")
    .select("id, email, status, created_at")
    .order("id", { ascending: false })
    .limit(30);

  const ready = mailConfigured();

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>নিউজলেটার</h1>
      <Flash ok={sp.ok} error={sp.error} />

      {!ready && (
        <p role="alert" className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark">
          ইমেইল (SMTP) এখনো সেট করা নেই, তাই পাঠক সাবস্ক্রাইব করতে পারবেন না ও ডাইজেস্ট যাবে না। Netlify-র Environment
          variables-এ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS ও MAIL_FROM বসান (docs/phase2-setup.md দেখুন)।
        </p>
      )}

      <ul className="grid grid-cols-3 gap-3">
        <li className={ui.card}>
          <p className="text-3xl font-bold">{toBnNumber(confirmed)}</p>
          <p className={ui.muted}>নিশ্চিত</p>
        </li>
        <li className={ui.card}>
          <p className="text-3xl font-bold">{toBnNumber(pending)}</p>
          <p className={ui.muted}>যাচাইয়ের অপেক্ষায়</p>
        </li>
        <li className={ui.card}>
          <p className="text-3xl font-bold">{toBnNumber(unsubscribed)}</p>
          <p className={ui.muted}>বন্ধ করেছেন</p>
        </li>
      </ul>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>আজকের ডাইজেস্ট পাঠান</h2>
        <p className={ui.muted}>
          সর্বশেষ ৮টি প্রকাশিত খবর যাবে। এক চাপে সর্বোচ্চ ২৫ জনকে পাঠানো হয়; বাকি থাকলে আবার চাপুন। একই দিনে একজন একবারই পান।
        </p>
        <form action={sendDigestAction} className="space-y-3">
          <div>
            <label className={ui.label}>বিষয় (সাবজেক্ট)</label>
            <input name="subject" defaultValue="আজকের সেরা খবর" maxLength={150} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>স্পনসর বার্তা (ঐচ্ছিক, &quot;স্পনসর&quot; লেবেলসহ যাবে)</label>
            <input name="sponsor" maxLength={300} className={ui.input} />
          </div>
          <SubmitButton className={ui.btn} pendingText="পাঠানো হচ্ছে… অপেক্ষা করুন">
            সাবস্ক্রাইবারদের পাঠান
          </SubmitButton>
        </form>

        <form action={sendTestDigestAction} className="space-y-3 border-t border-rule pt-3">
          <input type="hidden" name="subject" value="আজকের সেরা খবর" />
          <label className={ui.label}>আগে নিজের ইমেইলে পরীক্ষা করুন</label>
          <input name="to" type="email" required className={ui.input} />
          <SubmitButton className={ui.btnGhost}>পরীক্ষামূলক ইমেইল পাঠান</SubmitButton>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className={ui.h2}>সাম্প্রতিক সাবস্ক্রাইবার</h2>
        <ul className="space-y-2">
          {((recent ?? []) as { id: number; email: string; status: string; created_at: string }[]).map((s) => (
            <li key={s.id} className={`${ui.card} flex flex-wrap items-center justify-between gap-2`}>
              <div>
                <p className="break-all">{s.email}</p>
                <p className={ui.muted}>
                  {s.status === "confirmed" ? "নিশ্চিত" : s.status === "pending" ? "অপেক্ষায়" : "বন্ধ"} · {formatBnDateTime(s.created_at)}
                </p>
              </div>
              <form action={deleteSubscriberAction}>
                <input type="hidden" name="id" value={s.id} />
                <ConfirmSubmit className={ui.btnDanger} message="এই সাবস্ক্রাইবার মুছে ফেলবেন?">
                  মুছুন
                </ConfirmSubmit>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
