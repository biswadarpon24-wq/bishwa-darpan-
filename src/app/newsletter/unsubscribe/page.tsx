import SiteShell from "@/components/site/SiteShell";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "নিউজলেটার বন্ধ", robots: { index: false } };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  let ok = false;
  if (token && UUID.test(token) && hasAdminClient()) {
    const { data } = await createAdminClient()
      .from("subscribers")
      .update({ status: "unsubscribed" })
      .eq("unsubscribe_token", token)
      .select("id");
    ok = Boolean(data && data.length > 0);
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-3xl font-bold">{ok ? "নিউজলেটার বন্ধ করা হয়েছে" : "লিংকটি কাজ করেনি"}</h1>
        <p className="mt-3 text-muted">
          {ok ? "আপনাকে আর ইমেইল পাঠানো হবে না।" : "লিংকটি পুরোনো বা ভুল হতে পারে।"}
        </p>
      </div>
    </SiteShell>
  );
}
