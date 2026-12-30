"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { mergeSettings, type SiteSettings } from "@/lib/types";
import { back, str } from "@/lib/actions/helpers";

const SETTINGS = "/admin/settings";

function cleanUrl(value: string): string | null {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) back(SETTINGS, "error", "সেটিংস বদলানোর অনুমতি আপনার নেই");

  const name = str(formData, "name");
  if (!name || name.length > 80) back(SETTINGS, "error", "সাইটের নাম দিন (৮০ অক্ষরের মধ্যে)");

  const email = str(formData, "contact_email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    back(SETTINGS, "error", "যোগাযোগের ইমেইল ঠিক নয়");
  }

  const socials: Record<string, string> = {};
  for (const key of ["facebook", "youtube", "x", "instagram", "tiktok"]) {
    const cleaned = cleanUrl(str(formData, key));
    if (cleaned === null) back(SETTINGS, "error", `${key}-এর লিংক ঠিক নয় (https:// দিয়ে শুরু করুন)`);
    socials[key] = cleaned;
  }

  const value: SiteSettings = mergeSettings({
    name,
    tagline: str(formData, "tagline").slice(0, 200),
    description: str(formData, "description").slice(0, 300),
    logo_path: str(formData, "logo_path") || null,
    footer_text: str(formData, "footer_text").slice(0, 300),
    contact_email: email,
    google_verification: str(formData, "google_verification").slice(0, 200),
    ...socials,
  });

  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert(
    {
      key: "site",
      value,
      updated_at: new Date().toISOString(),
      updated_by: viewer.id,
    },
    { onConflict: "key" },
  );
  if (error) back(SETTINGS, "error", "সংরক্ষণ করা যায়নি");

  revalidatePath("/", "layout");
  back(SETTINGS, "ok", "সেটিংস সংরক্ষিত হয়েছে");
}
