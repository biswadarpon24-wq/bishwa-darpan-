import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "@/lib/roles";
import { mergeSettings } from "@/lib/types";
import { saveSettingsAction } from "@/lib/actions/settings";
import Flash from "@/components/admin/Flash";
import ImageField from "@/components/admin/ImageField";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "সাইট সেটিংস" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isAdminRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("value").eq("key", "site").maybeSingle();
  const s = mergeSettings(data?.value);

  const text = (name: string, label: string, value: string, max = 200, type = "text") => (
    <div>
      <label className={ui.label} htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} type={type} defaultValue={value} maxLength={max} className={ui.input} />
    </div>
  );

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>সাইট সেটিংস</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <form action={saveSettingsAction} className="space-y-5">
        <section className={`${ui.card} space-y-4`}>
          <h2 className={ui.h2}>পরিচয়</h2>
          {text("name", "সাইটের নাম", s.name, 80)}
          {text("tagline", "স্লোগান", s.tagline)}
          <div>
            <label className={ui.label} htmlFor="description">
              সংক্ষিপ্ত পরিচিতি (গুগলে দেখানো হয়)
            </label>
            <textarea id="description" name="description" rows={3} maxLength={300} defaultValue={s.description} className={ui.input} />
          </div>
          <ImageField label="লোগো (সবচেয়ে ভালো: স্বচ্ছ ব্যাকগ্রাউন্ডের PNG)" name="logo_path" value={s.logo_path} />
          <p className={ui.muted}>লোগো না বাছলে GitHub-এর public/logo.png ব্যবহার হবে।</p>
        </section>

        <section className={`${ui.card} space-y-4`}>
          <h2 className={ui.h2}>যোগাযোগ ও ফুটার</h2>
          {text("contact_email", "যোগাযোগের ইমেইল", s.contact_email, 120, "email")}
          {text("footer_text", "ফুটারের লেখা (যেমন কপিরাইট বা সম্পাদকের নাম)", s.footer_text, 300)}
        </section>

        <section className={`${ui.card} space-y-4`}>
          <h2 className={ui.h2}>সোশ্যাল লিংক (https:// দিয়ে)</h2>
          {text("facebook", "Facebook", s.facebook, 300, "url")}
          {text("youtube", "YouTube", s.youtube, 300, "url")}
          {text("x", "X (Twitter)", s.x, 300, "url")}
          {text("instagram", "Instagram", s.instagram, 300, "url")}
          {text("tiktok", "TikTok", s.tiktok, 300, "url")}
        </section>

        <section className={`${ui.card} space-y-4`}>
          <h2 className={ui.h2}>Google Search Console</h2>
          {text("google_verification", "যাচাইয়ের কোড (শুধু content=\"…\"-এর ভেতরের অংশ)", s.google_verification, 200)}
        </section>

        <SubmitButton className={ui.btn}>সেটিংস সংরক্ষণ করুন</SubmitButton>
      </form>
    </div>
  );
}
