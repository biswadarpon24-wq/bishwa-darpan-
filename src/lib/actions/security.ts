"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff, getViewer } from "@/lib/auth";
import { back, str } from "@/lib/actions/helpers";
import type { FormState } from "@/lib/form-state";

export type EnrollState = {
  error?: string;
  factorId?: string;
  qr?: string;
  secret?: string;
  uri?: string;
} | null;

// ধাপ ১: ২-ধাপ যাচাই চালুর আবেদন; QR কোড ও গোপন কী ফেরত আসে
export async function enrollMfaAction(
  _prev: EnrollState,
  _formData: FormData,
): Promise<EnrollState> {
  await requireStaff();
  const supabase = await createClient();

  // আগের অসম্পূর্ণ চেষ্টা থাকলে মুছে ফেলা
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Authenticator ${Date.now()}`,
  });
  if (error || !data) {
    return { error: "চালু করা যায়নি: " + (error?.message ?? "অজানা ত্রুটি") };
  }

  return {
    factorId: data.id,
    qr: data.totp.qr_code,
    secret: data.totp.secret,
    uri: data.totp.uri,
  };
}

// ধাপ ২: অ্যাপের ৬ সংখ্যার কোড দিয়ে চালু নিশ্চিত করা
export async function verifyMfaEnrollAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireStaff();
  const factorId = str(formData, "factorId");
  const code = str(formData, "code").replace(/\s/g, "");
  if (!factorId || !/^\d{6}$/.test(code)) {
    return { error: "৬ সংখ্যার কোড দিন" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (error) return { error: "কোড ঠিক নয়। অ্যাপের নতুন কোড দিয়ে আবার চেষ্টা করুন" };

  redirect("/admin/security?ok=" + encodeURIComponent("২-ধাপ যাচাই চালু হয়েছে"));
}

export async function disableMfaAction(formData: FormData): Promise<void> {
  await requireStaff();
  const factorId = str(formData, "factorId");
  if (!factorId) back("/admin/security", "error", "ফ্যাক্টর পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) back("/admin/security", "error", "বন্ধ করা যায়নি: " + error.message);
  back("/admin/security", "ok", "২-ধাপ যাচাই বন্ধ করা হয়েছে");
}

// লগইনের পরে কোড চাওয়ার পেজ
export async function mfaLoginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");

  const code = str(formData, "code").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "৬ সংখ্যার কোড দিন" };

  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) return { error: "যাচাইয়ের ফ্যাক্টর পাওয়া যায়নি" };

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code,
  });
  if (error) return { error: "কোড ঠিক নয়। অ্যাপের নতুন কোড দিয়ে আবার চেষ্টা করুন" };

  redirect("/admin");
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireStaff();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 10) {
    return { error: "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে" };
  }
  if (password !== confirm) return { error: "দুই ঘরের পাসওয়ার্ড মেলেনি" };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "পাসওয়ার্ড বদলানো যায়নি: " + error.message };

  return { ok: "পাসওয়ার্ড বদলানো হয়েছে" };
}
