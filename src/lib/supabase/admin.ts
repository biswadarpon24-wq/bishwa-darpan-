import "server-only";
import { createClient } from "@supabase/supabase-js";

// গোপন (secret) চাবির ক্লায়েন্ট: RLS পার করে সব করতে পারে, তাই শুধু সার্ভারে এবং
// অনুমতি যাচাইয়ের পরে ব্যবহার করুন। "server-only" থাকায় ব্রাউজারের কোডে ঢুকলে বিল্ড ব্যর্থ হবে।

export function hasAdminClient(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
  );
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_SECRET_KEY সেট করা নেই");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
