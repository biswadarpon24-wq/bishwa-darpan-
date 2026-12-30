import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole, isEditorRole } from "@/lib/roles";
import { pushConfigured } from "@/lib/push";
import { toBnNumber } from "@/lib/bangla";
import { sendPushAction } from "@/lib/actions/push-admin";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import VapidKeyGenerator from "@/components/admin/VapidKeyGenerator";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "পুশ নোটিফিকেশন" };

export default async function PushAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const [{ count }, { data: articles }] = await Promise.all([
    supabase.from("push_subscriptions").select("id", { count: "exact", head: true }),
    supabase
      .from("articles")
      .select("id, title")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(30),
  ]);
  const configured = pushConfigured();

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>পুশ নোটিফিকেশন</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={`${ui.card} space-y-2`}>
        <p>
          অবস্থা: <b>{configured ? "চাবি বসানো আছে" : "চাবি বসানো নেই"}</b> · সাবস্ক্রাইব করা ব্রাউজার: {toBnNumber(count ?? 0)}টি
        </p>
        <p className={ui.muted}>
          আইফোনে পুশ শুধু তখনই কাজ করে যখন পাঠক সাইটটি হোমস্ক্রিনে অ্যাপ হিসেবে যোগ করেছেন (iOS-এর সীমা)। কোনো নিশ্চয়তা নেই যে
          প্রতিটি ব্রাউজারে নোটিফিকেশন পৌঁছাবে।
        </p>
      </section>

      {isAdminRole(viewer.role) && (
        <section className={`${ui.card} space-y-3`}>
          <h2 className={ui.h2}>চাবি (VAPID) তৈরি</h2>
          <p className={ui.muted}>
            একবারই করতে হয়। চাবি তৈরি করে Netlify-র Environment variables-এ বসান, তারপর সাইট আবার ডিপ্লয় করুন।
          </p>
          <VapidKeyGenerator />
        </section>
      )}

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>একটি খবরের নোটিফিকেশন পাঠান</h2>
        {!configured ? (
          <p className={ui.muted}>আগে চাবি বসান।</p>
        ) : (
          <form action={sendPushAction} className="space-y-3">
            <div>
              <label className={ui.label}>খবর (সর্বশেষ ৩০টি প্রকাশিত)</label>
              <select name="article_id" required className={ui.input}>
                {((articles ?? []) as { id: number; title: string }[]).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={ui.label}>ছোট বার্তা (ঐচ্ছিক; না দিলে সারাংশ যাবে)</label>
              <input name="message" maxLength={140} className={ui.input} />
            </div>
            <SubmitButton className={ui.btn} pendingText="পাঠানো হচ্ছে…">
              নোটিফিকেশন পাঠান
            </SubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}
