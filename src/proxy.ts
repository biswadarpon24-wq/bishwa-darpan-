import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// শুধু /admin-এর অনুরোধে চলে: লগইন-সেশন নবায়ন করে এবং লগইন ছাড়া ঢুকতে দেয় না।
// (Next.js 16-এ middleware.ts-এর নাম proxy.ts)
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
