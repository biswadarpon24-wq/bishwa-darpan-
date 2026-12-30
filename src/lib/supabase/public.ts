import { createClient } from "@supabase/supabase-js";

// পাঠকের পেজের জন্য: কুকি ছাড়া, তাই পেজ ক্যাশ হতে পারে (দ্রুত ও সস্তা)।
// ডাটাবেসের RLS নিয়ম অনুযায়ী এটি শুধু প্রকাশিত ও পাবলিক তথ্য দেখতে পায়।
// revalidate: কত সেকেন্ড ফল ক্যাশে থাকবে (ডিফল্ট ৬০)। false দিলে কখনো ক্যাশ হয় না।
export function createPublicClient(options: { revalidate?: number | false } = {}) {
  const revalidate = options.revalidate ?? 60;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) =>
          revalidate === false
            ? fetch(input, { ...init, cache: "no-store" })
            : fetch(input, { ...init, next: { revalidate } } as RequestInit),
      },
    },
  );
}
