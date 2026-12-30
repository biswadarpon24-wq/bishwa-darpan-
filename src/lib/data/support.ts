import { createPublicClient } from "@/lib/supabase/public";

export type SupportInfo = { enabled: boolean; intro: string; accounts: string };

export async function getSupportInfo(): Promise<SupportInfo> {
  try {
    const { data } = await createPublicClient()
      .from("settings")
      .select("value")
      .eq("key", "support")
      .maybeSingle();
    const v = (data?.value ?? {}) as Partial<SupportInfo>;
    return { enabled: Boolean(v.enabled), intro: v.intro ?? "", accounts: v.accounts ?? "" };
  } catch {
    return { enabled: false, intro: "", accounts: "" };
  }
}
