import { createBrowserClient } from "@supabase/ssr";

// ব্রাউজারে চলা কোডের জন্য (যেমন ছবি আপলোড)।
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
