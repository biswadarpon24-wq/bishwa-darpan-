"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const DONATIONS = "/admin/donations";

export async function saveSupportSettingsAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) back(DONATIONS, "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert(
    {
      key: "support",
      value: {
        enabled: formData.get("enabled") === "on",
        intro: str(formData, "intro").slice(0, 1000),
        accounts: str(formData, "accounts").slice(0, 800),
      },
      updated_at: new Date().toISOString(),
      updated_by: viewer.id,
    },
    { onConflict: "key" },
  );
  if (error) back(DONATIONS, "error", "সংরক্ষণ করা যায়নি");
  revalidatePath("/", "layout");
  back(DONATIONS, "ok", "সহায়তা-পেজের তথ্য সংরক্ষিত হয়েছে");
}

export async function setDonationStatusAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) back(DONATIONS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  const status = str(formData, "status");
  if (id === null || !["verified", "rejected", "pending"].includes(status)) back(DONATIONS, "error", "তথ্য ঠিক নয়");

  const supabase = await createClient();
  const { error } = await supabase
    .from("donations")
    .update({
      status,
      verified_by: status === "pending" ? null : viewer.id,
      verified_at: status === "pending" ? null : new Date().toISOString(),
    })
    .eq("id", id);
  if (error) back(DONATIONS, "error", "বদলানো যায়নি");
  back(DONATIONS, "ok", "অবস্থা হালনাগাদ হয়েছে");
}

export async function deleteDonationAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) back(DONATIONS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(DONATIONS, "error", "তথ্য পাওয়া যায়নি");
  const supabase = await createClient();
  const { error } = await supabase.from("donations").delete().eq("id", id);
  if (error) back(DONATIONS, "error", "মোছা যায়নি");
  back(DONATIONS, "ok", "মুছে ফেলা হয়েছে");
}
