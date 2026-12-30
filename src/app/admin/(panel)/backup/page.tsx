import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { toBnNumber } from "@/lib/bangla";
import { importBackupAction } from "@/lib/actions/backup";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ব্যাকআপ" };

// এক্সপোর্ট রুটের ARTICLES_PER_FILE-এর সঙ্গে মিল রাখতে হবে
const PER_FILE = 100;

export default async function BackupPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { count } = await supabase.from("articles").select("id", { count: "exact", head: true });
  const total = count ?? 0;
  const files = Math.max(1, Math.ceil(total / PER_FILE));

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ব্যাকআপ</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>ফ্রি Supabase প্ল্যানে স্বয়ংক্রিয় ব্যাকআপ নেই</h2>
        <p>
          তাই সপ্তাহে অন্তত একবার, এবং বড় কোনো পরিবর্তনের আগে-পরে, নিচের সব ফাইল ডাউনলোড করে ফোনে বা Google Drive-এ রাখুন। 
          ফাইলগুলোতে কোনো পাসওয়ার্ড বা গোপন চাবি থাকে না, কিন্তু খবরের খসড়াও থাকে, তাই নিরাপদ জায়গায় রাখবেন।
        </p>
        <p className={ui.muted}>
          ছবির ফাইল এই ব্যাকআপে নেই (শুধু ছবির তালিকা আছে)। আপলোডের আগের মূল ছবি নিজের ফোন বা ড্রাইভে রাখুন।
        </p>
      </section>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>ডাউনলোড করুন</h2>
        <p className={ui.muted}>
          এখন মোট {toBnNumber(total)}টি খবর, তাই {toBnNumber(files + 1)}টি ফাইল। প্রতিটিতে চাপ দিয়ে নামান।
        </p>
        <ul className="space-y-2">
          <li>
            <a href="/api/admin/export?part=meta" className={`${ui.btnGhost} w-full sm:w-auto`}>
              ১. মূল তথ্য (ক্যাটাগরি, ট্যাগ, পেজ, সেটিংস, ছবির তালিকা)
            </a>
          </li>
          {Array.from({ length: files }, (_, i) => (
            <li key={i}>
              <a
                href={`/api/admin/export?part=articles&page=${i + 1}`}
                className={`${ui.btnGhost} w-full sm:w-auto`}
              >
                {toBnNumber(i + 2)}. খবর, অংশ {toBnNumber(i + 1)}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {viewer.role === "super_admin" ? (
        <section className={`${ui.card} space-y-3`}>
          <h2 className={ui.h2}>ব্যাকআপ থেকে ফেরান (শুধু সুপার অ্যাডমিন)</h2>
          <p className={ui.muted}>
            ক্রম: আগে &quot;মূল তথ্য&quot; ফাইল, তারপর খবরের অংশগুলো এক এক করে। একই আইডির তথ্য ফাইলের তথ্য দিয়ে বদলে যাবে।
            কাজটি এক ধাপে সম্পূর্ণ বাতিল করা যায় না, তাই আগে নিশ্চিত হয়ে নিন। বিস্তারিত docs/restore.md ফাইলে আছে।
          </p>
          <form action={importBackupAction} className="space-y-3">
            <input type="file" name="file" accept="application/json,.json" required className="block w-full text-base" />
            <SubmitButton className={ui.btnDanger} pendingText="ফেরানো হচ্ছে… অপেক্ষা করুন">
              এই ফাইল থেকে ফেরান
            </SubmitButton>
          </form>
        </section>
      ) : (
        <p className={ui.muted}>ব্যাকআপ থেকে ফেরানোর সুবিধা শুধু সুপার অ্যাডমিনের জন্য।</p>
      )}
    </div>
  );
}
