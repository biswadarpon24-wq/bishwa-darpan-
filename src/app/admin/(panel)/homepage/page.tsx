import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { HOMEPAGE_SLOTS } from "@/lib/homepage-slots";
import { formatBnDateTime } from "@/lib/bangla";
import { clearBreakingAction, saveHomepageAction } from "@/lib/actions/homepage";
import Flash from "@/components/admin/Flash";
import SlotSorter from "@/components/admin/SlotSorter";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "হোমপেজ সাজানো" };

type Option = { id: number; title: string };

export default async function HomepageManagerPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [{ data: published }, { data: slots }, { data: breaking }] = await Promise.all([
    supabase
      .from("articles")
      .select("id, title")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(80),
    supabase.from("homepage_slots").select("slot, article_id"),
    supabase
      .from("articles")
      .select("id, title, breaking_until")
      .eq("is_breaking", true)
      .gt("breaking_until", nowIso)
      .order("published_at", { ascending: false }),
  ]);

  const options = new Map<number, string>(((published ?? []) as Option[]).map((a) => [a.id, a.title]));
  const current: Record<string, number | null> = {};
  for (const s of (slots ?? []) as { slot: string; article_id: number | null }[]) {
    current[s.slot] = s.article_id;
  }

  // বাছা খবর যদি সর্বশেষ ৮০টির বাইরে চলে যায়, তাও তালিকায় রাখা
  const missing = Object.values(current).filter((id): id is number => id !== null && !options.has(id));
  if (missing.length > 0) {
    const { data: extra } = await supabase.from("articles").select("id, title").in("id", missing);
    ((extra ?? []) as Option[]).forEach((a) => options.set(a.id, a.title));
  }

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>হোমপেজ সাজানো</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-1`}>লিড ও টপ স্টোরি</h2>
        <p className={`${ui.muted} mb-4`}>
          শুধু প্রকাশিত খবর বাছা যাবে। &quot;স্বয়ংক্রিয়&quot; রাখলে সেই জায়গায় সর্বশেষ খবর আপনা-আপনি বসবে। ↑ ↓ বোতামে দুই জায়গার খবর অদলবদল হয়।
        </p>
        <SlotSorter
          slots={HOMEPAGE_SLOTS}
          options={[...options.entries()].map(([id, title]) => ({ id, title }))}
          initial={current}
          action={saveHomepageAction}
        />
      </section>

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>চলমান ব্রেকিং নিউজ</h2>
        {(breaking ?? []).length === 0 ? (
          <p className={ui.muted}>এখন কোনো ব্রেকিং নিউজ নেই। খবর সম্পাদনার সময় &quot;ব্রেকিং&quot; টিক দিলে এখানে আসবে।</p>
        ) : (
          <ul className="space-y-3">
            {((breaking ?? []) as { id: number; title: string; breaking_until: string }[]).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3">
                <Link href={`/admin/articles/${b.id}/edit`} className="font-medium hover:underline">
                  {b.title}
                </Link>
                <span className={ui.muted}>{formatBnDateTime(b.breaking_until)} পর্যন্ত</span>
                <form action={clearBreakingAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className={ui.btnGhost}>ব্রেকিং বন্ধ করুন</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
