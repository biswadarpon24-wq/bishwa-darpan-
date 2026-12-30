import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStaffRole, type AppRole } from "@/lib/roles";

export type Viewer = {
  id: string;
  email: string | null;
  fullName: string;
  role: AppRole;
  // ২-ধাপ যাচাই চালু আছে কিন্তু এই সেশনে এখনো কোড দেওয়া হয়নি
  needsMfa: boolean;
};

// একই অনুরোধে বারবার ডাটাবেসে না গিয়ে একবারই হিসাব করে
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", claims.sub)
    .maybeSingle();

  if (!profile || !profile.is_active) return null;

  let needsMfa = false;
  if (isStaffRole(profile.role)) {
    // getUser() সার্ভার থেকে যাচাই করা তথ্য আনে, কুকি বদলে MFA এড়ানো যায় না
    const { data: userData } = await supabase.auth.getUser();
    const hasVerifiedTotp = (userData.user?.factors ?? []).some(
      (factor) => factor.factor_type === "totp" && factor.status === "verified",
    );
    const aal = (claims as unknown as { aal?: string }).aal;
    needsMfa = hasVerifiedTotp && aal !== "aal2";
  }

  return {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? null,
    fullName: profile.full_name ?? "",
    role: profile.role as AppRole,
    needsMfa,
  };
});

// অ্যাডমিন পেজ ও অ্যাকশনের প্রবেশদ্বার
export async function requireStaff(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");
  if (!isStaffRole(viewer.role)) {
    redirect(
      "/admin/login?error=" +
        encodeURIComponent("এই অ্যাকাউন্টে অ্যাডমিন প্যানেলের অনুমতি নেই"),
    );
  }
  if (viewer.needsMfa) redirect("/admin/login/mfa");
  return viewer;
}
