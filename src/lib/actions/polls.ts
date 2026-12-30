"use server";

import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { back, intOrNull, parseDhakaLocal, str } from "@/lib/actions/helpers";

const POLLS = "/admin/polls";

export async function createPollAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(POLLS, "error", "পোল বানানোর অনুমতি আপনার নেই");

  const question = str(formData, "question");
  const options = str(formData, "options")
    .split("\n")
    .map((o) => o.trim().slice(0, 150))
    .filter(Boolean)
    .slice(0, 8);
  if (question.length < 3 || question.length > 300) back(POLLS, "error", "প্রশ্ন ৩ থেকে ৩০০ অক্ষরের মধ্যে লিখুন");
  if (options.length < 2) back(POLLS, "error", "কমপক্ষে দুটি অপশন লাগবে (প্রতি লাইনে একটি)");

  const closesRaw = str(formData, "closes_at");
  const closes = closesRaw ? parseDhakaLocal(closesRaw) : null;
  if (closesRaw && !closes) back(POLLS, "error", "শেষ হওয়ার সময় ঠিক নয়");

  const supabase = await createClient();
  const { data: poll, error } = await supabase
    .from("polls")
    .insert({
      question,
      is_active: formData.get("is_active") === "on",
      closes_at: closes ? closes.toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !poll) back(POLLS, "error", "পোল তৈরি করা যায়নি");

  const { error: optionError } = await supabase
    .from("poll_options")
    .insert(options.map((label, index) => ({ poll_id: poll.id, label, sort_order: index })));
  if (optionError) {
    await supabase.from("polls").delete().eq("id", poll.id);
    back(POLLS, "error", "অপশন সংরক্ষণ করা যায়নি");
  }
  back(POLLS, "ok", "পোল তৈরি হয়েছে");
}

export async function togglePollAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(POLLS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(POLLS, "error", "পোল পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase
    .from("polls")
    .update({ is_active: formData.get("active") === "1" })
    .eq("id", id);
  if (error) back(POLLS, "error", "বদলানো যায়নি");
  back(POLLS, "ok", "পোলের অবস্থা বদলানো হয়েছে");
}

export async function deletePollAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(POLLS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(POLLS, "error", "পোল পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("polls").delete().eq("id", id);
  if (error) back(POLLS, "error", "মোছা যায়নি");
  back(POLLS, "ok", "পোল মুছে ফেলা হয়েছে");
}
