"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStaffRole } from "@/lib/roles";
import type { FormState } from "@/lib/form-state";

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "ইমেইল ও পাসওয়ার্ড দিন" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "ইমেইল বা পাসওয়ার্ড ঠিক নয়" };

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  const { data: profile } = userId
    ? await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", userId)
        .maybeSingle()
    : { data: null };

  if (!profile || !profile.is_active || !isStaffRole(profile.role)) {
    await supabase.auth.signOut();
    return { error: "এই অ্যাকাউন্টে অ্যাডমিন প্যানেলের অনুমতি নেই" };
  }

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
