import SiteShell from "@/components/site/SiteShell";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "নিউজলেটার যাচাই", robots: { index: false } };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  let ok = false;
  if (token && UUID.test(token) && hasAdminClient()) {
    const { data } = await createAdminClient()
      .from("subscribers")
      .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
      .eq("confirm_token", token)
      .in("status", ["pending", "confirmed"])
      .select("id");
    ok = Boolean(data && data.length > 0);
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-3xl font-bold">{ok ? "ধন্যবাদ, নিউজলেটার চালু হয়েছে" : "লিংকটি কাজ করেনি"}</h1>
        <p className="mt-3 text-muted">
          {ok
            ? "এখন থেকে আমাদের সেরা খবর আপনার ইমেইলে পাবেন। যেকোনো ইমেইলের নিচের লিংক থেকে বন্ধ করতে পারবেন।"
            : "লিংকটি পুরোনো বা ভুল হতে পারে। নিউজলেটারের ফর্মে আবার ইমেইল দিন।"}
        </p>
      </div>
    </SiteShell>
  );
}
