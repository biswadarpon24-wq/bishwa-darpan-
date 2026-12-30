"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { absoluteUrl } from "@/lib/seo";
import { back } from "@/lib/actions/helpers";
import type { FormState } from "@/lib/form-state";

export async function readerLoginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "ইমেইল ও পাসওয়ার্ড দিন" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: /confirm/i.test(error.message)
        ? "আগে ইমেইলের যাচাই-লিংকে চাপ দিন"
        : "ইমেইল বা পাসওয়ার্ড ঠিক নয়",
    };
  }
  redirect("/account");
}

export async function readerSignupAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (fullName.length < 1 || fullName.length > 80) return { error: "আপনার নাম দিন (৮০ অক্ষরের মধ্যে)" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "সঠিক ইমেইল দিন" };
  if (password.length < 10) return { error: "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: absoluteUrl("/auth/callback"),
    },
  });
  if (error) {
    if (/not allowed|disabled/i.test(error.message)) {
      return { error: "নতুন সাইন-আপ এখন বন্ধ আছে" };
    }
    if (/rate|limit/i.test(error.message)) {
      return { error: "অনেক বেশি অনুরোধ হয়েছে। একটু পরে চেষ্টা করুন" };
    }
    return { error: "সাইন-আপ করা যায়নি। ইমেইল ও পাসওয়ার্ড আবার দেখুন" };
  }
  return {
    ok: "আপনার ইমেইলে একটি যাচাইয়ের লিংক পাঠানো হয়েছে। লিংকে চাপ দিলে অ্যাকাউন্ট চালু হবে।",
  };
}

export async function readerLogoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function saveFollowsAction(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer) redirect("/account/login");

  const ids = formData
    .getAll("category")
    .map((v) => Number.parseInt(String(v), 10))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 40);

  const supabase = await createClient();
  const { error: deleteError } = await supabase.from("follows").delete().eq("user_id", viewer.id);
  if (deleteError) back("/account", "error", "সংরক্ষণ করা যায়নি");
  if (ids.length > 0) {
    const { error } = await supabase
      .from("follows")
      .insert(ids.map((category_id) => ({ user_id: viewer.id, category_id })));
    if (error) back("/account", "error", "সংরক্ষণ করা যায়নি");
  }
  back("/account", "ok", "আপনার পছন্দ সংরক্ষিত হয়েছে");
}

export async function deleteBookmarkAction(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer) redirect("/account/login");
  const id = Number.parseInt(String(formData.get("article_id") ?? ""), 10);
  if (Number.isInteger(id)) {
    const supabase = await createClient();
    await supabase.from("bookmarks").delete().eq("user_id", viewer.id).eq("article_id", id);
  }
  back("/account", "ok", "সংরক্ষিত খবর সরানো হয়েছে");
}
